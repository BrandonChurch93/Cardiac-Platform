// The fields in the sheet on Find a case below the medium breakpoint (the search field and the
// three selects over the list), read by their boxes from the build at the phone and the tablet
// size (layout.sizes).
//   node src/app/verify-phone-fields.mjs <new private directory>
// It fails when the fields are not one height within 0.5 px, when two fields that stand in one row
// do not start and end at one line within 0.5 px, when the words over two fields in one row do not
// start at one line within 0.5 px, when a field is lower than the least touch size
// (layout.minTouchPx), when fewer than four fields are read, when the page shows another screen,
// is longer than the window, or throws.
// It prints the height of the block that holds the fields, which is judged by nothing here.
import {chromium} from 'playwright-core';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {serve} from './smoke-server.mjs';
const out=process.argv[2];
if(!out)throw Error('Provide a private evidence directory');
if(existsSync(join(out,'fields-receipt.json')))throw Error('That directory holds a receipt already; give a new one');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),code='IN-3',screen=cfg.screens.find(s=>s.code===code);
const sizes=['phone','tablet'].map(s=>[s,cfg.layout.sizes[s]]),touch=cfg.layout.minTouchPx;
const site=await serve();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const receipt={served:site.kind,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty:execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browser:browser.version(),rows:[],failures:[]};
function read(){
  const sheet=document.querySelector('section[data-phone-sheet]'),shown=document.querySelector('main[data-screen]')?.getAttribute('data-screen')??null;
  // Every field in the sheet with the words over it: a label that holds a search field or a select.
  const labels=sheet?[...sheet.querySelectorAll('label')].filter(l=>l.querySelector('input,select')&&l.getClientRects().length>0):[];
  const block=labels[0]?.parentElement?.getBoundingClientRect()??null;
  return {screen:shown,window:[innerWidth,innerHeight],doc:document.documentElement.scrollHeight,sheet:!!sheet,block:block&&{top:block.top,height:block.height},
    fields:labels.map(l=>{const f=l.querySelector('input,select'),r=f.getBoundingClientRect(),words=document.createRange();words.setStart(l,0);words.setEndBefore(f);const w=words.getBoundingClientRect(),own=l.getBoundingClientRect();
      return {name:(l.firstChild?.textContent??'').trim(),kind:f.tagName.toLowerCase(),top:r.top,bottom:r.bottom,height:r.height,left:r.left,wordsTop:w.top,labelTop:own.top,labelHeight:own.height,lineHeight:getComputedStyle(f).lineHeight}})};
}
const n=v=>v==null?'none':String(+v.toFixed(2));
try{for(const [size,{width,height}] of sizes){
  const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
  const fail=what=>{receipt.failures.push(size+' '+code+': '+what);console.log('  FAIL '+size+' '+code+': '+what)};
  await page.goto(site.base+cfg.routes.app+screen.address,{waitUntil:'domcontentloaded'});await page.locator('main[data-screen="'+code+'"]').waitFor();
  await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor().catch(()=>{});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(800);
  const row={size,code,...await page.evaluate(read)};receipt.rows.push(row);
  await page.screenshot({path:join(out,size+'-'+code+'-fields.png')});
  if(row.screen!==code)fail('the page shows '+row.screen);
  if(row.doc>height)fail('the page is '+row.doc+' px long in a window of '+height);
  if(!row.sheet)fail('no sheet');
  if(row.fields.length<4)fail('the sheet shows '+row.fields.length+' fields; four are looked for');
  // Fields that stand in one row: their boxes share some height.
  const rows=[];for(const f of [...row.fields].sort((a,b)=>a.top-b.top||a.left-b.left)){const at=rows.find(r=>f.top<r[0].bottom&&f.bottom>r[0].top);if(at)at.push(f);else rows.push([f])}
  console.log(size+' '+code+': '+row.fields.length+' fields in '+rows.length+' rows; the block that holds them '+n(row.block?.height)+' px tall');
  for(const r of rows)r.sort((a,b)=>a.left-b.left);
  for(const [i,r] of rows.entries())console.log('  row '+(i+1)+': '+r.map(f=>f.name+' ('+f.kind+') '+n(f.height)+' px, '+n(f.top)+' to '+n(f.bottom)+', words from '+n(f.wordsTop)+', line height '+f.lineHeight).join(' | '));
  const heights=row.fields.map(f=>f.height),low=Math.min(...heights),high=Math.max(...heights);
  if(row.fields.length&&high-low>0.5)fail('the fields are not one height: '+row.fields.map(f=>f.name+' '+n(f.height)).join(', ')+'; '+n(high-low)+' px between the lowest and the highest');
  for(const f of row.fields)if(f.height<touch-0.01)fail('the field '+f.name+' is '+n(f.height)+' px high; the least touch size is '+touch);
  for(const [i,r] of rows.entries()){const apart=key=>Math.max(...r.map(f=>f[key]))-Math.min(...r.map(f=>f[key]));
    if(apart('top')>0.5||apart('bottom')>0.5)fail('in row '+(i+1)+' the fields do not stand on one line: '+r.map(f=>f.name+' '+n(f.top)+' to '+n(f.bottom)).join(', '));
    if(apart('wordsTop')>0.5)fail('in row '+(i+1)+' the words over the fields do not start at one line: '+r.map(f=>f.name+' '+n(f.wordsTop)).join(', ')+'; '+n(apart('wordsTop'))+' px apart');}
  if(errors.length)fail('page errors: '+errors.join(' | '));
  await context.close();
}}finally{
  writeFileSync(join(out,'fields-receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
console.log(receipt.failures.length?receipt.failures.length+' failures':'no failures');
process.exitCode=receipt.failures.length?1:0;
