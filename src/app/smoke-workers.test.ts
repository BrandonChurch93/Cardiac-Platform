import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
// @ts-expect-error a plain module, read by Node as the smokes read it
import {tissuePerPageLoad,workerFaults} from './smoke-workers.mjs';

// What the guided-case and handoff smokes hold about the workers a page starts. Their
// sentence comes from kit/evidence/blockout-browser-worker-02.md line 13 ("three browser
// workers were observed, all loading the production asset /assets/worker-...js"): every case
// calculation runs in the production worker asset. Until 5 December 2026 they said it as
// "every worker the page starts is /assets/worker-*.js" (and, in the guided case, "there are
// exactly 2"). The scene's tissue layers then gave the page a worker of its own
// (src/core/tissue-layers.ts line 39, started at line 83; built as
// /assets/tissue-place.worker-*.js), and both smokes stopped on it.
// The lead's ruling of 4:05 AM MT: the calculation's fact stays exactly as strict; the
// scene's worker is named and HELD TO A COUNT, not merely let in; a worker of neither name
// fails, as before.
const calc='/assets/worker-DEp4aDVy.js',tissue='/assets/tissue-place.worker-DkAHcK_x.js';
const guided={calculations:{exactly:2},pageLoads:1},handoff={calculations:{atLeast:3},pageLoads:2};

it('holds the two runs as they are measured',()=>{
  expect(workerFaults([calc,tissue,calc],guided)).toEqual([]);
  expect(workerFaults([tissue,calc,calc,calc,tissue],handoff)).toEqual([]);
  expect(workerFaults([calc,calc,calc,calc,tissue,tissue],handoff)).toEqual([]);
});
it('fails a worker of a third name, as before',()=>{
  for(const other of ['/assets/light-unpack.worker-sXpCKjQq.js','/assets/worker.js','/worker-abc.js','/assets/tissue-place-abc.js','/assets/other/worker-abc.js']){
    expect(workerFaults([calc,calc,tissue,other],guided).join(' | '),other).toContain(other);
    expect(workerFaults([calc,calc,calc,tissue,tissue,other],handoff).join(' | '),other).toContain(other);
  }
});
it('fails when a calculation worker is missing, the tissue worker being there',()=>{
  expect(workerFaults([calc,tissue],guided)).toHaveLength(1);
  expect(workerFaults([calc,tissue],guided)[0]).toMatch(/calculation/);
  expect(workerFaults([calc,calc,tissue,tissue],handoff)).toHaveLength(1);
  // The guided case runs exactly two calculations: a third is a fault too, as before.
  expect(workerFaults([calc,calc,calc,tissue],guided)).toHaveLength(1);
  // The scene's worker is never counted as a calculation's.
  expect(workerFaults([tissue,tissue,tissue],{calculations:{atLeast:3},pageLoads:3})).toHaveLength(1);
});
it('fails one tissue worker more than the rule, and one fewer',()=>{
  expect(tissuePerPageLoad).toBe(1);
  expect(workerFaults([calc,calc,tissue,tissue],guided)).toHaveLength(1);
  expect(workerFaults([calc,calc,tissue,tissue],guided)[0]).toMatch(/tissue/);
  expect(workerFaults([calc,calc,calc,tissue,tissue,tissue],handoff)).toHaveLength(1);
  expect(workerFaults([calc,calc],guided)).toHaveLength(1);
  expect(workerFaults([calc,calc,calc,tissue],handoff)).toHaveLength(1);
});
it('is asked by each smoke with its own numbers, and the old sentence is gone from both',()=>{
  const read=(name:string)=>readFileSync('src/app/'+name+'.mjs','utf8');
  const g=read('verify-guided-case'),h=read('verify-case-handoff');
  expect(g).toContain("assert.deepEqual(workerFaults(workers,{calculations:{exactly:2},pageLoads:1}),[])");
  expect(h).toContain("assert.deepEqual(workerFaults(workers,{calculations:{atLeast:3},pageLoads:2}),[])");
  // The page loads each smoke names are the ones it makes.
  expect(g.split('.goto(').length-1).toBe(1);expect(h.split('.goto(').length-1).toBe(2);
  for(const smoke of [g,h]){
    expect(smoke).toMatch(/import \{[^}]*\bworkerFaults\b[^}]*\} from '\.\/smoke-workers\.mjs'/);
    expect(smoke).not.toMatch(/workers\.every\(/);expect(smoke).not.toMatch(/assert\.equal\(workers\.length/);
    // The count of the scene's worker is the scene builder's to state; until his words
    // arrive it is printed as provisional in the smoke's own output.
    expect(smoke).toContain('console.log(tissueRule)');
  }
  // Every worker the page starts is still gathered, whatever its name.
  expect(g).toContain("p.on('worker',worker=>workers.push(new URL(worker.url()).pathname))");
  expect(h).toContain("page.on('worker',worker=>workers.push(new URL(worker.url()).pathname))");
});
