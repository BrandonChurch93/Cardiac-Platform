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
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',req=>{if(req.url()===base+'/credits/')creditsRequests++;if(!req.url().startsWith(base)&&!req.url().startsWith('data:'))outside.push(req.url())});
  // What the page did since the loop's last goto, in the order it came, each with its ms since that goto.
  const seen=[];let t0=Date.now(),where={tier:null,size:null,code:null,address:null};
  const note=(kind,text)=>seen.push({kind,line:'+'+(Date.now()-t0)+' ms '+kind+': '+text});
  page.on('request',req=>{if(req.isNavigationRequest()&&req.frame()===page.mainFrame())note('navigation asked',req.url())});
  page.on('framenavigated',f=>{if(f===page.mainFrame())note('navigated',f.url())});
  page.on('domcontentloaded',()=>note('DOM content loaded',page.url()));page.on('load',()=>note('load',page.url()));page.on('crash',()=>note('page crashed',page.url()));
  page.on('pageerror',e=>note('page error',String(e)));
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning'||m.text().startsWith('[vite]'))note('console '+m.type(),m.text())});
  page.on('requestfailed',req=>note('request failed',req.url()+' ('+(req.failure()?.errorText??'no reason given')+')'));
  page.on('response',res=>{if(res.status()>=400)note('response '+res.status(),res.url())});
  const within=(work,ms)=>{let timer;return Promise.race([work.then(v=>({ok:true,v}),e=>({ok:false,why:'it threw: '+String(e).split('\n')[0]})),
    new Promise(done=>{timer=setTimeout(()=>done({ok:false,why:'no answer within '+ms/1000+' s'}),ms)})]).finally(()=>clearTimeout(timer))};
  const reading=async waited=>{
    const say=line=>console.log('timeout reading: '+line),list=(head,items)=>{say(head+': '+items.length);for(const item of items)say('  '+item)};
    say('the wait for '+waited+' timed out. Size: '+where.tier+' ('+where.size?.width+'x'+where.size?.height+'). Code being loaded: '+where.code+'. Address asked: '+where.address+'. The page\'s address now: '+page.url());
    const began=Date.now(),alive=await within(page.evaluate(()=>1+1),5000);
    say('a trivial evaluate (1+1), given 5 s: '+(alive.ok?'answered '+alive.v+' after '+(Date.now()-began)+' ms':'NOT answered: '+alive.why));
    const dom=await within(page.evaluate(()=>({mains:[...document.querySelectorAll('main')].map(m=>({screen:m.getAttribute('data-screen'),drawn:m.checkVisibility?m.checkVisibility():null,box:(b=>[b.x,b.y,b.width,b.height].map(v=>Math.round(v)))(m.getBoundingClientRect())})),
      heart:(h=>h?{screen:h.getAttribute('data-screen'),state:h.getAttribute('data-heart-state'),caseSlug:h.getAttribute('data-case')}:null)(document.querySelector('#priorbeat-heart')),
      ready:document.readyState,rootChildren:document.getElementById('root')?.childElementCount??null,title:document.title,size:[innerWidth,innerHeight]})),5000);
    if(!dom.ok)say('the page\'s mains were NOT read: '+dom.why);
    else{
      list('main elements present',dom.v.mains.map(m=>'data-screen "'+m.screen+'", '+(m.drawn===null?'drawn: not asked':m.drawn?'drawn':'not drawn')+', box [x, y, w, h] '+JSON.stringify(m.box)));
      say('the heart: '+(dom.v.heart?'data-screen "'+dom.v.heart.screen+'", data-heart-state "'+dom.v.heart.state+'", data-case "'+dom.v.heart.caseSlug+'"':'none in the page')
        +'. document.readyState "'+dom.v.ready+'"; elements under #root: '+dom.v.rootChildren+'; title "'+dom.v.title+'"; the window '+dom.v.size.join('x'));
    }
    list('page errors, the script\'s own list, since the script began',errors);
    list('outside requests, the script\'s own list, since the script began',outside);
    const last=seen.map(x=>x.kind).lastIndexOf('navigation asked'),after=seen.slice(last<0?0:last);
    say('since the loop\'s last goto: '+seen.length+' things noted, '+seen.filter(x=>x.kind==='navigation asked').length+' of them a navigation of the page; the last navigation is '+(last<0?'none':'number '+(last+1)+' of the '+seen.length));
    for(const [kind,words] of [['page error','page errors'],['console error','console errors'],['request failed','failed requests']])list(words+' since the last navigation',after.filter(x=>x.kind===kind).map(x=>x.line));
    list('all that was noted since the loop\'s last goto, in order (navigations, loads, page errors, console errors and warnings and the server client\'s own words, failed requests, answers of 400 and over)'+(seen.length>120?', the last 120 of '+seen.length:''),seen.slice(-120).map(x=>x.line));
    list('the server\'s last lines'+(serverLines.length>40?', the last 40 of '+serverLines.length:''),serverLines.slice(-40).flatMap(l=>l.split('\n')));
  };
  const wait=async(waited,work)=>{try{await work()}catch(e){if(e?.name==='TimeoutError')await reading(waited).catch(x=>console.log('timeout reading: the reading itself failed: '+String(x).split('\n')[0]));throw e}};
  const at=async code=>{await wait('main[data-screen="'+code+'"] to be visible',()=>page.locator('main[data-screen="'+code+'"]').waitFor());await wait('#priorbeat-heart[data-screen="'+code+'"] to be attached',()=>page.locator('#priorbeat-heart[data-screen="'+code+'"]').waitFor({state:'attached'}))};
  const all=cfg.screens.flatMap(s=>s.case?cfg.cases.list.filter(p=>p.screens.includes(s.code)).map(p=>({p,s,path:cfg.routes.app+s.pattern.replace('{case}',p.slug)})):[{s,path:cfg.routes.app+s.address}]);
  // Use real cold page loads for every supported address at each configured size.
  for(const [tier,size] of Object.entries(cfg.layout.sizes)){
    await page.setViewportSize(size);
    for(const {s,path,p} of all){
      where={tier,size,code:s.code,address:base+path};seen.length=0;t0=Date.now();
      await page.goto(base+path);await at(s.code);
      assert.equal(await page.locator('#priorbeat-heart').getAttribute('data-heart-state'),s.heartState);
      assert.equal(await page.locator('#priorbeat-heart').getAttribute('data-case'),p?.slug??'');
      assert(await page.getByRole('button',{name:'Demo data',exact:true}).isVisible());
      assert(await page.locator('main h1').innerText());
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
      assert(!overflow,tier+' overflow '+path);
      if(looks&&((s.code==='FI-4'&&p.id===cfg.cases.demoCase)||s.code==='IN-2'))await page.screenshot({path:looks+'/'+tier+'-'+s.code+'-interface.png'});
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
