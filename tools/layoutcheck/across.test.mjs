// The comparison across the screens of one size: content edges of the top and the bottom line.
// Runs under `npm test` (Vitest) and under `node --test`. No browser.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {acrossScreens, LINE_EDGE_PX} from './judge.mjs';

const clause = 'flat-chrome-chip-position-and-maximum';
const row = (screen, size, top, bottom, result = 'satisfied') => ({tuple: {screen, size}, observations: [{clause, result, reason: 'as judged', facts: {lineEdges: {
  top: top && {left: top[0], right: top[1], leftmost: 'a.left', rightmost: 'button.right', of: 4}, bottom: bottom && {left: bottom[0], right: bottom[1], leftmost: 'x', rightmost: 'y', of: 2}}}}]});

test('a screen whose top line ends past the edge the others share fails; the others stand', () => {
  const j = [...['IN-1', 'TW-1', 'HO-1', 'PL-1'].map(s => row(s, 'medium', [48, 1231.4], [48, 1232])), row('FI-1', 'medium', [48, 1260.2], [48, 1232]), row('FI-2', 'medium', [48.9, 1232.3], [48, 1232], 'unproven')];
  const report = acrossScreens(j), by = s => j.find(x => x.tuple.screen === s).observations[0];
  assert.equal(by('FI-1').result, 'failed'); assert.match(by('FI-1').reason, /top line's right content edge is at 1260.2 px \(button.right\); 5 of the 6 screens at this size have it at 1231.4 px, and 1 px is allowed/);
  assert.equal(by('IN-1').result, 'satisfied'); assert.equal(by('IN-1').reason, 'as judged');
  assert.equal(by('FI-2').result, 'unproven', 'inside the limit of ' + LINE_EDGE_PX + ' px');
  assert.deepEqual(report.medium['top line, right edge'], {screens: 6, commonPx: 1231.4, sharedBy: 5, minPx: 1231.4, maxPx: 1260.2});
  assert.equal(by('FI-1').facts.lineEdgesAcrossScreens.comparedAmong, 6);
});

test('sizes are compared apart; no shared edge fails every screen of the size; a failed screen keeps its reason', () => {
  const j = [row('IN-1', 'wide', [40, 1847], null), row('FI-1', 'wide', [40, 1847], null), row('IN-1', 'phone', [16, 374], [16, 374], 'failed'), row('FI-1', 'phone', [16, 300], [16, 374]), row('HO-1', 'phone', [16, 330], [16, 374])];
  acrossScreens(j);
  assert.deepEqual(j.slice(0, 2).map(x => x.observations[0].result), ['satisfied', 'satisfied']);
  assert.deepEqual(j.slice(2).map(x => x.observations[0].result), ['failed', 'failed', 'failed']);
  assert.match(j[2].observations[0].reason, /^as judged; also the top line's right content edge is at 374 px and no edge is shared by more than half of the 3 screens/);
  assert.match(j[3].observations[0].reason, /^the top line's right content edge is at 300 px and no edge is shared/);
});

test('one screen alone, or a screen with no line, is left as judged', () => {
  const j = [row('IN-1', 'wide', [40, 1847], [40, 1847]), row('IN-1', 'tablet', null, null), row('FI-1', 'tablet', [16, 800], null)];
  acrossScreens(j);
  assert.deepEqual(j.map(x => x.observations[0].result), ['satisfied', 'satisfied', 'satisfied']);
});

// A reading that was void (tree.mjs) is not held against the others, and the others are not held against it: its edges were
// read on a page that changed.
test('a view whose reading was void takes no part in the comparison', () => {
  const j = [...['IN-1', 'TW-1', 'HO-1'].map(s => row(s, 'medium', [48, 1231.4], [48, 1232])), row('IN-2', 'medium', [48, 1260.2], [48, 1232], 'unproven')];
  j[3].observations[0].facts.voided = {by: ['the page changed during the reading (plain visit): …'], said: 'satisfied'};
  const report = acrossScreens(j);
  assert.equal(j[3].observations[0].result, 'unproven'); assert.equal(j[3].observations[0].reason, 'as judged');
  assert.equal(j[3].observations[0].facts.lineEdgesAcrossScreens, undefined);
  assert.equal(report.medium['top line, right edge'].screens, 3);
});
