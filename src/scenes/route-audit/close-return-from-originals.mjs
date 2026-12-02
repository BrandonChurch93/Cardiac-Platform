// Compare the actual immediate touch dismissal, before any reference scroll.
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {dirname,join} from 'node:path';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
const f=process.argv[2],raw=read(f),r=JSON.parse(raw),sha=b=>createHash('sha256').update(b).digest('hex'),t=r.runs.find(t=>t.w===375),n=t.notes.find(n=>n.pose==='collision-650');
const frames=await Promise.all(['note-collision-650-closed','note-collision-650-immediate-touch-close'].map(async name=>{const buf=read(join(dirname(f),'375',name+'.png'));assert.equal(sha(buf),t.shots.find(s=>s.name===name).sha);return sharp(buf).removeAlpha().raw().toBuffer()}));
const rect=n.ranges.closed.backgroundActions.find(a=>a.label==='Keep/hold alternatives').rect,hit=t.hits.find(h=>h.label==='Touch Close collision 650');assert(hit.paint.modal&&hit.paint.probes.every(p=>p.owner)&&hit.events.every(e=>e.trusted));assert.equal(n.scroll,n.dismissScroll);
let changed=0,outsideOpener=0,l=t.w,rr=-1,top=t.h,b=-1;
for(let y=0;y<t.h;y++)for(let x=0;x<t.w;x++){const i=(y*t.w+x)*3;if([0,1,2].every(k=>frames[0][i+k]===frames[1][i+k]))continue;changed++;l=Math.min(l,x);rr=Math.max(rr,x);top=Math.min(top,y);b=Math.max(b,y);if(x<rect.l||x>=rect.r||y<rect.t||y>=rect.b)outsideOpener++;}
console.log(JSON.stringify({rev:r.rev,bundle:r.bundle,raw:sha(raw),scroll:[n.scroll,n.openScroll,n.dismissScroll],closed:n.immediateTouchClose.closed,immediatelyReturned:n.immediateTouchClose.sha,changed,changedBoundsInclusive:changed?{l,r:rr,t:top,b}:null,opener:rect,outsideOpener,physicalTouch:hit},null,2));assert.equal(outsideOpener,0);
