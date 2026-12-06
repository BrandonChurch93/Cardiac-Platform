// node preview-host/prove.mjs OUTPUT-FOLDER REPORT-FOLDER [--first] [--window WIDTHxHEIGHT] [--only ADDRESS[,ADDRESS]] [--withhold-heart]
// One browser over the preview build, served by serve-copy.mjs as the private preview address serves it.
// It opens the site, enters the application, opens every address of config/showcase.json by its address,
// follows a link from each, goes Back and Forward, reloads one address reached by a link in each section,
// starts the three workers, and writes what it measured to REPORT-FOLDER/proof.json. --first: one address
// per section. --window: the window the one browser is given (1440x900 unless named); every row carries the
// window the page itself read (innerWidth x innerHeight) when the row was taken. It decides nothing: the numbers are for a reader.
import assert from 'node:assert/strict';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {serveCopy} from './serve-copy.mjs';
import {servedPath} from './served.mjs';

const out=resolve(process.argv[2]),reportDir=resolve(process.argv[3]),first=process.argv.includes('--first');
const withholdHeart=process.argv.includes('--withhold-heart');
const onlyArg=process.argv.indexOf('--only'),onlyValue=onlyArg>0?process.argv[onlyArg+1]:null;
if(onlyArg>0&&(!onlyValue||onlyValue.startsWith('--'))){
  console.error('--only takes an address, or addresses with commas between them, as config/showcase.json makes them (for example /app/case/c-0417/findings/rhythm/wave/). None was given. Nothing was run.');process.exit(2);}
const only=onlyValue?onlyValue.split(',').filter(Boolean):null;
const windowArg=process.argv.indexOf('--window'),windowAsked=windowArg>0?process.argv[windowArg+1]:'1440x900';
assert.match(windowAsked??'',/^\d+x\d+$/,'--window takes WIDTHxHEIGHT');
const [windowWidth,windowHeight]=windowAsked.split('x').map(Number);
mkdirSync(reportDir,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8'));
// The addresses, made as tools/route-files.mjs makes them.
const rows=new Map(),add=(url,code,title,group)=>{if(!rows.has(url))rows.set(url,{code,title,group});};
add(cfg.routes.site,'site',cfg.site.sections[0].headline,'site');add(cfg.routes.app,'IN-2','Cases','IN');
for(const s of cfg.screens){
  add(cfg.routes.app+s.address,s.code,s.name,s.group);
  if(s.pattern.includes('{case}'))for(const c of cfg.cases.list.filter(c=>c.screens.includes(s.code)))add(cfg.routes.app+s.pattern.replace('{case}',c.slug),s.code,s.name,s.group);
}
const app=[...rows].filter(([url])=>url!==cfg.routes.site&&url!==cfg.routes.app).map(([url,row])=>({url,...row}));
const title=row=>row.title+' | '+cfg.brand.name;
if(only){
  const unknown=only.filter(u=>!app.some(a=>a.url===u));
  if(unknown.length){console.error('--only names an address the application does not have: '+unknown.join(', ')+'. Nothing was run.');process.exit(2);}
  console.log('THIS RUN OPENS ONLY '+only.length+' OF THE '+app.length+' APPLICATION ADDRESSES (--only '+only.join(',')+'). It is not a pass, and its figures of addresses reached by a link do not apply.');
}

const {server,origin,mount}=await serveCopy(out);
const rootUrl=origin+mount,real=url=>rootUrl+servedPath(url).slice(1)+'index.html',short=u=>String(u).split(rootUrl).join('<root>/');
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking']});
const page=await (await browser.newContext({viewport:{width:windowWidth,height:windowHeight}})).newPage();
const trouble=[],requests={count:0,outsideTheSite:0,byType:{}};let where='start';
page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')trouble.push({at:where,kind:'console '+m.type(),text:short(m.text()).slice(0,400)});});
page.on('pageerror',e=>trouble.push({at:where,kind:'page error',text:short(e).slice(0,400)}));
page.on('requestfailed',r=>trouble.push({at:where,kind:'request failed',text:short(r.url())+' '+(r.failure()?.errorText??'')}));
page.on('response',r=>{requests.count++;const t=r.request().resourceType();requests.byType[t]=(requests.byType[t]??0)+1;
  if(!r.url().startsWith(rootUrl)&&!/^(data|blob):/.test(r.url()))requests.outsideTheSite=(requests.outsideTheSite??0)+1;
  if(r.status()>=400)trouble.push({at:where,kind:'status '+r.status(),text:short(r.url())});});
await page.addInitScript(()=>{
  const N=window.Worker;window.__workers=[];
  window.Worker=class extends N{constructor(u,o){super(u,o);const rec={url:decodeURIComponent(String(u)),made:performance.now(),messages:0,errors:0,ended:false};window.__workers.push(rec);this.__rec=rec;
    this.addEventListener('message',()=>rec.messages++);this.addEventListener('error',()=>rec.errors++);}
    terminate(){if(this.__rec&&!this.__rec.messages)this.__rec.ended=true;return super.terminate();}};
});
// --withhold-heart: every canvas is refused a WebGL context, so the scene cannot draw. For proving the heart's mark red.
if(withholdHeart)await page.addInitScript(()=>{
  for(const C of [window.HTMLCanvasElement,window.OffscreenCanvas])if(C){const get=C.prototype.getContext;
    C.prototype.getContext=function(kind,...rest){return /webgl/i.test(String(kind))?null:get.call(this,kind,...rest);};}
});
await page.addInitScript(()=>{
  const H=window.__heart={drawn:[],envelopes:[],notKept:0,notCounted:0,why:{notFromTheHeartsHost:0,versionNot1:0,pictureMsNotAFiniteNumber:0},fullMs:null,fullAt:null,words:[]};
  const look=()=>{const word=document.getElementById('priorbeat-heart')?.getAttribute('data-surface-detail');
    if(word&&!H.words.includes(word))H.words.push(word);
    // fullMs: the document's first look at which the host read "full". fullAt: the first such look at or after window.__heartSince.
    if(word==='full'){const now=performance.now(),since=window.__heartSince??0;if(H.fullMs===null)H.fullMs=Math.round(now);if(H.fullAt===null||H.fullAt<since)H.fullAt=now;}};
  H.look=look;
  document.addEventListener('priorbeat:drawn',e=>{
    const d=e.detail;
    // KEPT: the times of at most 20000 drawn pictures of a document. One heard after that is counted in notKept and its time is lost.
    if(e.target?.id==='priorbeat-heart'&&d?.version===1&&Number.isFinite(d.pictureMs)){if(H.drawn.length<20000){const now=performance.now();H.drawn.push(now);if(d.envelope)H.envelopes.push(now);}else H.notKept++;}
    else{H.notCounted++;if(e.target?.id!=='priorbeat-heart')H.why.notFromTheHeartsHost++;else if(d?.version!==1)H.why.versionNot1++;else H.why.pictureMsNotAFiniteNumber++;}
    look();queueMicrotask(look);
  },true);
  setInterval(look,100);
});
await page.addInitScript(()=>{
  const L=window.__layers={began:null,said:[],ended:null,waits:null,wave:null};
  setInterval(()=>{
    const now=Math.round(performance.now()),host=document.getElementById('priorbeat-heart'),waits=host?.getAttribute('data-heart-waits');if(waits)L.waits=waits;
    if(L.wave===null&&(host?.getAttribute('data-tissue-layers')??'').split(' ').includes('wave'))L.wave=now;
    const panel=document.querySelector('section[aria-label="Layer switches"]');if(!panel)return;if(L.began===null)L.began=now;
    const names=[...panel.querySelectorAll('small')].filter(s=>s.textContent.trim()==='Loading').map(s=>s.parentElement?.childNodes[0]?.textContent?.trim()||'?');
    for(const n of names)if(!L.said.includes(n))L.said.push(n);
    if(names.length)L.ended=null;else if(L.ended===null)L.ended=now;
  },100);
});
const workerName=u=>u.match(/assets\/([A-Za-z.-]+?)-[A-Za-z0-9_-]{8}\.js/)?.[1]??u.slice(0,60);
const workersSeen={};
// A worker is "neither" only if it is at least as old as the wait given to it and has neither answered, failed nor been
// ended; one made later than that is "too young to say" (the wait below returns at once while no worker exists yet).
const WORKER_WAIT=6000;
// Each record of a worker lives in its document; count it once, when the document is about to be left or read.
const tallyWorkers=async()=>{
  await page.waitForLoadState('networkidle',{timeout:8000}).catch(()=>{});
  await page.waitForFunction(()=>(window.__workers??[]).every(w=>w.messages>0||w.errors>0||w.ended),null,{timeout:WORKER_WAIT}).catch(()=>{});
  for(const w of await page.evaluate(()=>{const list=window.__workers??[];window.__workers=[];window.__tallied=(window.__tallied??[]).concat(list);const now=performance.now();return list.map(w=>({...w,ageMs:Math.round(now-w.made)}));})){
  const k=workerName(w.url),r=workersSeen[k]??={started:0,answered:0,endedByThePageBeforeAnAnswer:0,tooYoungToSay:0,neither:0,errors:0,by:new Set()};
  r.started++;if(w.messages>0)r.answered++;else if(w.ended)r.endedByThePageBeforeAnAnswer++;else if(w.ageMs<WORKER_WAIT){r.tooYoungToSay++;(r.tooYoungAt??=[]).push(short(page.url())+' before: '+where+', '+w.ageMs+' ms old');}else{r.neither++;(r.neitherAt??=[]).push(short(page.url())+' before: '+where+', '+w.ageMs+' ms old');}r.errors+=w.errors;r.by.add(w.url.startsWith('data:text/javascript,import ')?'data: module worker importing the file':short(w.url).slice(0,80));}
};
const see=()=>page.evaluate(()=>({href:location.href,path:window.__pbHost?.path()??null,title:document.title,h1:document.querySelector('h1')?.textContent?.trim().slice(0,80)??null,
  meta:document.querySelector('meta[name="priorbeat-route"]')?.content??null,notFound:/Screen not found/i.test(document.body.innerText),
  fromSlash:document.querySelectorAll('a[href^="/"]').length,leaves:document.querySelectorAll('a[target]:not([target="_self"]),form[target]:not([target="_self"])').length,
  pictures:[...document.images].map(i=>[i.complete&&i.naturalWidth>0,i.src.split(':')[0]]),
  links:[...document.querySelectorAll('a[href]')].map(a=>{const u=window.__pbHost.virtual(a.href);return u.origin===location.origin?u.pathname:null;}).filter(Boolean)}));
const known=new Set([...rows.keys(),cfg.routes.probe,'/credits/']),astray=seen=>[...new Set(seen.links.filter(l=>!known.has(l)&&!/\.[a-z0-9]+$/i.test(l)))];
const lean=({links,pictures,...rest})=>({...rest,pictures:pictures.length,picturesLoaded:pictures.filter(p=>p[0]).length,pictureKinds:[...new Set(pictures.map(p=>p[1]))],linksAstray:astray({links})});
// The heart of a row. THE MARK is the product's own word and the scene's own report together:
//   1. data-surface-detail="full" on #priorbeat-heart (the product's host of the heart) at the moment of the reading, and
//   2. a drawn picture: at least one priorbeat:drawn event whose target is #priorbeat-heart, heard by a capturing listener
//      on the document that is put there before any script of the page, whose detail.version is 1 and whose
//      detail.pictureMs is a finite number, at or after the row's navigation (the document's start for a row opened by
//      address; the press of the link for the entry, which keeps its document).
// The scene sends that event in the call that drew a picture, straight after the draw (src/core/scene-readout.ts), so
// 2 tests that the scene's draw call ran and reported it; it does not test what the picture shows. The pass waits for
// both up to HEART_LIMIT ms from the moment the row has settled. Every row says in words "heart read" or "no heart",
// and a "no heart" says which: "no heart host" (no such host in the page at the limit) or "limit reached" with the half
// or halves that were missing. The two halves are carried and printed separately, each with its ms from navigation
// (to "full": the first look, every 100 ms and at each drawn picture, at which the host read "full").
// THE COLOUR SHARE IS A READING ONLY: one photograph of the largest canvas with a box inside the host, taken when the
// mark is reached (or at the limit), and the share of its pixels that pass r>90, r-b>30, r-g>10. It decides nothing:
// light that is not tissue passes that rule too.
const HEART_LIMIT=30000,HEART_MARK='data-surface-detail="full" on #priorbeat-heart together with a drawn picture (a priorbeat:drawn event from it)';
async function heart(){
  const start=Date.now();
  for(;;){
    const r=await page.evaluate(()=>{
      const H=window.__heart;H.look();const since=window.__heartSince??0,settled=window.__heartSettled??null,host=document.getElementById('priorbeat-heart'),after=H.drawn.filter(ms=>ms>=since),later=settled===null?null:H.drawn.filter(ms=>ms>=settled);
      const boxes=host?[...host.querySelectorAll('canvas')].map(c=>c.getBoundingClientRect()).filter(b=>b.width>50&&b.height>50&&b.bottom>0&&b.top<innerHeight&&b.right>0&&b.left<innerWidth):[];
      const b=boxes.sort((a,b)=>b.width*b.height-a.width*a.height)[0],x=b?Math.max(0,b.left):0,y=b?Math.max(0,b.top):0;
      return {host:!!host,detail:host?.getAttribute('data-surface-detail')??null,fullMs:H.fullAt!==null&&H.fullAt>=since?Math.round(H.fullAt):null,words:H.words,since:Math.round(since),drawn:after.length,drawnMs:after.length?Math.round(after[0]):null,
        withEnvelope:H.envelopes.filter(ms=>ms>=since).length,notCounted:H.notCounted,why:H.why,notKept:H.notKept,
        settled:settled===null?null:Math.round(settled),later:later?later.length:null,laterMs:later&&later.length?Math.round(later[0]):null,laterWithEnvelope:settled===null?null:H.envelopes.filter(ms=>ms>=settled).length,box:b?{x,y,width:Math.min(innerWidth,b.right)-x,height:Math.min(innerHeight,b.bottom)-y}:null};});
    // Where a later moment has been set (the entry: the cases screen has settled), the mark rests on the pictures drawn from it.
    const full=r.detail==='full',drew=(r.later===null?r.drawn:r.later)>0,waitedMs=Date.now()-start;
    if(full&&drew||waitedMs>HEART_LIMIT){
      let colour=null;
      if(r.box){
        const {data,info}=await sharp(await page.screenshot({clip:r.box})).raw().toBuffer({resolveWithObject:true});let red=0;
        for(let i=0;i<data.length;i+=info.channels){const R=data[i],G=data[i+1],B=data[i+2];if(R>90&&R-B>30&&R-G>10)red++;}
        colour={canvas:[info.width,info.height],tissuePixels:red,share:Number((red/(info.width*info.height)).toFixed(4))};
      }
      const halves={surfaceDetail:r.detail,surfaceDetailWordsSeen:r.words,full,fullMs:full?r.fullMs:null,drawnPicture:drew,drawnPictures:r.drawn,drawnMs:r.drawnMs,
        drawnWithEnvelope:r.withEnvelope,eventsNotCounted:r.notCounted,eventsNotCountedWhy:r.why,drawnTimesNotKept:r.notKept,sinceMs:r.since,
        settledMs:r.settled,drawnPicturesSinceSettled:r.later,drawnSinceSettledMs:r.laterMs,drawnSinceSettledWithEnvelope:r.laterWithEnvelope,waitedMs,colour};
      if(full&&drew)return {said:'heart read',...halves};
      return {said:'no heart',what:!r.host?'no heart host':'limit reached: '+[full?null:'data-surface-detail did not read "full" (it read '+(r.detail===null?'nothing':'"'+r.detail+'"')+')',drew?null:'no drawn picture was heard'+(r.later===null?'':' from the settling of the screen')+(r.notKept?' (THE LIMIT OF 20000 KEPT TIMES WAS REACHED)':'')].filter(Boolean).join(' and '),...halves};
    }
    await page.waitForTimeout(250);
  }
}
// The layers of a row. The mark read is the rows' own text: a row of the product's Layers panel
// (section[aria-label="Layer switches"]) that says "Loading" in its small. The scene's mark data-heart-ready is NOT
// the mark: on a moving page, which is every page of this pass, a layer on its way does not hold it (src/core/README.md).
// The watch is in every document from its first script (the init script above) and looks every 100 ms. All its
// milliseconds are from the navigation of that document (performance.now()). It keeps: when the panel was first seen,
// when no row said "Loading" any more (begun again if one says it again), the rows that said it, the last words of
// data-heart-waits, and when the host's data-tissue-layers first named wave. After the row's heart has been read the
// pass says in words "no layer rows" (no such panel in the page then), "layers read" (no row has said "Loading" for
// 500 ms) or "limit reached" (LAYER_LIMIT ms from navigation), with the milliseconds.
const LAYER_LIMIT=60000,LAYER_MARK='the rows\' own text: "Loading" in section[aria-label="Layer switches"]';
async function layers(){
  for(;;){
    const r=await page.evaluate(()=>{
      const L=window.__layers,now=Math.round(performance.now()),host=document.getElementById('priorbeat-heart'),panel=document.querySelector('section[aria-label="Layer switches"]');
      const rows={};if(panel){
        for(const b of panel.querySelectorAll('[role="switch"]'))rows[b.getAttribute('aria-label')]='switch '+(b.getAttribute('aria-checked')==='true'?'on':'off');
        for(const s of panel.querySelectorAll('small'))rows[s.parentElement?.childNodes[0]?.textContent?.trim()||'?']=s.textContent.trim();}
      return {now,panel:!!panel,began:L.began,ended:L.ended,saidLoading:L.said,rows,host:host?{ready:host.getAttribute('data-heart-ready'),waitsLastSeen:L.waits,
        tissueReason:host.getAttribute('data-tissue-reason'),tissueLayers:host.getAttribute('data-tissue-layers'),waveInTissueLayersMs:L.wave}:null};});
    const rest={mark:LAYER_MARK,rowsThatSaidLoading:r.saidLoading,rowsAtTheEnd:r.rows,host:r.host};
    if(!r.panel)return {said:'no layer rows',waitedMs:r.now,...rest};
    // A panel no row of which was ever seen to say "Loading" has no loading time: it is said apart, with the ms of its reading.
    if(r.ended!==null&&r.now-r.ended>=500)return r.saidLoading.length?{said:'layers read',loadingMs:r.ended,panelMs:r.began,...rest}:{said:'no row said Loading',waitedMs:r.now,panelMs:r.began,...rest};
    if(r.now>LAYER_LIMIT)return {said:'limit reached',what:'a row still said "Loading"',waitedMs:r.now,panelMs:r.began,...rest};
    await page.waitForTimeout(200);
  }
}
const settle=async want=>{try{await page.waitForFunction(t=>document.title===t&&!!document.querySelector('h1'),want,{timeout:10000});return true;}catch{return false;}};
const report={made:new Date().toISOString(),output:out,mount,first,only,pages:[],reloads:[],workers:{},heart:{},environment:{},windowAsked,heartLimitMs:HEART_LIMIT,heartMark:HEART_MARK,heartWithheld:withholdHeart,layerLimitMs:LAYER_LIMIT,layerMark:LAYER_MARK};

// 1. The site.
where='site';await page.goto(real(cfg.routes.site),{waitUntil:'load'});
const siteOk=await settle(title(rows.get(cfg.routes.site)));report.heart.site=await heart();
report.environment=await page.evaluate(()=>{const tried=name=>{try{void window[name];return 'read';}catch(e){return e.name;}};
  return {windowOrigin:window.origin,locationOrigin:location.origin,localStorage:tried('localStorage'),sessionStorage:tried('sessionStorage'),appendedByHost:window.__standInAppended??0,
    top:window.top===window,frames:window.length};});
report.site={...lean(await see()),settled:siteOk};await page.waitForTimeout(1500);await tallyWorkers();
await page.screenshot({path:join(reportDir,'site.png')});
// 2. Into the application by the site's own link.
where='site link to the application';
const entered=await page.evaluate(()=>{const a=[...document.querySelectorAll('a[href]')].find(a=>window.__pbHost.virtual(a.href).pathname==='/app/cases/');if(!a)return null;const href=a.href;window.__heartSince=performance.now();a.click();return href;});
const enteredOk=entered&&await settle(title(rows.get(cfg.routes.app+'cases/')));
// The site can meet both halves of the mark for the entry: its host may read "full" before the press and one picture
// may be drawn between the press and the cases screen. So the entry's mark rests on the pictures drawn from here on.
await page.evaluate(()=>{window.__heartSettled=performance.now();});
await page.waitForFunction(()=>[...document.querySelectorAll('img[data-case-atlas-image]')].some(i=>i.complete&&i.naturalWidth>0),null,{timeout:8000}).catch(()=>{});
report.entry={link:short(entered),...lean(await see()),settled:!!enteredOk,heart:await heart()};
await page.screenshot({path:join(reportDir,'cases.png')});
where='reload after entering';await tallyWorkers();await page.reload({waitUntil:'load'});
report.entry.reload={settled:await settle(title(rows.get(cfg.routes.app+'cases/'))),...lean(await see())};

// 3. Every application address: by its address, by a link from it, Back, Forward; one reload in each section.
const groupsDone=new Set(),reachedByLink=new Set(['/app/cases/']);
const list=only?app.filter(a=>only.includes(a.url)):first?app.filter(a=>{if(groupsDone.has(a.group))return false;groupsDone.add(a.group);return true;}):app;groupsDone.clear();
for(const a of list){
  where=a.url;await tallyWorkers();
  const response=await page.goto(real(a.url),{waitUntil:'load'}),ok=await settle(title(a)),seen=await see();
  const row={url:a.url,code:a.code,group:a.group,window:await page.evaluate(()=>innerWidth+'x'+innerHeight),status:response?.status()??null,settled:ok,address:short(seen.href),path:seen.path,meta:seen.meta,h1:seen.h1,notFound:seen.notFound,
    fromSlash:seen.fromSlash,leaves:seen.leaves,linksAstray:astray(seen),pictures:seen.pictures.length,picturesLoaded:seen.pictures.filter(p=>p[0]).length,heart:await heart(),layers:await layers()};
  // An address in a folder the host does not serve under its own name: a reload on that screen, at its served address.
  if(servedPath(a.url)!==a.url){
    where=a.url+' (reload at its served address)';await tallyWorkers();const again=await page.reload({waitUntil:'load'}),reOk=await settle(title(a)),re=await see();
    row.servedAs=short(seen.href);row.reloadThere={status:again?.status()??null,settled:reOk,sameAddress:re.href===seen.href,path:re.path,meta:re.meta,notFound:re.notFound};
  }
  // A link of this page that the product takes itself and that leads to another address.
  where=a.url+' (link)';
  const pick=want=>page.evaluate(({known,want,app})=>{
    const here=window.__pbHost.path(),all=[...document.querySelectorAll('a[href]')].filter(a=>{const u=window.__pbHost.virtual(a.href);return u.origin===location.origin&&known.includes(u.pathname)&&u.pathname!==here&&!a.target&&!a.hasAttribute('download');});
    const path=a=>window.__pbHost.virtual(a.href).pathname;
    const a=want?all.find(a=>want.includes(path(a))):all.find(a=>path(a).startsWith(app))??all[0];
    if(!a)return null;const u=window.__pbHost.virtual(a.href),href=a.href;a.click();return {href,path:u.pathname,hash:u.hash};},{known:[...rows.keys()],want,app:cfg.routes.app});
  const fresh=()=>app.map(x=>x.url).filter(u=>!reachedByLink.has(u)&&u!==a.url);
  // Every link of this page to an address no link has reached yet: taken, looked at, and left by Back.
  row.more=[];
  for(let n=0;n<(first?2:16);n++){
    const extra=await pick(fresh());if(!extra)break;
    const t=rows.get(extra.path),okThere=await settle(title(t)),there=await see();
    const good=okThere&&there.href===extra.href&&there.path===extra.path&&!there.notFound;if(good)reachedByLink.add(extra.path);
    where=a.url+' (Back from '+extra.path+')';await tallyWorkers();await page.goBack({waitUntil:'load'});
    const okBack=await settle(title(a)),b=await see();
    row.more.push({to:extra.path,good,astray:astray(there),back:okBack&&b.href===seen.href});
    if(!good||!(okBack&&b.href===seen.href)){if(!(okBack&&b.href===seen.href))await page.goto(real(a.url),{waitUntil:'load'}),await settle(title(a));break;}
    where=a.url+' (link)';
  }
  // The link for Back, Forward and the section's reload: an address of this same section where the page has one.
  const link=(groupsDone.has(a.group)?null:await pick(app.filter(x=>x.group===a.group&&x.url!==a.url).map(x=>x.url)))??await pick(null);
  if(link){
    const target=rows.get(link.path),linkOk=await settle(title(target)),after=await see();
    row.link={to:link.path,settled:linkOk,address:short(after.href),addressIsTheLinks:after.href===link.href,path:after.path,notFound:after.notFound,linksAstray:astray(after)};
    if(linkOk&&after.path===link.path&&link.path.startsWith(cfg.routes.app))reachedByLink.add(link.path);
    if(!groupsDone.has(a.group)){
      groupsDone.add(a.group);where=a.url+' (reload at '+link.path+')';await tallyWorkers();await page.reload({waitUntil:'load'});
      const reloadOk=await settle(title(target)),re=await see();
      report.reloads.push({section:a.group,address:short(re.href),path:re.path,settled:reloadOk,notFound:re.notFound,sameAddress:re.href===after.href,linksAstray:astray(re)});
    }
    where=a.url+' (Back)';await tallyWorkers();await page.goBack({waitUntil:'load'});
    const backOk=await settle(title(a)),back=await see();row.back={settled:backOk,path:back.path,sameAddress:back.href===seen.href,notFound:back.notFound};
    where=a.url+' (Forward)';await tallyWorkers();await page.goForward({waitUntil:'load'});
    const forwardOk=await settle(title(target)),forward=await see();row.forward={settled:forwardOk,path:forward.path,sameAddress:forward.href===after.href,notFound:forward.notFound};
  }else row.link=null;
  report.pages.push(row);
}
// 4. The credits page, by the product's own link to it.
where='credits link';await tallyWorkers();
const creditsFrom=app.find(a=>a.group==='SY');await page.goto(real(creditsFrom.url),{waitUntil:'load'});await settle(title(creditsFrom));
const credits=await page.evaluate(()=>{const a=[...document.querySelectorAll('a[href]')].find(a=>window.__pbHost.virtual(a.href).pathname==='/credits/');if(!a)return null;const href=a.href;a.click();return href;});
if(credits){await page.waitForURL(u=>String(u)===credits,{timeout:10000}).catch(()=>{});await page.waitForLoadState('load').catch(()=>{});}
report.credits={from:creditsFrom.url,link:short(credits),address:short(page.url()),h1:await page.evaluate(()=>document.querySelector('h1')?.textContent?.trim().slice(0,80)??null),
  fromSlash:await page.evaluate(()=>document.querySelectorAll('a[href^="/"]').length)};
// 5. The third worker: the local study of the plan.
where='local study';await tallyWorkers();
const study=app.find(a=>a.code==='PL-1');await page.goto(real(study.url),{waitUntil:'load'});await settle(title(study));
const button=page.locator('[data-guide-target="run-study"]').first();
let studyResult={button:await button.count()};
if(studyResult.button){
  await button.scrollIntoViewIfNeeded();await button.click();
  try{await page.waitForFunction(()=>(window.__workers??[]).some(w=>w.messages>0)&&!document.querySelector('[data-guide-target="run-study"]')?.disabled&&!/Starting the local worker|Tested \d+ of \d+ sites/.test(document.body.innerText),null,{timeout:60000});studyResult.finished=true;}
  catch{studyResult.finished=false;}
  studyResult.text=await page.evaluate(()=>document.querySelector('[aria-label="Local wall study"]')?.innerText.replace(/\s+/g,' ').slice(0,300)??null);
  studyResult.failedWords=/could not finish/.test(studyResult.text??'');
}
report.study=studyResult;await tallyWorkers();
report.requests=requests;report.trouble=trouble;
report.reachedByLink=[...reachedByLink].sort();report.notReachedByLink=first||only?null:app.map(a=>a.url).filter(u=>!reachedByLink.has(u));
// 6. The site's chapter 4 (S-4, the wave). The site has no Layers panel and so no Wave row: the marks read there are
// the chapter's own data-current and the host's data-tissue-layers naming wave, in ms from navigation. That is THE
// HOST'S WORD that the wave is in the picture; no pixel of the picture is read for it.
where='site chapter 4';
try{
  await tallyWorkers();await page.goto(real(cfg.routes.site),{waitUntil:'load'});await settle(title(rows.get(cfg.routes.site)));
  const asked=await page.evaluate(()=>{const s=document.getElementById('s-4');if(!s)return null;s.scrollIntoView({block:'start'});return Math.round(performance.now());});
  if(asked===null)report.siteChapter4={said:'no chapter 4'};
  else{
    const t=Date.now();let r;
    for(;;){
      r=await page.evaluate(()=>{const host=document.getElementById('priorbeat-heart'),s=document.querySelector('section[data-section="S-4"]');
        return {now:Math.round(performance.now()),current:s?.hasAttribute('data-current')??false,layerRows:document.querySelectorAll('section[aria-label="Layer switches"]').length,
          heartState:host?.getAttribute('data-heart-state')??null,tissueLayers:host?.getAttribute('data-tissue-layers')??null,tissueReason:host?.getAttribute('data-tissue-reason')??null,ready:host?.getAttribute('data-heart-ready')??null};});
      if(r.current&&(r.tissueLayers??'').split(' ').includes('wave')||Date.now()-t>30000)break;
      await page.waitForTimeout(100);
    }
    const wave=(r.tissueLayers??'').split(' ').includes('wave');
    report.siteChapter4={said:r.current&&wave?'the host names wave':'limit reached',whatItIs:'the host\'s word (data-tissue-layers), not a reading of the picture',scrolledAtMs:asked,readAtMs:r.now,msAfterTheScroll:r.now-asked,chapterCurrent:r.current,layerPanels:r.layerRows,host:{heartState:r.heartState,tissueLayers:r.tissueLayers,tissueReason:r.tissueReason,ready:r.ready}};
    await page.screenshot({path:join(reportDir,'site-chapter-4.png')});
  }
}catch(e){report.siteChapter4={said:'the step failed',error:String(e).slice(0,300)};}
// The workers are tallied last, after chapter 4, so that the workers of its document are counted too.
where='end, after site chapter 4';await tallyWorkers().catch(()=>{});
for(const [k,v] of Object.entries(workersSeen))report.workers[k]={...v,by:[...v.by]};
await browser.close();server.close();
writeFileSync(join(reportDir,'proof.json'),JSON.stringify(report,null,1));
const bad=report.pages.filter(p=>!p.settled||p.notFound||p.status!==200||p.path!==p.url||p.meta!==p.code||p.fromSlash||p.leaves||p.linksAstray.length);
const more=report.pages.flatMap(p=>p.more.map(m=>({from:p.url,...m})));
const badMoves=report.pages.filter(p=>p.link&&!(p.link.settled&&p.link.addressIsTheLinks&&!p.link.notFound&&!p.link.linksAstray.length&&p.back.settled&&p.back.sameAddress&&p.forward.settled&&p.forward.sameAddress));
const windows={};for(const p of report.pages)windows[p.window]=(windows[p.window]??0)+1;
console.log('window asked: '+windowAsked+'; window read by the page on each row opened by address: '+JSON.stringify(windows));
console.log('addresses opened by address: '+report.pages.length+'; not as they should be: '+bad.length+(bad.length?' ('+bad.map(p=>p.url).join(', ')+')':''));
const moved=report.pages.filter(p=>p.servedAs),badMoved=moved.filter(p=>bad.includes(p)||!p.servedAs.includes(servedPath(p.url).slice(1))||!(p.reloadThere.status===200&&p.reloadThere.settled&&p.reloadThere.sameAddress&&p.reloadThere.path===p.url&&p.reloadThere.meta===p.code&&!p.reloadThere.notFound));
console.log('addresses in a folder the host does not serve under its own name: '+moved.length+'; opened by the served address, speaking their own, and reloaded there: '+moved.length+'; not as they should be: '+badMoved.length+(moved.length?' ('+moved.map(p=>p.url+' at '+p.servedAs).join(', ')+')':''));
console.log('link, Back and Forward tried from: '+report.pages.filter(p=>p.link).length+'; no link found on: '+report.pages.filter(p=>!p.link).length+'; not as they should be: '+badMoves.length+(badMoves.length?' ('+badMoves.map(p=>p.url).join(', ')+')':''));
console.log('further links taken and left by Back: '+more.length+'; not as they should be: '+more.filter(m=>!m.good||!m.back||m.astray.length).length);
console.log('site: '+JSON.stringify(report.site));console.log('entry: '+JSON.stringify(report.entry));
console.log('application addresses reached by a link: '+report.reachedByLink.length+(only?'; of how many, and how many were not reached: does not apply to a run with --only':first?'':' of '+app.length+'; not reached by a link: '+report.notReachedByLink.length));
console.log('reloads at an address reached by a link: '+report.reloads.length+'; not as they should be: '+report.reloads.filter(r=>!r.settled||!r.sameAddress||r.notFound||r.linksAstray.length).length+' ('+report.reloads.map(r=>r.section+' '+r.path).join(', ')+')');
const hearts=report.pages.map(p=>({url:p.url,...p.heart})),read=hearts.filter(h=>h.said==='heart read'),ms=(list,k)=>{const v=list.map(h=>h[k]).filter(n=>n!==null&&n!==undefined).sort((a,b)=>a-b);return v.length?v[0]+' / '+v[v.length>>1]+' / '+v[v.length-1]:'none';};
const noHeart=hearts.filter(h=>h.said==='no heart'),heartWords=h=>h.said+(h.what?' ('+h.what+')':'')+' | surface detail '+(h.surfaceDetail===null?'not there':'"'+h.surfaceDetail+'"')+(h.fullMs!==null?' first at '+h.fullMs+' ms':'')+', words seen: '+(h.surfaceDetailWordsSeen.join(', ')||'none')
  +' | drawn pictures heard '+h.drawnPictures+(h.drawnMs!==null?', first at '+h.drawnMs+' ms':'')+', with an envelope '+h.drawnWithEnvelope
  +(h.settledMs===null?'':'; from the settling of the cases screen, at '+h.settledMs+' ms, on which the mark rests: '+h.drawnPicturesSinceSettled+(h.drawnSinceSettledMs!==null?', first at '+h.drawnSinceSettledMs+' ms':'')+', with an envelope '+h.drawnSinceSettledWithEnvelope)
  +(h.drawnTimesNotKept?' | THE LIMIT OF 20000 KEPT TIMES WAS REACHED in this document: '+h.drawnTimesNotKept+' later pictures were heard and their times not kept':'')+' | waited '+h.waitedMs+' ms | colour, a reading only: '+(h.colour?'canvas '+h.colour.canvas.join('x')+', share '+h.colour.share:'no canvas with a box inside the host');
if(withholdHeart)console.log('THE HEART WAS WITHHELD in this run (--withhold-heart: every canvas refused a WebGL context). It is a proof of the mark, not a pass.');
console.log('heart of each row, mark: '+HEART_MARK+', limit '+HEART_LIMIT+' ms: rows '+hearts.length+'; heart read: '+read.length+'; no heart: '+noHeart.length+' (no heart host: '+noHeart.filter(h=>h.what==='no heart host').length+'; limit reached: '+noHeart.filter(h=>h.what!=='no heart host').length+')');
console.log('the two halves of the mark, each alone: data-surface-detail read "full" on '+hearts.filter(h=>h.full).length+' of '+hearts.length+' rows; a drawn picture was heard on '+hearts.filter(h=>h.drawnPicture).length+' of '+hearts.length+' rows');
for(const h of noHeart)console.log('  '+h.url+' | '+heartWords(h));
console.log('ms from navigation, rows whose heart was read, least / middle / most: to "full" '+ms(read,'fullMs')+'; to the first drawn picture '+ms(read,'drawnMs'));
const shares=hearts.filter(h=>h.colour).map(h=>({share:h.colour.share}));
console.log('colour share of the heart\'s canvas when the mark was reached or the limit came, A READING ONLY (r>90, r-b>30, r-g>10; it decides nothing): rows with a canvas '+shares.length+' of '+hearts.length+'; least / middle / most '+ms(shares,'share')
  +'; under 0.02: '+(hearts.filter(h=>h.colour&&h.colour.share<0.02).map(h=>h.url+' '+h.colour.share).join(', ')||'none')+'; no canvas with a box inside the host: '+(hearts.filter(h=>!h.colour).map(h=>h.url).join(', ')||'none'));
console.log('each row (ms to "full", ms to the first drawn picture, colour share): '+hearts.map(h=>h.url+' '+(h.said==='heart read'?h.fullMs+', '+h.drawnMs+', '+(h.colour?h.colour.share:'no canvas'):'no heart at '+h.waitedMs)).join('; '));
const allHearts=[{url:'the site',...report.heart.site},{url:'the entry (the site\'s document, kept)',...report.entry.heart},...hearts],uncounted=allHearts.filter(h=>h.eventsNotCounted>0),lost=allHearts.filter(h=>h.drawnTimesNotKept>0);
console.log('priorbeat:drawn events heard and NOT counted as a drawn picture, at each reading (not from #priorbeat-heart, version not 1, or pictureMs not a finite number): total '+uncounted.reduce((n,h)=>n+h.eventsNotCounted,0)+' at '+uncounted.length+' of '+allHearts.length+' readings'
  +(uncounted.length?': '+uncounted.map(h=>h.url+' '+h.eventsNotCounted+' '+JSON.stringify(h.eventsNotCountedWhy)).join('; '):''));
console.log('readings at which the limit of 20000 kept times of drawn pictures was reached: '+lost.length+' of '+allHearts.length+(lost.length?': '+lost.map(h=>h.url+' ('+h.drawnTimesNotKept+' not kept)').join('; '):''));
console.log('heart on the site: '+heartWords(report.heart.site)+'; in the application on entering by the site\'s link ("full" and the first count of drawn pictures from the press, at '+report.entry.heart.sinceMs+' ms; the second count from the settling of the cases screen; THE MARK RESTS ON THE SECOND): '+heartWords(report.entry.heart));
const lays=report.pages.map(p=>({url:p.url,...p.layers})),laysRead=lays.filter(l=>l.said==='layers read');
console.log('layers of each row, limit '+LAYER_LIMIT+' ms from navigation, mark read: '+LAYER_MARK+': rows '+lays.length+'; layers read (a row said "Loading" and none says it now): '+laysRead.length+'; a panel no row of which was seen to say "Loading": '+lays.filter(l=>l.said==='no row said Loading').length+'; no layer rows: '+lays.filter(l=>l.said==='no layer rows').length+'; limit reached: '+lays.filter(l=>l.said==='limit reached').length);
console.log('ms from navigation until no row said "Loading", rows whose layers were read (a panel that never said "Loading" is not among them), least / middle / most: '+ms(laysRead,'loadingMs'));
for(const l of lays.filter(l=>l.said!=='no layer rows'))console.log('  '+l.url+' | '+l.said+(l.what?' ('+l.what+')':'')+' | '+(l.said==='layers read'?l.loadingMs+' ms from navigation until no row said "Loading"':(l.said==='no row said Loading'?'read at ':'')+l.waitedMs+' ms from navigation')+'; panel first seen at '+l.panelMs+' | mark: '+l.mark+' | said "Loading": '+(l.rowsThatSaidLoading.join(', ')||'none seen')
  +' | at the end: '+(Object.entries(l.rowsAtTheEnd).map(([k,v])=>k+' '+v).join(', ')||'none')+' | heart host: '+(l.host?'data-heart-ready '+l.host.ready+', data-heart-waits last seen '+(l.host.waitsLastSeen??'none')+', data-tissue-reason '+l.host.tissueReason+', data-tissue-layers '+l.host.tissueLayers+', wave first named there at '+l.host.waveInTissueLayersMs+' ms':'none'));
console.log('rows with no layer rows (mark: '+LAYER_MARK+'): '+lays.filter(l=>l.said==='no layer rows').map(l=>l.url).join(', '));
console.log('site chapter 4 (no Wave row on the site; marks: the chapter\'s data-current and wave named in the host\'s data-tissue-layers; THAT IS THE HOST\'S WORD, NOT A READING OF THE PICTURE): '+JSON.stringify(report.siteChapter4));
console.log('workers: '+JSON.stringify(report.workers));
console.log('local study: '+JSON.stringify(report.study));
console.log('credits: '+JSON.stringify(report.credits));
console.log('environment: '+JSON.stringify(report.environment));
console.log('requests: '+requests.count+' '+JSON.stringify(requests.byType)+', outside the site\'s folder: '+requests.outsideTheSite+'; console errors and warnings, page errors, failed requests, statuses of 400 or more: '+trouble.length);
for(const t of trouble.slice(0,40))console.log('  '+t.at+' | '+t.kind+' | '+t.text);
