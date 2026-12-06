// FIXTURE smoke for one thing: a one-move flick that begins on a spot, by finger, run many times at one size.
// Not product evidence and not the judge.
//
// Why: one run in three of the drag smoke's flick case once showed almost no heart pixels changed. This script runs the
// same flick over and over and reads, for each run, what the page heard and what the heart did WHILE it coasted as well
// as where it came to rest: a heart thrown hard can go whole turns round and stop facing as it began, and a picture
// taken only at rest cannot tell that from a turn that was lost.
//
// It makes its own build in the folder it is given, with made-up "show": "dwell" lines added to the config in memory
// (no file in config/ is touched) and made-up anchors sent to the page as the drawn-frame event, so that a spot exists.
// The scene's numbers are imported by name through the repo's build tool.
// The radians a pixel of travel turns the heart are the scene's own function, dragTurnPerPx (src/core/heart-drag.ts): 1 over a
// radius in CSS px that the scene finds once, at the grab, and the page states: the readout's `grab` gives `radiusPx`, `by`
// and `count` (src/core/README.md, "WHAT THE PAGE SAYS OF IT"). A flick coasts, so it is JUDGED BY THE COUNT ALONE (the lead,
// 5 December 2026; src/app/hairlines/turn-reading.ts, judgeCount): `grab` is read before and after each flick, and the page
// must state one grab more. The rule's forecast is worked with the radius stated for that grab; it is printed and judges nothing.
//
// Run from the repo root, with nothing else running on the machine:
//   node src/app/hairlines/smoke-flick.mjs <new folder outside the repo>
//   HAIRLINE_FLICK_RUNS=20 (for each time) HAIRLINE_FLICK_SIZE=tablet HAIRLINE_FLICK_DOWN_TO_UP_MS=60,17 are the defaults.
//   The times are from the down to the lift: 60 is a hand's flick (120 px in 60 ms); 17 is far faster than a hand and shows
//   the scene's rule (let go, the heart keeps its speed), which carries the heart whole turns round. Each event is sent with
//   its own time written on it, so the time is the one named and a run can be made again: 18.6 brings the heart to rest
//   0.2 degrees from where it began. The word `timers` in place of a time leaves the times to this script's own timers,
//   HAIRLINE_FLICK_GAP_MS (8) apart, as the first runs were made.
import {createServer, preview} from 'vite';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildInto, buildSteps} from '../smoke-build.mjs';

const out = resolve(process.argv[2] ?? '');
if (!process.argv[2] || existsSync(out) || out.startsWith(resolve('.') + '/')) throw Error('Give a new folder outside the repo');
mkdirSync(out, {recursive: true});
const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
const path = code => cfg.routes.app + cfg.screens.find(s => s.code === code).address;
// The scene's own thresholds, imported by name from its module (a plain node script cannot import a .ts file, so the
// repo's build tool loads it).
const reader = await createServer({logLevel: 'error', configFile: false, appType: 'custom', server: {middlewareMode: true, hmr: false, ws: false, watch: null}, optimizeDeps: {noDiscovery: true}});
const {PRESS_SLOP_TOUCH_PX: slopFinger, CLICK_AFTER_TURN_MS: afterTurnMs} = await reader.ssrLoadModule('/src/core/spot-press.ts');
const {coastWay, TURN} = await reader.ssrLoadModule('/src/core/heart-turn.ts');
const {dragTurnPerPx} = await reader.ssrLoadModule('/src/core/heart-drag.ts');
const turn = await reader.ssrLoadModule('/src/app/hairlines/turn-reading.ts');
await reader.close();
if (![slopFinger, afterTurnMs].every(Number.isFinite) || typeof coastWay !== 'function' || !Number.isFinite(TURN?.coastMaxMs)) throw Error('the scene does not export the names this smoke reads');
if (typeof dragTurnPerPx !== 'function') throw Error('src/core/heart-drag.ts does not export dragTurnPerPx by name');
if (typeof turn.judgeCount !== 'function') throw Error('src/app/hairlines/turn-reading.ts does not export judgeCount by name');

const fixtureLabels = {'FI-4': [
  {id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'},
  {id: 'speed-channel-entrance', anchor: 'speed-channel-entrance', value: 'cases.wren.speeds.channel1Entrance', show: 'dwell'},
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
const runs = Number(process.env.HAIRLINE_FLICK_RUNS ?? 20), sizeName = process.env.HAIRLINE_FLICK_SIZE ?? 'tablet', travel = 120, gap = Number(process.env.HAIRLINE_FLICK_GAP_MS ?? 8),
  asked = (process.env.HAIRLINE_FLICK_DOWN_TO_UP_MS ?? '60,17').split(',').map(v => v.trim() === 'timers' ? null : Number(v));
if (!asked.every(v => v === null || v > 0)) throw Error('HAIRLINE_FLICK_DOWN_TO_UP_MS takes times in ms, or the word timers');
const report = {FIXTURE: true, commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), size: sizeName, travelPx: travel, gapMs: gap, downToUpMsAsked: asked,
  fromTheScene: {slopFinger, afterTurnMs, coastMaxMs: TURN.coastMaxMs, halfLifeMs: TURN.halfLifeMs, radiansPerPx: 'dragTurnPerPx(radius) of src/core/heart-drag.ts: 1 over the radius found at the grab', radiusThatServedAtTheGrab: 'the readout\'s grab.radiusPx, read after each flick'}, theTurn: 'JUDGED BY THE COUNT ALONE (src/app/hairlines/turn-reading.ts, judgeCount)', runs: [], errors: [], failed: []};
const round = (n, to = 100) => Math.round(n * to) / to, wait = ms => new Promise(r => setTimeout(r, ms));
const spot = 'speed-channel-entrance';
/** Where the scene's own rule puts the heart after this flick, in whole turns: the travel past the slop, and the coast from the speed it gives. */
const forecast = (downToUpMs, radiusPx) => { const perPx = radiusPx === null ? 0 : dragTurnPerPx(radiusPx); if (!(perPx > 0) || !(downToUpMs > 0)) return null; const turned = (travel - slopFinger) * perPx; return (turned + coastWay(turned / downToUpMs, TURN.coastMaxMs)) / (2 * Math.PI); };

const frameFor = (slot, index) => {
  const h = Math.min(slot.height * 0.62, slot.width * 0.7), w = h * 0.86, cx = slot.left + slot.width / 2, cy = slot.top + slot.height / 2;
  const envelope = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
  const on = (u, v) => [envelope[0] + w * u, envelope[1] + h * v];
  const anchors = [['speed-healthy', on(0.34, 0.40)], ['speed-channel-entrance', on(0.5, 0.62)]].map(([id, rest]) => ({id, rest, screen: rest, travel: 0, facing: true, depth: 0, scenePoint: [0, 0, 0]}));
  return {FIXTURE: true, frame: {index, timeMs: index * 1000 / 60}, pictureMs: index * 1000 / 60, envelope, anchors};
};

try {
  const size = cfg.layout.sizes[sizeName]; if (!size) throw Error('No size named ' + sizeName);
  const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
  const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: true, isMobile: width < 1000});
  report.viewport = [width, height];
  // The scene's own pictures are kept from the layer (a fixture run answers only its made-up frames) and each is read as
  // it is drawn: a small copy of the heart's canvas, so that two pictures can be told apart without a screenshot.
  await context.addInitScript(() => { window.__pics = []; window.__hand = [];
    const small = document.createElement('canvas'); small.width = small.height = 48; const pen = small.getContext('2d', {willReadFrequently: true});
    window.addEventListener('priorbeat:drawn', e => { if (e.detail?.FIXTURE) return; e.stopImmediatePropagation();
      const canvas = document.querySelector('#priorbeat-heart canvas'); let cells = null;
      try { pen.clearRect(0, 0, 48, 48); pen.drawImage(canvas, 0, 0, 48, 48); cells = pen.getImageData(0, 0, 48, 48).data; } catch { cells = null; }
      window.__pics.push({t: performance.now(), ms: typeof e.detail?.pictureMs === 'number' ? e.detail.pictureMs : null, cells}); }, true);
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click']) window.addEventListener(type, e => { window.__hand.push({type, t: e.timeStamp, at: performance.now(), x: Math.round(e.clientX), kind: e.pointerType ?? ''}); }, true); });
  const page = await context.newPage(), cdp = await context.newCDPSession(page);
  page.on('pageerror', e => report.errors.push(e.message));
  await page.goto(base + path('FI-4'));
  await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
  await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
  const slot = await page.evaluate(() => { const r = document.getElementById('priorbeat-heart').getBoundingClientRect(); return {left: r.left, top: r.top, width: r.width, height: r.height}; });
  let index = 0;
  const run = async n => { const frames = Array.from({length: n}, () => frameFor(slot, index++)); return page.evaluate(({frames, spot}) => {
    const heart = document.getElementById('priorbeat-heart'); for (const f of frames) heart.dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: f}));
    return document.querySelector('button[data-hairline-spot="' + spot + '"]')?.getAttribute('aria-pressed') ?? null; }, {frames, spot}); };
  await run(60);
  const at = await page.evaluate(spot => { const b = document.querySelector('button[data-hairline-spot="' + spot + '"]'); if (!b) return null; const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, spot);
  if (!at) throw Error('no spot in the page');
  const [x, y] = at;
  report.waveHeld = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Pause wave"]'); if (!b) return false; b.click(); return true; });
  await wait(1500);
  const clip = {x: Math.max(0, Math.floor(slot.left)), y: Math.max(0, Math.floor(slot.top)), width: Math.floor(Math.min(width, slot.left + slot.width) - Math.max(0, slot.left)), height: Math.floor(Math.min(height, slot.top + slot.height) - Math.max(0, slot.top))};
  report.heartPixels = clip.width * clip.height;
  const shot = async () => { const style = await page.addStyleTag({content: '[data-hairline-layer]{visibility:hidden!important}'}); const png = await page.screenshot({clip}); await style.evaluate(el => el.remove());
    return (await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject: true})).data; };
  const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 8 || Math.abs(a[i + 1] - b[i + 1]) > 8 || Math.abs(a[i + 2] - b[i + 2]) > 8) n++; return n; };
  const touch = (type, px, py, stamp) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: px, y: py, id: 1, radiusX: 1, radiusY: 1, force: 1}], ...(stamp === undefined ? {} : {timestamp: stamp})});
  { const a = await shot(); await wait(400); report.changedWithNoHand = differ(a, await shot()); }

  const grabNow = () => page.evaluate(() => document.getElementById('priorbeat-heart')?.priorbeatReadout?.()?.grab ?? null);
  for (const stamped of asked) for (let n = 1; n <= runs; n++) {
    const grab0 = await grabNow(), before = await shot(), mark = await page.evaluate(() => ({pics: window.__pics.length, hand: window.__hand.length}));
    // Sent without waiting for the page to answer each one, as a quick hand is.
    // When a down-to-up time is asked for, each event is sent with its own time written on it (seconds since 1970), so the
    // time between the down and the lift is the asked one and not what the timers of this script happened to give.
    const t0 = Date.now() / 1000, stamp = part => stamped === null ? undefined : t0 + stamped * part / 1000;
    const pause = stamped === null ? gap : stamped / 2;
    const sent = [touch('touchStart', x, y, stamp(0))]; await wait(pause); sent.push(touch('touchMove', x + travel, y, stamp(0.5))); await wait(pause); sent.push(touch('touchEnd', 0, 0, stamp(1)));
    await Promise.all(sent);
    await wait(TURN.coastMaxMs + 600);
    const pressed = await run(20), settled = await shot(), counted = turn.judgeCount(grab0, await grabNow()), radius = counted.grab.own ? counted.grab.radiusPx : null; await wait(300); const later = await shot();
    if (counted.verdict !== 'PASS') report.failed.push((stamped ?? 'timers') + ' ms, run ' + n + ': the count ' + counted.verdict + ': ' + (counted.why ?? ''));
    const seen = await page.evaluate(m => {
      const hand = window.__hand.slice(m.hand), down = hand.find(h => h.type === 'pointerdown'), up = hand.find(h => h.type === 'pointerup'), moves = hand.filter(h => h.type === 'pointermove');
      const still = window.__pics[m.pics - 1]?.cells ?? null, pics = window.__pics.slice(m.pics);
      const cellsOff = cells => { if (!still || !cells) return null; let n = 0; for (let i = 0; i < cells.length; i += 4) if (Math.abs(cells[i] - still[i]) > 8 || Math.abs(cells[i + 1] - still[i + 1]) > 8 || Math.abs(cells[i + 2] - still[i + 2]) > 8) n++; return n; };
      const lit = still ? (() => { let n = 0; for (let i = 0; i < still.length; i += 4) if (still[i] + still[i + 1] + still[i + 2] > 24) n++; return n; })() : null;
      const after = up ? pics.filter(p => p.t > up.t) : [];
      // The coast on the page's clock. Its pictures are those the page drew after it was handed the release (the wave is held,
      // so nothing else draws). Each is read by its own `pictureMs`, the time the scene gives the picture, less the release's
      // time: the time written on the release, which is the one the scene's rule counts from, and beside it the moment the
      // page was handed the release, which on this machine comes later.
      const coast = up ? pics.filter(p => p.t > up.at && p.ms !== null) : [], r1 = v => Math.round(v * 10) / 10;
      return {hand: hand.map(h => h.type.replace('pointer', '') + '@' + (up ? Math.round((h.t - up.t) * 10) / 10 : Math.round(h.t)) + ':' + h.x).join(' '), kinds: [...new Set(hand.map(h => h.kind).filter(Boolean))].join(','),
        movesHeard: moves.length, cancels: hand.filter(h => h.type === 'pointercancel').length, clicks: hand.filter(h => h.type === 'click').length,
        downToMoveMs: down && moves[0] ? moves[0].t - down.t : null, downToUpMs: down && up ? up.t - down.t : null,
        picturesFromDownToRelease: up && down ? pics.filter(p => p.t >= down.t && p.t <= up.t).length : null, picturesAfterRelease: after.length, lastPictureMsAfterRelease: after.length ? Math.round(after.at(-1).t - up.t) : null,
        cellsOfTheSmallCopyThatHoldTheHeart: lit, cellsChangedInEachPictureAfterTheDown: pics.map(p => cellsOff(p.cells)),
        picturesWithoutPictureMs: pics.filter(p => p.ms === null).length, releaseHandedAfterItsStampMs: up ? r1(up.at - up.t) : null,
        coastPictureMsAfterRelease: coast.map(p => r1(p.ms - up.t)), coastCellsChanged: coast.map(p => cellsOff(p.cells)),
        coastMs: coast.length ? r1(coast.at(-1).ms - up.t) : null, coastMsFromHanded: coast.length ? r1(coast.at(-1).ms - up.at) : null};
    }, mark);
    const cells = seen.cellsChangedInEachPictureAfterTheDown.filter(c => c !== null), turns = forecast(seen.downToUpMs, radius);
    report.runs.push({downToUpMsAsked: stamped ?? 'timers', run: n, theCount: counted.verdict, ...(counted.why ? {why: counted.why} : {}), grab: counted.grab, heartPixelsChangedAtRest: differ(before, settled), heartPixelsChangedAfterRest: differ(settled, later), movesHeard: seen.movesHeard, picturesAfterRelease: seen.picturesAfterRelease,
      lastPictureMsAfterRelease: seen.lastPictureMsAfterRelease, picturesFromDownToRelease: seen.picturesFromDownToRelease, mostCellsChangedInAnyPictureWhileItTurned: cells.length ? Math.max(...cells) : null,
      cellsChangedInTheLastPicture: cells.length ? cells.at(-1) : null, cellsOfTheSmallCopyThatHoldTheHeart: seen.cellsOfTheSmallCopyThatHoldTheHeart, cellsChangedInEachPicture: seen.cellsChangedInEachPictureAfterTheDown,
      downToMoveMs: seen.downToMoveMs === null ? null : round(seen.downToMoveMs), downToUpMs: seen.downToUpMs === null ? null : round(seen.downToUpMs),
      withTheRadiusStatedWholeTurnsNotJudged: turns === null ? null : round(turns, 1000), withTheRadiusStatedDegreesFromWhereItBeganNotJudged: turns === null ? null : round(Math.abs(turns - Math.round(turns)) * 360, 10),
      // The coast's length on the page's clock: the last coasting picture's pictureMs less the release's time, against config's limit.
      coastMsOnThePageClock: seen.coastMs, coastMaxMsFromConfig: TURN.coastMaxMs, coastOverTheLimitMs: seen.coastMs === null ? null : round(Math.max(0, seen.coastMs - TURN.coastMaxMs), 10),
      coastMsFromTheMomentThePageWasHandedTheRelease: seen.coastMsFromHanded, releaseHandedAfterItsStampMs: seen.releaseHandedAfterItsStampMs, coastPictures: seen.coastPictureMsAfterRelease.length,
      picturesWithoutPictureMs: seen.picturesWithoutPictureMs, coastPictureMsAfterRelease: seen.coastPictureMsAfterRelease, coastCellsChanged: seen.coastCellsChanged,
      cancels: seen.cancels, clicks: seen.clicks, pointerKinds: seen.kinds, spotPressedAfter: pressed, hand: seen.hand});
    await wait(afterTurnMs + 200);
  }
  await page.screenshot({path: join(out, sizeName + '-FIXTURE-flick-end.png')});
  await context.close();
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
report.built = built;
writeFileSync(join(out, 'FIXTURE-flick-report.json'), JSON.stringify(report, null, 1));
console.log('==', sizeName, JSON.stringify({viewport: report.viewport, gapMs: gap, downToUpMsAsked: asked, waveHeld: report.waveHeld, heartPixels: report.heartPixels, changedWithNoHand: report.changedWithNoHand, fromTheScene: report.fromTheScene}));
for (const r of report.runs) { const {cellsChangedInEachPicture, hand, coastPictureMsAfterRelease, coastCellsChanged, ...line} = r; console.log('   run', JSON.stringify(line)); console.log('      hand', hand, '| cells changed in each picture', JSON.stringify(cellsChangedInEachPicture));
  console.log('      coast: each picture\'s pictureMs less the release\'s time', JSON.stringify(coastPictureMsAfterRelease), '| cells changed in each', JSON.stringify(coastCellsChanged)); }
console.log('errors', JSON.stringify(report.errors));
console.log('failed', JSON.stringify(report.failed));
console.log('THE COUNT of each flick (one grab more stated by the page):', report.runs.filter(r => r.theCount === 'PASS').length, 'PASS,', report.runs.filter(r => r.theCount === 'FAIL').length, 'FAIL, of', report.runs.length);
console.log('FIXTURE flick smoke written to', out);
if (report.errors.length || report.failed.length) process.exitCode = 1;
