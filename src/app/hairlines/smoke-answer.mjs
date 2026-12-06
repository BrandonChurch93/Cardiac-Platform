// FIXTURE smoke for the first answer at the down: when a finger or a mouse comes down on a spot, how long until the
// first painted picture in which the spot differs, read in the pixels at the place? Not product evidence as to the
// spot and not the judge.
//
// FIXTURE: the spot. The product has no site of its own yet, so two made-up sites are written into the anchor list of
// the scene's own drawn events before the layer hears them, and a "show": "dwell" label is added to the config in
// memory (no file in config/ is touched).
// REAL: everything else. The pictures are the scene's own, each with its own time on the page's clock; the press and
// its end are the scene's reports; the pictures asked for are drawn by the scene. A build of this checkout (BUILT, not
// the development server).
//
// Read for each press (down, held, then lifted on the spot):
// - the moment the page is handed the down (the first listener's own reading of the page's clock), and beside it the
//   delay from the browser's stamp on the down to that moment, which is the machine's;
// - from the browser's own captured pictures (the screencast): the first picture after the down whose pixels round the
//   spot differ from the picture before the down. Its time is given twice: on the page's clock, from the handing of
//   the down; and as the count of pictures between the down and it (1: the very first picture after the down);
// - the same from the scene's pictures: which drawn event after the down first has the dot in the page;
// - what the answer is NOT read from: the spot's `data-hairline-press` mark is printed, and no reading passes on it;
// - the layer's word (`data-hairlines` on the layer's own element), read once the layer has heard each report of the
//   scene and once it has drawn each picture: while the press's answer still moves the word reads `pending`, and a
//   moment at which it reads anything else is a failure (the lead, 3:20 PM MT, 5 December 2026);
// - that the spot reads selected only from the lift, and that the label then opens.
// Named limits of the stand-in look, printed and not passed:
//   (a) how many screen pixels change at the down, at each size;
//   (b) whether a fingertip (a circle of the least touch size, from config) covers every one of them.
// Cases: wave held, by finger; by mouse as it arrives; by mouse after the hover has shown the label; wave running, by
// finger; reduced motion, wave held, by finger.
//
// What this cannot show: a phone's own touch and display delay, a real finger (these touches are a point), or a real
// spot. In this browser the heart is drawn in software: one picture of the scene takes far longer than on a phone,
// and that time is printed beside each reading as the machine's.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-answer.mjs <new folder outside the repo>
// Sizes: all four, or those named in HAIRLINE_SMOKE_SIZES (wide,medium,tablet,phone). Cases: all, or those whose name
// holds the words in HAIRLINE_SMOKE_CASE.
// The two controls, measured by the smoke in the same run, at the same size and in the same state (wave running or
// held), at rest before the press. On a held page the pictures are asked for back to back by the scene's own public
// request; on a running page the scene draws by itself.
// - The picture control: the greatest time from one picture of the scene to the next, by the scene's own record.
// - The capture control: the greatest time from the page being done with a picture to the first captured picture that
//   shows it or a later one. To read it the smoke keeps a small square of its own in the page's corner (not the
//   product's, outside the place read round the spot), colours it at each of the scene's pictures with that picture's
//   number, and reads it out of each captured picture.
// The press is held until the capture control's time has passed since the scene's first answering picture (never
// under the hold of old; where the record has no answering picture, as of old).
//
// The reading of each press (the lead, 3:44 PM and 3:56 PM MT, 5 December 2026), the first of these that holds:
//   A. FAIL: the scene's own record has no picture holding the press's answer (the dot's radius changed) drawn at or
//      under motion.feedbackMs after the down was handed. ONE EXCEPTION, never a pass: the answer is in the scene's
//      very first picture after the down, and the time from the handing to that picture is no greater than the picture
//      control. Then the press does not fail at A and B is not asked: C decides it. The exception does not hold where
//      an earlier picture after the down lacked the answer, where the first picture after the down came later after
//      the handing than the picture control, and where the picture control was not measured.
//   B. PASS: a captured picture holding the answer is stamped at or under motion.feedbackMs after the down was handed.
//   C. Otherwise the screen was late, or showed nothing, though the page was not late, and the capture control decides.
//      NOT SHOWN for the machine's reason, never a pass: the first captured picture holding the answer is stamped no
//      later than the scene's first answering picture plus the capture control; or none holds it and the lift came
//      sooner than that. FAIL: it is later than that; none holds it though the press was held longer than that; the
//      capture control was not measured.
// Captured pictures that lack the answer decide nothing by themselves. Each case prints the last stamp without the
// answer, the first with it, the controls' figures and the reading; a press that takes A's exception prints the time
// from the handing to the scene's first picture, the picture control and how many gaps it was taken from. Each NOT
// SHOWN case is a debt by name, owed on a machine with a real graphics card.
// Ends with exit 1 on any error or any FAIL (of the answer, of the dot's place in the scene's first picture, of the
// layer's word while the answer moves, of the selection or the label); with exit 2 where the only shortfall is NOT SHOWN: by C above, or a label that had no time
// to open because the scene's own pictures after the lift carried one time (each such press printed, with their count).
// Before it builds anything the smoke checks its reading on made-up logs, and ends at once with exit 1 if one reads
// wrong; `node src/app/hairlines/smoke-answer.mjs --reading` does that check alone and prints each log's reading.
// RED (HAIRLINE_SMOKE_RED=unheard or unseen, off unless asked for): the press's answer is taken away in the smoke's own
// browser. Such a run never ends with exit 0, and says in its first and last lines that the switch is on.

import {preview} from 'vite';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildInto, buildSteps} from '../smoke-build.mjs';

// RED, off unless asked for: the press's answer taken away in this smoke's own browser, to see that the smoke then fails. No product file is touched.
//   'unheard': the scene's report of the press is stopped before the layer hears it, so the scene's record never holds the answer;
//   'unseen': the spot's dot, line and label are kept off the screen by a style of the smoke's, so the record holds the answer and no picture shows it.
const red = process.env.HAIRLINE_SMOKE_RED ?? '';
if (red && red !== 'unheard' && red !== 'unseen') throw Error('HAIRLINE_SMOKE_RED is unheard or unseen');
const redSays = 'RED IS ON (' + red + '): the press\'s answer is taken away in this smoke\'s own browser. This run cannot end with exit 0; a run that does not fail here is the smoke\'s fault.';
if (red) console.log(redSays);

/**
 * The reading of one press's first answer: A, B, C of the head of this file. It takes the logs and nothing else: no clock, no page.
 * Times in ms on the page's clock: `handed` the down handed to the page; `lifted` the lift handed (Infinity where there was none);
 * `pictures` the scene's pictures after the down, in order, each {at: when it came, done: when the page was done with it, answer: whether it holds the press's answer};
 * `firstWith` the stamp of the first captured picture holding the answer, null where none holds it;
 * `control` the capture control in ms and `pictureControl` the picture control in ms, each null where it was not measured.
 */
const readingOf = ({handed, lifted, pictures, firstWith, control, pictureControl}, feedbackMs) => { const ms = t => Math.round((t - handed) * 10) / 10, tenth = n => Math.round(n * 10) / 10;
  const firstPicture = pictures[0] ?? null, answering = pictures.find(p => p.answer) ?? null, fail = why => ({reading: 'FAIL', by: 'A', why});
  let exception = null;
  if (!answering) return fail('the scene\'s own record has no picture holding the press\'s answer');
  if (answering.done - handed > feedbackMs) { const late = 'the scene\'s own record first holds the press\'s answer ' + ms(answering.done) + ' ms after the down was handed, over ' + feedbackMs;
    if (answering !== firstPicture) return fail(late + '; an earlier picture after the down (' + ms(firstPicture.at) + ' ms after it) lacked the answer');
    if (pictureControl === null) return fail(late + '; it is the scene\'s first picture after the down, and the picture control was not measured');
    if (firstPicture.at - handed > pictureControl) return fail(late + '; it is the scene\'s first picture after the down, and it came ' + ms(firstPicture.at) + ' ms after the handing, later than the picture control (' + tenth(pictureControl) + ' ms)');
    exception = late + '; it is the scene\'s first picture after the down, and it came ' + ms(firstPicture.at) + ' ms after the handing, no later than the picture control (' + tenth(pictureControl) + ' ms); B is not asked; '; }
  else if (firstWith !== null && firstWith - handed <= feedbackMs) return {reading: 'PASS', by: 'B', why: 'a captured picture holding the answer is stamped ' + ms(firstWith) + ' ms after the down was handed, at or under ' + feedbackMs};
  const by = exception ? 'A\'s exception, then C' : 'C', c = (reading, why) => ({reading, by, why: (exception ?? '') + why});
  if (control === null) return c('FAIL', (firstWith === null ? 'no captured picture holds the answer' : 'the first captured picture holding the answer is stamped ' + ms(firstWith) + ' ms after the down') + ', and the capture control was not measured');
  // Closed at the limit (lead, 4:32 PM MT, 5 December 2026): a capture stamped exactly at it is inside the window (NOT SHOWN); a press held exactly to it has covered the whole of it (FAIL where no capture holds the answer).
  const latest = answering.done + control, said = 'the scene\'s first answering picture (' + ms(answering.done) + ' ms after the down) plus the capture control (' + tenth(control) + ' ms): ' + ms(latest) + ' ms after the down';
  if (firstWith !== null) return firstWith <= latest ? c('NOT SHOWN', 'the first captured picture holding the answer is stamped ' + ms(firstWith) + ' ms after the down, no later than ' + said)
    : c('FAIL', 'the first captured picture holding the answer is stamped ' + ms(firstWith) + ' ms after the down, later than ' + said);
  return lifted < latest ? c('NOT SHOWN', 'no captured picture holds the answer, and the lift came ' + ms(lifted) + ' ms after the down, sooner than ' + said)
    : c('FAIL', 'no captured picture holds the answer, though the press was held ' + (Number.isFinite(lifted) ? ms(lifted) + ' ms' : 'to the end') + ', longer than ' + said); };
/** The reading checked on made-up logs (made-up times in ms after the down, feedbackMs 100; no browser). Returns the logs that read wrong. */
const checkTheReading = say => { const fb = 100, h = 1000, wrong = [], X = 'A\'s exception, then C';
  // The scene's pictures after the down, each [came, done, holds the answer].
  const inTime = [[16, 17, true]], lateFirst = [[150, 151, true]], lateSecond = [[16, 17, false], [150, 151, true]];
  const logs = [
    ['A: the scene drew no picture after the down', {pictures: [], firstWith: null, lifted: 600, control: 480, pictureControl: 300}, 'FAIL', 'A'],
    ['A: no picture of the scene holds the answer', {pictures: [[16, 17, false], [33, 34, false]], firstWith: null, lifted: 600, control: 480, pictureControl: 300}, 'FAIL', 'A'],
    ['A, no exception: an earlier picture after the down lacked the answer', {pictures: lateSecond, firstWith: 200, lifted: 800, control: 480, pictureControl: 300}, 'FAIL', 'A'],
    ['A, no exception: the first picture came later than the picture control', {pictures: lateFirst, firstWith: 200, lifted: 800, control: 480, pictureControl: 149.9}, 'FAIL', 'A'],
    ['A, no exception: the picture control was not measured', {pictures: lateFirst, firstWith: 200, lifted: 800, control: 480, pictureControl: null}, 'FAIL', 'A'],
    ['the exception, and on to C: within the capture control', {pictures: lateFirst, firstWith: 400, lifted: 800, control: 480, pictureControl: 300}, 'NOT SHOWN', X],
    ['the exception, the first picture at the picture control itself', {pictures: lateFirst, firstWith: 400, lifted: 800, control: 480, pictureControl: 150}, 'NOT SHOWN', X],
    ['the exception: B is not asked, a capture at or under feedbackMs is no pass', {pictures: [[99, 100.1, true]], firstWith: 100, lifted: 800, control: 480, pictureControl: 300}, 'NOT SHOWN', X],
    ['the exception, late past the capture control', {pictures: lateFirst, firstWith: 631.1, lifted: 800, control: 480, pictureControl: 300}, 'FAIL', X],
    ['the exception, no answering capture, the lift sooner', {pictures: lateFirst, firstWith: null, lifted: 400, control: 480, pictureControl: 300}, 'NOT SHOWN', X],
    ['the exception, no answering capture though held longer', {pictures: lateFirst, firstWith: null, lifted: 800, control: 480, pictureControl: 300}, 'FAIL', X],
    ['the exception, no capture control', {pictures: lateFirst, firstWith: 400, lifted: 800, control: null, pictureControl: 300}, 'FAIL', X],
    ['B: a capture well under feedbackMs', {pictures: inTime, firstWith: 31, lifted: 400, control: 480, pictureControl: 300}, 'PASS', 'B'],
    ['B: a capture at feedbackMs, no control measured', {pictures: inTime, firstWith: 100, lifted: 400, control: null, pictureControl: null}, 'PASS', 'B'],
    ['B: the answer in the scene\'s second picture, in time', {pictures: [[2, 3, false], [16, 17, true]], firstWith: 31, lifted: 400, control: 480, pictureControl: 300}, 'PASS', 'B'],
    ['C: a capture just over feedbackMs, within the capture control', {pictures: inTime, firstWith: 100.1, lifted: 600, control: 480, pictureControl: 300}, 'NOT SHOWN', 'C'],
    ['C: a capture at the scene\'s answering picture plus the capture control', {pictures: inTime, firstWith: 497, lifted: 600, control: 480, pictureControl: 300}, 'NOT SHOWN', 'C'],
    ['C: late past the capture control', {pictures: inTime, firstWith: 497.1, lifted: 600, control: 480, pictureControl: 300}, 'FAIL', 'C'],
    ['C: no answering capture, the lift sooner', {pictures: inTime, firstWith: null, lifted: 400, control: 480, pictureControl: 300}, 'NOT SHOWN', 'C'],
    ['C: no answering capture though held longer', {pictures: inTime, firstWith: null, lifted: 600, control: 480, pictureControl: 300}, 'FAIL', 'C'],
    ['C: no answering capture, never lifted', {pictures: inTime, firstWith: null, lifted: 'never', control: 480, pictureControl: 300}, 'FAIL', 'C'],
    ['C: late, and no capture control', {pictures: inTime, firstWith: 200, lifted: 600, control: null, pictureControl: 300}, 'FAIL', 'C'],
    ['C: no answering capture, and no capture control', {pictures: inTime, firstWith: null, lifted: 400, control: null, pictureControl: 300}, 'FAIL', 'C'],
  ];
  const at = t => t === null ? null : t === 'never' ? Infinity : h + t, made = l => ({handed: h, lifted: at(l.lifted), pictures: l.pictures.map(([came, done, answer]) => ({at: h + came, done: h + done, answer})), firstWith: at(l.firstWith), control: l.control, pictureControl: l.pictureControl});
  for (const [name, l, reading, by] of logs) { const got = readingOf(made(l), fb), ok = got.reading === reading && got.by === by;
    if (!ok) wrong.push(name + ': read ' + got.reading + ' by ' + got.by + ', should read ' + reading + ' by ' + by);
    say?.((ok ? 'ok    | ' : 'WRONG | ') + name + ' | ' + JSON.stringify(l) + ' | ' + got.reading + ' by ' + got.by + ' | ' + got.why); }
  // A capture at or under feedbackMs, of an answer the scene drew at or under feedbackMs, is the only PASS: every mix of these times.
  let passes = 0, mixes = 0;
  for (const pictures of [[], [[16, 17, false]], inTime, [[2, 3, false], [16, 17, true]], [[99, 100, true]], [[99, 100.1, true]], lateFirst, lateSecond]) for (const firstWith of [null, 31, 100, 100.1, 497, 497.1, 900])
    for (const control of [null, 0, 480, 5000]) for (const pictureControl of [null, 0, 150, 5000]) for (const lifted of [400, 600, 'never']) { mixes++;
      const got = readingOf(made({pictures, firstWith, lifted, control, pictureControl}), fb), answering = pictures.find(p => p[2]), should = !!answering && answering[1] <= fb && firstWith !== null && firstWith <= fb;
      if (got.reading === 'PASS') passes++;
      if ((got.reading === 'PASS') !== should) wrong.push('PASS is ' + (should ? 'owed and not read' : 'read and not owed') + ': ' + JSON.stringify({pictures, firstWith, control, pictureControl, lifted}) + ' read ' + got.reading + ' by ' + got.by); }
  say?.((wrong.some(w => w.startsWith('PASS is')) ? 'WRONG | ' : 'ok    | ') + 'a capture at or under feedbackMs is the only PASS | ' + mixes + ' mixes of times, ' + passes + ' read PASS');
  return wrong; };
/**
 * The layer's word while a press's answer still moves (the lead, 3:20 PM MT, 5 December 2026): it reads `pending`. It takes the logs and nothing else: no clock, no page.
 * `events` the scene's reports of the press and of its end, in order, each {type, heard, word}: the word the page held once the layer had heard the report;
 * `pictures` the scene's pictures in order, from before the press on, each {at, word, dot}: the word and the spot's dot ({r, strength}; null where there is none) once the layer had drawn that picture.
 * The answer still moves at a moment when the dot looks different in the scene's next picture and no report of the scene lies between the two:
 *   once a report is heard, where the first picture after it differs from the last before it; at a picture after the press, where the next differs from it and no report came between.
 * A dot that changes across a report was not moving before it: the picture before decides nothing. Returns {judged, faults}: how many such moments there were, and each at which the word did not read `pending`.
 */
const wordWhileMoving = ({events, pictures}) => { const look = d => d ? 'radius ' + d.r + ' strength ' + d.strength : 'no dot', faults = [], from = events[0]?.heard ?? Infinity; let judged = 0;
  for (const e of events) { const before = pictures.filter(p => p.at < e.heard).at(-1), after = pictures.find(p => p.at >= e.heard);
    if (!before || !after || look(before.dot) === look(after.dot)) continue;
    judged++; if (e.word !== 'pending') faults.push('once the ' + (e.type === 'press' ? 'press' : 'press\'s end') + ' was reported the word read ' + JSON.stringify(e.word) + ', and the dot went from ' + look(before.dot) + ' to ' + look(after.dot) + ' in the scene\'s next picture'); }
  pictures.forEach((p, i) => { const next = pictures[i + 1];
    if (p.at < from || !next || look(p.dot) === look(next.dot) || events.some(e => e.heard >= p.at && e.heard <= next.at)) return;
    judged++; if (p.word !== 'pending') faults.push('at the scene\'s picture ' + Math.round((p.at - from) * 10) / 10 + ' ms after the press was reported the word read ' + JSON.stringify(p.word) + ', and the dot went from ' + look(p.dot) + ' to ' + look(next.dot) + ' in the next picture, no report between'); });
  return {judged, faults}; };
/** The word's reading checked on made-up logs (no browser). Returns the logs that read wrong. */
const checkTheWord = say => { const wrong = [], P = 'pending', H = 'held', N = 'none', small = {r: 3, strength: 0.6}, mid = {r: 5, strength: 0.8}, full = {r: 7, strength: 1};
  // Each picture [came, word, dot]; each report [type, heard, word]; then how many moments are judged and how many are faults.
  const logs = [
    ['the word pending from the press until the dot stands, and after the lift until it stands again', {pictures: [[0, H, small], [20, P, mid], [40, P, full], [60, H, full], [120, P, mid], [140, H, small], [160, H, small]], events: [['press', 10, P], ['press-end', 100, P]]}, 4, 0],
    ['once the press is reported the word reads held, and the dot differs in the next picture', {pictures: [[0, H, small], [20, P, mid], [40, H, full]], events: [['press', 10, H]]}, 2, 1],
    ['once the press is reported the word reads none: no dot before, a dot in the next picture', {pictures: [[0, N, null], [20, P, mid], [40, P, full], [60, H, full]], events: [['press', 10, N]]}, 2, 1],
    ['no dot before the press, one after it, the word pending', {pictures: [[0, N, null], [20, P, mid], [40, H, full], [60, H, full]], events: [['press', 10, P]]}, 2, 0],
    ['once the press\'s end is reported the word reads held, and the dot differs in the next picture', {pictures: [[0, H, small], [20, P, full], [40, H, full], [120, P, small], [140, H, small]], events: [['press', 10, P], ['press-end', 100, H]]}, 2, 1],
    ['a picture reads held and the dot differs in the next, no report between', {pictures: [[0, H, small], [20, H, mid], [40, P, full], [60, H, full]], events: [['press', 10, P]]}, 2, 1],
    ['a picture reads none and the dot differs in the next, no report between', {pictures: [[0, H, small], [20, P, mid], [40, N, full], [60, H, small]], events: [['press', 10, P]]}, 3, 1],
    ['the dot stands whole while down and changes only across the lift: the picture before the lift decides nothing', {pictures: [[0, H, small], [20, P, full], [40, H, full], [120, P, small], [140, H, small]], events: [['press', 10, P], ['press-end', 100, P]]}, 2, 0],
    ['the dot does not change at the press\'s end: the word there decides nothing', {pictures: [[0, H, small], [20, P, full], [40, H, full], [120, H, full]], events: [['press', 10, P], ['press-end', 100, H]]}, 1, 0],
    ['no picture after the press: nothing to judge', {pictures: [[0, H, small]], events: [['press', 10, H]]}, 0, 0],
    ['a dot that changes before the press is not the press\'s answer', {pictures: [[-40, H, mid], [-20, H, small], [0, H, small], [20, P, full], [40, H, full]], events: [['press', 10, P]]}, 1, 0],
    ['the strength alone changes and the word reads held', {pictures: [[0, H, small], [20, P, {r: 7, strength: 0.5}], [40, H, {r: 7, strength: 0.7}], [60, H, {r: 7, strength: 1}], [80, H, {r: 7, strength: 1}]], events: [['press', 10, P]]}, 3, 1],
  ];
  for (const [name, l, judged, faults] of logs) { const got = wordWhileMoving({events: l.events.map(([type, heard, word]) => ({type, heard, word})), pictures: l.pictures.map(([at, word, dot]) => ({at, word, dot}))}), ok = got?.judged === judged && got?.faults?.length === faults;
    if (!ok) wrong.push('the word: ' + name + ': read ' + got?.judged + ' moments judged and ' + got?.faults?.length + ' faults, should read ' + judged + ' and ' + faults);
    say?.((ok ? 'ok    | ' : 'WRONG | ') + 'the word: ' + name + ' | ' + JSON.stringify(l) + ' | moments judged ' + got?.judged + ' | faults ' + JSON.stringify(got?.faults ?? null)); }
  return wrong; };
{ const alone = process.argv[2] === '--reading', wrong = [...checkTheReading(alone ? l => console.log(l) : null), ...checkTheWord(alone ? l => console.log(l) : null)];
  console.log('the reading, on made-up logs |', wrong.length ? 'WRONG ' + JSON.stringify(wrong) : 'as it should read');
  if (alone) process.exit(wrong.length ? 1 : 0);
  if (wrong.length) { console.log('the smoke\'s own reading is wrong: nothing was built or pressed'); process.exit(1); } }

const out = resolve(process.argv[2] ?? '');
if (!process.argv[2] || existsSync(out) || out.startsWith(resolve('.') + '/')) throw Error('Give a new folder outside the repo');
mkdirSync(out, {recursive: true});
const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
const path = code => cfg.routes.app + cfg.screens.find(s => s.code === code).address;
const row6 = cfg.motion.interactions.find(i => i.n === 6), feedbackMs = cfg.motion.feedbackMs, fingertip = cfg.layout.minTouchPx;
const wanted = (process.env.HAIRLINE_SMOKE_SIZES ?? 'wide,medium,tablet,phone').split(','), only = process.env.HAIRLINE_SMOKE_CASE ?? '';

const spot = 'speed-channel-2';
const fixtureLabels = {'FI-4': [
  {id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'},
  {id: spot, anchor: spot, value: 'cases.wren.speeds.channel2', show: 'dwell'},
]};
const dist = join(out, 'dist');
await buildInto(out, {logLevel: 'error', plugins: [{name: 'fixture-dwell-labels', enforce: 'pre', transform(code, id) {
  if (!id.split('?')[0].endsWith('/config/showcase.json')) return null;
  const c = JSON.parse(code); c.layout.hairlines.labels = fixtureLabels; return JSON.stringify(c);
}}]});
// buildInto runs the build line of package.json step by step and stops at the first step that fails: past this line every step has exited 0.
const built = {command: buildSteps().map(s => s.step).join(' && '), by: 'buildInto of src/app/smoke-build.mjs', bundle: 'the bundle into the run folder\'s dist, with this smoke\'s labels added to config in memory', exit: 0};
console.log('build |', built.command, '| by', built.by, '|', built.bundle, '| exit', built.exit);
const server = await preview({logLevel: 'error', build: {outDir: dist}, preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const report = {FIXTURE: 'the spot (two made-up sites written into the scene\'s own drawn events, a dwell label added to config in memory)', REAL: 'the pictures and their times, the press and its end, the pictures asked for (the scene\'s code)', BUILT: true,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), fromConfig: {feedbackMs, downMs: row6.ms.down, releaseMs: row6.ms.release, scale: row6.values.scale, fingertipPx: fingertip, reducedFadeMs: cfg.motion.reduced.fadeMs},
  sizes: {}, errors: [], failed: [], notShownOnThisMachine: [], picturesWithOneTime: []};
if (red) report.RED = red;
const round = (n, to = 10) => n === null || n === undefined ? null : Math.round(n * to) / to, wait = ms => new Promise(r => setTimeout(r, ms));
const holdMs = 400, half = Math.ceil(fingertip / 2) + 10;
// The controls (the smoke's own measures, not product values): how long pictures are read at rest, and the fewest read (waited for past that time, up to
// the smoke's patience); how long the last of them is then waited for in a captured picture; the rest after it, so that a held page has drawn nothing
// for a second before the down; and how long past the capture control's time a press is still held, so that it is held longer than that.
// The window and the fewest are long (lead, 4:50 PM MT, 5 December 2026): each control is the greatest of what was read, a press's own wait can pass the
// greatest of few by chance, and a FAIL by C stands. More read makes that rarer, not impossible.
const controlMs = 12000, controlLeast = 32, controlWaitMs = 3000, restMs = 1100, holdPastMs = 20;
// The smoke's own square in the page's corner: its side in px, and how a picture's number is written in its colour
// (red and green in `step`s of 255, `levels` of each; blue fixed, read to within `slack`).
const corner = {px: 10, levels: 64, step: 4, blue: 200, slack: 3};
// On a moving page this machine gives the page about one picture a second, so a fixed wait can end before there is anything
// to read. There the smoke waits for the evidence itself, up to this long (the smoke's own patience, not a product value):
// while down, for two captured pictures stamped after the dot was written; after the lift, for the label's line and text.
const patienceMs = 8000;
const until = async (ready, capMs) => { const end = Date.now() + capMs; while (Date.now() < end && !(await ready())) await wait(50); };

/** What the page is made to note, before any of its own code runs. */
const inPage = ({spot, red, corner}) => {
  window.__hand = []; window.__press = []; window.__drawn = []; window.__sites = null;
  // The browser's own report of its long tasks (the main thread held for 50 ms or more), from the load on. Printed only.
  window.__long = [];
  try { new PerformanceObserver(list => { for (const e of list.getEntries()) window.__long.push({start: e.startTime, ms: e.duration}); }).observe({type: 'longtask', buffered: true}); } catch { window.__long = null; }
  const part = (id, p) => document.querySelector('[data-hairline-part="' + p + '"][data-hairline-id="' + id + '"]');
  // FIXTURE: the made-up sites, placed on the picture's own envelope, written into the scene's own event before the layer hears it.
  window.addEventListener('priorbeat:drawn', e => {
    const d = e.detail, at = performance.now();
    if (d && Array.isArray(d.envelope) && window.__sites) { const [l, t, r, b] = d.envelope;
      const made = window.__sites.map(([id, u, v]) => { const p = [l + (r - l) * u, t + (b - t) * v]; return {id, screen: p, rest: p, travel: 0, depth: 0, facing: true}; });
      try { d.anchors = made; d.FIXTURE = 'the sites'; } catch { /* read below */ }
      if (d.anchors !== made) window.__notWritten = true; }
    window.__drawn.push({at, pictureMs: d?.pictureMs ?? null, waveMs: d?.frame?.timeMs ?? null, envelope: Array.isArray(d?.envelope), sites: d?.FIXTURE === 'the sites' && !window.__notWritten});
  }, true);
  // After the layer has taken the picture (a bubbling event reaches the window last): what the page then holds.
  const lengthOf = l => l ? Math.hypot(Number(l.getAttribute('x2')) - Number(l.getAttribute('x1')), Number(l.getAttribute('y2')) - Number(l.getAttribute('y1'))) : null;
  const numberOf = t => t?.firstElementChild ? Number(t.firstElementChild.style.opacity) : null;
  // The layer's word as the page holds it now, on the layer's own element.
  const wordNow = () => document.querySelector('[data-hairline-layer]')?.getAttribute('data-hairlines') ?? null;
  window.addEventListener('priorbeat:drawn', () => { const entry = window.__drawn.at(-1), b = document.querySelector('button[data-hairline-spot="' + spot + '"]'), dot = part(spot, 'dot');
    Object.assign(entry, {done: performance.now(), word: wordNow(), mark: b?.getAttribute('data-hairline-press') ?? null, selected: b?.getAttribute('aria-pressed') === 'true',
      // While a press is open: whether the spot's button in the page is still the element that was pressed (the scene judges the lift against that element).
      button: !window.__pressed ? null : !b ? 'none in the page' : b === window.__pressed ? 'the one pressed' : 'ANOTHER',
      dot: dot ? {r: Number(dot.getAttribute('r')), strength: Number(dot.getAttribute('fill-opacity')), state: dot.getAttribute('data-hairline-state')} : null, line: !!part(spot, 'line'), label: !!part(spot, 'label'), lineLength: lengthOf(part(spot, 'line')), number: numberOf(part(spot, 'label'))});
    // The smoke's own square, for the control: coloured with this picture's number in the same task as the layer's own writing. Not the product's.
    const n = window.__drawn.length - 1; let square = document.getElementById('smoke-answer-corner');
    if (!square) { square = document.createElement('div'); square.id = 'smoke-answer-corner'; square.style.cssText = 'position:fixed;left:0;top:0;width:' + corner.px + 'px;height:' + corner.px + 'px;z-index:2147483647;pointer-events:none'; document.body.append(square); }
    square.style.background = 'rgb(' + (n % corner.levels) * corner.step + ',' + (Math.floor(n / corner.levels) % corner.levels) * corner.step + ',' + corner.blue + ')';
    // The control on a held page: one more picture asked for at each picture, by the scene's own public request.
    if (window.__ask) document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:picture')); });
  // The element a pointer came down on, kept until it is let go; and at the lift, what lies under the point, as the scene asks it.
  window.addEventListener('pointerdown', e => { window.__pressed = e.target?.closest?.('button[data-hairline-spot]') ?? null; }, true);
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, e => { const under = document.elementFromPoint(e.clientX, e.clientY), was = window.__pressed;
    window.__lift = {pressedStillInThePage: !!was && was.isConnected, underThePoint: !under ? 'nothing' : under === was ? 'the element pressed' : under.getAttribute?.('data-hairline-spot') ? 'another button of the spot ' + under.getAttribute('data-hairline-spot') : under.tagName.toLowerCase()};
    window.__pressed = null; }, true);
  for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'click']) window.addEventListener(type, e => { window.__hand.push({type, stamp: e.timeStamp, handed: performance.now(), kind: e.pointerType ?? '', made: e.detail, onSpot: !!e.target?.closest?.('button[data-hairline-spot]')}); }, true);
  for (const type of ['priorbeat:press', 'priorbeat:press-end']) {
    window.addEventListener(type, e => { window.__press.push({type: type.replace('priorbeat:', ''), heard: performance.now(), why: e.detail?.why ?? null, spot: e.detail?.spot ?? null, pageMs: e.detail?.pageMs ?? null});
      if (red === 'unheard' && type === 'priorbeat:press') e.stopImmediatePropagation(); }, true);
    window.addEventListener(type, () => { const b = document.querySelector('button[data-hairline-spot="' + spot + '"]'); Object.assign(window.__press.at(-1), {markAfter: b?.getAttribute('data-hairline-press') ?? null, selectedAfter: b?.getAttribute('aria-pressed') === 'true', wordAfter: wordNow()}); });
  }
  if (red === 'unseen') document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '[data-hairline-part][data-hairline-id="' + spot + '"]{visibility:hidden !important}'; document.head.append(s); });
};

// `judge`: which reading in the pixels counts as the first painted difference.
// 'any': the page is otherwise still, so any pixel at the place that differs from the picture before the down is the answer's.
// 'middle': the page changes by itself at the place (the wave runs, or the light follows the mouse), so the answer is read
//   at the pixel in the spot's middle, which the dot covers whole: a picture counts only where that pixel has the dot's
//   own colour to within `clearLevels` and went towards it (the lead, 3:01 PM MT, 5 December 2026). Going towards it by
//   more than `clearLevels` was taken before, and another light passed for the dot: with the dot's write taken away the
//   pixel still went 14 to 16 levels towards the dot's colour and stood 179 levels from it. Under full motion the dot
//   stands at full strength in its first picture (press.ts), so its colour is not waited for; the reduced fade is read by 'any'.
const cases = [
  {name: 'wave held, finger', by: 'touch', held: true, reduced: false, judge: 'any'},
  {name: 'wave held, mouse, down as it arrives', by: 'mouse', held: true, reduced: false, judge: 'middle'},
  {name: 'wave held, mouse, down after the hover has shown the label', by: 'mouse', hover: true, held: true, reduced: false, judge: 'any'},
  {name: 'wave running, finger', by: 'touch', held: false, reduced: false, judge: 'middle'},
  {name: 'reduced motion, wave held, finger', by: 'touch', held: true, reduced: true, judge: 'any'},
];
/** A difference of more than this many levels of 255 in a pixel is called clear. The smoke's own measure, not a product value. */
const clearLevels = 8;

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!wanted.includes(name)) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    const row = report.sizes[name] = {viewport: [width, height], cases: []};
    for (const kind of cases) {
      if (only && !kind.name.includes(only)) continue;
      const line = {case: kind.name};
      row.cases.push(line);
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: true, isMobile: width < 1000, reducedMotion: kind.reduced ? 'reduce' : 'no-preference'});
      try {
        await context.addInitScript(inPage, {spot, red, corner});
        const page = await context.newPage(), cdp = await context.newCDPSession(page);
        page.on('pageerror', e => report.errors.push(name + ', ' + kind.name + ': ' + e.message));
        await page.goto(base + path('FI-4'));
        await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 60000});
        await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
        await page.evaluate(spot => { window.__sites = [['speed-healthy', 0.34, 0.40], [spot, 0.5, 0.62]]; }, spot);
        if (kind.held) { line.waveHeld = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Pause wave"]'); if (!b) return false; b.click(); return true; }); }
        // The spot comes with the first picture that has an envelope; a held page draws one when the layer asks.
        await page.evaluate(() => document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:picture')));
        await page.locator('button[data-hairline-spot="' + spot + '"]').waitFor({state: 'attached', timeout: 30000});
        // Let the load label finish arriving and the page come to rest.
        await wait(kind.held ? 2500 : 1500);
        const at = await page.evaluate(spot => { const b = document.querySelector('button[data-hairline-spot="' + spot + '"]'); if (!b) return null; const r = b.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2];
          return {c, onTop: document.elementFromPoint(c[0], c[1]) === b, widthPx: r.width, notWritten: !!window.__notWritten}; }, spot);
        if (!at || !at.onTop || at.notWritten) throw Error('the spot is not in the page, is covered, or the made-up sites could not be written: ' + JSON.stringify(at));
        const [x, y] = at.c;
        // The dot's own colour, read from a dot that is in the page (the label shown at load).
        const colour = await page.evaluate(() => { const d = document.querySelector('[data-hairline-part="dot"]'); return d ? getComputedStyle(d).fill : null; });
        const dotRgb = /^rgba?\(/.test(colour ?? '') ? colour.match(/[\d.]+/g).slice(0, 3).map(Number) : null;
        if (!dotRgb) throw Error('the dot\'s colour could not be read: ' + colour);
        if (kind.hover) { await page.mouse.move(x - 60, y - 60); await wait(100); await page.mouse.move(x, y); await wait(2500);
          line.shownByTheHoverBeforeTheDown = await page.evaluate(spot => !!document.querySelector('[data-hairline-part="label"][data-hairline-id="' + spot + '"]'), spot); }
        line.spot = {middle: at.c.map(v => round(v)), widthPx: round(at.widthPx)};

        // The browser's own captured pictures, each with the time the browser stamped on it, put on the page's clock.
        const origin = await page.evaluate(() => performance.timeOrigin), pictures = [];
        cdp.on('Page.screencastFrame', f => { pictures.push({t: f.metadata.timestamp * 1000 - origin, data: f.data}); cdp.send('Page.screencastFrameAck', {sessionId: f.sessionId}).catch(() => {}); });
        await cdp.send('Page.startScreencast', {format: 'png', everyNthFrame: 1});
        await wait(500);
        // THE CONTROL, at rest before the press: which of the scene's pictures each captured picture shows (the smoke's square), and so how long
        // after the page was done with a picture the first captured picture showing it, or a later one, is stamped. The greatest is the figure.
        const shows = async p => { if (p.shows === undefined) { const image = sharp(Buffer.from(p.data, 'base64')), at = Math.round(corner.px / 2 * (await image.metadata()).width / width);
            const px = await image.extract({left: at, top: at, width: 1, height: 1}).ensureAlpha().raw().toBuffer();
            p.shows = Math.abs(px[2] - corner.blue) > corner.slack ? null : Math.round(px[0] / corner.step) + corner.levels * Math.round(px[1] / corner.step); }
          return p.shows; };
        const controlBegan = Date.now(), from = await page.evaluate(held => { const from = window.__drawn.length; if (held) { window.__ask = true; document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:picture')); } return from; }, kind.held);
        await wait(controlMs);
        await until(() => page.evaluate(({from, least}) => window.__drawn.length - from >= least, {from, least: controlLeast}), patienceMs);
        const atRest = await page.evaluate(from => { window.__ask = false; return window.__drawn.slice(from).map(d => ({at: d.at, done: d.done})); }, from), captured = pictures.length;
        if (from + atRest.length > corner.levels * corner.levels) throw Error('more pictures than the smoke\'s square can number: ' + (from + atRest.length));
        const shownAfter = async n => { for (const p of pictures) if ((await shows(p)) !== null && p.shows >= n) return p; return null; };
        if (atRest.length) await until(async () => !!(await shownAfter(from + atRest.length - 1)), controlWaitMs);
        const waits = []; for (let i = 0; i < atRest.length; i++) { const p = await shownAfter(from + i); waits.push(p ? p.t - atRest[i].done : null); }
        const enough = atRest.length >= controlLeast, few = 'fewer than ' + controlLeast + ' pictures at rest: ' + atRest.length, neverCaptured = waits.filter(w => w === null).length, sorted = waits.filter(w => w !== null).sort((a, b) => a - b);
        const control = enough && !neverCaptured ? Math.max(...waits) : null, pictureGaps = atRest.slice(1).map((d, i) => d.at - atRest[i].at).sort((a, b) => a - b), pictureControl = enough ? pictureGaps.at(-1) : null;
        line.control = {state: kind.held ? 'wave held, pictures asked back to back' : 'wave running', pictures: atRest.length, overMs: round(atRest.length ? atRest.at(-1).at - atRest[0].at : 0), capturedPictures: captured,
          picture: {figureMs: round(pictureControl), gaps: pictureGaps.length, msFromOnePictureToTheNext: pictureGaps.length ? {least: round(pictureGaps[0]), middle: round(pictureGaps[pictureGaps.length >> 1]), greatest: round(pictureGaps.at(-1))} : null, notMeasuredBecause: enough ? null : few},
          capture: {figureMs: round(control), pictures: sorted.length, neverCapturedInTheWait: neverCaptured, msFromThePageDoneToCaptured: sorted.length ? {least: round(sorted[0]), middle: round(sorted[sorted.length >> 1]), greatest: round(sorted.at(-1))} : null,
            // Every wait, in the order read (null: in no captured picture in the wait). Nothing is decided on them: kept so that the tail can be read from a run.
            waitsMsInTheOrderRead: waits.map(w => round(w)),
            notMeasuredBecause: control !== null ? null : !enough ? few : neverCaptured + ' of the pictures were in no captured picture ' + controlWaitMs + ' ms on'}};
        await wait(restMs);
        line.control.addedToTheRunMs = Date.now() - controlBegan;
        if (kind.held) line.sceneDrawsInTheLastSecondBeforeTheDown = await page.evaluate(() => { const now = performance.now(); return window.__drawn.filter(d => now - d.at < 1000).length; });
        const mark = await page.evaluate(() => ({hand: window.__hand.length, press: window.__press.length, drawn: window.__drawn.length}));

        // The press's answer in the scene's own record, as the page then holds it: the first picture after the down in which the dot's radius is not the one before the down.
        const answeringLeftMs = () => page.evaluate(({m, control}) => { const handed = window.__hand.slice(m.hand).find(h => h.type === 'pointerdown')?.handed; if (handed === undefined) return null;
          const before = window.__drawn.filter(d => d.at < handed && d.done !== undefined).at(-1)?.dot ?? null, answering = window.__drawn.find(d => d.at >= handed && d.dot && d.done !== undefined && (!before || d.dot.r !== before.r));
          return answering ? answering.done + control - performance.now() : null; }, {m: mark, control});
        const hold = async () => { await wait(holdMs);
          if (!kind.held) await until(async () => { const written = await page.evaluate(m => window.__drawn.slice(m.drawn).find(d => d.dot)?.done ?? null, mark); return written !== null && pictures.filter(p => p.t > written).length >= 2; }, patienceMs);
          // C tells a late answer from none only where the press was held longer than the capture control's time past the scene's first answering picture: held until then.
          // Where the record has no answering picture, or the capture control was not measured, the hold is as of old.
          const left = control === null ? null : await answeringLeftMs(); if (left !== null && left + holdPastMs > 0) await wait(left + holdPastMs); };
        if (kind.by === 'touch') {
          const touch = (type, px, py) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: px, y: py, id: 1, radiusX: 1, radiusY: 1, force: 1}]});
          await touch('touchStart', x, y); await hold(); await touch('touchEnd', 0, 0);
        } else { if (!kind.hover) { await page.mouse.move(x - 60, y - 60); await wait(100); await page.mouse.move(x, y); }
          await page.mouse.down(); await hold(); await page.mouse.up(); }
        await wait(1500);
        if (!kind.held) await until(() => page.evaluate(() => { const up = window.__hand.findLast(h => h.type === 'pointerup'); return !!up && window.__drawn.some(d => d.at >= up.handed && d.label && d.line); }), patienceMs);
        await cdp.send('Page.stopScreencast');

        const seen = await page.evaluate(m => ({hand: window.__hand.slice(m.hand), press: window.__press.slice(m.press), drawn: window.__drawn.slice(m.drawn), drawnBefore: window.__drawn.slice(Math.max(0, m.drawn - 3), m.drawn), long: window.__long}), mark);
        const down = seen.hand.find(h => h.type === 'pointerdown'), up = seen.hand.find(h => h.type === 'pointerup'), click = seen.hand.find(h => h.type === 'click' && h.onSpot);
        const press = seen.press.find(p => p.type === 'press'), end = seen.press.find(p => p.type === 'press-end');
        if (!down || !press) throw Error('the down was not handed to the page or the scene reported no press: ' + JSON.stringify({hand: seen.hand, press: seen.press}));
        const handed = down.handed, lifted = up?.handed ?? end?.heard ?? Infinity;

        // In the pixels at the place: a square that holds the fingertip's circle, round the spot's middle.
        const region = async picture => { const image = sharp(Buffer.from(picture.data, 'base64')), meta = await image.metadata(), k = meta.width / width, h = Math.round(half * k);
          const left = Math.max(0, Math.round(x * k) - h), top = Math.max(0, Math.round(y * k) - h), w = Math.min(2 * h, meta.width - left), ht = Math.min(2 * h, meta.height - top);
          return {k, left, top, w, data: await image.extract({left, top, width: w, height: ht}).ensureAlpha().raw().toBuffer()}; };
        /** Two pictures of the place: how many pixels differ, how many clearly, how far the farthest of each lies from the spot's middle, and the middle pixel against the dot's colour. */
        const differ = (a, b) => { let any = 0, clear = 0, farthest = 0, farthestClear = 0;
          for (let i = 0; i < a.data.length; i += 4) { const d = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2])); if (!d) continue;
            const p = i / 4, far = Math.hypot((a.left + p % a.w + 0.5) / a.k - x, (a.top + Math.floor(p / a.w) + 0.5) / a.k - y);
            any++; farthest = Math.max(farthest, far); if (d > clearLevels) { clear++; farthestClear = Math.max(farthestClear, far); } }
          const fromDot = r => { const i = 4 * ((Math.floor(y * r.k) - r.top) * r.w + Math.floor(x * r.k) - r.left); return Math.max(...dotRgb.map((c, j) => Math.abs(r.data[i + j] - c))); };
          return {any, clear, farthest, farthestClear, middleFromTheDotsColour: fromDot(b), towards: fromDot(a) - fromDot(b)}; };
        const earlier = pictures.filter(p => p.t < handed), before = earlier.at(-1), after = pictures.filter(p => p.t >= handed);
        let first = null, whileDown = null, byItself = null, judgedBy = kind.judge;
        if (before) { const baseline = await region(before);
          // How much the middle pixel changes by itself: the pictures before the down against the last of them.
          byItself = 0; for (const p of earlier.slice(-6, -1)) byItself = Math.max(byItself, Math.abs(differ(baseline, await region(p)).towards));
          const is = d => judgedBy === 'any' ? d.any > 0 : d.middleFromTheDotsColour <= clearLevels && d.towards > 0;
          for (let i = 0; i < after.length; i++) { const d = differ(baseline, await region(after[i])); if (is(d)) { first = {i, t: after[i].t, ...d}; break; } }
          // The last picture while the pointer was still down: the down's own time has run by then.
          const last = after.filter(p => p.t < lifted).at(-1); if (last) whileDown = differ(baseline, await region(last));
          await sharp(Buffer.from(before.data, 'base64')).toFile(join(out, name + '-FIXTURE-' + kind.name.replace(/[ ,]+/g, '-') + '-before-the-down.png'));
          if (first) await sharp(Buffer.from(after[first.i].data, 'base64')).toFile(join(out, name + '-FIXTURE-' + kind.name.replace(/[ ,]+/g, '-') + '-first-changed-picture.png')); }
        // The machine's: the time from one captured picture to the next, before the down.
        const gaps = earlier.slice(1).map((p, i) => p.t - earlier[i].t).sort((a, b) => a - b), pictureEveryMs = gaps.length ? gaps[gaps.length >> 1] : null;

        // From the scene's pictures: the first drawn event after the down, and the first that has the dot in the page.
        const drawnAfter = seen.drawn.filter(d => d.at >= handed), withDot = drawnAfter.findIndex(d => d.dot), firstDot = withDot < 0 ? null : drawnAfter[withDot];
        const downDots = drawnAfter.filter(d => d.dot && d.at < lifted), lastDown = downDots.at(-1), afterLift = seen.drawn.filter(d => d.at >= lifted);
        const capturedAfterTheDot = firstDot ? after.filter(p => p.t > firstDot.done && p.t < lifted).length : 0;
        // The press's answer in the scene's own record: the first picture after the down in which the dot's radius is not the one the page held before
        // the down (no dot before the down: the first with a dot), and when the layer had written it. And the pictures captured from then to feedbackMs after the down.
        const dotBefore = [...seen.drawnBefore, ...seen.drawn].filter(d => d.at < handed && d.done !== undefined).at(-1)?.dot ?? null;
        const begun = drawnAfter.find(d => d.dot && d.done !== undefined && (!dotBefore || d.dot.r !== dotBefore.r)) ?? null;
        const begunInTime = !!begun && begun.done - handed <= feedbackMs, capturedInTime = begun ? after.filter(p => p.t > begun.done && p.t - handed <= feedbackMs) : [];
        // Of the captured pictures after the down: the last one without the answer before the first one with it (every one, where none holds it).
        const lastWithout = first ? (first.i ? after[first.i - 1] : null) : after.at(-1) ?? null;
        const stamps = {lastWithoutTheAnswerMsAfterHanded: lastWithout ? round(lastWithout.t - handed) : null, firstWithTheAnswerMsAfterHanded: first ? round(first.t - handed) : null};
        const far = (a, b) => kind.judge === 'any' ? Math.max(a.farthest, b?.farthest ?? 0) : Math.max(a.farthestClear, b?.farthestClear ?? 0);
        const sinceLift = is => { const d = afterLift.find(is); return d ? round(d.done - lifted) : null; };
        Object.assign(line, {
          handedTheDown: {machineDelayFromTheBrowsersStampMs: round(handed - down.stamp), pressReportedMsAfterHanded: round(press.heard - handed), pressPageMsIsTheBrowsersStamp: Math.abs(press.pageMs - down.stamp) < 0.01},
          firstPaintedDifference: first ? {judgedBy, msAfterTheDownWasHanded: round(first.t - handed), msAfterTheBrowsersStamp: round(first.t - down.stamp), picturesFromTheDownToIt: first.i + 1, insideFeedbackMs: first.t - handed <= feedbackMs,
            pixelsThatDiffer: first.any, pixelsThatDifferClearly: first.clear, middlePixelLevelsFromTheDotsColour: first.middleFromTheDotsColour, middlePixelWentTowardsItByLevels: first.towards} : {judgedBy, none: true},
          capturedStamps: stamps,
          hadPictureBeforeTheDown: !!before, picturesCapturedAfterTheDown: after.length, machine: {aCapturedPictureEveryMsBeforeTheDown: round(pictureEveryMs), middlePixelChangesByItselfByLevels: byItself},
          fromTheScenesPictures: {drawnAfterTheDown: drawnAfter.length, firstWithTheDot: firstDot ? {nth: withDot + 1, pictureMsAfterTheBrowsersStamp: round(firstDot.pictureMs - down.stamp), writtenMsAfterHanded: round(firstDot.done - handed), strength: firstDot.dot.strength, radiusPx: firstDot.dot.r, state: firstDot.dot.state} : null,
            // The machine's: how long the scene took to draw the first picture after the down (from the handing to that picture's event).
            firstPictureEventMsAfterHanded: drawnAfter[0] ? round(drawnAfter[0].at - handed) : null,
            radiusWhileDownPx: lastDown ? {first: downDots[0].dot.r, last: lastDown.dot.r, lastOverFirst: round(lastDown.dot.r / downDots[0].dot.r, 1000)} : null,
            strengthWhileDown: downDots.length ? {first: downDots[0].dot.strength, last: lastDown.dot.strength} : null,
            waveTimeStoodStill: kind.held ? new Set(seen.drawn.map(d => d.waveMs)).size <= 1 : null},
          // Each of the scene's pictures while the pointer was down: [ms after the down was handed, its own time in ms after the browser's stamp, the dot's radius, its strength, whether it carried an envelope, whether the made-up sites were in it, whether the spot's button is still the one pressed]; and when each captured picture came, in ms after the handing.
          trace: {scene: drawnAfter.filter(d => d.at < lifted).slice(0, 12).map(d => [round(d.at - handed), round(d.pictureMs - down.stamp), d.dot?.r ?? null, d.dot?.strength ?? null, d.envelope ? 'envelope' : 'NO ENVELOPE', d.sites ? 'the made-up sites' : 'NOT THE MADE-UP SITES', d.button ?? null]), captured: after.slice(0, 12).map(p => round(p.t - handed)), capturedBetweenTheDotAndTheLift: capturedAfterTheDot, liftedAfterMs: round(lifted - handed)},
          // Printed, and nothing passes on it (the lead, 1:23 PM MT, 5 December 2026): from the down's handing to the lift, when each of the scene's
          // pictures came, and every long task the browser reports that ran in that time (one that began before the down and ended after it is among them).
          // A long task in the gap before the first painted difference says the page's own work held the picture; none says the machine gave no picture.
          afterTheDown: {untilTheLiftMs: Number.isFinite(lifted) ? round(lifted - handed) : null, scenePicturesMsAfterHanded: drawnAfter.filter(d => d.at < lifted).map(d => round(d.at - handed)), capturedPicturesMsAfterHanded: after.filter(p => p.t < lifted).map(p => round(p.t - handed)),
            longTasks: seen.long === null ? 'this browser gave no longtask observer' : seen.long.filter(t => t.start + t.ms >= handed && t.start < lifted).map(t => ({beganMsAfterHanded: round(t.start - handed), lengthMs: round(t.ms)})),
            longTasksSinceTheLoad: seen.long === null ? null : seen.long.length,
            // What A reads: the dot's radius before the down; the scene's first picture after it with another radius, and when the layer had written it; the captured pictures from then to feedbackMs after the down.
            answerBegun: {radiusBeforeTheDownPx: dotBefore?.r ?? null, radiusPx: begun?.dot.r ?? null, writtenMsAfterHanded: begun ? round(begun.done - handed) : null, atOrUnderFeedbackMs: begunInTime, capturedFromItToFeedbackMs: capturedInTime.map(p => round(p.t - handed))}},
          // Printed, and nothing passes on it.
          theMark: {afterThePressWasReported: press.markAfter, afterItsEnd: end?.markAfter ?? null},
          // After the lift, from the scene's pictures: when the spot first read selected, and when the label's line and its text were first in the page.
          afterTheLiftMs: {selected: sinceLift(d => d.selected), line: sinceLift(d => d.line), label: sinceLift(d => d.label), clickHandedAfterTheLift: click ? round(click.handed - lifted) : null, picturesInTheFirst700Ms: afterLift.filter(d => d.at - lifted < 700).length},
          // Each of the scene's pictures after the lift: ms after the lift when the layer had drawn it, its own time on the page's clock after the lift, the line's length in px, the number's strength, the dot's state.
          afterTheLiftTrace: afterLift.slice(0, 16).map(d => [round(d.done - lifted), d.pictureMs === null ? null : round(d.pictureMs - lifted), d.lineLength === null ? null : round(d.lineLength), d.number, d.dot?.state ?? null]),
          // At the lift, as the scene asks it: is the element that was pressed still in the page, and what lies under the point.
          atTheLift: await page.evaluate(() => window.__lift ?? null),
          selection: {readsSelectedWhileDown: seen.drawn.some(d => d.at < lifted && d.selected) || press.selectedAfter === true, endedAs: end?.why ?? null, clickOnTheSpot: !!click, readsSelectedAfterTheLift: afterLift.some(d => d.selected), labelOpenedAfterTheLift: afterLift.some(d => d.label && d.line)},
          // The named limits of the stand-in look.
          // On a page that is otherwise still every differing pixel is the answer's; elsewhere only the clear ones are counted, and the wave's own are among them.
          limitA_pixelsChangedAtTheDown: first ? (kind.judge === 'any' ? first.any : first.clear) : 0, limitA_pixelsChangedWhileHeldDown: whileDown ? (kind.judge === 'any' ? whileDown.any : whileDown.clear) : null,
          limitA_counted: kind.judge === 'any' ? 'every pixel that differs' : kind.held ? 'pixels that differ clearly' : 'pixels that differ clearly, the wave\'s own among them',
          limitB_farthestChangedPixelFromTheSpotsMiddlePx: first ? round(far(first, whileDown)) : null,
          limitB_aFingertipCoversThemAll: first ? far(first, whileDown) <= fingertip / 2 : null,
        });
        const where = name + ', ' + kind.name + ': ';
        // The reading (A, B, C of the head of this file). Captured pictures that lack the answer decide nothing by themselves; the last stamp without it is printed only.
        const read = readingOf({handed, lifted, pictures: drawnAfter.map(d => ({at: d.at, done: d.done ?? d.at, answer: d === begun})), firstWith: first?.t ?? null, control, pictureControl}, feedbackMs), excepted = read.by.startsWith('A\'s exception');
        line.answer = {reading: read.reading, by: read.by, why: read.why, lastCapturedStampWithoutTheAnswerMsAfterHanded: stamps.lastWithoutTheAnswerMsAfterHanded, firstWithItMsAfterHanded: stamps.firstWithTheAnswerMsAfterHanded,
          captureControlMs: line.control.capture.figureMs, captureControlPictures: line.control.capture.pictures, captureControlNotMeasuredBecause: line.control.capture.notMeasuredBecause,
          pictureControlMs: line.control.picture.figureMs, pictureControlGaps: line.control.picture.gaps, pictureControlNotMeasuredBecause: line.control.picture.notMeasuredBecause,
          scenesFirstAnsweringPictureMsAfterHanded: begun ? round(begun.done - handed) : null, scenesFirstPictureAfterTheDownMsAfterHanded: drawnAfter[0] ? round(drawnAfter[0].at - handed) : null, liftMsAfterHanded: Number.isFinite(lifted) ? round(lifted - handed) : null,
          // A press that takes A's exception: the time from the handing to the scene's first picture, the picture control's figure and how many gaps it was taken from.
          tookAsException: excepted ? {msFromTheHandingToTheScenesFirstPicture: round(drawnAfter[0].at - handed), pictureControlMs: line.control.picture.figureMs, gaps: line.control.picture.gaps} : null};
        // Printed, and nothing passes on it: does the answer arrive in the captured pictures with the smoke's square? The number of the scene's first answering picture, the number
        // the square reads in the first captured picture holding the answer, and how many captured pictures before that one read that number or a later one in the square and yet lack the answer.
        const answering = begun ? mark.drawn + seen.drawn.indexOf(begun) : null; let ahead = null;
        if (answering !== null && before) { ahead = 0; for (const p of after.slice(0, first ? first.i : after.length)) if ((await shows(p)) !== null && p.shows >= answering) ahead++; }
        line.answer.theSquare = {scenesFirstAnsweringPictureIsNumber: answering, firstCapturedPictureWithTheAnswerReads: first ? await shows(after[first.i]) : null, capturedWithThatNumberOrLaterAndWithoutTheAnswer: ahead};
        const said = where + read.reading + ' by ' + read.by + ': ' + read.why + ' | the last captured stamp without the answer ' + stamps.lastWithoutTheAnswerMsAfterHanded + ' ms after the down, the first with it ' + stamps.firstWithTheAnswerMsAfterHanded
          + ', the capture control ' + (control === null ? 'not measured (' + line.control.capture.notMeasuredBecause + ')' : line.control.capture.figureMs + ' ms from ' + line.control.capture.pictures + ' pictures at rest')
          + (read.by === 'C' || read.by === 'B' ? '' : ' | the scene\'s first picture after the down came ' + line.answer.scenesFirstPictureAfterTheDownMsAfterHanded + ' ms after it was handed, the picture control '
            + (pictureControl === null ? 'not measured (' + line.control.picture.notMeasuredBecause + ')' : line.control.picture.figureMs + ' ms from ' + line.control.picture.gaps + ' gaps at rest'));
        // The layer's word while the press's answer still moves: from the scene's reports and its pictures, the last three before the press among them.
        const told = wordWhileMoving({events: seen.press.map(p => ({type: p.type, heard: p.heard, word: p.wordAfter ?? null})),
          pictures: [...seen.drawnBefore, ...seen.drawn].filter(d => d.done !== undefined).map(d => ({at: d.at, word: d.word ?? null, dot: d.dot ? {r: d.dot.r, strength: d.dot.strength} : null}))});
        // Each of the scene's pictures after the down: ms after the down was handed, the word once the layer had drawn it, the dot's radius, its strength.
        line.word = {onceThePressWasReported: press.wordAfter ?? null, onceItsEndWasReported: end ? end.wordAfter ?? null : 'no end reported', momentsJudged: told.judged, faults: told.faults,
          inTheScenesPictures: drawnAfter.slice(0, 24).map(d => [round(d.at - handed), d.word ?? null, d.dot?.r ?? null, d.dot?.strength ?? null]), picturesAfterTheDown: drawnAfter.length};
        for (const fault of told.faults) report.failed.push(where + 'the layer\'s word: ' + fault);
        if (!before) report.failed.push(where + 'no picture was captured before the down');
        else if (read.reading === 'FAIL') report.failed.push(said);
        else if (read.reading === 'NOT SHOWN') report.notShownOnThisMachine.push(said);
        if (!kind.hover && (!firstDot || withDot !== 0)) report.failed.push(where + 'the dot was not in the page in the scene\'s first picture after the down');
        if (line.selection.readsSelectedWhileDown) report.failed.push(where + 'the spot read selected before the lift');
        // A label moves by the pictures' own times. Only where the scene's own pictures carry one time (the picture in which the spot first read selected, then at least one more, none with a later time on the page's clock) has the label had no time to open: not shown here, and not a pass. Each such press is printed, with their count. A label not shown for any other reason is a failure.
        const chosen = afterLift.find(d => d.selected), more = chosen ? afterLift.slice(afterLift.indexOf(chosen) + 1) : [];
        const oneTime = !!chosen && chosen.pictureMs !== null && more.length >= 1 && more.every(d => d.pictureMs !== null && d.pictureMs <= chosen.pictureMs);
        if (!line.selection.readsSelectedAfterTheLift) report.failed.push(where + 'the spot did not read selected after the lift');
        else if (!line.selection.labelOpenedAfterTheLift && oneTime) { const said = where + 'the label did not open in the pictures read: after the picture in which the spot read selected (' + round(chosen.done - lifted) + ' ms after the lift) the scene gave ' + more.length + ' more, each carrying the same time on the page\'s clock'; report.picturesWithOneTime.push(said); report.notShownOnThisMachine.push(said); }
        else if (!line.selection.labelOpenedAfterTheLift) report.failed.push(where + 'the label did not open at the lift');
      } catch (e) { line.error = String(e?.stack ?? e).slice(0, 500); report.errors.push(name + ', ' + kind.name + ': ' + line.error); }
      finally { await context.close(); }
    }
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }

report.built = built;
writeFileSync(join(out, 'FIXTURE-answer-report.json'), JSON.stringify(report, null, 1));
console.log('FIXTURE as to the spot; the pictures, their times, the press and its end are the scene\'s. BUILT. commit', report.commit, '| from config', JSON.stringify(report.fromConfig));
for (const [name, row] of Object.entries(report.sizes)) { console.log('==', name, row.viewport.join('x')); for (const c of row.cases) console.log('  ', JSON.stringify(c)); }
// The same again by itself, printed only: nothing passes on it.
for (const [name, row] of Object.entries(report.sizes)) for (const c of row.cases) if (c.afterTheDown) console.log('after the down |', name + ', ' + c.case, '| the lift', c.afterTheDown.untilTheLiftMs, 'ms after | the scene\'s pictures at ms', JSON.stringify(c.afterTheDown.scenePicturesMsAfterHanded),
  '| captured pictures at ms', JSON.stringify(c.afterTheDown.capturedPicturesMsAfterHanded), '| first painted difference at ms', c.firstPaintedDifference?.msAfterTheDownWasHanded ?? null,
  '| the last captured stamp without the answer', c.capturedStamps?.lastWithoutTheAnswerMsAfterHanded ?? null, '| the first with it', c.capturedStamps?.firstWithTheAnswerMsAfterHanded ?? null, '| long tasks in that time', JSON.stringify(c.afterTheDown.longTasks), '| long tasks since the load', c.afterTheDown.longTasksSinceTheLoad, '| the answer begun', JSON.stringify(c.afterTheDown.answerBegun));
// Each case's reading: the last captured stamp without the answer, the first with it, the control's figure, the reading.
let controlPictures = 0, controlAddedMs = 0;
for (const [name, row] of Object.entries(report.sizes)) for (const c of row.cases) { if (c.control) { controlPictures += c.control.pictures; controlAddedMs += c.control.addedToTheRunMs ?? 0; }
  if (c.answer) console.log('answer |', name + ', ' + c.case, '|', c.answer.reading, 'by', c.answer.by, '| last captured stamp without the answer', c.answer.lastCapturedStampWithoutTheAnswerMsAfterHanded, 'ms after the down | first with it', c.answer.firstWithItMsAfterHanded,
    '| the capture control', c.answer.captureControlMs === null ? 'NOT MEASURED (' + c.answer.captureControlNotMeasuredBecause + ')' : c.answer.captureControlMs + ' ms, the greatest of ' + c.answer.captureControlPictures + ' pictures at rest (' + c.control.state + '; least ' + c.control.capture.msFromThePageDoneToCaptured.least + ', middle ' + c.control.capture.msFromThePageDoneToCaptured.middle + ')',
    '| the picture control', c.answer.pictureControlMs === null ? 'NOT MEASURED (' + c.answer.pictureControlNotMeasuredBecause + ')' : c.answer.pictureControlMs + ' ms, the greatest of ' + c.answer.pictureControlGaps + ' gaps at rest (least ' + c.control.picture.msFromOnePictureToTheNext.least + ', middle ' + c.control.picture.msFromOnePictureToTheNext.middle + ')',
    '| the scene\'s first picture after the down', c.answer.scenesFirstPictureAfterTheDownMsAfterHanded, '| its first answering picture', c.answer.scenesFirstAnsweringPictureMsAfterHanded, '| the lift', c.answer.liftMsAfterHanded,
    '| took A\'s exception', JSON.stringify(c.answer.tookAsException), '| the square', JSON.stringify(c.answer.theSquare), '|', c.answer.why);
  else console.log('answer |', name + ', ' + c.case, '| NOT READ:', c.error ? 'error' : 'no reading'); }
// The layer's word for each press: once the press was reported, once its end was, how many moments at which the answer still moved, each fault, and the word in the scene's pictures after the down.
for (const [name, row] of Object.entries(report.sizes)) for (const c of row.cases) if (c.word) console.log('word |', name + ', ' + c.case, '| once the press was reported', JSON.stringify(c.word.onceThePressWasReported), '| once its end was', JSON.stringify(c.word.onceItsEndWasReported),
  '| moments at which the answer still moved', c.word.momentsJudged, '| of them not pending', c.word.faults.length, JSON.stringify(c.word.faults), '| the scene\'s pictures after the down [ms, word, radius, strength], the first', c.word.inTheScenesPictures.length, 'of', c.word.picturesAfterTheDown, JSON.stringify(c.word.inTheScenesPictures));
console.log('the controls | pictures read at rest over all cases', controlPictures, '| added to the run', controlAddedMs, 'ms');
if (red && !report.failed.length) report.failed.push('RED (' + red + '): the press\'s answer was taken away and no press failed: the smoke\'s fault');
console.log('errors', JSON.stringify(report.errors));
console.log('failed', JSON.stringify(report.failed));
console.log('NOT SHOWN on this machine (not a pass; each a debt by name, owed on a machine with a real graphics card)', JSON.stringify(report.notShownOnThisMachine));
console.log('of these, presses whose label had no time because the scene\'s pictures carried one time:', report.picturesWithOneTime.length, JSON.stringify(report.picturesWithOneTime));
console.log('FIXTURE answer smoke written to', out);
if (red) console.log(redSays);
if (report.errors.length || report.failed.length) process.exitCode = 1;
else if (report.notShownOnThisMachine.length) process.exitCode = 2;
