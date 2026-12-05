// What worker-flow.mjs holds about the workers the page started, as one judgement with a
// test of its own (worker-flow-workers.test.mjs). Until 5 December 2026 the script's line 67
// said it as "at least two workers, and every one is /assets/worker-*.js and in dist". The
// scene's tissue layers then gave the page a worker of its own (src/core/tissue-layers.ts
// line 39), and that sentence failed on every build for the name alone. The lead's order
// (7:14 AM MT, 5 December 2026) keeps both things the line held and widens no pattern:
//   (a) the study's worker (/assets/worker-*.js, in dist) was started at least twice, and
//       that count is the study's worker ALONE: no other worker stands in for a start;
//   (b) every other worker the page started is one the builder's own rule names, the rule
//       the src/app smokes use (src/app/smoke-workers.mjs): served by the site, under
//       /assets/, present in dist. Today that is the tissue worker and nothing else;
//   (c) a worker that is neither is refused, with its address printed.
// The two names are the two in src/app/smoke-workers.mjs and no third. They are written here
// and not imported, because this file is counted with the product and the import rule
// (src/core/import-rule.test.ts) lets no counted file import an instrument; the test of this
// file holds the two here equal to the two there, letter for letter, so there is one list.
export const studyWorker=/^\/assets\/worker-[^/]+\.js$/;
export const tissueWorker=/^\/assets\/tissue-place\.worker-[^/]+\.js$/;

export const studyStartsAtLeast=2;
// The scene's worker is held to a count as the src/app smokes hold it (smoke-workers.mjs,
// the scene builder's rule): one for each page load that shows a heart carrying a case the
// engine knows. Exact, not a ceiling. The number is written here for the reason the names
// are, and the test holds it equal to the one there. (The lead's order, 7:24 AM MT.)
export const tissuePerPageLoad=1;

// `urls`: the address of every worker the page started, in order, as the browser gave it.
// `base`: the origin the built site is served from. `inDist(path)`: is that path a file in dist?
// `pageLoads`: how often the script loads the page.
// Returns what is wrong, in words; nothing when nothing is.
export function workerFlowFaults(urls,{base,inDist,pageLoads}){
  const faults=[];let study=0,tissue=0;
  for(const url of urls){
    let at;try{at=new URL(url)}catch{faults.push('a worker with no readable address was started: '+url);continue}
    if(at.origin!==base||(at.protocol!=='http:'&&at.protocol!=='https:')){faults.push('a worker not served by the site was started: '+url);continue}
    const path=at.pathname,isStudy=studyWorker.test(path);
    if(!isStudy&&!tissueWorker.test(path)){faults.push('a worker of neither name was started: '+path);continue}
    if(!inDist(path)){faults.push('a worker that is not in dist was started: '+path);continue}
    if(isStudy)study++;else tissue++;
  }
  if(study<studyStartsAtLeast)faults.push('the study\'s worker (/assets/worker-*.js, in dist): '+study+', where '+studyStartsAtLeast+' or more are held');
  if(tissue!==tissuePerPageLoad*pageLoads)faults.push('tissue workers (/assets/tissue-place.worker-*.js, in dist): '+tissue+', where '+tissuePerPageLoad*pageLoads+' are held ('+tissuePerPageLoad+' for each of '+pageLoads+' page loads)');
  return faults;
}
