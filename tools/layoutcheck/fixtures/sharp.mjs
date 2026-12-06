// The pages of the reading "sharp" (sharp.mjs) and what each must be judged as. All are fixtures/sharp.html; ?case= names what
// the page does. `says`: words the reason must hold. The clause is bitten both ways: a page that must pass and its twins that
// must fail or stay unproven. No path names a level: the reading's first load is a free one, and the kit names the level in
// the second load itself (reading-kit.mjs).
import {sharpDrawnFixtures} from './sharp-drawn.mjs';
const S = 'satisfied', F = 'failed', U = 'unproven';
export const sharp = 'retain-text-sharpness-under-load';
const fx = (name, size, result, words) => ({name: 'sharp-' + name + '-' + size, size, path: '/sharp.html?case=readout-' + name, expect: {[sharp]: result}, ...(words ? {says: {[sharp]: words}} : {})});
export const sharpFixtures = [
  // THE PAGE THAT MUST PASS: it lowers its own pixel ratio by two rungs and its text stands the same. At wide and at phone.
  fx('steps', 'wide', S, '2 of 2 rungs seen from outside'), fx('steps', 'phone', S, '2 of 2 rungs seen from outside'),
  // A clock of the page's own shows another word four times a second at every address: moving on the held page, not a failure.
  fx('clock', 'wide', S, 'Moving on the held page'),
  // One rung and no more: a pass of the rung seen, printed as 1 of 2.
  fx('one-rung', 'wide', S, '1 of 2 rungs seen from outside'),
  // ITS TWINS THAT MUST FAIL: the same steps, and at the first the text is not the same.
  fx('blurs', 'wide', F, 'fontSize'), fx('rewords', 'wide', F, 'is not found in the free visit\'s read with the same words'), fx('adds', 'wide', F, 'text the held page does not show'),
  fx('shifts', 'wide', F, 'left, top, width, height'), fx('fades', 'wide', F, 'opacities'),
  // UNPROVEN, each in its own words. No step; a step to no rung of the basis; a page that steps though its address names the level.
  fx('never', 'wide', U, 'no step inside the bound'), fx('off-rung', 'wide', U, 'on no rung of the basis'), fx('not-taken', 'wide', U, 'the word was not taken'),
  // A VOID THE FREE FIRST LOAD KEEPS (ACTS.md, ruling 59): the page of `blurs`, whose label layer says another word at the step.
  // The reading itself says failed; the kit's watch voids the visit, and the judge's seam gives the cell as unproven, never failed.
  fx('word-changes', 'wide', U, 'the row that voided is the label layer\'s word changed outside an act'),
  // A canvas in the host with no buffer or no box: looked for, for the first bound, then unproven: it is not "no canvas".
  fx('no-box', 'wide', U, 'none with a buffer and a box'),
  // No canvas of the scene: nothing was read, and the reading says what it looked for and did not find. A reading taken from
  // the page never says not applicable (ACTS.md, ruling 60). A canvas elsewhere on the page changes nothing; a page whose readout
  // speaks of a scene's canvas while the host holds none says that too.
  fx('no-canvas', 'wide', U, 'Not found: that element holds no canvas (the page holds no canvas at all)'), fx('no-canvas', 'phone', U, 'nothing was read'),
  fx('other-canvas', 'wide', U, '1 canvas elsewhere on the page, which is not the scene\'s'),
  fx('no-canvas-speaks', 'wide', U, 'The kit\'s own record speaks of a scene here'),
  // STILL ONLY WHERE THE PAGE DREW (ACTS.md, ruling 57): three pages in a file of their own (fixtures/sharp-drawn.mjs), entries of
  // this list so that every pass and the live tests judge them.
  ...sharpDrawnFixtures
];
