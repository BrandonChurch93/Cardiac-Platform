// The turned-view reading of the anchor sites, run against the BUILT product (dist/), in one headless Chromium.
//
//   npm run build
//   node tools/anchor-sites/site-turns.mjs [--path /app/case/c-0417/findings/rhythm/wave/] [--size 1920x1080|wide|phone] [--frames 0,8,16] [--step 10] [--fine -46:2:2] [--wait 30] [--dist dist] [--says "<the caller's word for this build>"]
//
// It opens the screen held at ?studyFrame=<frame>, once for each frame asked, and turns the heart as a visitor
// does: by the driver's own pointer, pressed on the heart's canvas, dragged a few pixels at a time, held still and
// let go (site-turns-core.mjs, `dragBy`). It reads at rest: two reads of the readout that agree and both say
// frame.atRest. At each turn it asks the scene's readout for the anchors with {visible:true} and prints, for each
// site, the scene's word: seen, or hidden and by what (turned away, behind tissue, off the canvas). Beside it, and
// no part of it, it says which boxes of the page paint over the site (page-boxes.mjs): a panel, a label, a line. The walk goes one way all round from home, every --step
// degrees, with the finer turns of --fine (from:to:step) in the same walk, and ends at home again.
// It asks nothing of the product beyond the readout it has today, edits nothing, makes no event in the page.
// If a held page takes no drag it says so and reads a live page, taking the frames as they come.
// Beside the scene's word it puts way A: this tool's own model of the same word (the scene's rule written again
// in site-turns-core.mjs, `sightOf`, on the heart file's drawn mesh moved by the product's beat, at the azimuth
// the page read). Way A is a model and is not BUILT. Where the two differ both are printed. Neither is tuned:
// the slack and the normal's step are read from the scene's file (src/core/anchor-sites.ts) and used as they are.
// Beside the word it prints the scene's facing and visible for each site at each turn: facing is what a label obeys today.
// For each mark of the page over a site it prints the mark's tag and the nearest ancestor that carries a name (an id,
// a class, or a data-, aria-label, role, title or name attribute), as the page gives them. It works out no owner.
// It prints the hand's travel and each seen site's travel side by side, for a drag across and for a drag up.
// It also prints: which way a drag to the right takes camera.azimuth, and which way the seen sites then move on
// the page (with the hand or against it); how far the turn reached and whether that is all round; whether a drag up or down changes anything the readout gives; which frames were read; and, at
// every turn where a site's word is not the same at each frame, the word frame by frame, so a flip shows.
// It reads the readout's version first and cannot judge one whose keys it has not read. It cannot judge a build
// whose readout names no anchors: the sites must stand in the config the dist was built from.
// It does not know which commit the dist was built from: the caller says it (--says), and the word is printed as the caller's.
// It writes no file of its own and takes none away; the browser's profile stays in one folder, its size printed.
// Every line is headed "a reading, not a verdict". Exit code: 0 the reading was made, 2 it could not be.
import {existsSync,mkdirSync,readdirSync,readFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {build} from 'vite';
import {serve} from '../layoutcheck/serve.mjs';
import * as M from './model.mjs';
import {readPage,paintedShapes} from './page-boxes.mjs';
import {sceneView,readoutVersionOf} from './scar-truth-core.mjs';
import {changedKeys,differ,dragBy,dragOf,facingOf,findPress,flipOf,handOf,markedShapes,nearestHiding,offCanvas,perPxOf,reachOf,restOf,runsOf,sceneWord,senseOf,shortWay,sightOf,travelOf,turnsOf} from './site-turns-core.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0&&process.argv[i+1]!==undefined?process.argv[i+1]:fallback;};
const HEAD='a reading, not a verdict: ';
const say=s=>console.log(HEAD+s),stop=why=>{say('CANNOT JUDGE: '+why);process.exit(2);};
const sizeArg=arg('size','1920x1080'),named=M.config.layout.sizes[sizeArg],[vw,vh]=named?[named.width,named.height]:sizeArg.split('x').map(Number);
const path=arg('path','/app/case/c-0417/findings/rhythm/wave/'),frames=arg('frames','0,8,16').split(',').map(Number),step=Number(arg('step','10')),waitS=Number(arg('wait','30')),dist=resolve(root,arg('dist','dist'));
const fineArg=arg('fine',null),fine=fineArg?(([from,to,by])=>({from,to,step:by}))(fineArg.split(':').map(Number)):null,says=arg('says',null);
if(!existsSync(resolve(dist,'index.html')))stop('no built product at '+dist+' (run npm run build)');
if(!(vw>0&&vh>0&&waitS>=0&&frames.length&&frames.every(f=>Number.isInteger(f)&&f>=0)))stop('bad --size, --frames or --wait');
let walk;try{walk=turnsOf({step,fine});}catch(e){stop(e.message);}
const source=file=>existsSync(resolve(root,file))?readFileSync(resolve(root,file),'utf8'):null;
const perPx=perPxOf(source('src/core/visitor-runtime.ts')??'');
if(perPx===null)stop('the radians a pixel of drag turns are not in this tree (src/core/visitor-runtime.ts, TURN_RADIANS_PER_PX)');
const sceneFile=source('src/core/anchor-sites.ts'),SLACK=Number(/export const SEEN_SLACK_MM=([0-9.]+);/.exec(sceneFile??'')?.[1]),NORMAL_STEP=Number(/export const NORMAL_STEP_MM=([0-9.]+);/.exec(sceneFile??'')?.[1]);
if(!(SLACK>=0&&NORMAL_STEP>0))stop('way A cannot be made: the scene\'s rule is not in this tree (src/core/anchor-sites.ts, SEEN_SLACK_MM and NORMAL_STEP_MM)');
// The sites way A works on: the config of the tree this tool stands in, the case the path names.
const slug=/\/case\/([^/]+)\//.exec(path)?.[1],data=M.config.cases?.list?.find(c=>c.slug===slug)?.data,configSites=(data&&M.config.cases[data]?.sites?.list)||[];

/** The product's own beat (src/world/heart/beat.ts), made runnable here by the repo's own vite, in memory. */
async function productBeat(){
  const built=await build({configFile:false,logLevel:'silent',root,build:{write:false,target:'es2022',minify:false,lib:{entry:'src/world/heart/beat.ts',formats:['es'],fileName:'beat'},rollupOptions:{external:['three']}}});
  const B=await import('data:text/javascript;base64,'+Buffer.from((Array.isArray(built)?built[0]:built).output[0].code).toString('base64')),c=M.config.heart.beat;
  const point=p=>({x:p[0],y:p[1],z:p[2],set:(x,y,z)=>[x,y,z]});
  return (p,seconds)=>B.deformPoint(point(p),c,B.beatSignals(seconds,c),point(p));
}
const beat=await productBeat(),mesh=M.readAtlasAll().exterior,P=mesh.positions,I=mesh.indices,fps=M.config.film.fps,beatFrames=Math.round(60/M.config.heart.beat.restBpm*fps);
/** Way A's heart at a time of the beat: every drawn triangle moved, and each site with what stands on its moved tissue. Kept for each time asked. */
const movedAt=new Map();
function moved(seconds){
  const key=seconds.toFixed(6);let m=movedAt.get(key);if(m)return m;
  const V=new Float64Array(P.length),T=new Float64Array(I.length*3);
  for(let j=0;j<P.length/3;j++){const q=beat([P[3*j],P[3*j+1],P[3*j+2]],seconds);V[3*j]=q[0];V[3*j+1]=q[1];V[3*j+2]=q[2];}
  for(let k=0;k<I.length;k++)for(let a=0;a<3;a++)T[3*k+a]=V[3*I[k]+a];
  const sites=configSites.map(x=>{
    const at=beat(x.restMm,seconds),n=M.unit(x.normal),t1=M.unit(M.cross(Math.abs(n[0])<.9?[1,0,0]:[0,1,0],n)),t2=M.cross(n,t1);
    const a=M.sub(beat(M.add(x.restMm,M.mul(t1,NORMAL_STEP)),seconds),at),b=M.sub(beat(M.add(x.restMm,M.mul(t2,NORMAL_STEP)),seconds),at);
    return {id:x.id,at,normal:M.cross(a,b)};
  });
  movedAt.set(key,m={T,sites});return m;
}
/** Way A's word for every site of the config, at the camera and the canvas box the page read and a time of the beat. */
function wayA(camera,box,seconds){
  const view=sceneView(camera,box),m=moved(seconds);
  return m.sites.map(s=>{const sight=sightOf({eye:view.eyeLocal,at:s.at,normal:s.normal,triangles:m.T,slackMm:SLACK/view.scale}),q=view.toScreen(s.at),screen=q[2]>0?[q[0],q[1]]:null;
    return {id:s.id,...sight,screen,off:offCanvas(screen,box,[vw,vh])};});
}
const wordsOfA=a=>{const by=[a.away?'turned away':'',a.behind?'behind tissue':'',a.off?'off the canvas':''].filter(Boolean);return {seen:by.length===0,by};};

const server=await serve(dist);
// The browser keeps a profile. It is given one folder that stays, so that nothing is taken away when the browser
// closes (a browser started without one makes a folder of its own and clears it). Its size is printed at the end.
const profile=resolve(arg('profile',join(tmpdir(),'anchor-sites-site-turns-profile')));
mkdirSync(profile,{recursive:true});
const bytesIn=dir=>readdirSync(dir,{withFileTypes:true}).reduce((n,e)=>{
  try{return n+(e.isDirectory()?bytesIn(join(dir,e.name)):e.isFile()?statSync(join(dir,e.name)).size:0);}catch{return n;}},0);
const browser=await chromium.launchPersistentContext(profile,{executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  viewport:{width:vw,height:vh},deviceScaleFactor:1});
const fix=(n,d=2)=>n===null||n===undefined?'none':Number(n).toFixed(d),UP_DOWN_PX=40,HAND_PX=20;
let exit=0;
try{
  say(`the turned views of the anchor sites; the page ${path}, the window ${vw}x${vh}, the built product at ${dist}`);
  say(says?`the caller's word for this build, not read by this tool: ${says}`:'the caller gave no word for this build (--says): which commit the dist was built from is not known here');
  say(`the walk: ${walk.length} turns after home, one way all round every ${step} degrees${fine?`, and every ${fine.step} from ${fine.from} to ${fine.to}`:''}, ending at home again; the frames asked: ${frames.join(', ')} of the ${beatFrames} of one beat at ${fps} a second`);
  say(`a pixel of drag is ${perPx} radians (${fix(perPx*180/Math.PI,4)} degrees) by the product's source, so a turn asked lands within half of that; the azimuth printed is the one the page read`);
  say(`way A is this tool's own model, not BUILT, not the scene's function: the drawn mesh "${mesh.name}", ${I.length/3} triangles, moved by the product's beat; slack ${SLACK} mm and normal step ${NORMAL_STEP} mm read from the scene's file, used as they are; ${configSites.length} sites in the config of this tree for the case "${slug}"`);
  let sense=null,live=false;const records=[],azimuths=[],answers=[];
  // One pass is one page: held at one frame, or (when a held page takes no drag) live, read as many times a turn as frames were asked.
  const passes=frames.map(frame=>({frame,query:'?studyFrame='+frame,reads:1}));
  for(let pi=0;pi<passes.length;pi++){
    const pass=passes[pi],page=await browser.newPage();
    await page.goto(server.origin+path+pass.query,{waitUntil:'load',timeout:60000});
    await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({timeout:90000});
    const wait=ms=>page.waitForTimeout(ms);
    const asked=()=>page.evaluate(()=>document.getElementById('priorbeat-heart').priorbeatReadout({visible:true}));
    const plain=()=>page.evaluate(()=>{const r=document.getElementById('priorbeat-heart').priorbeatReadout();return {azimuth:r.camera?.azimuth,atRest:r.frame?.atRest,settled:r.frame?.settled};});
    // The page's own word that it owes its picture nothing more, waited for; the reading goes on without it and says so.
    let settled=false;for(const until=Date.now()+waitS*1000;Date.now()<until;await wait(200))if((await plain()).settled===true){settled=true;break;}
    const first=await asked(),version=readoutVersionOf(first);
    if(pi===0)say(version.words);
    if(!version.known)stop(version.words);
    if(!first.canvas?.cssBox||typeof first.camera?.azimuth!=='number')stop('the page gives no canvas box or no camera azimuth in its readout');
    if(!first.anchors?.length)stop('the readout of this build names no anchors: the sites are not in the config it was built from');
    if(pi===0){
      const ids=first.anchors.map(a=>a.id),mine=configSites.map(s=>s.id);
      say(`the readout names ${ids.length} anchors: ${ids.join(', ')}`);
      if(ids.join()!==mine.join())stop(`way A's sites are not the scene's: the config of this tree names ${mine.join(', ')||'none'}`);
    }
    const label=pass.frame===null?'the live page':`held at frame ${pass.frame}`;
    say(`---- ${label} ---- frame.settled ${settled?'true':'NOT true after '+waitS+' s'}; frame.index ${first.frame.index}, timeMs ${fix(first.frame.timeMs,1)}, frozen ${first.frame.frozen}; home as loaded: azimuth ${fix(first.camera.azimuth)}, elevation ${fix(first.camera.elevation)}; canvas box [${first.canvas.cssBox.map(n=>fix(n,0))}]`);
    /** Rest, as the page reads it: two reads that agree, both saying atRest. Waited for; said when it does not come. */
    const rest=async()=>{let a=await plain();for(let i=0;i<40;i++){await wait(120);const b=await plain(),r=restOf(a,b);if(r.atRest)return r;if(a.atRest===undefined)return r;a=b;}return {atRest:false,words:'not at rest after 5 s'};};
    const drag=async(px,dy=0)=>{
      const press=await page.evaluate(findPress,{left:Math.max(8,6-px),right:Math.max(8,6+px)});
      if(!press&&Math.abs(px)>60){
        // A drag longer than the canvas is wide here: made as two drags, one after the other.
        const half=Math.trunc(px/2);await drag(half,dy);return drag(px-half,0);
      }
      if(!press){
        // What the page has at the middle of the canvas instead, named for the reader.
        const over=await page.evaluate(()=>{const c=document.querySelector('#priorbeat-heart canvas'),b=c.getBoundingClientRect(),e=document.elementFromPoint((Math.max(0,b.left)+Math.min(innerWidth,b.right))/2,(Math.max(0,b.top)+Math.min(innerHeight,b.bottom))/2);
          const cls=e&&typeof e.className==='string'?e.className.trim().split(/\s+/)[0]:'';return e?e.tagName.toLowerCase()+(e.id?'#'+e.id:cls?'.'+cls:''):'nothing';});
        stop(`no place on the heart's canvas takes the pointer with room for a drag of ${px} px across and ${dy} px down: a box of the page lies over it (at the middle of the canvas: ${over})`);
      }
      await dragBy(page.mouse,{from:[press.x,press.y],px,dy,wait});
      const r=await rest();if(!r.atRest)say(`NOT AT REST after a drag of ${px} px: ${r.words}; read as it is`);
      return press;
    };
    /** One reading: the scene's word and way A's for each site, the page's boxes, and where the two differ. */
    const reading=async(askedDeg,record=true)=>{
      const lines=[];
      for(let k=0;k<pass.reads;k++){
        if(k)await wait(Math.round(1000*beatFrames/fps/pass.reads));
        const r=await asked(),box=r.canvas.cssBox,within=[Math.max(0,box[0]),Math.max(0,box[1]),Math.min(vw,box[0]+box[2]),Math.min(vh,box[1]+box[3])];
        const shapes=markedShapes(await page.evaluate(readPage,{within}),paintedShapes),seconds=(r.frame.timeMs??0)/1000,model=wayA(r.camera,box,seconds);
        const words=r.anchors.map(a=>sceneWord(a,{canvas:box,window:[vw,vh],shapes})),diffs=words.map((w,i)=>differ(w,model[i]));
        const gap=Math.max(...r.anchors.map((a,i)=>a.screen&&model[i].screen?Math.hypot(a.screen[0]-model[i].screen[0],a.screen[1]-model[i].screen[1]):0));
        const rec={pass:pi,frame:pass.frame??r.frame.index,asked:askedDeg,azimuth:r.camera.azimuth,elevation:r.camera.elevation,seconds,words,model,diffs,gap,readout:r};
        if(record)records.push(rec);
        const seen=words.filter(w=>w.seen).map(w=>w.id),hidden=words.filter(w=>w.known&&!w.seen).map(w=>`${w.id} (${w.by.join(', ')})`),unknown=words.filter(w=>!w.known).map(w=>w.id);
        const under=words.filter(w=>w.under.length).map(w=>`${w.id} under ${w.under.join(' and ')}`);
        const differs=diffs.flatMap((d,i)=>d.map(x=>`${words[i].id} ${x}`));
        const yn=b=>b===true?'yes':b===false?'no':'not given';
        say(`frame ${rec.frame}, asked ${askedDeg}, azimuth read ${fix(rec.azimuth)}: the scene: seen ${seen.join(', ')||'none'}; hidden ${hidden.join(', ')||'none'}${unknown.length?'; no word '+unknown.join(', '):''}; facing/visible as the scene gave them: ${r.anchors.map(a=>`${a.id} ${yn(a.facing)}/${yn(a.visible)}`).join(', ')}; the page's boxes over a site: ${under.join('; ')||'none'}; way A ${differs.length?'DIFFERS: '+differs.join('; '):'says the same'}`);
        lines.push(rec);
      }
      return lines.at(-1);
    };
    let now=(await reading(0)).azimuth;const mine=[now];
    if(pi===0){
      // Up and down, at home, before any turn: what a drag of the pointer straight up, then straight down, changes in the readout.
      const before=await asked(),SET_ASIDE=['light','scene.drawn'];
      await drag(0,-UP_DOWN_PX);const up=await asked();await drag(0,UP_DOWN_PX);const down=await asked();
      const list=(a,b,aside)=>changedKeys(a,b,aside).join(', ')||'nothing';
      answers.push(`a drag up or down, at home: ${UP_DOWN_PX} px straight up changed in the readout: ${list(before,up,[])}; then ${UP_DOWN_PX} px straight down, against the read before both: ${list(before,down,[])}. Apart from the pointer's light and the count of pictures drawn: ${list(before,up,SET_ASIDE)}, then ${list(before,down,SET_ASIDE)}. camera.elevation read ${fix(before.camera.elevation)}, ${fix(up.camera.elevation)}, ${fix(down.camera.elevation)}`);
      // The hand's travel and each seen site's, side by side: for the drag up here, for the drag across below.
      const travels=(hand,a,b)=>{const both=a.anchors.map((x,i)=>x.visible===true&&b.anchors[i].visible===true&&x.screen&&b.anchors[i].screen?i:-1).filter(i=>i>=0);
        return {both,words:both.map(i=>{const t=travelOf(hand,a.anchors[i].screen,b.anchors[i].screen);return `${a.anchors[i].id} ${fix(t.across,1)} across and ${fix(t.down,1)} down (${fix(t.forOne,2)} px for one px of the hand)`;}).join(', ')||'none'};};
      answers.push(`the hand's travel and each seen site's, side by side, a drag up: the hand travelled 0 px across and ${-UP_DOWN_PX} px down (up); each site the scene says visible before and after travelled: ${travels([0,-UP_DOWN_PX],before,up).words}. One to one would be 1.00 for each`);
      // With the hand or against it: where each site is on the page before and after one drag to the right, then the same drag back.
      const there=await asked();await drag(HAND_PX);const turned=await asked();await drag(-HAND_PX);const back=await asked();
      const seenBoth=there.anchors.map((a,i)=>a.visible===true&&turned.anchors[i].visible===true&&a.screen&&turned.anchors[i].screen?i:-1).filter(i=>i>=0);
      answers.push(`with the hand or against it: a drag of ${HAND_PX} px to the right took camera.azimuth from ${fix(there.camera.azimuth,4)} to ${fix(turned.camera.azimuth,4)}; x on the page before and after, for each site the scene says visible at both: ${seenBoth.map(i=>`${there.anchors[i].id} ${fix(there.anchors[i].screen[0],1)} to ${fix(turned.anchors[i].screen[0],1)} (${fix(turned.anchors[i].screen[0]-there.anchors[i].screen[0],1)})`).join(', ')||'none'}; the seen sites moved ${handOf(HAND_PX,seenBoth.map(i=>turned.anchors[i].screen[0]-there.anchors[i].screen[0])).words}; the same drag back left camera.azimuth at ${fix(back.camera.azimuth,4)}`);
      answers.push(`the hand's travel and each seen site's, side by side, a drag across: the hand travelled ${HAND_PX} px across (to the right) and 0 px down; each site the scene says visible before and after travelled: ${travels([HAND_PX,0],there,turned).words}. One to one would be 1.00 for each`);
      now=back.camera.azimuth;
      // The sense of a drag, read: one drag to the right.
      const px=Math.max(1,Math.round(step*Math.PI/180/perPx));await drag(px);const after=(await plain()).azimuth;sense=senseOf(now,after,px,perPx);
      if(sense===null&&after===now&&pass.frame!==null){
        // A held page that takes no drag: said, and a live page is read instead, the frames taken as they come.
        say(`THE HELD PAGE TOOK NO DRAG: ${px} px to the right left camera.azimuth at ${fix(now)}. A live page is read instead, ${frames.length} reads a turn, the frames taken as they come.`);
        live=true;passes.length=0;passes.push({frame:null,query:'',reads:frames.length});pi=-1;records.length=0;await page.close();continue;
      }
      if(sense===null)stop(`a drag of ${px} px to the right took camera.azimuth from ${fix(now,4)} to ${fix(after,4)}: neither ${fix(px*perPx*180/Math.PI,4)} degrees up nor down`);
      answers.unshift(`the sign: a drag of ${px} px to the right took camera.azimuth from ${fix(now,4)} to ${fix(after,4)}: a drag to the right takes it ${sense>0?'UP':'DOWN'}, ${fix(perPx*180/Math.PI,4)} degrees a pixel`);
      now=after;mine.push(now);
    }
    let short=0;
    for(const target of walk){
      const d=dragOf(now,target,perPx,sense);
      if(d.px)await drag(d.px);
      const rec=await reading(target,target!==0);
      if(Math.abs(shortWay(rec.azimuth-d.lands))>.01){short++;say(`THE DRAG FELL SHORT OR WENT ON: asked ${target}, ${d.px} px should land on ${fix(d.lands,4)}, the page read ${fix(rec.azimuth,4)}`);}
      now=rec.azimuth;mine.push(now);
      if(target===0){
        // Home again after the round: the same word as at the start?
        const start=records.find(r=>r.pass===pi&&r.asked===0),same=start.words.every((w,i)=>w.seen===rec.words[i].seen&&w.by.join()===rec.words[i].by.join());
        say(`home again after the round: azimuth read ${fix(rec.azimuth,4)} (as loaded ${fix(start.azimuth,4)}); the scene's words ${same?'are the same as at the start':'are NOT the same as at the start'}`);
      }
    }
    const reach=reachOf(mine);azimuths.push({label,reach,short});
    if(pi===0){
      // The other way, once: one drag back, read, and forward again.
      const px=Math.max(1,Math.round(step*Math.PI/180/perPx));await drag(-px*sense);const back=(await plain()).azimuth;await drag(px*sense);const forth=(await plain()).azimuth;
      answers.push(`the other way, tried once from home: ${px} px took camera.azimuth from ${fix(now,4)} to ${fix(back,4)}, and ${px} px back to ${fix(forth,4)}`);
    }
    await page.close();
  }

  // What was read, site by site.
  say(`==== what was read, ${vw}x${vh}${live?', a live page':''} ====`);
  for(const a of answers.slice(0,1))say(a);
  for(const a of azimuths)say(`how far the turn reached, ${a.label}: the least azimuth read ${fix(a.reach.least)}, the greatest ${fix(a.reach.greatest)}; the turns between reads sum to ${fix(a.reach.sum)} degrees; ${a.short} drags fell short or went on; ${a.reach.allRound&&!a.short?'the turn goes ALL ROUND that way and stopped nowhere':'the turn did NOT go all round as walked'}`);
  for(const a of answers.slice(1))say(a);
  const read=[...new Set(records.map(r=>r.frame))];
  say(`the frames read: ${live?'as they came on a live page; frame.index of each read is in its line above':read.join(', ')+', each on a page held at it'}`);
  const turns=[...new Set(records.map(r=>r.asked))].sort((a,b)=>a-b),ids=configSites.map(s=>s.id),span=(a,b)=>a===b?`${a}`:`${a} to ${b}`;
  const at=(deg,i)=>records.filter(r=>r.asked===deg).map(r=>({frame:r.frame,...r.words[i],azimuth:r.azimuth,a:wordsOfA(r.model[i])}));
  let flips=0,differing=0,gap=0;for(const r of records){differing+=r.diffs.filter(d=>d.length).length;gap=Math.max(gap,r.gap);}
  // Way A over the whole beat at the azimuth each turn read: in how many of the beat's frames it says each site hidden.
  const wholeBeat=new Map(turns.map(deg=>{const rec=records.find(x=>x.asked===deg),n=ids.map(()=>0);
    for(let f=0;f<beatFrames;f++)wayA(rec.readout.camera,rec.readout.canvas.cssBox,f/fps).forEach((a,i)=>{if(!wordsOfA(a).seen)n[i]++;});
    return [deg,n];}));
  ids.forEach((id,i)=>{
    const rows=turns.map(deg=>{const w=at(deg,i),f=flipOf(w);return {deg,w,f,label:f.flips?'FLIPS inside the beat':f.line,some:w.some(x=>!x.seen),every:w.every(x=>!x.seen)};});
    say(`${id}, the scene's word by the turn asked: ${runsOf(rows).map(r=>`${span(r.from,r.to)}: ${r.label}`).join('; ')}`);
    const near=(rows,key)=>{const n=nearestHiding(rows.map(r=>({deg:r.deg,hidden:r[key]})),0),one=s=>s===null?'never, as read':s.lastSeen===null?'hidden at home':`${Math.abs(s.hidden)} degrees (last read not so at ${s.lastSeen})`;return `to the positive side ${one(n.positive)}, to the negative ${one(n.negative)}`;};
    const faces=turns.map(deg=>{const f=facingOf(at(deg,i));return {deg,label:f.line.startsWith('FACING FLIPS')?'FACING FLIPS inside the beat':f.line};});
    say(`${id}, the scene's facing by the turn asked (what a label obeys today): ${runsOf(faces).map(r=>`${span(r.from,r.to)}: ${r.label}`).join('; ')}`);
    say(`${id}, from home to the nearest turn read where the scene says hidden at some frame read: ${near(rows,'some')}; at every frame read: ${near(rows,'every')}`);
    for(const r of rows){
      const hiddenA=wholeBeat.get(r.deg)[i];
      const aFlips=r.w.some(x=>x.a.seen)&&r.w.some(x=>!x.a.seen),some=hiddenA>0&&hiddenA<beatFrames;
      if(r.f.flips)flips++;
      if(r.f.flips||aFlips||some)say(`${id} at ${r.deg} (azimuth read ${fix(r.w[0].azimuth)}): the scene: ${r.f.flips?r.f.line:r.w.map(x=>`frame ${x.frame} ${x.seen?'seen':'hidden ('+x.by.join(', ')+')'}`).join(', ')}; way A at the same frames: ${r.w.map(x=>`frame ${x.frame} ${x.a.seen?'seen':'hidden ('+x.a.by.join(', ')+')'}`).join(', ')}; way A over the whole beat: hidden in ${hiddenA} of ${beatFrames} frames`);
    }
  });
  // The page's boxes over a site: for each site and each box, the turns asked where it was read so.
  const under=new Map();for(const r of records)r.words.forEach(w=>{for(const u of w.under){const k=`${w.id} under ${u}`;if(!under.has(k))under.set(k,new Set());under.get(k).add(r.asked);}});
  if(!under.size)say('the page\'s boxes over a site: none at any turn read');
  for(const [k,at] of under)say(`the page's boxes over a site: ${k}, at ${at.size===turns.length?'every turn read':[...at].sort((a,b)=>a-b).join(', ')}`);
  // Each such mark as the page gives it: its tag and the nearest ancestor that carries a name. No owner is worked out here.
  const marks=new Map();for(const r of records)r.words.forEach(w=>{for(const m of w.marks){const k=`${m}; read over ${w.id}`;if(!marks.has(k))marks.set(k,new Set());marks.get(k).add(r.asked);}});
  for(const [k,at] of marks)say(`a mark of the page over a site, as the page gives it and no further: ${k}, at ${at.size===turns.length?'every turn read':[...at].sort((a,b)=>a-b).join(', ')}`);
  say(`the scene's place for a site and way A's: the greatest distance between them at any reading is ${fix(gap,3)} px`);
  say(`the reading was made: ${records.length} readings of ${ids.length} sites; ${flips} turns of a site where the scene's word flips inside the beat; ${differing} words of a site at a reading where the scene and way A differ, each printed above with both sides. Not a verdict.`);
}
catch(e){say('CANNOT JUDGE: the reading broke: '+(e?.message??e));exit=2;}
finally{await browser.close();await server.close();}
say('left in place, not taken away: the browser\'s profile at '+profile+', '+bytesIn(profile)+' bytes');
process.exit(exit);
