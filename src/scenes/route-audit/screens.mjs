// Run from repository root after npm run build. Dependencies already in ASSETS.md:
// playwright-core (Apache-2.0), sharp (Apache-2.0), Node builtins. Private outputs only.
import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve, extname, sep, join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import {shortPhone,startPhone,checkFold} from './phone-fold.mjs';
const cfg=JSON.parse(readFileSync('config/showcase.json')), root=resolve('dist');
const opt=(k,d)=>process.argv.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3)??d;
const focus=opt('phone-fold',''),out=resolve(opt('out','out/work/route-audit'));
if(!['','both','short','nominal'].includes(focus))throw Error('Use --phone-fold=both, nominal or short.');
const variants=focus?
  [...(focus!=='short'?[['phone',cfg.layout.sizes.phone]]:[]),...(focus!=='nominal'?[['short-phone',shortPhone]]:[])]:
  Object.entries(cfg.layout.sizes);
const original=cfg.site.sections.map(s=>({code:s.code,path:cfg.routes.site+'#'+s.code.toLowerCase(),name:s.headline,kind:'site',state:s.heartState}));
const targets=[...original,...cfg.screens.map(s=>({code:s.code,path:cfg.routes.app+s.address,name:s.name,kind:'app',state:s.heartState}))];
if(!existsSync(join(root,'index.html')))throw Error('Missing local dist/index.html; run npm run build.');
if(out===root||out.startsWith(root+sep)||!out.startsWith(resolve('out/work')+sep))throw Error('Use an ignored private directory under out/work/.');
mkdirSync(out,{recursive:true});
const digest=b=>createHash('sha256').update(b).digest('hex');
function bundle(d){return readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?bundle(join(d,e.name)):[join(d,e.name)]);}
const assets=bundle(root).sort().map(f=>[relative(root,f),digest(readFileSync(f))]);
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.wasm':'application/wasm'};
const appPaths=new Set(targets.map(t=>t.path.split('#')[0]));
const server=createServer((req,res)=>{
  try{
    const u=new URL(req.url,'http://127.0.0.1'),pathname=decodeURIComponent(u.pathname);
    let f=resolve(root,'.'+pathname);
    if(f!==root&&!f.startsWith(root+sep)){res.writeHead(403);res.end();return;}
    if(existsSync(f)&&statSync(f).isDirectory())f=join(f,'index.html');
    if(!existsSync(f)){res.writeHead(404);res.end();return;}
    res.setHeader('content-type',mime[extname(f)]??'application/octet-stream');createReadStream(f).pipe(res);
  }catch{res.writeHead(400);res.end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port;
const rows=[],errors=[],sheets=[],selected=opt('sizes','all'),limit=Number(opt('limit',targets.length));
const rev=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const sequence=focus?targets.filter(t=>t.code==='FI-4'):targets;
const meta={rev,started:new Date().toISOString(),mode:focus?'focused FI-4 '+focus:'standard 184; includes nominal FI-4 first-fold and touch checks',bundleSha256:digest(JSON.stringify(assets)),expected:sequence.length*variants.length};
const addresses={};
// HTTP checks exercise the address as a cold link, with assets resolved relative
// to that very address instead of the persistent page's initial root URL.
for(const p of appPaths){
  const res=await fetch(base+p),html=await res.text();
  const refs=Array.from(html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi),m=>m[1]);
  const deps=[],failures=[];
  if(!res.ok||!refs.length)failures.push('No local HTML entry assets ('+res.status+')');
  for(const a of refs){
    const url=new URL(a,base+p);if(url.protocol==='data:'){deps.push(['inline data',null]);continue;}
    if(url.origin!==base){failures.push('Outside entry dependency '+url.origin);continue;}
    const r=await fetch(url,{method:'HEAD'});deps.push([url.pathname,r.status]);if(!r.ok)failures.push('Missing entry dependency '+url.pathname);
  }
  addresses[p]={http:res.status,physicalIndex:existsSync(resolve(root,'.'+p,'index.html')),deps,failures};
}
meta.addresses=addresses;
function save(){
  const n=rows.filter(r=>r.png).length,clean=rows.filter(r=>!r.faults.length&&r.png).length;
  const status={...meta,at:new Date().toISOString(),expected:meta.expected,attempted:rows.length,captured:n,clean,
    passed:n===meta.expected&&clean===meta.expected&&errors.length===0,sheets,errors,rows};
  writeFileSync(join(out,'audit.json'),JSON.stringify(status,null,2)+'\n');return status;
}
const escape=s=>s.replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[x]));
async function sheet(tier){
  const group=rows.filter(r=>r.size===tier&&r.png);if(!group.length)return;
  const cellW=256, cellH=168, cols=4;
  for(let n=0;n<group.length;n+=12){
    const batch=group.slice(n,n+12), layers=[];
    for(let i=0;i<batch.length;i++){
      const r=batch[i],x=i%cols*cellW,y=Math.floor(i/cols)*cellH;
      layers.push({input:await sharp(join(out,r.png)).resize(cellW-6,cellH-26,{fit:'contain',background:'#222'}).png().toBuffer(),left:x+3,top:y+3});
      const cap='<svg width="250" height="20"><text x="3" y="15" font-size="12" font-family="DejaVu Sans" fill="white">'+escape(r.code+' / '+r.size+(r.faults.length?' / FLAG':''))+'</text></svg>';
      layers.push({input:Buffer.from(cap),left:x+3,top:y+cellH-20});
    }
    const name=tier+'-sheet-'+(1+n/12)+'.jpg';
    await sharp({create:{width:cols*cellW,height:Math.ceil(batch.length/cols)*cellH,channels:3,background:'#191919'}}).composite(layers).jpeg({quality:86}).toFile(join(out,name));sheets.push(name);
  }
}
// Runs against the real DOM immediately before its compositor screenshot. Only
// actual viewport text fragments enter overlap tests; a scroller's hidden content
// and parent/child container boxes are not considered visual overlaps.
function geometry({target,brand,chip}) {
  const q=(s)=>document.querySelector(s), heart=q('#priorbeat-heart'), canvas=heart?.querySelector('canvas'), faults=[];
  const clip=(a,b)=>({left:Math.max(a.left,b.left),top:Math.max(a.top,b.top),right:Math.min(a.right,b.right),bottom:Math.min(a.bottom,b.bottom)});
  const viewport={left:0,top:0,right:innerWidth,bottom:innerHeight};
  const clampBox=(el,r)=>{
    r=clip(r,viewport);
    for(let p=el;p;p=p.parentElement){const s=getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0')return null;
      if(/auto|scroll|hidden|clip/.test(s.overflowX+' '+s.overflowY))r=clip(r,p.getBoundingClientRect());}
    return r.right-r.left>1&&r.bottom-r.top>1?r:null;
  };
  const rawBox=(el)=>el&&clampBox(el,el.getBoundingClientRect());
  const heading=q(target.kind==='site'?'[data-section="'+target.code+'"] [id="title-'+target.code+'"]':'[data-screen="'+target.code+'"] h1');
  const headingText=heading?.textContent.trim(), exp=target.kind==='site'?target.name:target.name.split(': ').at(-1);
  if(headingText?.toLowerCase()!==exp.toLowerCase()||!rawBox(heading))faults.push('Missing, offscreen or incorrect visible title');
  if(document.title!==target.name+' — '+brand)faults.push('Document title: '+document.title);
  const badge=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===chip);
  const cb=rawBox(badge);if(!cb)faults.push('Demo data chip is not visible');
  else{const e=document.elementFromPoint((cb.left+cb.right)/2,(cb.top+cb.bottom)/2);if(!badge.contains(e))faults.push('Demo data chip is occluded');}
  if(document.documentElement.scrollWidth>innerWidth+1)faults.push('Document horizontal overflow '+(document.documentElement.scrollWidth-innerWidth));
  if(heart?.dataset.heartState!==target.state)faults.push('Scene state mismatch: '+heart?.dataset.heartState);
  if((target.kind==='site'?heart?.dataset.section:heart?.dataset.screen)!==target.code)faults.push('Scene does not correspond to current route');
  const canvasBox=rawBox(canvas);
  if(!canvasBox||!canvas.width||!canvas.height)faults.push('Missing visible nonzero canvas');
  if(heart?.dataset.heartReady!=='true'||heart?.dataset.fixture!=='phase-1-atlas-heart'||!(Number(heart?.dataset.triangles)>0))faults.push('Atlas GPU ready/fixture/triangle proof missing');
  const candidates=[],walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),range=document.createRange();let n;
  while(n=walker.nextNode()){
    const el=n.parentElement,text=n.textContent.trim();if(!text||!el||el.closest('script,style,svg,[hidden],dialog:not([open])'))continue;
    const elemRect=el.getBoundingClientRect();if(elemRect.bottom<0||elemRect.top>innerHeight||elemRect.right<0||elemRect.left>innerWidth)continue;
    range.selectNodeContents(n);
    for(const rr of range.getClientRects()){const box=clampBox(el,rr);if(box)candidates.push({box,text:text.slice(0,55),el});}
  }
  const collisions=[];
  for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++){
    const a=candidates[i],b=candidates[j];if(a.el===b.el)continue;const r=clip(a.box,b.box),w=r.right-r.left,h=r.bottom-r.top;
    if(w>3&&h>Math.min(a.box.bottom-a.box.top,b.box.bottom-b.box.top)*.5&&w*h>25)collisions.push([a.text,b.text]);
  }
  if(collisions.length)faults.push('Overlapping visible text: '+JSON.stringify(collisions.slice(0,6)));
  return {faults,heading:headingText,documentTitle:document.title,chip:!!cb,chipPx:cb?[cb.right-cb.left,cb.bottom-cb.top]:null,
    textFragments:candidates.length,collisions:collisions.length,canvasBox,atlas:{...heart?.dataset},canvasPixels:canvas?[canvas.width,canvas.height]:null};
}
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',headless:true,
    args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
  meta.browser=browser.version();
  for(const [size,viewport] of variants){
    if(selected!=='all'&&!selected.split(',').includes(size))continue;
    const mobile=size==='phone'||size==='short-phone';
    const context=await browser.newContext({viewport,screen:viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'}),page=await context.newPage();
    const cdp=mobile?await startPhone(context,page):null;
    page.setDefaultTimeout(6000);const severity=[];
    page.on('pageerror',e=>severity.push('JS: '+e.message));
    page.on('console',m=>{if(m.type()==='error')severity.push('Console: '+m.text());});
    page.on('response',r=>{if(r.status()>=400)severity.push('HTTP '+r.status()+': '+new URL(r.url()).pathname);});
    await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==base&&!['data:','blob:','about:'].includes(u.protocol)){severity.push('Outside request: '+u.origin);return r.abort();}return r.continue();});
    mkdirSync(join(out,size),{recursive:true});
    try {
      await page.goto(base+(focus?sequence[0].path+'?studyFrame=19':'/?studyFrame=19#s-1'),{waitUntil:'networkidle',timeout:45000});
      await page.locator('#priorbeat-heart[data-heart-ready="true"][data-fixture="phase-1-atlas-heart"] canvas').waitFor({state:'attached',timeout:30000});
      await page.evaluate(()=>{window.__routeAuditCanvas=document.querySelector('#priorbeat-heart canvas');});
      for(const [i,t] of sequence.slice(0,limit).entries()){
        const row={size,viewport,code:t.code,path:t.path,faults:[...addresses[t.path.split('#')[0]].failures]};rows.push(row);
        try {
          if(i>0&&t.kind==='site'){
            const link=page.locator('[data-section="'+targets[i-1].code+'"] a[href="'+t.path+'"]').last();
            await link.evaluate(a=>a.click());
          }
          if(!focus&&t.kind==='app'){
            if(i===original.length)await page.locator('[data-section="'+original.at(-1).code+'"] a[href="'+cfg.routes.app+cfg.screens.find(s=>s.code==='IN-2').address+'"]').first().evaluate(a=>a.click());
            await page.getByRole('button',{name:'Screen index',exact:true}).click();
            await page.locator('dialog[open] a[href="'+t.path+'"]').evaluate(a=>a.click());
          }
          const selector=t.kind==='site'?'#priorbeat-heart[data-section="'+t.code+'"]':'#priorbeat-heart[data-screen="'+t.code+'"]';
          await page.locator(selector).waitFor({state:'attached'});
          await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
          const url=new URL(page.url());
          if((url.pathname+url.hash)!==t.path)row.faults.push('Actual path: '+url.pathname+url.hash);
          if(!await page.evaluate(()=>window.__routeAuditCanvas===document.querySelector('#priorbeat-heart canvas')))row.faults.push('Canvas was remounted');
          const g=await page.evaluate(geometry,{target:t,brand:cfg.brand.name,chip:cfg.cases.wording.find(w=>w.id==='demo-data').text});
          row.faults.push(...g.faults);delete g.faults;row.geometry=g;
          const png=await page.screenshot({type:'png',timeout:25000});row.png=join(size,t.code+'.png');writeFileSync(join(out,row.png),png);row.sha256=digest(png);
          if(mobile&&t.code==='FI-4'){row.firstFold=await checkFold(page,cdp,png,viewport,cfg);row.faults.push(...row.firstFold.faults);}
          if(g.canvasBox){const b=g.canvasBox, left=Math.ceil(b.left),top=Math.ceil(b.top),width=Math.floor(b.right)-left,height=Math.floor(b.bottom)-top;
            if(width>1&&height>1){const stats=await sharp(png).extract({left,top,width,height}).resize(64,64,{fit:'fill'}).removeAlpha().raw().toBuffer();
              // Known-color range + tissue-colored texels distinguish a real atlas from plain HTML, a black canvas, or an empty room.
              let tissue=0,lo=255,hi=0;for(let j=0;j<stats.length;j+=3){const [r,g,b]=stats.subarray(j,j+3);lo=Math.min(lo,r);hi=Math.max(hi,r);if(r>=35&&r>g*1.22&&r>b*1.16)tissue++;}
              row.atlasCrop={samples:4096,tissueColored:tissue,redRange:hi-lo};if(tissue<10||hi-lo<24)row.faults.push('Atlas crop lacks expected visible tissue contrast');}}
        }catch(e){row.faults.push(String(e.message).split('\n').slice(0,3).join(' '));}
        row.faults.push(...severity.splice(0));save();
        console.log(size,t.code,row.png?'captured':'missing',row.faults.length?row.faults.join(' | '):'clear');
      }
    }catch(e){errors.push({size,error:String(e)});}
    finally{errors.push(...severity.map(error=>({size,error})));await context.close();await sheet(size);save();}
  }
}finally{await browser?.close();await new Promise(ok=>server.close(ok));const s=save();console.log(JSON.stringify({expected:s.expected,captured:s.captured,clean:s.clean,passed:s.passed,errors:s.errors}));if(!s.passed)process.exitCode=1;}
