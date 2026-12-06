import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';

const argv = process.argv.slice(2);
assert.equal(argv.filter(x=>x==='--phase'||x.startsWith('--phase=')).length,1,'Specify exactly one phase');
const phase = argv.find(x => x.startsWith('--phase='))?.split('=')[1] ?? (argv.includes('--phase') ? argv[argv.indexOf('--phase') + 1] : undefined);
if (phase === '2') {
  assert(argv.length===1&&argv[0]==='--phase=2'||argv.length===2&&argv[0]==='--phase'&&argv[1]==='2','Use --phase 2 or --phase=2 only');
  const {checkPhaseTwo}=await import('./phase-two-check.mjs');
  const outcome=checkPhaseTwo();
  assert.equal(typeof outcome,'boolean','Phase 2 must finish synchronously');
  process.exitCode=outcome===true ? 0 : 1;
} else if (phase === '1') {
  const {checkPhaseOne}=await import('./phase-one-check.mjs');
  const outcome=checkPhaseOne();
  assert.equal(typeof outcome,'boolean','Phase 1 must finish synchronously');
  process.exitCode=outcome===true ? 0 : 1;
} else {
assert.equal(phase, '0', 'Only Phase 0, Phase 1 and Phase 2 gates are implemented. No later phase can pass here.');
const run = (file, args) => execFileSync(file, args, {stdio:'inherit'});
const read = p => JSON.parse(readFileSync(p, 'utf8'));
const path = 'out/kept/phase-0/';
const digest = p => createHash('sha256').update(readFileSync(p)).digest('hex');
for (const [file, args] of [['npm',['run','build']],['npm',['test']],['npm',['run','hostcheck']],['npm',['run','determinism','--','--fixture=proof','--out=out/work/gate-zero']]]) run(file, args);
const manifest = read(path+'MANIFEST.json');
for (const [file, receipt] of Object.entries(manifest.files)) {
  // See addendum 002: private screenshots are NOT put on the public Git remote.
  if (!existsSync(path+file) && file.endsWith('.png')) continue;
  assert.equal(digest(path+file), receipt.sha256, 'Receipt drift: '+file);
}
const witness = read(path+'independent-frame-19.json'), local = read(path+'frame-19.json');
assert.match(local.rgbaSha256,/^[a-f0-9]{64}$/);
assert.equal(witness.rgbaSha256, local.rgbaSha256);
const diff = read(path+'two-machine-pixels.json');
assert.equal(diff.mse, 0); assert.equal(diff.maxChannelError, 0); assert.equal(diff.samples, 960*540*3);
assert(read(path+'determinism.json').ok); assert(read('out/work/gate-zero/determinism.json').ok);
const times = read(path+'budget.json').rows;
assert.deepEqual(times.map(t=>t.info.samples), [1,4,16]);
assert(times.every(t=>t.measures.length>=2 && t.measures.every(m=>m.seconds>0)));
assert(read(path+'caps.json').caps.webgl2);
for(const p of ['kit/shared/HOUSE-RULES.md','kit/shared/quality-bar.md','kit/evidence/PHASE-0.md','kit/evidence/asset-verification.md','ASSETS.md','kit/addenda/002-partner-check-clarifications.md','review/working/index.html']) assert(existsSync(p),p);
console.log('PASS: Phase 0 machine checks and retained receipts. Publication withheld under 002; comparison scale unavailable. No claim about the production look or any later gate.');
}
