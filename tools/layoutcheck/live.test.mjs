// Runs under `npm test` (Vitest) and under `node --test`.
// The browser tests need the checker's Chromium; without it they are skipped and say so.
// Neither test runs with the suite: both stay registered and are reported there as skipped (lead, 4 December 2026, 9:11 and
// 9:19 PM MT). The fixture test takes about eight and a half minutes on four cores, and every pass of the judge begins with the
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
import {opened} from './reading-kit.mjs';
import {allFixtures, judgeReadings, readingsFor, visitAll} from './readings.mjs';
import {readoutRefusal} from './readout.mjs';
import {unlisted} from './tree.mjs';
import {serve} from './serve.mjs';
import {browserPath, launch} from './visit.mjs';

const configText = readFileSync(join(root, 'config/showcase.json'), 'utf8'), config = JSON.parse(configText);
const have = existsSync(browserPath()), fixtures = allFixtures(); // the judge's own pages, then each registered reading's
const asked = process.env.LAYOUTCHECK_LIVE_FIXTURES === '1';
const skip = !asked ? 'not asked for: set LAYOUTCHECK_LIVE_FIXTURES=1; every pass of the judge begins with the fixture pages and records them in audit.json' : have ? false : 'no browser at ' + browserPath();

test('every fixture page is judged as written, in a real browser', {skip, timeout: 1200000}, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-fixtures-')), browser = await launch(), fx = await serve(fixtureDir), wrong = [];
  try {
    for (const f of fixtures) {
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
  } finally { await browser.close(); await fx.close(); }
  assert.deepEqual(wrong, []);
});

test('a saved file that is altered after the visit is refused', {skip, timeout: 120000}, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-tamper-')), browser = await launch(), fx = await serve(fixtureDir);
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
  } finally { await browser.close(); await fx.close(); }
});

// The seam (readings.mjs), in the browser: a reading made here, never registered, visits a fixture page through the judge's own
// opening of a page, saves a file, and reads it back by its digest. Its visit is one more record beside the judge's three.
test('a reading\'s own visit runs after the judge\'s three, under the same guards, and its files are named, listed and read back', {skip, timeout: 120000}, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-reading-')), browser = await launch(), fx = await serve(fixtureDir);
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
  } finally { await browser.close(); await fx.close(); }
});
