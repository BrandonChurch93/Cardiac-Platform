import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
// @ts-expect-error a plain module, read by Node as the smokes read it
import {tissuePerPageLoad,tissueRule,tissueWatch,workerFaults} from './smoke-workers.mjs';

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
// The count is the scene builder's rule (stated 4:22 AM MT, measured by him on the build of
// 56343de, passed on by the lead at 4:32 AM MT): one for each page load that shows a heart
// carrying a case the engine knows. At its edge (c), a load that closes before the map
// arrives starts none; so each smoke waits, before it leaves a document, until that
// document's worker has been asked for, with a bound it prints.
const calc='/assets/worker-DEp4aDVy.js',tissue='/assets/tissue-place.worker-DkAHcK_x.js';
const guided={calculations:{exactly:2},pageLoads:1},handoff={calculations:{atLeast:3},pageLoads:2};

it('holds the two runs as they are measured',()=>{
  expect(workerFaults([calc,tissue,calc],guided)).toEqual([]);
  expect(workerFaults([tissue,calc,calc,calc,tissue],handoff)).toEqual([]);
  expect(workerFaults([calc,calc,calc,calc,tissue,tissue],handoff)).toEqual([]);
});
it('fails a worker of a third name, as before',()=>{
  // /assets/light-unpack.worker-*.js is a worker of the product (src/core/light-prep.ts line
  // 3). It is a third name HERE, and failing it is right for these two smokes only while
  // neither opens a page that starts it. Neither does today: no such worker is in either
  // smoke's list (measured on 44e2645). A smoke that comes to open such a page names it
  // and holds it to a count, as the scene's worker is held; it is not merely let in.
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
    // Each smoke prints the rule it holds the scene's worker to.
    expect(smoke).toContain('console.log(tissueRule)');
  }
  // Every worker the page starts is still gathered, whatever its name.
  expect(g).toContain("p.on('worker',worker=>workers.push(new URL(worker.url()).pathname))");
  expect(h).toContain("page.on('worker',worker=>workers.push(new URL(worker.url()).pathname))");
});

it('says the scene builder\'s rule with its source, and no longer that it is provisional',()=>{
  expect(tissueRule).not.toMatch(/provisional/i);
  expect(tissueRule).toContain('one for each page load that shows a heart carrying a case the engine knows');
  expect(tissueRule).toContain('a load that closes before the map arrives starts none');
  expect(tissueRule).toContain('src/core/visitor-runtime.ts lines 94 and 225');
  expect(tissueRule).toContain('src/core/tissue-layers.ts lines 52, 63, 65, 77 and 83');
  expect(tissueRule).toContain('56343de');
});

// A page as the watch needs it: it can be told of a worker.
const page=()=>{let tell=(_:{url():string})=>{};return {on:(name:string,heard:typeof tell)=>{if(name==='worker')tell=heard},starts:(path:string)=>tell({url:()=>'http://127.0.0.1:4173'+path})}};
it('gives one fewer when a document is left before its worker is asked for, and the wait holds the smoke until it is',async()=>{
  // Left at once: the handoff's first document closes before its map arrives (edge c).
  expect(workerFaults([calc,calc,calc,tissue],handoff)).toEqual(['tissue workers (/assets/tissue-place.worker-*.js): 1, where 2 are held (1 for each of 2 page loads)']);
  // With the wait, the smoke does not leave before the ask.
  const p=page(),watch=tissueWatch(p,{boundMs:2000});let left=false;
  const waited=watch.asked(1,'the first document').then((line:string)=>{left=true;return line});
  await new Promise(r=>setTimeout(r,60));expect(left).toBe(false);
  p.starts(calc);await new Promise(r=>setTimeout(r,60));expect(left).toBe(false);
  p.starts(tissue);const line=await waited;expect(left).toBe(true);
  expect(line).toMatch(/^tissue worker 1, the first document: asked for; the smoke waited \d+ ms for it \(bound 2000 ms\)$/);
  // Asked long before: no wait, and the line says how long before the leave it was asked.
  const early=await watch.asked(1,'the first document');
  expect(early).toMatch(/^tissue worker 1, the first document: asked for \d+ ms before the smoke leaves; the smoke waited 0 ms for it \(bound 2000 ms\)$/);
});
it('fails with its own sentence when the bound runs out',async()=>{
  const p=page(),watch=tissueWatch(p,{boundMs:80});
  await expect(watch.asked(1,'the one document')).rejects.toThrow('tissue worker 1, the one document: not asked for within the bound of 80 ms (0 asked for)');
  p.starts(tissue);
  await expect(watch.asked(2,'the second document')).rejects.toThrow('tissue worker 2, the second document: not asked for within the bound of 80 ms (1 asked for)');
});
it('is waited for by each smoke before it leaves each document, with the smoke\'s own timeout as the bound',()=>{
  const read=(name:string)=>readFileSync('src/app/'+name+'.mjs','utf8');
  const g=read('verify-guided-case'),h=read('verify-case-handoff');
  // The guided case: one document, left when the smoke ends. Its bound is the timeout the
  // smoke sets for everything else it waits for.
  const own=/p\.setDefaultTimeout\((\d+)\)/.exec(g)?.[1];
  expect(own).toBeDefined();
  expect(g).toContain('const tissue=tissueWatch(p,{boundMs:'+own+'});');
  expect(g.indexOf('const tissue=tissueWatch(')).toBeLessThan(g.indexOf('.goto('));
  expect(g).toContain("console.log(await tissue.asked(1,'the one document, before the smoke ends'));console.log(tissueRule);");
  // The handoff: two documents. The first is left at the second page load; the second
  // when the smoke ends. It sets no timeout of its own: its waits run on the browser
  // driver's (30000 ms, the figure its restore-button failure printed).
  expect(h).not.toMatch(/setDefaultTimeout/);
  expect(h).toContain('const tissue=tissueWatch(page,{boundMs:30000});');
  expect(h.indexOf('const tissue=tissueWatch(')).toBeLessThan(h.indexOf('.goto('));
  const second=h.indexOf(".goto(base+path('HO-3')"),first=h.indexOf("console.log(await tissue.asked(1,'the first document (PL-2), before the smoke loads HO-3'));");
  expect(first).toBeGreaterThan(h.indexOf(".goto(base+path('PL-2')"));expect(first).toBeLessThan(second);
  // Nothing stands between that wait and the leaving.
  expect(h.slice(first,second)).toBe("console.log(await tissue.asked(1,'the first document (PL-2), before the smoke loads HO-3'));\n  await page");
  expect(h).toContain("console.log(await tissue.asked(2,'the second document (HO-3), before the smoke ends'));console.log(tissueRule);");
});
