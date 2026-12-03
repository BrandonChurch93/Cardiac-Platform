// Native screenshots are deliberately private. The public suite must run without
// them, but missing inputs may never turn the current screen aggregate green.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {guardScreenAggregate} from './current-screen-witness.mjs';

test('ordinary screen aggregate cannot fall back to an old receipt when native files are absent',()=>{
  const empty=mkdtempSync(join(tmpdir(),'current-screen-empty-'));
  try{
    let legacyCalls=0;
    assert.throws(()=>guardScreenAggregate(()=>{legacyCalls++;return 'pass';},'.',empty),/ENOENT|Wrong live product distribution|Product inputs differ/);
    assert.equal(legacyCalls,0);
  }finally{rmSync(empty,{recursive:true,force:true});}
});

test('screen replay CLI requires explicit product and evidence arguments',()=>{
  // Syntax is checked directly rather than running a capture command.
  execFileSync(process.execPath,['--check','tools/current-screen-witness.mjs']);
  const r=spawnSync(process.execPath,['tools/current-screen-witness.mjs'],{encoding:'utf8'});
  assert.notEqual(r.status,0);
  assert.match(r.stderr,/PRODUCT EVIDENCE/);
});

test('native private suite: source, every original, fold, exclusions and complete gate guard',
  {skip:!process.env.CARDIAC_CURRENT_SCREEN_ROOT,timeout:120_000},()=>{
    // A nested CLI must not inherit node:test's worker IPC/reentrancy mode:
    // it can return zero without ever executing the requested fixture file.
    const env={...process.env};delete env.NODE_TEST_CONTEXT;
    const run=spawnSync(process.execPath,['--test','--test-reporter=tap','tools/current-screen-fixture-runner.mjs'],{env,encoding:'utf8',timeout:110_000});
    assert.equal(run.status,0,run.stdout+'\n'+run.stderr);
    assert.match(run.stdout,/# pass 11\b/);
    assert.match(run.stdout,/# fail 0\b/);
  });
