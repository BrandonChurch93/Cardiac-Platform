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
// A site held by a panel row's line (the lead, 1:59 PM MT, 5 December 2026). Config's Channel 1 row now names
// speed-channel-entrance, the anchor of this script's first spot. Where a row names a site and the band draws rows'
// lines, the layer offers no spot there: the row's line holds the site. At such a size the script prints that (the
// line in the page, its state, how far its site end stands from the made-up anchor) and does not wait for a button
// the page does not owe: every step that presses, rests on or focuses that spot is printed as not read. At the other
// sizes everything is read as before. This script still judges nothing by its exit code.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-spots.mjs <new folder outside the repo>
import {preview} from 'vite';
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
const touchPx = cfg.layout.minTouchPx, dwellMs = cfg.motion.interactions.find(i => i.n === 16).ms.dwell;

/** FIXTURE: the screen's three labels at load and five that wait to be asked for. `speed-channel-3` is put ten pixels from `speed-channel-2`, and
 * `speed-beside-load` five pixels from a label the screen shows at load, where no spot may be offered. */
const fixtureLabels = {'FI-4': [
  {id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'},
  {id: 'speed-channel', anchor: 'speed-channel', value: 'cases.wren.speeds.channel1'},
  {id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest'},
  {id: 'speed-channel-entrance', anchor: 'speed-channel-entrance', value: 'cases.wren.speeds.channel1Entrance', show: 'dwell'},
  {id: 'speed-channel-2', anchor: 'speed-channel-2', value: 'cases.wren.speeds.channel2', show: 'dwell'},
  {id: 'speed-channel-3', anchor: 'speed-channel-3', value: 'cases.wren.speeds.channel3', show: 'dwell'},
  {id: 'speed-beside-load', anchor: 'speed-beside-load', value: 'cases.wren.speeds.channel3', show: 'dwell'},
  {id: 'speed-extra', anchor: 'speed-extra', value: 'cases.wren.speeds.channel2', show: 'dwell'},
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
const report = {FIXTURE: true, commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), limits: cfg.layout.hairlines, minTouchPx: touchPx, dwellMs, sizes: {}, errors: []};
const round = n => Math.round(n * 100) / 100;

/** The made-up frame. The beat moves each anchor a little; `speed-channel-3` sits ten pixels from `speed-channel-2`. */
const frameFor = (slot, index, turned = []) => {
  const h = Math.min(slot.height * 0.62, slot.width * 0.7), w = h * 0.86, cx = slot.left + slot.width / 2, cy = slot.top + slot.height / 2;
  const envelope = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], travel = 3, phase = (index / 60) % 1;
  const at = (rest, k) => ({rest, screen: [rest[0] + travel * Math.sin(2 * Math.PI * phase + k), rest[1] + travel * Math.cos(2 * Math.PI * phase + k) * 0.6]});
  const on = (u, v) => [envelope[0] + w * u, envelope[1] + h * v], second = on(0.5, 0.2), healthy = on(0.34, 0.40);
  const anchors = [['speed-healthy', healthy], ['speed-channel', on(0.56, 0.60)], ['wall-thinnest', on(0.64, 0.34)], ['channel-1', on(0.48, 0.72)],
    ['speed-channel-entrance', on(0.3, 0.8)], ['speed-channel-2', second], ['speed-channel-3', [second[0] + 10, second[1]]], ['speed-beside-load', [healthy[0] + 5, healthy[1]]], ['speed-extra', on(0.72, 0.78)]]
    .map(([id, rest], k) => ({id, ...at(rest, k), travel, facing: !turned.includes(id), depth: 0, scenePoint: [0, 0, 0]}));
  return {FIXTURE: true, frame: {index, timeMs: index * 1000 / 60}, pictureMs: index * 1000 / 60, envelope, anchors};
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
    let index = 0, turned = [];
    /** Send `n` frames a sixtieth of a second apart and read each one: which labels have parts, their states, and how many lines. */
    const runRaw = async n => { const frames = Array.from({length: n}, () => frameFor(slot, index++, turned)); return page.evaluate(({frames}) => {
      const heart = document.getElementById('priorbeat-heart');
      return frames.map(f => { heart.dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: f}));
        const parts = [...document.querySelectorAll('[data-hairline-part]')].map(el => ({id: el.getAttribute('data-hairline-id'), part: el.getAttribute('data-hairline-part'), state: el.getAttribute('data-hairline-state')}));
        return {t: f.frame.timeMs, lines: new Set(parts.filter(p => p.part === 'line').map(p => p.id)).size, labels: Object.fromEntries(parts.filter(p => p.part === 'label').map(p => [p.id, p.state])), dots: parts.filter(p => p.part === 'dot').map(p => p.id),
          pressed: [...document.querySelectorAll('button[data-hairline-spot][aria-pressed="true"]')].map(b => b.getAttribute('data-hairline-spot'))};
      });
    }, {frames}); };
    // "Pressed must always mean shown": on every frame of the whole run, a pressed spot with no part of its label drawn is counted.
    const bare = {frames: 0, framesSeen: 0, longestMs: 0, ids: new Set()}; let streak = 0;
    const run = async n => { const trace = await runRaw(n); for (const f of trace) { bare.framesSeen++; const none = f.pressed.filter(id => !f.labels[id] && !f.dots.includes(id));
      if (none.length) { bare.frames++; streak++; none.forEach(id => bare.ids.add(id)); bare.longestMs = Math.max(bare.longestMs, round(streak * 1000 / 60)); } else streak = 0; } return trace; };
    const seen = (trace, id) => trace.findIndex(f => f.labels[id] || f.dots.includes(id));
    const gone = (trace, id) => trace.findIndex(f => !f.labels[id] && !f.dots.includes(id));
    const pressedOf = id => page.evaluate(i => document.querySelector('button[data-hairline-spot="' + i + '"]')?.getAttribute('aria-pressed') ?? null, id);
    const anchorNow = id => frameFor(slot, index - 1).anchors.find(a => a.id === id);
    /** Whether a panel row's line holds a site, as the page gives it: no spot for it, and the row's line with its id in the page; its state and how far its first end stands from the made-up anchor of the last frame sent. Printed, not judged. */
    const rowsLineFor = async id => { const a = anchorNow(id).screen; return page.evaluate(([id, x, y]) => { const l = document.querySelector('[data-hairline-layer] line[data-hairline-part="line"][data-hairline-kind="source"][data-hairline-id="source:' + id + '"]'), box = document.querySelector('[data-hairline-layer]').getBoundingClientRect();
      return {spotInPage: !!document.querySelector('button[data-hairline-spot="' + id + '"]'), lineInPage: !!l, state: l?.getAttribute('data-hairline-state') ?? null, siteEndToTheAnchorPx: l ? Math.round(Math.hypot(Number(l.getAttribute('x1')) + box.left - x, Number(l.getAttribute('y1')) + box.top - y) * 100) / 100 : null}; }, [id, ...a]); };
    const notRead = id => 'NOT READ: a row\'s line holds ' + id + ' at this size, so the page owes no spot there';

    // 1. The screen's own labels come in. No spot's label shows unasked.
    const opening = await run(60);
    row.opening = {linesAtEnd: opening.at(-1).lines, labelsAtEnd: Object.keys(opening.at(-1).labels), mostLines: Math.max(...opening.map(f => f.lines))};

    // 2. The spots as the page has them: size, what is hit at the centre, what they hold and paint.
    row.spots = await page.evaluate(() => [...document.querySelectorAll('button[data-hairline-spot]')].map(b => {
      const r = b.getBoundingClientRect(), s = getComputedStyle(b), c = [r.left + r.width / 2, r.top + r.height / 2];
      return {id: b.getAttribute('data-hairline-spot'), target: b.style.clipPath !== '' ? 'cut' : 'whole', width: r.width, height: r.height, centre: c, centreHitsItself: document.elementFromPoint(c[0], c[1]) === b,
        touchAction: s.touchAction, text: b.textContent, name: b.getAttribute('aria-label'), pressed: b.getAttribute('aria-pressed'), isPart: b.hasAttribute('data-hairline-part'), hasRole: b.hasAttribute('data-layout-role'),
        inLayer: !!b.closest('[data-hairline-layer]'), background: s.backgroundColor, border: s.borderTopWidth, outline: s.outlineStyle, tabIndex: b.tabIndex};
    }));
    for (const s of row.spots) { const a = anchorNow(s.id); s.centreToAnchorPx = round(Math.hypot(s.centre[0] - a.screen[0], s.centre[1] - a.screen[1])); s.centre = s.centre.map(round); }
    row.spotIds = row.spots.map(s => s.id + ':' + s.target);
    // Spots that are not offered at this size because a label the screen shows at load holds the dot's place: counted and listed.
    { const now = frameFor(slot, index - 1), load = fixtureLabels['FI-4'].filter(l => l.show !== 'dwell'), offered = row.spots.map(s => s.id);
      row.notOffered = fixtureLabels['FI-4'].filter(l => l.show === 'dwell' && !offered.includes(l.id)).map(l => { const a = now.anchors.find(x => x.id === l.anchor);
        const near = load.map(o => { const b = now.anchors.find(x => x.id === o.anchor); return {id: o.id, px: round(Math.hypot(a.rest[0] - b.rest[0], a.rest[1] - b.rest[1]))}; }).sort((p, q) => p.px - q.px)[0];
        return {id: l.id, facing: a.facing, nearestLabelAtLoad: near.id, dotsApartAtRestPx: near.px}; });
      row.notOfferedCount = row.notOffered.length;
      // A press where such a spot would have been selects nothing and goes to the heart.
      const at = now.anchors.find(x => x.id === 'speed-beside-load').rest, before = await page.evaluate(() => window.__canvasDowns);
      const under = await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); return el.tagName + (el.hasAttribute('data-hairline-spot') ? '[spot ' + el.getAttribute('data-hairline-spot') + ']' : ''); }, at);
      if (touch) await page.touchscreen.tap(at[0], at[1]); else { await page.mouse.click(at[0], at[1]); await page.mouse.move(3, 3); }
      const after = await run(40);
      row.pressWhereNotOffered = {elementUnder: under, canvasPresses: (await page.evaluate(() => window.__canvasDowns)) - before, pressedSpots: after.at(-1).pressed, labelsAtEnd: Object.keys(after.at(-1).labels)}; }
    // Hiding the spots must change no pixel: they paint nothing.
    const shown = await page.screenshot({path: join(out, name + '-FIXTURE-spots.png')});
    const style = await page.addStyleTag({content: 'button[data-hairline-spot]{visibility:hidden!important}'});
    const hidden = await page.screenshot(), again = await page.screenshot();
    await style.evaluate(el => el.remove());
    row.spotsPaint = {bytesDifferFromHidden: !shown.equals(hidden), pageItselfFlickers: !hidden.equals(again)};

    const first = 'speed-channel-entrance', second = 'speed-channel-2', away = [3, 3];
    // The first spot's site: a spot, or a row's line that holds it. Where the row's line holds it, the steps on that spot are not read.
    row.firstSpotsSite = await rowsLineFor(first);
    const held = !row.firstSpotsSite.spotInPage && row.firstSpotsSite.lineInPage;
    row.firstSpotsSite.accountedFor = row.firstSpotsSite.spotInPage ? 'by a spot' : held ? 'by a row\'s line' : 'NEITHER A SPOT NOR A ROW\'S LINE';
    if (!row.firstSpotsSite.spotInPage && !held) throw Error(name + ': ' + first + ' has neither a spot nor a row\'s line in the page');
    if (!touch) {
      // 3. Rest the pointer on a spot: its label comes after the dwell and not before; move away and it goes.
      if (held) row.dwell = notRead(first); else {
      const a = anchorNow(first).rest; await page.mouse.move(a[0], a[1]);
      const rest = await run(90), cameAt = seen(rest, first);
      await page.mouse.move(away[0], away[1]);
      const left = await run(60), wentAt = gone(left, first);
      row.dwell = {labelFirstFrame: cameAt, labelAfterMs: round(cameAt * 1000 / 60), heldAfterMs: round(rest.findIndex(f => f.labels[first] === 'held') * 1000 / 60), mostLines: Math.max(...rest.map(f => f.lines)),
        stateOnLeaving: left[0].labels[first] ?? 'absent', goneAfterMs: round(wentAt * 1000 / 60), pressedAfter: await pressedOf(first)}; }
      // 4. A click on a spot selects it: the label stays when the pointer has gone. A second click lets it go.
      const b = anchorNow(second).rest;
      await page.mouse.click(b[0], b[1]); await page.mouse.move(away[0], away[1]);
      const kept = await run(90); const on = await pressedOf(second);
      await page.mouse.click(b[0], b[1]); await page.mouse.move(away[0], away[1]);
      const dropped = await run(60);
      row.click = {pressedAfterFirst: on, labelAtEnd: kept.at(-1).labels[second] ?? 'absent', linesAtEnd: kept.at(-1).lines, pressedAfterSecond: await pressedOf(second), labelAfterSecond: dropped.at(-1).labels[second] ?? 'absent'};
      // 5. A press that begins on a spot and is dragged away selects nothing. Does the press reach the canvas?
      if (held) row.drag = notRead(first); else {
      const a = anchorNow(first).rest, before = await page.evaluate(() => window.__canvasDowns);
      await page.mouse.move(a[0], a[1]); await page.mouse.down(); await page.mouse.move(a[0] + 80, a[1] + 10, {steps: 4}); await page.mouse.up(); await page.mouse.move(away[0], away[1]);
      const dragged = await run(30), afterSpot = await page.evaluate(() => window.__canvasDowns);
      const bare = [slot.left + slot.width / 2, slot.top + slot.height / 2];
      const underBare = await page.evaluate(([x, y]) => { const el = document.elementFromPoint(x, y); return el.tagName + (el.hasAttribute('data-hairline-spot') ? '[spot]' : ''); }, bare);
      await page.mouse.move(bare[0], bare[1]); await page.mouse.down(); await page.mouse.up(); await page.mouse.move(away[0], away[1]);
      await run(30);
      row.drag = {pressedAfterDragAway: await pressedOf(first), labelAfterDragAway: dragged.at(-1).labels[first] ?? 'absent', canvasPressesFromSpot: afterSpot - before,
        elementAtBareHeart: underBare, canvasPressesFromBareHeart: (await page.evaluate(() => window.__canvasDowns)) - afterSpot}; }
    } else if (held) { row.tap = notRead(first);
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
    let focusRing = notRead(first), keyed = null, keyOn = notRead(first);
    if (!held) { await page.locator('button[data-hairline-spot="' + first + '"]').focus();
      focusRing = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return {onSpot: document.activeElement.hasAttribute('data-hairline-spot'), outline: s.outlineStyle + ' ' + s.outlineWidth}; });
      await page.keyboard.press('Enter');
      keyed = await run(90); keyOn = await pressedOf(first); }
    await page.locator('button[data-hairline-spot="' + second + '"]').focus(); await page.keyboard.press('Space');
    const both = await run(90);
    const ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return {onSpot: document.activeElement.hasAttribute('data-hairline-spot'), outline: s.outlineStyle + ' ' + s.outlineWidth + ' ' + s.outlineColor + ' offset ' + s.outlineOffset}; });
    row.keyboard = {focus: focusRing, ringAfterKey: ring, pressedAfterEnter: keyOn, labelAfterEnter: keyed ? keyed.at(-1).labels[first] ?? 'absent' : notRead(first), bothPressed: [await pressedOf(first), await pressedOf(second)],
      linesWithBoth: both.at(-1).lines, mostLinesWithBoth: Math.max(...both.map(f => f.lines)), labelsWithBoth: Object.keys(both.at(-1).labels), max: cfg.layout.hairlines.max};
    await page.screenshot({path: join(out, name + '-FIXTURE-both-selected.png')});
    // 7. The third spot lies ten pixels from the second: their dots would read as one, so both labels cannot stand. Its
    // target is cut to the share nearest its own centre (before 5 December 2026 it was reached by keyboard alone). Selecting it lets the second go (the newest stands) and the second is no longer pressed.
    const third = 'speed-channel-3', extra = 'speed-extra';
    await page.locator('button[data-hairline-spot="' + third + '"]').focus(); await page.keyboard.press('Enter');
    const shared = await run(120);
    row.sharedPlace = {pressed: {[second]: await pressedOf(second), [third]: await pressedOf(third)}, olderStateOnFirstFrame: shared[0].labels[second] ?? 'absent', olderGoneAfterMs: round(gone(shared, second) * 1000 / 60),
      newerFirstFrame: seen(shared, third), newerAtEnd: shared.at(-1).labels[third] ?? 'absent', mostLines: Math.max(...shared.map(f => f.lines)), labelsAtEnd: Object.keys(shared.at(-1).labels)};
    await page.screenshot({path: join(out, name + '-FIXTURE-shared-place.png')});
    // 7b. The limit: three at load and two selected stand; a further selection would be a sixth line. The oldest selected
    // lets go and the limit holds on every frame.
    await page.locator('button[data-hairline-spot="' + extra + '"]').focus(); await page.keyboard.press('Enter');
    const three = await run(120);
    row.limit = {max: cfg.layout.hairlines.max, mostLines: Math.max(...three.map(f => f.lines)), pressed: {[first]: await pressedOf(first), [third]: await pressedOf(third), [extra]: await pressedOf(extra)},
      oldestStateOnFirstFrame: three[0].labels[first] ?? 'absent', oldestGoneAfterMs: round(gone(three, first) * 1000 / 60), labelsAtEnd: Object.keys(three.at(-1).labels), pressedButNotShownAtEnd: three.at(-1).pressed.filter(id => !three.at(-1).labels[id])};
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
    // 9. The Tab key alone, from the top of the page: every spot is reached, in config's order, the crowded one too;
    // Enter and Space each toggle it.
    await page.evaluate(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); });
    const inPage = await page.evaluate(() => [...document.querySelectorAll('button[data-hairline-spot]')].map(b => b.getAttribute('data-hairline-spot')));
    const reached = [], focusedSpot = () => page.evaluate(() => document.activeElement?.getAttribute?.('data-hairline-spot') ?? null);
    for (let i = 0; i < 300 && reached.length < inPage.length; i++) { await page.keyboard.press('Tab'); const id = await focusedSpot(); if (id && !reached.includes(id)) reached.push(id); }
    for (let i = 0; i < 20 && await focusedSpot() !== third; i++) await page.keyboard.press('Shift+Tab');
    // FIXTURE: the made-up anchors do not move with the page, so the page is put back where they were made before the next frames.
    const scrolledByTab = await page.evaluate(() => { const y = window.scrollY; window.scrollTo(0, 0); return y; });
    const stateOf = async () => { const trace = await run(40); return {pressed: await pressedOf(third), label: trace.at(-1).labels[third] ?? 'absent', dot: trace.at(-1).dots.includes(third)}; };
    const onThird = await page.evaluate(() => ({id: document.activeElement?.getAttribute?.('data-hairline-spot') ?? null, target: document.activeElement?.style?.clipPath ? 'cut' : 'whole', pointerEvents: getComputedStyle(document.activeElement).pointerEvents, tabIndex: document.activeElement.tabIndex}));
    const before = await stateOf();
    await page.keyboard.press('Enter'); const afterEnter = await stateOf();
    await page.keyboard.press('Space'); const afterSpace = await stateOf();
    row.tabOnly = {pageScrolledByTabPx: scrolledByTab, reachedInOrder: reached, spotsInPageOrder: inPage, notOfferedReached: reached.filter(id => row.notOffered.some(n => n.id === id)), focused: onThird, before, afterEnter, afterSpace};
    // 10. A selected label whose tissue turns away (made-up: the anchor's `facing` goes false). The page is loaded again so
    // that nothing of the steps above is left. The label leaves in the unpin time, its selection is kept, it is no line
    // while away, and it comes back when the tissue faces again.
    await page.goto(base + path('FI-4'));
    await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
    await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
    const unpinMs = cfg.motion.interactions.find(i => i.n === 17).ms.unpin, spotThere = id => page.evaluate(i => !!document.querySelector('button[data-hairline-spot="' + i + '"]'), id);
    const boxOf = id => page.evaluate(i => { const el = document.querySelector('[data-hairline-part="label"][data-hairline-id="' + i + '"]'); if (!el) return null; const r = el.getBoundingClientRect(); return [r.left, r.top].map(v => Math.round(v * 100) / 100); }, id);
    await run(60);
    // After the load again: the first spot's site, by a spot or by a row's line. Where the row's line holds it, the whole of step 10 is about a spot the page does not owe.
    const firstAgain = await rowsLineFor(first);
    if (!firstAgain.spotInPage && firstAgain.lineInPage) { row.away = notRead(first); row.firstSpotsSiteAfterTheSecondLoad = firstAgain;
      row.pressedWithNothingDrawn = {frames: bare.frames, ofFrames: bare.framesSeen, longestMs: bare.longestMs, ids: [...bare.ids]};
      await context.close(); continue; }
    await page.locator('button[data-hairline-spot="' + first + '"]').focus(); await page.keyboard.press('Enter');
    const stood = await run(90), stoodAt = await boxOf(first);
    turned = [first];
    const leaving = await run(60), goneAt = gone(leaving, first);
    const awayRow = {unpinMs, before: {pressed: stood.at(-1).pressed, label: stood.at(-1).labels[first] ?? 'absent', lines: stood.at(-1).lines},
      turnedAway: {stateOnFirstFrame: leaving[0].labels[first] ?? 'absent', goneAfterMs: round(goneAt * 1000 / 60), linesAtEnd: leaving.at(-1).lines, spotInPage: await spotThere(first), partsOfItAtEnd: (leaving.at(-1).labels[first] ? 1 : 0) + (leaving.at(-1).dots.includes(first) ? 1 : 0)}};
    turned = [];
    const returned = await run(90);
    awayRow.facesAgain = {firstFrameSeen: seen(returned, first), labelAtEnd: returned.at(-1).labels[first] ?? 'absent', pressedAtEnd: await pressedOf(first), linesAtEnd: returned.at(-1).lines, samePlaceAsBefore: JSON.stringify(await boxOf(first)) === JSON.stringify(stoodAt), mostLines: Math.max(...returned.map(f => f.lines))};
    // Away again, and two more selected: three at load and two selected stand, so the limit is reached. The one that is away
    // stays selected; when it faces again no line is free, and it is let go at that moment.
    turned = [first]; await run(40);
    await page.locator('button[data-hairline-spot="' + second + '"]').focus(); await page.keyboard.press('Enter'); const four = await run(90);
    await page.locator('button[data-hairline-spot="' + extra + '"]').focus(); await page.keyboard.press('Enter'); const five = await run(90);
    turned = [];
    const facing = await run(120);
    awayRow.limitReachedWhileAway = {linesWithOneMore: four.at(-1).lines, linesWithTwoMore: five.at(-1).lines, max: cfg.layout.hairlines.max, afterFacingAgain: {label: facing.at(-1).labels[first] ?? 'absent', everSeen: seen(facing, first) >= 0, pressed: await pressedOf(first), spotInPage: await spotThere(first), lines: facing.at(-1).lines, mostLines: Math.max(...facing.map(f => f.lines)), pressedStanding: [await pressedOf(second), await pressedOf(extra)]}};
    // The same, but a line comes free before it faces again: it returns. The third of them is let go by hand first, the
    // first selected again and turned away, the third selected again (five lines stand), then the second let go by hand.
    const press = async id => { await page.locator('button[data-hairline-spot="' + id + '"]').focus(); await page.keyboard.press('Enter'); return run(90); };
    await press(extra); await press(first);
    turned = [first]; await run(40);
    const full = await press(extra), freed = await press(second);
    turned = [];
    const back = await run(120);
    awayRow.lineCameFree = {linesAtLimitWhileAway: full.at(-1).lines, pressedStandingAtLimit: [await pressedOf(extra)], linesAfterOneLetGo: freed.at(-1).lines,
      afterFacingAgain: {firstFrameSeen: seen(back, first), label: back.at(-1).labels[first] ?? 'absent', pressed: await pressedOf(first), lines: back.at(-1).lines, mostLines: Math.max(...full.map(f => f.lines), ...freed.map(f => f.lines), ...back.map(f => f.lines))}};
    row.away = awayRow;
    row.pressedWithNothingDrawn = {frames: bare.frames, ofFrames: bare.framesSeen, longestMs: bare.longestMs, ids: [...bare.ids]};
    await context.close();
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
report.built = built;
writeFileSync(join(out, 'FIXTURE-spots-report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
console.log('FIXTURE spots smoke written to', out);
