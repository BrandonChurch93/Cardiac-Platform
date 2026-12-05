// The truth instrument for the tissue layers (Scar, Channels), run against the BUILT product (dist/), in one headless Chromium.
//
//   npm run build
//   node tools/anchor-sites/scar-truth.mjs [--path /app/case/c-0417/findings/rhythm/wave/] [--size 1920x1080|wide|medium|tablet|phone] [--frame 0] [--layer Scar|Channels] [--wait 30] [--dist dist] [--diagnosis] [--split] [--rings]
//
// It opens the screen held at ?studyFrame=<frame> and waits, up to --wait seconds, for the page's own word that
// the layer is in the picture (the heart element's data-tissue-layers; the place of the tissue comes from a
// worker, so the first picture does not hold it). It takes the picture twice with the layer on, asks the
// layer off the way the page's own controls do (the `priorbeat:controls` event, {layer,enabled:false}),
// takes the picture again, and carries every changed pixel back to its cell (scar-truth-core.mjs).
// What a cell is to the layer is worked out here: the engine's tissue byte and src/core/placed-cells.json (has a place;
// over which chamber). Every layer paints its own cells only; inside them the change must rise inward from
// the layer's own edge over look.layers.<layer>.edgeMm, by this instrument's own computation.
// The rise is judged on like base: every pixel gets one number, how much of the muscle shows there by weight
// (the heart's own program fed with the heart file's weights; scar-truth-core.mjs, SHOW), cut in five equal
// parts. For the Scar the rise is judged inside each part, and the old pooled figure is printed beside it.
// For the Channels the pooled measure is the verdict still and the parts are printed as figures.
// When more than a quarter of the layer's own pixels fall in no judged part the verdict is UNPROVEN, not PASS.
// If the word does not come in time it still takes the pictures and prints the counts, and the verdict is FAIL.
// The picture is the page's, so a box of the page laid over the canvas (a label, a line, a panel) is in it.
// The instrument reads which boxes paint there (page-boxes.mjs), before the first picture and after the last,
// counts the changed pixels under them apart, and prints how much of the layer lay under them: its limit.
// It reads the readout's version first, prints it, and cannot judge a version whose keys it has not read (1 and 2 today).
// It reads from the same config whether the screen holds the layer at all (screens[].heartState against
// heart.layers.<layer>.states). Where the page marks no such layer and the config says the screen's state does not hold it,
// the last line is "NOT ON THIS SCREEN" with the state and the config's lines, and the exit code is 2: nothing was judged.
// Where the config does not say, it says so and judges as before.
// It reads the fade's curve from the config of the tree it stands in (look.layers.patchFadeCurve): "linear" or
// "smoothstep". With no such key, or any other name, it cannot judge, and says which. No cut and no band moves by it.
// It reads the curve of the layer's rise from its own edge the same way (look.layers.<layer>.edgeCurve, beside edgeMm):
// "linear" or "smoothstep"; with no such key, or any other name, it cannot judge, and says which. One stop names both.
// It writes no file of its own and removes none; the browser's profile stays in one folder, its size printed.
// The last line it prints is the verdict. Exit code: 0 PASS, 1 FAIL, 2 the instrument could not judge, 3 UNPROVEN.
// With --diagnosis it gives no verdict: every line it prints is headed "diagnosis, not a verdict", it prints for
// each part of base and each band of strength the count of own pixels, the mean of the number and the mean step,
// and the exit code is 4.
// With --split (Scar only) it gives no verdict either, every line headed the same way, exit code 4: for each part of
// base and each band of strength it prints the mean of each factor the scene multiplies there, by the scene's own code
// (scar-split.mjs), what the later coverings leave, the step those foretell and the step measured. It runs only in a
// tree that holds the scene's term; in any other it says so and stops (exit code 2).
// With --rings it gives no verdict either, every line headed the same way, exit code 4: for each part of base it prints
// each band of strength, and the full band cut again in three rings by how far inside the layer's own edge the place
// lies (under 2.5 mm, 2.5 to 4 mm, 4 mm and deeper; PROVISIONAL, this tool's own choice), each with its pixels, its mean
// step and its mean lightness (CIE L*) with the layer on and off, and the middle value of its pixels' share of light
// (linear luminance with the layer on over the same with it off; a pixel whose light off is under the light of the
// grey 10 of 255 is left out and counted; that floor PROVISIONAL, this tool's own choice). It moves no cut and changes no verdict.
// It is a check of the scene, kept apart from the scene: it reads the page only through its picture and its readout.
import {existsSync,mkdirSync,readdirSync,readFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {build} from 'vite';
import {serve} from '../layoutcheck/serve.mjs';
import * as M from './model.mjs';
import {readPage,paintedShapes,coverOf} from './page-boxes.mjs';
import {SCENE_FILES,VESSEL,loadSceneTerm,rimLines,rimOf,sceneFactorsOf,sceneFilesIn,splitLines,splitOf,vesselField,vesselLeftOf,vesselPinOf} from './scar-split.mjs';
import {boxLimit,sceneView,screenVertices,outlineOf,rasterFaces,differing,carrier,judge,coverage,diagnosisLines,lines,FLOOR,SHOW,STATED,edgeCurveOf,edgeDepthOf,lightOf,lightnessOf,ringLines,ringsOf,exitCodeOf,fadeCurveOf,floorHeight,floorDepthThrough,floorMirror,waitForMark,layerCells,layerOnScreenOf,notOnScreenLine,strengthField,rampsOf,riseOf,stepOf,muscleShowOf,showPartOf,programTermsOf,readoutVersionOf} from './scar-truth-core.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0&&process.argv[i+1]!==undefined?process.argv[i+1]:fallback;};
const sizeArg=arg('size','1920x1080'),named=M.config.layout.sizes[sizeArg];
const path=arg('path','/app/case/c-0417/findings/rhythm/wave/'),[vw,vh]=named?[named.width,named.height]:sizeArg.split('x').map(Number),frame=Number(arg('frame','0')),layer=arg('layer','Scar'),waitS=Number(arg('wait','30')),dist=resolve(root,arg('dist','dist'));
const diagnosis=process.argv.includes('--diagnosis'),split=process.argv.includes('--split'),rings=process.argv.includes('--rings'),HEAD='diagnosis, not a verdict: ';
const say=s=>console.log((diagnosis||split||rings)&&!s.startsWith(HEAD)?HEAD+s:s),stop=why=>{say('CANNOT JUDGE: '+why);process.exit(2);},leave=line=>{say(line);process.exit(2);};
if(!existsSync(resolve(dist,'index.html')))stop('no built product at '+dist+' (run npm run build)');
if(!(vw>0&&vh>0&&Number.isInteger(frame)&&frame>=0&&waitS>=0))stop('bad --size, --frame or --wait');
if(!['Scar','Channels'].includes(layer))stop(`no rule says which cells the ${layer} layer paints (Scar or Channels)`);
if(split+diagnosis+rings>1)stop('--split, --diagnosis and --rings are three diagnoses; ask for one');
if(split&&layer!=='Scar')stop('the split is of the Scar layer\'s step only');
// The split runs the scene's own term. It is on the scene's branch; a tree without it is not diagnosed, and no browser is started.
if(split&&sceneFilesIn(root).missing.length)stop('the split cannot be made: the scene\'s term is not in this tree (not here: '+sceneFilesIn(root).missing.join(', ')+')');

/** The product's own beat (src/world/heart/beat.ts), made runnable here by the repo's own vite, in memory. */
async function productBeat(){
  const built=await build({configFile:false,logLevel:'silent',root,build:{write:false,target:'es2022',minify:false,lib:{entry:'src/world/heart/beat.ts',formats:['es'],fileName:'beat'},rollupOptions:{external:['three']}}});
  const B=await import('data:text/javascript;base64,'+Buffer.from((Array.isArray(built)?built[0]:built).output[0].code).toString('base64')),c=M.config.heart.beat;
  const point=p=>({x:p[0],y:p[1],z:p[2],set:(x,y,z)=>[x,y,z]});
  return (p,seconds)=>B.deformPoint(point(p),c,B.beatSignals(seconds,c),point(p));
}

const server=await serve(dist);
// The browser keeps a profile. It is given one folder that stays, so that nothing is removed when the browser
// closes (a browser started without one makes a folder of its own and removes it). Its size is printed at the end.
const profile=resolve(arg('profile',join(tmpdir(),'anchor-sites-scar-truth-profile')));
mkdirSync(profile,{recursive:true});
const bytesIn=dir=>readdirSync(dir,{withFileTypes:true}).reduce((n,e)=>{
  try{return n+(e.isDirectory()?bytesIn(join(dir,e.name)):e.isFile()?statSync(join(dir,e.name)).size:0);}catch{return n;}},0);
const browser=await chromium.launchPersistentContext(profile,{executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  viewport:{width:vw,height:vh},deviceScaleFactor:1});
let code=2,verdict='CANNOT JUDGE';
try{
  const page=await browser.newPage();
  await page.goto(server.origin+path+'?studyFrame='+frame,{waitUntil:'load',timeout:60000});
  await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({timeout:90000});
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,700)))));
  const picture=async()=>{const {data,info}=await sharp(await page.screenshot()).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    if(info.width!==vw||info.height!==vh)stop(`the picture is ${info.width}x${info.height}, not ${vw}x${vh}`);return data;};
  const facts=()=>page.evaluate(()=>{const h=document.getElementById('priorbeat-heart'),r=h.priorbeatReadout?.();
    return {layersOff:h.dataset.layersOff??'',screen:h.dataset.screen,renderedState:h.dataset.renderedState,readout:r?{version:r.version,canvas:r.canvas,heart:r.heart,camera:r.camera,frame:r.frame,floor:r.floor}:null};});
  // The page's own word for what the tissue shows; null when the heart element carries no such mark at all.
  const mark=()=>page.evaluate(()=>document.getElementById('priorbeat-heart').getAttribute('data-tissue-layers')),word=layer.toLowerCase(),show=m=>m===null?'not there':'"'+m+'"';
  const ask=enabled=>page.evaluate(([layer,enabled])=>{document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail:{layer,enabled}}));},[layer,enabled]);

  await settle();await settle();
  const drawn=await waitForMark(mark,word,{limitMs:waitS*1000});
  if(drawn.ok)await settle();
  const before=await facts();
  if(!before.readout?.heart?.outline||!before.readout.canvas?.cssBox)stop('the page gives no readout of the heart (priorbeatReadout)');
  // The readout's version: printed, and a version whose keys nobody here has read stops the run before any picture.
  const version=readoutVersionOf(before.readout);
  if(!version.known)stop(version.words);
  say(version.words);
  // Is the layer on this screen at all? The config of the judged build says which state the screen asks for and which states hold the
  // layer. Where the page marks no such layer and the config says the screen does not hold it, nothing is judged: it is no FAIL.
  // Where the state does hold the layer and the page marks none, the run goes on and FAILS as before.
  const onScreen=layerOnScreenOf(M.config,before.screen,word,readFileSync(new URL('../../config/showcase.json',import.meta.url),'utf8'));
  say(onScreen.words);
  if(!drawn.ok&&onScreen.says&&!onScreen.holds)leave(notOnScreenLine(onScreen,{layer,mark:drawn.mark}));
  if(drawn.ok&&onScreen.says&&!onScreen.holds)say('the page marks the layer all the same; it is judged as the page drew it');
  // The two curves: the fade's, and this layer's rise from its own edge, each named by the config of the build that is judged.
  // No name, or a name not known, stops the run before any picture; one stop names every curve the config does not name.
  const curve=fadeCurveOf(M.config.look?.layers);
  const edgeCurve=edgeCurveOf(M.config.look?.layers,word);
  const unnamed=[curve,edgeCurve].filter(c=>!c.known);if(unnamed.length)stop(unnamed.map(c=>c.words).join('; and '));
  say(curve.words);
  say(edgeCurve.words);
  if(before.layersOff.split(' ').includes(layer))stop(`the page starts with ${layer} already off`);
  // The page's boxes over the canvas, read before the first picture and again after the last: a box may come or go with the switch.
  const cb=before.readout.canvas.cssBox,within=[Math.max(0,cb[0]),Math.max(0,cb[1]),Math.min(vw,cb[0]+cb[2]),Math.min(vh,cb[1]+cb[3])];
  const boxesNow=async()=>paintedShapes(await page.evaluate(readPage,{within}));
  const boxesBefore=await boxesNow();
  const on=await picture();await settle();const again=await picture();
  await ask(false);await settle();
  // The mark is written with the picture that carries it, so a page that drew the layer must drop the word. Only asked of a page that had it.
  const gone=drawn.ok?await waitForMark(mark,word,{want:false,limitMs:waitS*1000}):null;
  if(gone?.ok)await settle();
  const after=await facts(),off=await picture(),boxesAfter=await boxesNow();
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
  say(`the page's mark of what the tissue shows (data-tissue-layers): ${show(drawn.mark)} after ${(drawn.waitedMs/1000).toFixed(1)} s`+(drawn.ok?'':` (time limit ${waitS} s)`)+(gone?`; after ${layer} was asked off: ${show(gone.mark)} after ${(gone.waitedMs/1000).toFixed(1)} s`:''));
  // The floor: the page says whether it drew one; where it lies is worked out here and held to the page's own depth of it.
  let mirror=null;
  const f=r.floor;
  if(f?.enabled&&f.targetSize){
    const move=p=>beat(p,seconds),planeY=floorHeight(model.ext);
    let low=0;for(let i=0;i<S.length;i+=3)if(S[i+1]>S[low+1])low=i;
    const tip=move([0,1,2].map(j=>model.ext.positions[low+j])),depth=floorDepthThrough(view,tip,planeY);
    say(`floor: drawn by the page (${f.drawn.join(', ')||'nothing'} on a ${f.targetSize.join('x')} target); its depth under the heart's lowest point, the page: ${f.planeDepthAtHeart?.toFixed(3)}; this instrument: ${depth?.toFixed(3)}`);
    if(!(Math.abs(depth-f.planeDepthAtHeart)<=.05))stop('this instrument does not find the floor where the page draws it, so it cannot tell the heart\'s mirror from the rest');
    mirror=floorMirror(model.ext,view,move,planeY,vw,vh,box,f.targetSize);
    mirror.carry=carrier(mirror.raster,model.reg,model.wall);
    say(`the heart's mirror on the floor: ${mirror.pixels} pixels of mirrored tissue (the lowest ${FLOOR.riseMm} mm), let through with a reach of ${mirror.reachPx} px for the floor's blur`);
  }else say('floor: the page draws none on this frame');
  // What each cell is to this layer: the registration's own data (src/core/placed-cells.json) and the engine's tissue.
  const placed=JSON.parse(readFileSync(new URL('../../src/core/placed-cells.json',import.meta.url),'utf8'));
  if(placed.glbSha256!==model.atlas.sha||placed.chart!==M.pin.space)stop('placed-cells.json is not of this heart and chart');
  const cells=layerCells(model.wall,placed,layer);
  say(`${layer} cells (${cells.ruleWords}): ${cells.count} on the chart (${Object.entries(cells.parts).map(([k,v])=>k+' '+v).join(', ')})`+
    (cells.channels?`; by channel: ${Object.entries(cells.channels).map(([k,v])=>k+' '+v).join(', ')}`:''));
  // The look's own numbers, read from the config when they are there. The amount is one number for the whole layer and is not needed.
  const look=M.config.look?.layers,given=look?.[word]?.edgeMm,edgeMm=given??STATED[word]?.edgeMm??null,fadeMm=look?.patchFadeMm??null;
  say(edgeMm===null?`rise: no edge is given for ${layer} (look.layers.${word}.edgeMm is not in the config), so the rise is not judged`
    :`rise: from the ${word.endsWith('s')?word+"'":word+"'s"} own edge over ${edgeMm} mm (look.layers.${word}.edgeMm: ${given===undefined?'not in the config yet; the figure is the lead\'s, stated':'from the config'}), by the curve "${edgeCurve.name}" (look.layers.${word}.edgeCurve); fade where the placed cells end: ${fadeMm===null?'look.layers.patchFadeMm is not in the config yet, so it is left out of the computed strength':'over '+fadeMm+' mm, from the config, by the curve "'+curve.name+'"'}`);
  const raster=rasterFaces(model.ext,S,vw,vh),carry=carrier(raster,model.reg,model.wall);
  // The page over the canvas: every shape of either reading, once.
  const key=s=>JSON.stringify(s),keysBefore=new Set(boxesBefore.map(key)),shapes=[...boxesBefore,...boxesAfter.filter(s=>!keysBefore.has(key(s)))];
  const same=boxesBefore.length===boxesAfter.length&&boxesAfter.every(s=>keysBefore.has(key(s)));
  const cover=coverOf(shapes,vw,vh),under=cover.at,limit=boxLimit(raster,carry,cells,under);
  const kinds={},overHeart=new Map();
  for(const s of shapes)kinds[s.kind]=(kinds[s.kind]??0)+1;
  for(let k=0;k<raster.face.length;k++){const i=raster.face[k]<0?0:under(k);if(i){const n=shapes[i-1].name+', '+shapes[i-1].kind;overHeart.set(n,(overHeart.get(n)??0)+1);}}
  say(`the page over the canvas: ${shapes.length} shapes that paint lie in or near the canvas box`+(shapes.length?` (${Object.entries(kinds).map(([k,v])=>k+' '+v).join(', ')})`:'')+
    `; under them: ${limit.heart.under} of the heart's ${limit.heart.pixels} pixels`+(same?'':'; the page\'s boxes were not the same before the first picture and after the last, and both readings are counted'));
  for(const [n,v] of [...overHeart].sort((a,b)=>b[1]-a[1]).slice(0,12))say(`  over the heart: ${n}: ${v} pixels`);
  if(overHeart.size>12)say(`  over the heart: and ${overHeart.size-12} more`);
  say(limit.words+' Whether a box is in front of the canvas or behind it is not worked out: every box that paints is counted as over it.');
  const changed=differing(on,off,vw,vh,box),unsteady=differing(on,again,vw,vh,box);
  // Like base: how much of the muscle shows at a pixel, by weight, in equal parts. The program's lines are held to the pin first.
  const programText=readFileSync(new URL('../../src/world/heart/tissue.ts',import.meta.url),'utf8'),program=programTermsOf(programText);
  if(program.sha256!==SHOW.programSha256)stop('the heart\'s program (src/world/heart/tissue.ts, from "float sept=" to "diffuseColor.rgb=") is not the one the muscle\'s show by weight was made for; scar-truth.test.mjs says what to do');
  const decide=layer==='Scar';
  say(`like base: how much of the muscle shows at a pixel, by weight (the heart's program fed with the heart file's weights only; the grain, the vessel picture, the film and the septa are left out), in ${SHOW.parts} equal parts; `+
    (decide?'the rise is judged inside each part, and the pooled figure is printed, not the verdict':'the pooled measure is the verdict for this layer, and the parts are printed as figures'));
  const number=muscleShowOf(raster,model.ext);
  const rise=edgeMm===null?null:riseOf(raster,carry,cells,strengthField(cells,{edgeMm,fadeMm,fadeCurve:curve.name,edgeCurve:edgeCurve.name}),stepOf(on,off),{under,classOf:showPartOf(number),classesDecide:decide,numberOf:diagnosis?number:null});
  if(split){
    // No verdict is worked out and none is printed.
    const L=M.config.look?.layers;
    if(edgeMm===null||!(L?.scar?.amount>0&&L.scar.edgeMm>0&&L.channels?.edgeMm>0&&L.patchFadeMm>=0)||!/^#[0-9a-f]{6}$/i.test(L.scar.color??''))
      stop('the split needs the look\'s own numbers (config look.layers: scar.color, scar.amount, scar.edgeMm, channels.edgeMm, patchFadeMm)');
    if(JSON.stringify(vesselPinOf(programText))!==JSON.stringify(VESSEL))stop('the heart\'s program does not hold the vessel picture\'s lines as scar-split.mjs has them; scar-split.test.mjs says what to do');
    const scene=await loadSceneTerm(root,{build}),factors=sceneFactorsOf(scene,{raster,mesh:model.ext,reg:model.reg,caseId:M.caseId,look:L});
    const vessel=vesselLeftOf(raster,model.ext,vesselField(root)),pale=[1,3,5].map(i=>parseInt(L.scar.color.slice(i,i+2),16));
    const ramps=rampsOf(cells,{edgeMm,fadeMm,fadeCurve:curve.name,edgeCurve:edgeCurve.name}),strength=strengthField(cells,{edgeMm,fadeMm,fadeCurve:curve.name,edgeCurve:edgeCurve.name}),measured=stepOf(on,off);
    const valuesOf=k=>{const two=ramps(carry(k).uv),f=factors(k),show=number(k),v=vessel(k),left=show*v,far=Math.max(...[0,1,2].map(j=>Math.abs(pale[j]-off[4*k+j])));
      return {own:f.own,depth:f.depth,patch:f.patch,term:f.term,edge:two.edge,fade:two.fade,strength:two.edge*two.fade,show,vessel:v,left,far,foretold:f.term*left*far,step:measured(k),
        mm:f.mm,rimFace:f.rim,fading:f.patch<1?1:0,whole:f.patch<1&&two.fade>=1?1:0};};
    const d=splitLines(splitOf(raster,carry,cells,strength,{classOf:showPartOf(number),valuesOf,under}),{layer,
      words:{own:'the scene\'s own-cell factor',depth:'its depth factor (where own)',patch:'its patch-fade',term:`the term (own x depth x patch-fade x amount ${L.scar.amount})`,
        edge:'this tool\'s edge ramp',fade:'this tool\'s fade ramp',strength:'this tool\'s strength (edge ramp x fade ramp)',show:'left by weight (fat, crown, region)',vessel:'left by the vessel picture',left:'left by both',
        far:'levels from the pale to the picture with the layer off',foretold:'step foretold',step:'step measured',
        mm:'the scene\'s way in from its rim, mm',rimFace:'pixels on a face that touches the scene\'s rim',fading:'pixels where the scene\'s patch-fade is under 1',whole:'of them, where this tool\'s fade ramp is 1'},
      counts:['rimFace','fading','whole'],
      digits:{far:2,foretold:2,step:2},
      notes:[`the scene's factors are worked by the scene's own code (${SCENE_FILES.join(', ')}), bundled in memory; the place is the pixel's place on the heart at rest, on the scene's own chart`,
        `bands: this tool's strength, an edge ramp over ${edgeMm} mm by the curve "${edgeCurve.name}", times a fade ramp over ${fadeMm} mm by the curve "${curve.name}"; parts: how much of the muscle shows by weight; both are the verdict's own cuts`,
        `the pale is ${L.scar.color}, levels ${pale.join(', ')}; in the program's own count ${scene.linearColor(L.scar.color).map(x=>x.toFixed(4)).join(', ')}; the levels from it are the largest of red, green and blue, as the step is`,
        'the step foretold is the term times what both coverings leave times those levels, worked at each pixel, then averaged; it takes the light, the tone curve and the screen\'s curve as straight, which they are not: a rough figure',
        'NOT READ, the missing factors: the connective film (tissue.ts lines 75 to 78), the grain in the fat weight (line 59) and the septa (line 79); by the program\'s own numbers the film leaves 0.575 of the muscle or more and the septa 0.72 or more',
        'the vessel picture is read at its full size (tissue.ts lines 56, 57, 67 to 69); the page reads a smaller copy where it is small on the screen']});
    for(const l of rimLines(rimOf(scene,{mesh:model.ext,reg:model.reg,cells})))say(l);
    for(const l of d.slice(0,-1))say(l);verdict=d.at(-1);code=4;
  }else if(rings){
    // No verdict is worked out and none is printed.
    if(edgeMm===null)throw Error('no edge is given for the layer, so there are no bands of strength and no rings to diagnose');
    const strength=strengthField(cells,{edgeMm,fadeMm,fadeCurve:curve.name,edgeCurve:edgeCurve.name});
    const d=ringLines(ringsOf(raster,carry,cells,strength,edgeDepthOf(cells),stepOf(on,off),{classOf:showPartOf(number),under,lightOn:lightnessOf(on),lightOff:lightnessOf(off),shareOn:lightOf(on),shareOff:lightOf(off)}),{own:`the ${layer} layer`,layer});
    for(const l of d.slice(0,-1))say(l);verdict=d.at(-1);code=4;
  }else if(diagnosis){
    // No verdict is worked out and none is printed.
    if(!rise)throw Error('no edge is given for the layer, so there are no bands of strength to diagnose');
    const d=diagnosisLines(rise,`the ${layer} layer`);for(const l of d.slice(0,-1))say(l);verdict=d.at(-1);code=4;
  }else{
  const result=judge({changed,unsteady,switched,carry,raster,cells,mirror,marked:drawn.ok,stillMarked:gone?!gone.ok:false,markLimitMs:waitS*1000,rise,under});
  const out=lines(result,changed.length?coverage(raster,carry,changed,cells,under):null);
  for(const l of out.slice(0,-1))say(l);
  verdict=out.at(-1);code=exitCodeOf(result);
  }
}catch(e){verdict='CANNOT JUDGE: '+String(e.message??e).split('\n')[0];code=2;}
finally{await browser.close();await server.close();}
say('left in place, not removed: the browser\'s profile at '+profile+', '+bytesIn(profile)+' bytes');
say(verdict);
process.exit(code);
