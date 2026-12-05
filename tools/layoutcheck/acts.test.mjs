// Runs under `npm test` (Vitest) and under `node --test`.
// The reading "acts" (acts.mjs): the judge acts on the page and reads what the page does.
// The browser test here runs the reading's own fixture pages only, through the judge's three visits and the seam, exactly as
// live.test.mjs runs every page; it is asked for the same way (LAYOUTCHECK_LIVE_FIXTURES=1) and is skipped, and says so, otherwise.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {quoteFinder} from './basis.mjs';
import {root} from './bind.mjs';
import {judgeFromDisk} from './disk.mjs';
import {fixtureDir, unsaid} from './fixtures/index.mjs';
import {actsFixtures} from './fixtures/acts.mjs';
import {inventory} from './inventory.mjs';
import {checkReadings, readings, visitAll} from './readings.mjs';
import {serve} from './serve.mjs';
import {browserPath, launch} from './visit.mjs';

const configText = readFileSync(join(root, 'config/showcase.json'), 'utf8'), config = JSON.parse(configText);
const bandOf = w => w >= config.layout.breakpoints.wide ? 'wide' : w >= config.layout.breakpoints.medium ? 'medium' : 'sheets';
const have = existsSync(browserPath()), asked = process.env.LAYOUTCHECK_LIVE_FIXTURES === '1';
const skip = !asked ? 'not asked for: set LAYOUTCHECK_LIVE_FIXTURES=1' : have ? false : 'no browser at ' + browserPath();
const only = process.env.LAYOUTCHECK_ACTS_ONLY ? process.env.LAYOUTCHECK_ACTS_ONLY.split(',') : null; // a builder's shortcut: names of pages, in part

test('the reading acts is on the list, owns its four clauses, and each is bitten both ways by a page of its own', () => {
  const mine = readings.find(r => r.name === 'acts');
  assert.deepEqual(mine.clauses, ['angles/hover-panel-facing', 'light/other-panels-dim', 'light/pointer-light-on-tissue-and-nearest-glass', 'count/oldest-fold-on-overflow']);
  assert.equal(mine.fixtures, actsFixtures);
  assert.equal(checkReadings([mine], new Set(inventory(config).flatMap(c => c.clauses.map(k => c.limit + '/' + k.id)))), true);
  for (const f of actsFixtures) assert.match(f.path, /^\/acts\.html\?case=[a-z0-9-]+$/);
});

test('every page of the reading acts is judged as written, in a real browser', {skip, timeout: 900000}, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-acts-')), browser = await launch(), fx = await serve(fixtureDir), wrong = [], took = [];
  try {
    for (const f of actsFixtures) {
      if (only && !only.some(n => f.name.includes(n))) continue;
      const size = config.layout.sizes[f.size], tuple = {id: 'fixture/' + f.name, screen: 'FX-1', size: f.size, path: f.path, ...size, band: bandOf(size.width)};
      const at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000};
      const t0 = Date.now(), record = await visitAll(browser, at), own = record.readings.acts;
      took.push(f.name + ' ' + (new Date(own.ended) - new Date(own.started)) + ' ms of ' + (Date.now() - t0));
      const got = await judgeFromDisk({dir, record, tuple, config, configText, basis: quoteFinder(root)});
      for (const [clause, want] of Object.entries(f.expect)) {
        const seen = got.observations.filter(o => o.clause === clause);
        if (seen.length !== 1 || seen[0].result !== want) wrong.push(f.name + ' ' + clause + ': wanted ' + want + ', got ' + (seen.map(o => o.result + ' (' + o.reason + ')').join(' | ') || 'nothing'));
      }
      for (const u of unsaid(f, got.observations)) wrong.push(f.name + ' ' + u.clause + ': wanted a ' + u.want + ', got ' + (u.got.join(' | ') || 'nothing'));
    }
  } finally { await browser.close(); await fx.close(); }
  if (process.env.LAYOUTCHECK_ACTS_TIMES) console.log(took.join('\n'));
  assert.deepEqual(wrong, []);
});
