// Runs under `npm test` (Vitest) and under `node --test`. No browser.
// The stage mark before its conditions S1 to S5 are built (lead's ruling of 5 December 2026, 2:57 AM MT): what the stage clause
// reads on a view with a marked stage. The pages that hold it in a browser are the stage-* fixtures (fixtures/index.mjs).
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {heldByStage, stageBoxes, STAGE_NOT_BUILT} from './judge.mjs';

const o = (result, reason, basis) => ({limit: 'stage', clause: 'center-and-focal-plane', result, reason, facts: {address: '/x'}, ...(basis ? {basis} : {})});
const whole = {element: 'div.stage', i: 7, box: [-192, 64, 2304, 522], visibleBox: [0, 64, 1920, 522]}, gone = {element: 'div.stage', i: 7, box: [-400, 200, 300, 300], visibleBox: null};

test('a census lists every element marked stage with its whole box and its visible box, in view or not', () => {
  const census = {elements: [{i: 3, desc: 'div.a', role: 'main', rect: [0, 0, 10, 10], visible: [0, 0, 10, 10]}, {i: 7, desc: 'div.stage', role: 'stage', rect: [-192, 64, 2304, 522], visible: [0, 64, 1920, 522]},
    {i: 9, desc: 'div.far', role: 'stage', rect: [-400, 200, 300, 300], visible: null}]};
  assert.deepEqual(stageBoxes(census), [whole, {element: 'div.far', i: 9, box: [-400, 200, 300, 300], visibleBox: null}]);
  assert.deepEqual(stageBoxes(null), []);
});
test('a view with no marked stage is read as it was', () => {
  const was = o('not-applicable', 'no stage heart on IN-2', {file: 'kit/02-SUBJECT.md', line: 1, quote: 'q'});
  assert.equal(heldByStage(was, [], []), was);
});
test('a view with a marked stage reads unproven with the sentence and both boxes, whatever it read without the mark short of failed', () => {
  for (const was of [o('unproven', 'inside the range'), o('satisfied', 'never yet'), o('not-applicable', 'no stage heart on IN-2', {file: 'kit/02-SUBJECT.md', line: 1, quote: 'q'})]) {
    const got = heldByStage(was, [whole], [whole]);
    assert.equal(got.result, 'unproven');
    assert.ok(got.reason.includes(STAGE_NOT_BUILT), got.reason);
    assert.ok(got.reason.includes('box -192,64,2304,522 px, visible box 0,64,1920,522 px'), got.reason);
    assert.ok(got.reason.includes('it was ' + was.result + ': ' + was.reason), got.reason);
    assert.equal(got.basis, undefined); // a not-applicable's kit sentence does not travel as the basis of an unproven
    assert.deepEqual(got.facts.stage.atTheStillAddress, [whole]);
    assert.equal(got.facts.address, '/x');
  }
});
test('a failure stays a failure and says the boxes', () => {
  const got = heldByStage(o('failed', 'the largest drawn body is too high'), [whole], [whole]);
  assert.equal(got.result, 'failed');
  assert.ok(got.reason.startsWith('the largest drawn body is too high; 1 element(s) marked stage'), got.reason);
  assert.equal(got.facts.stage.markedAtThePlainAddress, 1);
});
test('a stage with an empty visible box fails this clause at either address, and is not unproven', () => {
  for (const [plain, still, where] of [[[gone], [gone], 'div.stage at the plain address, div.stage at the still address'], [[whole], [gone], 'div.stage at the still address'], [[gone], [], 'div.stage at the plain address']]) {
    const got = heldByStage(o('unproven', 'inside the range'), plain, still);
    assert.equal(got.result, 'failed');
    assert.ok(got.reason.includes('a marked stage has an empty visible box'), got.reason);
    assert.ok(got.reason.includes(where), got.reason);
    assert.ok(got.reason.includes('visible box empty'), got.reason);
  }
  const both = heldByStage(o('failed', 'no drawn body in any canvas'), [gone], [gone]);
  assert.ok(both.reason.endsWith('; and: no drawn body in any canvas'), both.reason);
});
test('a stage marked at one address only is still a marked stage', () => {
  assert.equal(heldByStage(o('unproven', 'inside the range'), [whole], []).result, 'unproven');
  assert.ok(heldByStage(o('unproven', 'inside the range'), [], [whole]).reason.includes('at the still address'));
  assert.ok(heldByStage(o('unproven', 'inside the range'), [whole], []).reason.includes('at the plain address'));
});
