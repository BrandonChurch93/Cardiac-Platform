// SUPERSEDED by smoke-answer.mjs, and kept. This script reads the layer as it was before the answer at the down: its
// readings of the dot at the click describe that layer. And since the layer asks the scene for a picture while a label
// moves, the held page here draws the heart once for each made-up frame, so on a machine that draws the heart in
// software its times after the lift are the machine's.
//
// FIXTURE smoke for the answer a finger gets when it presses a spot: how long from the finger's touch to the first
// painted picture in which the spot differs? Not product evidence and not the judge.
//
// This script makes its own build in the folder it is given, with made-up "show": "dwell" lines added to the config
// in memory (no file in config/ is touched). The scene's own frames are kept from the layer and its wave is held, so
// the page is still. Made-up frames are then sent to the page on every animation callback, each with the callback's
// own time on the page's clock as its picture time, so the layer runs as it would on a page that draws a picture every
// callback. (smoke-answer.mjs reads the answer at the down on the scene's own pictures.)
//
// A finger taps a spot (touch down, 40 ms, touch up; the browser's click comes at the lift). Read for each tap:
// - from the page: the animation callback in which the spot first reads pressed, and the one in which its dot is
//   first in the page;
// - from the browser's own captured pictures (the screencast): the first picture whose pixels round the spot differ
//   from the picture before the touch, and the time the browser stamped on it.
// Two cases: nothing else moving; and another label leaving, which used to hold the new one wholly back.
//
// What this cannot show: a phone's own touch and display delay, or a page whose scene is drawing (in this browser
// the heart is drawn in software and one picture takes far longer than on a phone).
//
// Run from the repo root:
//   node src/app/hairlines/smoke-press.mjs <new folder outside the repo>
// Sizes: the phone size only, or those named in HAIRLINE_SMOKE_SIZES (wide,medium,tablet,phone).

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
const row16 = cfg.motion.interactions.find(i => i.n === 16).ms, unpinMs = cfg.motion.interactions.find(i => i.n === 17).ms.unpin;
const wanted = (process.env.HAIRLINE_SMOKE_SIZES ?? 'phone').split(',');

const fixtureLabels = {'FI-4': [
  {id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'},
  {id: 'speed-channel-entrance', anchor: 'speed-channel-entrance', value: 'cases.wren.speeds.channel1Entrance', show: 'dwell'},
  {id: 'speed-channel-2', anchor: 'speed-channel-2', value: 'cases.wren.speeds.channel2', show: 'dwell'},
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
const report = {FIXTURE: true, commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), fromConfig: {dotMs: row16.dot, lineMs: row16.line, outMs: row16.out, unpinMs}, sizes: {}, errors: []};
const round = n => Math.round(n * 10) / 10, wait = ms => new Promise(r => setTimeout(r, ms));
const spot = 'speed-channel-entrance', other = 'speed-channel-2';
const spread = list => { const s = list.filter(n => n !== null).sort((a, b) => a - b); return s.length ? {least: s[0], middle: s[Math.floor(s.length / 2)], most: s.at(-1), of: s.length} : null; };

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!wanted.includes(name)) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    const row = report.sizes[name] = {viewport: [width, height]};
    const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: true, isMobile: width < 1000});
    // The scene's own frames are counted and kept from the layer.
    await context.addInitScript(() => { window.__real = 0; window.addEventListener('priorbeat:drawn', e => { if (!e.detail?.FIXTURE) { window.__real++; e.stopImmediatePropagation(); } }, true); });
    const page = await context.newPage(), cdp = await context.newCDPSession(page);
    page.on('pageerror', e => report.errors.push(name + ': ' + e.message));
    await page.goto(base + path('FI-4'));
    await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
    await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
    row.waveHeld = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Pause wave"]'); if (!b) return false; b.click(); return true; });
    await wait(600);
    const slot = await page.evaluate(() => { const r = document.getElementById('priorbeat-heart').getBoundingClientRect(); return {left: r.left, top: r.top, width: r.width, height: r.height}; });
    const h = Math.min(slot.height * 0.62, slot.width * 0.7), w = h * 0.86, cx = slot.left + slot.width / 2, cy = slot.top + slot.height / 2;
    const envelope = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], on = (u, v) => [envelope[0] + w * u, envelope[1] + h * v];
    const anchors = [['speed-healthy', on(0.34, 0.40)], [spot, on(0.5, 0.62)], [other, on(0.5, 0.2)]].map(([id, rest]) => ({id, rest, screen: rest, travel: 0, facing: true, depth: 0, scenePoint: [0, 0, 0]}));
    // The made-up frames: one on every animation callback, its clock the real time since the first.
    await page.evaluate(({envelope, anchors, ids}) => {
      const heart = document.getElementById('priorbeat-heart'); window.__log = []; window.__hand = [];
      for (const type of ['pointerdown', 'pointerup', 'click']) window.addEventListener(type, e => { window.__hand.push({type, t: e.timeStamp, heard: performance.now(), spot: e.target?.getAttribute?.('data-hairline-spot') ?? null}); }, true);
      const part = (id, p) => document.querySelector('[data-hairline-part="' + p + '"][data-hairline-id="' + id + '"]');
      let i = 0, t0 = null;
      const tick = now => { try { step(now); } catch (e) { window.__pumpError = String(e?.stack ?? e); } };
      const step = now => { if (t0 === null) t0 = now;
        heart.dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: {FIXTURE: true, frame: {index: i++, timeMs: now - t0}, pictureMs: now, envelope, anchors}}));
        const entry = {raf: now, done: performance.now()};
        for (const id of ids) entry[id] = {pressed: document.querySelector('button[data-hairline-spot="' + id + '"]')?.getAttribute('aria-pressed') === 'true', dot: !!part(id, 'dot'), line: !!part(id, 'line'), label: !!part(id, 'label')};
        window.__log.push(entry); requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }, {envelope, anchors, ids: [spot, other]});
    // The page settles after the wave is held (in this browser the scene's last work takes a while): wait until the callbacks come steadily.
    const rate = () => page.evaluate(() => { const l = window.__log.slice(-31); return l.length < 31 ? 0 : Math.round(30000 / (l.at(-1).raf - l[0].raf) * 10) / 10; });
    for (let n = 0; n < 40 && await rate() < 50; n++) await wait(500);
    await wait(1200);
    const centre = id => page.evaluate(id => { const b = document.querySelector('button[data-hairline-spot="' + id + '"]'); if (!b) return null; const r = b.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2];
      return document.elementFromPoint(c[0], c[1]) === b ? c : null; }, id);
    const at = await centre(spot), at2 = await centre(other);
    if (!at || !at2) {
      const seen = await page.evaluate(() => ({callbacks: window.__log.length, pumpError: window.__pumpError ?? null, hidden: document.hidden, spots: [...document.querySelectorAll('button[data-hairline-spot]')].map(b => { const r = b.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return [b.getAttribute('data-hairline-spot'), b.style.clipPath !== '' ? 'cut' : 'whole', Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2), el === b ? 'itself' : (el?.tagName ?? 'nothing') + '.' + String(el?.className ?? '').slice(0, 30)]; })}));
      report.errors.push(name + ': a spot is not in the page or cannot be touched ' + JSON.stringify(seen)); await context.close(); continue; }
    row.callbacksASecond = await rate();

    // The browser's own captured pictures, each with the time the browser stamped on it, put on the page's clock.
    const origin = await page.evaluate(() => performance.timeOrigin), pictures = [];
    cdp.on('Page.screencastFrame', f => { pictures.push({t: f.metadata.timestamp * 1000 - origin, data: f.data}); cdp.send('Page.screencastFrameAck', {sessionId: f.sessionId}).catch(() => {}); });
    await cdp.send('Page.startScreencast', {format: 'png', everyNthFrame: 1});
    await wait(400);
    const region = async (picture, c) => { const image = sharp(Buffer.from(picture.data, 'base64')), meta = await image.metadata(), k = meta.width / width, half = Math.ceil(10 * k);
      const left = Math.max(0, Math.round(c[0] * k) - half), top = Math.max(0, Math.round(c[1] * k) - half);
      return image.extract({left, top, width: Math.min(2 * half, meta.width - left), height: Math.min(2 * half, meta.height - top)}).ensureAlpha().raw().toBuffer(); };
    const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 8 || Math.abs(a[i + 1] - b[i + 1]) > 8 || Math.abs(a[i + 2] - b[i + 2]) > 8) n++; return n; };

    const touch = (type, c) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: c[0], y: c[1], id: 1, radiusX: 1, radiusY: 1, force: 1}]});
    const tap = async c => { await touch('touchStart', c); await wait(40); await touch('touchEnd', c); };
    const mark = () => page.evaluate(() => ({log: window.__log.length, hand: window.__hand.length}));
    /** What the page and the captured pictures say about a tap on `id` that began after `m`. */
    const read = async (m, id, c) => {
      const page_ = await page.evaluate(({m, id, otherId}) => {
        const hand = window.__hand.slice(m.hand).filter(e => e.spot === id), down = hand.find(e => e.type === 'pointerdown')?.t ?? null, click = hand.find(e => e.type === 'click')?.t ?? null, heard = hand.find(e => e.type === 'click')?.heard ?? null;
        const log = window.__log.slice(m.log), first = test => { const i = log.findIndex(test); return i < 0 ? null : {i, raf: log[i].raf, done: log[i].done}; };
        const pressed = first(e => e[id].pressed), dot = first(e => e[id].dot), line = first(e => e[id].line), label = first(e => e[id].label);
        const otherGone = first(e => !e[otherId].dot && !e[otherId].line && !e[otherId].label), otherLeavingAtPress = pressed ? (log[pressed.i][otherId].line || log[pressed.i][otherId].label) : null;
        return {down, click, heard, pressed, dot, line, label, otherGone, otherLeavingAtPress, bothLines: log.filter(e => e[id].line && e[otherId].line).length};
      }, {m, id, otherId: id === spot ? other : spot});
      const {down, click, heard, pressed, dot, line, label} = page_;
      if (down === null || click === null || !pressed || !dot) return {error: 'the tap was not heard or the spot never read pressed', ...page_};
      const before = pictures.filter(p => p.t < down).at(-1), after = pictures.filter(p => p.t >= down);
      let painted = null;
      if (before) { const base = await region(before, c); for (const p of after) { const n = differ(base, await region(p, c)); if (n > 0) { painted = {t: p.t, pixels: n}; break; } } }
      return {
        holdMs: round(click - down), clickHeardMsAfterLift: round(heard - click),
        readsPressed: {msAfterTouch: round(pressed.raf - down), msAfterLift: round(pressed.raf - click), setMsAfterTheClickWasHeard: round(pressed.done - heard)},
        dotInPage: {msAfterTouch: round(dot.raf - down), msAfterLift: round(dot.raf - click), callbacksAfterReadingPressed: dot.i - pressed.i, writtenByMsAfterLift: round(dot.done - click)},
        lineInPage: line ? {msAfterLift: round(line.raf - click)} : null, labelInPage: label ? {msAfterLift: round(label.raf - click)} : null,
        paintedPicture: painted ? {msAfterTouch: round(painted.t - down), msAfterLift: round(painted.t - click), msAfterTheCallbackThatWroteTheDot: round(painted.t - dot.raf), pixelsThatDiffer: painted.pixels} : null,
        picturesCapturedSinceTouch: after.length, hadPictureBeforeTouch: !!before,
        other: {leavingWhenPressed: page_.otherLeavingAtPress, goneMsAfterLift: page_.otherGone ? round(page_.otherGone.raf - click) : null, callbacksWithBothLines: page_.bothLines},
      };
    };
    const summary = taps => ({taps: taps.length, failed: taps.filter(t => t.error).length,
      clickHeardMsAfterLift: spread(taps.map(t => t.clickHeardMsAfterLift ?? null)), readsPressedSetMsAfterTheClickWasHeard: spread(taps.map(t => t.readsPressed?.setMsAfterTheClickWasHeard ?? null)),
      readsPressedMsAfterLift: spread(taps.map(t => t.readsPressed?.msAfterLift ?? null)), dotInPageMsAfterLift: spread(taps.map(t => t.dotInPage?.msAfterLift ?? null)),
      dotCallbacksAfterReadingPressed: spread(taps.map(t => t.dotInPage?.callbacksAfterReadingPressed ?? null)),
      paintedMsAfterLift: spread(taps.map(t => t.paintedPicture?.msAfterLift ?? null)), paintedMsAfterTouch: spread(taps.map(t => t.paintedPicture?.msAfterTouch ?? null)),
      paintedMsAfterTheCallbackThatWroteTheDot: spread(taps.map(t => t.paintedPicture?.msAfterTheCallbackThatWroteTheDot ?? null)),
      lineInPageMsAfterLift: spread(taps.map(t => t.lineInPage?.msAfterLift ?? null)), each: taps});

    // Case 1: nothing else is moving.
    { const taps = [];
      for (let n = 0; n < 5; n++) { const m = await mark(); await tap(at); await wait(900); taps.push(await read(m, spot, at)); await tap(at); await wait(600); }
      row.alone = summary(taps); }
    // Case 2: another label begins to leave while the finger is down (its spot is let go by key), so this spot's label must wait for it.
    { const taps = [];
      for (let n = 0; n < 5; n++) { await tap(at2); await wait(900); await page.locator('button[data-hairline-spot="' + other + '"]').focus(); const m = await mark();
        await touch('touchStart', at); await wait(20); await page.keyboard.press('Enter'); await touch('touchEnd', at); await wait(1100); taps.push(await read(m, spot, at)); await tap(at); await wait(600); }
      row.whileAnotherLeaves = summary(taps);
      row.whileAnotherLeaves.otherLeavingWhenPressed = taps.filter(t => t.other?.leavingWhenPressed).length;
      row.whileAnotherLeaves.callbacksWithBothLines = taps.reduce((n, t) => n + (t.other?.callbacksWithBothLines ?? 0), 0);
      row.whileAnotherLeaves.lineMsAfterTheOtherHadGone = spread(taps.map(t => t.lineInPage && t.other?.goneMsAfterLift !== null && t.other ? round(t.lineInPage.msAfterLift - t.other.goneMsAfterLift) : null)); }
    await cdp.send('Page.stopScreencast');
    row.picturesCaptured = pictures.length;
    row.sceneFramesKeptFromTheLayer = await page.evaluate(() => window.__real);
    await context.close();
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await server.close(); }

report.built = built;
writeFileSync(join(out, 'FIXTURE-press-report.json'), JSON.stringify(report, null, 1));
for (const [name, row] of Object.entries(report.sizes)) {
  console.log('==', name, JSON.stringify({viewport: row.viewport, waveHeld: row.waveHeld, callbacksASecond: row.callbacksASecond, picturesCaptured: row.picturesCaptured}));
  for (const what of ['alone', 'whileAnotherLeaves']) { const {each, ...rest} = row[what] ?? {}; console.log('  ', what, '|', JSON.stringify(rest)); for (const t of each ?? []) console.log('      tap |', JSON.stringify(t)); }
}
console.log('errors', JSON.stringify(report.errors));
console.log('FIXTURE press smoke written to', out);
