// Local, disposable integration fixture. No external URL, image or clinical data.
// Run from the repository root: node src/app/verify-flow.mjs
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {readFileSync,existsSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {homedir} from 'node:os';
import {strict as assert} from 'node:assert';
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8'));
const looks=process.argv.includes('--local-looks')?mkdtempSync(tmpdir()+'/priorbeat-interface-'):null;
const entry='<!doctype html><html lang=en><head><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Interface test</title></head><body><div id=root></div><script type=module>import {mountProduct} from "/src/app/entry.tsx";window.mountCount=0;window.roomEvents=[];mountProduct(document.getElementById("root"),{onHeartMount(el){window.mountCount++;window.originalHeart=el;el.addEventListener("priorbeat:scene",e=>window.roomEvents.push(e.detail));}})</script></body></html>';
const server=await createServer({server:{host:'127.0.0.1',port:0},plugins:[{name:'fixture',configureServer(s){s.middlewares.use((req,res,next)=>{if(req.headers.accept?.includes('text/html')){res.setHeader('content-type','text/html');res.end(entry)}else next()})}}]});
let browser;
try{
  await server.listen();const port=server.httpServer.address().port,base='http://127.0.0.1:'+port;
  const cached=homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome';
  browser=await chromium.launch({executablePath:process.env.CHROMIUM??(existsSync(cached)?cached:undefined),args:['--no-sandbox','--disable-dev-shm-usage']});
  const page=await browser.newPage({viewport:cfg.layout.sizes.wide});const errors=[];const outside=[];let creditsRequests=0;
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',req=>{if(req.url()===base+'/credits/')creditsRequests++;if(!req.url().startsWith(base)&&!req.url().startsWith('data:'))outside.push(req.url())});
  const at=async code=>{await page.locator('main[data-screen="'+code+'"]').waitFor();await page.locator('#priorbeat-heart[data-screen="'+code+'"]').waitFor({state:'attached'})};
  const all=cfg.screens.flatMap(s=>s.case?cfg.cases.list.filter(p=>p.screens.includes(s.code)).map(p=>({p,s,path:cfg.routes.app+s.pattern.replace('{case}',p.slug)})):[{s,path:cfg.routes.app+s.address}]);
  // Use real cold page loads for every supported address at each configured size.
  for(const [tier,size] of Object.entries(cfg.layout.sizes)){
    await page.setViewportSize(size);
    for(const {s,path,p} of all){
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
  await page.getByRole('button',{name:'Demo data',exact:true}).click();assert(await page.getByRole('dialog',{name:'Demo data',exact:true}).getByText(cfg.brand.footLine,{exact:true}).isVisible());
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
