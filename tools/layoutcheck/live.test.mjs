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
import {fixtures, fixtureDir, unsaid} from './fixtures/index.mjs';
import {serve} from './serve.mjs';
import {browserPath, launch, reducedVisit, stillVisit, visit} from './visit.mjs';

const configText = readFileSync(join(root, 'config/showcase.json'), 'utf8'), config = JSON.parse(configText);
const bandOf = w => w >= config.layout.breakpoints.wide ? 'wide' : w >= config.layout.breakpoints.medium ? 'medium' : 'sheets';
const have = existsSync(browserPath());
const asked = process.env.LAYOUTCHECK_LIVE_FIXTURES === '1';
const skip = !asked ? 'not asked for: set LAYOUTCHECK_LIVE_FIXTURES=1; every pass of the judge begins with the fixture pages and records them in audit.json' : have ? false : 'no browser at ' + browserPath();

test('every fixture page is judged as written, in a real browser', {skip, timeout: 1200000}, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-fixtures-')), browser = await launch(), fx = await serve(fixtureDir), wrong = [];
  try {
    for (const f of fixtures) {
      const size = config.layout.sizes[f.size], tuple = {id: 'fixture/' + f.name, screen: 'FX-1', size: f.size, path: f.path, ...size, band: bandOf(size.width)};
      const at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000};
      const record = await visit(browser, at); record.still = await stillVisit(browser, at); record.reduced = await reducedVisit(browser, at);
      const got = await judgeFromDisk({dir, record, tuple, config, configText, basis: quoteFinder(root)});
      for (const [clause, want] of Object.entries(f.expect)) {
        const seen = got.observations.filter(o => o.clause === clause);
        if (seen.length !== 1 || seen[0].result !== want) wrong.push(f.name + ' ' + clause + ': wanted ' + want + ', got ' + (seen.map(o => o.result + ' (' + o.reason + ')').join(' | ') || 'nothing'));
      }
      for (const u of unsaid(f, got.observations)) wrong.push(f.name + ' ' + u.clause + ': wanted a ' + u.want + ', got ' + (u.got.join(' | ') || 'nothing'));
    }
  } finally { await browser.close(); await fx.close(); }
  assert.deepEqual(wrong, []);
});

test('a saved file that is altered after the visit is refused', {skip, timeout: 120000}, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-tamper-')), browser = await launch(), fx = await serve(fixtureDir);
  try {
    const f = fixtures[0], size = config.layout.sizes[f.size], tuple = {id: 'fixture/' + f.name, screen: 'FX-1', size: f.size, path: f.path, ...size, band: bandOf(size.width)};
    const at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000};
    const record = await visit(browser, at); record.still = await stillVisit(browser, at); record.reduced = await reducedVisit(browser, at);
    const file = join(dir, record.files.find(x => x.name.endsWith('.census.json')).name);
    writeFileSync(file, readFileSync(file, 'utf8').replace('"main"', '"chrome"'));
    await assert.rejects(judgeFromDisk({dir, record, tuple, config, configText, basis: quoteFinder(root)}), /file changed after it was written/);
    const picture = join(dir, record.still.files.find(x => x.name.endsWith('.still.b.png')).name);
    writeFileSync(file, readFileSync(file, 'utf8').replace('"chrome"', '"main"')); // put the census back as it was
    writeFileSync(picture, readFileSync(join(dir, record.still.files.find(x => x.name.endsWith('.still.a1.png')).name)));
    await assert.rejects(judgeFromDisk({dir, record, tuple, config, configText, basis: quoteFinder(root)}), /file changed after it was written/);
  } finally { await browser.close(); await fx.close(); }
});
