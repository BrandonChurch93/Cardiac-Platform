// Runs under `npm test` (Vitest) and under `node --test`.
// The browser tests need the checker's Chromium; without it they are skipped and say so.
// Neither test runs with the suite: both stay registered and are reported there as skipped (lead, 4 December 2026, 9:11 and
// 9:19 PM MT). The fixture test took 1,152 s as one test on four cores (5 December 2026) and now runs in parts, and every pass of the judge begins with the
// same pages, stops if one is not judged as written, and records them in audit.json under selfTest (one entry for each fixture
// page, with ok: true and wrong empty) and on the line "Judge self-test: N fixture pages judged as written." The gate requires
// that record on the layout line. To run the two here: LAYOUTCHECK_LIVE_FIXTURES=1.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {quoteFinder} from './basis.mjs';
import {root} from './bind.mjs';
import {judgeFromDisk} from './disk.mjs';
import {fixtureTuple} from './inventory.mjs';
import {fixtureDir, unsaid} from './fixtures/index.mjs';
import {FREE_FIRST_LOAD_SAYS, opened} from './reading-kit.mjs';
import {fixtureParts, judgeReadings, readingsFor, visitAll} from './readings.mjs';
import {readoutRefusal} from './readout.mjs';
import {freeFirstLoadOf, readingPart, readingVoid, treeLine, treeLists, unlisted} from './tree.mjs';
import {own} from './one-browser.mjs';
import {serve} from './serve.mjs';
import {browserPath, launch, visit} from './visit.mjs';

const configText = readFileSync(join(root, 'config/showcase.json'), 'utf8'), config = JSON.parse(configText);
const have = existsSync(browserPath()), fixtures = fixtureParts().flatMap(p => p.pages); // the judge's own pages, then each registered reading's
const asked = process.env.LAYOUTCHECK_LIVE_FIXTURES === '1';
// ONE BROWSER AT A TIME (lead, 5 December 2026, 9:17 AM MT; one-browser.mjs). Each test opens its browser through `own` with
// its own signal: a test that times out has its browser closed then, and the next test opens none before that close has ended.
const skip = !asked ? 'not asked for: set LAYOUTCHECK_LIVE_FIXTURES=1; every pass of the judge begins with the fixture pages and records them in audit.json' : have ? false : 'no browser at ' + browserPath();

// IN PARTS (lead, 5 December 2026, 9:36 AM MT: "SPLIT it; the limit is not raised"; readings.mjs, fixtureParts; parts.test.mjs).
// One test for each part of the table, each under the limit the single test had. The parts are cut from the table and from the
// list of registered readings; no page is named here.
for (const part of fixtureParts()) test('every fixture page is judged as written, in a real browser: ' + part.name, {skip, timeout: 1200000}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-fixtures-')), {browser, close} = await own(t.signal, launch), fx = await serve(fixtureDir), wrong = [];
  try {
    for (const f of part.pages) {
      const tuple = fixtureTuple(f, config);
      const at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000};
      const asked = readingsFor(f), record = await visitAll(browser, at, asked); // as the command line's self-test does
      // The version guard, as the command line's self-test asks it: the page that must be refused is, and no other.
      const refusal = readoutRefusal(record, f.name), said = [record.load.readout, record.still.load.readout, record.reduced.load.readout];
      if (f.refuses ? !refusal?.includes(f.refuses) : refusal !== null) wrong.push(f.name + ' readout version: wanted ' + (f.refuses ? 'a refusal that ' + f.refuses : 'no refusal') + ', got ' + (refusal ?? 'no refusal'));
      // What each visit records of the readout: the pages named readout- have one, the others none.
      const word = !f.path.includes('case=readout-') ? 'no readout' : 'version ' + (/case=readout-version-(\d+)/.exec(f.path)?.[1] ?? '1');
      if (said.some(x => x !== word)) wrong.push(f.name + ' readout in the record: wanted ' + word + ' in all three visits, got ' + said.join(' | '));
      if (f.refuses) continue; // refused, so not judged
      const got = await judgeFromDisk({dir, record, tuple, config, configText, basis: quoteFinder(root), fixtureTokens: f.tokens, asked});
      for (const [clause, want] of Object.entries(f.expect)) {
        const seen = got.observations.filter(o => o.clause === clause);
        if (seen.length !== 1 || seen[0].result !== want) wrong.push(f.name + ' ' + clause + ': wanted ' + want + ', got ' + (seen.map(o => o.result + ' (' + o.reason + ')').join(' | ') || 'nothing'));
      }
      for (const u of unsaid(f, got.observations)) wrong.push(f.name + ' ' + u.clause + ': wanted a ' + u.want + ', got ' + (u.got.join(' | ') || 'nothing'));
      for (const u of unlisted(f, record)) wrong.push(f.name + ' tree watch: wanted the view\'s line and lists to hold ' + u.want + ', got ' + u.got);
    }
  } finally { await close(); await fx.close(); }
  assert.deepEqual(wrong, []);
});

test('a saved file that is altered after the visit is refused', {skip, timeout: 120000}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-tamper-')), {browser, close} = await own(t.signal, launch), fx = await serve(fixtureDir);
  try {
    const f = fixtures[0], tuple = fixtureTuple(f, config);
    const at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000};
    const record = await visitAll(browser, at);
    const file = join(dir, record.files.find(x => x.name.endsWith('.census.json')).name);
    writeFileSync(file, readFileSync(file, 'utf8').replace('"main"', '"chrome"'));
    await assert.rejects(judgeFromDisk({dir, record, tuple, config, configText, basis: quoteFinder(root)}), /file changed after it was written/);
    const picture = join(dir, record.still.files.find(x => x.name.endsWith('.still.b.png')).name);
    writeFileSync(file, readFileSync(file, 'utf8').replace('"chrome"', '"main"')); // put the census back as it was
    writeFileSync(picture, readFileSync(join(dir, record.still.files.find(x => x.name.endsWith('.still.a1.png')).name)));
    await assert.rejects(judgeFromDisk({dir, record, tuple, config, configText, basis: quoteFinder(root)}), /file changed after it was written/);
  } finally { await close(); await fx.close(); }
});

// THE CENSUS'S GUARD ON A CARD'S PATH (census.mjs; lead, 5 December 2026, 9:16 PM MT: the guard "STAYS, and it is owed a red of
// its own"). The census resolves a card's address to a path only where the card is an `a` that has an address; for any other
// element marked card the path is null, whatever attribute it carries. The judge fails a card that is not an `a` by its tag
// (judge.mjs, cardOf), so no page of the table turns red when the guard is taken out: this test reads the saved census itself.
// Its page `card-not-a-link-with-an-address` (a `div` marked card with href="/app/case/c-0417/findings/") is this test's own
// and is not in the table of index.mjs. Beside it, the table's `card-is-a-card`, where the path must be the resolved one.
test('the census gives a card\'s path only where the card is an `a` with an address: a `div` marked card that carries an address has none', {skip, timeout: 120000}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-card-path-')), {browser, close} = await own(t.signal, launch), fx = await serve(fixtureDir);
  try {
    const cardOn = async name => {
      const record = await visit(browser, {origin: fx.origin, path: '/page.html?case=' + name, code: 'FX-1', viewport: {width: 1920, height: 1080}, id: 'fixture-' + name, dir, readyMs: 20000});
      const census = JSON.parse(readFileSync(join(dir, record.files.find(x => x.name.endsWith('.census.json')).name), 'utf8')), cards = census.elements.filter(e => e.role === 'card');
      assert.equal(cards.length, 1, name + ': one element marked card'); return {tag: cards[0].tag, ...cards[0].card};
    };
    assert.deepEqual(await cardOn('card-not-a-link-with-an-address'), {tag: 'div', href: '/app/case/c-0417/findings/', path: null, headings: []});
    assert.deepEqual(await cardOn('card-is-a-card'), {tag: 'a', href: '/app/case/c-0417/findings/', path: '/app/case/c-0417/findings/', headings: []});
  } finally { await close(); await fx.close(); }
});

// The seam (readings.mjs), in the browser: a reading made here, never registered, visits a fixture page through the judge's own
// opening of a page, saves a file, and reads it back by its digest. Its visit is one more record beside the judge's three.
test('a reading\'s own visit runs after the judge\'s three, under the same guards, and its files are named, listed and read back', {skip, timeout: 120000}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-reading-')), {browser, close} = await own(t.signal, launch), fx = await serve(fixtureDir);
  try {
    const f = fixtures[0], tuple = fixtureTuple(f, config);
    const at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000};
    const reading = {name: 'probe', clauses: ['accentColor/red-confined-to-heart'], fixtures: [],
      visit: (b, where) => opened(b, where, 'probe', async (page, save, {rest}) => { save('.seen.json', Buffer.from(JSON.stringify({screen: await page.evaluate(() => document.querySelector('main').dataset.screen), settled: rest.settled}))); }),
      judge: ({read, census, visit}) => { const said = JSON.parse(read('.seen.json'));
        return [{limit: 'accentColor', clause: 'red-confined-to-heart', result: 'unproven', reason: 'the page says ' + said.screen + '; the census holds ' + (census.elements.length > 0 ? 'elements' : 'nothing'), facts: {...said, files: visit.files.map(x => x.name)}}]; }};
    // a reading that this page does not name is not asked: no visit of it is made here. One that the page names is.
    const elsewhere = {name: 'elsewhere', clauses: ['light/other-panels-dim'], fixtures: [], judge: () => [], visit: () => { throw Error('visited a page that does not name it'); }};
    const named = {...reading, fixtures: [f]};
    assert.deepEqual(readingsFor(f, [elsewhere, named]), [named]);
    const record = await visitAll(browser, at, readingsFor(f, [elsewhere, named])), own = record.readings.probe;
    assert.deepEqual(Object.keys(record.readings), ['probe']);
    assert.deepEqual(own.faults, []); assert.equal(own.load.http, 200); assert.deepEqual(own.load.outsideRequests, []);
    assert.deepEqual(own.files.map(x => x.name), ['fixture-' + f.name + '.probe.seen.json']);
    assert.equal(record.files.length > 0 && record.still.files.length > 0 && record.reduced.files.length > 0, true); // the judge's three were made as before
    const census = JSON.parse(readFileSync(join(dir, record.files.find(x => x.name.endsWith('.census.json')).name), 'utf8'));
    const ask = () => judgeReadings({dir, record, tuple, config, configText, basis: quoteFinder(root), census, still: null, judged: []}, [reading]);
    assert.deepEqual(await ask(), [{limit: 'accentColor', clause: 'red-confined-to-heart', result: 'unproven', reason: 'the page says FX-1; the census holds elements',
      facts: {screen: 'FX-1', settled: true, files: ['fixture-' + f.name + '.probe.seen.json'], reading: 'probe'}}]);
    writeFileSync(join(dir, own.files[0].name), '{"screen":"FI-4","settled":true}');
    await assert.rejects(ask(), /file changed after it was written/);
    // a visit that names a file as another visit's is refused: every file of a reading carries the reading's name
    const thief = {...reading, name: 'thief', visit: async (b, where) => ({...await opened(b, where, 'thief', async () => {}), files: [{name: 'fixture-' + f.name + '.png', bytes: 1, sha256: 'x'}]})};
    await assert.rejects(visitAll(browser, {...at, dir: mkdtempSync(join(tmpdir(), 'layout-reading-'))}, [thief]), /a file of its visit is not named/);
    // a save that would write over a file is refused by the file system, and the visit then carries the fault
    const twice = {...reading, name: 'twice', visit: (b, where) => opened(b, where, 'twice', async (page, save) => { save('.a.json', Buffer.from('1')); save('.a.json', Buffer.from('2')); })};
    const again = await visitAll(browser, {...at, dir: mkdtempSync(join(tmpdir(), 'layout-reading-'))}, [twice]);
    assert.equal(again.readings.twice.faults.length, 1); assert.match(again.readings.twice.faults[0], /EEXIST/);
  } finally { await close(); await fx.close(); }
});

// The watch round a reading's work (tree.mjs, workWatch; reading-kit.mjs, opened), in the browser. No reading is registered, so
// these pages are pressed by a reading made here. Each line of the README's rule is shown on a page that keeps it and on one
// that breaks it. The pages are fixtures/page.html's cases whose names begin act-.
test('the watch round a reading\'s work: what a press changes is the press\'s own, and anything outside an act voids that reading', {skip, timeout: 240000}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-acts-')), {browser, close} = await own(t.signal, launch), fx = await serve(fixtureDir); let n = 0;
  try {
    const at = name => ({origin: fx.origin, path: '/page.html?case=' + name, code: 'FX-1', viewport: {width: 1280, height: 800}, id: 'fixture-' + name + '-' + (++n), dir, readyMs: 20000});
    const button = page => page.locator('main .panel button').first().click(), link = page => page.locator('main a.btn').first().click();
    const go = (name, work) => opened(browser, at(name), 'probe', work), steps = x => x.load.tree.work.steps;
    const clean = x => { assert.deepEqual(x.faults, []); return x; };

    // The press's effects come 120 ms and 220 ms after it: both are the press's own, because the quiet is counted from the press.
    let got; const opens = clean(await go('act-opens', async (page, save, {act}) => { got = await act('press the button', button); await page.waitForTimeout(500); }));
    assert.deepEqual({changes: got.changes, replacedTheDocument: got.replacedTheDocument, quiet: got.quiet.quiet}, {changes: 2, replacedTheDocument: false, quiet: true});
    assert.equal(readingVoid(opens), null, JSON.stringify(readingVoid(opens)));
    assert.deepEqual(steps(opens).map(s => [s.kind, s.name, s.changes, s.first.map(r => r.kind + ' ' + r.what + ' in ' + r.where)]), [['act', 'press the button', 2, ['element put in span in body', 'element put in span in body']]]);
    // the reading's part of the view's line, which goes on with the level's words for the document it read on (level.test.mjs)
    const line = treeLine('x', {load: {}, still: null, reduced: null, readings: {probe: opens}});
    assert.equal(line.endsWith(' | reading probe: 1 act(s) (press the button: 2 counted change(s)); no counted change outside them; the first load: level named, no readout'), true, line);

    // A gesture longer than the quiet (lead, 5 December 2026, 8:36 AM MT): the pointer comes to rest on the button for 450 ms and
    // then presses, one act. The effects still come 120 ms and 220 ms after the last input, with nothing counted and nothing
    // animating before them: they are the act's own, because the quiet is counted from the moment the gesture's function returned.
    const rested = clean(await go('act-opens', async (page, save, {act}) => { got = await act('rest on the button, then press it', async page => { await page.locator('main .panel button').first().hover(); await page.waitForTimeout(450); await button(page); }); await page.waitForTimeout(500); }));
    assert.equal(got.changes, 2, 'the two effects are inside the act'); assert.equal(readingVoid(rested), null, JSON.stringify(readingVoid(rested)));
    assert.equal(got.quiet.countedFromMs - steps(rested)[0].beganAtMs >= 450, true, got.quiet.countedFromMs + ' against ' + steps(rested)[0].beganAtMs);

    // The same press made by the reading itself, not through the kit: the same two changes are outside every act, and void.
    const byHand = clean(await go('act-opens', async page => { await button(page); await page.waitForTimeout(500); })), v1 = readingVoid(byHand);
    assert.match(v1.sentence, /^the page changed outside the acts of the reading probe: 2 counted change\(s\) after the quiet before the reading and before the end of the reading, the first element put in \(span in body\) \d+ ms after the ready mark$/);
    assert.deepEqual(treeLists([{id: 'x', record: {load: {}, still: null, reduced: null, readings: {probe: byHand}}}]).readingsVoided.map(r => [r.id, r.reading]), [['x', 'probe']]);

    // An effect 900 ms after the press lands after the quiet that follows it: not the press's own, and it voids.
    const late = clean(await go('act-late', async (page, save, {act}) => { got = await act('press the button', button); await page.waitForTimeout(1200); }));
    assert.equal(got.changes, 0);
    assert.match(readingVoid(late).sentence, /^the page changed outside the acts of the reading probe: 1 counted change\(s\) after the act press the button and before the end of the reading, the first element put in \(span in body\) /);

    // A press that begins an animation with an end: the quiet waits for it, and what the page does when it ends is the press's own.
    const moves = clean(await go('act-animates', async (page, save, {act}) => { got = await act('press the button', button); await page.waitForTimeout(300); }));
    assert.deepEqual({changes: got.changes, waitedFor: got.quiet.animations.withAnEnd.waitedFor, names: got.quiet.animations.withAnEnd.names, stillRunning: got.quiet.animations.withAnEnd.stillRunning}, {changes: 1, waitedFor: 1, names: ['fx-act on p'], stillRunning: 0});
    assert.equal(got.quiet.waitedMs >= 650, true, String(got.quiet.waitedMs));
    assert.equal(readingVoid(moves), null, JSON.stringify(readingVoid(moves)));

    // THE END AND THE TELLING (lead, 5 December 2026, 1:37 PM MT). The page's animation says 'finished' 150 ms before its real end,
    // and the element is put in when the page is told of the real end: the wait is held until the judge has heard the finish
    // itself, so the element is the press's own. LIMIT: this page widens the gap by the page's own hand (an own property on that
    // one animation object). It stands in for the browser's gap between an animation's end and the telling, which no one has
    // measured on purpose; the case above (act-animates) is the one that meets the browser's own gap, by chance.
    const toldLate = clean(await go('act-animates-told-late', async (page, save, {act}) => { got = await act('press the button', button); await page.waitForTimeout(300); }));
    assert.deepEqual({changes: got.changes, ...got.quiet.animations.withAnEnd}, {changes: 1, waitedFor: 1, names: ['fx-act-told-late on p'], stillRunning: 0, stillRunningNames: [], endedUntold: {count: 0, names: []}});
    assert.equal(got.quiet.waitedMs >= 650, true, String(got.quiet.waitedMs));
    assert.equal(readingVoid(toldLate), null, JSON.stringify(readingVoid(toldLate)));

    // One that outlasts the quiet's bound voids the reading, with the act's name and the animation's.
    const tooLong = clean(await go('act-animates-too-long', async (page, save, {act}) => { await act('press the button', button); }));
    assert.equal(readingVoid(tooLong).sentence, '1 animation(s) with an end still ran when the 5000 ms the judge waits before a reading ran out (provisional figure; the visit of the reading probe, after the act press the button): fx-act-long on p');

    // A press that goes to another page: the document is replaced inside the act, and the waits are taken on the new one.
    let where; const linked = clean(await go('act-link', async (page, save, {act}) => { got = await act('follow the link', link); where = new URL(page.url()).search; }));
    assert.equal(where, '?case=ok'); assert.equal(got.replacedTheDocument, true); assert.equal(got.quiet.quiet && got.quiet.markStands, true);
    assert.equal(readingVoid(linked), null, JSON.stringify(readingVoid(linked)));
    // The same link pressed by hand: the document is replaced outside every act.
    const strayed = clean(await go('act-link', async page => { await link(page); await page.waitForURL(/case=ok/); await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({state: 'attached'}); }));
    assert.equal(readingVoid(strayed).sentence, 'the document was replaced outside the acts and loads of the reading probe, after the quiet before the reading and before the end of the reading');

    // A second load through the kit, then a press on the page it brought.
    let second; const twice = clean(await go('ok', async (page, save, {act, load}) => { second = await load('/page.html?case=act-opens'); got = await act('press the button', button); }));
    assert.equal(second.quiet.quiet, true); assert.equal(got.changes, 2);
    assert.deepEqual(steps(twice).map(s => s.kind + ' ' + (s.name ?? s.what)), ['load the load of /page.html?case=act-opens', 'act press the button']);
    assert.equal(readingVoid(twice), null, JSON.stringify(readingVoid(twice)));

    // A reading that makes no act, on a page that changes by itself: held as the judge's own visits are.
    const still = clean(await go('tree-changes-during', async page => { await page.waitForTimeout(700); }));
    assert.match(readingVoid(still).sentence, /^the page changed outside the acts of the reading probe: [12] counted change\(s\) after the quiet before the reading and before the end of the reading, /);

    // The seam: the void reaches the reading's own clause and no other reading's.
    const record = {files: [], readings: {probe: late, other: opens}}, tuple = {id: 'fixture/act-late', screen: 'FX-1', band: 'medium'};
    const said = (name, clause) => ({name, clauses: [clause], fixtures: [], visit: () => null, judge: () => [{limit: clause.split('/')[0], clause: clause.split('/')[1], result: 'satisfied', reason: 'as it should be', facts: {}}]});
    const out = await judgeReadings({dir, record, tuple, config, configText, basis: quoteFinder(root), census: {elements: []}, still: null, judged: []}, [said('probe', 'accentColor/red-confined-to-heart'), said('other', 'light/other-panels-dim')]);
    assert.deepEqual(out.map(o => o.result), ['unproven', 'satisfied']);
    assert.match(out[0].reason, /^the page changed outside the acts of the reading probe: 1 counted change\(s\) after the act press the button .*\. No reading is taken again yet, so the clause is unproven\. The voided reading said satisfied: as it should be$/);
  } finally { await close(); await fx.close(); }
});

// A FREE FIRST LOAD (lead, 5 December 2026, 9:44 PM MT; reading-kit.mjs, firstAddress; tree.mjs, readingVoid; free.test.mjs), in
// the browser, on this test's own page `readout-version-2-level-free-steps`, which is not in the table of index.mjs. The page
// takes a step when window.__fxStep is called: the canvas's width given another value, a hidden span put in, quality.log one
// entry longer, canvas.pixelRatio 0.75. The call is made outside every act, so to the watch it is the page's own change.
test('a reading\'s free first load: no level in its address, the step and the counted changes not void there, and both void on the held second load', {skip, timeout: 240000}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-free-')), {browser, close} = await own(t.signal, launch), fx = await serve(fixtureDir); let n = 0;
  try {
    const P = 'readout-version-2-level-free-steps', path = '/page.html?case=' + P, loadOf = 'the load of ' + path;
    const at = (p = path) => ({origin: fx.origin, path: p, code: 'FX-1', viewport: {width: 1280, height: 800}, id: 'fixture-' + P + '-' + (++n), dir, readyMs: 20000, jobs: 1});
    const step = async page => { await page.evaluate(() => window.__fxStep()); await page.waitForTimeout(300); }, steps = x => x.load.tree.work.steps;
    const clean = x => { assert.deepEqual(x.faults, []); return x; };
    const STEP = where => new RegExp('^the scene\'s frame-rate fallback took a step during the reading \\(the visit of the reading probe, ' + where.replace(/[?.]/g, '\\$&') + '\\): quality\\.log grew from 0 to 1 entries, canvas\\.pixelRatio went from 1 to 0\\.75$');
    const STRAY = (after, before) => new RegExp('^the page changed outside the acts of the reading probe: 2 counted change\\(s\\) after ' + after.replace(/[?.]/g, '\\$&') + ' and before ' + before.replace(/[?.]/g, '\\$&') + ', the first canvas width changed \\(');

    // Declared: the step falls on the free first load, and the held second load stands.
    let left; const free = clean(await opened(browser, at(), 'probe', async (page, save, {load}) => { await step(page); left = (await load(path)).left; await page.waitForTimeout(300); }, {freeFirstLoad: true}));
    assert.equal(free.load.address, fx.origin + path, 'the address as it was opened, with no level named');
    assert.deepEqual(free.load.level, {word: 'tier', value: 'balanced', inTheAddress: false, freeFirstLoad: true, says: FREE_FIRST_LOAD_SAYS});
    assert.deepEqual(steps(free).map(s => s.kind), ['stray', 'load']); assert.equal(steps(free)[1].address, fx.origin + path + '&tier=balanced', 'the second load names the level');
    const looks = f => [f.atStart.named, f.atStart.held, f.atStart.logLength, f.atEnd.logLength, f.atStart.pixelRatio, f.atEnd.pixelRatio];
    assert.deepEqual(looks(free.load.tree.fallback), [false, false, 0, 1, 1, 0.75]); assert.deepEqual(looks(steps(free)[1].fallback), [true, true, 0, 0, 1, 1]);
    assert.equal(steps(free)[0].changes, 2); assert.deepEqual(steps(free)[0].canvas.map(c => c.kind), ['canvas width changed']);
    assert.deepEqual(left, {changes: 2, words: 0, replaced: false}, 'the counts are handed to the reading');
    assert.equal(readingVoid(free), null, JSON.stringify(readingVoid(free)));
    const held = freeFirstLoadOf(free); assert.equal(held.changes, 2); assert.match(held.step, STEP('the first load')); assert.equal(held.first.kind, 'canvas width changed');
    const line = readingPart('probe', free);
    assert.ok(line.includes('; no counted change outside them but on the free first load; the first load: level not named, quality.held false; quality.log 0 to 1, canvas.pixelRatio 1 to 0.75; ' + loadOf + ': level named, quality.held true; quality.log 0 to 0, canvas.pixelRatio 1 to 1; the free first load (' + FREE_FIRST_LOAD_SAYS + '): 2 counted change(s) outside every act, the first canvas width changed ('), line);
    assert.ok(line.endsWith(', and a change between the level\'s two looks, none of them void by the reading\'s declaration'), line);
    assert.equal(readoutRefusal({readings: {probe: free}}, 'fixture/free'), null, 'an address that names no level is not refused for quality.held false');

    // Declared, and the step falls on the held second load: void in both places, as before.
    const late = clean(await opened(browser, at(), 'probe', async (page, save, {load}) => { await load(path); await step(page); }, {freeFirstLoad: true}));
    const v = readingVoid(late); assert.equal(v.voids.length, 2, JSON.stringify(v));
    assert.match(v.voids[0].sentence, STEP(loadOf)); assert.match(v.voids[1].sentence, STRAY(loadOf, 'the end of the reading'));
    assert.deepEqual(freeFirstLoadOf(late), {changes: 0, first: null, step: null});

    // Not declared: the same step on the first load, at an address that names the level, is void in both places, as before.
    const plain = clean(await opened(browser, at(), 'probe', async page => { await step(page); }));
    assert.equal(plain.load.address, fx.origin + path + '&tier=balanced'); assert.deepEqual(plain.load.level, {word: 'tier', value: 'balanced', inTheAddress: true});
    const w = readingVoid(plain); assert.equal(w.voids.length, 2, JSON.stringify(w));
    assert.match(w.voids[0].sentence, STEP('the first load')); assert.match(w.voids[1].sentence, STRAY('the quiet before the reading', 'the end of the reading'));
    assert.equal(freeFirstLoadOf(plain), null);

    // The declaration is refused, in words, with a path that names a level and with the still address. No page is opened.
    await assert.rejects(opened(browser, at(path + '&tier=balanced'), 'probe', async () => {}, {freeFirstLoad: true}), /a free first load names no level, and this path names one: \/page\.html\?case=readout-version-2-level-free-steps&tier=balanced/);
    await assert.rejects(opened(browser, at(), 'probe', async () => {}, {freeFirstLoad: true, still: 0}), /a free first load is a live one: the still address is not opened with it/);
    // Through the list of visits, the refusal is that reading's fault on the view, in the same words.
    const refused = {name: 'probe', clauses: [], fixtures: [], judge: () => [], visit: (b, where) => opened(b, {...where, id: where.id + '-refused'}, 'probe', async () => {}, {freeFirstLoad: true, still: 0})};
    const record = await visitAll(browser, {...at('/page.html?case=ok'), dir: mkdtempSync(join(tmpdir(), 'layout-free-'))}, [refused]);
    assert.deepEqual(record.readings.probe.faults, ['the visit threw: a free first load is a live one: the still address is not opened with it']);
  } finally { await close(); await fx.close(); }
});

