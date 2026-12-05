// The rows with input: the second pass of the rows' survey, against the BUILT product (dist/), in one headless Chromium.
// It judges nothing. The first pass (row-sites.mjs) reads the page at rest and presses nothing; this one gives input.
//
//   npm run build
//   node tools/anchor-sites/row-input.mjs --built <the commit the dist was built from> [--size 1920x1080] [--frame 0] [--wait 30] [--dist dist] [--only FI-4,FI-3] [--profile <folder>]
//
// For each screen of the config, held at ?studyFrame=<frame>, and for each row (an entry of a description list the page
// shows, as in the first pass), in this order:
//   the pointer over the row's middle, read after the page has drawn; the pointer away (to the page's corner), read again;
//   the press: the pointer on the row's middle, down and up, read; and when the press changed a reading, the pointer away, read again;
//   the focus, only where the row or a control inside it takes focus: it is given focus, read. No key is pressed.
// What is read each time: the hairline layer's lines and dots by id and state, the sites the scene's last drawn event
// carries and their state, the address. For a press, apart: where the focus is and how many things stand open, to say
// whether the press changed the page. Nothing else.
// A row whose middle is outside the picture or under something else is not tried, and is listed. Nothing is scrolled.
// After any row that answered in any way, and after every focus, the screen is loaded fresh, so that no row colours another's reading.
// Its own proof, printed: on how many rows the pointer arrived (the row answered :hover) and the press landed (the page's
// own pointer-down was heard on the row). A row where it did not is named. And the reader's own control: on each screen's
// line, what the pass read at rest (marks and sites counted), and one line that sums it. That is proof that the reader
// can read, not a reading of the rows.
// The build's id is the runner's word (--built): it is printed on every line and not checked against the dist.
// It writes no file of its own and removes none; the browser's profile stays in one folder, its size printed.
// Exit code: 4 when the pass was made (nothing judged); 2 when it could not be made. No verdict; no check hangs on it.
// Limits, printed with it: one size, one frame, the PIN camera (?studyFrame), software drawing.
import {existsSync,mkdirSync,readdirSync,statSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {serve} from '../layoutcheck/serve.mjs';
import * as M from './model.mjs';
import {SURVEY_CODE,caseKeyOf,lineOfRow,siteOfRow} from './row-sites-core.mjs';
import {changesOf,headOf,inputLines,inputOf,pageChangeOf,restWords} from './row-input-core.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const arg=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i>0&&process.argv[i+1]!==undefined?process.argv[i+1]:fallback;};
const sizeArg=arg('size','1920x1080'),named=M.config.layout.sizes[sizeArg],built=arg('built',null);
const [vw,vh]=named?[named.width,named.height]:sizeArg.split('x').map(Number),frame=Number(arg('frame','0')),waitS=Number(arg('wait','30')),dist=resolve(root,arg('dist','dist'));
const only=arg('only',null)?.split(',')??null,HEAD=headOf(built??'not named'),AWAY=[1,1];
const say=s=>console.log(s.startsWith(HEAD)?s:HEAD+s),stop=why=>{say('THE PASS WAS NOT MADE: '+why);process.exit(2);};
if(!built||!/^[0-9a-f]{7,40}$/.test(built))stop('name the commit the dist was built from: --built <id>');
if(!existsSync(resolve(dist,'index.html')))stop('no built product at '+dist+' (run npm run build)');
if(!(vw>0&&vh>0&&Number.isInteger(frame)&&frame>=0&&waitS>=0))stop('bad --size, --frame or --wait');
const screens=(M.config.screens??[]).filter(s=>!only||only.includes(s.code));
if(!screens.length)stop('the config names no such screen');

const server=await serve(dist);
// One folder that stays for the browser's profile, so that nothing is removed when the browser closes. Its size is printed at the end.
const profile=resolve(arg('profile',join(tmpdir(),'anchor-sites-row-input-profile')));
mkdirSync(profile,{recursive:true});
const bytesIn=dir=>readdirSync(dir,{withFileTypes:true}).reduce((n,e)=>{
  try{return n+(e.isDirectory()?bytesIn(join(dir,e.name)):e.isFile()?statSync(join(dir,e.name)).size:0);}catch{return n;}},0);
const browser=await chromium.launchPersistentContext(profile,{executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',headless:true,
  args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],
  viewport:{width:vw,height:vh},deviceScaleFactor:1});
let made=false;
try{
  // In every page: the scene's last word on what it drew (heard, never sent), and the rows as the first pass finds them.
  await browser.addInitScript(()=>{
    window.__rowInputDrawn=null;window.addEventListener('priorbeat:drawn',e=>{window.__rowInputDrawn=e.detail;},true);
    // The instrument's own proof that its press reached the page: the last pointer-down the page heard (heard, never sent).
    window.__rowInputDown=null;window.addEventListener('pointerdown',e=>{window.__rowInputDown=e.target;},true);
    const shown=el=>{const cs=getComputedStyle(el),b=el.getBoundingClientRect();return cs.display!=='none'&&cs.visibility!=='hidden'&&b.width>=1&&b.height>=1;};
    const CAN='a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
    // A row's parts: its words (dt), its value (dd), and the row's own box where the page gives it one (a wrapper inside the list).
    window.__rowInputRows=()=>[...document.querySelectorAll('dl dt')].filter(shown).map(dt=>{
      const dl=dt.closest('dl');let dd=dt.nextElementSibling;while(dd&&dd.tagName!=='DD'&&dd.tagName!=='DT')dd=dd.nextElementSibling;if(dd&&dd.tagName!=='DD')dd=null;
      const holder=dt.parentElement!==dl&&dl.contains(dt.parentElement)?dt.parentElement:null,parts=holder?[holder]:[dt,dd].filter(Boolean);
      const focus=parts.flatMap(p=>[p,...p.querySelectorAll('*')]).find(el=>el.matches(CAN)&&shown(el))??null;
      return {dt,dd,holder,parts,target:holder??dt,focus};});
    window.__rowInputName=el=>!el||el===document.body?'body':el.tagName.toLowerCase()+' "'+(el.textContent??'').replace(/\s+/g,' ').trim().slice(0,40)+'"';
  });
  // The instrument's own proof, not a reading of the product: did the pointer arrive on the row, did the press land on it.
  const proof={tried:0,arrived:0,landed:0,missed:[]};
  const pages=[];
  for(const screen of screens){
    const page=await browser.newPage(),url=server.origin+'/app/'+screen.address+'?studyFrame='+frame;
    const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,700)))));
    let loads=0;
    const load=async()=>{loads++;await page.mouse.move(AWAY[0],AWAY[1]);await page.goto(url,{waitUntil:'load',timeout:60000});
      const ready=await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({timeout:waitS*1000}).then(()=>true,()=>false);
      await settle();await settle();return ready;};
    const read=()=>page.evaluate(()=>({address:location.pathname+location.search+location.hash,
      marks:[...document.querySelectorAll('[data-hairline-id]')].map(el=>({id:el.getAttribute('data-hairline-id'),part:el.getAttribute('data-hairline-part'),kind:el.getAttribute('data-hairline-kind'),state:el.getAttribute('data-hairline-state')})),
      anchors:window.__rowInputDrawn?.anchors?.map(a=>({id:a.id,facing:a.facing}))??[],
      focus:window.__rowInputName(document.activeElement),
      open:document.querySelectorAll('dialog[open],[role="dialog"],[aria-modal="true"],details[open],[aria-expanded="true"]').length}));
    const rowsNow=()=>page.evaluate(([vw,vh])=>{const text=el=>(el?.textContent??'').replace(/\s+/g,' ').trim(),h=document.getElementById('priorbeat-heart');
      return {case:h?.dataset.case??'',rows:window.__rowInputRows().map(r=>{
        const b=r.target.getBoundingClientRect(),mid=[b.x+b.width/2,b.y+b.height/2],inside=mid[0]>=0&&mid[1]>=0&&mid[0]<vw&&mid[1]<vh,top=inside?document.elementFromPoint(mid[0],mid[1]):null;
        const own=top&&r.parts.some(p=>p===top||p.contains(top)),at=`[${mid.map(v=>Math.round(v)).join(', ')}]`;
        const source=(r.holder??r.dt).closest('[data-hairline-source]');
        return {words:text(r.dt),value:text(r.dd),source:source&&r.dt.closest('dl').contains(source)?source.getAttribute('data-hairline-source'):null,mid,
          reach:!inside?`not reached: the row's middle ${at} is outside the picture`:!own?`not reached: the row's middle ${at} lies under something else (${window.__rowInputName(top)})`:'reached',
          takesFocus:r.focus?window.__rowInputName(r.focus):null};})};},[vw,vh]);
    const ready=await load();
    if(!ready)say(`${screen.code}: the heart did not say it was ready within ${waitS} s; the page is read as it stood`);
    const first=await rowsNow(),atRest=await read(),caseKey=caseKeyOf(M.config,first.case),p={code:screen.code,atRest,rows:[]};
    for(let i=0;i<first.rows.length;i++){
      const now=await rowsNow(),row=now.rows[i],was=first.rows[i];
      const base={words:was.words,value:was.value,named:siteOfRow(M.config,caseKey,was).named.map(n=>n.id),lineAtRest:lineOfRow(was,atRest.marks).drawn,takesFocus:was.takesFocus};
      if(!row||row.words!==was.words){p.rows.push({...base,reach:'not reached: the row is not in the page as it was first read',steps:null});continue;}
      if(row.reach!=='reached'){p.rows.push({...base,reach:row.reach,steps:null});continue;}
      const [x,y]=row.mid,steps={};
      steps.rest=await read();
      await page.mouse.move(x,y,{steps:4});await settle();steps.over=await read();
      const arrived=await page.evaluate(i=>{const r=window.__rowInputRows()[i];return !!r&&r.parts.some(p=>p.matches(':hover'));},i);
      await page.mouse.move(AWAY[0],AWAY[1],{steps:4});await settle();steps.away=await read();
      await page.mouse.move(x,y,{steps:4});await page.mouse.down();await page.mouse.up();await settle();steps.press=await read();
      // A press that changed the address took the page with it: it landed. Otherwise the page's own pointer-down must have been heard on the row.
      const landed=steps.press.address!==steps.rest.address||await page.evaluate(i=>{const r=window.__rowInputRows()[i],d=window.__rowInputDown;return !!r&&!!d&&r.parts.some(p=>p===d||p.contains(d));},i);
      proof.tried++;if(arrived)proof.arrived++;if(landed)proof.landed++;
      if(!arrived||!landed)proof.missed.push(`${screen.code} "${was.words}" (${arrived?'':'the pointer did not arrive'}${!arrived&&!landed?'; ':''}${landed?'':'the press was not heard on the row'})`);
      const pageChanged=pageChangeOf(steps.rest,steps.press).length>0,pressed=changesOf(steps.rest,steps.press).length>0;
      if(pressed&&steps.press.address===steps.rest.address){await page.mouse.move(AWAY[0],AWAY[1],{steps:4});await settle();steps.pressAway=await read();}
      const dirty=pageChanged||pressed||changesOf(steps.rest,steps.over).length>0||changesOf(steps.rest,steps.away).length>0;
      if(dirty)await load();else{await page.mouse.move(AWAY[0],AWAY[1],{steps:4});await settle();}
      if(row.takesFocus){
        const el=await page.evaluateHandle(i=>window.__rowInputRows()[i]?.focus??null,i),target=el.asElement();
        if(target){await target.focus();await settle();steps.focus=await read();await load();}
      }
      p.rows.push({...base,reach:'reached',steps});
    }
    say(`${screen.code}: ${restWords(atRest)}; ${first.rows.length} rows; the screen was loaded ${loads} times`);
    pages.push(p);
    await page.close();
  }
  say(`the instrument's own proof: the pointer arrived on ${proof.arrived} of ${proof.tried} rows tried (the row answered :hover); the press landed on ${proof.landed} of ${proof.tried} (the page's own pointer-down was heard on the row, or the address changed)`+
    (proof.missed.length?'; not so: '+proof.missed.join('; '):''));
  for(const line of inputLines(inputOf(pages),{built,limits:`${vw}x${vh}: `+'one size, frame '+frame+', PIN camera, software drawing'+`; the pointer's away point [${AWAY.join(', ')}]; no key pressed, nothing scrolled`}))say(line);
  made=true;
}finally{
  await browser.close();await server.close?.();
  say(`the browser's profile stays at ${profile}: ${bytesIn(profile)} bytes. Nothing was removed`);
}
if(!made)stop('the pages could not be read');
process.exitCode=SURVEY_CODE;
