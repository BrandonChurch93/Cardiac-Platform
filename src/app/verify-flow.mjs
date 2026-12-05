// Local, disposable integration fixture. No external URL, image or clinical data.
// Run from the repository root: node src/app/verify-flow.mjs
import {createServer,createLogger} from 'vite';
import {chromium} from 'playwright-core';
import {readFileSync,existsSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {homedir} from 'node:os';
import {strict as assert} from 'node:assert';
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8'));
const looks=process.argv.includes('--local-looks')?mkdtempSync(tmpdir()+'/priorbeat-interface-'):null;
const entry='<!doctype html><html lang=en><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Interface test</title></head><body><div id=root></div><script type=module>import {mountProduct} from "/src/app/entry.tsx";window.mountCount=0;window.roomEvents=[];mountProduct(document.getElementById("root"),{onHeartMount(el){window.mountCount++;window.originalHeart=el;el.addEventListener("priorbeat:scene",e=>window.roomEvents.push(e.detail));}})</script></body></html>';
// A reading for a wait that times out. It changes no step and no limit and mends nothing: the server's lines are kept as they
// are printed, the page's events are kept as they come, and when the wait for a screen times out they are printed before the
// same error is thrown on. Every line of it is headed "timeout reading".
const serverLines=[],viteLog=createLogger();
for(const kind of ['info','warn','warnOnce','error']){const print=viteLog[kind];viteLog[kind]=(msg,opts)=>{serverLines.push(kind+': '+String(msg));print(msg,opts)}}
const server=await createServer({customLogger:viteLog,server:{host:'127.0.0.1',port:0},plugins:[{name:'fixture',configureServer(s){s.middlewares.use((req,res,next)=>{if(req.headers.accept?.includes('text/html')){res.setHeader('content-type','text/html');res.end(entry)}else next()})}}]});
let browser;
try{
  await server.listen();const port=server.httpServer.address().port,base='http://127.0.0.1:'+port;
  const cached=homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
  browser=await chromium.launch({executablePath:process.env.CHROMIUM??(existsSync(cached)?cached:undefined),args:['--no-sandbox','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:cfg.layout.sizes.wide});const errors=[];const outside=[];let creditsRequests=0;
  // In the page, by an init script of this test and nothing in the product: it tells, by console.debug headed "[flow-reading]", of any
  // call of window.stop or document.open (with its stack), any navigate event of the page, any error event on a script element, and
  // the times of DOMContentLoaded and load. The two functions are called on as they were.
  await page.addInitScript(()=>{
    const tell=(what,more)=>console.debug('[flow-reading] '+what+', at '+Math.round(performance.now())+' ms of the document'+(more?': '+more:''));
    const stack=()=>String(new Error().stack).split('\n').slice(2,8).map(l=>l.trim()).join(' < ');
    const stop=window.stop;window.stop=function(){tell('window.stop was called',stack());return stop.apply(this,arguments)};
    const open=Document.prototype.open;Document.prototype.open=function(){tell('document.open was called',stack());return open.apply(this,arguments)};
    if(window.navigation)window.navigation.addEventListener('navigate',e=>tell('a navigate event','type "'+e.navigationType+'", to '+e.destination.url+(e.hashChange?', a hash change':'')+', begun by the user: '+e.userInitiated));
    else tell('the page has no navigation object, so its own navigations are not heard here','');
    window.addEventListener('error',e=>{const t=e.target;if(t&&t.tagName==='SCRIPT')tell('an error event on a script element','type "'+t.type+'", src '+(t.getAttribute('src')??'none (inline, '+t.textContent.length+' characters)'))},true);
    document.addEventListener('DOMContentLoaded',()=>tell('DOMContentLoaded',''));window.addEventListener('load',()=>tell('load',''));
  });
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',req=>{if(req.url()===base+'/credits/')creditsRequests++;if(!req.url().startsWith(base)&&!req.url().startsWith('data:'))outside.push(req.url())});
  // What the page did since the loop's last goto, in the order it came, each with its ms since that goto.
  const seen=[];let t0=Date.now(),where={tier:null,size:null,code:null,address:null};
  const note=(kind,text)=>seen.push({kind,line:'+'+(Date.now()-t0)+' ms '+kind+': '+text});
  // Every request as this script heard of it: when it was begun, its kind, the status of its answer if one came, how it ended.
  const asked=new Map(),against=at=>at>=t0?(at-t0)+' ms after the goto':(t0-at)+' ms before the goto';let lastGoto=t0;
  page.on('request',req=>{asked.set(req,{at:Date.now(),kind:req.resourceType(),url:req.url(),status:null,end:null});if(req.isNavigationRequest()&&req.frame()===page.mainFrame())note('navigation asked',req.url())});
  page.on('requestfinished',req=>{const a=asked.get(req);if(a)a.end='finished'});
  page.on('framenavigated',f=>{if(f===page.mainFrame())note('navigated',f.url())});
  page.on('domcontentloaded',()=>note('DOM content loaded',page.url()));page.on('load',()=>note('load',page.url()));page.on('crash',()=>note('page crashed',page.url()));
  page.on('pageerror',e=>note('page error',String(e)));
  page.on('console',m=>{if(m.text().startsWith('[flow-reading] '))note('in the page',m.text().slice(15));else if(m.type()==='error'||m.type()==='warning'||m.text().startsWith('[vite]'))note('console '+m.type(),m.text())});
  page.on('requestfailed',req=>{const a=asked.get(req);if(a)a.end='failed';
    note('request failed',req.url()+' ('+(req.failure()?.errorText??'no reason given')+'); '+(a?'begun '+against(a.at)+'; kind '+a.kind+'; its answer: '+(a.status===null?'none came':'status '+a.status):'its beginning was not heard'))});
  page.on('response',res=>{const a=asked.get(res.request());if(a)a.status=res.status();if(res.status()>=400)note('response '+res.status(),res.url())});
  // A session to the browser, if one is at hand: its own words on the frames' loading. It listens only; it sends the page nothing.
  let session='not at hand';const sent=new Map();
  try{
    const cdp=await page.context().newCDPSession(page);await cdp.send('Page.enable');const main=(await cdp.send('Page.getFrameTree')).frameTree.frame.id;
    const frame=id=>id===main?'the main frame':'frame '+id;
    cdp.on('Page.frameRequestedNavigation',e=>note('browser session: a navigation was requested',frame(e.frameId)+', reason "'+e.reason+'", disposition "'+e.disposition+'", to '+e.url));
    cdp.on('Page.frameStartedLoading',e=>note('browser session: started loading',frame(e.frameId)));
    cdp.on('Page.frameStoppedLoading',e=>note('browser session: stopped loading',frame(e.frameId)));
    cdp.on('Page.frameNavigated',e=>note('browser session: navigated',frame(e.frame.id)+', type "'+e.type+'", to '+e.frame.url));
    // Who asked for each request (the parser, or which script or module), and whether a failure says canceled.
    await cdp.send('Network.enable');
    const by=i=>!i?'not said':i.type==='parser'?'the parser'+(i.url?' ('+i.url+(i.lineNumber===undefined?'':', line '+(i.lineNumber+1))+')':'')
      :'type "'+i.type+'"'+(i.url?', '+i.url+(i.lineNumber===undefined?'':', line '+(i.lineNumber+1)):'')+(i.stack?.callFrames?.length?', stack top '+(i.stack.callFrames[0].functionName||'(no name)')+' '+i.stack.callFrames[0].url+':'+(i.stack.callFrames[0].lineNumber+1):'');
    cdp.on('Network.requestWillBeSent',e=>sent.set(e.requestId,{at:Date.now(),url:e.request.url,by:by(e.initiator)}));
    cdp.on('Network.loadingFailed',e=>{const r=sent.get(e.requestId);note('browser session: loading failed',(r?.url??'request '+e.requestId+', its beginning not heard')+'; canceled: '+(e.canceled===true?'yes':e.canceled===false?'no':'not said')
      +'; "'+e.errorText+'"'+(e.blockedReason?'; blocked: '+e.blockedReason:'')+'; asked for by: '+(r?.by??'not heard'))});
    session='at hand; its words are in the list in order, each headed "browser session"';
  }catch(e){session='not at hand: '+String(e).split('\n')[0]}
  const within=(work,ms)=>{let timer;return Promise.race([work.then(v=>({ok:true,v}),e=>({ok:false,why:'it threw: '+String(e).split('\n')[0]})),
    new Promise(done=>{timer=setTimeout(()=>done({ok:false,why:'no answer within '+ms/1000+' s'}),ms)})]).finally(()=>clearTimeout(timer))};
  // The lines that a visit that passed and the visit that fell both give, in the same words, so that one can be read against the other.
  const kindsOf=items=>Object.entries(items.reduce((sum,a)=>({...sum,[a.kind]:(sum[a.kind]??0)+1}),{})).map(([k,n])=>n+' '+k).join(', ')||'none';
  const visitLines=async()=>{
    const out=[],mine=[...asked.values()].filter(a=>a.at>=t0),first=kind=>seen.find(x=>x.kind===kind)?.line.match(/^(\+\d+ ms)/)[1]??'not heard';
    out.push('asked for after the goto: '+mine.length+' requests: '+mine.filter(a=>a.end==='finished').length+' finished ('+kindsOf(mine.filter(a=>a.end==='finished'))+'), '+mine.filter(a=>a.end==='failed').length+' failed ('+kindsOf(mine.filter(a=>a.end==='failed'))+'), '
      +mine.filter(a=>a.end===null).length+' unanswered when this was read ('+kindsOf(mine.filter(a=>a.end===null))+')');
    out.push('as this script heard them: navigated '+first('navigated')+', DOM content loaded '+first('DOM content loaded')+', load '+first('load'));
    const doc=await within(page.evaluate(()=>({came:performance.getEntriesByType('navigation').map(e=>({type:e.type,status:e.responseStatus??null,dcl:Math.round(e.domContentLoadedEventStart),load:Math.round(e.loadEventStart)})),resources:performance.getEntriesByType('resource').length,
      scripts:[...document.scripts].map(x=>({type:x.type,src:x.getAttribute('src'),inline:x.textContent.length})),ready:document.readyState,rootChildren:document.getElementById('root')?.childElementCount??null,title:document.title,
      href:location.href,origin:performance.timeOrigin,body:document.body?{length:document.body.innerHTML.length,children:document.body.childElementCount}:null})),5000);
    if(!doc.ok)out.push('the document was NOT read: '+doc.why);
    else{
      out.push('the document: readyState "'+doc.v.ready+'", elements under #root '+doc.v.rootChildren+', title "'+doc.v.title+'", '+doc.v.resources+' resources in its own performance record');
      out.push('location.href '+doc.v.href+'; the body: '+(doc.v.body?doc.v.body.length+' characters of markup, '+doc.v.body.children+' elements directly in it':'none')
        +'; the inline module script '+(doc.v.scripts.some(x=>x.type==='module'&&x.src===null&&x.inline>0)?'still stands in the document':'does NOT stand in the document'));
      out.push('the document\'s time origin (performance.timeOrigin) against the goto\'s wall time, both by this machine\'s clock: '+(d=>d>=0?d+' ms after the goto':(-d)+' ms before the goto')(Math.round(doc.v.origin-t0)));
      for(const e of doc.v.came)out.push('how it came, by its own performance record: type "'+e.type+'", status '+(e.status===null?'not given':e.status)+', DOMContentLoaded at '+e.dcl+' ms, load at '+e.load+' ms of the document');
      out.push('script tags the document holds: '+doc.v.scripts.length+(doc.v.scripts.length?': '+doc.v.scripts.map(x=>'type "'+x.type+'", src '+(x.src===null?'none (inline, '+x.inline+' characters)':x.src)).join('; '):''));
    }
    out.push('all that was noted in this visit, in order: '+seen.length+(seen.length>80?', the last 80 given':''));
    for(const x of seen.slice(-80))out.push('  '+x.line);
    return out;
  };
  let control=null;
  const reading=async waited=>{
    const say=line=>console.log('timeout reading: '+line),list=(head,items)=>{say(head+': '+items.length);for(const item of items)say('  '+item)};
    say('the wait for '+waited+' timed out. Size: '+where.tier+' ('+where.size?.width+'x'+where.size?.height+'). Code being loaded: '+where.code+'. Address asked: '+where.address+'. The page\'s address now: '+page.url());
    const began=Date.now(),alive=await within(page.evaluate(()=>1+1),5000);
    say('a trivial evaluate (1+1), given 5 s: '+(alive.ok?'answered '+alive.v+' after '+(Date.now()-began)+' ms':'NOT answered: '+alive.why));
    const dom=await within(page.evaluate(()=>({mains:[...document.querySelectorAll('main')].map(m=>({screen:m.getAttribute('data-screen'),drawn:m.checkVisibility?m.checkVisibility():null,box:(b=>[b.x,b.y,b.width,b.height].map(v=>Math.round(v)))(m.getBoundingClientRect())})),
      heart:(h=>h?{screen:h.getAttribute('data-screen'),state:h.getAttribute('data-heart-state'),caseSlug:h.getAttribute('data-case')}:null)(document.querySelector('#priorbeat-heart')),
      came:performance.getEntriesByType('navigation').map(e=>({type:e.type,name:e.name,status:e.responseStatus??null})),resources:performance.getEntriesByType('resource').length,
      scripts:[...document.scripts].map(x=>({type:x.type,src:x.getAttribute('src'),inline:x.textContent.length})),
      ready:document.readyState,rootChildren:document.getElementById('root')?.childElementCount??null,title:document.title,size:[innerWidth,innerHeight]})),5000);
    if(!dom.ok)say('the page\'s mains were NOT read: '+dom.why);
    else{
      list('main elements present',dom.v.mains.map(m=>'data-screen "'+m.screen+'", '+(m.drawn===null?'drawn: not asked':m.drawn?'drawn':'not drawn')+', box [x, y, w, h] '+JSON.stringify(m.box)));
      say('the heart: '+(dom.v.heart?'data-screen "'+dom.v.heart.screen+'", data-heart-state "'+dom.v.heart.state+'", data-case "'+dom.v.heart.caseSlug+'"':'none in the page')
        +'. document.readyState "'+dom.v.ready+'"; elements under #root: '+dom.v.rootChildren+'; title "'+dom.v.title+'"; the window '+dom.v.size.join('x'));
      list('how the document came, by the page\'s own performance record (navigation entries)',dom.v.came.map(e=>'type "'+e.type+'", '+e.name+', status '+(e.status===null?'not given':e.status)));
      say('resources the page\'s own performance record holds for this document: '+dom.v.resources);
      list('script tags the document holds',dom.v.scripts.map(x=>'type "'+x.type+'", src '+(x.src===null?'none (inline, '+x.inline+' characters)':x.src)));
    }
    const workers=page.workers(),service=page.context().serviceWorkers();
    list('workers in the page',workers.map(w=>w.url()));list('service workers in the browser\'s context',service.map(w=>w.url()));
    // What was asked for after the goto, as this script heard of it. "Before the page navigated" is before the first "navigated" noted since the goto.
    const now=Date.now(),mine=[...asked.values()].filter(a=>a.at>=t0),navigated=seen.find(x=>x.kind==='navigated'),navigatedAt=navigated?t0+Number(navigated.line.match(/^\+(\d+) ms/)[1]):null;
    const kinds=items=>Object.entries(items.reduce((sum,a)=>({...sum,[a.kind]:(sum[a.kind]??0)+1}),{})).map(([k,n])=>n+' '+k).join(', ')||'none';
    const done=mine.filter(a=>a.end==='finished'),lost=mine.filter(a=>a.end==='failed'),open=mine.filter(a=>a.end===null);
    say('asked for after the goto: '+mine.length+' requests'+(navigatedAt===null?'':' ('+mine.filter(a=>a.at<navigatedAt).length+' of them before the page navigated)')+': '+done.length+' finished ('+kinds(done)+'), '+lost.length+' failed ('+kinds(lost)+'), '+open.length+' still unanswered at the timeout ('+kinds(open)+')');
    const row=a=>a.url+' (kind '+a.kind+'; begun '+against(a.at)+'; its answer: '+(a.status===null?'none came':'status '+a.status)+')';
    list('finished, of those asked for after the goto'+(done.length>40?', the first 40 of '+done.length:''),done.slice(0,40).map(row));
    list('answers of 400 and over, of those asked for after the goto',mine.filter(a=>a.status>=400).map(row));
    list('still unanswered at the timeout, of those asked for after the goto, with their ages',open.map(a=>row(a)+', age '+(now-a.at)+' ms'));
    const before=[...asked.values()].filter(a=>a.at<t0&&a.at>=lastGoto&&a.end!=='finished');
    list('asked for before the goto (by the page before) and not finished',before.map(a=>row(a)+', '+(a.end===null?'still unanswered':'failed')));
    say('a session to the browser: '+session);
    list('page errors, the script\'s own list, since the script began',errors);
    list('outside requests, the script\'s own list, since the script began',outside);
    const last=seen.map(x=>x.kind).lastIndexOf('navigation asked'),after=seen.slice(last<0?0:last);
    say('since the loop\'s last goto: '+seen.length+' things noted, '+seen.filter(x=>x.kind==='navigation asked').length+' of them a navigation of the page; the last navigation is '+(last<0?'none':'number '+(last+1)+' of the '+seen.length));
    for(const [kind,words] of [['page error','page errors'],['console error','console errors'],['request failed','failed requests']])list(words+' since the last navigation',after.filter(x=>x.kind===kind).map(x=>x.line));
    list('all that was noted since the loop\'s last goto, in order (navigations, loads, page errors, console errors and warnings and the server client\'s own words, failed requests, answers of 400 and over)'+(seen.length>120?', the last 120 of '+seen.length:''),seen.slice(-120).map(x=>x.line));
    list('the server\'s last lines'+(serverLines.length>40?', the last 40 of '+serverLines.length:''),serverLines.slice(-40).flatMap(l=>l.split('\n')));
    if(!control)say('THE CONTROL: none; no visit had passed before this one');
    else{say('THE CONTROL, the visit before, which passed: size '+control.where.tier+', code '+control.where.code+', address '+control.where.address+'; read '+control.at+' ms after its goto, when its checks had passed');for(const line of control.lines)say('  control: '+line)}
    say('THE SAME LINES FOR THIS VISIT, which fell:');for(const line of await visitLines())say('  this visit: '+line);
  };
  const wait=async(waited,work)=>{try{await work()}catch(e){if(e?.name==='TimeoutError')await reading(waited).catch(x=>console.log('timeout reading: the reading itself failed: '+String(x).split('\n')[0]));throw e}};
  const at=async code=>{await wait('main[data-screen="'+code+'"] to be visible',()=>page.locator('main[data-screen="'+code+'"]').waitFor());await wait('#priorbeat-heart[data-screen="'+code+'"] to be attached',()=>page.locator('#priorbeat-heart[data-screen="'+code+'"]').waitFor({state:'attached'}))};
  const all=cfg.screens.flatMap(s=>s.case?cfg.cases.list.filter(p=>p.screens.includes(s.code)).map(p=>({p,s,path:cfg.routes.app+s.pattern.replace('{case}',p.slug)})):[{s,path:cfg.routes.app+s.address}]);
  // Use real cold page loads for every supported address at each configured size.
  for(const [tier,size] of Object.entries(cfg.layout.sizes)){
    await page.setViewportSize(size);
    for(const {s,path,p} of all){
      where={tier,size,code:s.code,address:base+path};seen.length=0;for(const [req,a] of asked)if(a.at<t0)asked.delete(req);for(const [id,r] of sent)if(r.at<t0)sent.delete(id);lastGoto=t0;t0=Date.now();
      await page.goto(base+path);await at(s.code);
      assert.equal(await page.locator('#priorbeat-heart').getAttribute('data-heart-state'),s.heartState);
      assert.equal(await page.locator('#priorbeat-heart').getAttribute('data-case'),p?.slug??'');
      assert(await page.getByRole('button',{name:'Demo data',exact:true}).isVisible());
      assert(await page.locator('main h1').innerText());
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
      assert(!overflow,tier+' overflow '+path);
      if(looks&&((s.code==='FI-4'&&p.id===cfg.cases.demoCase)||s.code==='IN-2'))await page.screenshot({path:looks+'/'+tier+'-'+s.code+'-interface.png'});
      // The control for a later fall: this visit passed; its lines are kept. It reads the page once more and asks nothing of it.
      control={where,at:Date.now()-t0,lines:await visitLines().catch(e=>['the control was NOT read: '+String(e).split('\n')[0]])};
    }
    console.log(tier+': '+all.length+' permitted addresses, titles, states, chips; no page overflow.');
    for(const s of cfg.site.sections){
      await page.goto(base+'/#'+s.code.toLowerCase());await page.locator('#priorbeat-heart[data-section="'+s.code+'"]').waitFor({state:'attached'});
      assert(await page.locator('#title-'+s.code).isVisible());
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
      const bounds=await page.locator('#title-'+s.code).boundingBox();assert(bounds.y>=0&&bounds.y<size.height,tier+' section headline out of frame '+s.code);
      if(looks&&s.code==='S-1')await page.screenshot({path:looks+'/'+tier+'-site-interface.png'});
    }
  }
  await page.goto(base+'/#s-4');await page.locator('#priorbeat-heart[data-section="S-4"]').waitFor({state:'attached'});
  assert.equal(await page.locator('section[data-section]').count(),8);
  await page.locator('#s-4 a[href*="/wave/"]').click();await at('FI-4');
  const layer=page.getByRole('button',{name:'Wave',exact:true});assert.equal(await layer.getAttribute('aria-pressed'),'true');await layer.click();assert.equal(await layer.getAttribute('aria-pressed'),'false');
  const scrub=page.getByRole('slider',{name:'Scrub wave time in milliseconds'});await scrub.focus();await page.keyboard.press('End');assert.equal(await scrub.inputValue(),String(cfg.cases.wren.patient.beatLength.value));
  await page.getByRole('button',{name:'Play wave'}).click();await page.getByRole('button',{name:'Pause wave'}).click();
  await page.getByRole('button',{name:'Demo data',exact:true}).click();assert(await page.getByText(cfg.brand.footLine,{exact:true}).isVisible());
  assert.equal(await page.getByRole('link',{name:'Credits and licences'}).getAttribute('href'),'/credits/');assert.equal(creditsRequests,0);await page.keyboard.press('Escape');
  await page.goBack();await page.locator('#priorbeat-heart[data-section="S-4"]').waitFor({state:'attached'});
  await page.goForward();await at('FI-4');
  await page.getByRole('button',{name:'Screen index'}).click();await page.locator('dialog a[href$="cases/find/"]').click();await at('IN-3');
  await page.getByRole('searchbox').fill('Impossible match');assert(await page.getByText(/No cases match/).isVisible());await page.getByRole('button',{name:'Clear filters'}).click();
  await page.getByRole('link',{name:'Cases',exact:true}).first().click();await at('IN-2');
  await page.getByRole('button',{name:'Next cases'}).click();const gallery=page.getByRole('region',{name:'Case gallery'});assert(await gallery.evaluate(el=>el.scrollLeft>0));
  await gallery.focus();await page.keyboard.press('ArrowLeft');assert(await gallery.evaluate(el=>el.scrollLeft<2));
  await page.clock.install();await page.getByRole('button',{name:'Play the case'}).click();await at('TW-3');
  await page.clock.runFor(9300);await at('TW-4');await page.keyboard.press('Tab');assert(await page.getByRole('button',{name:'Resume'}).isVisible());
  await page.clock.runFor(10000);await at('TW-4');await page.getByRole('button',{name:'Resume'}).click();
  const timeline=cfg.guidedCase.steps.flatMap(step=>step.screens.map(code=>({code,ms:Math.ceil(step.seconds*1000/step.screens.length)})));
  for(let n=1;n<timeline.length-1;n++){await page.clock.runFor(timeline[n].ms+80);await at(timeline[n+1].code)}
  await page.clock.runFor(timeline.at(-1).ms+80);
  assert.equal(await page.getByLabel('Guided case',{exact:true}).count(),0);
  const state=await page.evaluate(()=>({count:window.mountCount,same:window.originalHeart===document.querySelector('#priorbeat-heart'),events:window.roomEvents.length}));
  assert.equal(state.count,1);assert(state.same);assert(state.events>=timeline.length);
  if(process.argv.includes('--axe')){
    let audits=0;
    for(const size of [cfg.layout.sizes.wide,cfg.layout.sizes.phone])for(const path of ['/#s-6',cfg.routes.app+'cases/',cfg.routes.app+cfg.screens.find(s=>s.code==='FI-4').address]){
      await page.setViewportSize(size);await page.goto(base+path);await page.locator('#priorbeat-heart').waitFor({state:'attached'});
      await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
      const failures=await page.evaluate(async()=>{const r=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target).slice(0,4)}))});
      assert.deepEqual(failures,[],size.width+' '+path+' '+JSON.stringify(failures));audits++;
    }
    console.log(audits+' axe-core WCAG A/AA automated audits: no violations detected (not a manual accessibility certification).');
  }
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  if(looks)console.log('Disposable interface-only captures (renderer absent): '+looks);
  console.log('Site deep link, eight sections, disclaimer, browser Back/Forward, screen index, filters, guided play/takeover/resume/end and persistent model: PASS.');
}finally{await browser?.close();await server.close()}
