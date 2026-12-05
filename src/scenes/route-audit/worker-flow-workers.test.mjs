// CPU controls for what worker-flow.mjs holds about the workers the page started
// (the lead's order, 7:14 AM MT, 5 December 2026). No browser: the lists are written out.
const {test}=process.env.VITEST_WORKER_ID?await import('vitest'):await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workerFlowFaults,studyStartsAtLeast,studyWorker,tissueWorker,tissuePerPageLoad} from './worker-flow-workers.mjs';
import {calculationWorker,tissueWorker as smokeTissueWorker,tissuePerPageLoad as smokeTissuePerPageLoad} from '../../app/smoke-workers.mjs';

const base='http://127.0.0.1:4173',study=base+'/assets/worker-BAYLJ4fk.js',tissue=base+'/assets/tissue-place.worker-DNK9BgoW.js';
const dist=new Set(['/assets/worker-BAYLJ4fk.js','/assets/tissue-place.worker-DNK9BgoW.js','/assets/light-unpack.worker-sXpCKjQq.js']);
const faults=(urls,pageLoads=1)=>workerFlowFaults(urls,{base,inDist:path=>dist.has(path),pageLoads});
const tissueCount=held=>new RegExp('tissue workers .*: (\\d+), where '+held+' are held');

test('the list the script printed on 99b1f49, 5294fe8 and 36381d8 is accepted: the tissue worker, then two study workers',()=>{
  assert.deepEqual(faults([tissue,study,study]),[]);
});

test('the scene\'s worker is held to the count the src/app smokes hold, one for each page load: two tissue starts beside two study starts are refused',()=>{
  const said=faults([tissue,tissue,study,study]);
  assert.equal(said.length,1);assert.match(said[0],tissueCount(1));assert.equal(tissueCount(1).exec(said[0])[1],'2');
});

test('no tissue start beside two study starts is refused: the count is exact, not a ceiling',()=>{
  const said=faults([study,study]);
  assert.equal(said.length,1);assert.match(said[0],tissueCount(1));assert.equal(tissueCount(1).exec(said[0])[1],'0');
});

test('the count is for each page load: two loads hold two, and one of two is refused',()=>{
  assert.deepEqual(faults([tissue,study,tissue,study],2),[]);
  const said=faults([tissue,study,study],2);
  assert.equal(said.length,1);assert.match(said[0],tissueCount(2));
});

test('the number for each page load is the one in src/app/smoke-workers.mjs',()=>{
  assert.equal(tissuePerPageLoad,smokeTissuePerPageLoad);
});

test('the count of '+studyStartsAtLeast+' is the study\'s worker alone: one study start is refused',()=>{
  assert.equal(studyStartsAtLeast,2);
  const said=faults([tissue,study]);
  assert.equal(said.length,1);assert.match(said[0],/study's worker .*: 1, where 2 or more are held/);
});

test('the tissue worker cannot stand in for a study start: two tissue starts and one study start are refused',()=>{
  const said=faults([tissue,tissue,study]);
  assert.equal(said.length,2);assert.match(said[0],/study's worker .*: 1, where 2 or more are held/);assert.match(said[1],tissueCount(1));
});

test('a blob worker is refused with its address printed',()=>{
  const blob='blob:'+base+'/0b7d1c2e-1111-4222-8333-444455556666',said=faults([tissue,study,study,blob]);
  assert.equal(said.length,1);assert.match(said[0],/not served by the site/);assert(said[0].includes(blob));
});

test('a worker from another origin is refused with its address printed, whatever its name',()=>{
  const other='https://example.invalid/assets/worker-BAYLJ4fk.js',said=faults([tissue,study,study,other]);
  assert.equal(said.length,1);assert.match(said[0],/not served by the site/);assert(said[0].includes(other));
});

test('an /assets/ name the rule does not know is refused with its path printed, though it is in dist',()=>{
  const said=faults([tissue,study,study,base+'/assets/light-unpack.worker-sXpCKjQq.js']);
  assert.equal(said.length,1);assert.match(said[0],/of neither name/);assert(said[0].includes('/assets/light-unpack.worker-sXpCKjQq.js'));
});

test('a known name that is not in dist is refused with its path printed: the tissue worker',()=>{
  const said=faults([base+'/assets/tissue-place.worker-00000000.js',study,study]);
  assert.equal(said.length,2);assert.match(said[0],/not in dist/);assert(said[0].includes('/assets/tissue-place.worker-00000000.js'));
  assert.match(said[1],tissueCount(1));assert.equal(tissueCount(1).exec(said[1])[1],'0');
});

test('a known name that is not in dist is refused, and does not count as a study start: the study\'s worker',()=>{
  const said=faults([tissue,study,base+'/assets/worker-00000000.js']);
  assert.equal(said.length,2);assert.match(said[0],/not in dist/);assert(said[0].includes('/assets/worker-00000000.js'));
  assert.match(said[1],/study's worker .*: 1, where 2 or more are held/);
});

test('no worker at all is refused',()=>{
  const said=faults([]);
  assert.equal(said.length,2);assert.match(said[0],/study's worker .*: 0, where 2 or more are held/);assert.match(said[1],tissueCount(1));
});

test('worker-flow.mjs asks this judgement, with every address the browser gave and dist as it is on disk, and keeps no name pattern of its own',()=>{
  const script=readFileSync(new URL('./worker-flow.mjs',import.meta.url),'utf8');
  assert(script.includes("import {workerFlowFaults} from './worker-flow-workers.mjs';"));
  assert(script.includes("started.push(worker.url());"));
  assert(script.includes("workerFlowFaults(started,{base,inDist:path=>existsSync(join('dist',path)),pageLoads})"));
  // The script says how often it loads the page beside the one place it does.
  assert.equal(script.split('page.goto(').length-1,1);
  assert(script.includes('const pageLoads=1;'));
  assert(script.includes("assert.deepEqual(workerFaults,[],"));
  assert(!/worker-\[\^\/\]/.test(script),'the script still carries a worker name pattern');
});

test('the two names here are the two the src/app smokes hold, letter for letter, and the file imports no instrument',()=>{
  assert.equal(String(studyWorker),String(calculationWorker));
  assert.equal(String(tissueWorker),String(smokeTissueWorker));
  assert(!/^\s*import\b/m.test(readFileSync(new URL('./worker-flow-workers.mjs',import.meta.url),'utf8')));
});
