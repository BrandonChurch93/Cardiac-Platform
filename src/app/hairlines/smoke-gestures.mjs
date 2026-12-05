// FIXTURE smoke for six gestures that begin on a spot: what each press ended as, and how far the heart turned.
// Not product evidence as to the spot and not the judge.
//
// FIXTURE: the spot. The frame and its anchors are made up, and a "show": "dwell" label is added to the config in
// memory (no file in config/ is touched), because the product has no spot of its own yet.
// REAL: the press, its end and the heart's turn. They are the scene's own code in a build of this checkout (BUILT, not
// the development server), and the turn is read from the scene's own readout of its camera.
//
// The six, each on a freshly loaded page, at the wide and the phone size:
//   1. a finger straight up 150 px          4. a finger 60 px across
//   2. a finger straight down 120 px        5. a mouse up 150 px, let go off the spot
//   3. a finger 9 px across with 120 px up  6. a mouse up 100 px, then 30 px across
// and one control, beside the spot's rule: 7. a finger that begins on the tissue beside the spot (a fingertip's width
// to the left of its middle, off its target) and moves straight up 150 px.
// Read for each: every press and press-end the scene sent, with its `why`; the pointer events the page was handed;
// whether the browser sent a click; whether the spot reads selected afterwards; how far the page scrolled; and the
// heart's turn at the lift and after the coast, beside what the scene's own numbers give for the travel across.
//
// What this cannot show: a real finger (these touches are sent by the browser's test channel, a point with no area),
// a phone's own scrolling, or a real spot.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-gestures.mjs <new folder outside the repo>
// Sizes: wide and phone, or those named in HAIRLINE_SMOKE_SIZES (wide,medium,tablet,phone).
// Gestures: all, or those numbered in HAIRLINE_SMOKE_GESTURES (1,7).

import {createServer, preview} from 'vite';
import {chromium} from 'playwright-core';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildInto, buildSteps} from '../smoke-build.mjs';

const out = resolve(process.argv[2] ?? '');
if (!process.argv[2] || existsSync(out) || out.startsWith(resolve('.') + '/')) throw Error('Give a new folder outside the repo');
mkdirSync(out, {recursive: true});
const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
const path = code => cfg.routes.app + cfg.screens.find(s => s.code === code).address;
// The scene's own numbers, imported by name from its modules (a plain node script cannot import a .ts file, so the
// repo's build tool loads them).
const reader = await createServer({logLevel: 'error', configFile: false, appType: 'custom', server: {middlewareMode: true, hmr: false, ws: false, watch: null}, optimizeDeps: {noDiscovery: true}});
const press = await reader.ssrLoadModule('/src/core/spot-press.ts'), {TURN} = await reader.ssrLoadModule('/src/core/heart-turn.ts');
const {eyeTurnPerPx} = await reader.ssrLoadModule('/src/core/heart-drag.ts');
await reader.close();
const slop = {touch: press.PRESS_SLOP_TOUCH_PX, mouse: press.PRESS_SLOP_MOUSE_PX ?? press.PRESS_SLOP_PX};
if (typeof eyeTurnPerPx !== 'function' || ![slop.touch, TURN?.coastMaxMs].every(Number.isFinite)) throw Error('the scene does not export the names this smoke reads: ' + JSON.stringify({eyeTurnPerPx: typeof eyeTurnPerPx, slop, exported: Object.keys(press)}));
// The radians a pixel of travel turns the heart are the scene's own function, dragTurnPerPx (src/core/heart-drag.ts): 1 over a
// radius in CSS px that the scene finds once, at the grab. The page does not state which radius served (src/core/README.md,
// "The hand's drag": "The page says nothing of which was used"). What this script can read is the stand-in, half the width of
// the heart's outline as drawn, from the scene's readout (heart.outline) before the hand comes down: the rule's least radius
// ("The radius is never less than the stand-in"). A forecast is worked with that one and says so. The turn is NOT JUDGED, and
// the script ends as a named fault for it, never as a pass.
// The turn is read from the readout's camera.azimuth, the eye's angle, which FALLS for a hand going right: the figure beside it is
// worked with eyeTurnPerPx, the same rule in the eye's sense.
const NOT_STATED = 'the page does not state the radius that served at the grab (src/core/README.md: "The page says nothing of which was used"): the turn is printed and NOT JUDGED';
const wanted = (process.env.HAIRLINE_SMOKE_SIZES ?? 'wide,phone').split(',');

const spot = 'speed-channel-entrance';
const fixtureLabels = {'FI-4': [
  {id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'},
  {id: spot, anchor: spot, value: 'cases.wren.speeds.channel1Entrance', show: 'dwell'},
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
const report = {FIXTURE: 'the spot (made-up frame, made-up anchors, a dwell label added to config in memory)', REAL: 'the press, its end and the turn (the scene\'s code)', BUILT: true,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), fromTheScene: {radiansPerPx: 'eyeTurnPerPx(radius) of src/core/heart-drag.ts: 1 over the radius found at the grab, in the eye\'s sense', radiusThatServedAtTheGrab: 'NOT STATED BY THE PAGE', slopPx: slop, coastMaxMs: TURN.coastMaxMs}, theTurn: 'NOT JUDGED', namedFault: NOT_STATED, sizes: {}, errors: []};
const round = (n, to = 100) => Math.round(n * to) / to, wait = ms => new Promise(r => setTimeout(r, ms)), deg = rad => rad * 180 / Math.PI;

/** Each gesture: who makes it, and the way it goes from the spot's middle, as points in px (x across to the right, y down). */
const gestures = [
  {name: '1. finger straight up 150 px', by: 'touch', way: [[0, -150]]},
  {name: '2. finger straight down 120 px', by: 'touch', way: [[0, 120]]},
  {name: '3. finger 9 px across with 120 px up', by: 'touch', way: [[9, -120]]},
  {name: '4. finger 60 px across', by: 'touch', way: [[60, 0]]},
  {name: '5. mouse up 150 px, let go off the spot', by: 'mouse', way: [[0, -150]]},
  {name: '6. mouse up 100 px, then 30 px across', by: 'mouse', way: [[0, -100], [30, -100]]},
  {name: '7. CONTROL: finger on the tissue beside the spot, straight up 150 px', by: 'touch', from: [-cfg.layout.minTouchPx, 0], way: [[0, -150]]},
].filter(g => !process.env.HAIRLINE_SMOKE_GESTURES || process.env.HAIRLINE_SMOKE_GESTURES.split(',').includes(g.name[0]));
const stepPx = 10, stepMs = 16;
/** The points a hand passes on its way, a step apart. */
const pointsOf = way => { const pts = []; let from = [0, 0]; for (const to of way) { const n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / stepPx));
  for (let i = 1; i <= n; i++) pts.push([from[0] + (to[0] - from[0]) * i / n, from[1] + (to[1] - from[1]) * i / n]); from = to; } return pts; };

const frameFor = (slot, index) => {
  const h = Math.min(slot.height * 0.62, slot.width * 0.7), w = h * 0.86, cx = slot.left + slot.width / 2, cy = slot.top + slot.height / 2;
  const envelope = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], on = (u, v) => [envelope[0] + w * u, envelope[1] + h * v];
  const anchors = [['speed-healthy', on(0.34, 0.40)], [spot, on(0.5, 0.62)]].map(([id, rest]) => ({id, rest, screen: rest, travel: 0, facing: true, depth: 0, scenePoint: [0, 0, 0]}));
  return {FIXTURE: true, frame: {index, timeMs: index * 1000 / 60}, pictureMs: index * 1000 / 60, envelope, anchors};
};

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!wanted.includes(name)) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    const row = report.sizes[name] = {viewport: [width, height], gestures: []};
    for (const gesture of gestures) {
      const line = {gesture: gesture.name};
      row.gestures.push(line);
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: true, isMobile: width < 1000});
      try {
        // The scene's own frames are kept from the layer: a fixture run answers only its made-up frames.
        await context.addInitScript(() => { window.__hand = []; window.__press = [];
          window.addEventListener('priorbeat:drawn', e => { if (!e.detail?.FIXTURE) e.stopImmediatePropagation(); }, true);
          for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click']) window.addEventListener(type, e => { window.__hand.push({type, t: e.timeStamp, kind: e.pointerType ?? '', onSpot: !!e.target?.closest?.('button[data-hairline-spot]')}); }, true);
          for (const type of ['priorbeat:press', 'priorbeat:press-end']) window.addEventListener(type, e => { const azimuth = document.getElementById('priorbeat-heart')?.priorbeatReadout?.()?.camera?.azimuth ?? null;
            window.__press.push({type: type.replace('priorbeat:', ''), why: e.detail?.why ?? null, spot: e.detail?.spot ?? null, pointer: e.detail?.pointer ?? null, pageMs: e.detail?.pageMs ?? null, azimuth}); }, true); });
        const page = await context.newPage(), cdp = await context.newCDPSession(page);
        page.on('pageerror', e => report.errors.push(name + ', ' + gesture.name + ': ' + e.message));
        await page.goto(base + path('FI-4'));
        await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
        await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
        const slot = await page.evaluate(() => { const r = document.getElementById('priorbeat-heart').getBoundingClientRect(); return {left: r.left, top: r.top, width: r.width, height: r.height}; });
        let index = 0;
        const run = n => { const frames = Array.from({length: n}, () => frameFor(slot, index++)); return page.evaluate(({frames, spot}) => {
          const heart = document.getElementById('priorbeat-heart'); for (const f of frames) heart.dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: f}));
          const b = document.querySelector('button[data-hairline-spot="' + spot + '"]'); return b ? {selected: b.getAttribute('aria-pressed') === 'true', labelInPage: !!document.querySelector('[data-hairline-part="label"][data-hairline-id="' + spot + '"]')} : null; }, {frames, spot}); };
        await run(60);
        // The wave is held so that this machine, which draws the heart in software, is not busy drawing while the hand moves.
        line.waveHeld = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Pause wave"]'); if (!b) return false; b.click(); return true; });
        await wait(1200);
        const at = await page.evaluate(spot => { const b = document.querySelector('button[data-hairline-spot="' + spot + '"]'); if (!b) return null; const r = b.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2];
          return {c, box: [r.left, r.top, r.right, r.bottom], target: b.style.clipPath !== '' ? 'cut' : 'whole', onTop: document.elementFromPoint(c[0], c[1]) === b}; }, spot);
        if (!at || !at.onTop) { line.error = 'the spot is not in the page or is covered: ' + JSON.stringify(at); report.errors.push(name + ', ' + gesture.name + ': ' + line.error + ' (the gesture was not made)'); continue; }
        const [x, y] = [at.c[0] + (gesture.from?.[0] ?? 0), at.c[1] + (gesture.from?.[1] ?? 0)], pts = pointsOf(gesture.way), last = pts.at(-1);
        line.beganOn = await page.evaluate(([px, py]) => { const t = document.elementFromPoint(px, py); return t?.closest?.('button[data-hairline-spot]') ? 'the spot' : t?.tagName === 'CANVAS' && t.closest('#priorbeat-heart') ? 'the heart\'s canvas' : (t?.tagName ?? 'nothing').toLowerCase(); }, [x, y]);
        line.beganAt = [round(x, 10), round(y, 10)];
        line.spot = {middle: at.c.map(v => round(v, 10)), box: at.box.map(v => round(v, 10)), target: at.target};
        line.endsOffTheSpot = !(x + last[0] >= at.box[0] && x + last[0] <= at.box[2] && y + last[1] >= at.box[1] && y + last[1] <= at.box[3]);
        const readTurn = () => page.evaluate(() => { const r = document.getElementById('priorbeat-heart')?.priorbeatReadout?.(); const o = r?.heart?.outline; return {azimuth: r?.camera?.azimuth ?? null, standInPx: Array.isArray(o) && o[2] - o[0] > 0 ? (o[2] - o[0]) / 2 : null, scroll: [window.scrollX, window.scrollY, ...[...document.querySelectorAll('*')].filter(e => e.scrollTop > 0).map(e => e.scrollTop)]}; });
        // Only what the page is handed from here on belongs to the gesture (the click that held the wave does not).
        const before = await readTurn(), mark = await page.evaluate(() => ({hand: window.__hand.length, press: window.__press.length}));
        if (gesture.by === 'touch') {
          const touch = (type, px, py) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: px, y: py, id: 1, radiusX: 1, radiusY: 1, force: 1}]});
          await touch('touchStart', x, y); await wait(stepMs);
          for (const [dx, dy] of pts) { await touch('touchMove', x + dx, y + dy); await wait(stepMs); }
          await touch('touchEnd', 0, 0);
        } else {
          await page.mouse.move(x, y); await page.mouse.down(); await wait(stepMs);
          for (const [dx, dy] of pts) { await page.mouse.move(x + dx, y + dy); await wait(stepMs); }
          await page.mouse.up();
        }
        const atLift = await readTurn();
        await wait(TURN.coastMaxMs + 700);
        const after = await run(20), settled = await readTurn(); await wait(300); const later = await readTurn();
        const seen = await page.evaluate(m => ({hand: window.__hand.slice(m.hand), press: window.__press.slice(m.press)}), mark);
        const count = type => seen.hand.filter(h => h.type === type).length, ends = seen.press.filter(p => p.type === 'press-end');
        // The turn, in degrees, each way round: the camera's own angle less what it was before the hand came down.
        const turned = to => before.azimuth === null || to.azimuth === null ? null : round(((to.azimuth - before.azimuth + 540) % 360) - 180);
        const across = last[0], kind = gesture.by === 'touch' ? 'touch' : 'mouse';
        Object.assign(line, {
          presses: seen.press.filter(p => p.type === 'press').length, pressPointer: seen.press.find(p => p.type === 'press')?.pointer ?? null, pressSpot: seen.press.find(p => p.type === 'press')?.spot ?? null,
          endedAs: ends.map(e => e.why), ends: ends.length,
          handed: {down: count('pointerdown'), move: count('pointermove'), up: count('pointerup'), cancel: count('pointercancel'), click: count('click'), clickOnTheSpot: seen.hand.some(h => h.type === 'click' && h.onSpot), kinds: [...new Set(seen.hand.map(h => h.kind).filter(Boolean))].join(',')},
          spotSelectedAfter: after?.selected ?? null, labelInPageAfter: after?.labelInPage ?? null,
          heartTurnedDeg: {atTheLift: turned(atLift), afterTheCoast: turned(settled), stillMovingAfterThat: turned(later) !== turned(settled)},
          // What the rule would give for a drag if the stand-in were the radius: the travel across, less the slop, by the eye's radians a
          // pixel. No coast in it. The radius that served is not stated by the page, so this is beside the turn and judges nothing.
          acrossPx: across, slopPxForThisPointer: slop[kind] ?? null, theTurn: 'NOT JUDGED', radiusThatServedAtTheGrab: 'NOT STATED BY THE PAGE',
          standInRadiusPxFromTheOutlineBeforeTheHand: before.standInPx === null ? 'NO OUTLINE TO READ' : round(before.standInPx, 10),
          withTheStandInAsTheRadius: before.standInPx === null ? null : {turnForTheTravelPastTheSlopDeg: Number.isFinite(slop[kind]) ? round(deg(Math.max(0, Math.abs(across) - slop[kind]) * eyeTurnPerPx(before.standInPx)) * Math.sign(across || 1)) : null,
            turnForTheWholeTravelAcrossDeg: round(deg(across * eyeTurnPerPx(before.standInPx)))},
          pageScrolledBy: settled.scroll.map((v, i) => round(v - (before.scroll[i] ?? 0), 10)).filter(v => v !== 0),
        });
        await page.screenshot({path: join(out, name + '-FIXTURE-gesture-' + gesture.name[0] + '.png')});
      } catch (e) { line.error = String(e?.stack ?? e).slice(0, 400); report.errors.push(name + ', ' + gesture.name + ': ' + line.error); }
      finally { await context.close(); }
    }
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
report.built = built;
writeFileSync(join(out, 'FIXTURE-gestures-report.json'), JSON.stringify(report, null, 1));
console.log('FIXTURE as to the spot; the press, its end and the turn are the scene\'s. BUILT. commit', report.commit, '| from the scene', JSON.stringify(report.fromTheScene));
for (const [name, row] of Object.entries(report.sizes)) { console.log('==', name, row.viewport.join('x')); for (const g of row.gestures) console.log('  ', JSON.stringify(g)); }
console.log('errors', JSON.stringify(report.errors));
console.log('FIXTURE gestures smoke written to', out);
console.log('NAMED FAULT:', NOT_STATED);
process.exitCode = 1;
