// Real-time case playback from the production bundle. No clock injection,
// animation-speed override, screenshot, external call or automatic download.
import {build,preview} from 'vite';
import {chromium} from 'playwright-core';
import {existsSync,mkdtempSync,readFileSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir,homedir} from 'node:os';
import {resolve,join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {fixturePaths} from '../engine/index.mjs';
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),w=cfg.cases.wren,paths=c=>cfg.routes.app+cfg.screens.find(s=>s.code===c).address;
const pin=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty=execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim();
const out=mkdtempSync(join(tmpdir(),'priorbeat-guide-')),dist=join(out,'dist');
await build({logLevel:'warn',build:{outDir:dist}});
// The steps `npm run build` runs after the bundle, in its order, run in this folder. The credits
// step reads the packages' notices and two notices under src by paths relative to its folder.
for(const name of ['config','node_modules','src'])symlinkSync(resolve(name),join(out,name),'dir');
execFileSync(process.execPath,[resolve('tools/credits.mjs')],{cwd:out});
execFileSync(process.execPath,[resolve('tools/route-files.mjs'),'--emit'],{cwd:out});
const server=await preview({logLevel:'warn',build:{outDir:dist},preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+server.httpServer.address().port;
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(20000);
  const errors=[],outside=[],downloads=[],workers=[];c.on('request',r=>{if(!r.url().startsWith(base)&&!/^blob:|^data:/.test(r.url()))outside.push(r.url())});
  p.on('pageerror',e=>errors.push(String(e)));p.on('download',d=>downloads.push(d.suggestedFilename()));p.on('worker',worker=>workers.push(new URL(worker.url()).pathname));
  const at=code=>p.locator('main[data-screen="'+code+'"]').waitFor(),button=name=>p.getByRole('button',{name,exact:true});
  const tools=()=>p.locator('summary').filter({hasText:'Working copy'}),guide=p.getByRole('complementary',{name:'Guided case'});
  const restore=async()=>{await tools().tap();await button('Restore the session from before playback').tap()};
  // Start with a real, distinguishable existing session. Tap S-6's own play
  // button, stop it, restore the previous address AND plan, then enter IN-2.
  await p.goto(base+paths('PL-2')+'?studyFrame=19');await at('PL-2');await p.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();
  const mount=await p.locator('#priorbeat-heart').elementHandle();await p.getByLabel('Working plan version').selectOption('v1');
  await p.getByRole('link',{name:cfg.brand.name+' home'}).tap();await p.locator('#s-6').getByRole('button',{name:/Play the case/}).tap();await at('TW-3');
  await p.mouse.move(150,200);await p.mouse.wheel(0,36);await button('Resume').waitFor();await button('Resume').tap();
  await button('Open recorded review').tap();await button('Resume').waitFor();assert(await button('Review next flagged item').isVisible());
  await button('Resume').tap();await button('Restore step').waitFor();await button('Restore step').tap();await button('Open recorded review').waitFor();
  await button('Exit guided case').tap();assert.equal(await guide.count(),0);await restore();await p.locator('#s-6').getByRole('link',{name:'Open plan workspace'}).tap();await at('PL-2');assert.equal(await p.getByLabel('Working plan version').inputValue(),'v1');
  await p.getByRole('navigation',{name:'Case stages'}).getByRole('link',{name:'Cases',exact:true}).tap();await at('IN-2');
  // Watch the actual document, not the guide's internal action list.
  await p.evaluate(()=>{
    window.guideWitness={screens:[],captions:[],controls:[],pointers:[],pointerPositions:[],signatures:[],reading:[],drawn:[]};const r=window.guideWitness;
    const snapshot=()=>{const doc=document.querySelector('main[data-screen]'),dock=document.querySelector('[aria-label="Guided case"]');if(!doc||!dock)return;
      const code=doc.dataset.screen;if(r.screens.at(-1)?.code!==code)r.screens.push({code,at:performance.now()});
      const label=dock.querySelector('span')?.firstChild?.textContent;if(label&&r.captions.at(-1)!==label)r.captions.push(label);
      const aimed=doc.querySelector('[data-guide-active]');if(aimed){const id=code+':'+(aimed.dataset.guideTarget??aimed.tagName);if(!r.pointers.includes(id))r.pointers.push(id)}
      const pointer=dock.previousElementSibling;if(pointer?.style.opacity==='1'&&!r.pointerPositions.includes(pointer.style.transform))r.pointerPositions.push(pointer.style.transform);
      if(code==='PL-2'){const rows=[...doc.querySelectorAll('svg[data-guide-target="wall-chart"] polyline')].map(line=>line.getAttribute('points').split(' ').map(pt=>pt.split(',').map(Number)));if(rows.length>r.drawn.length)r.drawn=rows}
      if(code==='TW-4'||code==='HO-2'){const txt=doc.querySelector('[role=status]')?.textContent;if(txt&&!r.signatures.includes(txt))r.signatures.push(txt)}
      if(code==='TW-4'){const row=[...doc.querySelectorAll('dt')].find(el=>el.textContent==='Still to review')?.nextElementSibling?.textContent;if(row!==undefined&&r.reading.at(-1)!==row)r.reading.push(row)}
    };
    new MutationObserver(snapshot).observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});
    for(const name of ['click','change','pointerup'])document.addEventListener(name,e=>{if(e.target instanceof Element&&e.target.hasAttribute('data-guide-target'))r.controls.push({code:document.querySelector('main')?.dataset.screen,action:name,target:e.target.getAttribute('data-guide-target'),value:e.target.value??null})},true);
  });
  const start=performance.now();await p.getByRole('button',{name:/Play the case/}).tap();await at('TW-3');
  const pauseStart=performance.now();await button('Pause').tap();await button('Resume').waitFor();
  await p.waitForTimeout(420);assert.equal(await p.locator('[data-guide-active]').count(),0);await button('Resume').tap();const pauseMs=performance.now()-pauseStart;
  const takeStart=performance.now();await p.keyboard.press('Tab');await button('Resume').waitFor();await p.waitForTimeout(420);await button('Resume').tap();const takeoverMs=performance.now()-takeStart;
  await at('TW-4');await at('FI-2');await at('FI-3');await at('FI-4');await at('PL-1');await p.locator('[data-computed-study]').waitFor();const before=await p.locator('[data-computed-study]').innerText();
  assert(before.includes('Sites tested\n'+w.twinTest.pacingPoints.value));assert(before.includes('Loops found\n'+w.twinTest.loops.length));await at('PL-2');await at('PL-3');await p.locator('[data-computed-study]').waitFor();assert.equal(await p.getByLabel('Working plan version').inputValue(),'sketch');const after=await p.locator('[data-computed-study]').innerText();
  await at('PL-4');assert(await p.locator('[data-guide-target="computed-before"]').isVisible());assert(after.includes('Loops found\n'+w.result.loops.value));assert(after.includes(w.plans.v2.length.value+' mm'));assert(after.includes('Points\n'+w.plans.v2.points.value));
  await at('PL-5');await at('HO-2');await at('HO-3');await p.locator('details[open] [data-guide-target="recorded-delivery"]').waitFor();
  await guide.waitFor({state:'detached'});const elapsedMs=performance.now()-start,activeMs=elapsedMs-pauseMs-takeoverMs;
  assert(Math.abs(activeMs-cfg.guidedCase.seconds*1000)<=cfg.guidedCase.toleranceSeconds*1000);
  const witness=await p.evaluate(()=>window.guideWitness);assert.deepEqual(witness.screens.map(s=>s.code),cfg.guidedCase.steps.flatMap(s=>s.screens));assert.deepEqual(witness.captions,cfg.guidedCase.steps.map(s=>s.caption));
  assert.equal(witness.controls.filter(c=>c.target==='review-item').length,w.twinReview.toReview.value);assert.equal(witness.controls.filter(c=>c.target==='run-study').length,2);
  assert.deepEqual(witness.drawn,fixturePaths(w.versions.current.plan));assert.equal(witness.controls.filter(c=>c.target==='wall-chart'&&c.action==='pointerup').length,witness.drawn.flat().length);assert(witness.pointerPositions.length>4);
  assert(witness.pointers.length>=cfg.guidedCase.steps.flatMap(s=>s.screens).length);for(const id of ['twin-signed','plan-signed']){const signed=w.signoffs.find(s=>s.id===id);assert(witness.signatures.some(text=>text.includes(signed.who)&&text.includes(signed.when)))}
  assert.equal(await p.getByLabel('Confirm demo patient name').inputValue(),'');assert.equal(await p.getByLabel('Confirm demo case ID').inputValue(),'');assert.equal(await p.getByRole('complementary',{name:'Local room dock'}).count(),0);
  assert(await mount.evaluate(el=>el===document.getElementById('priorbeat-heart')));assert.deepEqual(downloads,[]);assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);assert.equal(workers.length,2);
  assert(workers.every(url=>/^\/assets\/worker-[^/]+\.js$/.test(url)));await restore();await at('IN-2');
  const receipt={pin,dirty,browser:browser.version(),viewport:p.viewportSize(),activeMs,elapsedMs,pauseMs,takeoverMs,witness,workers,before,after,downloads,errors,outside,restore:'Wheel/touch takeover and a changed step restored; S-6 stop restored prior v1; completed IN-2 playback returned to its prior directory.'};
  writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));console.log('Private text receipt: '+out+'/receipt.json');
}finally{await browser.close();await server.close()}
