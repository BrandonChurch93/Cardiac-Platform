// Evaluate a previously measured natural inspection pose; never write its source.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const bytes=readFileSync(process.argv[2]),r=JSON.parse(bytes),sha=x=>createHash('sha256').update(x).digest('hex');
const rows=r.runs.map(t=>{const g=t.poses['TW4-status007-canvas-center'];assert(g);const names=['Review next flagged item','Keep proposed outline','Hold for recheck'];
 const members=names.map(name=>{const b=g.controls.find(c=>c.label===name&&c.tag==='BUTTON');assert(b);const phys=Math.max(0,Math.min(b.rect.b,t.h)-Math.max(0,b.rect.t));return {name,y:[b.rect.t,b.rect.b],physicalVisiblePx:phys,physicalHeight:b.rect.b-b.rect.t,safeClearance:g.safe.b-b.rect.b,allNineHits:b.hit.every(Boolean),enabled:b.enabled,full:b.full};});
 return {width:t.w,height:t.h,scroll:g.scroll,safeBottom:g.safe.b,members,passed:members.every(b=>b.full&&b.enabled&&b.allNineHits)};});
const result={rev:r.rev,bundle:r.bundle,originalSha256:sha(bytes),evaluatorSha256:sha(readFileSync(new URL(import.meta.url))),predicate:'Three separately exposed decision buttons wholly inside safe native viewport at original canvas-centered B pose, each enabled and nine actual point hits.',rows,passed:r.measured&&rows.length===2&&rows.every(r=>r.passed)};
console.log(JSON.stringify(result,null,2));if(!result.passed)process.exitCode=1;
