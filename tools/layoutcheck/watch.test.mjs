// The watch round a reading's own work (lead, 5 December 2026, 6:34 AM MT: "each press through the kit's act, each second load
// through the kit's load; what changes between a press and the quiet after it is the press's; anything outside those windows
// voids the reading's own clauses"). No browser here: the page is played by two functions. The same is shown in a real browser
// by live.test.mjs on the fixture pages whose names begin act-. Runs under `npm test` (Vitest) and under `node --test`.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {inventory, knownClauses} from './inventory.mjs';
import {judgeReadings} from './readings.mjs';
import {applyVoid, readingVoid, treeLine, treeLists, voidOf, workWatch} from './tree.mjs';

// A page played in the test: a clock, a count of counted changes, the rows the watch kept and the document's own origin.
const played = (over = {}) => ({now: 1500, n: 40, rows: [], origin: 1000.5, settled: true, quiet: true, running: [], ...over});
const row = (p, kind = 'element put in', what = 'span', where = 'body') => { p.n++; p.rows.push({atMs: p.now, afterReadyMs: p.now - 1000, kind, what, where}); };
const see = p => async sinceMs => ({watching: true, origin: p.origin, nowMs: p.now, changes: p.n, sinceMs, since: sinceMs === null ? [] : p.rows.filter(x => x.atMs > sinceMs).slice(0, 12), changesSince: sinceMs === null ? 0 : p.rows.filter(x => x.atMs > sinceMs).length});
const waits = p => ({settled: {readout: 'frame.settled', settled: p.settled, boundMs: 15000, reason: p.settled ? null : 'tissue is being made', asked: 1, waitedMs: 1, endedAfterReadyMs: 500},
  quiet: {watching: true, quiet: p.quiet, markStands: true, quietMs: 200, boundMs: 5000, waitedMs: 200, sinceLastChangeMs: p.quiet ? 250 : 40, beganAtMs: p.now, endedAtMs: p.now + 200, changes: p.n, origin: p.origin, waitedForTheMarkAgain: 0,
    animations: {withAnEnd: {waitedFor: p.running.length, names: p.running, stillRunning: p.running.length, stillRunningNames: p.running}}, imgs: {inTheDocument: 0, notComplete: [], completeWithNoNaturalSize: []}},
  atReading: {readout: 'frame.settled', settled: p.settled, atRest: true, reason: null},
  // The rest reader's look before the reading (rest.mjs): every wait holds one, and its look after is taken when the wait's
  // reading is left. A wait with no look after it voids the reading (lead, 5 December 2026, 11:05 AM MT), so the records here hold both.
  rest: {atStart: lookAt(p), atEnd: null, boundMs: 15000, backToTheWait: 0}});
const lookAt = p => ({atMs: p.now, markStands: true, layer: {word: 'none', elements: 1}, readout: 'frame.settled', version: 2, settled: p.settled, atRest: true, reason: p.settled ? null : 'tissue is being made'});
const wait = p => async from => { p.from = from; const w = waits(p); p.now += 200; return w; };
const begin = p => { const first = waits(p); p.now += 200; return {first, watch: workWatch(first, see(p), wait(p))}; };
// The record a reading's visit returns (reading-kit.mjs, opened), as far as the watch reads it.
// One of the judge's own visits with nothing in it but the reader's two looks, at rest: a visit that holds no look is void
// (lead, 5 December 2026, 11:05 and 11:17 AM MT), so the records here hold all three visits where they held one.
const rested = {atStart: lookAt({now: 1490, settled: true}), atEnd: lookAt({now: 4991, settled: true}), boundMs: 15000, backToTheWait: 0}, calm = {load: {tree: {rest: rested}}};
// Each wait's look after is given here as the kit leaves it (reading-kit.mjs; held by what it does in rest-judge.test.mjs): the same look once more.
const after = r => r && r.atEnd === null ? {...r, atEnd: {...r.atStart, settled: true, reason: null}} : r;
const visited = (first, work, reading = 'probe') => ({reading, load: {tree: {...first, rest: after(first.rest), reading: {beganAtMs: first.quiet.endedAtMs, endedAtMs: null}, end: null, work: {...work, steps: work.steps.map(s => s.rest ? {...s, rest: after(s.rest)} : s)}}}, files: [], faults: []});

test('what changes between a press and the quiet after it is the press\'s own, and voids nothing', async () => {
  const p = played(), {first, watch} = begin(p);
  const got = await watch.act('open the sheet', async () => { p.now += 5; row(p); p.now += 100; row(p, 'text put in', 'text "Rate"', 'div.sheet'); p.now += 300; });
  assert.deepEqual({changes: got.changes, replacedTheDocument: got.replacedTheDocument, quiet: got.quiet.quiet}, {changes: 2, replacedTheDocument: false, quiet: true});
  // the waits after the press are handed the moment the press's function returned, on the document it was made on: the quiet is
  // counted from there (lead, 5 December 2026, 8:36 AM MT). The act's window still begins just before the press (below).
  assert.deepEqual(p.from, {atMs: 2105, origin: 1000.5});
  p.now += 50; await watch.close('the end of the reading');
  const [a] = watch.work.steps;
  assert.deepEqual({kind: a.kind, name: a.name, changes: a.changes, replacedTheDocument: a.replacedTheDocument, beganAtMs: a.beganAtMs, endedAtMs: a.endedAtMs, first: a.first.map(x => x.kind)},
    {kind: 'act', name: 'open the sheet', changes: 2, replacedTheDocument: false, beganAtMs: 1700, endedAtMs: 2305, first: ['element put in', 'text put in']});
  assert.equal(watch.work.steps.length, 1);
  assert.equal(readingVoid(visited(first, watch.work)), null);
});

// THE QUIET AFTER A GESTURE (lead, 5 December 2026, 8:36 AM MT: "the quiet is counted from the moment the function handed to
// `act` returns... a gesture longer than the quiet whose effect begins after the last input, with nothing counted and nothing
// animating between"). Here the page keeps its own time: a change that is due lands when the clock has reached it, and the
// quiet is waited for as tree.mjs's settle waits, counted from `from` at the earliest, at looks 20 ms apart.
const due = (p, atMs, ...what) => (p.due ??= []).push({atMs, what, landed: false});
const land = p => { for (const d of p.due ?? []) if (!d.landed && d.atMs <= p.now) { const now = p.now; p.now = d.atMs; row(p, ...d.what); p.now = now; d.landed = true; } };
const seeTimed = p => async sinceMs => { land(p); return see(p)(sinceMs); };
const waitTimed = p => async from => { p.from = from; const began = p.now;
  for (;;) { land(p); const last = p.rows.length ? p.rows.at(-1).atMs : -Infinity, press = from && from.origin === p.origin ? from.atMs : -Infinity;
    if (p.now - Math.max(last, press) >= 200) break; p.now += 20; }
  const w = waits(p); return {...w, quiet: {...w.quiet, beganAtMs: began, endedAtMs: p.now, waitedMs: p.now - began, countedFromMs: from?.atMs ?? null}}; };

test('a gesture longer than the quiet, whose effect begins after its last input: the effect is the act\'s own, since the quiet is counted from the gesture\'s end', async () => {
  const p = played(), first = waits(p); p.now += 200;
  const watch = workWatch(first, seeTimed(p), waitTimed(p));
  // A drag: the pointer goes down, moves for 600 ms and comes up, and nothing counted happens meanwhile. What the release
  // does to the page comes 100 ms after it.
  const got = await watch.act('drag the heart a quarter turn', async () => { p.now += 600; due(p, p.now + 100, 'element put in', 'span', 'div.note'); });
  assert.deepEqual(p.from, {atMs: 2300, origin: 1000.5});
  assert.deepEqual({changes: got.changes, countedFromMs: got.quiet.countedFromMs, waitedMs: got.quiet.waitedMs}, {changes: 1, countedFromMs: 2300, waitedMs: 300});
  p.now += 400; await watch.close('the end of the reading');
  const [a] = watch.work.steps;
  assert.deepEqual({kind: a.kind, beganAtMs: a.beganAtMs, endedAtMs: a.endedAtMs, changes: a.changes, first: a.first.map(x => x.kind)}, {kind: 'act', beganAtMs: 1700, endedAtMs: 2600, changes: 1, first: ['element put in']});
  assert.equal(watch.work.steps.length, 1, JSON.stringify(watch.work.steps.map(x => x.kind)));
  assert.equal(readingVoid(visited(first, watch.work)), null);
});

test('a gesture whose function waits after its last input only lengthens the quiet, and a press that goes to another document hands on that document\'s moment', async () => {
  const p = played(), first = waits(p); p.now += 200;
  const watch = workWatch(first, seeTimed(p), waitTimed(p));
  const got = await watch.act('press and wait', async () => { p.now += 5; row(p); p.now += 1000; });
  assert.deepEqual({from: p.from.atMs, waitedMs: got.quiet.waitedMs, changes: got.changes}, {from: 2705, waitedMs: 200, changes: 1});
  // the document replaced inside the press: the moment handed on is the new document's own, never the old one's
  await watch.act('follow the link', async () => { p.origin = 9000.5; p.now = 40; p.n = 3; p.rows = []; });
  assert.deepEqual(p.from, {atMs: 40, origin: 9000.5});
  assert.equal(readingVoid(visited(first, watch.work)), null);
});

test('a counted change outside every act voids the reading: before the first act, between two, and after the last', async () => {
  for (const [when, said] of [['before', 'after the quiet before the reading and before the act open'], ['between', 'after the act open and before the act close'], ['after', 'after the act close and before the end of the reading']]) {
    const p = played(), {first, watch} = begin(p);
    if (when === 'before') { p.now += 30; row(p); }
    await watch.act('open', async () => { p.now += 5; row(p); p.now += 300; });
    if (when === 'between') { p.now += 30; row(p); row(p); }
    await watch.act('close', async () => { p.now += 5; row(p, 'element taken out'); p.now += 300; });
    if (when === 'after') { p.now += 30; row(p); }
    await watch.close('the end of the reading');
    const v = readingVoid(visited(first, watch.work));
    assert.match(v.sentence, /^the page changed outside the acts of the reading probe: [12] counted change\(s\) /, when);
    assert.equal(v.sentence.includes(said), true, v.sentence);
    assert.equal(v.sentence.includes('the first element put in (span in body) '), true, v.sentence);
    assert.equal(v.voids.length, 1);
  }
});

test('a reading that makes no act is held as the judge\'s own visits are: any counted change after the quiet voids it', async () => {
  const p = played(), {first, watch} = begin(p);
  p.now += 400; row(p); await watch.close('the end of the reading');
  assert.match(readingVoid(visited(first, watch.work)).sentence, /^the page changed outside the acts of the reading probe: 1 counted change\(s\) after the quiet before the reading and before the end of the reading, the first element put in \(span in body\) \d+ ms after the ready mark$/);
});

test('a press that is not made through the kit is a change outside every act, and voids', async () => {
  const p = played(), {first, watch} = begin(p);
  p.now += 5; row(p); p.now += 300; // the reading pressed the page itself
  await watch.close('the end of the reading');
  assert.equal(readingVoid(visited(first, watch.work)).voids.length, 1);
});

test('the waits are taken again after each act; one that runs out voids the reading and names the act', async () => {
  const cases = [[{quiet: false}, 'the page was not quiet for 200 ms inside the 5000 ms the judge waits before a reading (provisional figures; the visit of the reading probe, after the act open): its last counted change came 40 ms before the wait ended'],
    [{settled: false}, 'the scene\'s readout did not say frame.settled true inside the 15000 ms the judge waits for it after the ready mark (provisional figure; the visit of the reading probe, after the act open): its tissue.reason was "tissue is being made"'],
    [{running: ['flight on img#case']}, '1 animation(s) with an end still ran when the 5000 ms the judge waits before a reading ran out (provisional figure; the visit of the reading probe, after the act open): flight on img#case']];
  for (const [after, sentence] of cases) {
    const p = played(), {first, watch} = begin(p);
    await watch.act('open', async () => { p.now += 5; row(p); Object.assign(p, after); });
    await watch.close('the end of the reading');
    assert.equal(readingVoid(visited(first, watch.work)).sentence, sentence);
  }
  // An animation that had ended and was never heard of when the bound ran out (lead, 1:37 PM MT): the same, with its own sentence.
  { const p = played(), {first, watch} = begin(p), keep = wait(p);
    const untold = workWatch(first, see(p), async from => { const w = await keep(from); w.quiet.animations.withAnEnd.endedUntold = {count: 1, names: ['fx-silent on p']}; return w; });
    await untold.act('open', async () => { p.now += 5; row(p); }); await untold.close('the end of the reading');
    assert.equal(readingVoid(visited(first, untold.work)).sentence, '1 animation(s) with an end had ended, and no finish or cancel of theirs had been heard, when the 5000 ms the judge waits before a reading ran out (provisional figure; the visit of the reading probe, after the act open): fx-silent on p'); }
  // and before the reading: the first waits of the reading's own visit void it as they void a view
  const p = played({running: ['fx-too-long on p']}), {first, watch} = begin(p); await watch.close('the end of the reading');
  assert.equal(readingVoid(visited(first, watch.work)).sentence, '1 animation(s) with an end still ran when the 5000 ms the judge waits before a reading ran out (provisional figure; the visit of the reading probe, before the reading): fx-too-long on p');
});

test('a document replaced inside an act is the act\'s; replaced outside one it voids', async () => {
  const p = played(), {first, watch} = begin(p);
  const got = await watch.act('follow the link', async () => { Object.assign(p, {origin: 9000.25, now: 300, n: 7, rows: []}); });
  assert.deepEqual({replacedTheDocument: got.replacedTheDocument, changes: got.changes}, {replacedTheDocument: true, changes: 7});
  p.now += 20; await watch.close('the end of the reading');
  assert.equal(readingVoid(visited(first, watch.work)), null);
  const q = played(), b = begin(q);
  Object.assign(q, {origin: 9000.25, now: 300, n: 7, rows: []}); // the page went elsewhere by itself
  await b.watch.close('the end of the reading');
  assert.equal(readingVoid(visited(b.first, b.watch.work)).sentence, 'the document was replaced outside the acts and loads of the reading probe, after the quiet before the reading and before the end of the reading');
});

test('a second load through the kit closes what went before and begins again; its waits are held like any other', async () => {
  const p = played(), {first, watch} = begin(p);
  await watch.close('the load of /b.html');
  Object.assign(p, {origin: 7000.5, now: 900, n: 12, rows: []});
  const second = waits(p); p.now += 200;
  watch.reopen(second, 'the load of /b.html', {address: 'http://x/b.html', http: 200});
  await watch.act('open', async () => { p.now += 5; row(p); p.now += 300; });
  await watch.close('the end of the reading');
  assert.deepEqual(watch.work.steps.map(s => s.kind + ' ' + (s.name ?? s.what)), ['load the load of /b.html', 'act open']);
  assert.equal(readingVoid(visited(first, watch.work)), null);
  // a change after the second load's quiet and before the act is outside both
  const q = played(), b = begin(q);
  await b.watch.close('the load of /b.html'); Object.assign(q, {origin: 7000.5, now: 900, n: 12, rows: []});
  b.watch.reopen(waits(q), 'the load of /b.html', {address: 'http://x/b.html', http: 200}); q.now += 250; row(q);
  await b.watch.close('the end of the reading');
  assert.equal(readingVoid(visited(b.first, b.watch.work)).sentence.includes('after the load of /b.html and before the end of the reading'), true);
});

test('an act needs a name and a press, and a page that is not watched cannot be acted on', async () => {
  const p = played(), {watch} = begin(p);
  await assert.rejects(watch.act('', async () => {}), /an act needs a name in words/);
  await assert.rejects(watch.act('open', null), /an act needs a press/);
  const blind = workWatch(waits(p), async () => ({watching: false}), wait(p));
  await assert.rejects(blind.act('open', async () => {}), /the page is not watched/);
});

test('changes are counted by the watch\'s own count, so one that the kept rows no longer hold is still seen', async () => {
  // In the reading's work: 3 changes, none of them among the rows.
  const p = played(), {first, watch} = begin(p); p.n += 3; p.now += 50; await watch.close('the end of the reading');
  assert.equal(readingVoid(visited(first, watch.work)).sentence, 'the page changed outside the acts of the reading probe: 3 counted change(s) after the quiet before the reading and before the end of the reading, none of them among the rows the watch kept');
  // On the judge's own visits: the rows were full before the reading began, so changesSince is 0 while the count moved.
  const tree = {quiet: {watching: true, quiet: true, markStands: true, changes: 450, origin: 5.5}, reading: {beganAtMs: 1500, endedAtMs: 4990}, rest: rested,
    end: {watching: true, origin: 5.5, changes: 452, changesSince: 0, since: [], lastChangeAfterReadyMs: 2000, mark: [{atMs: 1000, to: 'up', waits: null}], notCounted: {attributes: 0, characters: 0, hiddenText: 0}, rowsKept: 400, rowsDropped: 52}};
  const v = voidOf({load: {tree}, still: calm, reduced: calm});
  assert.equal(v.sentence, 'the page changed after the reading began (plain visit): 2 counted change(s), none of them among the 400 rows the watch kept (52 not kept)');
  assert.equal(voidOf({load: {tree: {...tree, end: {...tree.end, changes: 450}}}, still: calm, reduced: calm}), null);
  // A record made before the count was brought along (no quiet.changes) is read as before.
  assert.equal(voidOf({load: {tree: {...tree, quiet: {watching: true, quiet: true, markStands: true}}}, still: calm, reduced: calm}), null);
});

test('a document replaced after one of the judge\'s own readings began voids the view', () => {
  const tree = {quiet: {watching: true, quiet: true, markStands: true, changes: 40, origin: 5.5}, reading: {beganAtMs: 1500, endedAtMs: 4990}, rest: rested,
    end: {watching: true, origin: 77.25, changes: 3, changesSince: 0, since: [], mark: [], notCounted: {attributes: 0, characters: 0, hiddenText: 0}, rowsKept: 3, rowsDropped: 0}};
  assert.equal(voidOf({...calm, still: {load: {tree}}, reduced: calm})?.sentence, 'the document was replaced after the reading began (held visit): the watch at the end is another document\'s');
});

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8')), cells = inventory(config), known = knownClauses(cells);
const tuple = (() => { const c = cells.find(c => c.screen === 'IN-1' && c.size === 'wide'); return {id: 'IN-1/wide', screen: c.screen, size: c.size, path: c.path, width: c.width, height: c.height, band: c.band}; })();
const red = 'accentColor/red-confined-to-heart', dim = 'light/other-panels-dim';

test('a void of a reading\'s own visit makes that reading\'s own clauses unproven, keeps what it said, and touches no other reading', async () => {
  assert.equal(known.has(red) && known.has(dim), true);
  const p = played(), {first, watch} = begin(p); p.now += 30; row(p); await watch.close('the end of the reading');
  const voided = visited(first, watch.work, 'acts'), q = played(), still = begin(q); await still.watch.close('the end of the reading');
  const acts = {name: 'acts', clauses: [red], fixtures: [], visit: () => voided, judge: () => [{limit: 'accentColor', clause: 'red-confined-to-heart', result: 'satisfied', reason: 'red is on the heart alone', facts: {seen: 1}}]};
  const calm = {name: 'calm', clauses: [dim], fixtures: [], visit: () => null, judge: () => [{limit: 'light', clause: 'other-panels-dim', result: 'failed', reason: 'a panel is bright', facts: {}}]};
  const record = {files: [], readings: {acts: voided, calm: visited(still.first, still.watch.work, 'calm')}};
  const got = await judgeReadings({dir: tmpdir(), record, tuple, config, configText: '', basis: () => null, census: {elements: []}, still: null, judged: []}, [acts, calm]);
  assert.equal(got[0].result, 'unproven');
  assert.equal(got[0].reason, 'the page changed outside the acts of the reading acts: 1 counted change(s) after the quiet before the reading and before the end of the reading, the first element put in (span in body) 730 ms after the ready mark'
    + '. No reading is taken again yet, so the clause is unproven. The voided reading said satisfied: red is on the heart alone');
  assert.deepEqual(got[0].facts.voided.said, 'satisfied'); assert.equal(got[0].facts.seen, 1); assert.equal(got[0].facts.reading, 'acts');
  assert.deepEqual({result: got[1].result, reason: got[1].reason}, {result: 'failed', reason: 'a panel is bright'});
  // a part is held the same way: the part reads unproven, so the clause cannot be folded to satisfied by it
  const part = {name: 'acts', clauses: [], parts: [{clause: red, part: 'opened-control'}], fixtures: [], visit: () => voided, judge: () => [{limit: 'accentColor', clause: 'red-confined-to-heart', part: 'opened-control', result: 'satisfied', reason: 'fine when open', facts: {}}]};
  const [o] = await judgeReadings({dir: tmpdir(), record, tuple, config, configText: '', basis: () => null, census: {elements: []}, still: null, judged: []}, [part]);
  assert.deepEqual({part: o.part, result: o.result, said: o.facts.voided.said}, {part: 'opened-control', result: 'unproven', said: 'satisfied'});
  // not applicable was never read from the page, and stays
  assert.equal(applyVoid([{limit: 'a', clause: 'b', result: 'not-applicable', reason: 'r'}], readingVoid(voided))[0].result, 'not-applicable');
});

test('the line of a view names each reading\'s acts and what changed outside them, and the lists name a voided reading apart from a voided view', async () => {
  const p = played(), {first, watch} = begin(p);
  await watch.act('open', async () => { p.now += 5; row(p); row(p); p.now += 300; });
  await watch.act('close', async () => { p.now += 5; row(p); p.now += 300; });
  await watch.close('the end of the reading');
  const base = {...calm, still: calm, reduced: calm}, fine = {...base, readings: {probe: visited(first, watch.work)}};
  assert.equal(treeLine('IN-1/wide', fine).endsWith(' | reading probe: 2 act(s) (open: 2 counted change(s); close: 1 counted change(s)); no counted change outside them'), true, treeLine('IN-1/wide', fine));
  assert.deepEqual(treeLists([{id: 'IN-1/wide', record: fine}]).readingsVoided, []);
  const q = played(), b = begin(q); q.now += 30; row(q); await b.watch.close('the end of the reading');
  const bad = {...base, readings: {probe: visited(b.first, b.watch.work)}}, lists = treeLists([{id: 'IN-1/wide', record: bad}]);
  assert.equal(treeLine('IN-1/wide', bad).endsWith(' | reading probe: no act; VOID: the page changed outside the acts of the reading probe: 1 counted change(s) after the quiet before the reading and before the end of the reading, the first element put in (span in body) 730 ms after the ready mark'), true, treeLine('IN-1/wide', bad));
  assert.deepEqual(lists.readingsVoided.map(x => [x.id, x.reading]), [['IN-1/wide', 'probe']]);
  assert.deepEqual(lists.voided, []); // the view's own readings are not voided by a reading's visit
});

test('after a press the quiet is counted from the press at the earliest, and only on the document the press was made on', async () => {
  const {settle} = await import('./tree.mjs'), text = String(settle);
  assert.match(text, /from && from\.origin === performance\.timeOrigin/);
  assert.match(text, /since = now - Math\.max\(t && t\.last !== null \? t\.last : -Infinity, press\)/);
  // The function runs in a page; played here with the page's parts it reads, to see the two counts.
  const run = async (from, last) => { const g = globalThis, keep = {window: g.window, document: g.document};
    g.window = {__layoutcheckTree: {last, n: 3, ready: 0}}; g.document = {images: [], getElementById: () => ({getAttribute: () => 'true'}), getAnimations: () => []};
    try { return await settle([60, 2000, from]); } finally { g.window = keep.window; g.document = keep.document; } };
  const now = performance.now(), plain = await run(null, now - 500), pressed = await run({atMs: performance.now(), origin: performance.timeOrigin}, now - 500), elsewhere = await run({atMs: performance.now() + 1e6, origin: 1}, now - 500);
  assert.equal(plain.waitedMs < 30 && plain.countedFromMs === null, true, JSON.stringify(plain));       // quiet already: it ends at once
  assert.equal(pressed.waitedMs >= 55 && pressed.quiet === true && typeof pressed.countedFromMs === 'number', true, JSON.stringify(pressed)); // counted from the press
  assert.equal(elsewhere.waitedMs < 30 && elsewhere.countedFromMs === null, true, JSON.stringify(elsewhere)); // another document's moment is not used
});

// THE END OF AN ANIMATION AND THE PAGE'S BEING TOLD OF IT (lead, 5 December 2026, 1:37 PM MT: "A judge whose wait can end between
// an animation's end and the page's being told of it will one day read a product page before its end-work"). An animation
// says 'finished' as soon as the timeline's time is past its end; the page is told (the finished promise, then the finish
// event) when the browser next services its animations. Played here with the real settle: an animation that says 'finished'
// at one moment and tells the page at a later one, the page's own change made at the telling. No browser, so the order is
// certain: the wait must not end between the two.
const playedAnimation = ({id = 'fx', endsAt, says = 'finished', runsAgain = null, began = performance.now()}) => {
  const ears = [], at = () => performance.now() - began;
  const a = {id, effect: {target: {tagName: 'P', id: ''}, getComputedTiming: () => ({endTime: 700})}, ears, told: 0,
    // lastSaid: what it said when it was last asked, and when, on its own clock from its own beginning
    get playState() { const t = at(), state = runsAgain && t >= runsAgain[0] && t < runsAgain[1] ? 'running' : t >= endsAt ? says : 'running'; a.lastSaid = {state, atMs: t}; return state; },
    addEventListener: (kind, f) => { ears.push([kind, f]); }, removeEventListener: (kind, f) => { const i = ears.findIndex(e => e[0] === kind && e[1] === f); if (i >= 0) ears.splice(i, 1); },
    tell: kind => { a.told++; for (const [k, f] of [...ears]) if (k === kind) f({type: kind, target: a, currentTarget: a}); }};
  return a;
};
const playedWait = async (animations, {quietMs = 60, boundMs = 2000, tellings = []} = {}) => {
  const {settle} = await import('./tree.mjs'), g = globalThis, keep = {window: g.window, document: g.document}, began = performance.now(), timers = [];
  const tree = {last: began - 500, n: 3, ready: 0};
  g.window = {__layoutcheckTree: tree}; g.document = {images: [], getElementById: () => ({getAttribute: () => 'true'}), getAnimations: () => animations};
  // each telling: the page is told at that moment, and what the page does at the telling is one counted change
  for (const [atMs, a, kind] of tellings) timers.push(setTimeout(() => { tree.n++; tree.last = performance.now(); a.tell(kind); }, atMs));
  try { return {...await settle([quietMs, boundMs, null]), ears: animations.map(a => a.ears.length)}; } finally { timers.forEach(clearTimeout); g.window = keep.window; g.document = keep.document; }
};

test('the quiet does not end between an animation\'s end and the page\'s being told of it', async () => {
  // It says finished at 100 ms and the page is told at 260 ms, where the page makes its one change. The wait ends after the
  // telling and after the quiet that follows the change, and holds that change in its count.
  const a = playedAnimation({endsAt: 100}), got = await playedWait([a], {tellings: [[260, a, 'finish']]});
  assert.equal(got.changes, 4, 'the change made at the telling is inside the wait: ' + JSON.stringify(got));
  assert.equal(got.waitedMs >= 260 + 55 && got.quiet === true, true, JSON.stringify(got));
  assert.deepEqual(got.animations.withAnEnd, {waitedFor: 1, names: ['fx on p'], stillRunning: 0, stillRunningNames: [], endedUntold: {count: 0, names: []}});
  assert.deepEqual(got.ears, [0], 'the judge takes its two listeners off when the wait ends');
});

test('an ended animation is heard of by its cancel too, and one that runs again must be heard of again', async () => {
  // Told by cancel while it still says finished: the wait takes that as the telling.
  const c = playedAnimation({endsAt: 100}), byCancel = await playedWait([c], {tellings: [[260, c, 'cancel']]});
  assert.equal(byCancel.changes === 4 && byCancel.waitedMs >= 260 + 55 && byCancel.waitedMs < 1000, true, JSON.stringify(byCancel));
  assert.deepEqual(byCancel.animations.withAnEnd.endedUntold, {count: 0, names: []});
  // It ends and is told at 120 ms, runs again from 160 ms (inside the 60 ms quiet that follows the telling's change) to
  // 300 ms, and its second end is told at 460 ms: the first telling does not stand for the second end.
  const r = playedAnimation({endsAt: 100, runsAgain: [160, 300]}), again = await playedWait([r], {tellings: [[120, r, 'finish'], [460, r, 'finish']]});
  assert.equal(again.changes === 5 && again.waitedMs >= 460 + 55, true, JSON.stringify(again));
  // One that was running and is paused, or idle, has not ended: nothing is to be heard of, and it holds nothing.
  // THE 100 ms ARE THE ANIMATION'S, COUNTED FROM ITS OWN BEGINNING (lead, 5 December 2026, 5:42 PM and 6:07 PM MT). Until then this
  // line asked waitedMs >= 100, which the wait counts from its own beginning, a little after the animation's: on 7d6ab34 one run
  // of npm test read 99.9 and was red. Not loosened: the old bound stood for "the wait lasted to the animation's end", and
  // this says that itself. The played animation keeps what it last said and when, on its own clock from its own beginning
  // (lastSaid); when the wait has ended, the last thing it said is not "running", and it said so at 100 ms or later. Read from
  // what it kept: it is not asked again after the wait. The animation is begun at the play and 30 ms before it.
  // No two clocks are compared: the look takes its clock before it asks the animation, so the wait's own end can stand before the animation's.
  for (const says of ['paused', 'idle']) for (const before of [0, 30]) { const a = playedAnimation({endsAt: 100, says, began: performance.now() - before}), held = await playedWait([a]), about = says + ', begun ' + before + ' ms before the play: ' + JSON.stringify({...held, lastSaid: a.lastSaid});
    assert.equal(a.lastSaid.state === says && a.lastSaid.atMs >= 100, true, about);
    assert.equal(held.waitedMs < 1000, true, about); // the wait did not run to its bound
    assert.equal(held.animations.withAnEnd.waitedFor, 1, about); // the wait saw it running
    assert.deepEqual(held.animations.withAnEnd.endedUntold, {count: 0, names: []}); }
  // One the wait never saw running is not waited for: it ended before the wait began, and the page was told then.
  const old = playedAnimation({endsAt: 0, began: performance.now() - 1000}), past = await playedWait([old]);
  assert.equal(past.waitedMs < 40 && past.animations.withAnEnd.waitedFor === 0, true, JSON.stringify(past));
});

test('an ended animation never heard of holds the wait to its bound, which is not lengthened, and is counted with its name', async () => {
  const a = playedAnimation({id: 'fx-silent', endsAt: 100}), got = await playedWait([a], {boundMs: 400});
  assert.equal(got.waitedMs >= 400 && got.waitedMs < 1000, true, JSON.stringify(got)); // 2000 ms is this file's other bound
  assert.deepEqual(got.animations.withAnEnd, {waitedFor: 1, names: ['fx-silent on p'], stillRunning: 0, stillRunningNames: [], endedUntold: {count: 1, names: ['fx-silent on p']}});
  assert.deepEqual(got.ears, [0]);
});

test('the README names the three limits of the watch round a reading\'s work, and no longer says it voids nothing', () => {
  const readme = readFileSync(new URL('./README.md', import.meta.url), 'utf8');
  for (const words of ['A change the page makes by itself inside an act\'s window is taken as the act\'s.', 'An effect of a press that lands after the quiet that follows it reads as not the press\'s own, and voids.', 'A press that is not made through the kit\'s `act` voids the reading.'])
    assert.equal(readme.includes(words), true, words);
  assert.equal(readme.includes('voids nothing yet'), false);
});

test('a pass with a reading\'s own visit voided is not complete', async () => {
  const {verdictOf} = await import('./listing.mjs');
  const green = {partial: false, bound: true, loadFaults: 0, counts: {unproven: 0, failed: 0}, listed: {inTheFolderAndNotListed: [], listedAndNotInTheFolder: [], listedTwice: []}};
  assert.deepEqual(verdictOf({...green, readingsVoided: 0}), {complete: true, verdict: 'complete', asListed: true});
  assert.deepEqual(verdictOf({...green, readingsVoided: 1}), {complete: false, verdict: 'INCOMPLETE', asListed: true});
  // That the pass's end hands the verdict that count is shown by what it does, in ending.test.mjs (a reading's own visit void).
});

test('changes after the mark are counted by the watch\'s own count, so the line does not say none where the kept rows were full before the mark', async () => {
  const {treeSeen, listenForTree} = await import('./tree.mjs');
  assert.match(String(listenForTree), /if \(log\.ready === null\) \{ log\.ready = at; log\.atReady = log\.n; \}/); // the count as it stood when the mark first rose
  // The function runs in a page; played here: 400 rows kept before the mark, three more changes after it and not kept.
  const g = globalThis, keep = g.window, rows = Array.from({length: 400}, (_, k) => ({at: 10 + k / 10, kind: 'element put in', what: 'span'}));
  g.window = {__layoutcheckTree: {ready: 100, atReady: 400, up: true, n: 403, last: 1500, rows, dropped: 3, mark: [{at: 100, to: 'up', waits: null}], notCounted: {attributes: 0, characters: 0, hiddenText: 0}}};
  let end; try { end = treeSeen(1000); } finally { g.window = keep; }
  assert.equal(end.changesAfterReady, 3); assert.equal(end.lastChangeAfterReadyMs, 1400); assert.equal(end.firstChangeAfterReadyMs, null); assert.deepEqual(end.afterReady, []);
  const record = {load: {tree: {quiet: {watching: true, quiet: true, changes: 400, origin: end.origin, endedAtMs: 1000}, reading: {beganAtMs: 1000, endedAtMs: 1200}, end, openAfterReadingMs: 1}}, still: {load: {}}, reduced: {load: {}}};
  assert.match(treeLine('X-1/wide', record), /plain: mark up 100; 3 counted change\(s\) after the mark, the last 1400 ms after it/);
  assert.deepEqual(treeLists([{id: 'X-1/wide', record}]).changedAfterReady, ['X-1/wide']);
});
