// CPU controls for the S-1 notice check. A hand-built stand-in for the page:
// no browser, no layout engine, no pixels. What only a real browser can prove
// is listed at the foot of this file.
const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readOpeningNotice,settleChip,noticeFault,noticeSelector,noticeWording} from './opening-notice.mjs';

const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),wording=noticeWording(cfg);
const short=cfg.cases.wording.find(w=>w.id==='demo-data').text;
const audit=readFileSync('src/scenes/route-audit/screens.mjs','utf8');
const buttonLine="const badge=[...document.querySelectorAll('button')].find(e=>e.textContent.trim()===chip);";
// The real geometry() of the sweep, taken from its file and not copied here.
const geometry=Function('return '+audit.slice(audit.indexOf('function geometry('),audit.indexOf('\nlet browser;')))();

const base={display:'block',visibility:'visible',opacity:'1',overflowX:'visible',overflowY:'visible',clipPath:'none'};
function el(tag,rect,style={},kids=[]){
  const e={nodeType:1,tag,rect,style:{...base,...style},childNodes:[],parentElement:null,
    getBoundingClientRect(){const [left,top,right,bottom]=this.rect;return {left,top,right,bottom,width:right-left,height:bottom-top};},
    contains(o){for(let p=o;p;p=p.parentElement)if(p===this)return true;return false;},
    get textContent(){return this.childNodes.map(c=>c.textContent).join('');},
    add(...more){for(const k of more){if(k.nodeType===1)k.parentElement=this;this.childNodes.push(k);}return this;}};
  return e.add(...kids);
}
const text=s=>({nodeType:3,textContent:s});
// Phone viewport; the passing notice uses the box the product was seen to use.
function scene(change=()=>{}){
  const box=[73,100,378,144];
  const s={view:[390,844],title:'',covers:[],buttons:[]};
  s.shortSpan=el('span',box,{display:'none'},[text(short)]);s.longSpan=el('span',box,{display:'inline'},[text(wording)]);
  s.summary=el('summary',box,{display:'inline-flex'},[el('i',[85,119,91,125],{display:'inline-block'}),s.shortSpan,s.longSpan]);
  s.details=el('details',box,{},[s.summary]);s.badge=el('div',box,{},[s.details]);
  s.main=el('main',[0,0,390,6000],{},[s.badge]);s.body=el('body',[0,0,390,6000],{},[s.main]);s.html=el('html',[0,0,390,6000],{},[s.body]);
  s.notices=[s.summary];change(s);return s;
}
function inPage(s,run){
  const names=['document','getComputedStyle','innerWidth','innerHeight','NodeFilter'],kept=names.map(n=>Object.getOwnPropertyDescriptor(globalThis,n));
  const inside=(e,x,y)=>x>=e.rect[0]&&x<=e.rect[2]&&y>=e.rect[1]&&y<=e.rect[3];
  const set=(n,value)=>Object.defineProperty(globalThis,n,{value,configurable:true,writable:true});
  set('document',{title:s.title,body:s.body,documentElement:{scrollWidth:s.view[0]},
    querySelector:()=>null,
    querySelectorAll:q=>q===noticeSelector?s.notices:q==='button'?s.buttons:assert.fail('unexpected selector '+q),
    // Front to back: covers, then the visible leaves of each notice.
    elementFromPoint:(x,y)=>[...s.covers,...s.notices.flatMap(n=>[...n.childNodes.filter(c=>c.nodeType===1&&c.style.display!=='none').reverse(),n]),...s.buttons].find(e=>inside(e,x,y))??s.body,
    createTreeWalker:()=>({nextNode:()=>null}),createRange:()=>({})});
  set('getComputedStyle',e=>e.style);set('innerWidth',s.view[0]);set('innerHeight',s.view[1]);set('NodeFilter',{SHOW_TEXT:4});
  try{return run();}finally{names.forEach((n,i)=>kept[i]?Object.defineProperty(globalThis,n,kept[i]):delete globalThis[n]);}
}
const read=change=>{const s=scene(change);return inPage(s,()=>readOpeningNotice({selector:noticeSelector,wording}));};
const onS1=change=>settleChip('S-1',[noticeFault],read(change));
const misses=(change,reason)=>{const r=read(change);assert.equal(r.ok,false);assert.equal(r.reason,reason);assert.deepEqual(settleChip('S-1',[],r),[noticeFault]);assert.deepEqual(settleChip('S-1',[noticeFault],r),[noticeFault]);};

test('S-1 passes only on one displayed, in-view, topmost, 44 px notice with the configured wording',()=>{
  const r=read();
  assert.deepEqual(r,{ok:true,count:1,text:wording,box:[73,100,378,144],px:[305,44]});
  assert.deepEqual(onS1(),[]);
  // Other faults keep their place and are never dropped.
  assert.deepEqual(settleChip('S-1',['Document title: x',noticeFault,'Canvas was remounted'],r),['Document title: x','Canvas was remounted']);
  assert.deepEqual(settleChip('S-1',['Document title: x','Demo data chip is occluded','Canvas was remounted'],{ok:false}),['Document title: x',noticeFault,'Canvas was remounted']);
});
test('the wording comes from the entry the product reads, and the button test line is unchanged',()=>{
  assert.equal(wording,'Demo data. Invented for this showcase.');assert.notEqual(wording,short);
  assert(readFileSync('src/app/routes.ts','utf8').includes('export const word = (id:string) => config.cases.wording.find(w=>w.id===id)!.text;'));
  assert(readFileSync('src/site/Story.tsx','utf8').includes("<span className={css.lightNotice}>{word('demo-data-site')}</span></summary>"));
  assert(!readFileSync('src/scenes/route-audit/opening-notice.mjs','utf8').includes(wording));
  assert.equal(audit.split(buttonLine).length,2);
  assert(audit.includes("g.notice=await page.evaluate(readOpeningNotice,{selector:noticeSelector,wording:noticeWording(cfg)})"));
});
test('absent notice faults',()=>misses(s=>{s.notices=[];},'no notice'));
test('two notices fault, even when both are perfect',()=>misses(s=>{s.notices=[s.summary,scene().summary];},'more than one notice'));
test('wrong wording faults: reworded, short wording shown, both shown, none shown, extra words',()=>{
  misses(s=>{s.longSpan.childNodes[0].textContent=wording.replace('Invented','Made up');},'wording differs');
  misses(s=>{s.longSpan.childNodes[0].textContent=wording.toLowerCase();},'wording differs');
  misses(s=>{s.shortSpan.style.display='inline';s.longSpan.style.display='none';},'wording differs');
  misses(s=>{s.shortSpan.style.display='inline';},'wording differs');
  misses(s=>{s.longSpan.style.display='none';},'wording differs');
  misses(s=>{s.longSpan.style.visibility='hidden';},'wording differs');
  misses(s=>{s.summary.add(text(' Beta.'));},'wording differs');
});
test('hidden notice faults: display, visibility and opacity on the notice or any ancestor',()=>{
  for(const part of ['summary','details','badge','main','body','html'])misses(s=>{s[part].style.display='none';},part==='summary'?'wording differs':'not displayed');
  // Computed visibility is inherited, so a hidden ancestor reaches the notice as its own value.
  misses(s=>{s.summary.style.visibility='hidden';},'wording differs');
  misses(s=>{s.summary.style.visibility='collapse';},'wording differs');
  for(const part of ['summary','details','badge','main','body','html'])for(const o of ['0','0.5','0.99'])misses(s=>{s[part].style.opacity=o;},'not displayed');
  misses(s=>{s.summary.checkVisibility=()=>false;},'not displayed');
  assert.deepEqual(onS1(s=>{s.summary.checkVisibility=()=>true;}),[]);
});
test('off-screen notice faults: wholly or partly outside any edge, or with no width',()=>{
  const move=(dx,dy)=>s=>{for(const e of [s.summary,s.shortSpan,s.longSpan,s.details,s.badge])e.rect=[e.rect[0]+dx,e.rect[1]+dy,e.rect[2]+dx,e.rect[3]+dy];};
  for(const [dx,dy] of [[0,900],[0,701],[400,0],[13,0],[-74,0],[0,-101],[0,-500]])misses(move(dx,dy),'outside the viewport');
  assert.deepEqual(onS1(move(12,700)),[]);assert.deepEqual(onS1(move(-73,-100)),[]);
  misses(s=>{s.summary.rect=[378,100,378,144];},'outside the viewport');
});
test('clipped notice faults: an overflow ancestor that cuts it, or any clip-path',()=>{
  for(const o of ['hidden','clip','auto','scroll'])misses(s=>{s.badge.style.overflowY=o;s.badge.rect=[73,100,378,130];},'clipped');
  misses(s=>{s.main.style.overflowX='hidden';s.main.rect=[0,0,300,6000];},'clipped');
  assert.deepEqual(onS1(s=>{s.badge.style.overflowY='hidden';}),[]);
  misses(s=>{s.details.style.clipPath='inset(0 0 50% 0)';},'clipped');
});
test('covered notice faults: another element is topmost at its centre',()=>{
  misses(s=>{s.covers=[el('div',[0,0,390,844])];},'covered at its centre');
  misses(s=>{s.covers=[el('div',[220,118,230,126])];},'covered at its centre');
  // A cover that misses the centre point is not seen by this check.
  assert.deepEqual(onS1(s=>{s.covers=[el('div',[73,100,200,144])];}),[]);
});
test('43 px faults, 44 px passes',()=>{
  const tall=h=>s=>{for(const e of [s.summary,s.shortSpan,s.longSpan])e.rect=[73,100,378,100+h];};
  misses(tall(43),'under 44 px high');misses(tall(43.99),'under 44 px high');misses(tall(0),'under 44 px high');
  assert.deepEqual(onS1(tall(44)),[]);assert.deepEqual(onS1(tall(60)),[]);
});
test('a screen other than S-1 with only the notice still faults; no screen passes with neither',()=>{
  const codes=[...cfg.site.sections,...cfg.screens].map(s=>s.code);assert.equal(codes.length,46);assert.equal(codes.filter(c=>c==='S-1').length,1);
  const run=(s,code)=>inPage(s,()=>{
    const notice=code==='S-1'?readOpeningNotice({selector:noticeSelector,wording}):undefined;
    return settleChip(code,geometry({target:{kind:'site',code,name:'x',state:'rest'},brand:'x',chip:short}).faults,notice);
  });
  const button=()=>el('button',[270,100,378,144],{display:'inline-flex'},[text(short)]);
  for(const code of codes){
    const only=run(scene(),code),neither=run(scene(s=>{s.notices=[];}),code),chip=run(scene(s=>{s.notices=[];s.buttons=[button()];}),code);
    // Only the notice: passes the chip rule on S-1 and nowhere else.
    assert.equal(only.includes(noticeFault),code!=='S-1',code);
    // Neither: every screen faults.
    assert(neither.includes(noticeFault),code);
    // Only the button: passes everywhere except S-1, which needs its notice.
    assert.equal(chip.includes(noticeFault),code==='S-1',code);
    // A passing notice result handed in for another screen changes nothing.
    if(code!=='S-1')assert.deepEqual(settleChip(code,[noticeFault,'x'],{ok:true}),[noticeFault,'x']);
  }
  // The button's own occlusion message survives on other screens.
  const covered=run(scene(s=>{s.notices=[];s.buttons=[button()];s.covers=[el('div',[0,0,390,844])];}),'S-2');
  assert(covered.includes('Demo data chip is occluded'));
});
// Not provable here, real browser only: that the selector matches the built
// page; that computed styles, boxes and elementFromPoint are what Chromium
// reports at each of the four sizes; fonts, colour and contrast (whether the
// words can be read); covers that ignore pointer events; masks and filters;
// partial covers away from the centre point; the film.
