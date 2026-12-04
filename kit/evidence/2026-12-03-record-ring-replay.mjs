// Offline comparison of two saved, non-visual readings. No private product required.
// node 2026-12-03-record-ring-replay.mjs before.json after.json config/showcase.json
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const [before, after, cfg] = process.argv.slice(2).map(p => JSON.parse(readFileSync(p, 'utf8')));
const note = 'From the fictional plan record, not a new calculation.';
const caption = 'Ring schematicPosition on the heart is not shown.';
const counts = cfg.cases.calloway.plan;
const patient = key => cfg.cases.list.find(p => p.data === key);
const pair = (p, code) => `${p.id}:${code}`;
const cards = cfg.cases.list.filter(p => p.data === 'card-only');
const expected = [pair(patient('wren'), 'FI-1'), pair(patient('wren'), 'PL-1'),
  ...[patient('calloway'), patient('ilves'), ...cards].flatMap(p => p.screens.map(s => pair(p, s)))].sort();
const rows = [
  ['Rings around the veins', String(counts.rings.value)],
  ['Points', String(counts.points.value)],
  ['Recorded strength by wall thickness', `${counts.strengthMin.value}–${counts.strengthMax.value}; ${counts.nearFoodPipe.value}`],
  ['Extra targets', `${counts.extraTargets.value} · ${counts.extraTargetsLabel.value}`],
  ['Planned time', `${counts.plannedTime.value} ${counts.plannedTime.unit}`]
];
function verify(b, a) {
  assert.equal(b.stamp, 'a4efccd78f5086fb812baced19665ad6427a47b5');
  assert.equal(a.stamp, '69b5a56272c89924fffd8173258a1b68617176f9');
  assert.equal(b.mode, 'base'); assert.equal(a.mode, 'child');
  assert.deepEqual(b.path, a.path);
  for (const visit of [b, a]) {
    assert.deepEqual(visit.samples.map(s => `${s.caseId}:${s.code}`).sort(), expected);
    for (const s of visit.samples) {
      const screen = cfg.screens.find(v => v.code === s.code);
      const owner = cfg.cases.list.find(p => p.id === s.caseId);
      assert.equal(s.path, cfg.routes.app + screen.pattern.replace('{case}', owner.slug));
      assert.ok(visit.path.some(step => step.href === s.path), 'sample must occur on the actual trip');
    }
  }
  for (const [i, x] of b.samples.entries()) {
    const y = a.samples[i];
    assert.deepEqual(x.graphics, []);
    assert.deepEqual({...x, graphics:[]}, {...y, graphics:[]}, 'record changed outside the schematic');
    if (y.caseId !== patient('calloway').id || y.code !== 'PL-7') assert.deepEqual(y.graphics, []);
  }
  const target = a.samples.find(s => s.caseId === patient('calloway').id && s.code === 'PL-7');
  assert.deepEqual(target.rows, rows); assert.deepEqual(target.notes, [note]);
  assert.deepEqual(target.actions, []); assert.match(target.caption, /stand-in$/);
  const n = counts.rings.value;
  assert.deepEqual(target.graphics, [{inPanel:true, inHeart:false, text:caption, caption,
    children:['FIGCAPTION','SVG'], svg:[{name:`${n} ring outline${n === 1 ? '' : 's'}`,
    role:'img', viewBox:'0 0 100 100', tags:['SVG', ...Array(n).fill('CIRCLE')]}]}]);
  const m = a.samples.find(s => s.caseId === patient('ilves').id && s.code === 'PO-3');
  assert.deepEqual(m.rows, cfg.cases.ilves.checks.map(v => [`${v.atMonths} months`, v.text.split(', ').slice(1).join(', ')]));
  assert.deepEqual(m.list, [{attrs:{}, children:m.rows.map(() => ({tag:'DIV', attrs:{}, childTags:['DT','DD']}))}]);
}
verify(before, after);
const corruptions = [
  ['relocate to heart', a => { a.samples[0].graphics[0].inHeart = true; }],
  ['invent a third ring', a => { a.samples[0].graphics[0].svg[0].tags.push('CIRCLE'); }],
  ['lose provenance', a => { a.samples[0].notes = []; }],
  ['attach to another case', a => { a.samples.at(-1).graphics = a.samples[0].graphics; }],
  ['omit last card-only subject', a => { a.samples.pop(); }],
  ['erase the short run', a => { a.samples.find(x => x.caseId === patient('ilves').id && x.code === 'PO-3').rows[2][1] = '0 episodes'; }]
];
for (const [name, change] of corruptions) {
  const damaged = structuredClone(after);
  change(damaged);
  assert.throws(() => verify(before, damaged), {name:'AssertionError'}, `should reject: ${name}`);
}
console.log(JSON.stringify({subject:patient('calloway').id, recordedOutlines:counts.rings.value,
  unchangedPlanRows:rows.length, excludedAddresses:expected.length - 1, allCardOnlyAddresses:cards.flatMap(p => p.screens).length,
  rejectedControls:corruptions.map(([name]) => name), heartPlacement:'not shown', nativeAppearance:'UNKNOWN'}, null, 2));
