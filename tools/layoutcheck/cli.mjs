// npm run layoutcheck: the live judge. It takes no stored result of any kind.
// It needs a clean checkout at HEAD and a built dist, drives a real browser
// over every screen at every size, writes what it saw into a directory that
// did not exist, and judges only those files. See README.md.
import {writeFileSync, readdirSync, statSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {bandRule, behaviourLines, behavioursOf, fixtureTuple, inventory, knownClauses, settle, summarize} from './inventory.mjs';
import {distFingerprint, newOutput, root, sha, subject} from './bind.mjs';
import {quoteFinder} from './basis.mjs';
import {judgeFromDisk} from './disk.mjs';
import {acrossScreens} from './judge.mjs';
import {serve} from './serve.mjs';
import {browserFlags, browserPath, launch} from './visit.mjs';
import {fixtureDir, unsaid} from './fixtures/index.mjs';
import {fixtureRow, listing, verdictOf} from './listing.mjs';
import {allFixtures, checkReadings, readings, readingsFor, visitAll} from './readings.mjs';
import {LEVEL, levelSays, readoutRefusal} from './readout.mjs';
import {QUIET_MS, QUIET_BOUND_MS, quietSays, SETTLED_BOUND_MS, SETTLED_EVERY_MS, settledSays, treeLine, treeLists, unlisted} from './tree.mjs';
import {REST_BOUND_MS, REST_EVERY_MS, restSays} from './rest.mjs';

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
      const at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000};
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
      const at = {origin: site.origin, path: t.path, code: t.screen, viewport: t, id: t.id, dir}, r = await visitAll(browser, at);
      // A readout version the judge does not know ends the pass here: exit 2, no verdict, no audit (readout.mjs).
      const refusal = readoutRefusal(r, t.id); if (refusal) throw Error(refusal);
      if (!v.json && (++done % 10 === 0 || done === chosen.length)) console.log('visited ' + done + ' of ' + chosen.length);
      return r;
    });
  } finally { await browser.close().catch(() => {}); await site.close(); await fx.close(); }
  const version = browser.version(), tupleRows = [];
  const judged = [];
  for (const [n, t] of chosen.entries()) judged.push({tuple: t, ...await judgeFromDisk({dir, record: records[n], tuple: t, config, configText, basis})});
  // What is judged across the screens of one size (the content edges of the top and the bottom line), among the tuples of this run.
  const across = acrossScreens(judged);
  // What was said of the subject's behaviours goes to a list of its own (inventory.mjs): it reaches no cell and no count of the cells.
  const behaved = behavioursOf(judged);
  for (const [n, t] of chosen.entries()) {
    const j = behaved.forCells[n];
    for (const o of j.observations) {
      const cell = cells.find(c => c.screen === t.screen && c.size === t.size && c.limit === o.limit), rule = cell?.clauses.find(c => c.id === o.clause);
      if (!rule) throw Error('observation for an unknown clause ' + o.limit + '/' + o.clause);
      if (rule.when.startsWith('excluded:')) continue; // outside this band or group by the inventory
      cell.observations.push({clause: o.clause, result: o.result, reason: o.reason, facts: o.facts, ...(o.basis ? {basis: o.basis} : {}), address: o.facts?.address ?? records[n].load.address});
    }
    tupleRows.push({...t, started: records[n].started, ended: records[n].ended, load: records[n].load, faults: j.faults, files: records[n].files, still: {address: records[n].still.load.address, started: records[n].still.started, ended: records[n].still.ended, load: records[n].still.load, faults: records[n].still.faults, files: records[n].still.files},
      reduced: {address: records[n].reduced.load.address, started: records[n].reduced.started, ended: records[n].reduced.ended, load: records[n].reduced.load, faults: records[n].reduced.faults, files: records[n].reduced.files}, census: j.brief,
      ...(records[n].readings ? {readings: Object.fromEntries(Object.entries(records[n].readings).map(([name, x]) => [name, {address: x.load.address, started: x.started, ended: x.ended, load: x.load, faults: x.faults, files: x.files}]))} : {})});
  }
  cells.forEach(settle);
  const distAfter = distFingerprint(dist), again = subject(), ended = new Date();
  const counts = summarize(cells), faulted = tupleRows.filter(t => t.faults.length).map(t => t.id);
  const bound = distAfter === distBefore && again.commit === s.commit && again.tree === s.tree;
  // Every file in the output folder is named in the audit with its bytes and SHA-256, and every file named is there, once.
  // A mismatch is written into the audit and printed, and the pass is then INCOMPLETE whatever the cells say (see verdictOf).
  const listed = listing({selfTest, tuples: tupleRows}, readdirSync(dir).filter(n => statSync(join(dir, n)).isFile()));
  // The watch on the tree, for the record: the numbers are provisional and say so. A void reading makes the pass INCOMPLETE.
  const watched = chosen.map((t, n) => ({id: t.id, record: records[n]}));
  const treeWatch = {provisional: true, quietMs: QUIET_MS, boundMs: QUIET_BOUND_MS, says: quietSays, settledBoundMs: SETTLED_BOUND_MS, settledEveryMs: SETTLED_EVERY_MS, settledSays, restBoundMs: REST_BOUND_MS, restEveryMs: REST_EVERY_MS, restSays, lines: watched.map(w => treeLine(w.id, w.record)), ...treeLists(watched)};
  const {complete, verdict, asListed} = verdictOf({partial, bound, loadFaults: faulted.length, counts, listed, unstated: treeWatch.unstated.length, readingsUnstated: treeWatch.readingsUnstated.length, readingsVoided: treeWatch.readingsVoided.length, voided: treeWatch.voided.length, behaviours: behaved});
  const clauseCounts = {};
  for (const c of cells) for (const k of c.clauses) { const row = clauseCounts[c.limit + '/' + k.id] ??= {passed: 0, failed: 0, unproven: 0, notApplicable: 0}; row[k.status]++; }
  const report = {schema: 'cardiac-layout-live/1', scope: 'live layout judgement of committed source; not overall Phase 2 acceptance',
    verdict, partial, complete,
    subject: {commit: s.commit, tree: s.tree, configBlob: s.configBlob, configSha256: s.configSha256}, judge: s.judgeFiles,
    dist: {before: distBefore, after: distAfter, unchanged: distAfter === distBefore, note: 'this command does not build; it shows the dist was the same before and after the pass'},
    window: {started: started.toISOString(), ended: ended.toISOString(), seconds: (ended - started) / 1000},
    browser: {path: browserPath(), version, flags: browserFlags, deviceScaleFactor: 1, jobs}, machine: {cores: availableParallelism(), platform: process.platform, node: process.version},
    ...(readings.length ? {readings: readings.map(r => ({name: r.name, clauses: r.clauses, ...(r.parts ? {parts: r.parts} : {}), bands: r.bands ?? ['wide', 'medium', 'sheets'], visit: !!r.visit, fixtures: r.fixtures.length}))} : {}),
    output: dir, selfTest, tuplesExpected: tuples.size, tuplesVisited: chosen.length, tuplesWithFaults: faulted, counts, clauseCounts, acrossScreens: across,
    limits: config.layout.limits, sizes: config.layout.sizes, breakpoints: config.layout.breakpoints, tuples: tupleRows, cells,
    behaviours: {list: behaved.list, views: behaved.views, counts: behaved.counts, failed: behaved.failed, unproven: behaved.unproven, note: behaved.note, rows: behaved.rows},
    // The level named in the address of the plain and the reduced visit (readout.mjs, THE LEVEL); each visit's own is in its load.level.
    level: {...LEVEL, says: levelSays}};
  report.treeWatch = treeWatch;
  // What the pass wrote, for the gate's free-disk figure: every file in the output folder but the audit, then the audit itself.
  const written = readdirSync(dir).map(f => statSync(join(dir, f))).filter(st => st.isFile());
  report.written = {filesBeforeTheAudit: written.length, bytesBeforeTheAudit: written.reduce((n, st) => n + st.size, 0), note: 'the audit file itself is one file more; its bytes are printed at the end of the pass', ...listed, asListed,
    listedIn: 'selfTest[].files, selfTest[].still.files, selfTest[].reduced.files, tuples[].files, tuples[].still.files, tuples[].reduced.files'};
  const auditBytes = Buffer.from(JSON.stringify(report));
  writeFileSync(join(dir, 'audit.json'), auditBytes, {flag: 'wx'});
  if (v.json) console.log(JSON.stringify(report));
  else {
    console.log('Layout, measured live: ' + report.verdict + ' | source ' + s.commit);
    console.log('dist ' + distBefore + (distAfter === distBefore ? ' (unchanged during the pass)' : ' CHANGED DURING THE PASS to ' + distAfter));
    console.log(chosen.length + ' of ' + tuples.size + ' screen/size tuples visited in ' + report.window.seconds.toFixed(1) + ' s with ' + jobs + ' page(s) at a time; ' + faulted.length + ' with load faults.');
    console.log(config.screens.length + ' screens × ' + Object.keys(config.layout.sizes).length + ' sizes × ' + config.layout.limits.length + ' limits = ' + counts.total + ' cells.');
    // The result stands on a line of its own so that a caller can match the whole line.
    console.log(counts.passed + ' passed; ' + counts.failed + ' failed; ' + counts.unproven + ' unproven; ' + counts.notApplicable + ' not applicable.');
    for (const [k, c] of Object.entries(clauseCounts)) if (c.passed || c.failed) console.log('  ' + k + ': ' + c.passed + ' passed, ' + c.failed + ' failed, ' + c.unproven + ' unproven, ' + c.notApplicable + ' outside this size by the inventory or not applicable');
    for (const line of behaviourLines(report.behaviours)) console.log(line);
    if (faulted.length) console.log('Load faults: ' + faulted.join(', '));
    if (!asListed) console.log('Files not as the audit lists them: ' + listed.inTheFolderAndNotListed.length + ' in the folder and not listed, ' + listed.listedAndNotInTheFolder.length + ' listed and not in the folder, ' + listed.listedTwice.length + ' listed twice.');
    if (partial) console.log('PARTIAL RUN, NOT A VERDICT: only the tuples named with --only were visited.');
    // The watch on the tree, as a record (tree.mjs): one line a view, then the views by name. Printed before the two last lines,
    // which stay as they are.
    console.log('Level: ' + levelSays);
    console.log('Tree watch (' + quietSays + '), per view and visit: the ready mark\'s rises and falls in ms of the page\'s own clock, counted changes after the mark, what was seen and not counted, and how long the page stayed open after the reading.');
    for (const line of report.treeWatch.lines) console.log('  ' + line);
    const tw = report.treeWatch;
    console.log('Views whose tree changed after their own ready mark: ' + (tw.changedAfterReady.length ? tw.changedAfterReady.length + ': ' + tw.changedAfterReady.join(', ') : 'none'));
    console.log('Views whose ready mark did other than rise once: ' + (tw.markNotOnceUp.length ? tw.markNotOnceUp.length + ': ' + tw.markNotOnceUp.join(', ') : 'none'));
    console.log('Imgs not complete with a natural size when a reading began: ' + (tw.imgs.length ? tw.imgs.length + ': ' + tw.imgs.map(i => i.id + ' ' + i.visit + ' ' + i.address + ' (' + i.state + ')').join('; ') : 'none'));
    // The wait on frame.settled (now the rest reader's wait, rest.mjs): its bound with the word, the views it ran out on, the views that had none.
    console.log('Wait on the readout before a reading (' + settledSays + '). Views whose readout did not say frame.settled true inside it: '
      + (tw.unsettled.length ? tw.unsettled.length + ': ' + tw.unsettled.map(u => u.id + ' ' + u.visit + ' (tissue.reason ' + (u.reason === null ? 'null' : '"' + u.reason + '"') + ')').join('; ') : 'none'));
    console.log('Views read with the quiet alone (no readout, a readout with no frame.settled, or a readout that threw): ' + (tw.quietAlone.length ? tw.quietAlone.length + ': ' + tw.quietAlone.join(', ') : 'none'));
    // The asking at the reading (visit.mjs, beforeReading): two lists that decide nothing.
    console.log('At the reading (the rest reader\'s look before it, which decides: both are voided below). Views whose readout said frame.settled true and frame.atRest false: ' + (tw.settledNotAtRest.length ? tw.settledNotAtRest.length + ': ' + tw.settledNotAtRest.map(u => u.id + ' ' + u.visit).join('; ') : 'none')
      + '. Views whose readout said frame.settled true in the wait and not at the reading: ' + (tw.notSettledAtReading.length ? tw.notSettledAtReading.length + ': ' + tw.notSettledAtReading.map(u => u.id + ' ' + u.visit + ' (tissue.reason ' + (u.reason === null ? 'null' : '"' + u.reason + '"') + ')').join('; ') : 'none'));
    // Animations with an end in the quiet (tree.mjs, settle): every visit whose bound ran out with one still running. Each is voided below.
    console.log('Visits with an animation with an end still running when the quiet\'s bound of ' + QUIET_BOUND_MS + ' ms ran out (provisional; voided; no animation is excepted): '
      + (tw.animationsOutlastedTheQuiet.length ? tw.animationsOutlastedTheQuiet.length + ': ' + tw.animationsOutlastedTheQuiet.map(u => u.id + ' ' + u.visit + ' ' + u.count + ' (' + u.names.join(', ') + ')').join('; ') : 'none'));
    // The rest reader (rest.mjs): the visits whose look before the reading was not at rest, and those at rest then and not after. Each is voided below.
    console.log('Rest (' + restSays + '). Visits not at rest when the wait\'s bound of ' + REST_BOUND_MS + ' ms ran out (provisional; voided): '
      + (tw.notAtRest.length ? tw.notAtRest.length + ': ' + tw.notAtRest.map(u => u.id + ' ' + u.visit + ' (' + u.missing.join(', ') + ')').join('; ') : 'none')
      + '. Visits at rest when the reading began and not when it ended (voided): ' + (tw.lostRest.length ? tw.lostRest.length + ': ' + tw.lostRest.map(u => u.id + ' ' + u.visit + ' (' + u.lost.join(', ') + ')').join('; ') : 'none'));
    // Unstated: not void and not refused. Every clause read on the view is unproven with the sentence, and the pass is incomplete.
    console.log('Views where the label layer\'s word is unstated, their clauses unproven (not void, not refused; the pass is incomplete): ' + (tw.unstated.length ? tw.unstated.length : 'none'));
    for (const x of tw.unstated) console.log('  ' + x.id + ': ' + x.sentence);
    console.log('Readings\' own visits where the label layer\'s word is unstated, that reading\'s clauses unproven on the view: ' + (tw.readingsUnstated.length ? tw.readingsUnstated.length : 'none'));
    for (const x of tw.readingsUnstated) console.log('  ' + x.id + ', reading ' + x.reading + ': ' + x.sentence);
    console.log('Readings voided, their views unproven: ' + (tw.voided.length ? tw.voided.length : 'none'));
    for (const x of tw.voided) console.log('  ' + x.id + ': ' + x.sentence);
    // The watch round a reading's own work (tree.mjs, readingVoid): a reading's visit that is void leaves that reading's own clauses unproven on the view.
    console.log('Readings\' own visits voided, that reading\'s clauses unproven on the view: ' + (tw.readingsVoided.length ? tw.readingsVoided.length : 'none'));
    for (const x of tw.readingsVoided) console.log('  ' + x.id + ', reading ' + x.reading + ': ' + x.sentence);
    console.log('Audit: ' + join(dir, 'audit.json') + ' sha256 ' + sha(auditBytes));
    console.log('Written: ' + (report.written.filesBeforeTheAudit + 1) + ' files, ' + (report.written.bytesBeforeTheAudit + auditBytes.length) + ' bytes, in ' + report.window.seconds.toFixed(1) + ' s.');
  }
  return complete ? 0 : 1;
}

try { process.exitCode = await main(); }
catch (e) { console.error('layoutcheck: ' + e.message + '\n' + usage); process.exitCode = 2; }
