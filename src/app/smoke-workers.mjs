// What a browser smoke holds about the workers a page starts (src/app/smoke-workers.test.ts).
// Two names and no third:
//   the CALCULATION's worker, the production asset every case calculation runs in
//   (kit/evidence/blockout-browser-worker-02.md line 13), held as strictly as before;
//   the SCENE's worker, which asks the registration where the heart's wall lies for the
//   layers in the tissue (src/core/tissue-layers.ts line 39), held to a count.
export const calculationWorker=/^\/assets\/worker-[^/]+\.js$/;
export const tissueWorker=/^\/assets\/tissue-place\.worker-[^/]+\.js$/;

// PROVISIONAL (the lead's ruling of 4:05 AM MT, 5 December 2026): the count is the scene
// builder's to state. Until his words arrive it is held at what the source shows:
//   one `tissueLayers` is made with each heart (src/core/visitor-runtime.ts line 79), and a
//   page makes its heart once;
//   `prepare` does nothing for the case it was last asked for (src/core/tissue-layers.ts
//   line 62) and is called only once the heart carries a case and has been drawn
//   (src/core/visitor-runtime.ts line 197);
//   `place` starts the worker at line 83 and never a second: it returns at line 77 while one
//   is running or once the places are in, and the worker is ended at its one answer (line 52);
//   another case brings another map (line 65), not another worker.
// So: one for each page load that shows a heart carrying a case the engine knows.
export const tissuePerPageLoad=1;
export const tissueRule='PROVISIONAL: the scene\'s worker (/assets/tissue-place.worker-*.js) is held at '+tissuePerPageLoad+' for each page load, read from src/core/tissue-layers.ts lines 62, 77 and 83 and src/core/visitor-runtime.ts lines 79 and 197; the scene builder has not yet stated the count.';

// `workers`: the path of every worker the page started, in order. `calculations`: `exactly`
// or `atLeast` that many calculation workers. `pageLoads`: how often the smoke loads the page.
// Returns what is wrong, in words; nothing when nothing is.
export function workerFaults(workers,{calculations,pageLoads}){
  const faults=[],calc=workers.filter(path=>calculationWorker.test(path)).length,tissue=workers.filter(path=>tissueWorker.test(path)).length;
  const other=workers.filter(path=>!calculationWorker.test(path)&&!tissueWorker.test(path));
  if(other.length)faults.push('a worker of neither name was started: '+other.join(', '));
  if('exactly' in calculations?calc!==calculations.exactly:calc<calculations.atLeast)
    faults.push('calculation workers (/assets/worker-*.js): '+calc+', where '+('exactly' in calculations?'exactly '+calculations.exactly:calculations.atLeast+' or more')+' are held');
  if(tissue!==tissuePerPageLoad*pageLoads)
    faults.push('tissue workers (/assets/tissue-place.worker-*.js): '+tissue+', where '+tissuePerPageLoad*pageLoads+' are held ('+tissuePerPageLoad+' for each of '+pageLoads+' page loads)');
  return faults;
}
