// Isolated production UI/raster probe. No inserted labels, product restyling,
// mocks, clock edits, hidden controls or composed screenshots. Native PNGs only.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const cfg=JSON.parse(readFileSync('config/showcase.json')),rev=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),path=code=>cfg.routes.app+cfg.screens.find(s=>s.code===code).address;
const sha=x=>createHash('sha256').update(x).digest('hex'),op=(k,d)=>process.argv.find(s=>s.startsWith('--'+k+'='))?.split('=').slice(1).join('=')??d;
const out=resolve(op('out','../private-witness-evidence/chrome-'+rev.slice(0,7)));assert(!existsSync(join(out,'audit.json')),'Use a new private output directory');mkdirSync(out,{recursive:true});
function walk(d){return readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(d,e.name)):[join(d,e.name)]);}
const dist=resolve('dist'),assets=walk(dist).sort().map(f=>[relative(dist,f),sha(readFileSync(f))]);const r={rev,bundleSha256:sha(JSON.stringify(assets)),harnessSha256:sha(readFileSync(new URL(import.meta.url))),started:new Date().toISOString(),runs:[]};
if(op('bundle',''))assert.equal(r.bundleSha256,op('bundle',''));
const server=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+server.httpServer.address().port;
let browser;const save=()=>writeFileSync(join(out,'audit.json'),JSON.stringify(r,null,2)+'\n');
const vpList=[['phone',{width:390,height:844}],['short',{width:375,height:667}]];
const settled=p=>p.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res))));
function measure(){
 const R=b=>({l:b.left,t:b.top,r:b.right,b:b.bottom}),box=e=>e?R(e.getBoundingClientRect()):null;
 const ov=(a,b)=>a&&b?Math.max(0,Math.min(a.r,b.r)-Math.max(a.l,b.l))*Math.max(0,Math.min(a.b,b.b)-Math.max(a.t,b.t)):0;
 const intersect=(a,b)=>({l:Math.max(a.l,b.l),t:Math.max(a.t,b.t),r:Math.min(a.r,b.r),b:Math.min(a.b,b.b)});
 const main=document.querySelector('main[data-screen]'),header=document.querySelector('header + div'),chip=header?.querySelector('button'),dock=document.querySelector('aside[aria-label="Guided case"]'),chart=main.querySelector('svg[aria-label*="wall chart"]');
 const safe={l:0,t:20,r:innerWidth,b:innerHeight-34};let sc=main.parentElement;
 while(sc&&sc!==document.documentElement&&!(sc.scrollHeight>sc.clientHeight+1&&/(auto|scroll)/.test(getComputedStyle(sc).overflowY)))sc=sc.parentElement;
 sc=sc??document.scrollingElement;const scBox=sc===document.scrollingElement?{l:0,t:0,r:innerWidth,b:innerHeight}:box(sc),db=box(dock),hb=box(header),bounds=intersect(scBox,safe);
 const member=(el,b)=>{
   let clip={...bounds},clips=[];for(let p=el.parentElement;p&&p!==document.body;p=p.parentElement){if(/auto|scroll|clip|hidden/.test(getComputedStyle(p).overflowY)){const a=box(p);clip=intersect(clip,a);clips.push({tag:p.tagName,cls:p.className,rect:a});}}
   const area=(b.r-b.l)*(b.b-b.t),clipped=area-ov(b,clip),over=ov(b,db);
   const samples=[];for(const dx of [.1,.5,.9])for(const dy of [.2,.5,.8]){const x=b.l+(b.r-b.l)*dx,y=b.t+(b.b-b.t)*dy,hit=document.elementFromPoint(x,y);samples.push({x,y,hit:hit?.tagName??null,hitDock:!!dock?.contains(hit),hitOwner:el.contains(hit)});}
   return {b,area,clipped,dockIntersectPx2:over,visibleDockIntersectPx2:db?ov(intersect(b,clip),db):0,clips,samples,clear:area>0&&Math.abs(clipped)<.1&&ov(b,hb)<.1&&over<.1&&samples.every(v=>v.hitOwner)};
 };
 const fields={};for(const l of main.querySelectorAll('label')){const i=l.querySelector('input[type=number]');if(!i)continue;const n=[...l.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());if(!n)continue;const g=document.createRange();g.selectNodeContents(n);fields[n.textContent.trim()]={label:member(l,R(g.getBoundingClientRect())),input:member(i,box(i))};}
 const strokes=[];if(chart)for(const e of chart.querySelectorAll('polyline')){const points=[...e.points].map(p=>{const q=new DOMPoint(p.x,p.y).matrixTransform(chart.getScreenCTM());return{x:q.x,y:q.y,u:p.x,v:p.y};});
   const coverage=[];if(points.length===2)for(let k=0;k<=20;k++){const a=points[0],b=points[1],x=a.x+(b.x-a.x)*k/20,y=a.y+(b.y-a.y)*k/20,hit=document.elementFromPoint(x,y);coverage.push({x,y,chartHit:chart.contains(hit),dockHit:!!dock?.contains(hit),safe:y>=bounds.t&&y<bounds.b});}strokes.push({points,coverage});}
 return {route:main.dataset.screen,viewport:[innerWidth,innerHeight],safe,scroller:sc===document.scrollingElement?'document':sc.className,scroll:sc.scrollTop,scBox,header:hb,headerText:header?.innerText,chip:box(chip),chipHit:chip&&chip.contains(document.elementFromPoint((box(chip).l+box(chip).r)/2,(box(chip).t+box(chip).b)/2)),dock:db,dockScrollportOverlapPx2:ov(db,scBox),chart:box(chart),fields,strokes};
}
// Anchor a genuine heading glyph range to the fixed header, not to an absolute
// document scroll amount. Both offsets are recorded, and rechecked for repeat A.
async function pose(p,selector,which){
 return p.evaluate(async({selector,which})=>{const h=document.querySelector(selector);if(!h)throw Error('Missing genuine anchor: '+selector);
 const bar=document.querySelector('header + div'),range=document.createRange();range.selectNodeContents(h);const rr=()=>range.getClientRects()[0];
 let sc=h.parentElement;while(sc&&sc!==document.documentElement&&!(sc.scrollHeight>sc.clientHeight+1&&/(auto|scroll)/.test(getComputedStyle(sc).overflowY)))sc=sc.parentElement;sc=sc??document.scrollingElement;
 for(let i=0;i<3;i++){const b=bar.getBoundingClientRect();const target=which==='A'?b.bottom-25:b.bottom+12;
 sc.scrollTop+=Math.round(rr().top-target);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}
 const b=bar.getBoundingClientRect(),g=rr(),c=bar.querySelector('button').getBoundingClientRect();return {text:h.textContent.trim(),scroll:sc.scrollTop,header:[b.x,b.y,b.width,b.height],chip:[c.x,c.y,c.width,c.height],range:[g.x,g.y,g.width,g.height],chipHit:bar.querySelector('button').contains(document.elementFromPoint(c.x+c.width/2,c.y+c.height/2))};
 },{selector,which});
}
async function raster(a,b,repeat,A,B){
 const read=buf=>sharp(buf).removeAlpha().raw().toBuffer(),[aa,bb,zz]=await Promise.all([read(a),read(b),read(repeat)]),width=a.readUInt32BE(16);
 const dY=Math.round(B.range[1]-A.range[1]),dX=Math.round(B.range[0]-A.range[0]),channel=(buf,x,y)=>buf[(y*width+x)*3];
 let ink=0,bg=0,inkLifts=0,backgroundLifts=0,inkSum=0,bgSum=0,changedPixels=0,repeatPixels=0,maxDelta=0,chipChanged=0;
 const [hx,hy,hw,hh]=A.header;
 for(let y=Math.max(0,Math.ceil(hy));y<hy+hh-1;y++)for(let x=Math.ceil(hx);x<hx+hw;x++){const i=(y*width+x)*3,d=Math.max(...[0,1,2].map(v=>Math.abs(aa[i+v]-bb[i+v])));if(d)changedPixels++;if(d>maxDelta)maxDelta=d;if([0,1,2].some(v=>aa[i+v]!==zz[i+v]))repeatPixels++;
 if(x>A.chip[0]+2&&x<A.chip[0]+A.chip[2]-2&&y>A.chip[1]+2&&y<A.chip[1]+A.chip[3]-2&&d>2)chipChanged++;}
 for(let y=Math.max(Math.ceil(A.range[1]),Math.ceil(hy));y<Math.min(Math.floor(A.range[1]+A.range[3]),Math.floor(hy+hh)-1);y++)for(let x=Math.ceil(A.range[0])+1;x<Math.min(width-1,Math.floor(A.range[0]+A.range[2]));x++){
 const reference=channel(bb,x+dX,y+dY),base=channel(bb,x,y),over=channel(aa,x,y);if(base>65)continue; // do not count foreground chrome text as underlying glyphs
 const lift=over-base;if(reference>115){ink++;inkSum+=lift;if(lift>=2)inkLifts++;}else if(reference<65){bg++;bgSum+=lift;if(lift>=2)backgroundLifts++;}}
 assert(ink>=16&&bg>=16,'Insufficient clear authentic glyph/background mask samples');assert.equal(repeatPixels,0,'Unstable fixed header pixels at repeat A');
 const inkMean=inkSum/ink,bgMean=bgSum/bg,leaks=inkLifts>=16&&inkMean-bgMean>=1&&inkLifts/ink>.25;
 return {changedPixels,maxDelta,repeatPixels,chipInteriorChangedGt2:chipChanged,ink,background:bg,inkLiftsGt1:inkLifts,backgroundLiftsGt1:backgroundLifts,inkMean,bgMean,excessGlyphContrast:inkMean-bgMean,leaks};
}
try{
 browser=await chromium.launch({executablePath:'/opt/pplx-chromium/chrome',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});r.browser=browser.version();
 for(const [size,viewport] of vpList){const ctx=await browser.newContext({viewport,screen:viewport,deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'}),p=await ctx.newPage(),cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:20,topMax:20,bottom:34,bottomMax:34,left:0,right:0}});p.setDefaultTimeout(7500);
 const t={size,viewport,insets:{top:20,bottom:34},rasters:{},pics:[],faults:[],errors:[]};r.runs.push(t);const dir=join(out,size);mkdirSync(dir,{recursive:true});
 const shot=async label=>{const b=await p.screenshot({path:join(dir,label+'.png')});assert.equal(b.readUInt32BE(16),viewport.width);assert.equal(b.readUInt32BE(20),viewport.height);t.pics.push({label,sha256:sha(b)});return b;};
 p.on('pageerror',e=>t.errors.push(e.message));p.on('response',x=>{if(x.status()>=400)t.errors.push('HTTP '+x.status()+' '+x.url());});p.on('download',()=>t.errors.push('unexpected download'));
 await ctx.route('**/*',q=>{const u=new URL(q.request().url());if(u.origin!==base&&!['data:','about:','blob:'].includes(u.protocol)){t.errors.push('unexpected origin '+u.origin);return q.abort();}return q.continue();});
 const load=async code=>{await p.goto(base+path(code)+'?studyFrame=19',{waitUntil:'networkidle'});await p.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor();};
 async function bar(name,selector){const A=await pose(p,selector,'A'),a=await shot(name+'-header-A'),B=await pose(p,selector,'B'),b=await shot(name+'-header-B'),again=await pose(p,selector,'A'),z=await shot(name+'-header-A-repeat');
  assert.deepEqual(A.header,B.header);assert.deepEqual(A.chip,B.chip);assert.deepEqual(A,again);assert(A.chipHit&&B.chipHit);
  const m=await raster(a,b,z,A,B);t.rasters[name]={A,B,measurement:m};if(m.leaks)t.faults.push(name+': native header reveals original glyph shape');save();}
 try{
  // Normal plan and handoff poses do not need a guide or another walkthrough.
  await load('PL-2');await bar('plan','section[aria-label="Treatment lines"] h2');
  await load('HO-3');await bar('handoff','section[aria-label="Export handoff"] h2');
  await p.getByRole('button',{name:'Demo data',exact:true}).tap();await p.locator('dialog[open]').waitFor();await p.keyboard.press('Escape');t.demoControlOpened=true;
  await load('IN-2');await p.getByRole('button',{name:/Play the case/}).tap();
  await p.waitForFunction(()=>[...document.querySelectorAll('svg[data-guide-target="wall-chart"] polyline')].map(e=>e.getAttribute('points')).join(';')==='34,22 34,50;64,17 64,35',null,{timeout:72000});
  t.chart=await p.evaluate(measure);await shot('guide-fourth-point-natural');assert.equal(t.chart.route,'PL-2');assert.equal(t.chart.strokes.length,2);
  const fieldEntries=Object.entries(t.chart.fields);if(fieldEntries.length!==4||fieldEntries.some(([,v])=>!v.label.clear||!v.input.clear))t.faults.push('guide: chart state does not expose all four whole coordinate labels and controls clear of the dock/scrollport');
  if(t.chart.strokes.some(s=>s.coverage.some(c=>!c.chartHit||!c.safe||c.dockHit)))t.faults.push('guide: chart stroke obstructed or outside safe content');
  if(op('interact','')==='true'){
   const guide=p.getByRole('complementary',{name:'Guided case',exact:true});t.stepControls={before:await guide.getByRole('button').allTextContents(),caption:await guide.locator('span').first().innerText()};t.edits=[];
   for(const [k,v] of [['Start u','12'],['Start v','13'],['End u','14'],['End v','15']]){const loc=p.getByLabel(k+' (mm)',{exact:true}),b=await loc.boundingBox(),before=(await p.evaluate(measure)).scroll;
    await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);const focused=await loc.evaluate(e=>document.activeElement===e);if(focused){await p.keyboard.press('ControlOrMeta+a');await p.keyboard.type(v);}
    const state=await p.evaluate(measure),value=await loc.inputValue();t.edits.push({k,before,after:state.scroll,focused,value,expected:v});
    if(!focused||value!==v||before!==t.chart.scroll||state.scroll!==before)t.faults.push(k+': could not tap and edit at natural pose without scroll');}
   const post=await p.evaluate(measure);assert.deepEqual(post.strokes.map(s=>s.points),t.chart.strokes.map(s=>s.points));
   t.stepControls.after=await guide.getByRole('button').allTextContents();assert(await guide.getByRole('button',{name:'Exit guided case'}).isVisible());await shot('guide-typed-four-fields');
  }else await p.keyboard.press('Tab');
  await p.getByRole('button',{name:'Resume',exact:true}).waitFor();await bar('guide','main section h3:has(+ button[data-guide-target="close-chart"])');
  // Normal touch takeover: gather which real coordinates can be inspected later;
  // reachability alone never erases a failure of the natural two-stroke pose.
  const input=p.getByLabel('Start u (mm)',{exact:true});if(await input.count()){await input.scrollIntoViewIfNeeded();await settled(p);t.afterTakeover=await p.evaluate(measure);await shot('guide-takeover-fields');}
  await p.getByRole('button',{name:'Exit guided case'}).tap();t.guideExited=true;
 }catch(e){t.errors.push(String(e.stack??e));}finally{await ctx.close();save();}
 }
}finally{await browser?.close();await server.close();r.finished=new Date().toISOString();r.measured=r.runs.length===2&&r.runs.every(t=>t.errors.length===0);r.passed=r.measured&&r.runs.every(t=>!t.faults.length);save();console.log(JSON.stringify({measured:r.measured,passed:r.passed,rows:r.runs.map(t=>[t.size,t.faults,t.errors])}));if(!r.passed)process.exitCode=1;}
