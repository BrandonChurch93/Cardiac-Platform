// What a browser smoke holds about the workers a page starts (src/app/smoke-workers.test.ts).
// Two names and no third:
//   the CALCULATION's worker, the production asset every case calculation runs in
//   (kit/evidence/blockout-browser-worker-02.md line 13), held as strictly as before;
//   the SCENE's worker, which asks the registration where the heart's wall lies for the
//   layers in the tissue (src/core/tissue-layers.ts line 39), held to a count.
export const calculationWorker=/^\/assets\/worker-[^/]+\.js$/;
export const tissueWorker=/^\/assets\/tissue-place\.worker-[^/]+\.js$/;

// THE COUNT is the scene builder's rule (stated 4:22 AM MT, 5 December 2026, measured by him
// on the build of 56343de; passed on by the lead at 4:32 AM MT):
//   one for each page load that shows a heart carrying a case the engine knows; 0 on
//   /app/cases/ with its cards; 1 through route and case changes in one document.
// At the edges, stated by him from the lines, with no test:
//   (a) it is the first case in that document whose map arrives, first or later;
//   (b) after a failed worker a change to a different case starts one more;
//   (c) a load that closes before the map arrives starts none: the map is asked 2 to 4 ms
//       after the first picture and the worker 50 to 90 ms after that.
// His lines at 56343de: src/core/visitor-runtime.ts 94 (one `tissueLayers` with each heart)
// and 225 (`prepare`, once the heart carries a case and has been drawn);
// src/core/tissue-layers.ts 52, 63, 65, 77 and 83 (the worker is started at 83, never while
// one runs or once the places are in, and is ended at its one answer).
// Both smokes show such a heart in every document they load, and no worker fails in them.
export const tissuePerPageLoad=1;
export const tissueRule='The scene\'s worker (/assets/tissue-place.worker-*.js) is held at '+tissuePerPageLoad+' for each page load. The scene builder\'s rule (4:22 AM MT, 5 December 2026, measured by him on the build of 56343de): one for each page load that shows a heart carrying a case the engine knows; a load that closes before the map arrives starts none, so the smoke waits for the ask before it leaves a document. Source: src/core/visitor-runtime.ts lines 94 and 225; src/core/tissue-layers.ts lines 52, 63, 65, 77 and 83.';

// For edge (c): before a smoke leaves a document it waits until that document's worker has
// been asked for. `page` tells of each worker the page starts (the browser driver's
// "worker" event, the one the smokes count by). `asked(n,what)` returns a line to print once
// the nth tissue worker has been asked for, and fails with its own sentence when `boundMs`
// runs out first. The count stays exact: the wait lets nothing in.
export function tissueWatch(page,{boundMs}){
  const asks=[];
  page.on('worker',worker=>{if(tissueWorker.test(new URL(worker.url()).pathname))asks.push(Date.now())});
  return {
    async asked(n,what){
      const from=Date.now(),name='tissue worker '+n+', '+what+': ';
      if(asks.length>=n)return name+'asked for '+(from-asks[n-1])+' ms before the smoke leaves; the smoke waited 0 ms for it (bound '+boundMs+' ms)';
      while(asks.length<n){
        if(Date.now()-from>=boundMs)throw Error(name+'not asked for within the bound of '+boundMs+' ms ('+asks.length+' asked for)');
        await new Promise(next=>setTimeout(next,20));
      }
      return name+'asked for; the smoke waited '+(Date.now()-from)+' ms for it (bound '+boundMs+' ms)';
    },
  };
}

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
