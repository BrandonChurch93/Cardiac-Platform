// The built site against the development server: the same page, element for element.
// The two serve the style files in different orders, so two rules of equal weight in
// two files can give one page on the development server and another in the build
// (found 4 December 2026: the sheet's heading stood 2 px lower in the build). Here
// every element under <body> (it holds main and the phone room) is read on both: a
// set of computed styles and its box. Any difference fails, and each is printed with
// the rules that set that property on that element, in the order each page has them.
//   node src/app/verify-built-against-dev.mjs <new private directory> [sizes] [screen codes]
//   sizes: 390x844,834x1194 by default (layout.sizes phone and tablet); e.g. 1280x800,1920x1080
// Run `npm run build` first: a stale dist is refused.
// IN THE GATE by the list (src/app/smoke-lists.mjs, since 5 December 2026); it began as a hand
// instrument (lead, 4 December 2026, 11:20 PM MT). index.html links
// /src/ui/room.module.css, so the development server reads the room's sheet a second
// time, after every module's styles, and the build reads it once, first. While that
// link stands this goes on failing wherever another file's rule ties with a room rule
// (session.module.css has such rules). BUILT is the page a visitor and the judge get;
// DEV is the odd one. phone-ties.test.ts holds phone.module.css free of such ties.
// WHAT IT WAITS FOR before each read (lead, 12:16 AM MT, 6 December 2026): the page's own mark that
// the heart is drawn and the cards are owed nothing, #priorbeat-heart[data-heart-ready="true"], inside
// the page's default bound; then the fonts and the fixed wait as before. A read on the clock alone can
// come before the heart's picture of itself reaches the case cards (CaseRail.tsx: a span until then, an
// img after), and the two pages then differ by when they were read. Where the mark does not come inside
// the bound the row fails in words of its own, naming the site and what the page says it waits for
// (data-heart-waits), is counted with the failures, and the run goes on; the two pages are still compared.
// One build against another: PRIORBEAT_BEFORE=<the dist folder of an earlier build>
// puts that build (named BEFORE) in the development server's place.
import {chromium} from 'playwright-core';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {serveBuilt,serveDev} from './smoke-server.mjs';
const out=process.argv[2];
if(!out)throw Error('Provide a private evidence directory');
if(existsSync(join(out,'built-against-dev.json')))throw Error('That directory holds a receipt already; give a new one');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),demo=cfg.cases.list.find(p=>p.id===cfg.cases.demoCase);
const sizes=process.argv[3]?process.argv[3].split(',').map(s=>{const [width,height]=s.split('x').map(Number);if(!(width>0&&height>0))throw Error('A size is WIDTHxHEIGHT: '+s);return {width,height}}):[cfg.layout.sizes.phone,cfg.layout.sizes.tablet];
const screens=cfg.screens.filter(s=>!process.argv[4]||process.argv[4].split(',').includes(s.code));
const address=s=>cfg.routes.app+(s.case?s.address.replace('{case}',demo.slug):s.address)+'?studyFrame=0';
const before=process.env.PRIORBEAT_BEFORE,first=before?{...await serveBuilt(before,true),kind:'BEFORE'}:await serveDev(),built=await serveBuilt(),A=first.kind;
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
// Read in the page. A class is named without its build suffix, so both pages name an element alike.
function read(){
  const props=['display','position','visibility','marginTop','marginRight','marginBottom','marginLeft','paddingTop','paddingRight','paddingBottom','paddingLeft','rowGap','columnGap','fontFamily','fontSize','lineHeight','fontWeight','letterSpacing','textTransform','textAlign','textDecorationLine','whiteSpace','minHeight','minWidth','maxWidth','maxHeight','borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopLeftRadius','flexGrow','flexShrink','flexBasis','alignItems','justifyContent','gridTemplateColumns','color','backgroundColor','opacity','overflowX','overflowY','zIndex'];
  const name=e=>e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.split(/\s+/).filter(Boolean).map(c=>c.replace(/^_/,'').replace(/_[A-Za-z0-9-]+(_\d+)?$/,'')).join('.'):'');
  const all=[...document.body.querySelectorAll('*')].filter(e=>!['SCRIPT','STYLE','LINK','TEMPLATE'].includes(e.tagName)&&(!e.closest('svg')||e.tagName.toLowerCase()==='svg'));
  window.__read=all;
  return all.map(e=>{const c=getComputedStyle(e),b=e.getBoundingClientRect(),s={};for(const p of props)s[p]=c[p];
    return {el:name(e),up:e.parentElement?name(e.parentElement):'',box:[+b.left.toFixed(1),+b.top.toFixed(1),+b.width.toFixed(1),+b.height.toFixed(1)],s}});
}
// The rules that set one property on one element, in the page's own order (the last of equal weight wins).
function rules([index,property]){
  const e=window.__read[index],css=property.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),found=[];
  const clean=t=>t.replace(/\._([A-Za-z0-9-]+?)_[A-Za-z0-9-]+(_\d+)?(?![\w-])/g,'.$1');
  const walk=(list,where)=>{for(const r of list){
    if(r.cssRules&&!r.selectorText){walk(r.cssRules,where+(r.conditionText?' @'+r.conditionText:r.name?' @layer '+r.name:''));continue}
    if(!r.selectorText)continue;let hit=false;try{hit=e.matches(r.selectorText)}catch{}
    if(hit&&r.style.getPropertyValue(css))found.push(clean(r.selectorText).slice(0,150)+' {'+css+':'+r.style.getPropertyValue(css)+(r.style.getPropertyPriority(css)?' !important':'')+'}'+where);
    if(r.cssRules?.length)walk(r.cssRules,where)}};
  for(const sheet of document.styleSheets){try{walk(sheet.cssRules,'')}catch{}}
  return found;
}
const receipt={against:before?'BEFORE '+before:'DEV',revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty:execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browser:browser.version(),sizes,rows:[],kinds:[],failures:[]},kinds=new Map();
try{
  for(const size of sizes){
    const below=size.width<cfg.layout.breakpoints.medium,label=size.width+'x'+size.height;
    const context=await browser.newContext({viewport:size,deviceScaleFactor:1,...(below?{isMobile:true,hasTouch:true}:{})});
    for(const s of screens){
      const got={},pages={},unready=[];
      for(const site of [first,built]){
        const page=pages[site.kind]=await context.newPage();page.setDefaultTimeout(20000);
        await page.goto(site.base+address(s),{waitUntil:'domcontentloaded'});await page.locator('main[data-screen="'+s.code+'"]').waitFor();
        // The product's own mark, inside the page's default bound set above; no number of this smoke's.
        if(!await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor().then(()=>true,()=>false)){
          const waits=await page.evaluate(()=>{const heart=document.querySelector('#priorbeat-heart');return heart?heart.getAttribute('data-heart-waits'):false});
          unready.push(site.kind+': the heart\'s mark (data-heart-ready="true") did not come inside the page\'s bound; '+(waits===false?'there is no #priorbeat-heart on the page':waits===null?'the page gives no data-heart-waits':'data-heart-waits is "'+waits+'"'));}
        await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(2500);got[site.kind]=await page.evaluate(read);
      }
      const row={size:label,screen:s.code,elements:[got[A].length,got.BUILT.length],styles:0,boxes:0,firstBox:null,differences:[]};
      if(unready.length)row.unready=unready;
      if(got[A].length!==got.BUILT.length)row.note='the two pages hold different numbers of elements';
      else for(let i=0;i<got[A].length;i++){const a=got[A][i],b=got.BUILT[i];
        if(a.el!==b.el){row.note='element '+i+' is '+a.el+' on '+A+' and '+b.el+' in the build';break}
        for(const p of Object.keys(a.s))if(a.s[p]!==b.s[p]){row.styles++;
          const key=a.up+' > '+a.el+' | '+p;let at=kinds.get(key);
          if(!at){at={element:a.up+' > '+a.el,property:p,dev:a.s[p],built:b.s[p],count:0,where:new Set(),devRules:await pages[A].evaluate(rules,[i,p]),builtRules:await pages.BUILT.evaluate(rules,[i,p])};kinds.set(key,at)}
          at.count++;at.where.add(s.code+'/'+label);row.differences.push({element:a.el,property:p,dev:a.s[p],built:b.s[p]})}
        if(a.box.some((v,j)=>Math.abs(v-b.box[j])>0.05)){row.boxes++;row.firstBox??={element:a.el,dev:a.box,built:b.box}}}
      for(const page of Object.values(pages))await page.close();
      receipt.rows.push(row);
      if(row.note||row.styles||row.boxes||row.unready)receipt.failures.push(label+' '+s.code+': '+(row.unready?row.unready.join('; ')+'; ':'')+(row.note??row.styles+' styles and '+row.boxes+' boxes differ'+(row.firstBox?', first box '+JSON.stringify(row.firstBox):'')));
      console.log(label,s.code,'elements '+A+'/BUILT',row.elements.join('/'),'| styles that differ',row.styles,'| boxes that differ',row.boxes,row.firstBox?'| first '+row.firstBox.element+' '+A+' '+row.firstBox.dev.join(',')+' BUILT '+row.firstBox.built.join(','):'',row.note?'| '+row.note:'',row.unready?'| '+row.unready.join(' | '):'');
    }
    await context.close();
  }
  receipt.kinds=[...kinds.values()].map(k=>({...k,where:[...k.where]})).sort((a,b)=>b.count-a.count);
  if(receipt.kinds.length)console.log('\nEACH DIFFERENCE, with the rules that set it (the last of equal weight wins):');
  for(const k of receipt.kinds){
    console.log(' '+k.element+' | '+k.property+' | '+A+' '+k.dev+' | BUILT '+k.built+' | '+k.count+' time(s) on '+k.where.length+' screen-size(s)');
    console.log('    '+A+' order:   '+(k.devRules.join('  ->  ')||'no rule sets it (it follows from another difference)'));
    console.log('    BUILT order: '+(k.builtRules.join('  ->  ')||'no rule sets it (it follows from another difference)'));
  }
}finally{
  writeFileSync(join(out,'built-against-dev.json'),JSON.stringify(receipt,null,1));
  await browser.close();await first.close();await built.close();
}
console.log(receipt.failures.length?receipt.failures.length+' screen-size(s) differ between the built site and '+(before?'the earlier build '+before:'the development server'):'no failures');
process.exitCode=receipt.failures.length?1:0;
