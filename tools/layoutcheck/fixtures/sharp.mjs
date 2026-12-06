// The pages of the reading "sharp" (sharp.mjs) and what each must be judged as. All are fixtures/sharp.html; ?case= names what
// the page does. `says`: words the reason must hold. The clause is bitten both ways: a page that must pass (or be let off) and
// its twin that must fail or stay unproven.
const S = 'satisfied', F = 'failed', U = 'unproven';
export const sharp = 'retain-text-sharpness-under-load';
const fx = (name, size, result, words) => ({name: 'sharp-' + name + '-' + size, size, path: '/sharp.html?case=readout-' + name, expect: {[sharp]: result}, ...(words ? {says: {[sharp]: words}} : {})});
// THE PAGES THAT NEED NO FREE VISIT: judged today, by the reading's own visit and judge.
export const sharpFixtures = [
  // No canvas of the scene: nothing was read, and the reading says what it looked for and did not find. A reading taken from
  // the page never says not applicable (ACTS.md, ruling 60). A canvas elsewhere on the page changes nothing; a page whose readout
  // speaks of a scene's canvas while the host holds none says that too.
  fx('no-canvas', 'wide', U, 'Not found: that element holds no canvas (the page holds no canvas at all)'), fx('no-canvas', 'phone', U, 'nothing was read'),
  fx('other-canvas', 'wide', U, '1 canvas elsewhere on the page, which is not the scene\'s'),
  fx('no-canvas-speaks', 'wide', U, 'The kit\'s own record speaks of a scene here'),
  // UNTIL THE JUDGE OWNER'S FIRST CHANGE (a live address with no level named): the kit names the level in every live address,
  // so the first load is no free visit, and the page that steps reads unproven and says so. It moves to the list below then.
  fx('steps', 'wide', U, 'the free visit was not free')
];
// THE PAGES THAT STEP, judged when the free visit can be made (the judge owner's two changes): not on the list yet.
export const sharpLater = [
  fx('steps', 'wide', S, '2 of 2 rungs seen from outside'), fx('steps', 'phone', S, '2 of 2 rungs seen from outside'),
  fx('clock', 'wide', S, 'Moving on the held page'), fx('one-rung', 'wide', S, '1 of 2 rungs seen from outside'),
  fx('blurs', 'wide', F, 'fontSize'), fx('rewords', 'wide', F, 'is not found in the free visit\'s read with the same words'), fx('adds', 'wide', F, 'text the held page does not show'),
  fx('shifts', 'wide', F, 'left, top, width, height'), fx('fades', 'wide', F, 'opacities'),
  // A canvas in the host with no buffer or no box: looked for, for the first bound, then unproven: it is not "no canvas".
  fx('no-box', 'wide', U, 'none with a buffer and a box'),
  fx('never', 'wide', U, 'no step inside the bound'), fx('off-rung', 'wide', U, 'on no rung of the basis'), fx('not-taken', 'wide', U, 'the word was not taken')
];
