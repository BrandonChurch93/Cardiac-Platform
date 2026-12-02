// Loopback production build; two native sizes in sequence in a single Chromium.
// No app internals and no file import: only actions available to a visitor.
import {build,preview} from 'vite';
import {chromium} from 'playwright-core';
import {mkdtempSync,readFileSync,symlinkSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {tmpdir,homedir} from 'node:os';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const out=mkdtempSync(join(tmpdir(),'priorbeat-intake-')),dist=join(out,'dist'),cfg=JSON.parse(readFileSync('config/showcase.json')),path=code=>cfg.routes.app+cfg.screens.find(s=>s.code===code).address;
console.log('Private intake evidence: '+out);await build({logLevel:'error',build:{outDir:dist}});symlinkSync(resolve('config'),join(out,'config'));execFileSync(process.execPath,[resolve('tools/route-files.mjs'),'--emit'],{cwd:out});
const server=await preview({logLevel:'error',build:{outDir:dist},preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+server.httpServer.address().port;
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const results={pin:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),errors:[],outside:[],downloads:[],sizes:[]};
try{for(const [width,height] of [[390,844],[1440,900]]){
  const c=await browser.newContext({viewport:{width,height},screen:{width,height},reducedMotion:'reduce',isMobile:width<600,hasTouch:width<600,deviceScaleFactor:1}),p=await c.newPage();p.setDefaultTimeout(9000);
  const r={width,height,sections:[],flags:{},layers:{},screens:[]};results.sizes.push(r);
  p.on('pageerror',e=>results.errors.push(e.message));p.on('response',x=>{if(x.status()>=400)results.errors.push(x.url()+':'+x.status())});p.on('download',x=>results.downloads.push(x.suggestedFilename()));
  await c.route('**/*',q=>{if(!q.request().url().startsWith(base)&&!/^data:|^blob:/.test(q.request().url())){results.outside.push(q.request().url());return q.abort()}return q.continue()});
  const at=async code=>{await p.locator('main[data-screen="'+code+'"]').waitFor();r.screens.push(code)},action=async l=>width<600?l.tap():l.click(),button=(name)=>p.getByRole('button',{name,exact:true}),link=(name)=>p.getByRole('link',{name});
  const img=p.locator('canvas[data-slice]'),flag=p.getByLabel('Inspect flagged outline'),sign=button('Sign off the twin'),correct=button('Review next flagged item');
  const stamp=async()=>img.evaluate(el=>({index:Number(el.dataset.slice),exterior:el.dataset.exterior,png:el.toDataURL()})).then(({png,...m})=>({...m,raster:createHash('sha256').update(png).digest('hex')}));
  const shot=async label=>{await img.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));await p.screenshot({path:join(out,width+'-'+label+'.png')})};
  await p.goto(base+path('IN-2')+'?studyFrame=19');await at('IN-2');await p.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor();
  await p.evaluate(()=>window._intakeAtlas=document.querySelector('#priorbeat-heart canvas'));
  await action(p.getByRole('link').filter({hasText:cfg.cases.list.find(x=>x.slug==='c-0417').patient}));await at('FI-1');await action(link(/Review this case’s scan series/));await at('TW-1');
  await action(button('Start new MRI intake in this tab'));await action(link(/Read case brief/));await at('TW-2');assert(await p.getByText('Demo MRI selected for this working copy.').isVisible());
  await action(link(/Reconstruct a synthetic slice/));await at('TW-3');await img.waitFor();const first=await stamp();r.sections.push(first);await action(button('Previous slice'));
  await p.locator('canvas[data-slice="'+(first.index-1)+'"]').waitFor();r.sections.push(await stamp());assert.notEqual(r.sections[1].raster,first.raster);assert.notEqual(r.sections[1].exterior,first.exterior);
  await action(button('Next slice'));await p.locator('canvas[data-slice="'+first.index+'"]').waitFor();assert.deepEqual(await stamp(),first);await shot('section');
  await p.evaluate(()=>{window._samples=[];new MutationObserver(()=>{const n=Number(document.querySelector('canvas[data-slice]')?.dataset.slice);if(n&&window._samples.at(-1)!==n)window._samples.push(n)}).observe(document.querySelector('main'),{subtree:true,attributes:true,attributeFilter:['data-slice']})});
  await action(button('Replay sample stack'));await button('Stop sample replay').waitFor();await button('Replay sample stack').waitFor({timeout:20000});
  r.played=await p.evaluate(()=>window._samples);assert.equal(r.played.length,cfg.scanStack.fallbackSlices);assert.equal(r.played[0],1);assert.equal(r.played.at(-1),cfg.cases.wren.scans.mri.slices.value);
  await action(button('Open recorded review'));await action(link(/Continue to twin review/));await at('TW-4');
  const explore=async id=>{await flag.selectOption(id);await p.getByRole('img',{name:new RegExp('Synthetic cross-section .* outlines')}).waitFor();await p.waitForFunction(()=>!document.querySelector('[data-guide-target="review-item"]')?.disabled);r.flags[id]=await stamp()};
  const alternative=async name=>{const more=button('Keep/hold alternatives');if(await more.isVisible())await action(more);await action(button(name))};
  await explore('A');await alternative('Hold for recheck');assert.equal(await sign.count(),0);
  await explore('B');const layer=p.getByLabel('Outline display');for(const mode of ['image','proposal','reference','both']){await layer.selectOption(mode);r.layers[mode]=(await stamp()).raster}assert.equal(new Set(Object.values(r.layers)).size,4);await shot('flag-B');await alternative('Keep proposed outline');
  await explore('C');await action(correct);await explore('D');await action(correct);assert.equal(await sign.count(),0);
  await explore('A');await action(correct);assert.equal(await sign.count(),0);assert(await p.getByText(/A shifted proposal was kept/).isVisible());
  await explore('B');await action(correct);assert(await sign.isVisible());assert.equal(await p.getByRole('status').filter({hasText:/R\. Castell/}).count(),0);
  await action(sign);r.signature=await p.getByRole('status').innerText();assert(r.signature.includes(cfg.cases.wren.signoffs.find(e=>e.id==='twin-signed').who));
  await action(link(/Open findings/));await at('FI-1');await action(p.getByText('Outline decisions from this sitting',{exact:true}));r.decisions=await p.locator('details[open] ol li').allTextContents();
  assert.equal(r.decisions.length,4);assert.match(r.decisions[0],/Held for recheck → Reconstructed edge/);assert.match(r.decisions[1],/Proposed outline → Reconstructed edge/);assert.equal(new Set(Object.values(r.flags).map(f=>f.raster)).size,4);
  r.sameAtlas=await p.evaluate(()=>window._intakeAtlas===document.querySelector('#priorbeat-heart canvas'));assert(r.sameAtlas);await c.close();
}assert.deepEqual(results.errors,[]);assert.deepEqual(results.outside,[]);assert.deepEqual(results.downloads,[]);results.passed=true;
}finally{writeFileSync(join(out,'receipt.json'),JSON.stringify(results,null,2));await browser.close();await new Promise(r=>server.httpServer.close(r))}
