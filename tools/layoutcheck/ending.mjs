// The end of a pass: from the records the visits left in the output folder to the code the command exits with. It opens no
// browser and visits nothing: it judges each view from the files on disk, settles the cells, holds the folder against the list,
// writes the audit, prints the pass and says the code. cli.mjs hands it what the visits made and exits with what it returns.
// It stands in a file of its own so that a test can call it on a folder of records with no browser (the ending tests): a view
// that is void or unstated in the records must end the pass INCOMPLETE with code 1, and that is shown by what this does.
//   judge, subjectNow, fingerprint, print, write: the judging from disk, the subject as it is now, the dist's fingerprint, the
//   printing and the writing of the audit. cli.mjs passes none of them, so a pass uses the judge's own; the test passes
//   stand-ins for all five (its audit is kept in memory, so that a run of the tests leaves no audit of 2 MB behind it).
import {writeFileSync, readdirSync, statSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {join} from 'node:path';
import {behaviourLines, behavioursOf, settle, summarize} from './inventory.mjs';
import {distFingerprint, sha, subject} from './bind.mjs';
import {judgeFromDisk} from './disk.mjs';
import {acrossScreens} from './judge.mjs';
import {browserFlags, browserPath} from './visit.mjs';
import {listing, verdictOf} from './listing.mjs';
import {readings} from './readings.mjs';
import {LEVEL, levelSays} from './readout.mjs';
import {QUIET_MS, QUIET_BOUND_MS, quietSays, SETTLED_BOUND_MS, SETTLED_EVERY_MS, settledSays, treeLine, treeLists} from './tree.mjs';
import {REST_BOUND_MS, REST_EVERY_MS, restSays} from './rest.mjs';

export async function endOfPass({dir, chosen, records, config, configText, basis, cells, tuples, selfTest, partial, jobs, started, s, dist, distBefore, version, json = false,
  judge = judgeFromDisk, subjectNow = subject, fingerprint = distFingerprint, print = console.log, write = writeFileSync}) {
  const tupleRows = [];
  const judged = [];
  for (const [n, t] of chosen.entries()) judged.push({tuple: t, ...await judge({dir, record: records[n], tuple: t, config, configText, basis})});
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
  const distAfter = fingerprint(dist), again = subjectNow(), ended = new Date();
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
  write(join(dir, 'audit.json'), auditBytes, {flag: 'wx'});
  if (json) print(JSON.stringify(report));
  else {
    print('Layout, measured live: ' + report.verdict + ' | source ' + s.commit);
    print('dist ' + distBefore + (distAfter === distBefore ? ' (unchanged during the pass)' : ' CHANGED DURING THE PASS to ' + distAfter));
    print(chosen.length + ' of ' + tuples.size + ' screen/size tuples visited in ' + report.window.seconds.toFixed(1) + ' s with ' + jobs + ' page(s) at a time; ' + faulted.length + ' with load faults.');
    print(config.screens.length + ' screens × ' + Object.keys(config.layout.sizes).length + ' sizes × ' + config.layout.limits.length + ' limits = ' + counts.total + ' cells.');
    // The result stands on a line of its own so that a caller can match the whole line.
    print(counts.passed + ' passed; ' + counts.failed + ' failed; ' + counts.unproven + ' unproven; ' + counts.notApplicable + ' not applicable.');
    for (const [k, c] of Object.entries(clauseCounts)) if (c.passed || c.failed) print('  ' + k + ': ' + c.passed + ' passed, ' + c.failed + ' failed, ' + c.unproven + ' unproven, ' + c.notApplicable + ' outside this size by the inventory or not applicable');
    for (const line of behaviourLines(report.behaviours)) print(line);
    if (faulted.length) print('Load faults: ' + faulted.join(', '));
    if (!asListed) print('Files not as the audit lists them: ' + listed.inTheFolderAndNotListed.length + ' in the folder and not listed, ' + listed.listedAndNotInTheFolder.length + ' listed and not in the folder, ' + listed.listedTwice.length + ' listed twice.');
    if (partial) print('PARTIAL RUN, NOT A VERDICT: only the tuples named with --only were visited.');
    // The watch on the tree, as a record (tree.mjs): one line a view, then the views by name. Printed before the two last lines
    // (Audit and Written), which stay as they are. The gate reads three lines of a pass: the verdict line (the first printed
    // here), the result line and the Audit line (the ending tests hold each as printed).
    print('Level: ' + levelSays);
    print('Tree watch (' + quietSays + '), per view and visit: the ready mark\'s rises and falls in ms of the page\'s own clock, counted changes after the mark, what was seen and not counted, and how long the page stayed open after the reading.');
    for (const line of report.treeWatch.lines) print('  ' + line);
    const tw = report.treeWatch;
    print('Views whose tree changed after their own ready mark: ' + (tw.changedAfterReady.length ? tw.changedAfterReady.length + ': ' + tw.changedAfterReady.join(', ') : 'none'));
    print('Views whose ready mark did other than rise once: ' + (tw.markNotOnceUp.length ? tw.markNotOnceUp.length + ': ' + tw.markNotOnceUp.join(', ') : 'none'));
    print('Imgs not complete with a natural size when a reading began: ' + (tw.imgs.length ? tw.imgs.length + ': ' + tw.imgs.map(i => i.id + ' ' + i.visit + ' ' + i.address + ' (' + i.state + ')').join('; ') : 'none'));
    // The wait on frame.settled (now the rest reader's wait, rest.mjs): its bound with the word, the views it ran out on, the views that had none.
    print('Wait on the readout before a reading (' + settledSays + '). Views whose readout did not say frame.settled true inside it: '
      + (tw.unsettled.length ? tw.unsettled.length + ': ' + tw.unsettled.map(u => u.id + ' ' + u.visit + ' (tissue.reason ' + (u.reason === null ? 'null' : '"' + u.reason + '"') + ')').join('; ') : 'none'));
    print('Views read with the quiet alone (no readout, or a readout of version 1): ' + (tw.quietAlone.length ? tw.quietAlone.length + ': ' + tw.quietAlone.join(', ') : 'none'));
    // The asking at the reading (visit.mjs, beforeReading): two lists that decide nothing.
    print('At the reading (the rest reader\'s look before it, which decides: both are voided below). Views whose readout said frame.settled true and frame.atRest false: ' + (tw.settledNotAtRest.length ? tw.settledNotAtRest.length + ': ' + tw.settledNotAtRest.map(u => u.id + ' ' + u.visit).join('; ') : 'none')
      + '. Views whose readout said frame.settled true in the wait and not at the reading: ' + (tw.notSettledAtReading.length ? tw.notSettledAtReading.length + ': ' + tw.notSettledAtReading.map(u => u.id + ' ' + u.visit + ' (tissue.reason ' + (u.reason === null ? 'null' : '"' + u.reason + '"') + ')').join('; ') : 'none'));
    // Animations with an end in the quiet (tree.mjs, settle): every visit whose bound ran out with one still running. Each is voided below.
    print('Visits with an animation with an end still running when the quiet\'s bound of ' + QUIET_BOUND_MS + ' ms ran out (provisional; voided; no animation is excepted): '
      + (tw.animationsOutlastedTheQuiet.length ? tw.animationsOutlastedTheQuiet.length + ': ' + tw.animationsOutlastedTheQuiet.map(u => u.id + ' ' + u.visit + ' ' + u.count + ' (' + u.names.join(', ') + ')').join('; ') : 'none'));
    // The rest reader (rest.mjs): the visits whose look before the reading was not at rest; those whose look after it, judged on
    // its own, was not at rest or no longer said one of the three; those with no look after the reading; those whose layer's
    // word changed after the reading began. Each is voided below.
    print('Rest (' + restSays + '). Visits not at rest when the wait\'s bound of ' + REST_BOUND_MS + ' ms ran out (provisional; voided): '
      + (tw.notAtRest.length ? tw.notAtRest.length + ': ' + tw.notAtRest.map(u => u.id + ' ' + u.visit + ' (' + u.missing.join(', ') + ')').join('; ') : 'none')
      + '. Visits not at rest at the look after the reading, which is judged on its own (voided): ' + (tw.lostRest.length ? tw.lostRest.length + ': ' + tw.lostRest.map(u => u.id + ' ' + u.visit + ' (' + u.lost.join(', ') + ')').join('; ') : 'none')
      + '. Visits with no look after the reading (voided): ' + (tw.noLookAfter.length ? tw.noLookAfter.length + ': ' + tw.noLookAfter.map(u => u.id + ' ' + u.visit + ' (the record holds ' + u.holds + ')').join('; ') : 'none')
      + '. Visits where the label layer\'s word changed after the reading began (voided): ' + (tw.wordChanged.length ? tw.wordChanged.length + ': ' + tw.wordChanged.map(u => u.id + ' ' + u.visit + ' (' + u.changes + ' change(s))').join('; ') : 'none'));
    // Unstated: not void and not refused. Every clause read on the view is unproven with the sentence, and the pass is incomplete.
    print('Views where the label layer\'s word or the readout\'s is unstated, their clauses unproven (not void, not refused; the pass is incomplete; a clause that failed by a load fault stays failed): ' + (tw.unstated.length ? tw.unstated.length : 'none'));
    for (const x of tw.unstated) print('  ' + x.id + ': ' + x.sentence);
    print('Readings\' own visits where the label layer\'s word or the readout\'s is unstated, that reading\'s clauses unproven on the view: ' + (tw.readingsUnstated.length ? tw.readingsUnstated.length : 'none'));
    for (const x of tw.readingsUnstated) print('  ' + x.id + ', reading ' + x.reading + ': ' + x.sentence);
    print('Readings voided, their views unproven (a clause that failed by a load fault stays failed): ' + (tw.voided.length ? tw.voided.length : 'none'));
    for (const x of tw.voided) print('  ' + x.id + ': ' + x.sentence);
    // The watch round a reading's own work (tree.mjs, readingVoid): a reading's visit that is void leaves that reading's own clauses unproven on the view.
    print('Readings\' own visits voided, that reading\'s clauses unproven on the view: ' + (tw.readingsVoided.length ? tw.readingsVoided.length : 'none'));
    for (const x of tw.readingsVoided) print('  ' + x.id + ', reading ' + x.reading + ': ' + x.sentence);
    print('Audit: ' + join(dir, 'audit.json') + ' sha256 ' + sha(auditBytes));
    print('Written: ' + (report.written.filesBeforeTheAudit + 1) + ' files, ' + (report.written.bytesBeforeTheAudit + auditBytes.length) + ' bytes, in ' + report.window.seconds.toFixed(1) + ' s.');
  }
  return complete ? 0 : 1;
}
