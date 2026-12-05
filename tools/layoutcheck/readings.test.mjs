// Runs under `npm test` (Vitest) and under `node --test`. No browser: the readings here are made in the test.
// The seam (readings.mjs): one list, one owner for each clause, every clause bitten both ways by a fixture page, and nothing a
// reading says reaches a cell unless it is whole. With no reading registered the judge does what it did before.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inventory, settle} from './inventory.mjs';
import {fixtures} from './fixtures/index.mjs';
import {fixtureRow, listing} from './listing.mjs';
import {allFixtures, checkReadings, foldParts, judgeReadings, readings} from './readings.mjs';

const here = dirname(fileURLToPath(import.meta.url)), sha = b => createHash('sha256').update(b).digest('hex');
const config = JSON.parse(readFileSync(join(here, '../../config/showcase.json'), 'utf8')), cells = inventory(config);
const known = new Set(cells.flatMap(c => c.clauses.map(k => c.limit + '/' + k.id)));
const red = 'accentColor/red-confined-to-heart', dim = 'light/other-panels-dim';
const page = (name, expect) => ({name, size: 'wide', path: '/colour.html?case=' + name, expect});
const good = (over = {}) => ({name: 'colour', clauses: [red], judge: () => [], fixtures: [page('red-on-heart-wide', {'red-confined-to-heart': 'satisfied'}), page('red-on-glass-wide', {'red-confined-to-heart': 'failed'})], ...over});
const refused = words => e => e instanceof Error && e.message.startsWith('reading refused: ') && e.message.includes(words);

test('the list as committed is held to the inventory, and every fixture page of a pass has its own name', () => {
  assert.equal(checkReadings(readings, known), true);
  const names = allFixtures().map(f => f.name);
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual(allFixtures().slice(0, fixtures.length), fixtures); // the judge's own pages come first, as before
});

test('a reading is refused without a name, a judge, a clause of the inventory, or a clause of its own', () => {
  assert.equal(checkReadings([good()], known), true);
  assert.throws(() => checkReadings([good({name: 'Colour'})], known), refused('a name of lower-case letters and digits'));
  assert.throws(() => checkReadings([good({name: 'co.lour'})], known), refused('a name of lower-case letters and digits'));
  assert.throws(() => checkReadings([good(), good()], known), refused('two readings are named colour'));
  assert.throws(() => checkReadings([good({judge: undefined})], known), refused('has no judge'));
  assert.throws(() => checkReadings([good({visit: 'yes'})], known), refused('visit is not a function'));
  assert.throws(() => checkReadings([good({clauses: []})], known), refused('owns no clause'));
  assert.throws(() => checkReadings([good({clauses: ['accentColor/red-somewhere']})], known), refused('a clause the inventory does not hold'));
  assert.throws(() => checkReadings([good({bands: ['phone']})], known), refused('bands are wide, medium, sheets'));
  const second = good({name: 'colour2', fixtures: [page('a-wide', {'red-confined-to-heart': 'satisfied'}), page('b-wide', {'red-confined-to-heart': 'failed'})]});
  assert.throws(() => checkReadings([good(), second], known), refused(red + ' is owned by colour and by colour2'));
});

test('a reading is refused unless a fixture page bites each of its clauses both ways', () => {
  assert.throws(() => checkReadings([good({fixtures: []})], known), refused('brings no fixture page'));
  assert.throws(() => checkReadings([good({fixtures: [page('red-on-glass-wide', {'red-confined-to-heart': 'failed'})]})], known), refused('no fixture page must be judged satisfied or not applicable for ' + red));
  assert.throws(() => checkReadings([good({fixtures: [page('red-on-heart-wide', {'red-confined-to-heart': 'satisfied'})]})], known), refused('no fixture page must be judged failed for ' + red));
  // unproven on both pages bites neither way
  assert.throws(() => checkReadings([good({fixtures: [page('a-wide', {'red-confined-to-heart': 'unproven'}), page('b-wide', {'red-confined-to-heart': 'failed'})]})], known), refused('satisfied or not applicable'));
  // a second clause with no page of its own
  assert.throws(() => checkReadings([good({clauses: [red, dim]})], known), refused('for ' + dim));
  // a page named as one of the judge's own
  assert.throws(() => checkReadings([good({fixtures: [page(fixtures[0].name, {'red-confined-to-heart': 'satisfied'}), page('b-wide', {'red-confined-to-heart': 'failed'})]})], known), refused('two fixture pages are named ' + fixtures[0].name));
});

const tuple = {id: 'FI-4/wide', screen: 'FI-4', size: 'wide', band: 'wide'}, census = {elements: []};
const ask = (reading, more = {}) => judgeReadings({dir: tmpdir(), record: {files: []}, tuple, config, configText: '', basis: () => null, census, still: null, judged: [], ...more}, [reading]);
const says = (result, more = {}) => () => [{limit: 'accentColor', clause: 'red-confined-to-heart', result, reason: 'red is painted on 0 px outside the heart', facts: {redPx: 0}, ...more}];

test('what a reading says reaches the cell under its own name, and settles it as the judge\'s own word would', async () => {
  const got = await ask(good({judge: says('satisfied')}));
  assert.deepEqual(got, [{limit: 'accentColor', clause: 'red-confined-to-heart', result: 'satisfied', reason: 'red is painted on 0 px outside the heart', facts: {redPx: 0, reading: 'colour'}}]);
  const cell = structuredClone(cells.find(c => c.screen === 'FI-4' && c.size === 'wide' && c.limit === 'accentColor'));
  cell.observations.push(...got);
  assert.equal(settle(cell).clauses.find(k => k.id === 'red-confined-to-heart').status, 'passed');
  assert.equal(cell.status, 'unproven'); // the two other clauses of the limit have no word yet: one clause does not pass the cell
  assert.deepEqual(await ask(good({judge: says('satisfied'), bands: ['medium']})), []); // outside its bands it is not asked
});

test('a clause has one owner on a tuple: a reading that speaks where judge.mjs spoke, or for a clause not its own, stops the run', async () => {
  await assert.rejects(ask(good({judge: says('satisfied')}), {judged: [{limit: 'accentColor', clause: 'red-confined-to-heart', result: 'unproven'}]}), refused('a clause has one owner'));
  await assert.rejects(ask(good({judge: () => [{limit: 'light', clause: 'other-panels-dim', result: 'satisfied', reason: 'x', facts: {}}]})), refused('a clause it does not own: ' + dim));
  await assert.rejects(ask(good({judge: () => [...says('unproven')(), ...says('satisfied')()]})), refused('spoke twice for one clause'));
  await assert.rejects(ask(good({judge: says('passed')})), refused('a result is one of'));
  await assert.rejects(ask(good({judge: says('satisfied', {reason: ' '})})), refused('needs a reason in words'));
  await assert.rejects(ask(good({judge: says('not-applicable')})), refused('not applicable needs a basis'));
  await assert.rejects(ask(good({judge: () => 'satisfied'})), refused('did not return a list'));
});

test('a reading that throws, or whose visit had a fault or was not made, leaves its clauses unproven and never passes them', async () => {
  const boom = await ask(good({judge: () => { throw Error('no such key'); }}));
  assert.deepEqual(boom.map(o => [o.clause, o.result, o.reason]), [['red-confined-to-heart', 'unproven', 'the reading colour threw: no such key']]);
  const visit = async () => ({});
  const none = await ask(good({visit, judge: says('satisfied')}));
  assert.deepEqual(none.map(o => [o.result, o.reason]), [['unproven', 'the visit of the reading colour was not made']]);
  const faulted = await ask(good({visit, judge: says('satisfied')}), {record: {files: [], readings: {colour: {load: {}, files: [], faults: ['Timeout 150000ms exceeded.']}}}});
  assert.deepEqual(faulted.map(o => [o.result, o.reason]), [['unproven', 'the visit of the reading colour had a fault: Timeout 150000ms exceeded.']]);
  const blind = await ask(good({judge: says('satisfied')}), {census: null});
  assert.deepEqual(blind.map(o => o.result), ['unproven']);
});

test('a reading reads its own files back against their digest, and a file altered after the visit stops the run', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-readings-')), bytes = Buffer.from('{"redPx":0}'), name = 'FI-4-wide.colour.pixels.json';
  writeFileSync(join(dir, name), bytes);
  const record = {files: [], readings: {colour: {load: {address: 'http://x/'}, files: [{name, bytes: bytes.length, sha256: sha(bytes)}], faults: []}}};
  const reading = good({visit: async () => ({}), judge: ({read, visit}) => { const said = JSON.parse(read('.pixels.json')); assert.equal(visit.files.length, 1); assert.equal(read('.nothing.json'), null);
    return [{limit: 'accentColor', clause: 'red-confined-to-heart', result: said.redPx === 0 ? 'satisfied' : 'failed', reason: said.redPx + ' px of red outside the heart', facts: said}]; }});
  assert.deepEqual((await ask(reading, {dir, record})).map(o => o.result), ['satisfied']);
  writeFileSync(join(dir, name), Buffer.from('{"redPx":9}'));
  await assert.rejects(ask(reading, {dir, record}), /file changed after it was written: FI-4-wide\.colour\.pixels\.json/);
});

test('a reading with no visit of its own reads the judge\'s saved files for the tuple by their whole name, each against its digest', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-readings-')), f = (name, text) => { const bytes = Buffer.from(text); writeFileSync(join(dir, name), bytes); return {name, bytes: bytes.length, sha256: sha(bytes)}; };
  const record = {id: 'FI-4/wide', files: [f('FI-4-wide.beat.a.png', 'beat'), f('FI-4-wide.png', 'plain picture'), f('FI-4-wide.census.json', '{}')],
    still: {files: [f('FI-4-wide.still.b.png', 'text hidden'), f('FI-4-wide.still.census.json', '{"elements":[]}')]}, reduced: {files: []}};
  const seen = {}, reading = good({judge: ({saved}) => { Object.assign(seen, {picture: String(saved('plain', '.png')), hidden: String(saved('still', '.still.b.png')), census: String(saved('still', '.still.census.json')),
    none: saved('still', '.still.c.png'), notByEnding: saved('plain', '.a.png'), reduced: saved('reduced', '.reduced.beat.json')}); return says('unproven')(); }});
  await ask(reading, {dir, record});
  assert.deepEqual(seen, {picture: 'plain picture', hidden: 'text hidden', census: '{"elements":[]}', none: null, notByEnding: null, reduced: null});
  await assert.rejects(ask(good({judge: ({saved}) => saved('gate', '.png')}), {dir, record}), refused('saved(which, suffix) takes plain, still or reduced'));
  writeFileSync(join(dir, 'FI-4-wide.still.b.png'), 'text shown');
  await assert.rejects(ask(reading, {dir, record}), /file changed after it was written: FI-4-wide\.still\.b\.png/);
});

test('the audit lists the files of a reading\'s visit, for a fixture page and for a screen, and misses none', () => {
  const f = n => ({name: n, bytes: 3, sha256: 'x'}), visitOf = n => ({load: {address: 'http://x/'}, files: [f(n)], faults: []});
  const record = {files: [f('fixture-a-wide.png')], still: visitOf('fixture-a-wide.still.b.png'), reduced: visitOf('fixture-a-wide.reduced.beat.json'), readings: {colour: visitOf('fixture-a-wide.colour.pixels.json')}};
  const row = fixtureRow({name: 'a-wide', size: 'wide', expect: {}}, record, []);
  assert.deepEqual(row.readings, {colour: {address: 'http://x/', files: [f('fixture-a-wide.colour.pixels.json')]}});
  const tupleRow = {files: [f('FI-4-wide.png')], still: {files: []}, reduced: {files: []}, readings: {colour: {files: [f('FI-4-wide.colour.pixels.json')]}}};
  const all = ['fixture-a-wide.png', 'fixture-a-wide.still.b.png', 'fixture-a-wide.reduced.beat.json', 'fixture-a-wide.colour.pixels.json', 'FI-4-wide.png', 'FI-4-wide.colour.pixels.json'];
  assert.deepEqual(listing({selfTest: [row], tuples: [tupleRow]}, all), {filesListed: 6, bytesListed: 18, inTheFolderAndNotListed: [], listedAndNotInTheFolder: [], listedTwice: []});
  assert.deepEqual(listing({selfTest: [row], tuples: [tupleRow]}, all.slice(0, 5)).listedAndNotInTheFolder, ['FI-4-wide.colour.pixels.json']);
  // with no reading registered a row has no such key: the audit keeps the shape it had
  assert.equal('readings' in fixtureRow({name: 'a-wide', size: 'wide', expect: {}}, {files: [], still: null, reduced: null}, []), false);
});

// A PART OF A CLAUSE (the contract given to the author of slices B and D, 5 December 2026, 2:01 AM MT).
const touch = 'smallerScreens/minimum-touch-targets', after = 'controls-after-action', T = 'minimum-touch-targets';
const partPage = (name, result, says) => ({name, size: 'phone', path: '/action.html?case=' + name, expect: {[T]: result}, ...(says ? {says: {[T]: says}} : {})});
const partPages = [partPage('opened-control-56', 'satisfied'), partPage('opened-control-30', 'failed', 'after it is opened')];
const parted = (over = {}) => ({name: 'action', clauses: [], parts: [{clause: touch, part: after}], judge: () => [], fixtures: partPages, ...over});
const partSays = (result, more = {}) => () => [{limit: 'smallerScreens', clause: T, part: after, result, reason: '3 controls measured after they were opened', facts: {controls: 3}, ...more}];
const theirs = (result, facts = {}) => ({limit: 'smallerScreens', clause: T, result, reason: 'every control on arrival measures 44 px or more', facts});
const other = {limit: 'count', clause: 'main-and-supporting-caps', result: 'satisfied', reason: '1 main and 1 supporting', facts: {}};
const phone = {id: 'FI-4/phone', screen: 'FI-4', size: 'phone', band: 'sheets'};

test('a part of a clause is named, held by one reading, kept out of every whole clause, and bitten both ways', () => {
  assert.equal(checkReadings([parted()], known), true);
  assert.equal(checkReadings([parted(), good()], known), true);
  assert.throws(() => checkReadings([parted({parts: []})], known), refused('parts is a list'));
  assert.throws(() => checkReadings([parted({parts: undefined})], known), refused('owns no clause'));
  assert.throws(() => checkReadings([parted({parts: [{clause: touch, part: 'After Action'}]})], known), refused('lower-case letters, digits and hyphens'));
  assert.throws(() => checkReadings([parted({parts: [{clause: 'smallerScreens/somewhere', part: after}]})], known), refused('a part of a clause the inventory does not hold'));
  assert.throws(() => checkReadings([parted(), parted({name: 'action2', fixtures: [partPage('a-phone', 'satisfied'), partPage('b-phone', 'failed', 'x')]})], known), refused(touch + ' part ' + after + ' is held by action and by action2'));
  // two readings may hold different parts of one clause
  assert.equal(checkReadings([parted(), parted({name: 'action2', parts: [{clause: touch, part: 'controls-in-sheets'}], fixtures: [partPage('a-phone', 'satisfied'), partPage('b-phone', 'failed', 'x')]})], known), true);
  // a clause is whole in one reading's hands or in parts, never both: in one reading, and across two
  assert.throws(() => checkReadings([parted({clauses: [touch]})], known), refused(touch + ' is owned whole by action and held in part by action'));
  assert.throws(() => checkReadings([parted(), {name: 'whole', clauses: [touch], judge: () => [], fixtures: [partPage('a-phone', 'satisfied'), partPage('b-phone', 'failed')]}], known), refused('is owned whole by whole and held in part by action'));
  // its pages: the whole clause satisfied on one, and failed on another with words held by says
  assert.throws(() => checkReadings([parted({fixtures: [partPages[1]]})], known), refused('no fixture page must be judged satisfied for ' + touch));
  assert.throws(() => checkReadings([parted({fixtures: [partPages[0], partPage('opened-control-30', 'failed')]})], known), refused('with words held by says, for its part ' + after));
  assert.throws(() => checkReadings([parted({fixtures: [partPage('n', 'not-applicable'), partPages[1]]})], known), refused('no fixture page must be judged satisfied for ' + touch));
});

test('a reading speaks for its part where judge.mjs spoke, is given what judge.mjs said to read, and is refused outside its part', async () => {
  const judged = [theirs('unproven', {open: [after]})];
  assert.deepEqual(await ask(parted({judge: partSays('satisfied')}), {judged, tuple: phone}),
    [{limit: 'smallerScreens', clause: T, part: after, result: 'satisfied', reason: '3 controls measured after they were opened', facts: {controls: 3, reading: 'action'}}]);
  let seen = null;
  await ask(parted({judge: ({judged}) => { seen = judged; judged[0].result = 'satisfied'; return []; }}), {judged, tuple: phone});
  assert.deepEqual(seen[0].facts, {open: [after]}); assert.equal(judged[0].result, 'unproven'); // a copy: the reading cannot change judge.mjs's word
  await assert.rejects(ask(parted({judge: partSays('satisfied', {part: 'dots'})}), {judged}), refused('a part it does not hold: ' + touch + ' part "dots"'));
  await assert.rejects(ask(parted({judge: partSays('not-applicable')}), {judged}), refused('a part is satisfied, failed, unproven'));
  await assert.rejects(ask(parted({judge: partSays('satisfied', {reason: ''})}), {judged}), refused('needs a reason in words'));
  await assert.rejects(ask(parted({judge: () => [...partSays('unproven')(), ...partSays('satisfied')()]}), {judged}), refused('spoke twice for one part'));
  // the whole clause is not its own: without the part's name it is refused as before
  await assert.rejects(ask(parted({judge: () => [theirs('satisfied')]}), {judged}), refused('a clause it does not own: ' + touch));
  // a reading that throws leaves its part unproven
  const threw = await ask(parted({judge: () => { throw Error('boom'); }}), {judged});
  assert.equal(threw.length, 1); assert.equal(threw[0].part, after); assert.equal(threw[0].result, 'unproven'); assert.match(threw[0].reason, /threw: boom/);
});

test('parts are folded into judge.mjs\'s one observation: any failure fails, and it passes only when judge.mjs names exactly the open parts and each comes back satisfied', () => {
  const part = (result, name = after, reading = 'action') => ({limit: 'smallerScreens', clause: T, part: name, result, reason: 'measured after opening', facts: {reading}});
  const one = (judged, more) => { const got = foldParts(judged, more).filter(o => o.clause === T); assert.equal(got.length, 1); assert.equal('part' in got[0], false); return got[0]; };
  const settled = obs => { const cell = structuredClone(cells.find(c => c.screen === 'FI-4' && c.size === 'phone' && c.limit === 'smallerScreens')); cell.observations.push(...obs.filter(o => o.limit === 'smallerScreens')); return settle(cell).clauses.find(k => k.id === T).status; };
  // nothing to fold: the list is what it was, in order
  assert.deepEqual(foldParts([other, theirs('satisfied')], []), [other, theirs('satisfied')]);
  // judge.mjs open on exactly this part, the part satisfied: the clause is satisfied, once, with both reasons; other clauses untouched and in place
  const ok = foldParts([other, theirs('unproven', {open: [after]})], [part('satisfied')]);
  assert.equal(ok.length, 2); assert.deepEqual(ok[0], other); assert.equal(ok[1].result, 'satisfied');
  assert.match(ok[1].reason, /every control on arrival.*part controls-after-action \(reading action\): measured after opening/);
  assert.equal(ok[1].facts.judge[0].result, 'unproven'); assert.equal(ok[1].facts.parts[0].result, 'satisfied'); assert.equal(settled(ok), 'passed');
  // the part failed: failed whatever judge.mjs said, with the part named
  for (const j of [theirs('unproven', {open: [after]}), theirs('satisfied'), theirs('unproven')]) { const o = one([j], [part('failed')]); assert.equal(o.result, 'failed'); assert.match(o.reason, /^part controls-after-action \(reading action\)/); }
  // judge.mjs failed: failed though the part is satisfied, and both failures are told when both fail
  assert.equal(one([theirs('failed', {open: [after]})], [part('satisfied')]).result, 'failed');
  assert.match(one([theirs('failed')], [part('failed')]).reason, /every control on arrival.*; part controls-after-action/);
  // the part unproven: unproven
  assert.equal(one([theirs('unproven', {open: [after]})], [part('unproven')]).result, 'unproven');
  // judge.mjs unproven and names no part open: a satisfied part cannot pass the clause
  assert.equal(one([theirs('unproven')], [part('satisfied')]).result, 'unproven');
  assert.equal(one([theirs('unproven', {open: []})], [part('satisfied')]).result, 'unproven');
  // judge.mjs names two parts open and one comes back: unproven; both back satisfied: satisfied; one of them failed: failed
  const two = theirs('unproven', {open: [after, 'controls-in-sheets']});
  assert.match(one([two], [part('satisfied')]).reason, /part controls-in-sheets was not returned/); assert.equal(one([two], [part('satisfied')]).result, 'unproven');
  assert.equal(one([two], [part('satisfied'), part('satisfied', 'controls-in-sheets', 'sheets')]).result, 'satisfied');
  assert.equal(one([two], [part('satisfied'), part('failed', 'controls-in-sheets', 'sheets')]).result, 'failed');
  // a part comes back that judge.mjs does not name open: unproven
  assert.match(one([theirs('unproven', {open: [after]})], [part('satisfied'), part('satisfied', 'controls-in-sheets', 'sheets')]).reason, /part controls-in-sheets is not one judge\.mjs names open/);
  // judge.mjs said satisfied or not applicable of the whole clause, and a part of it came back: it cannot have seen the part, so nothing is passed
  assert.equal(one([theirs('satisfied')], [part('satisfied')]).result, 'unproven');
  assert.equal(one([{...theirs('not-applicable'), basis: {file: 'kit/x.md', line: 1}}], [part('satisfied')]).result, 'unproven');
  // judge.mjs silent: a part can fail the clause and cannot pass it
  assert.equal(one([other], [part('satisfied')]).result, 'unproven'); assert.equal(settled(foldParts([other], [part('satisfied')])), 'unproven');
  assert.equal(one([other], [part('failed')]).result, 'failed'); assert.equal(settled(foldParts([other], [part('failed')])), 'failed');
  // judge.mjs said two things of the clause: failed if one failed, else unproven
  assert.equal(one([theirs('unproven', {open: [after]}), theirs('unproven', {open: [after]})], [part('satisfied')]).result, 'unproven');
  assert.equal(one([theirs('unproven', {open: [after]}), theirs('failed')], [part('satisfied')]).result, 'failed');
  // a reading's whole clause beside the parts goes through as it is, after judge.mjs's
  const whole = {limit: 'accentColor', clause: 'red-confined-to-heart', result: 'satisfied', reason: 'x', facts: {reading: 'colour'}};
  assert.deepEqual(foldParts([other], [whole]), [other, whole]);
  assert.deepEqual(foldParts([theirs('unproven', {open: [after]})], [whole, part('satisfied')]).map(o => o.clause + ' ' + o.result), [T + ' satisfied', 'red-confined-to-heart satisfied']);
});
