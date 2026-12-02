// Reduce the raw report without re-rendering: ensure each claimed original actually matches it.
// node phone-note-summary.mjs <raw-audit.json> [--positive]
import {readFileSync as read} from 'node:fs';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const f=process.argv[2],strict=process.argv.includes('--positive'),h=b=>createHash('sha256').update(b).digest('hex'),raw=read(f),r=JSON.parse(raw);
const rows=[];
for(const t of r.runs){
 const dir=join(dirname(f),String(t.w));
 for(const s of t.shots)assert.equal(h(read(join(dir,s.name+'.png'))),s.sha);
 for(const n of t.notes){
  const page=t.poses[n.pose==='matched'?'TW4-status007-canvas-center':n.pose==='ordinary-717'?'TW4-short-717':n.pose==='collision-650'?'TW4-short-650':'TW4-natural-B-actions'],actualSafe=page.safe,header=page.header;
  const shots=Object.fromEntries(['closed','open','reference','return'].map((v,i)=>{const name='note-'+n.pose+'-'+v,sha=t.shots.find(s=>s.name===name).sha;assert.equal(n.hashes[i],sha);return [v,{name,sha}]}));
  const states=Object.fromEntries(['closed','open','returned'].map(s=>[s,Object.fromEntries(['legend','help'].map(k=>[k,n[s][k].map(({line,top,bottom,expected,visible,covered,outside,beyondScreen,weakOrDifferent,complete})=>({line,top,bottom,expected,visible,covered,outside,beyondScreen,weakOrDifferent,complete}))]))]));
  if(strict){
   assert(t.finalAtlas&&t.trials.length===4&&t.trials.every(a=>a.changed&&a.samples.every(s=>s.focused&&!s.disabled)));
   for(const st of Object.values(states))for(const p of Object.values(st))assert(p.every(l=>l.complete&&l.covered===0&&l.outside===0));
   for(const st of Object.values(states))for(const p of Object.values(st))assert(p.every(l=>l.top>=actualSafe.t&&l.bottom<=actualSafe.b),'Whole original note ranges must fit the actual page header/safe bottom');
   if(n.ax){assert(n.axOK&&n.ax.name==='Other outline decisions');assert(n.text.every(txt=>n.ax.description.includes(txt)));assert(n.chip.box.t>=t.insets[0]&&n.chip.box.b<=t.h-t.insets[1]);for(const st of [n.chip.closed,n.chip.open])assert(st.every(l=>l.complete&&l.outside===0&&l.covered===0));assert(n.dialog.t>=header.b&&n.dialog.b<=t.h-t.insets[1]);}
   assert.equal(n.canvas.r-n.canvas.l,250);assert.equal(n.canvas.b-n.canvas.t,250);
   for(const s of ['closed','open'])assert(n.outlines[s].amber>=24&&n.outlines[s].mint>=24&&n.outlines[s].gray>=200);
   if(n.pose==='matched'){assert.equal(n.scroll,t.w===375?606:584);assert(n.canvas.t>=n.safe.t&&n.canvas.b<=n.safe.b);assert.equal(n.outlines.open.uncovered,n.outlines.closed.uncovered);}
  }
  rows.push({size:[t.w,t.h],pose:n.pose,scroll:n.scroll,openScroll:n.openScroll,dismissScroll:n.dismissScroll,coverage:n.coverage,occludedActions:n.occludedActions,safe:actualSafe,header,canvas:n.canvas,dialog:n.dialog,backdrop:n.backdrop,chip:n.chip,ax:n.ax,axOK:n.axOK,text:n.text,outlines:n.outlines,states,shots});
 }
}
if(strict){assert([4,5,6].includes(rows.length));assert(r.passed);}
console.log(JSON.stringify({rev:r.rev,bundle:r.bundle,raw:h(raw),measured:r.measured,passed:r.passed,rows},null,2));
