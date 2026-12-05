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
// Ends with exit 1 on any error, on a press with no painted difference, or on one painted later than motion.feedbackMs;
// with exit 2 where the only shortfall is that the machine gave the page its first picture after the down later than
// motion.feedbackMs, and the dot was in that picture; or that the scene's own record has a picture in which the press's
// answer had begun (the dot's radius changed) at or under motion.feedbackMs after the down, every captured picture
// without the answer is stamped before motion.feedbackMs after the down, and the first one with it after (the lead,
// 3:01 PM MT, 5 December 2026: a captured picture without the answer shows only that the answer was not on the screen
// at that stamp); or that a label had no time to open because the scene's own pictures after the lift carried one time
// (each such press printed, with their count). NOT SHOWN here, and not a pass. It fails where a captured picture
// stamped at or after motion.feedbackMs still lacks the answer, where no captured picture ever holds it, and where
// the scene drew no picture with the answer begun inside the time. In every case the last stamp without the answer and
// the first stamp with it are printed.

import {preview} from 'vite';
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
const round = (n, to = 10) => n === null || n === undefined ? null : Math.round(n * to) / to, wait = ms => new Promise(r => setTimeout(r, ms));
const holdMs = 400, half = Math.ceil(fingertip / 2) + 10;
// On a moving page this machine gives the page about one picture a second, so a fixed wait can end before there is anything
// to read. There the smoke waits for the evidence itself, up to this long (the smoke's own patience, not a product value):
// while down, for two captured pictures stamped after the dot was written; after the lift, for the label's line and text.
const patienceMs = 8000;
const until = async (ready, capMs) => { const end = Date.now() + capMs; while (Date.now() < end && !(await ready())) await wait(50); };

/** What the page is made to note, before any of its own code runs. */
const inPage = spot => {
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
  window.addEventListener('priorbeat:drawn', () => { const entry = window.__drawn.at(-1), b = document.querySelector('button[data-hairline-spot="' + spot + '"]'), dot = part(spot, 'dot');
    Object.assign(entry, {done: performance.now(), mark: b?.getAttribute('data-hairline-press') ?? null, selected: b?.getAttribute('aria-pressed') === 'true',
      // While a press is open: whether the spot's button in the page is still the element that was pressed (the scene judges the lift against that element).
      button: !window.__pressed ? null : !b ? 'none in the page' : b === window.__pressed ? 'the one pressed' : 'ANOTHER',
      dot: dot ? {r: Number(dot.getAttribute('r')), strength: Number(dot.getAttribute('fill-opacity')), state: dot.getAttribute('data-hairline-state')} : null, line: !!part(spot, 'line'), label: !!part(spot, 'label'), lineLength: lengthOf(part(spot, 'line')), number: numberOf(part(spot, 'label'))}); });
  // The element a pointer came down on, kept until it is let go; and at the lift, what lies under the point, as the scene asks it.
  window.addEventListener('pointerdown', e => { window.__pressed = e.target?.closest?.('button[data-hairline-spot]') ?? null; }, true);
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, e => { const under = document.elementFromPoint(e.clientX, e.clientY), was = window.__pressed;
    window.__lift = {pressedStillInThePage: !!was && was.isConnected, underThePoint: !under ? 'nothing' : under === was ? 'the element pressed' : under.getAttribute?.('data-hairline-spot') ? 'another button of the spot ' + under.getAttribute('data-hairline-spot') : under.tagName.toLowerCase()};
    window.__pressed = null; }, true);
  for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'click']) window.addEventListener(type, e => { window.__hand.push({type, stamp: e.timeStamp, handed: performance.now(), kind: e.pointerType ?? '', made: e.detail, onSpot: !!e.target?.closest?.('button[data-hairline-spot]')}); }, true);
  for (const type of ['priorbeat:press', 'priorbeat:press-end']) {
    window.addEventListener(type, e => { window.__press.push({type: type.replace('priorbeat:', ''), heard: performance.now(), why: e.detail?.why ?? null, spot: e.detail?.spot ?? null, pageMs: e.detail?.pageMs ?? null}); }, true);
    window.addEventListener(type, () => { const b = document.querySelector('button[data-hairline-spot="' + spot + '"]'); Object.assign(window.__press.at(-1), {markAfter: b?.getAttribute('data-hairline-press') ?? null, selectedAfter: b?.getAttribute('aria-pressed') === 'true'}); });
  }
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
        await context.addInitScript(inPage, spot);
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
        if (kind.held) line.sceneDrawsInTheLastSecondBeforeTheDown = await page.evaluate(() => { const now = performance.now(); return window.__drawn.filter(d => now - d.at < 1000).length; });

        // The browser's own captured pictures, each with the time the browser stamped on it, put on the page's clock.
        const origin = await page.evaluate(() => performance.timeOrigin), pictures = [];
        cdp.on('Page.screencastFrame', f => { pictures.push({t: f.metadata.timestamp * 1000 - origin, data: f.data}); cdp.send('Page.screencastFrameAck', {sessionId: f.sessionId}).catch(() => {}); });
        await cdp.send('Page.startScreencast', {format: 'png', everyNthFrame: 1});
        await wait(500);
        const mark = await page.evaluate(() => ({hand: window.__hand.length, press: window.__press.length, drawn: window.__drawn.length}));

        const hold = async () => { await wait(holdMs); if (kind.held) return;
          await until(async () => { const written = await page.evaluate(m => window.__drawn.slice(m.drawn).find(d => d.dot)?.done ?? null, mark); return written !== null && pictures.filter(p => p.t > written).length >= 2; }, patienceMs); };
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
            // What the NOT SHOWN rule reads: the dot's radius before the down; the scene's first picture after it with another radius, and when the layer had written it; the captured pictures from then to feedbackMs after the down.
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
        if (!before) report.failed.push(where + 'no picture was captured before the down');
        // No picture shows the dot, and the machine captured fewer than two between the dot being written and the lift: the smoke has nothing to judge by. Not shown here, and not a pass.
        else if (!first && !kind.held && firstDot && capturedAfterTheDot < 2) report.notShownOnThisMachine.push(where + 'no captured picture shows the dot: this machine captured ' + capturedAfterTheDot + ' between the dot being written and the lift (' + round(lifted - firstDot.done) + ' ms)');
        else if (!first) report.failed.push(where + 'no painted difference at the place after the down' + (firstDot ? ', in ' + capturedAfterTheDot + ' captured pictures stamped after the dot was written' : ''));
        // Over the time, where the dot was in the scene's very first picture after the down and the machine gave the page that picture only after the time: not shown here, and not a pass.
        else if (first.t - handed > feedbackMs && withDot === 0 && drawnAfter[0].at - handed > feedbackMs) report.notShownOnThisMachine.push(where + 'the first painted difference came ' + round(first.t - handed) + ' ms after the down was handed, over ' + feedbackMs + '; the dot was in the scene\'s first picture after the down, and this machine gave the page that picture ' + round(drawnAfter[0].at - handed) + ' ms after the down');
        // Over the time, where the scene's own record has a picture in which the answer had begun (the dot's radius changed) at or under the time after the down (the lead, 3:01 PM MT, 5 December 2026):
        // a captured picture stamped at or after the time that still lacks the answer is a failure; where every captured picture without it is stamped before the time and the first one with it after, the machine captured none by which it could be told. Not shown here, and not a pass.
        else if (first.t - handed > feedbackMs && begunInTime && lastWithout && lastWithout.t - handed >= feedbackMs) report.failed.push(where + 'the first painted difference came ' + round(first.t - handed) + ' ms after the down was handed, over ' + feedbackMs + '; a captured picture stamped ' + round(lastWithout.t - handed) + ' ms after the down, at or after ' + feedbackMs + ', still lacks the answer (the scene\'s own record has it begun ' + round(begun.done - handed) + ' ms after the down)');
        else if (first.t - handed > feedbackMs && begunInTime) report.notShownOnThisMachine.push(where + 'the first painted difference came ' + round(first.t - handed) + ' ms after the down was handed, over ' + feedbackMs + '; the scene\'s own record has the answer begun ' + round(begun.done - handed) + ' ms after the down (the dot\'s radius ' + (dotBefore ? dotBefore.r + ' px before it, ' : 'none before it, ') + begun.dot.r + ' px in that picture); ' + (lastWithout ? 'the last captured picture without the answer is stamped ' + round(lastWithout.t - handed) + ' ms after the down, before ' + feedbackMs : 'no captured picture after the down is without the answer') + ', and the first with it ' + round(first.t - handed) + ' ms');
        else if (first.t - handed > feedbackMs) report.failed.push(where + 'the first painted difference came ' + round(first.t - handed) + ' ms after the down was handed, over ' + feedbackMs + '; the scene\'s own record has no picture with the answer begun inside the time');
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
console.log('errors', JSON.stringify(report.errors));
console.log('failed', JSON.stringify(report.failed));
console.log('NOT SHOWN on this machine (not a pass)', JSON.stringify(report.notShownOnThisMachine));
console.log('of these, presses whose label had no time because the scene\'s pictures carried one time:', report.picturesWithOneTime.length, JSON.stringify(report.picturesWithOneTime));
console.log('FIXTURE answer smoke written to', out);
if (report.errors.length || report.failed.length) process.exitCode = 1;
else if (report.notShownOnThisMachine.length) process.exitCode = 2;
