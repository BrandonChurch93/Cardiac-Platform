// The level named in the address, and the frame-rate fallback held (lead, 5 December 2026, 8:11 AM MT: "The plain and reduced
// addresses carry tier=balanced. The judge refuses a visit whose readout does not state quality.held true, as the version guard
// refuses. It saves canvas.pixelRatio and the length of quality.log at the start and end of every reading; a reading with a step
// inside it is void and named so ... The audit names the word on every view"). The word and the key are the scene builder's
// (STATED, 8:14 AM MT): `?tier=balanced`, `priorbeatReadout().quality.held`. No browser here; live.test.mjs shows the same on
// the fixture pages whose names begin readout-version-2-level-. Runs under `npm test` (Vitest) and under `node --test`.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as R from './readout.mjs';
import {levelSeen, levelWord, readingVoid, settle, treeLine, treeSeen, voidOf, workWatch} from './tree.mjs';
import {restAsk, restWait} from './rest.mjs';
import {afterReading, beforeReading, levelAsk} from './visit.mjs';

const text = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const at = (over = {}) => ({atMs: 905, path: '/app/sign-in/?tier=balanced', named: true, readout: 'said', pixelRatio: 1, logLength: 0, held: true, ...over});
const fb = (start = {}, end = {}) => ({atStart: at(start), atEnd: at({atMs: 1901, ...end})});
// One visit's tree with nothing in it that voids, and the level's two looks.
// rest: the rest reader's two looks (rest.mjs), which every visit holds: one with none is void (lead, 5 December 2026, 11:05 and 11:17 AM MT).
const rested = {atMs: 904, markStands: true, layer: {word: 'none', elements: 1}, readout: 'no readout', version: null, settled: null, atRest: null, reason: null};
const tree = (fallback, end = {}) => ({settled: null, quiet: {watching: true, quiet: true, quietMs: 200, boundMs: 5000, changes: 5, origin: 7, endedAtMs: 900}, atReading: null, rest: {atStart: rested, atEnd: {...rested, atMs: 1901}, boundMs: 15000, backToTheWait: 0},
  reading: {beganAtMs: 900, endedAtMs: 1900}, openAfterReadingMs: 1, fallback,
  end: {watching: true, origin: 7, changes: 5, changesSince: 0, since: [], changesAfterReady: 0, lastChangeAfterReadyMs: null, mark: [{atMs: 100, to: 'up', waits: null}], notCounted: {attributes: 0, characters: 0, hiddenText: 0}, rowsKept: 5, rowsDropped: 0, ...end}});
const record = (plain = tree(fb()), held = tree(fb({named: false}, {named: false})), reduced = tree(fb())) => ({load: {tree: plain}, still: {load: {tree: held}}, reduced: {load: {tree: reduced}}});

test('the word is tier, its value the name of a level in the config, and it is put after the address as the still word is', () => {
  assert.deepEqual(R.LEVEL, {word: 'tier', value: 'balanced'}); assert.ok(Object.isFrozen(R.LEVEL));
  assert.equal(R.levelPath('/app/sign-in/'), '/app/sign-in/?tier=balanced');
  assert.equal(R.levelPath('/page.html?case=ok'), '/page.html?case=ok&tier=balanced');
  const config = JSON.parse(text('../../config/showcase.json'));
  assert.equal(config.perf.tiers.some(t => t.id === R.LEVEL.value), true, 'the value is a level of the config');
});

test('the level takes three keys of the readout through its own taker: canvas.pixelRatio, the length of quality.log, quality.held', () => {
  assert.deepEqual(R.READOUT_TAKES.level, ['canvas.pixelRatio', 'quality.log', 'quality.held']);
  const q = {version: 2, canvas: {backing: [987, 605], pixelRatio: 0.75}, quality: {tier: 'balanced', fallbackStep: 1, log: [{step: 1, kind: 'pixel-ratio', from: 1, to: 0.75}], held: false}, route: {screen: 'x'}};
  assert.deepEqual(R.takeLevel(q), {pixelRatio: 0.75, logLength: 1, held: false});
  assert.deepEqual(R.takeLevel({canvas: {pixelRatio: 1}, quality: {log: [], held: true}}), {pixelRatio: 1, logLength: 0, held: true});
  assert.deepEqual(R.takeLevel({quality: {log: 'x', held: 'yes'}, canvas: {pixelRatio: '1'}}), {pixelRatio: null, logLength: null, held: null}); // a word that is not of its kind is no word
  assert.deepEqual(R.takeLevel({}), {pixelRatio: null, logLength: null, held: null}); assert.deepEqual(R.takeLevel(null), {pixelRatio: null, logLength: null, held: null});
  // It stands alone in the page, and nothing else of the readout leaves with it: the log's entries stay there.
  assert.deepEqual(new Function('return (' + R.takeLevel.toString() + ')(' + JSON.stringify(q) + ')')(), {pixelRatio: 0.75, logLength: 1, held: false});
});

test('the level is looked at in the page: whether the address names it, whether there is a readout, and the three', () => {
  const g = globalThis, keep = {document: g.document, location: g.location};
  const look = (search, host) => { g.document = {getElementById: () => host}; g.location = {pathname: '/app/sign-in/', search};
    try { return levelSeen(R.takeLevel, 'tier', 'balanced'); } finally { g.document = keep.document; g.location = keep.location; } };
  const says = q => ({priorbeatReadout: () => q});
  const one = look('?case=x&tier=balanced', says({canvas: {pixelRatio: 1}, quality: {log: [], held: true}}));
  assert.deepEqual({...one, atMs: 0}, {atMs: 0, path: '/app/sign-in/?case=x&tier=balanced', named: true, readout: 'said', pixelRatio: 1, logLength: 0, held: true}); assert.equal(typeof one.atMs, 'number');
  assert.equal(look('?tier=high', says({})).named, false); assert.equal(look('?studyFrame=0', says({})).named, false);
  assert.deepEqual({...look('?tier=balanced', {}), atMs: 0}, {atMs: 0, path: '/app/sign-in/?tier=balanced', named: true, readout: 'no readout', pixelRatio: null, logLength: null, held: null});
  assert.deepEqual({...look('?tier=balanced', null), atMs: 0}, {atMs: 0, path: '/app/sign-in/?tier=balanced', named: true, readout: 'no readout', pixelRatio: null, logLength: null, held: null});
  const threw = look('?tier=balanced', {priorbeatReadout: () => { throw Error('no'); }});
  assert.deepEqual([threw.readout, threw.held, threw.path], ['the readout threw', null, '/app/sign-in/?tier=balanced']);
});

test('a visit whose address names the level and whose readout does not say quality.held true is refused, as an unknown version is', () => {
  assert.equal(R.readoutRefusal(record(), 'IN-1/wide'), null);
  // No readout: not refused, as ever. Not named (the held visit): not asked of it.
  assert.equal(R.readoutRefusal(record(tree(fb({readout: 'no readout', held: null, pixelRatio: null, logLength: null}, {readout: 'no readout', held: null}))), 'fixture/ok'), null);
  assert.equal(R.readoutRefusal(record(tree(fb()), tree(fb({named: false, held: false}, {named: false, held: false}))), 'IN-1/wide'), null);
  const said = 'cannot judge: the scene\'s readout on IN-1/wide does not say quality.held true at an address that names the level (tier=balanced), ';
  assert.equal(R.readoutRefusal(record(tree(fb({held: false}, {held: false}))), 'IN-1/wide'), said + 'plain visit at /app/sign-in/?tier=balanced, when the reading began: it says false');
  assert.equal(R.readoutRefusal(record(tree(fb({held: null}, {held: null}))), 'IN-1/wide'), said + 'plain visit at /app/sign-in/?tier=balanced, when the reading began: it has no such word');
  assert.equal(R.readoutRefusal(record(tree(fb({}, {held: false}))), 'IN-1/wide'), said + 'plain visit at /app/sign-in/?tier=balanced, when the reading ended: it says false');
  assert.equal(R.readoutRefusal(record(tree(fb()), undefined, tree(fb({held: false}, {held: false}))), 'IN-1/wide'), said + 'reduced visit at /app/sign-in/?tier=balanced, when the reading began: it says false');
  assert.equal(R.readoutRefusal(record(tree(fb({readout: 'the readout threw', held: null}, {}))), 'IN-1/wide'), said + 'plain visit at /app/sign-in/?tier=balanced, when the reading began: the readout threw');
  // A reading's own visit, and a second load it made through the kit.
  const own = {...record(), readings: {acts: {reading: 'acts', load: {tree: {...tree(fb({named: false}, {named: false})), work: {steps: [{kind: 'load', what: 'the load of /app/x/', fallback: fb({held: false, path: '/app/x/?tier=balanced'}, {held: false, path: '/app/x/?tier=balanced'})}]}}}}}};
  assert.equal(R.readoutRefusal(own, 'IN-1/wide'), said + 'the visit of the reading acts, the load of /app/x/ at /app/x/?tier=balanced, when the reading began: it says false');
  // A look saved without its address (a record of 6acebfd or older) is refused in the same words, less the address.
  assert.equal(R.readoutRefusal(record(tree(fb({held: false, path: undefined}, {held: false}))), 'IN-1/wide'), said + 'plain visit, when the reading began: it says false');
  // The version is still asked first.
  assert.match(R.readoutRefusal({...record(tree(fb({held: false}))), load: {readoutVersions: [3], tree: tree(fb({held: false}))}}, 'IN-1/wide'), /says version 3/);
});

test('a reading with a step of the fallback inside it is void, and named so before anything else the visit shows', () => {
  assert.equal(voidOf(record()), null);
  const stepped = voidOf(record(tree(fb({}, {logLength: 1, pixelRatio: 0.75}), {changes: 7, changesSince: 2, since: [{atMs: 1500, afterReadyMs: 1400, kind: 'canvas width changed', what: 'canvas from 987 to 740'}], lastChangeAfterReadyMs: 1400})));
  assert.equal(stepped.sentence, 'the scene\'s frame-rate fallback took a step during the reading (plain visit): quality.log grew from 0 to 1 entries, canvas.pixelRatio went from 1 to 0.75');
  assert.deepEqual(stepped.voids.map(v => v.sentence.split(' (')[0]), ['the scene\'s frame-rate fallback took a step during the reading', 'the page changed during the reading']);
  assert.match(stepped.voids[1].sentence, /canvas from 987 to 740\) 1400 ms after the ready mark, and 1 more change\(s\), the last 1400 ms after it; quality\.log grew in this reading: a step of the frame-rate fallback$/);
  // The log grew and nothing else was seen: void all the same.
  assert.equal(voidOf(record(tree(fb({}, {logLength: 2})))).sentence, 'the scene\'s frame-rate fallback took a step during the reading (plain visit): quality.log grew from 0 to 2 entries, canvas.pixelRatio stayed 1');
  // The ratio changed and the log did not grow: void, and said not to be a logged step.
  assert.equal(voidOf(record(tree(fb({}, {pixelRatio: 0.5})))).sentence, 'canvas.pixelRatio went from 1 to 0.5 during the reading (plain visit) and quality.log did not grow (0 entries): not a step the frame-rate fallback logged');
  // On the held and reduced visits too; the first void visit speaks.
  assert.match(voidOf(record(tree(fb()), tree(fb({named: false}, {named: false, logLength: 1})))).sentence, /took a step during the reading \(held visit\)/);
  // A canvas that changed with the log as it was: the void stands, and its line says it was no step.
  const noStep = voidOf(record(tree(fb(), {changes: 7, changesSince: 2, since: [{atMs: 1500, afterReadyMs: 1400, kind: 'canvas width changed', what: 'canvas from 987 to 740'}], lastChangeAfterReadyMs: 1400})));
  assert.match(noStep.sentence, /^the page changed during the reading \(plain visit\): canvas width changed .*; quality\.log did not grow in this reading \(0 entries\): not a step of the frame-rate fallback$/);
  // Where the page has no readout, or the readout does not give the two, nothing is said of a step and nothing voids by it.
  const none = {readout: 'no readout', pixelRatio: null, logLength: null, held: null};
  assert.equal(voidOf(record(tree(fb(none, none)))), null);
  assert.equal(voidOf(record(tree(fb(none, none), {changes: 6, changesSince: 1, since: [{atMs: 1500, afterReadyMs: 1400, kind: 'element put in', what: 'span', where: 'body'}], lastChangeAfterReadyMs: 1400}))).sentence.includes('quality.log'), false);
  // A change that is not the canvas's is not spoken of as a step or not.
  assert.equal(voidOf(record(tree(fb(), {changes: 6, changesSince: 1, since: [{atMs: 1500, afterReadyMs: 1400, kind: 'element put in', what: 'span', where: 'body'}], lastChangeAfterReadyMs: 1400}))).sentence.includes('quality.log'), false);
  // An end that was not looked at (the visit broke off) voids nothing by this.
  assert.equal(voidOf(record(tree({atStart: at(), atEnd: null}))), null);
});

test('a reading\'s own visit is held the same way, document by document, and the sentence names the load', async () => {
  const x = (fallback, steps = []) => ({reading: 'acts', load: {tree: {...tree(fallback), work: {steps}}}});
  assert.equal(readingVoid(x(fb())), null);
  assert.equal(readingVoid(x(fb({}, {logLength: 1, pixelRatio: 0.75}))).sentence, 'the scene\'s frame-rate fallback took a step during the reading (the visit of the reading acts, the first load): quality.log grew from 0 to 1 entries, canvas.pixelRatio went from 1 to 0.75');
  const two = readingVoid(x(fb({named: false}, {named: false}), [{kind: 'load', what: 'the load of /app/x/', settled: null, quiet: {watching: true, quiet: true}, fallback: fb({}, {logLength: 1, pixelRatio: 0.75})}]));
  assert.equal(two.sentence, 'the scene\'s frame-rate fallback took a step during the reading (the visit of the reading acts, the load of /app/x/): quality.log grew from 0 to 1 entries, canvas.pixelRatio went from 1 to 0.75');
  // The kit's books: the level is looked at when a document is left (before a second load, at the end of the work) and just
  // before every press, which may take the document away; a load and a press that brings another document each begin one.
  let n = 5, origin = 7, looks = 0; const quiet = () => ({watching: true, quiet: true, changes: n, origin, endedAtMs: 1000});
  const first = {quiet: quiet(), settled: null, atReading: null, fallback: {atStart: at(), atEnd: null}};
  const see = async () => ({watching: true, origin, changes: n, nowMs: 1000, since: []});
  const wait = async () => ({quiet: quiet(), settled: null, atReading: null, fallback: {atStart: at({logLength: 0}), atEnd: null}});
  const w = workWatch(first, see, wait, async () => at({logLength: ++looks}));
  await w.close('the load of /b'); await w.leave();
  assert.deepEqual(first.fallback.atEnd, at({logLength: 1}));
  const second = await wait(); w.reopen(second, 'the load of /b');
  await w.act('follow the link', async () => { origin = 8; });
  await w.close('the end of the reading'); await w.leave(); await w.leave();
  const steps = w.work.steps;
  assert.deepEqual(steps.map(s => s.kind), ['load', 'act']);
  assert.deepEqual(steps[0].fallback.atEnd, at({logLength: 2}), 'the document a press replaced was looked at just before the press');
  assert.equal(steps[1].replacedTheDocument, true); assert.deepEqual(steps[1].fallback.atEnd, at({logLength: 3})); assert.equal(looks, 3);
  // A press that leaves the document where it is begins no document: the step holds no looks of its own.
  await w.act('press a key', async () => {}); assert.equal('fallback' in w.work.steps[2], false);
});

test('the view\'s line says, for each visit, whether the level was held and what the log and the ratio did', () => {
  assert.equal(levelWord(fb()), 'level named, quality.held true; quality.log 0 to 0, canvas.pixelRatio 1 to 1');
  assert.equal(levelWord(fb({named: false, held: false}, {named: false, held: false, logLength: 1, pixelRatio: 0.75})), 'level not named, quality.held false; quality.log 0 to 1, canvas.pixelRatio 1 to 0.75');
  assert.equal(levelWord({atStart: at({readout: 'no readout', held: null, logLength: null, pixelRatio: null}), atEnd: null}), 'level named, no readout');
  assert.equal(levelWord(fb({held: null, logLength: null, pixelRatio: null}, {held: null, logLength: null, pixelRatio: null})), 'level named, the readout has no quality.held; quality.log unknown, canvas.pixelRatio unknown');
  assert.match(treeLine('IN-1/wide', record()), /plain: [^|]*; level named, quality\.held true; quality\.log 0 to 0, canvas\.pixelRatio 1 to 1 \| held: [^|]*; level not named, quality\.held true; /);
});

test('the three addresses: the plain and the reduced name the level, the held one does not, and a named address that stays is not a changed one', async () => {
  const visit = text('./visit.mjs'), kit = text('./reading-kit.mjs');
  assert.equal(visit.split('const asked = levelPath(path)').length - 1, 2, 'the plain visit and the reduced visit');
  assert.equal(visit.split('page.goto(origin + asked,').length - 1, 2);
  assert.equal(visit.split('level: {...LEVEL, inTheAddress: true}').length - 1, 2); assert.equal(visit.split('level: {...LEVEL, inTheAddress: false}').length - 1, 1);
  assert.ok(visit.includes('address = stillPath(path, frame)'), 'the held address is the still one, with no level named');
  assert.ok(kit.includes('address = still === null ? levelPath(path) : stillPath(path, still)'));
  assert.ok(text('./judge.mjs').includes('l.finalPath !== (l.askedPath ?? tuple.path)'));
  assert.ok(text('./disk.mjs').includes('l.finalPath !== (l.askedPath ?? tuple.path)'));
});

test('the command line and the audit name the word', () => {
  const ending = text('./ending.mjs'); // the pass's end, which cli.mjs calls
  assert.ok(ending.includes('level: {...LEVEL, says: levelSays}'));
  assert.ok(ending.includes("print('Level: ' + levelSays)"));
  assert.equal(R.levelSays, 'the plain and reduced visits open the screen\'s address with its level named, tier=balanced; the held visit names none; a visit that names it is refused unless the readout says quality.held true');
  const readme = text('./README.md');
  for (const words of ['tier=balanced', 'quality.held', 'took a step during the reading']) assert.equal(readme.includes(words), true, words);
});

test('the three pages of the level are cases the fixture page knows, and are on the list', async () => {
  const page = text('./fixtures/page.html'), {fixtures} = await import('./fixtures/index.mjs');
  for (const name of ['readout-version-2-level-held', 'readout-version-2-level-not-held', 'readout-version-2-level-steps']) {
    assert.equal(page.includes("'" + name + "': () => {}"), true, 'the page knows the case ' + name);
    assert.equal(fixtures.filter(f => f.path === '/page.html?case=' + name).length, 1, name + ' is on the list once');
  }
});

// THE LOOK ITSELF, in the visit (lead, 5 December 2026, 9:36 AM MT: "Which test, by file and title, fails when the level's look is
// taken out of the judge? If none does, that test is owed"). No browser: a page that answers what the visit asks of it and
// keeps the order of the askings. With either look taken out of visit.mjs this test fails; before it, only live.test.mjs's
// fixture test could, through the fixture pages whose names begin readout-version-2-level-.
test('the visit looks at the level once when the reading begins and once when it ends, and both answers stand in its record', async () => {
  const asked = []; let looks = 0;
  const page = {evaluate: async what => {
    if (what === levelAsk) { asked.push('level'); return at({logLength: looks++}); }
    if (what === settle) { asked.push('quiet'); return {watching: true, quiet: true, markStands: true, endedAtMs: 900}; }
    if (what === treeSeen) { asked.push('tree'); return {watching: true, nowMs: 1902, since: []}; }
    // The rest reader's wait and its look (rest.mjs), which the visit asks before and after the level's: a page with no readout and the layer's word none.
    const rest = {atMs: 900, markStands: true, layer: {word: 'none', elements: 1}, readout: 'no readout', version: null, settled: null, atRest: null, reason: null};
    if (typeof what === 'string' && what.startsWith('(' + restWait.toString())) { asked.push('rest wait'); return {...rest, asked: 1, waitedMs: 0, missing: []}; }
    if (what === restAsk) { asked.push('rest look'); return rest; }
    asked.push('clock'); return 1900;
  }, locator: () => ({waitFor: async () => { throw Error('the mark stood: it is not waited for again'); }})};
  const seen = await beforeReading(page, 1000);
  assert.equal(asked.filter(a => a === 'level').length, 1, 'one look when the reading begins');
  assert.ok(asked.indexOf('level') > asked.indexOf('quiet'), 'and it is taken after the quiet has been had');
  assert.deepEqual(seen.fallback, {atStart: at({logLength: 0}), atEnd: null});
  await afterReading(page, seen);
  assert.deepEqual(asked.slice(-3), ['clock', 'level', 'tree'], 'one look when the reading has ended, before the watch is read');
  assert.equal(asked.filter(a => a === 'level').length, 2);
  assert.deepEqual(seen.fallback, {atStart: at({logLength: 0}), atEnd: at({logLength: 1})});
  // Where the reading's kit has taken the second look already (tree.mjs, workWatch), the visit does not take it again.
  const kit = await beforeReading(page, 1000); kit.fallback.atEnd = at({logLength: 9});
  await afterReading(page, kit);
  assert.equal(asked.filter(a => a === 'level').length, 3); assert.deepEqual(kit.fallback.atEnd, at({logLength: 9}));
});
