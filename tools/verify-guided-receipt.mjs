// Replay a particular witnessed phone session without making another image.
// `npm run guided` runs the real-time browser when a changed input needs a new one.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {staticFingerprint} from './static-fingerprint.mjs';

const dir=process.argv[2]??'out/work/phase-2-evidence/guided-49e8afa',file=join(dir,'audit.json');
const sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const json=p=>JSON.parse(readFileSync(p,'utf8')),r=json(file),cfg=json('config/showcase.json');
const study=json('src/engine/wall.json'),s=json('kit/evidence/phase-1-checks.json').screens;
const g=cfg.guidedCase,o=r.obs,expected=g.steps.flatMap(step=>step.screens);
assert.equal(sha(file),'372f29297152c771e564e70915564626f4944ef49b33c3ca367634bac4c0e1d4');
assert.equal(r.rev,s.source);assert.equal(staticFingerprint(),s.freshCapture.bundleSha256);
assert.equal(execFileSync('git',['diff','--name-only',r.rev,'--','src/app','src/ui','src/copy','src/site','src/world/heart','src/engine/index.mjs','src/engine/wall.json'],{encoding:'utf8'}),'','Product input changed since the guide witness');
assert.equal(sha('src/scenes/route-audit/guide-visitor.mjs'),'e44ddbd35e9ac02aa1fe73ec846d4aaeefbb21dbfac3452d6ecd719fcdba6c03');
const narrative=readFileSync(s.receipt,'utf8');
for(const h of [sha(file),...r.pictures.map(p=>p.sha256)])assert(narrative.includes(h),'Private evidence absent from witness receipt');
assert(r.passed);assert.deepEqual(r.viewport,cfg.layout.sizes.phone);
assert.deepEqual(o.routes.map(e=>e.code),expected);
for(const e of o.routes)assert.equal(e.path,cfg.routes.app+cfg.screens.find(s=>s.code===e.code).address);
assert.deepEqual(o.captions,g.steps.map(step=>step.caption));
assert(Math.abs(r.activeMs/1000-g.seconds)<=g.toleranceSeconds);assert(Math.abs(r.elapsedMs-r.activeMs-r.takeover.pausedMs)<2);
assert(expected.includes(r.takeover.code));assert.equal(r.takeover.paused.aims,0);assert(r.takeover.pausedMs>0);
assert.deepEqual(o.lines,study.planPaths.v2);assert.deepEqual(o.pointers.map(p=>p.uv),o.lines.flat());
assert(o.pointers.every(p=>p.code==='PL-2'&&p.trusted===false),'Guide actions must be distinguished from human input');
assert.equal(r.workers.length,2);
const before=o.results['PL-1'],after=o.results['PL-3'],comparison=o.results['PL-4'],w=cfg.cases.wren;
assert.equal(before.selection,'none');assert.equal(after.selection,'sketch');
for(const run of [before,after])assert.equal(+run.counts['Sites tested'],w.twinTest.pacingPoints.value);
assert.equal(+before.counts['Loops found'],w.twinTest.loopsFound.value);assert.equal(+after.counts['Loops found'],0);
assert.equal(+after.counts.Points,w.plans.v2.points.value);assert.equal(parseFloat(after.counts.Length),w.plans.v2.length.value);
assert.deepEqual(after.counts,comparison.counts);assert(comparison.before.includes(before.counts['Loops found']+' loops'));
assert(o.deliveryOpen);assert.equal(o.submits,0);assert.deepEqual(o.seenNonempty,[]);
for(const a of [r.downloads,r.downloadFiles,r.outside,r.errors,r.requestsOtherThanRead])assert.deepEqual(a,[]);
assert.equal(r.restore.returned,'IN-2');assert.equal(r.restore.plan,'v1');assert(r.restore.sameCanvas);
assert.equal(r.pictures.length,2);for(const p of r.pictures){assert(!p.file.includes('/')&&!p.file.includes('\\'));assert.equal(sha(join(dir,p.file)),p.sha256);}
console.log(`Verified ${expected.length} routes, ${o.captions.length} captions, ${r.workers.length} actual workers, ${(r.activeMs/1000).toFixed(3)}s active. Recorded delivery inspected only; original case restored. No new render.`);
