import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Independently reviewed selection of GLB primitives for the two measured heart builds.
// Fail explicitly on an unknown visibility implementation. Never infer expected counts
// from a renderer's self-report or accept a stale hard-coded specimen count.
export function reviewedVisibility(source){
  const hash=createHash('sha256').update(source).digest('hex');
  const rule={
    a739df8f7c0979678990c371eea2fb26d9a098a4df04d8bea181aa6dd2c9b44b:{hidden:['cavity'],fields:[]},
    e48687029abe54ff5ac56cbf4821dc41a883539739f47a6a39aa0514892792c3:{hidden:['cavity','artery','vein'],fields:['membrane','vascular']}
  }[hash];
  assert(rule,'Not a reviewed scene-visibility implementation: '+hash);
  return {hash,...rule};
}
