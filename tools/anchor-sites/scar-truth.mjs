// The truth instrument for the scar layer, run against the BUILT product (dist/), in one headless Chromium.
//
//   npm run build
//   node tools/anchor-sites/scar-truth.mjs [--path /app/case/c-0417/findings/rhythm/wave/] [--size 1920x1080] [--frame 0] [--layer Scar] [--dist dist]
//
// It opens the screen held at ?studyFrame=<frame>, takes the picture twice with the layer on, asks the
// layer off the way the page's own controls do (the `priorbeat:controls` event, {layer,enabled:false}),
// takes the picture again, and carries every changed pixel back to its cell (scar-truth-core.mjs).
// It writes no file. The last line it prints is the verdict. Exit code: 0 PASS, 1 FAIL, 2 the instrument could not judge.
// It is a check of the scene, kept apart from the scene: it reads the page only through its picture and its readout.
import {existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {build} from 'vite';
import {serve} from '../layoutcheck/serve.mjs';
import * as M from './model.mjs';
import {sceneView,screenVertices,outlineOf,rasterFaces,differing,carrier,judge,coverage,lines} from './scar-truth-core.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0&&process.argv[i+1]!==undefined?process.argv[i+1]:fallback;};
const path=arg('path','/app/case/c-0417/findings/rhythm/wave/'),[vw,vh]=arg('size','1920x1080').split('x').map(Number),frame=Number(arg('frame','0')),layer=arg('layer','Scar'),dist=resolve(root,arg('dist','dist'));
const say=s=>console.log(s),stop=why=>{say('CANNOT JUDGE: '+why);process.exit(2);};
if(!existsSync(resolve(dist,'index.html')))stop('no built product at '+dist+' (run npm run build)');
if(!(vw>0&&vh>0&&Number.isInteger(frame)&&frame>=0))stop('bad --size or --frame');

/** The product's own beat (src/world/heart/beat.ts), made runnable here by the repo's own vite, in memory. */
async function productBeat(){
  const built=await build({configFile:false,logLevel:'silent',root,build:{write:false,target:'es2022',minify:false,lib:{entry:'src/world/heart/beat.ts',formats:['es'],fileName:'beat'},rollupOptions:{external:['three']}}});
  const B=await import('data:text/javascript;base64,'+Buffer.from((Array.isArray(built)?built[0]:built).output[0].code).toString('base64')),c=M.config.heart.beat;
  const point=p=>({x:p[0],y:p[1],z:p[2],set:(x,y,z)=>[x,y,z]});
  return (p,seconds)=>B.deformPoint(point(p),c,B.beatSignals(seconds,c),point(p));
}

const server=await serve(dist);
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
let code=2;
try{
  const page=await browser.newPage({viewport:{width:vw,height:vh},deviceScaleFactor:1});
  await page.goto(server.origin+path+'?studyFrame='+frame,{waitUntil:'load',timeout:60000});
  await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({timeout:90000});
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,700)))));
  const picture=async()=>{const {data,info}=await sharp(await page.screenshot()).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    if(info.width!==vw||info.height!==vh)stop(`the picture is ${info.width}x${info.height}, not ${vw}x${vh}`);return data;};
  const facts=()=>page.evaluate(()=>{const h=document.getElementById('priorbeat-heart'),r=h.priorbeatReadout?.();
    return {layersOff:h.dataset.layersOff??'',screen:h.dataset.screen,renderedState:h.dataset.renderedState,readout:r?{canvas:r.canvas,heart:r.heart,camera:r.camera,frame:r.frame}:null};});
  const ask=enabled=>page.evaluate(([layer,enabled])=>{document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail:{layer,enabled}}));},[layer,enabled]);

  await settle();await settle();
  const before=await facts();
  if(!before.readout?.heart?.outline||!before.readout.canvas?.cssBox)stop('the page gives no readout of the heart (priorbeatReadout)');
  if(before.layersOff.split(' ').includes(layer))stop(`the page starts with ${layer} already off`);
  const on=await picture();await settle();const again=await picture();
  await ask(false);await settle();
  const after=await facts(),off=await picture();
  const switched=after.layersOff.split(' ').includes(layer);

  const r=before.readout,box=r.canvas.cssBox,view=sceneView(r.camera,box),beat=await productBeat(),seconds=(r.frame.timeMs??0)/1000;
  const model=await M.loadModel(),S=screenVertices(model.ext,view,p=>beat(p,seconds)),mine=outlineOf(S),theirs=r.heart.outline;
  const apart=Math.max(...mine.map((v,i)=>Math.abs(v-theirs[i])));
  say(`screen ${before.screen}, state drawn "${before.renderedState}", ${vw}x${vh}, study frame ${r.frame.index} at ${r.frame.timeMs} ms, canvas box [${box.join(',')}], pixel ratio ${r.canvas.pixelRatio}`);
  say(`camera: azimuth ${r.camera.azimuth}, elevation ${r.camera.elevation}, field of view ${r.camera.fovDeg}`);
  say(`heart outline, the page: [${theirs.map(v=>v.toFixed(2)).join(', ')}]; this instrument: [${mine.map(v=>v.toFixed(2)).join(', ')}]; farthest apart ${apart.toFixed(2)} px`);
  if(!(apart<=.5))stop('this instrument does not see the heart where the page draws it (more than 0.5 px apart), so it cannot carry a pixel back');
  if(r.canvas.pixelRatio!==1||after.readout?.frame?.index!==r.frame.index||after.readout.frame.timeMs!==r.frame.timeMs||JSON.stringify(after.readout.camera)!==JSON.stringify(r.camera))
    stop('the frame, the camera or the pixel ratio is not the same for the two pictures');
  const raster=rasterFaces(model.ext,S,vw,vh),carry=carrier(raster,model.reg,model.wall);
  const changed=differing(on,off,vw,vh,box),unsteady=differing(on,again,vw,vh,box);
  const result=judge({changed,unsteady,switched,carry,raster,wall:model.wall,layer});
  for(const l of lines(result,changed.length?coverage(raster,carry,changed,model.wall):null,layer))say(l);
  code=result.pass?0:1;
}catch(e){say('CANNOT JUDGE: '+String(e.message??e).split('\n')[0]);code=2;}
finally{await browser.close();await server.close();}
process.exit(code);
