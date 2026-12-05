// FIXTURE smoke for the spots: the labels that show only when asked for.
// Not product evidence and not the judge.
//
// Config lists no such label yet, so this script makes its own build in the
// folder it is given, with three made-up "show": "dwell" lines added to the
// config in memory (no file in config/ is touched), and made-up anchors sent to
// the page as the drawn-frame event. It then rests a pointer on a spot, presses
// one, taps one, uses the keyboard, and drags away from one, and reads what the
// page did. Its pictures are FIXTURE pictures.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-spots.mjs <new folder outside the repo>
import {build, preview} from 'vite';
import {chromium} from 'playwright-core';
import {existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {execFileSync} from 'node:child_process';

const out = resolve(process.argv[2] ?? '');
if (!process.argv[2] || existsSync(out) || out.startsWith(resolve('.') + '/')) throw Error('Give a new folder outside the repo');
mkdirSync(out, {recursive: true});
const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
const path = code => cfg.routes.app + cfg.screens.find(s => s.code === code).address;
const touchPx = cfg.layout.minTouchPx, dwellMs = cfg.motion.interactions.find(i => i.n === 16).ms.dwell;

/** FIXTURE: the screen's three labels at load and three that wait to be asked for. The last two anchors are put closer than a fingertip. */
const fixtureLabels = {'FI-4': [
  {id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'},
  {id: 'speed-channel', anchor: 'speed-channel', value: 'cases.wren.speeds.channel1'},
  {id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest'},
  {id: 'speed-channel-entrance', anchor: 'speed-channel-entrance', value: 'cases.wren.speeds.channel1Entrance', show: 'dwell'},
  {id: 'speed-channel-2', anchor: 'speed-channel-2', value: 'cases.wren.speeds.channel2', show: 'dwell'},
  {id: 'speed-channel-3', anchor: 'speed-channel-3', value: 'cases.wren.speeds.channel3', show: 'dwell'},
]};
const dist = join(out, 'dist');
await build({logLevel: 'error', build: {outDir: dist}, plugins: [{name: 'fixture-dwell-labels', enforce: 'pre', transform(code, id) {
  if (!id.split('?')[0].endsWith('/config/showcase.json')) return null;
  const c = JSON.parse(code); c.layout.hairlines.labels = fixtureLabels; return JSON.stringify(c);
}}]});
// The site's page links its credits page, which the product build writes after this step; an empty folder stands in for it here.
mkdirSync(join(dist, 'credits'));
symlinkSync(resolve('config'), join(out, 'config'));
execFileSync(process.execPath, [resolve('tools/route-files.mjs'), '--emit'], {cwd: out});
const server = await preview({logLevel: 'error', build: {outDir: dist}, preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const report = {FIXTURE: true, commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), limits: cfg.layout.hairlines, minTouchPx: touchPx, dwellMs, sizes: {}, errors: []};
const round = n => Math.round(n * 100) / 100;

/** The made-up frame. The beat moves each anchor a little; `speed-channel-3` sits ten pixels from `speed-channel-2`. */
const frameFor = (slot, index) => {
  const h = Math.min(slot.height * 0.62, slot.width * 0.7), w = h * 0.86, cx = slot.left + slot.width / 2, cy = slot.top + slot.height / 2;
  const envelope = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], travel = 3, phase = (index / 60) % 1;
  const at = (rest, k) => ({rest, screen: [rest[0] + travel * Math.sin(2 * Math.PI * phase + k), rest[1] + travel * Math.cos(2 * Math.PI * phase + k) * 0.6]});
  const on = (u, v) => [envelope[0] + w * u, envelope[1] + h * v], second = on(0.5, 0.2);
  const anchors = [['speed-healthy', on(0.34, 0.40)], ['speed-channel', on(0.56, 0.60)], ['wall-thinnest', on(0.64, 0.34)], ['channel-1', on(0.48, 0.72)],
    ['speed-channel-entrance', on(0.3, 0.8)], ['speed-channel-2', second], ['speed-channel-3', [second[0] + 10, second[1]]]]
    .map(([id, rest], k) => ({id, ...at(rest, k), travel, facing: true, depth: 0, scenePoint: [0, 0, 0]}));
  return {FIXTURE: true, frame: {index, timeMs: index * 1000 / 60}, envelope, anchors};
};

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    const touch = width < 1000;
    const row = report.sizes[name] = {viewport: [width, height], touch};
    const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch});
    // The scene now sends its own drawn-frame events, with no anchors. A fixture run answers only its own made-up frames.
    await context.addInitScript(() => window.addEventListener('priorbeat:drawn', e => { if (!e.detail?.FIXTURE) e.stopImmediatePropagation(); }, true));
    const page = await context.newPage();
    page.on('pageerror', e => report.errors.push(name + ': ' + e.message));
    await page.goto(base + path('FI-4'));
    await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
    await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
    const slot = await page.evaluate(() => { const r = document.getElementById('priorbeat-heart').getBoundingClientRect(); return {left: r.left, top: r.top, width: r.width, height: r.height}; });
    // Count presses that reach the heart's canvas, where the turn begins.
    await page.evaluate(() => { window.__canvasDowns = 0; document.querySelector('#priorbeat-heart canvas').addEventListener('pointerdown', () => { window.__canvasDowns++; }); });
    let index = 0;
    /** Send `n` frames a sixtieth of a second apart and read each one: which labels have parts, their states, and how many lines. */
    const run = async n => { const frames = Array.from({length: n}, () => frameFor(slot, index++)); return page.evaluate(({frames}) => {
      const heart = document.getElementById('priorbeat-heart');
      return frames.map(f => { heart.dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: f}));
        const parts = [...document.querySelectorAll('[data-hairline-part]')].map(el => ({id: el.getAttribute('data-hairline-id'), part: el.getAttribute('data-hairline-part'), state: el.getAttribute('data-hairline-state')}));
        return {t: f.frame.timeMs, lines: new Set(parts.filter(p => p.part === 'line').map(p => p.id)).size, labels: Object.fromEntries(parts.filter(p => p.part === 'label').map(p => [p.id, p.state])), dots: parts.filter(p => p.part === 'dot').map(p => p.id)};
      });
    }, {frames}); };
    const seen = (trace, id) => trace.findIndex(f => f.labels[id] || f.dots.includes(id));
    const gone = (trace, id) => trace.findIndex(f => !f.labels[id] && !f.dots.includes(id));
    const pressedOf = id => page.evaluate(i => document.querySelector('button[data-hairline-spot="' + i + '"]')?.getAttribute('aria-pressed') ?? null, id);
    const anchorNow = id => frameFor(slot, index - 1).anchors.find(a => a.id === id);

    // 1. The screen's own labels come in. No spot's label shows unasked.
    const opening = await run(60);
    row.opening = {linesAtEnd: opening.at(-1).lines, labelsAtEnd: Object.keys(opening.at(-1).labels), mostLines: Math.max(...opening.map(f => f.lines))};

    // 2. The spots as the page has them: size, what is hit at the centre, what they hold and paint.
    row.spots = await page.evaluate(() => [...document.querySelectorAll('button[data-hairline-spot]')].map(b => {
      const r = b.getBoundingClientRect(), s = getComputedStyle(b), c = [r.left + r.width / 2, r.top + r.height / 2];
      return {id: b.getAttribute('data-hairline-spot'), reach: b.getAttribute('data-hairline-reach'), width: r.width, height: r.height, centre: c, centreHitsItself: document.elementFromPoint(c[0], c[1]) === b,
        text: b.textContent, name: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed'), isPart: b.hasAttribute('data-hairline-part'), hasRole: b.hasAttribute('data-layout-role'),
        inLayer: !!b.closest('[data-hairline-layer]'), background: s.backgroundColor, border: s.borderTopWidth, outline: s.outlineStyle, tabIndex: b.tabIndex};
    }));
    for (const s of row.spots) { const a = anchorNow(s.id); s.centreToAnchorPx = round(Math.hypot(s.centre[0] - a.screen[0], s.centre[1] - a.screen[1])); s.centre = s.centre.map(round); }
    row.spotIds = row.spots.map(s => s.id + ':' + s.reach);
    // Hiding the spots must change no pixel: they paint nothing.
    const shown = await page.screenshot({path: join(out, name + '-FIXTURE-spots.png')});
    const style = await page.addStyleTag({content: 'button[data-hairline-spot]{visibility:hidden!important}'});
    const hidden = await page.screenshot(), again = await page.screenshot();
    await style.evaluate(el => el.remove());
    row.spotsPaint = {bytesDifferFromHidden: !shown.equals(hidden), pageItselfFlickers: !hidden.equals(again)};

    const first = 'speed-channel-entrance', second = 'speed-channel-2', away = [3, 3];
    if (!touch) {
      // 3. Rest the pointer on a spot: its label comes after the dwell and not before; move away and it goes.
      const a = anchorNow(first).rest; await page.mouse.move(a[0], a[1]);
      const rest = await run(90), cameAt = seen(rest, first);
      await page.mouse.move(away[0], away[1]);
      const left = await run(60), wentAt = gone(left, first);
      row.dwell = {labelFirstFrame: cameAt, labelAfterMs: round(cameAt * 1000 / 60), heldAfterMs: round(rest.findIndex(f => f.labels[first] === 'held') * 1000 / 60), mostLines: Math.max(...rest.map(f => f.lines)),
        stateOnLeaving: left[0].labels[first] ?? 'absent', goneAfterMs: round(wentAt * 1000 / 60), pressedAfter: await pressedOf(first)};
      // 4. A click on a spot selects it: the label stays when the pointer has gone. A second click lets it go.
      const b = anchorNow(second).rest;
      await page.mouse.click(b[0], b[1]); await page.mouse.move(away[0], away[1]);
      const kept = await run(90); const on = await pressedOf(second);
      await page.mouse.click(b[0], b[1]); await page.mouse.move(away[0], away[1]);
      const dropped = await run(60);
      row.click = {pressedAfterFirst: on, labelAtEnd: kept.at(-1).labels[second] ?? 'absent', linesAtEnd: kept.at(-1).lines, pressedAfterSecond: await pressedOf(second), labelAfterSecond: dropped.at(-1).labels[second] ?? 'absent'};
      // 5. A press that begins on a spot and is dragged away selects nothing. Does the press reach the canvas?
      const before = await page.evaluate(() => window.__canvasDowns);
      await page.mouse.move(a[0], a[1]); await page.mouse.down(); await page.mouse.move(a[0] + 80, a[1] + 10, {steps: 4}); await page.mouse.up(); await page.mouse.move(away[0], away[1]);
      const dragged = await run(30), afterSpot = await page.evaluate(() => window.__canvasDowns);
      const bare = [slot.left + slot.width / 2, slot.top + slot.height / 2];
      const underBare = await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); return el.tagName + (el.hasAttribute('data-hairline-spot') ? '[spot]' : ''); }, bare);
      await page.mouse.move(bare[0], bare[1]); await page.mouse.down(); await page.mouse.up(); await page.mouse.move(away[0], away[1]);
      await run(30);
      row.drag = {pressedAfterDragAway: await pressedOf(first), labelAfterDragAway: dragged.at(-1).labels[first] ?? 'absent', canvasPressesFromSpot: afterSpot - before,
        elementAtBareHeart: underBare, canvasPressesFromBareHeart: (await page.evaluate(() => window.__canvasDowns)) - afterSpot};
    } else {
      // 3. A touch never dwells. A tap on a spot selects it; a second tap lets it go.
      const a = anchorNow(first).rest;
      await page.touchscreen.tap(a[0], a[1]);
      const kept = await run(90); const on = await pressedOf(first);
      await page.touchscreen.tap(a[0], a[1]);
      const dropped = await run(60);
      row.tap = {pressedAfterFirst: on, labelFirstFrame: seen(kept, first), labelAtEnd: kept.at(-1).labels[first] ?? 'absent', linesAtEnd: kept.at(-1).lines, pressedAfterSecond: await pressedOf(first), labelAfterSecond: dropped.at(-1).labels[first] ?? 'absent'};
    }
    // 6. The keyboard: focus a spot, Enter selects it, Enter again lets it go. Then both spots at once against the maximum.
    await page.locator('button[data-hairline-spot="' + first + '"]').focus();
    const focusRing = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return {onSpot: document.activeElement.hasAttribute('data-hairline-spot'), outline: s.outlineStyle + ' ' + s.outlineWidth}; });
    await page.keyboard.press('Enter');
    const keyed = await run(90), keyOn = await pressedOf(first);
    await page.locator('button[data-hairline-spot="' + second + '"]').focus(); await page.keyboard.press('Space');
    const both = await run(90);
    const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return {onSpot: document.activeElement.hasAttribute('data-hairline-spot'), outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor + ' offset ' + s.outlineOffset}; });
    row.keyboard = {focus: focusRing, ringAfterKey: ring, pressedAfterEnter: keyOn, labelAfterEnter: keyed.at(-1).labels[first] ?? 'absent', bothPressed: [await pressedOf(first), await pressedOf(second)],
      linesWithBoth: both.at(-1).lines, mostLinesWithBoth: Math.max(...both.map(f => f.lines)), labelsWithBoth: Object.keys(both.at(-1).labels), max: cfg.layout.hairlines.max};
    await page.screenshot({path: join(out, name + '-FIXTURE-both-selected.png')});
    // 7. The third spot lies ten pixels from the second and is reached by keyboard alone. With a third selection a sixth
    // line would be wanted (three at load and three selected): the oldest selected must let go and the limit hold on every frame.
    const third = 'speed-channel-3';
    await page.locator('button[data-hairline-spot="' + third + '"]').focus(); await page.keyboard.press('Enter');
    const three = await run(120);
    row.limit = {max: cfg.layout.hairlines.max, mostLines: Math.max(...three.map(f => f.lines)), pressed: {[first]: await pressedOf(first), [second]: await pressedOf(second), [third]: await pressedOf(third)},
      oldestStateOnFirstFrame: three[1].labels[first] ?? 'absent', oldestGoneAfterMs: round(gone(three, first) * 1000 / 60), labelsAtEnd: Object.keys(three.at(-1).labels), hiddenAtEnd: [first, second, third].filter(id => !three.at(-1).labels[id])};
    // 8. A panel row's line to its source, and Esc. FIXTURE: the script names the row's anchor, as the row's own hook will.
    const marked = await page.evaluate(() => { const el = document.querySelector('[data-layout-role] [data-highlight="true"]'); if (!el) return false; el.setAttribute('data-hairline-source', 'channel-1'); return true; });
    const sourceOf = f => f.dots.includes('source:channel-1');
    const opened = await run(90);
    const unmark = () => page.evaluate(() => document.querySelector('[data-hairline-source]')?.removeAttribute('data-hairline-source'));
    await unmark(); const closedByPointer = await run(30);
    if (marked) await page.evaluate(() => document.querySelector('[data-layout-role] [data-highlight="true"]').setAttribute('data-hairline-source', 'channel-1'));
    const reopened = await run(90);
    await page.keyboard.press('Escape'); await unmark(); const closedByKey = await run(30);
    row.source = {rowMarked: marked, drawn: opened.some(sourceOf), firstFrame: opened.findIndex(sourceOf), mostLines: Math.max(...opened.map(f => f.lines), ...reopened.map(f => f.lines)),
      goneAfterMsWithoutKey: round(closedByPointer.findIndex(f => !sourceOf(f)) * 1000 / 60), goneAfterMsWithEsc: round(closedByKey.findIndex(f => !sourceOf(f)) * 1000 / 60), screenAfterEsc: await page.locator('main[data-screen]').getAttribute('data-screen')};
    // 9. The Tab key alone, from the top of the page: every spot is reached, in config's order, the keyboard-only one too;
    // Enter and Space each toggle it.
    await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
    const reached = [];
    for (let i = 0; i < 300 && !reached.includes(third); i++) {
      await page.keyboard.press('Tab');
      const id = await page.evaluate(() => document.activeElement?.getAttribute?.('data-hairline-spot') ?? null);
      if (id && !reached.includes(id)) reached.push(id);
    }
    const inPage = await page.evaluate(() => [...document.querySelectorAll('button[data-hairline-spot]')].map(b => b.getAttribute('data-hairline-spot')));
    const stateOf = async () => { const trace = await run(40); return {pressed: await pressedOf(third), label: trace.at(-1).labels[third] ?? 'absent', dot: trace.at(-1).dots.includes(third)}; };
    const onThird = await page.evaluate(() => ({id: document.activeElement?.getAttribute?.('data-hairline-spot') ?? null, reach: document.activeElement?.getAttribute?.('data-hairline-reach') ?? null, pointerEvents: getComputedStyle(document.activeElement).pointerEvents, tabIndex: document.activeElement.tabIndex}));
    const before = await stateOf();
    await page.keyboard.press('Enter'); const afterEnter = await stateOf();
    await page.keyboard.press('Space'); const afterSpace = await stateOf();
    row.tabOnly = {reachedInOrder: reached, spotsInPageOrder: inPage, focused: onThird, before, afterEnter, afterSpace};
    await context.close();
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
writeFileSync(join(out, 'FIXTURE-spots-report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
console.log('FIXTURE spots smoke written to', out);
