// Decode native candidate PNGs without redrawing. No earlier receipt is substituted.
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const E=process.argv[2],read=p=>JSON.parse(readFileSync(join(E,p)));
const bytes=async(p,h)=>{const b=readFileSync(join(E,p));assert.equal(createHash('sha256').update(b).digest('hex'),h);return sharp(b).removeAlpha().raw().toBuffer()};
const tr=read('entry-trace/audit.json'),geo=read('workspace/audit.json'),metrics=read('entry-pixels.json'),controls=read('control-retry/audit.json'),rows=[];
for(const t of tr.runs){
 const {width:w,mode}=t,g=geo.runs.find(x=>x.width===w),m=metrics.find(x=>x.width===w&&x.mode===mode),helper=g.ink.find(i=>i.label==='full helper'),errors=[];
 const ck=(b,s)=>{if(!b)errors.push(s)};const ref=await bytes('workspace/'+w+'/editable-natural.png',g.photos.find(p=>p.file==='editable-natural.png').sha256);
 ck(!t.error&&g.errors.length===0&&helper.bad===0,'native helper');const samples=[];
 for(const s of t.states.filter(s=>s.label==='first-available-paint'||s.label.startsWith('after-'))){
   const ev=s.events.filter(e=>e.time>=t.triggerTime-.01);ck(!s.sameButton&&ev.length===1&&ev[0].kind==='click'&&ev[0].trusted&&ev[0].label==='Make an editable sketch','Make events');ck(mode==='touch'?!s.focus.startsWith('<input'):s.focus.startsWith('<input'),'modality focus');
   const photo=t.photos.find(x=>x.file===s.label+'.png'),p=m.samples.find(x=>x.file===photo.file),buf=await bytes(join('entry-trace',w+'-'+mode,photo.file),photo.sha256);
   let exact=0,n=0,bad=0;for(const c of helper.chars){let glyph=0;for(let y=Math.floor(c.y);y<Math.ceil(c.b);y++)for(let x=Math.floor(c.x);x<Math.ceil(c.r);x++){const i=(y*w+x)*3;if(ref[i]*.213+ref[i+1]*.715+ref[i+2]*.072<100)continue;glyph++;n++;if([0,1,2].every(k=>ref[i+k]===buf[i+k]))exact++}if(!glyph)bad++}
   ck(exact===n&&bad===0&&n>0&&helper.chars.length===73&&!p.orange&&!p.changed8,'actual ink or warning at '+s.label);
   samples.push({file:photo.file,sha256:photo.sha256,start:p.start,end:p.end,glyphs:helper.chars.length,ink:n,exact,orange:p.orange,changed8:p.changed8});
 }
 ck(samples.length===12&&samples.at(-1).file==='after-10000ms.png','first-to-10s sample set');
 rows.push({w,mode,errors,samples});
}
const control=controls.runs.map(v=>({w:v.width,passed:v.passed,errors:v.errors,empty:v.empty.length,range:v.range.length,moved:v.moved,submits:v.log.filter(e=>e.kind==='submit').length,continueTouch:v.continueTouch,continueEnter:v.continueEnter}));
const passed=rows.length===4&&rows.every(r=>!r.errors.length)&&controls.passed&&control.length===2;
console.log(JSON.stringify({pin:'23e1077640b962b3f460c86d54514971fe33b4f8',bundle:'8393d63408d84561dfcdfacccf9e4587c34d8b0f58ef6d1373f2477793ffee5e',passed,rows,control,manualRawPassed:geo.passed,manual:geo.runs.map(({width,faults,errors,returned,reached})=>({width,faults,errors,returned,reached}))},null,2));if(!passed)process.exitCode=1;
