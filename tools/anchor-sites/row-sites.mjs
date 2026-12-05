// The rows and their sites: a survey of the BUILT product (dist/), in one headless Chromium. It judges nothing.
//
//   npm run build
//   node tools/anchor-sites/row-sites.mjs [--size 1920x1080|wide|medium|tablet|phone] [--frame 0] [--wait 30] [--dist dist] [--only FI-4,FI-3] [--profile <folder>]
//
// For each screen of the config (config.screens[], every one unless --only names some) it opens the screen held at
// ?studyFrame=<frame>, waits for the heart's own word that it is ready, and reads the page as it stands at rest:
//   the rows: every entry of a description list the page shows (its words and its value as written), and any other
//     element the page marks as the source of a hairline (data-hairline-source). A row at rest is a row the page
//     draws: the browser is asked (checkVisibility). A row that has a box and is not drawn (inside a closed
//     disclosure) is listed apart with the name of what hides it, and is not counted as a row at rest.
//     "Drawn" does not mean "in view": each row drawn at rest is given one of three words for where it lies (in the
//     window; in a scrolling box but outside what that box shows at rest; outside the window), by the middle of its own
//     box, and one line counts them. Nothing is moved to find it out;
//   the lines: the hairline layer's own marks (data-hairline-id, -part, -kind, -state and the line's two ends);
//   the sites the scene says it drew: the last "priorbeat:drawn" the page heard (listened for, never sent);
//   the scene's picture at that moment: the steps its frame-rate fallback had taken, and the tier, from the scene's own
//     readout (quality.fallbackStep, quality.log, quality.tier). Printed under each screen and in one line at the end;
//     "not read" where the readout does not say. The labels are known to blink at a step.
// It presses nothing and moves no pointer. A row whose line would show only then is not seen here; where the config
// names a site for a row and the page at rest draws no line from it, the row is listed as NOT READ AT REST.
// For a line a row does draw, it says where the heart's end lies: it makes the heart's own picture from the page's
// readout (as scar-truth.mjs does: the camera, the product's own beat, the heart file), holds its outline to the
// page's within 0.5 px, and says whether the pixel under the end is the heart's, which chart cell lies there, and
// whether that cell is the Scar layer's own or the Channels layer's own (src/core/placed-cells.json and the engine's tissue).
// The config it reads is the one of the tree it stands in (row-sites-core.mjs says how a row is found in it).
// It writes no file of its own and removes none; the browser's profile stays in one folder, its size printed.
// Beside each row the lead's ruling names (row-lines-owed.json) it prints the ruling's word, with the ruling's source; one
// line counts the rows that owe a row line and draw none, and the rows that owe none and draw one. It rules nothing itself.
// Every line is headed "survey, nothing judged". Exit code: 4 always when the survey was made (nothing judged);
// 2 when it could not be made. No check hangs on it.
// Limits, printed with it: one size, one frame, the PIN camera (?studyFrame), software drawing.
import {createHash} from 'node:crypto';
import {existsSync,mkdirSync,readdirSync,readFileSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {build} from 'vite';
import {serve} from '../layoutcheck/serve.mjs';
import * as M from './model.mjs';
import {sceneView,screenVertices,outlineOf,rasterFaces,carrier,layerCells,readoutVersionOf} from './scar-truth-core.mjs';
import {SURVEY_CODE,endWordsOf,pictureOf,sizeNameOf,surveyLines,surveyOf} from './row-sites-core.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0&&process.argv[i+1]!==undefined?process.argv[i+1]:fallback;};
const sizeArg=arg('size','1920x1080'),named=M.config.layout.sizes[sizeArg];
const [vw,vh]=named?[named.width,named.height]:sizeArg.split('x').map(Number),frame=Number(arg('frame','0')),waitS=Number(arg('wait','30')),dist=resolve(root,arg('dist','dist'));
const only=arg('only',null)?.split(',')??null,HEAD='survey, nothing judged: ';
const say=s=>console.log(s.startsWith(HEAD)?s:HEAD+s),stop=why=>{say('THE SURVEY WAS NOT MADE: '+why);process.exit(2);};
if(!existsSync(resolve(dist,'index.html')))stop('no built product at '+dist+' (run npm run build)');
if(!(vw>0&&vh>0&&Number.isInteger(frame)&&frame>=0&&waitS>=0))stop('bad --size, --frame or --wait');
const screens=(M.config.screens??[]).filter(s=>!only||only.includes(s.code));
if(!screens.length)stop('the config names no such screen');

/** The product's own beat (src/world/heart/beat.ts), made runnable here by the repo's own vite, in memory (as in scar-truth.mjs). */
async function productBeat(){
  const built=await build({configFile:false,logLevel:'silent',root,build:{write:false,target:'es2022',minify:false,lib:{entry:'src/world/heart/beat.ts',formats:['es'],fileName:'beat'},rollupOptions:{external:['three']}}});
  const B=await import('data:text/javascript;base64,'+Buffer.from((Array.isArray(built)?built[0]:built).output[0].code).toString('base64')),c=M.config.heart.beat;
  const point=p=>({x:p[0],y:p[1],z:p[2],set:(x,y,z)=>[x,y,z]});
  return (p,seconds)=>B.deformPoint(point(p),c,B.beatSignals(seconds,c),point(p));
}

const server=await serve(dist);
// One folder that stays for the browser's profile, so that nothing is removed when the browser closes. Its size is printed at the end.
const profile=resolve(arg('profile',join(tmpdir(),'anchor-sites-row-sites-profile')));
mkdirSync(profile,{recursive:true});
const bytesIn=dir=>readdirSync(dir,{withFileTypes:true}).reduce((n,e)=>{
  try{return n+(e.isDirectory()?bytesIn(join(dir,e.name)):e.isFile()?statSync(join(dir,e.name)).size:0);}catch{return n;}},0);
const browser=await chromium.launchPersistentContext(profile,{executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  viewport:{width:vw,height:vh},deviceScaleFactor:1});
let made=false;
try{
  // The scene's last word on what it drew: heard, never sent.
  await browser.addInitScript(()=>{window.__rowSitesDrawn=null;window.addEventListener('priorbeat:drawn',e=>{window.__rowSitesDrawn=e.detail;},true);});
  let tools=null;
  const heartTools=async()=>{
    if(tools)return tools;
    const model=await M.loadModel(),beat=await productBeat();
    const placed=JSON.parse(readFileSync(new URL('../../src/core/placed-cells.json',import.meta.url),'utf8'));
    const fits=placed.glbSha256===model.atlas.sha&&placed.chart===M.pin.space;
    return tools={model,beat,fits,scar:fits?layerCells(model.wall,placed,'Scar'):null,channels:fits?layerCells(model.wall,placed,'Channels'):null};
  };
  const pages=[];
  for(const screen of screens){
    const page=await browser.newPage();
    await page.goto(server.origin+'/app/'+screen.address+'?studyFrame='+frame,{waitUntil:'load',timeout:60000});
    const ready=await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({timeout:waitS*1000}).then(()=>true,()=>false);
    const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,700)))));
    await settle();await settle();
    const read=await page.evaluate(()=>{
      const h=document.getElementById('priorbeat-heart'),text=el=>(el?.textContent??'').replace(/\s+/g,' ').trim();
      const shown=el=>{const cs=getComputedStyle(el),b=el.getBoundingClientRect();return cs.display!=='none'&&cs.visibility!=='hidden'&&b.width>=1&&b.height>=1;};
      // Drawn: the browser's own word. A row inside a closed disclosure has a box and a style and is not drawn; it is no row at rest.
      const drawn=el=>typeof el.checkVisibility!=='function'||el.checkVisibility({contentVisibilityAuto:true,opacityProperty:true,visibilityProperty:true});
      const hiddenBy=el=>{const shut=el.closest('details:not([open])'),head=shut?.querySelector(':scope > summary');
        return shut&&!(head&&head.contains(el))?`a closed disclosure ("${text(head).slice(0,40)||'no words on its head'}")`:'not found: the browser says it is not drawn';};
      // Where a row lies, for the core's three words (viewOf): its own box (its words and its value together) and the boxes
      // round it that cut what lies outside them, nearest first, each as it stands. Nothing is moved. A box counts when it
      // holds the row's place (a row placed out of the flow is cut only by what holds its place) and one of its two
      // overflows is not "visible"; it scrolls when one is "auto" or "scroll". Its inner box (inside its borders) is what
      // it shows. The page's own two outer elements are left out: the window stands for them.
      const name=el=>el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+(el.classList.length?'.'+el.classList[0]:'');
      const atOf=(el,also)=>{
        const a=el.getBoundingClientRect(),b=also?.getBoundingClientRect(),FAR=1e9;
        const box=b&&b.width>=1&&b.height>=1?[Math.min(a.left,b.left),Math.min(a.top,b.top),Math.max(a.right,b.right)-Math.min(a.left,b.left),Math.max(a.bottom,b.bottom)-Math.min(a.top,b.top)]:[a.left,a.top,a.width,a.height];
        const clips=[];let placed=getComputedStyle(el).position;
        for(let up=el.parentElement;up&&up!==document.body&&up!==document.documentElement;up=up.parentElement){
          const cs=getComputedStyle(up);
          const holdsFixed=cs.transform!=='none'||cs.filter!=='none'||cs.perspective!=='none'||(cs.backdropFilter??'none')!=='none'||/paint|layout|strict|content/.test(cs.contain)||/transform|filter|perspective/.test(cs.willChange);
          if(placed==='fixed'&&!holdsFixed)continue;
          if(placed==='absolute'&&!holdsFixed&&cs.position==='static')continue;
          placed=cs.position;
          if(cs.overflowX==='visible'&&cs.overflowY==='visible')continue;
          const r=up.getBoundingClientRect(),x=r.left+up.clientLeft,y=r.top+up.clientTop;
          clips.push({scrolls:/auto|scroll/.test(cs.overflowX+' '+cs.overflowY),name:name(up),
            box:[cs.overflowX==='visible'?-FAR:x,cs.overflowY==='visible'?-FAR:y,cs.overflowX==='visible'?2*FAR:up.clientWidth,cs.overflowY==='visible'?2*FAR:up.clientHeight]});
        }
        return {box,clips};
      };
      const rows=[],hidden=[],notDrawn=[],seen=new Set(),put=(el,row,also)=>!shown(el)?hidden.push(row):drawn(el)?rows.push({...row,at:atOf(el,also)}):notDrawn.push({...row,hiddenBy:hiddenBy(el)});
      for(const dt of document.querySelectorAll('dl dt')){
        const dl=dt.closest('dl'),holder=dt.closest('[data-hairline-source]'),own=holder&&dl.contains(holder)?holder:null;
        let dd=dt.nextElementSibling;while(dd&&dd.tagName!=='DD'&&dd.tagName!=='DT')dd=dd.nextElementSibling;
        if(own)seen.add(own);
        put(dt,{words:text(dt),value:dd&&dd.tagName==='DD'?text(dd):'',source:own?own.getAttribute('data-hairline-source'):null},dd&&dd.tagName==='DD'?dd:null);
      }
      // A source mark on anything that is not a row of a description list: read as a row too, by its own words.
      for(const el of document.querySelectorAll('[data-hairline-source]'))if(!seen.has(el)&&!el.querySelector('dt')&&!el.closest('dt,dd'))
        put(el,{words:text(el),value:'',source:el.getAttribute('data-hairline-source')});
      const num=(el,k)=>el.hasAttribute(k)?Number(el.getAttribute(k)):null;
      const marks=[...document.querySelectorAll('[data-hairline-id]')].map(el=>({id:el.getAttribute('data-hairline-id'),part:el.getAttribute('data-hairline-part'),kind:el.getAttribute('data-hairline-kind'),
        state:el.getAttribute('data-hairline-state'),x1:num(el,'x1'),y1:num(el,'y1'),x2:num(el,'x2'),y2:num(el,'y2'),cx:num(el,'cx'),cy:num(el,'cy'),r:num(el,'r'),tag:el.tagName.toLowerCase()}));
      const layer=document.querySelector('[data-hairline-layer]'),lb=layer?.getBoundingClientRect(),d=window.__rowSitesDrawn,r=h?.priorbeatReadout?.();
      return {screen:h?.dataset.screen??null,case:h?.dataset.case??'',state:h?.dataset.heartState??null,rows,hidden,notDrawn,marks,layerAt:lb?[lb.x,lb.y]:null,viewBox:layer?.getAttribute('viewBox')??null,
        window:[document.documentElement.clientWidth,document.documentElement.clientHeight],
        lists:{ol:document.querySelectorAll('main ol > li, aside ol > li').length},
        anchors:d?.anchors?.map(a=>({id:a.id,screen:a.screen,facing:a.facing}))??[],
        readout:r?{version:r.version,canvas:r.canvas,heart:r.heart,camera:r.camera,frame:r.frame,quality:r.quality}:null};});
    const p={code:screen.code,address:screen.address,case:read.case,state:read.state,ready,anchors:read.anchors,marks:read.marks,rows:read.rows,notDrawn:read.notDrawn,picture:pictureOf(read.readout),window:read.window,ends:{}};
    if(read.screen!==screen.code)say(`${screen.code}: the page names itself "${read.screen}"`);
    if(!ready)say(`${screen.code}: the heart did not say it was ready within ${waitS} s; the page is read as it stood`);
    if(read.hidden.length)say(`${screen.code}: ${read.hidden.length} rows are in the page and not shown (${read.hidden.map(r=>'"'+r.words+'"').join(', ')}); left out`);
    if(read.lists.ol)say(`${screen.code}: a numbered list of ${read.lists.ol} items is on the page; its items are not rows of a description list and carry no source mark, and are not counted as rows`);
    // Where the heart's end of each row's line lies. The heart's picture is made only for a screen that has such a line.
    const lined=read.rows.map((row,i)=>[i,row.source&&read.marks.find(m=>m.id==='source:'+row.source&&m.part==='line'&&m.kind==='source')]).filter(([,m])=>m);
    if(lined.length){
      const r=read.readout,version=r?readoutVersionOf(r):null;
      let why=null,raster=null,carry=null,T=null;
      if(!r?.heart?.outline||!r.canvas?.cssBox)why='the page gives no readout of the heart';
      else if(!version.known)why=version.words;
      else if(read.layerAt&&(Math.abs(read.layerAt[0])>.01||Math.abs(read.layerAt[1])>.01))why=`the hairline layer does not start at the page's corner (it starts at [${read.layerAt.map(v=>v.toFixed(2)).join(', ')}]), so its numbers are not the picture's`;
      else{
        T=await heartTools();
        const box=r.canvas.cssBox,view=sceneView(r.camera,box),seconds=(r.frame?.timeMs??0)/1000,S=screenVertices(T.model.ext,view,q=>T.beat(q,seconds)),mine=outlineOf(S);
        const apart=Math.max(...mine.map((v,i)=>Math.abs(v-r.heart.outline[i])));
        say(`${screen.code}: ${version.words}; heart outline, the page and this tool, farthest apart ${apart.toFixed(2)} px; the hairline layer's box of numbers: ${read.viewBox??'none given'}`);
        if(!(apart<=.5))why='this tool does not see the heart where the page draws it (more than 0.5 px apart)';
        else if(!T.fits)why='placed-cells.json is not of this heart and chart';
        else{raster=rasterFaces(T.model.ext,S,vw,vh);carry=carrier(raster,T.model.reg,T.model.wall);}
      }
      for(const [i,m] of lined){
        if(why){p.ends[i]='not read: '+why;continue;}
        // The same choice of end as the core makes: nearest the site's point in the drawn event, else the line's first point.
        const site=read.anchors.find(a=>a.id===read.rows[i].source)?.screen,a=[m.x1,m.y1],b=[m.x2,m.y2],far=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1]);
        const end=site&&far(b,site)<far(a,site)?b:a,px=[Math.floor(end[0]),Math.floor(end[1])];
        if(!(px[0]>=0&&px[1]>=0&&px[0]<vw&&px[1]<vh)){p.ends[i]=endWordsOf({px:null});continue;}
        const k=px[0]+vw*px[1],onHeart=raster.face[k]>=0,c=onHeart?carry(k):null;
        p.ends[i]=endWordsOf(!onHeart?{px,onHeart:false}:!c.ok?{px,onHeart:true,placed:false,reason:c.reason}
          :{px,onHeart:true,placed:true,cell:c.cell,name:T.scar.nameOf(c.cell[0],c.cell[1]),scar:T.scar.isOwn(c.cell[0],c.cell[1]),channels:T.channels.isOwn(c.cell[0],c.cell[1])})
          +(site?`; the site's point in the drawn event lies ${far(end,site).toFixed(2)} px from this end`:'');
      }
    }
    pages.push(p);
    await page.close();
  }
  // The ruling on which rows owe a line at rest (row-lines-owed.json). Each source it names is held to the file of this tree
  // by the first 16 digits of its SHA-256; a source whose file is missing or is another file makes its rows "not said".
  const table=JSON.parse(readFileSync(new URL('./row-lines-owed.json',import.meta.url),'utf8')),sourcesOk={};
  for(const [key,src] of Object.entries(table.sources??{})){
    const file=resolve(root,src.file),got=existsSync(file)?createHash('sha256').update(readFileSync(file)).digest('hex').slice(0,16):null;
    sourcesOk[key]=got===src.sha256Prefix;
    say(`the ruling's source ${key} (${src.standing}): ${src.file}: ${got===null?'no such file in this tree':got===src.sha256Prefix?'this tree\'s file has the SHA-256 prefix '+got+', as the table says':'this tree\'s file has the SHA-256 prefix '+got+'; the table says '+src.sha256Prefix}`);
  }
  const survey=surveyOf(M.config,pages,{owed:{table,sizeName:sizeNameOf(M.config.layout.sizes,vw,vh),sourcesOk}});
  for(const line of surveyLines(survey,{limits:`${vw}x${vh}: `+'one size, frame '+frame+', PIN camera, software drawing'}))say(line);
  made=true;
}finally{
  await browser.close();await server.close?.();
  say(`the browser's profile stays at ${profile}: ${bytesIn(profile)} bytes. Nothing was removed`);
}
if(!made)stop('the pages could not be read');
process.exitCode=SURVEY_CODE;
