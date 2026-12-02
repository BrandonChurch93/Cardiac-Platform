// From repo root: npm ci && npm run build && node src/scenes/intake-audit/witness.mjs
// Only private temp evidence and console output; no image belongs in git.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
const cfg=JSON.parse(readFileSync('config/showcase.json')), pin='e4f70487d51a2f2d0c9fc602f22b576b16ed3e0d',dir=mkdtempSync(join(tmpdir(),'intake-independent-'));
const controlled=['src/app','src/core','src/world','src/ui','src/engine','src/bootstrap.ts','config','package-lock.json','vite.config.ts'];
execFileSync('git',['diff','--exit-code',pin,'--',...controlled]);
const R={product:pin,mainIntegrated:'a78abd0739924f7eee169be5de97d37d2349b745',method:'unscaled compositor canvas screenshots decoded to raw pixel digests, native path coordinate IDs, local production build',checks:[],requests:[],denials:[],downloads:[],uploads:[],errors:[],images:[],faults:[]};
const save=()=>writeFileSync(join(dir,'receipt.json'),JSON.stringify(R,null,2)+'\n'),sha=b=>createHash('sha256').update(b).digest('hex');
console.log('PRIVATE DIR',dir);
const srv=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+srv.httpServer.address().port;
const routes=Object.fromEntries(cfg.screens.map(s=>[s.code,cfg.routes.app+s.address]));
const br=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const size of ['phone','wide']){
 R.browser=br.version();
 const viewport=cfg.layout.sizes[size],phone=size==='phone',c=await br.newContext({viewport,screen:viewport,deviceScaleFactor:1,isMobile:phone,hasTouch:phone,reducedMotion:'reduce',serviceWorkers:'block'}),p=await c.newPage();
 const r={size,viewport,flags:{},layers:[],slice:[],gates:[],scope:{},history:[]};R.checks.push(r);p.setDefaultTimeout(15000);
 await c.route('**/*',async q=>{const a=q.request(),u=new URL(a.url());if(u.origin!==base||a.method()!=='GET'){R.denials.push([a.method(),u.href]);return q.abort()}R.requests.push([size,a.method(),u.pathname,a.resourceType()]);return q.continue()});
 p.on('pageerror',e=>R.errors.push(e.message));p.on('response',x=>{if(x.status()>=400)R.errors.push([x.status(),x.url()])});p.on('filechooser',()=>R.uploads.push(size));p.on('download',()=>R.downloads.push(size));p.on('websocket',s=>R.denials.push(['ws',s.url()]));
 if(phone)await (await c.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride',{insets:{top:0,right:0,bottom:34,bottomMax:34,left:0}});
 // Non-mutating tap on Canvas2D's actual path drawing commands. Hash exactly
 // the moveTo/lineTo coordinate stream that was submitted to stroke, not state.
 await p.addInitScript(()=>{const P=CanvasRenderingContext2D.prototype,paths=new WeakMap();window.paintIDs=new WeakMap();
   for(const k of ['beginPath','moveTo','lineTo','stroke']){const fn=P[k];P[k]=function(...args){const result=fn.apply(this,args);if(this.canvas.matches('canvas[data-slice]')){
    if(k==='beginPath')paths.set(this,[]);if(k==='moveTo'||k==='lineTo')paths.get(this)?.push(...args);
    if(k==='stroke'){const values=paths.get(this)||[];let h=2166136261;for(const x of values)h=Math.imul(h^Math.round(x*1000),16777619);
     const map=window.paintIDs.get(this.canvas)||{};map[this.strokeStyle]={id:(h>>>0).toString(16).padStart(8,'0'),segments:values.length/4};window.paintIDs.set(this.canvas,map)}
   }return result}}});
 const btn=name=>p.getByRole('button',{name,exact:true}),lnk=name=>p.getByRole('link',{name}),act=l=>phone?l.tap():l.click(),main=async code=>{await p.locator('main[data-screen="'+code+'"]').waitFor();assert.equal(await p.locator('input[type=file],a[download]').count(),0);assert(await btn('Demo data').isVisible())},at=async(code,path=routes[code])=>{await p.goto(base+path+'?studyFrame=19');await main(code)};
 const canvas=p.locator('canvas[data-slice]'),flag=p.getByLabel('Inspect flagged outline'),layer=p.getByLabel('Outline display'),log=p.locator('details').filter({has:p.getByText('Outline decisions from this sitting',{exact:true})}),sign=btn('Sign off the twin'),correct=btn('Review next flagged item');
 const capture=async()=>{const obj=await canvas.evaluate(el=>({i:Number(el.dataset.slice),external:el.dataset.exterior,paths:window.paintIDs.get(el),width:el.width,height:el.height}));await canvas.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));const png=await canvas.screenshot();const {data,info}=await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {...obj,composited:[info.width,info.height],rgba:sha(data)}};
 const shot=async(name,l)=>{await l.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));const path=join(dir,name+'.png');const png=await p.screenshot({path});R.images.push({name:name+'.png',sha256:sha(png),...viewport});save();console.log('NATIVE',path)};
 const note=async()=>{assert.equal(await log.count(),1);if(!(await log.evaluate(e=>e.open)))await act(log.locator('summary'));return log.locator('li').allTextContents()};
 const gate=async(label,expected)=>{const actual=await sign.count();r.gates.push({label,signControls:actual,remaining:await p.getByText('Still to review',{exact:true}).locator('..').locator('dd').innerText()});assert.equal(actual,expected)};
 await at('FI-1');
 await p.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor();
 const heart=await p.locator('#priorbeat-heart canvas').elementHandle();
 r.safe=await p.evaluate(()=>{const e=document.createElement('span');e.style.padding='env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';document.body.append(e);const t=getComputedStyle(e),v=[t.paddingTop,t.paddingRight,t.paddingBottom,t.paddingLeft];e.remove();return v});if(phone)assert.equal(r.safe[2],'34px');
 await act(lnk(/Review this case’s scan series/));await main('TW-1');await act(btn('Demo data'));const dialog=p.getByRole('dialog',{name:'Demo data'});r.disclaimer=await dialog.innerText();assert(r.disclaimer.includes(cfg.brand.footLine));await act(btn('Close dialog'));
 await act(btn('Start new MRI intake in this tab'));await act(lnk(/Read case brief/));await main('TW-2');await act(lnk(/Reconstruct a synthetic slice/));await main('TW-3');await canvas.waitFor();
 const s0=await capture();r.slice.push(s0);await act(btn('Next slice'));await p.locator('canvas[data-slice="'+(s0.i+1)+'"]').waitFor();r.slice.push(await capture());assert.notEqual(s0.rgba,r.slice[1].rgba);
 await act(btn('Previous slice'));await p.locator('canvas[data-slice="'+s0.i+'"]').waitFor();r.slice.push(await capture());assert.deepEqual(r.slice[2],s0);
 if(phone)await shot('phone-section-restored',canvas);
 await act(btn('Open recorded review'));await act(lnk(/Continue to twin review/));await main('TW-4');
 const focus=async id=>{await flag.selectOption(id);const slice=Number((await flag.locator('option:checked').innerText()).match(/Slice (\d+)/)[1]);await p.locator('canvas[data-slice="'+slice+'"]').waitFor();assert(await correct.isEnabled());const sample=await capture();assert(sample.paths['#a9ead7'].segments>0);assert.notEqual(sample.paths['#a9ead7'].id,sample.paths['#e7a26e'].id);r.flags[id]=sample};
 for(const [id,b] of [['B',correct],['A',correct],['C',btn('Hold for recheck')],['D',btn('Keep proposed outline')]]){
  await focus(id);if(id==='C'){for(const mode of ['both','image','reference','proposal','both']){await layer.selectOption(mode);r.layers.push([mode,(await capture()).rgba])}assert.equal(new Set(r.layers.slice(0,4).map(a=>a[1])).size,4);if(r.layers[0][1]!==r.layers[4][1])R.faults.push(size+': both-layers native pixels failed to restore');if(!phone)await shot('wide-C-contour',canvas)}
  await act(b);await gate(id+' first decision',0)
 }
 r.held=await note();assert(r.held[2].endsWith('unresolved'));assert(r.held[3].endsWith(r.flags.D.paths['#e7a26e'].id));
 await focus('C');await act(correct);await gate('C corrected, D still shifted',0);assert(await p.getByText(/A shifted proposal was kept/).isVisible());
 await focus('D');await act(correct);await gate('all reconstructed; no implicit signature',1);assert(await p.getByText(/No signature has been added/).isVisible());assert.equal(await lnk(/Open findings/).count(),0);
 await act(sign);r.signature=await p.getByRole('status').filter({hasText:cfg.cases.wren.signoffs.find(s=>s.id==='twin-signed').who}).innerText();
 await act(lnk(/Open findings/));await main('FI-1');r.history=await note();
 for(const [i,id] of ['A','B','C','D'].entries())assert(r.history[i].endsWith('Reconstructed edge · '+r.flags[id].paths['#a9ead7'].id));assert.match(r.history[2],/Held for recheck → Reconstructed edge/);assert.match(r.history[3],/Proposed outline → Reconstructed edge/);
 r.sameHeart=await heart.evaluate(el=>el===document.querySelector('#priorbeat-heart canvas'));assert(r.sameHeart);if(phone)await shot('phone-findings-history',log);
 await p.reload();await main('FI-1');r.scope.reloadFindingsDecisions=await log.count();assert.equal(r.scope.reloadFindingsDecisions,0);
 await at('TW-4');r.scope.directReview={remaining:await p.getByText('Still to review',{exact:true}).locator('..').locator('dd').innerText(),decisions:await log.count(),signControls:await sign.count()};assert.deepEqual(r.scope.directReview,{remaining:'4',decisions:0,signControls:0});
 r.scope.otherIntakeRoutes=[];for(const [alt,code] of [['c-0420','TW-3'],['c-0418','TW-3'],['c-0421','TW-1']]){await at(code,routes[code].replace('c-0417',alt));const item={case:alt,code,sections:await canvas.count(),reviewActions:await btn('Open recorded review').count(),seriesActions:await p.getByRole('button',{name:/Select demo MRI|Start new MRI/}).count(),history:await log.count(),text:await p.locator('main').innerText()};assert.equal(item.sections+item.reviewActions+item.history+item.seriesActions,0);assert(item.text.includes(code==='TW-1'?cfg.cases.whitlock.scan.type.value:'This case is listed only'));r.scope.otherIntakeRoutes.push(item)}
 // Recording mode still owns its existing lab entry. Do not request a render or export.
 await p.goto(base+routes['TW-3']+'?mode=capture&defer=1');await p.locator('html.capturing').waitFor({state:'attached'});r.scope.captureShell={clinicalMain:await p.locator('main[data-screen]').count(),sectionCanvas:await canvas.count(),intakeControls:await btn('Open recorded review').count()};assert.deepEqual(r.scope.captureShell,{clinicalMain:0,sectionCanvas:0,intakeControls:0});
 save();await c.close();
}for(const k of ['denials','uploads','downloads','errors','faults'])assert.deepEqual(R[k],[]);R.passed=true;
}catch(e){R.failure=String(e);throw e}finally{save();await br.close();await new Promise(r=>srv.httpServer.close(r))}
