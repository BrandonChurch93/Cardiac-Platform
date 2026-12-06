import {existsSync,mkdirSync,statfsSync} from 'node:fs';
import {resolve,join} from 'node:path';import {tmpdir} from 'node:os';
import {chromium} from 'playwright-core';import sharp from 'sharp';
import {serve} from '../layoutcheck/serve.mjs';
import {watchFloorPool,locateBorder,projectedPool,paintedArcs,judgeRing} from './reading.mjs';

const args=process.argv.slice(2),arg=(k,d)=>args.includes(k)?args[args.indexOf(k)+1]:d;
const dist=resolve(arg('--dist','dist')),profile=resolve(arg('--profile',join(tmpdir(),'built-floor-ring-profile')));
const cases=['1920x1080','1512x860','1440x900','1280x800','390x844'],requested=arg('--size',null),hide=args.includes('--hide-ring');
async function run(){
  if(requested&&!cases.includes(requested))throw Error('use one of the checked windows: '+cases.join(', '));
  if(!existsSync(join(dist,'app/case/c-0417/findings/rhythm/wave/index.html')))throw Error('FI-4 is not present in the static build: '+dist);
  mkdirSync(profile,{recursive:true});const space=statfsSync(profile);
  if(space.bavail*space.bsize<2*1024**3)throw Error('less than 2 GiB free on the browser profile filesystem');
  const server=await serve(dist);let browser;let ok=true;
  try{
    browser=await chromium.launchPersistentContext(profile,{executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',headless:true,
      args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'],deviceScaleFactor:1});
    for(const size of requested?[requested]:cases){
      const [width,height]=size.split('x').map(Number),page=await browser.newPage();
      try{
        await page.setViewportSize({width,height});await page.addInitScript(watchFloorPool);
        // Negative fixture only: hide the actual CSS generator BEFORE any first
        // draw, so its normal runtime path must select the fallback on a wide page.
        if(hide)await page.route('**/findings/rhythm/wave/**',async route=>{
          if(route.request().resourceType()!=='document')return route.continue();
          const r=await route.fetch(),html=await r.text(),body=html.replace('</head>','<style>figure [class*="stageSlot"]::after{content:none!important}</style></head>');
          await route.fulfill({response:r,body,headers:{...r.headers(),'content-length':String(Buffer.byteLength(body))}});
        });
        await page.goto(server.origin+'/app/case/c-0417/findings/rhythm/wave/?studyFrame=0',{waitUntil:'load'});
        await page.locator('#priorbeat-heart[data-heart-ready="true"][data-screen="FI-4"]').waitFor({timeout:90000});await page.evaluate(()=>document.fonts.ready);
        const {box,draw}=await page.evaluate(()=>{const c=document.querySelector('#priorbeat-heart canvas'),r=c.getBoundingClientRect();
          return{box:[r.left,r.top,r.width,r.height],draw:window.readFloorPool(c)};});
        const pool=projectedPool(draw,box),ring=await page.evaluate(locateBorder);let arcs=null;
        if(ring){
          const pixels=async()=>sharp(await page.screenshot({animations:'disabled'})).ensureAlpha().raw().toBuffer();
          const on=await pixels();
          await page.addStyleTag({content:'[data-floor-ring-audit]::after{border-color:transparent!important;box-shadow:none!important}'});
          arcs=paintedArcs(on,await pixels(),width,height,ring);
        }
        const q=judgeRing({width,height,phone:size==='390x844',ring,arcs,pool});
        console.log(q.line+(arcs?' — changed border pixels on the left/right arcs: '+arcs.left+'/'+arcs.right:''));if(!q.ok)ok=false;
      }finally{await page.close();}
    }
    return ok?0:1;
  }finally{await browser?.close();await server.close();}
}
try{process.exitCode=await run();}catch(e){console.error('CANNOT CHECK FI-4 floor: '+e.message);process.exitCode=2;}
