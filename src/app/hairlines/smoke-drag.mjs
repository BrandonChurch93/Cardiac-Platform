// FIXTURE smoke for a press that begins on a spot: is it a press, or a turn of the heart?
// Not product evidence and not the judge.
//
// The scene's own module (src/core/spot-press.ts) tells a press from a drag. This script makes its own build in the
// folder it is given, with made-up "show": "dwell" lines added to the config in memory (no file in config/ is
// touched) and made-up anchors sent to the page as the drawn-frame event, so that spots exist. It then presses and
// drags from a real spot button with a mouse and with a finger at each size and reads what the page did.
// FIXTURE: the made-up anchors do not turn with the heart, so what a spot does under the hand while the heart turns is
// not shown here.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-drag.mjs <new folder outside the repo>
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
const {PRESS_SLOP_PX: slopMouse, PRESS_SLOP_TOUCH_PX: slopFinger, CLICK_AFTER_TURN_MS: afterTurnMs} = await reader.ssrLoadModule('/src/core/spot-press.ts');
const {coastWay, TURN} = await reader.ssrLoadModule('/src/core/heart-turn.ts');
const {dragTurnPerPx, eyeTurnPerPx} = await reader.ssrLoadModule('/src/core/heart-drag.ts');
const turn = await reader.ssrLoadModule('/src/app/hairlines/turn-reading.ts');
await reader.close();
if (![slopMouse, slopFinger, afterTurnMs].every(Number.isFinite)) throw Error('src/core/spot-press.ts does not export the thresholds by name');
if (typeof coastWay !== 'function' || !Number.isFinite(TURN?.coastMaxMs)) throw Error('src/core/heart-turn.ts does not export coastWay and TURN by name');
// The radians a pixel of travel turns the heart are the scene's own function (src/core/heart-drag.ts): 1 over a radius in CSS px
// that the scene finds once, at the grab, and the page states: the readout's `grab` gives `radiusPx`, `by` and `count`
// (src/core/README.md, "WHAT THE PAGE SAYS OF IT"). THE TURN IS JUDGED (the lead, 5 December 2026) by
// src/app/hairlines/turn-reading.ts. A drag: `grab` and the azimuth are read before the hand and with the hand held at its end,
// and the turn is judged with that grab's radius, the scene's eyeTurnPerPx and the scene's slop, to 0.5 px of the hand. A throw
// and a one-move flick coast, so they are judged by the count alone: the page must state one grab more. The rule's forecast for
// a flick is worked with the radius stated; it is printed and judges nothing.
if (typeof dragTurnPerPx !== 'function' || typeof eyeTurnPerPx !== 'function') throw Error('src/core/heart-drag.ts does not export dragTurnPerPx and eyeTurnPerPx by name');
if (typeof turn.judgeGesture !== 'function' || typeof turn.judgeCount !== 'function') throw Error('src/app/hairlines/turn-reading.ts does not export the names this smoke reads');
// How long at most the hand is held at its end for a picture to hold its turn. A wait of the instrument, not a number of the product.
const holdMs = 5000;
/** Where the scene's own rule would put the heart after a one-move flick if the radius were `radiusPx`: the travel past the slop, and the coast from the speed it gives. */
const forecast = (travelPx, slopPx, downToUpMs, radiusPx) => { const perPx = radiusPx === null ? 0 : dragTurnPerPx(radiusPx); if (!(perPx > 0) || !(downToUpMs > 0)) return null; const turned = (travelPx - slopPx) * perPx, turns = (turned + coastWay(turned / downToUpMs, TURN.coastMaxMs)) / (2 * Math.PI);
  return {wholeTurns: Math.round(turns * 1000) / 1000, degreesFromWhereItBegan: Math.round(Math.abs(turns - Math.round(turns)) * 3600) / 10}; };

const fixtureLabels = {'FI-4': [
  {id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'},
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
const report = {FIXTURE: true, commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), fromTheScenesModule: {slopMouse, slopFinger, afterTurnMs}, theTurn: 'JUDGED by src/app/hairlines/turn-reading.ts', allowancePx: turn.allowancePx, holdMs, sizes: {}, errors: [], failed: []};
const round = n => Math.round(n * 100) / 100, wait = ms => new Promise(r => setTimeout(r, ms));
const spot = 'speed-channel-2';
// The heart's coast after a throw, from config's row 11.
const coastMs = cfg.motion.interactions.find(i => i.n === 11).ms.coastMax, unpinMs = cfg.motion.interactions.find(i => i.n === 17).ms.unpin;

const frameFor = (slot, index) => {
  const h = Math.min(slot.height * 0.62, slot.width * 0.7), w = h * 0.86, cx = slot.left + slot.width / 2, cy = slot.top + slot.height / 2;
  const envelope = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
  const on = (u, v) => [envelope[0] + w * u, envelope[1] + h * v];
  const anchors = [['speed-healthy', on(0.34, 0.40)], ['speed-channel-2', on(0.5, 0.62)]].map(([id, rest]) => ({id, rest, screen: rest, travel: 0, facing: true, depth: 0, scenePoint: [0, 0, 0]}));
  return {FIXTURE: true, frame: {index, timeMs: index * 1000 / 60}, pictureMs: index * 1000 / 60, envelope, anchors};
};

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    if (process.env.HAIRLINE_SMOKE_SIZES && !process.env.HAIRLINE_SMOKE_SIZES.split(',').includes(name)) continue;
    const narrow = width < 1000;
    const row = report.sizes[name] = {viewport: [width, height]};
    const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: true, isMobile: narrow});
    // A fixture run answers only its own made-up frames; the scene's own are counted and kept from the layer.
    await context.addInitScript(() => { window.__real = 0; window.__realAt = []; window.__realAnchors = 0; window.__upAt = []; window.__scrolls = 0; window.__scrollMost = 0; window.__pictures = [];
      // Whether the page has heard the hand's move to `end` since `from`, and whether a picture drawn at or after that hearing holds the azimuth stated now.
      window.__heldState = ({from, end}) => { const move = window.__hand.slice(from).filter(h => h[0] === 'pointermove' && Math.abs(h[4] - end[0]) < 1 && Math.abs(h[5] - end[1]) < 1).at(-1);
        const now = document.getElementById('priorbeat-heart')?.priorbeatReadout?.()?.camera?.azimuth ?? null;
        return {theMoveToTheEndWasHeard: !!move, aPictureHoldsTheTurn: !!move && now !== null && window.__pictures.some(p => p.ms >= move[3] && p.azimuthDeg === now)}; };
      window.addEventListener('priorbeat:drawn', e => { if (!e.detail?.FIXTURE) { window.__real++; window.__realAt.push(performance.now()); window.__pictures.push({ms: performance.now(), azimuthDeg: document.getElementById('priorbeat-heart')?.priorbeatReadout?.()?.camera?.azimuth ?? null}); window.__realAnchors = Math.max(window.__realAnchors, e.detail?.anchors?.length ?? 0); e.stopImmediatePropagation(); } }, true);
      window.addEventListener('pointerup', e => { window.__upAt.push(e.timeStamp); }, true);
      window.__hand = []; for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click']) window.addEventListener(type, e => { window.__hand.push([type, Math.round(e.timeStamp * 10) / 10, Math.round(e.clientX), performance.now(), e.clientX, e.clientY]); }, true);
      window.addEventListener('scroll', () => { window.__scrolls++; window.__scrollMost = Math.max(window.__scrollMost, Math.abs(window.scrollY), Math.abs(window.scrollX)); }, true); });
    const page = await context.newPage(), cdp = await context.newCDPSession(page);
    page.on('pageerror', e => report.errors.push(name + ': ' + e.message));
    await page.goto(base + path('FI-4'));
    await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
    await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
    const slot = await page.evaluate(() => { const r = document.getElementById('priorbeat-heart').getBoundingClientRect(); return {left: r.left, top: r.top, width: r.width, height: r.height}; });
    let index = 0;
    const run = async n => { const frames = Array.from({length: n}, () => frameFor(slot, index++)); return page.evaluate(({frames, spot}) => {
      const heart = document.getElementById('priorbeat-heart'); for (const f of frames) heart.dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: f}));
      const b = document.querySelector('button[data-hairline-spot="' + spot + '"]');
      return {pressed: b?.getAttribute('aria-pressed') ?? null, label: document.querySelector('[data-hairline-part="label"][data-hairline-id="' + spot + '"]')?.getAttribute('data-hairline-state') ?? 'absent'};
    }, {frames, spot}); };
    await run(60);
    const at = await page.evaluate(spot => { const b = document.querySelector('button[data-hairline-spot="' + spot + '"]'); if (!b) return null; const r = b.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2];
      return {centre: c, size: [r.width, r.height], hitsItself: document.elementFromPoint(c[0], c[1]) === b, touchAction: getComputedStyle(b).touchAction}; }, spot);
    row.spot = at;
    if (!at) { report.errors.push(name + ': no spot in the page'); await context.close(); continue; }
    const [x, y] = at.centre;
    // Hold the wave so the heart's picture changes only when it turns.
    row.waveHeld = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Pause wave"]'); if (!b) return false; b.click(); return true; });
    await wait(500);
    await page.evaluate(spot => { window.__seen = {canvasDowns: 0, cancels: 0, spotClicks: 0, clicks: 0};
      document.querySelector('#priorbeat-heart canvas').addEventListener('pointerdown', () => { window.__seen.canvasDowns++; });
      document.addEventListener('pointercancel', () => { window.__seen.cancels++; }, true);
      document.addEventListener('click', e => { if (e.detail > 0) window.__seen.clicks++; }, true);
      document.querySelector('button[data-hairline-spot="' + spot + '"]').addEventListener('click', () => { window.__seen.spotClicks++; });
    }, spot);
    // The heart's picture with the labels hidden, and how many of its pixels differ between two readings.
    const clip = {x: Math.max(0, Math.floor(slot.left)), y: Math.max(0, Math.floor(slot.top)), width: Math.floor(Math.min(width, slot.left + slot.width) - Math.max(0, slot.left)), height: Math.floor(Math.min(height, slot.top + slot.height) - Math.max(0, slot.top))};
    const shot = async () => { const style = await page.addStyleTag({content: '[data-hairline-layer]{visibility:hidden!important}'}); const png = await page.screenshot({clip}); await style.evaluate(el => el.remove());
      return (await sharp(png).ensureAlpha().raw().toBuffer({resolveWithObject: true})).data; };
    const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) > 8 || Math.abs(a[i + 1] - b[i + 1]) > 8 || Math.abs(a[i + 2] - b[i + 2]) > 8) n++; return n; };
    /** The same count, with the box that holds every changed pixel, in the page's own coordinates. */
    const differBox = (a, b) => { let n = 0, l = Infinity, t = Infinity, r = -Infinity, bt = -Infinity, sx = 0, sy = 0;
      for (let i = 0, k = 0; i < a.length; i += 4, k++) if (Math.abs(a[i] - b[i]) > 8 || Math.abs(a[i + 1] - b[i + 1]) > 8 || Math.abs(a[i + 2] - b[i + 2]) > 8) {
        const px = clip.x + k % clip.width, py = clip.y + Math.floor(k / clip.width); n++; sx += px; sy += py; if (px < l) l = px; if (px > r) r = px; if (py < t) t = py; if (py > bt) bt = py; }
      return n ? {changed: n, box: [l, t, r + 1, bt + 1], middle: [Math.round(sx / n), Math.round(sy / n)]} : {changed: 0, box: null, middle: null}; };
    // How long this smoke waits, after the mouse has left the heart, before it reads a picture. A wait of the instrument,
    // not a number of the product.
    const lightLeavesMs = 400;
    const still0 = await shot(); await wait(500);
    row.heartPixels = clip.width * clip.height; row.changedWithNoHand = differ(still0, await shot());
    const seenNow = () => page.evaluate(() => ({...window.__seen})), scrollNow = () => page.evaluate(() => Math.round(window.scrollY));
    const cursorNow = () => page.evaluate(() => document.querySelector('#priorbeat-heart canvas').style.cursor || '(none)');
    /** One act: read the heart before, do it, send frames, read what changed, then let a selection go by keyboard. */
    const act = async (doIt, during) => {
      const before = await shot(), seen0 = await seenNow();
      const mid = await doIt();
      const state = await run(40), seen1 = await seenNow(); await wait(coastMs + 200);
      // The mouse is taken off the heart before the second picture is read: the scene lights the tissue under a mouse, and
      // that light is not a turn. (The row 'press, mouse left where it is' below shows where that light lies.)
      await page.mouse.move(3, 3); await wait(lightLeavesMs); const after = await shot();
      const result = {...(mid ?? {}), pressed: state.pressed, label: state.label, heartPixelsChanged: differ(before, after), spotClicks: seen1.spotClicks - seen0.spotClicks, pointerClicksOnPage: seen1.clicks - seen0.clicks,
        canvasPresses: seen1.canvasDowns - seen0.canvasDowns, pointerCancels: seen1.cancels - seen0.cancels, cursorAfter: await cursorNow(), pageScrolledPx: await scrollNow()};
      if (state.pressed === 'true') { await page.locator('button[data-hairline-spot="' + spot + '"]').focus(); await page.keyboard.press('Enter'); await run(40); }
      await page.evaluate(() => window.scrollTo(0, 0)); await page.mouse.move(3, 3); await wait(Math.max(afterTurnMs, coastMs) + 200);
      return result;
    };
    // What the page states of the turn: the readout's azimuth and grab, and how many of the hand's events the page has heard.
    const said = () => page.evaluate(() => { const r = document.getElementById('priorbeat-heart')?.priorbeatReadout?.(); return {azimuth: r?.camera?.azimuth ?? null, grab: r?.grab ?? null, hand: window.__hand.length}; });
    // The hand is held at its end until the page has heard its move to the end (known by its place: that a move was sent does
    // not say the page has heard it) and, where the travel across passes the slop, until a picture holds the turn: one the scene
    // drew at or after that hearing, with the azimuth the readout states now. The turn is read there; then the hand is let go.
    // The bound is holdMs; where it is reached the row says which of the two did not come, and the drag fails.
    const hold = async (from, end, needsPicture) => {
      await page.waitForFunction(q => window.__heldState(q)[q.needsPicture ? 'aPictureHoldsTheTurn' : 'theMoveToTheEndWasHeard'], {from, end, needsPicture}, {timeout: holdMs}).catch(() => null);
      return {...await said(), ...await page.evaluate(q => window.__heldState(q), {from, end})}; };
    /** A drag's turn, judged (turn-reading.ts). A move to the end that the page never heard fails the drag whatever else it reads; so does a travel past the slop whose turn no picture held while the hand was held. `held.noMove`: the hand did not move at all. */
    const judgeDrag = (before, held, across, slopPx) => { const judged = turn.judgeGesture({acrossPx: across, slopPx, eyeTurnPerPx, grabBefore: before.grab, grabAfter: held.grab, azimuthBeforeDeg: before.azimuth, azimuthAfterDeg: held.azimuth});
      const read = !held.noMove && !held.theMoveToTheEndWasHeard ? {...judged, verdict: 'FAIL', why: 'the page did not hear the hand\'s move to its end in ' + holdMs + ' ms' + (judged.why ? '; ' + judged.why : '')}
        : judged.verdict === 'PASS' && judged.countedPx !== 0 && !held.aPictureHoldsTheTurn ? {...judged, verdict: 'FAIL', why: 'no picture held the turn in ' + holdMs + ' ms with the hand held at its end'} : judged, r4 = v => v === null ? null : Math.round(v * 10000) / 10000;
      return {theTurn: read.verdict, ...(read.why ? {why: read.why} : {}), grabBefore: before.grab, grabWithTheHandHeld: held.grab, theMoveToTheEndWasHeard: held.noMove ? 'THE HAND DID NOT MOVE' : held.theMoveToTheEndWasHeard, aPictureHoldsTheTurn: held.aPictureHoldsTheTurn ?? null, acrossPx: across, slopPx, countedPx: read.countedPx, wantDeg: r4(read.wantDeg), gotDeg: r4(read.gotDeg), offPxOfTheHand: r4(read.offPx), allowancePx: turn.allowancePx}; };
    const mouseDrag = (dx, dy, steps) => async () => { const before = await said(); await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= steps; i++) await page.mouse.move(x + dx * i / steps, y + dy * i / steps);
      const held = dx || dy ? await hold(before.hand, [x + dx, y + dy], turn.countedPx(dx, slopMouse) !== 0) : {...await said(), noMove: true};
      const cursorDuring = await cursorNow(); await page.mouse.up(); return {cursorDuring, turn: judgeDrag(before, held, dx, slopMouse)}; };
    const touch = (type, px, py) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: px, y: py, id: 1, radiusX: 1, radiusY: 1, force: 1}]});
    const fingerDrag = (dx, dy, steps) => async () => { const before = await said(); await touch('touchStart', x, y); await wait(30); for (let i = 1; i <= steps; i++) { await touch('touchMove', x + dx * i / steps, y + dy * i / steps); await wait(16); }
      const held = await hold(before.hand, [x + dx, y + dy], turn.countedPx(dx, slopFinger) !== 0);
      const cursorDuring = await cursorNow(); await touch('touchEnd'); await wait(60); return {cursorDuring, turn: judgeDrag(before, held, dx, slopFinger)}; };
    const fingerTap = () => async () => { await touch('touchStart', x, y); await wait(40); await touch('touchEnd'); await wait(60); return {}; };

    row.mouse = {
      press: await act(mouseDrag(0, 0, 1)),
      ['moved ' + (slopMouse - 1) + ' px']: await act(mouseDrag(slopMouse - 1, 0, 1)),
      ['moved ' + slopMouse + ' px']: await act(mouseDrag(slopMouse, 0, 1)),
      'dragged 80 px across': await act(mouseDrag(80, 0, 10)),
      'dragged 80 px down': await act(mouseDrag(0, 80, 10)),
    };
    // Where the pixels a mouse changes without turning the heart lie: one press with the mouse left where it is, the box of
    // the changed pixels beside the pointer's place, and the same heart read again once the mouse has left it.
    { const before = await shot(); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.up(); const state = await run(40); await wait(coastMs + 200);
      const lit = differBox(before, await shot()), box = lit.box, sceneSaysLit = await page.evaluate(() => document.getElementById('priorbeat-heart').dataset.pointerLit ?? null);
      await page.mouse.move(3, 3); await wait(lightLeavesMs); const left = differ(before, await shot());
      row.mouse['press, mouse left where it is'] = {pointerAt: [Math.round(x), Math.round(y)], heartPixelsChanged: lit.changed, boxOfTheChangedPixels: box, middleOfTheChangedPixels: lit.middle,
        pointerInsideTheBox: box ? x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] : null,
        farthestChangedPixelFromThePointerPx: box ? Math.round(Math.max(...[[box[0], box[1]], [box[2], box[1]], [box[0], box[3]], [box[2], box[3]]].map(([cx, cy]) => Math.hypot(cx - x, cy - y)))) : null,
        heartPixelsChangedOnceTheMouseLeft: left, pressed: state.pressed, sceneSaysLitWhileTheMouseWasThere: sceneSaysLit, sceneSaysLitOnceItLeft: await page.evaluate(() => document.getElementById('priorbeat-heart').dataset.pointerLit ?? null)};
      if (state.pressed === 'true') { await page.locator('button[data-hairline-spot="' + spot + '"]').focus(); await page.keyboard.press('Enter'); await run(40); }
      await wait(afterTurnMs + 200); }
    // A plain click soon after a turn: is it the spot's, or is it lost?
    { const drag = mouseDrag(80, 0, 10); row.mouse['click 200 ms after a turn'] = await act(async () => { const made = await drag(); await wait(200); await page.mouse.click(x, y); return {turn: made.turn}; }); }
    row.finger = {
      tap: await act(fingerTap()),
      ['moved ' + (slopFinger - 2) + ' px']: await act(fingerDrag(slopFinger - 2, 0, 1)),
      ['moved ' + (slopFinger + 2) + ' px']: await act(fingerDrag(slopFinger + 2, 0, 2)),
      'dragged 80 px across': await act(fingerDrag(80, 0, 10)),
      'dragged 80 px down': await act(fingerDrag(0, 80, 10)),
    };
    { const drag = fingerDrag(80, 0, 10), tap = fingerTap(); row.finger['tap 200 ms after a turn'] = await act(async () => { const made = await drag(); await wait(140); await tap(); return {turn: made.turn}; }); }
    // A throw that begins on a spot: the hand is let go while it moves. Does the heart coast, for how long, does the page
    // scroll, and does the spot's own selected label stay selected? The wave is held, so every picture the scene draws
    // after the release is the coast's. FIXTURE: the made-up anchors do not turn with the heart.
    { const quiet0 = await page.evaluate(() => window.__real); await wait(500); row.picturesIn500msWithNoHand = (await page.evaluate(() => window.__real)) - quiet0;
      const canScroll = await page.evaluate(() => ({pagePx: document.scrollingElement.scrollHeight - window.innerHeight, acrossPx: document.scrollingElement.scrollWidth - window.innerWidth}));
      const thrown = async kind => {
        await page.locator('button[data-hairline-spot="' + spot + '"]').focus(); await page.keyboard.press('Enter'); const selected = await run(60);
        const before = await shot(), grab0 = (await said()).grab, mark = await page.evaluate(() => ({ups: window.__upAt.length, scrolls: window.__scrolls, real: window.__realAt.length, hand: window.__hand.length}));
        // The hand's events are sent 8 ms apart without waiting for the page to answer each one: a software-drawn heart takes
        // longer than that over a picture, and a hand the page had waited on would read as still before it let go.
        const sent = [], mouse = (type, px) => sent.push(cdp.send('Input.dispatchMouseEvent', {type, x: px, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'mouse'}));
        if (kind === 'mouse') { await page.mouse.move(x, y); mouse('mousePressed', x); for (let i = 1; i <= 6; i++) { await wait(8); mouse('mouseMoved', x + 20 * i); } await wait(8); mouse('mouseReleased', x + 120); }
        else { sent.push(touch('touchStart', x, y)); for (let i = 1; i <= 6; i++) { await wait(8); sent.push(touch('touchMove', x + 20 * i, y)); } await wait(8); sent.push(touch('touchEnd')); }
        await Promise.all(sent);
        await wait(coastMs + 500);
        const held = await run(40), settled = await shot(), counted = turn.judgeCount(grab0, (await said()).grab); await wait(400); const later = await shot();
        const seen = await page.evaluate(m => { const up = window.__upAt[m.ups] ?? null, after = up === null ? [] : window.__realAt.slice(m.real).filter(t => t > up);
          return {motionReduced: matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-reduced-motion'), hand: window.__hand.slice(m.hand).map(h => h[0].replace('pointer', '') + '@' + (up === null ? h[1] : Math.round((h[1] - up) * 10) / 10) + ':' + h[2]).join(' '), picturesAt: after.map(t => Math.round(t - up)).join(' '), release: up !== null, picturesAfterRelease: after.length, lastPictureMsAfterRelease: after.length ? Math.round(after.at(-1) - up) : 0, scrollEvents: window.__scrolls - m.scrolls, scrolledMostPx: window.__scrollMost, scrollYNow: Math.round(window.scrollY)}; }, mark);
        const out = {theCount: counted.verdict, ...(counted.why ? {why: counted.why} : {}), grab: counted.grab, selectedBefore: selected.pressed, labelBefore: selected.label, ...seen, heartPixelsChangedByTurnAndCoast: differ(before, settled), heartPixelsChangedAfterTheCoast: differ(settled, later), pressedAfter: held.pressed, labelAfter: held.label};
        if (held.pressed === 'true') { await page.locator('button[data-hairline-spot="' + spot + '"]').focus(); await page.keyboard.press('Enter'); await run(40); }
        await page.mouse.move(3, 3); await wait(300);
        return out; };
      row.throwFromASpot = {coastMsInConfig: coastMs, pageCanScrollPx: canScroll, mouse: await thrown('mouse'), finger: await thrown('finger')}; }
    // A flick the page hears as one move: down on the spot, one move of 120 px, up. Does the heart turn, and does the scene
    // draw after the hand has gone? The wave is held, so every picture after the release is the heart's own turn or coast.
    // Two rows: a hand's flick (120 px in 60 ms), and a far faster one (17 ms) that shows the scene's rule: let go, the heart
    // keeps its speed, so a fast flick carries it whole turns round. Each event is sent with its own time written on it
    // (seconds since 1970), so that the time from the down to the lift is the one named and a run can be made again. The
    // rule's forecast stands beside each: a heart that comes to rest near a whole turn shows few pixels changed at rest,
    // and that is not a lost turn (smoke-flick.mjs reads every picture of the coast).
    { const flick = async (kind, downToUpMs) => {
        const grab0 = (await said()).grab, before = await shot(), seen0 = await seenNow(), mark = await page.evaluate(() => ({ups: window.__upAt.length, real: window.__realAt.length, hand: window.__hand.length}));
        if (kind === 'mouse') await page.mouse.move(x, y);
        const t0 = Date.now() / 1000, stamp = part => t0 + downToUpMs * part / 1000;
        const sent = [], mouse = (type, px, part) => sent.push(cdp.send('Input.dispatchMouseEvent', {type, x: px, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'mouse', timestamp: stamp(part)}));
        const finger = (type, px, part) => sent.push(cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: px, y, id: 1, radiusX: 1, radiusY: 1, force: 1}], timestamp: stamp(part)}));
        if (kind === 'mouse') { mouse('mousePressed', x, 0); await wait(downToUpMs / 2); mouse('mouseMoved', x + 120, 0.5); await wait(downToUpMs / 2); mouse('mouseReleased', x + 120, 1); }
        else { finger('touchStart', x, 0); await wait(downToUpMs / 2); finger('touchMove', x + 120, 0.5); await wait(downToUpMs / 2); finger('touchEnd', 0, 1); }
        await Promise.all(sent);
        await wait(coastMs + 500);
        const state = await run(40), settled = await shot(), seen1 = await seenNow(), counted = turn.judgeCount(grab0, (await said()).grab), radius = counted.grab.own ? counted.grab.radiusPx : null;
        const seen = await page.evaluate(m => { const up = window.__upAt[m.ups] ?? null, after = up === null ? [] : window.__realAt.slice(m.real).filter(t => t > up), hand = window.__hand.slice(m.hand), down = hand.find(h => h[0] === 'pointerdown');
          return {hand: hand.map(h => h[0].replace('pointer', '') + '@' + (up === null ? h[1] : Math.round((h[1] - up) * 10) / 10) + ':' + h[2]).join(' '), movesHeard: hand.filter(h => h[0] === 'pointermove' && (!down || h[1] >= down[1])).length,
            downToUpMsHeard: up !== null && down ? Math.round((up - down[1]) * 10) / 10 : null, picturesAfterRelease: after.length, lastPictureMsAfterRelease: after.length ? Math.round(after.at(-1) - up) : null}; }, mark);
        const out = {downToUpMsAsked: downToUpMs, ...seen, heartPixelsChangedAtRest: differ(before, settled), theCount: counted.verdict, ...(counted.why ? {why: counted.why} : {}), grab: counted.grab,
          withTheRadiusStatedTheRuleGivesNotJudged: forecast(120, kind === 'mouse' ? slopMouse : slopFinger, seen.downToUpMsHeard, radius), spotClicks: seen1.spotClicks - seen0.spotClicks, pressedAfter: state.pressed};
        if (state.pressed === 'true') { await page.locator('button[data-hairline-spot="' + spot + '"]').focus(); await page.keyboard.press('Enter'); await run(40); }
        await page.mouse.move(3, 3); await wait(afterTurnMs + 300);
        return out; };
      row.oneMoveFlickFromASpot = {'a hand, 120 px in 60 ms': {mouse: await flick('mouse', 60), finger: await flick('finger', 60)},
        'fast, 120 px in 17 ms, shows the rule': {mouse: await flick('mouse', 17), finger: await flick('finger', 17)}}; }
    // A finger's turn from a spot sends no click of its own. Is a tap on another control soon after it lost? The times are the page's own.
    { const other = await page.evaluate(() => { const hits = b => { const r = b.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2]; return r.width > 0 && b.contains(document.elementFromPoint(c[0], c[1])) ? c : null; };
        const b = [...document.querySelectorAll('button[aria-label="Play wave"],button[aria-label="Pause wave"]'), ...document.querySelectorAll('button:not([data-hairline-spot])')].find(x => x && hits(x)); if (!b) return null;
        window.__other = {ups: [], downs: [], clicks: []};
        document.addEventListener('pointerup', e => { if (e.pointerType === 'touch') window.__other.ups.push(e.timeStamp); }, true);
        document.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') window.__other.downs.push(e.timeStamp); }, true);
        // Heard on the document for whatever control stands at that point: the page may make the button anew when it is pressed.
        const at = hits(b); document.addEventListener('click', e => { if (e.detail > 0 && Math.abs(e.clientX - at[0]) < 2 && Math.abs(e.clientY - at[1]) < 2 && e.target.closest('button')) window.__other.clicks.push(e.timeStamp); }, true);
        return {at: hits(b), name: b.getAttribute('aria-label') ?? b.textContent.trim().slice(0, 30)}; });
      if (other) { const tapOther = async () => { const sent = [touch('touchStart', other.at[0], other.at[1])]; await wait(30); sent.push(touch('touchEnd')); await Promise.all(sent); await wait(150); };
        const read = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__other)));
        await touch('touchStart', x, y); await wait(30); for (let i = 1; i <= 5; i++) { await touch('touchMove', x + 16 * i, y); await wait(16); }
        // The tap is sent 100 ms after the release, by this script's own clock; the page's own times are what is reported.
        const let_ = touch('touchEnd'); await wait(100); await tapOther(); await let_; const soon = await read();
        await wait(afterTurnMs + 300);
        await tapOther(); const later = await read();
        row.otherControlAfterFingerTurn = {control: other.name, tapBeganMsAfterTheTurnWasLetGo: round(soon.downs.at(-1) - soon.ups[0]), clicksTheControlHeard: soon.clicks.length,
          laterTapBeganMsAfter: round(later.downs.at(-1) - later.ups[0]), clicksTheControlHeardFromTheLaterTap: later.clicks.length - soon.clicks.length}; }
      else row.otherControlAfterFingerTurn = {control: null, reachable: false}; }
    // Every judged row that did not pass, by name.
    for (const kind of ['mouse', 'finger']) for (const [what, r] of Object.entries(row[kind] ?? {})) if (r.turn && r.turn.theTurn !== 'PASS') report.failed.push(name + ', ' + kind + ', ' + what + ': the turn ' + r.turn.theTurn + ': ' + (r.turn.why ?? ''));
    for (const kind of ['mouse', 'finger']) { const r = row.throwFromASpot?.[kind]; if (r && r.theCount !== 'PASS') report.failed.push(name + ', ' + kind + ', throw from a spot: the count ' + r.theCount + ': ' + (r.why ?? '')); }
    for (const [what, pair] of Object.entries(row.oneMoveFlickFromASpot ?? {})) for (const kind of ['mouse', 'finger']) if (pair[kind].theCount !== 'PASS') report.failed.push(name + ', ' + kind + ', one-move flick, ' + what + ': the count ' + pair[kind].theCount + ': ' + (pair[kind].why ?? ''));
    row.realFramesCounted = await page.evaluate(() => window.__real); row.realAnchorsMost = await page.evaluate(() => window.__realAnchors);
    await page.screenshot({path: join(out, name + '-FIXTURE-drag-end.png')});
    await context.close();
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
report.built = built;
writeFileSync(join(out, 'FIXTURE-drag-report.json'), JSON.stringify(report, null, 1));
for (const [name, row] of Object.entries(report.sizes)) {
  console.log('==', name, JSON.stringify({spot: row.spot, waveHeld: row.waveHeld, heartPixels: row.heartPixels, changedWithNoHand: row.changedWithNoHand}));
  console.log('   pictures in 500 ms with no hand', row.picturesIn500msWithNoHand, '| most anchors in the scene\'s own frames', row.realAnchorsMost);
  console.log('   throw from a spot |', JSON.stringify(row.throwFromASpot));
  console.log('   other control after a finger turn |', JSON.stringify(row.otherControlAfterFingerTurn));
  for (const [what, r] of Object.entries(row.oneMoveFlickFromASpot ?? {})) for (const kind of ['mouse', 'finger']) console.log('   one-move flick from a spot |', what, '|', kind, '|', JSON.stringify(r[kind]));
  for (const kind of ['mouse', 'finger']) for (const [what, r] of Object.entries(row[kind] ?? {})) console.log('  ', kind, '|', what, '|', JSON.stringify(r));
}
console.log('errors', JSON.stringify(report.errors));
console.log('failed', JSON.stringify(report.failed));
{ const turns = Object.values(report.sizes).flatMap(row => ['mouse', 'finger'].flatMap(kind => Object.values(row[kind] ?? {}).map(r => r.turn?.theTurn).filter(Boolean)));
  const counts = Object.values(report.sizes).flatMap(row => ['mouse', 'finger'].flatMap(kind => [row.throwFromASpot?.[kind]?.theCount, ...Object.values(row.oneMoveFlickFromASpot ?? {}).map(pair => pair[kind]?.theCount)].filter(Boolean)));
  const n = (list, v) => list.filter(x => x === v).length;
  console.log('THE TURN, judged to', turn.allowancePx, 'px of the hand with the radius the page states:', n(turns, 'PASS'), 'PASS,', n(turns, 'FAIL'), 'FAIL, of', turns.length, '| THE COUNT of a throw and of a flick:', n(counts, 'PASS'), 'PASS,', n(counts, 'FAIL'), 'FAIL, of', counts.length); }
console.log('FIXTURE drag smoke written to', out);
if (report.errors.length || report.failed.length) process.exitCode = 1;
