// npm run layoutcheck: the live judge. It takes no stored result of any kind.
// It needs a clean checkout at HEAD and a built dist, drives a real browser
// over every screen at every size, writes what it saw into a directory that
// did not exist, and judges only those files. See README.md.
import {writeFileSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {bandRule, fixtureTuple, inventory, knownClauses} from './inventory.mjs';
import {distFingerprint, newOutput, root, subject} from './bind.mjs';
import {quoteFinder} from './basis.mjs';
import {judgeFromDisk} from './disk.mjs';
import {serve} from './serve.mjs';
import {launch} from './visit.mjs';
import {fixtureDir, unsaid} from './fixtures/index.mjs';
import {fixtureRow} from './listing.mjs';
import {allFixtures, checkReadings, readings, readingsFor, viewHanded, visitAll} from './readings.mjs';
import {readoutRefusal} from './readout.mjs';
import {unlisted} from './tree.mjs';
import {endOfPass} from './ending.mjs';

const usage = 'npm run layoutcheck -- [--only SCREEN/size[,SCREEN/size...]] [--out NEW_DIRECTORY] [--jobs N] [--json]';

async function pool(items, jobs, work) {
  const out = new Array(items.length); let next = 0;
  await Promise.all(Array.from({length: Math.min(jobs, items.length)}, async () => { while (next < items.length) { const i = next++; out[i] = await work(items[i], i); } }));
  return out;
}

async function main() {
  const {values: v, tokens} = parseArgs({tokens: true, options: {only: {type: 'string'}, out: {type: 'string'}, jobs: {type: 'string'}, json: {type: 'boolean'}, help: {type: 'boolean'}}});
  const names = tokens.filter(t => t.kind === 'option').map(t => t.name);
  if (new Set(names).size !== names.length) throw Error('repeated option');
  if (v.help) { console.log(usage); return 0; }
  const jobs = v.jobs === undefined ? Math.min(4, availableParallelism()) : Number(v.jobs);
  if (!Number.isInteger(jobs) || jobs < 1 || jobs > 16) throw Error('--jobs must be a whole number from 1 to 16');
  const started = new Date(), s = subject(), {config} = s, configText = s.configBytes.toString('utf8');
  // The wide band is read from the width and layout.breakpoints.wideMinHeight together (lead, 5 December 2026, 3:13 AM MT). A subject
  // whose config does not hold the number is refused here (exit 2): the judge does not guess it.
  bandRule(config);
  const cells = inventory(config), tuples = new Map();
  // The readings registered beside the judge (readings.mjs) are held to the inventory before anything is visited: a reading that
  // is not whole refuses the pass (exit 2), it does not colour a verdict.
  checkReadings(readings, knownClauses(cells)); // the clauses of the limits, and the subject's behaviours, which stand beside them (inventory.mjs)
  const fixtures = allFixtures();
  for (const c of cells) if (!tuples.has(c.screen + '/' + c.size)) tuples.set(c.screen + '/' + c.size, {id: c.screen + '/' + c.size, screen: c.screen, size: c.size, path: c.path, width: c.width, height: c.height, band: c.band});
  let chosen = [...tuples.values()];
  if (v.only !== undefined) {
    const ids = v.only.split(',');
    for (const id of ids) if (!tuples.has(id)) throw Error('unknown tuple ' + id + '; write SCREEN/size, for example FI-1/wide');
    if (new Set(ids).size !== ids.length) throw Error('repeated tuple');
    chosen = ids.map(id => tuples.get(id));
  }
  const partial = chosen.length !== tuples.size, dist = join(root, 'dist'), distBefore = distFingerprint(dist);
  const dir = newOutput(v.out ?? join(root, 'out/work/layoutcheck', 'run-' + started.toISOString().replace(/[-:.]/g, '') + '-' + process.pid));
  const basis = quoteFinder(root), browser = await launch(), site = await serve(dist), fx = await serve(fixtureDir);
  const say = t => { if (!v.json) console.log(t); };
  let selfTest, records;
  try {
    // The judge first judges its own small pages in this browser on this machine.
    // A fixture that is not judged as written stops the run: exit 2, no verdict.
    selfTest = [];
    for (const f of fixtures) { // the judge's own pages, then each registered reading's
      const tuple = fixtureTuple(f, config); // one of the config's sizes, or a window of the page's own; the band from the width and the height together
      const at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000, jobs: 1}; // jobs: the judge's own pages are visited one at a time
      const asked = readingsFor(f), record = await visitAll(browser, at, asked); // a reading is asked on the fixture pages that name it, and no other
      // The version guard, on the judge's own pages first: the page that says a version the judge does not know must be refused,
      // and is then not judged; any other page that is refused is not as written.
      const refusal = readoutRefusal(record, f.name);
      if (f.refuses || refusal) {
        const as = f.refuses && refusal?.includes(f.refuses);
        selfTest.push(fixtureRow(f, record, as ? [] : [{clause: 'readout version', want: f.refuses ? 'a refusal that ' + f.refuses : 'no refusal', got: [refusal ?? 'no refusal']}], readings.length ? asked : undefined));
        continue;
      }
      const got = await judgeFromDisk({dir, record, tuple, config, configText, basis, fixtureTokens: f.tokens, asked}); // a fixture's own tokens reach its own view and no other
      const wrong = Object.entries(f.expect).filter(([clause, want]) => !got.observations.some(o => o.clause === clause && o.result === want))
        .map(([clause, want]) => ({clause, want, got: got.observations.filter(o => o.clause === clause).map(o => o.result + ': ' + o.reason)})).concat(unsaid(f, got.observations))
        .concat(unlisted(f, record).map(u => ({clause: 'tree watch', want: 'the view\'s line and lists to hold ' + u.want, got: [u.got]})));
      selfTest.push(fixtureRow(f, record, wrong, readings.length ? asked : undefined));
    }
    const broken = selfTest.filter(t => !t.ok);
    if (broken.length) {
      writeFileSync(join(dir, 'self-test-failed.json'), JSON.stringify(selfTest, null, 1), {flag: 'wx'});
      throw Error('the judge did not judge its own fixtures as written (' + broken.map(b => b.fixture).join(', ') + '); details in ' + join(dir, 'self-test-failed.json'));
    }
    say('Judge self-test: ' + selfTest.length + ' fixture pages judged as written.');
    let done = 0;
    records = await pool(chosen, jobs, async t => {
      const at = viewHanded({origin: site.origin, tuple: t, dir, jobs}), r = await visitAll(browser, at); // the view, and the jobs figure of this pass
      // A readout version the judge does not know ends the pass here: exit 2, no verdict, no audit (readout.mjs).
      const refusal = readoutRefusal(r, t.id); if (refusal) throw Error(refusal);
      if (!v.json && (++done % 10 === 0 || done === chosen.length)) console.log('visited ' + done + ' of ' + chosen.length);
      return r;
    });
  } finally { await browser.close().catch(() => {}); await site.close(); await fx.close(); }
  // The end of the pass (ending.mjs): the judging from disk, the audit, the printed lines and the code this command exits with.
  return endOfPass({dir, chosen, records, config, configText, basis, cells, tuples, selfTest, partial, jobs, started, s, dist, distBefore, version: browser.version(), json: !!v.json});
}

try { process.exitCode = await main(); }
catch (e) { console.error('layoutcheck: ' + e.message + '\n' + usage); process.exitCode = 2; }
