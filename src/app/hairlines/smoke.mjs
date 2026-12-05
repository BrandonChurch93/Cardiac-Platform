// FIXTURE smoke for the hairline layer. Not product evidence and not the judge.
//
// The scene does not yet report where its anchors are, so this script makes up a
// heart box and anchor points over the stage and sends them to the page as the
// drawn-frame event. Everything it measures is about the layer's own drawing:
// stroke width, dot against the anchor it was given, label text, colour, and
// what hiding the parts changes. Its pictures are FIXTURE pictures.
//
// Run after `npm run build`, from the repo root:
//   node src/app/hairlines/smoke.mjs <new folder outside the repo>
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {execFileSync} from 'node:child_process';

const out = resolve(process.argv[2] ?? '');
if (!process.argv[2] || existsSync(out) || out.startsWith(resolve('.') + '/')) throw Error('Give a new folder outside the repo');
mkdirSync(out, {recursive: true});
const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
const path = code => cfg.routes.app + cfg.screens.find(s => s.code === code).address;
const server = await preview({logLevel: 'error', preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const report = {FIXTURE: true, commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), limits: cfg.layout.hairlines, sizes: {}, errors: []};
const round = n => Math.round(n * 100) / 100;
/** Label id to anchor id, where they differ. Today they are the same. */
const labelAnchor = {};

const pixels = async buffer => { const {data, info} = await sharp(buffer).ensureAlpha().raw().toBuffer({resolveWithObject: true}); return {data, w: info.width, h: info.height}; };
/** Where two pictures differ, as a mask, with the pixel of the first picture. */
const ink = [243, 240, 233];
/**
 * Where two pictures differ. `d` is the largest change in any channel. `cover` is how far the pixel moved from what was
 * under it toward the interface ink (0 to 1), and `off` is how far it lies from that straight path, in channel steps:
 * a part painted in any other colour, red included, shows as a large `off`.
 */
const differ = (a, b) => { const hits = []; for (let i = 0; i < a.data.length; i += 4) {
  const shown = [a.data[i], a.data[i + 1], a.data[i + 2]], under = [b.data[i], b.data[i + 1], b.data[i + 2]], d = Math.max(...shown.map((v, c) => Math.abs(v - under[c])));
  if (!d) continue;
  const c = [0, 1, 2].sort((p, q) => Math.abs(ink[q] - under[q]) - Math.abs(ink[p] - under[p]))[0], cover = (shown[c] - under[c]) / (ink[c] - under[c] || 1);
  const off = Math.max(...shown.map((v, k) => Math.abs(v - (under[k] + cover * (ink[k] - under[k])))));
  hits.push({x: (i / 4) % a.w, y: Math.floor(i / 4 / a.w), d, cover, off, shown, under});
} return hits; };

/** The made-up frame: a heart box in the stage and four anchors on it, moved a little by `phase` (0..1). */
const frameFor = (slot, index, phase, extra = {}) => {
  const h = Math.min(slot.height * 0.62, slot.width * 0.7), w = h * 0.86, cx = slot.left + slot.width / 2, cy = slot.top + slot.height / 2;
  const envelope = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], travel = 3;
  const at = (u, v, k) => { const rest = [envelope[0] + w * u, envelope[1] + h * v]; return {rest, screen: [rest[0] + travel * Math.sin(2 * Math.PI * phase + k), rest[1] + travel * Math.cos(2 * Math.PI * phase + k) * 0.6]}; };
  const anchors = [['speed-healthy', 0.34, 0.40], ['speed-channel', 0.56, 0.60], ['wall-thinnest', 0.64, 0.34], ['channel-1', 0.48, 0.72], ['artery-nearest', 0.4, 0.3], ['nerve-breathing', 0.7, 0.5]]
    .map(([id, u, v], k) => ({id, ...at(u, v, k), travel, facing: true, depth: 0, scenePoint: [0, 0, 0]}));
  // The labels move by the picture's time on the page's clock: a made-up frame's is its made-up clock.
  return {FIXTURE: true, frame: {index, ...extra}, pictureMs: extra.timeMs ?? null, envelope, anchors};
};

const sizes = Object.entries(cfg.layout.sizes);
try {
  for (const [name, size] of sizes) {
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    const touch = width < 1000;
    const row = report.sizes[name] = {viewport: [width, height], touch};
    for (const [mode, reducedMotion] of [['plain', 'no-preference'], ['reduced', 'reduce']]) {
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch, reducedMotion});
      // One size or mode that fails must not hide the ones after it: its error is kept and the run goes on.
      try {
      // The scene now sends its own drawn-frame events, with no anchors. A fixture run answers only its own made-up frames.
      await context.addInitScript(() => window.addEventListener('priorbeat:drawn', e => { if (!e.detail?.FIXTURE) e.stopImmediatePropagation(); }, true));
      const page = await context.newPage();
      page.on('pageerror', e => report.errors.push(name + ' ' + mode + ': ' + e.message));
      await page.goto(base + path('FI-4') + '?studyFrame=19');
      await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
      await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
      const slot = await page.evaluate(() => { const r = document.getElementById('priorbeat-heart').getBoundingClientRect(); return {left: r.left, top: r.top, width: r.width, height: r.height}; });
      const send = detail => page.evaluate(d => { document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: d})); }, detail);
      const parts = () => page.evaluate(() => [...document.querySelectorAll('[data-hairline-part]')].map(el => {
        const r = el.getBoundingClientRect(), s = getComputedStyle(el), a = n => el.getAttribute(n);
        return {id: a('data-hairline-id'), part: a('data-hairline-part'), kind: a('data-hairline-kind'), state: a('data-hairline-state'), box: [r.left, r.top, r.right, r.bottom],
          x1: +a('x1'), y1: +a('y1'), x2: +a('x2'), y2: +a('y2'), cx: +a('cx'), cy: +a('cy'), r: +a('r'), strokeWidth: s.strokeWidth, opacity: a('stroke-opacity') ?? a('fill-opacity'),
          weight: s.fontWeight, figures: s.fontVariantNumeric, fontSize: s.fontSize, family: s.fontFamily, colour: el.tagName === 'line' ? s.stroke : el.tagName === 'circle' ? s.fill : s.color, text: el.textContent, transform: s.transform};
      }));

      if (mode === 'plain') {
        // 1. A frame held for study: everything is whole at once.
        const still = frameFor(slot, 19, 0, {frozen: true});
        // FIXTURE: config names no anchor on the Channel 1 row yet, so the script names one, as the row's own hook will.
        row.sourceRow = await page.evaluate(() => { const el = document.querySelector('[data-layout-role] [data-highlight="true"]'); if (!el) return null; el.setAttribute('data-hairline-source', 'channel-1'); const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); });
        // The row's panel as it shows on screen, and any turn on it or above it (a turned panel's edge may not be its box's edge).
        row.sourcePanel = await page.evaluate(() => { const el = document.querySelector('[data-hairline-source]'), panel = el?.closest('[data-layout-role]'); if (!panel) return null; const r = panel.getBoundingClientRect(), turns = [];
          for (let e = panel; e && e !== document.documentElement; e = e.parentElement) { const t = getComputedStyle(e).transform; if (t && t !== 'none') turns.push(t); }
          return {role: panel.getAttribute('data-layout-role'), box: [r.left, r.top, r.right, r.bottom], turns}; });
        await send(still);
        const before = await parts();
        // A second identical frame must change nothing.
        await send(still);
        row.sameAgain = JSON.stringify(before) === JSON.stringify(await parts());
        const shown = await page.screenshot({path: join(out, name + '-FIXTURE-still.png')});
        await page.addStyleTag({content: '[data-hairline-part]{visibility:hidden!important}'});
        const hidden = await page.screenshot({path: join(out, name + '-FIXTURE-still-parts-hidden.png')});
        // The page's own flicker with nothing changed: two pictures of the same hidden state.
        row.pageNoisePixels = differ(await pixels(hidden), await pixels(await page.screenshot())).length;
        const afterHide = await parts();
        row.hidingMovesNothing = JSON.stringify(before.map(p => p.box)) === JSON.stringify(afterHide.map(p => p.box));
        const a = await pixels(shown), b = await pixels(hidden), hits = differ(a, b);
        const near = (h, box, m) => h.x + 0.5 >= box[0] - m && h.x + 0.5 <= box[2] + m && h.y + 0.5 >= box[1] - m && h.y + 0.5 <= box[3] + m;
        row.parts = {line: 0, dot: 0, label: 0}; row.lines = []; row.dots = []; row.labels = [];
        const cap = await page.evaluate(() => { const el = document.querySelector('[data-hairline-layer]'), s = getComputedStyle(el), c = document.createElement('canvas').getContext('2d'); c.font = s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily; return {fontSize: s.fontSize, capital: c.measureText('H').actualBoundingBoxAscent, floor: getComputedStyle(el).getPropertyValue('--text-min')}; });
        row.font = cap; row.minCapPx = round(cfg.layout.text.minCapShare * height);
        for (const p of before) {
          row.parts[p.part]++;
          const mine = hits.filter(h => near(h, p.box, 1.5));
          if (p.part === 'line') {
            const length = Math.hypot(p.x2 - p.x1, p.y2 - p.y1);
            // Painted width: the ink the stroke adds, in whole-pixel equivalents, over its length. Pixels under the dot or label are left out.
            const others = before.filter(o => o.id === p.id && o.part !== 'line');
            const clear = mine.filter(h => !others.some(o => near(h, o.box, 1)) && segDist([h.x + 0.5, h.y + 0.5], [p.x1, p.y1], [p.x2, p.y2]) <= 2);
            const clearLength = length - (others.find(o => o.part === 'dot')?.r ?? 0) - 1;
            row.lines.push({id: p.id, kind: p.kind, state: p.state, computedStrokeWidth: p.strokeWidth, lengthPx: round(length), paintedWidthPx: round(clear.reduce((s, h) => s + Math.min(1, Math.max(0, h.cover)), 0) / Math.max(1, clearLength)), colour: p.colour});
          } else if (p.part === 'dot') {
            const disc = mine.filter(h => Math.hypot(h.x + 0.5 - p.cx, h.y + 0.5 - p.cy) <= p.r + 1.5), weight = disc.reduce((s, h) => s + h.d, 0);
            const centroid = [disc.reduce((s, h) => s + (h.x + 0.5) * h.d, 0) / weight, disc.reduce((s, h) => s + (h.y + 0.5) * h.d, 0) / weight];
            const anchor = still.anchors.find(x => p.id === x.id || p.id === 'source:' + x.id || x.id === labelAnchor[p.id]);
            row.dots.push({id: p.id, radius: p.r, attributeToAnchorPx: round(Math.hypot(p.cx - anchor.screen[0], p.cy - anchor.screen[1])), paintedCentroidToAnchorPx: round(Math.hypot(centroid[0] - anchor.screen[0], centroid[1] - anchor.screen[1])), colour: p.colour});
          } else {
            const ys = mine.map(h => h.y), xs = mine.map(h => h.x), dot = before.find(q => q.id === p.id && q.part === 'dot'), spot = dot ? {cx: (dot.box[0] + dot.box[2]) / 2, cy: (dot.box[1] + dot.box[3]) / 2} : null;
            row.labels.push({id: p.id, text: p.text, weight: p.weight, figures: p.figures, fontSize: p.fontSize, colour: p.colour, transform: p.transform, box: p.box.map(round), inkHeightPx: mine.length ? Math.max(...ys) - Math.min(...ys) + 1 : 0, inkInsideBox: mine.length > 0 && Math.min(...xs) >= Math.floor(p.box[0]) - 1 && Math.max(...xs) <= Math.ceil(p.box[2]) + 1,
              // From the middle of the label's spot (its dot) to the nearest edge of its words: of their box, and of their painted pixels.
              spotToWordsBoxPx: spot ? round(Math.hypot(Math.max(p.box[0] - spot.cx, 0, spot.cx - p.box[2]), Math.max(p.box[1] - spot.cy, 0, spot.cy - p.box[3]))) : null,
              spotToWordsInkPx: spot && mine.length ? round(Math.min(...mine.map(h => Math.hypot(Math.max(h.x - spot.cx, 0, spot.cx - h.x - 1), Math.max(h.y - spot.cy, 0, spot.cy - h.y - 1))))) : null, spot: spot ? [round(spot.cx), round(spot.cy)] : null});
          }
        }
        // The source line's far end against its panel's outer edge and its row's height.
        const sourceLine = before.find(p => p.part === 'line' && p.kind === 'source');
        row.sourceEnd = sourceLine && row.sourcePanel ? {end: [round(sourceLine.x2), round(sourceLine.y2)], panelEdgeFacingHeart: round(sourceLine.x1 < row.sourcePanel.box[0] ? row.sourcePanel.box[0] : row.sourcePanel.box[2]),
          toPanelEdgePx: round(Math.abs(sourceLine.x2 - (sourceLine.x1 < row.sourcePanel.box[0] ? row.sourcePanel.box[0] : row.sourcePanel.box[2]))), /* Against the middle of the row's box, the box rounded to whole pixels: on a turned panel that is not the row's middle line. smoke-slant.mjs reads the true one. */ toRoundedBoxMiddlePx: round(Math.abs(sourceLine.y2 - (row.sourceRow[1] + row.sourceRow[3]) / 2)),
          changedPixelsInsidePanel: hits.filter(h => h.d >= 8 && h.x + 0.5 > row.sourcePanel.box[0] + 1 && h.x + 0.5 < row.sourcePanel.box[2] - 1 && h.y + 0.5 > row.sourcePanel.box[1] && h.y + 0.5 < row.sourcePanel.box[3]).length} : {drawn: !!sourceLine, panel: !!row.sourcePanel};
        const claimed = hits.filter(h => before.some(p => near(h, p.box, 1.5)));
        row.paintedOutsideParts = hits.length - claimed.length;
        // Red is the heart's. Every changed pixel must be what lay under it moved toward the ink, and no other colour.
        row.pixelsNotInk = hits.filter(h => h.d > 3 && (h.off > 8 || h.cover < -0.05 || h.cover > 1.05)).length;
        row.faintPixels = hits.filter(h => h.d <= 3).length;
        // The farthest any changed pixel lies from the straight path between what was under it and the ink, in levels of 255.
        row.worstOffLevels = round(Math.max(0, ...hits.filter(h => h.d > 3).map(h => h.off)));
        row.notInkSample = hits.filter(h => h.d > 3 && (h.off > 8 || h.cover < -0.05 || h.cover > 1.05)).slice(0, 12).map(h => ({at: [h.x, h.y], change: h.d, cover: round(h.cover), off: round(h.off), shown: h.shown, under: h.under, part: before.filter(p => near(h, p.box, 1.5)).map(p => p.id + ':' + p.part).join(' ')}));
        row.changedPixels = hits.length;
        row.outside = hits.filter(h => !claimed.includes(h)).slice(0, 8).map(h => [h.x, h.y, h.d]);
        row.layerBox = await page.evaluate(() => { const r = document.querySelector('[data-hairline-layer]').getBoundingClientRect(), s = document.querySelector('[data-hairline-layer] svg').getBoundingClientRect(); return [r.left, r.top, r.width, r.height, s.left, s.top, s.width, s.height]; });
        row.partsWithNoPaint = before.filter(p => !hits.some(h => near(h, p.box, 1.5))).map(p => p.id + ':' + p.part);
        // Labels against panels and each other, from the page's own boxes.
        row.overlaps = await page.evaluate(() => {
          const box = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
          const labels = [...document.querySelectorAll('[data-hairline-part="label"]')].map(box), panels = [...document.querySelectorAll('[data-layout-role]')].filter(e => e.getAttribute('aria-hidden') !== 'true').map(box).filter(b => b[2] > b[0] && b[3] > b[1]);
          let labelLabel = 0, labelPanel = 0, offScreen = 0;
          labels.forEach((a, i) => { labels.forEach((b, j) => { if (j > i && hit(a, b)) labelLabel++; }); if (panels.some(p => hit(a, p))) labelPanel++; if (a[0] < 0 || a[1] < 0 || a[2] > innerWidth || a[3] > innerHeight) offScreen++; });
          return {labelLabel, labelPanel, offScreen, panels: panels.length};
        });
        // The safety screen's two labels, the same way.
        await page.goto(base + path('PL-5') + '?studyFrame=19');
        await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
        const slot5 = await page.evaluate(() => { const r = document.getElementById('priorbeat-heart').getBoundingClientRect(); return {left: r.left, top: r.top, width: r.width, height: r.height}; });
        await send(frameFor(slot5, 19, 0, {frozen: true}));
        const safety = await parts();
        await page.screenshot({path: join(out, name + '-FIXTURE-PL-5-still.png')});
        row.safety = {labels: safety.filter(p => p.part === 'label').map(p => p.text), lines: safety.filter(p => p.part === 'line').length, states: [...new Set(safety.map(p => p.state))], ...(await page.evaluate(() => {
          const box = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
          const labels = [...document.querySelectorAll('[data-hairline-part="label"]')].map(box), panels = [...document.querySelectorAll('[data-layout-role]')].filter(e => e.getAttribute('aria-hidden') !== 'true').map(box).filter(b => b[2] > b[0] && b[3] > b[1]);
          let labelLabel = 0, labelPanel = 0, offScreen = 0;
          labels.forEach((a, i) => { labels.forEach((b, j) => { if (j > i && hit(a, b)) labelLabel++; }); if (panels.some(p => hit(a, p))) labelPanel++; if (a[0] < 0 || a[1] < 0 || a[2] > innerWidth || a[3] > innerHeight) offScreen++; });
          return {labelLabel, labelPanel, offScreen, panels: panels.length};
        }))};
      }

      // 2. A live heart: frames 1/60 s apart through one beat and a half. Read the state of each part on each frame.
      const fresh = await context.newPage();
      fresh.on('pageerror', e => report.errors.push(name + ' ' + mode + ' live: ' + e.message));
      await fresh.goto(base + path('FI-4') + '?studyFrame=19');
      await fresh.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
      const trace = await fresh.evaluate(({frames}) => {
        const heart = document.getElementById('priorbeat-heart'), seen = [];
        for (const f of frames) {
          heart.dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: f}));
          seen.push({t: f.frame.timeMs, parts: [...document.querySelectorAll('[data-hairline-part]')].map(el => {
            const a = n => el.getAttribute(n), r = el.getBoundingClientRect();
            return {id: a('data-hairline-id'), part: a('data-hairline-part'), state: a('data-hairline-state'), x1: +a('x1'), y1: +a('y1'), x2: +a('x2'), y2: +a('y2'), cx: +a('cx'), cy: +a('cy'), left: r.left, top: r.top, opacity: a('stroke-opacity') ?? a('fill-opacity') ?? [...el.children].map(c => c.style.opacity).join('/'), text: el.textContent};
          })});
        }
        return seen;
      }, {frames: Array.from({length: 150}, (_, i) => frameFor(slot, i, (i / 60) % 1, {timeMs: i * 1000 / 60}))});
      const live = row[mode + 'Live'] = {};
      const stateAt = (id, part) => trace.map(f => f.parts.find(p => p.id === id && p.part === part)?.state ?? 'absent');
      const firstHeld = states => states.findIndex(s => s === 'held');
      for (const id of ['speed-healthy', 'wall-thinnest']) {
        const line = stateAt(id, 'line'), label = stateAt(id, 'label'), dot = stateAt(id, 'dot');
        live[id] = {dotFirstFrame: dot.findIndex(s => s !== 'absent'), lineFirstFrame: line.findIndex(s => s !== 'absent'), labelFirstFrame: label.findIndex(s => s !== 'absent'), heldFromFrame: firstHeld(label), heldFromMs: round(firstHeld(label) * 1000 / 60)};
        const held = trace.slice(firstHeld(label)).map((f, i) => ({f, i: i + firstHeld(label)})).filter(x => x.f.parts.some(p => p.id === id && p.part === 'label'));
        const labels = held.map(x => x.f.parts.find(p => p.id === id && p.part === 'label')), lines = held.map(x => x.f.parts.find(p => p.id === id && p.part === 'line')), dots = held.map(x => x.f.parts.find(p => p.id === id && p.part === 'dot'));
        const anchorId = labelAnchor[id] ?? id;
        live[id].heldFrames = held.length;
        live[id].labelMovedPxWhileHeld = round(Math.max(...labels.map(l => Math.hypot(l.left - labels[0].left, l.top - labels[0].top))));
        live[id].lineLabelEndMovedPxWhileHeld = round(Math.max(...lines.map(l => Math.hypot(l.x2 - lines[0].x2, l.y2 - lines[0].y2))));
        live[id].dotToAnchorMaxPx = round(Math.max(...held.map((x, k) => { const a = frameFor(slot, x.i, (x.i / 60) % 1).anchors.find(q => q.id === anchorId); return Math.max(Math.hypot(dots[k].cx - a.screen[0], dots[k].cy - a.screen[1]), Math.hypot(lines[k].x1 - a.screen[0], lines[k].y1 - a.screen[1])); })));
        live[id].dotTravelPxWhileHeld = round(Math.max(...dots.map(d => Math.hypot(d.cx - dots[0].cx, d.cy - dots[0].cy))));
        const words = trace.flatMap(f => f.parts.filter(p => p.id === id && p.part === 'label')), figures = words.map(p => parseFloat(p.text)), units = words.map(p => +String(p.opacity).split('/')[1]);
        live[id].textsSeen = [...new Set(words.map(p => p.text))].length;
        // Row 16: "the number counts up and its unit fades in".
        live[id].count = {first: words[0]?.text, last: words.at(-1)?.text, differentFigures: new Set(figures).size, neverCountsDown: figures.every((v, k) => !k || v >= figures[k - 1])};
        live[id].unit = {firstOpacity: units[0], lastOpacity: units.at(-1), differentOpacities: new Set(units).size, neverFadesBack: units.every((v, k) => !k || v >= units[k - 1])};
      }
      live.mostLinesOnAnyFrame = Math.max(...trace.map(f => f.parts.filter(p => p.part === 'line').length));
      live.statesSeen = [...new Set(trace.flatMap(f => f.parts.map(p => p.state)))].sort();
      // 3. Leave the screen by its own next link (no reload). The old screen's labels must go, by the view switch's timing.
      const from = await fresh.locator('main[data-screen]').getAttribute('data-screen');
      // The link to the next screen: beside the heart at the widest size, in the top bar below that, in the sheet (which
      // may lie below the fold) at the narrower sizes. It is found wherever the page has it.
      await fresh.evaluate(() => { const link = [...document.querySelectorAll('a[class*="next"], a[class*="stepOn"]')].find(a => a.getClientRects().length);
        if (!link) throw Error('The smoke found no link to the next screen on this page'); link.click(); });
      await fresh.waitForFunction(code => document.querySelector('main[data-screen]')?.getAttribute('data-screen') !== code, from);
      const heartKept = await fresh.evaluate(() => !!document.getElementById('priorbeat-heart'));
      const after = heartKept ? await fresh.evaluate(({frames}) => { const heart = document.getElementById('priorbeat-heart'); return frames.map(f => { heart.dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: f})); return [...document.querySelectorAll('[data-hairline-part]')].map(el => el.getAttribute('data-hairline-state')); }); },
        {frames: Array.from({length: 40}, (_, i) => frameFor(slot, 150 + i, ((150 + i) / 60) % 1, {timeMs: (150 + i) * 1000 / 60}))}) : [];
      live.leave = {from, to: await fresh.locator('main[data-screen]').getAttribute('data-screen'), heartKept, partsOnFirstFrame: after[0]?.length, statesOnFirstFrame: [...new Set(after[0] ?? [])], goneFromFrame: after.findIndex(f => f.length === 0), goneAfterMs: round(after.findIndex(f => f.length === 0) * 1000 / 60)};
      // 4. A turning heart (row 11): the made-up anchors go once round the heart's upright axis in six seconds and beat as they go.
      const turner = await context.newPage();
      turner.on('pageerror', e => report.errors.push(name + ' ' + mode + ' turn: ' + e.message));
      await turner.goto(base + path('FI-4') + '?studyFrame=19');
      await turner.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
      const turnFrames = Array.from({length: 420}, (_, i) => {
        const f = frameFor(slot, i, (i / 60) % 1, {timeMs: i * 1000 / 60}), [l, t, r, b] = f.envelope, cx = (l + r) / 2, angle = 2 * Math.PI * Math.min(1, i / 360);
        f.anchors = f.anchors.map((a, k) => { const u = (a.rest[0] - cx) / ((r - l) / 2), base = Math.asin(Math.max(-1, Math.min(1, u))) + (k % 2 ? 0.5 : 0), x = cx + Math.sin(base + angle) * (r - l) / 2 * 0.8, dx = a.screen[0] - a.rest[0];
          return {...a, rest: [x, a.rest[1]], screen: [x + dx, a.screen[1]], facing: Math.cos(base + angle) > 0.15}; });
        return f;
      });
      const turned = await turner.evaluate(({frames}) => {
        const heart = document.getElementById('priorbeat-heart'), box = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
        const panels = [...document.querySelectorAll('[data-layout-role]')].filter(e => e.getAttribute('aria-hidden') !== 'true').map(box).filter(b => b[2] > b[0] && b[3] > b[1]);
        return {panels, frames: frames.map(f => { heart.dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: f}));
          return [...document.querySelectorAll('[data-hairline-part]')].map(el => { const a = n => el.getAttribute(n); return {id: a('data-hairline-id'), part: a('data-hairline-part'), state: a('data-hairline-state'), seg: [+a('x1'), +a('y1'), +a('x2'), +a('y2')], c: [+a('cx'), +a('cy')], box: box(el)}; }); })};
      }, {frames: turnFrames});
      const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
      const cross = (p, q) => { const o = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])), a = [p[0], p[1]], b = [p[2], p[3]], c = [q[0], q[1]], d = [q[2], q[3]]; return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
      const turn = row[mode + 'Turn'] = {frames: turned.frames.length, mostLines: 0, crossings: 0, labelOnLabel: 0, labelOnPanel: 0, labelOffScreen: 0, labelSlides: 0, heldEndMoves: 0, dotOffAnchor: 0, lineToHidden: 0, labelsEverShown: new Set(), reroutes: 0};
      const last = new Map(), seenAt = new Map();
      turned.frames.forEach((parts, i) => {
        const lines = parts.filter(p => p.part === 'line'), labels = parts.filter(p => p.part === 'label'), dots = parts.filter(p => p.part === 'dot');
        turn.mostLines = Math.max(turn.mostLines, new Set(lines.map(l => l.id)).size);
        lines.forEach((a, j) => lines.forEach((b, k) => { if (k > j && cross(a.seg, b.seg)) turn.crossings++; }));
        labels.forEach((a, j) => { labels.forEach((b, k) => { if (k > j && hit(a.box, b.box)) { turn.labelOnLabel++; (turn.labelOnLabelSample ??= []).push({frame: i, a: [a.id, a.state, a.box.map(round)], b: [b.id, b.state, b.box.map(round)]}); } }); if (turned.panels.some(p => hit(a.box, p))) turn.labelOnPanel++; if (a.box[0] < 0 || a.box[1] < 0 || a.box[2] > width || a.box[3] > height) turn.labelOffScreen++; turn.labelsEverShown.add(a.id); });
        for (const d of dots) { const a = turnFrames[i].anchors.find(x => x.id === d.id); if (Math.hypot(d.c[0] - a.screen[0], d.c[1] - a.screen[1]) > 0.02) turn.dotOffAnchor++; if (!a.facing && d.state === 'held') turn.lineToHidden++; }
        const now = new Map();
        for (const l of labels) { const before = last.get(l.id), line = lines.find(x => x.id === l.id); now.set(l.id, {box: l.box, end: line ? [line.seg[2], line.seg[3]] : null, state: l.state});
          if (before) { if (Math.hypot(l.box[0] - before.box[0], l.box[1] - before.box[1]) > 0.02) turn.labelSlides++; if (before.state === 'held' && l.state === 'held' && before.end && line && Math.hypot(line.seg[2] - before.end[0], line.seg[3] - before.end[1]) > 0.02) turn.heldEndMoves++; }
          else if (i && seenAt.has(l.id) && Math.hypot(l.box[0] - seenAt.get(l.id)[0], l.box[1] - seenAt.get(l.id)[1]) > 0.02) turn.reroutes++;
          seenAt.set(l.id, [l.box[0], l.box[1]]); }
        last.clear(); for (const [k, v] of now) last.set(k, v);
      });
      turn.labelsEverShown = [...turn.labelsEverShown];
      // 5. No envelope while the view changes (the scene reports null until it has worked the new one out). The made-up
      // heart box slides and widens for two seconds with a null envelope on every frame, then the new envelope arrives.
      // Ruling of the lead: with no envelope no part is in the page, and the labels come in over the fade time when it
      // arrives. Counted on every frame: the parts in the page, and whether a label's text box meets the made-up
      // heart's live box of that frame. FIXTURE: the slide (driftPx, widen) is made up.
      const drifter = await context.newPage();
      drifter.on('pageerror', e => report.errors.push(name + ' ' + mode + ' drift: ' + e.message));
      await drifter.goto(base + path('FI-4') + '?studyFrame=19');
      await drifter.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
      const driftPx = slot.width * 0.04, widen = 0.08, settle = 90, nulls = 120, tail = 120;
      const driftFrames = Array.from({length: settle + nulls + tail}, (_, i) => {
        const k = Math.max(0, Math.min(1, (i - settle) / nulls)), moved = {left: slot.left + driftPx * k - slot.width * widen * k / 2, top: slot.top - slot.height * widen * k / 2, width: slot.width * (1 + widen * k), height: slot.height * (1 + widen * k)};
        const f = frameFor(moved, i, (i / 60) % 1, {timeMs: i * 1000 / 60});
        f.liveBox = f.envelope; if (i >= settle && i < settle + nulls) f.envelope = null;
        return f;
      });
      const driftedAll = await drifter.evaluate(({frames}) => { const heart = document.getElementById('priorbeat-heart');
        return frames.map(f => { heart.dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: f}));
          return {parts: document.querySelectorAll('[data-hairline-part]').length, spots: document.querySelectorAll('[data-hairline-spot]').length, labels: [...document.querySelectorAll('[data-hairline-part="label"]')].map(el => { const r = el.getBoundingClientRect(); return {id: el.getAttribute('data-hairline-id'), state: el.getAttribute('data-hairline-state'), box: [r.left, r.top, r.right, r.bottom], opacity: [...el.children].map(c => +c.style.opacity)}; })}; });
      }, {frames: driftFrames});
      const drifted = driftedAll.map(f => f.labels);
      const meets = (from, to) => { let frames = 0, withLabels = 0, withParts = 0, deepest = 0; for (let i = from; i < to; i++) { const live = driftFrames[i].liveBox, on = drifted[i].filter(l => hit(l.box, live)); if (drifted[i].length) withLabels++; if (driftedAll[i].parts || driftedAll[i].spots) withParts++;
        if (on.length) { frames++; for (const l of on) deepest = Math.max(deepest, Math.min(l.box[2] - live[0], live[2] - l.box[0], l.box[3] - live[1], live[3] - l.box[1])); } } return {frames: to - from, framesWithAnyPart: withParts, framesWithLabels: withLabels, framesALabelMeetsTheLiveBox: frames, deepestPx: round(deepest)}; };
      const textMoved = (from, to) => { let n = 0; for (let i = Math.max(1, from); i < to; i++) for (const l of drifted[i]) { const b = drifted[i - 1].find(x => x.id === l.id); if (b && Math.hypot(l.box[0] - b.box[0], l.box[1] - b.box[1]) > 0.02) n++; } return n; };
      // How the labels come in when the envelope is back: the first frame with a label, the first on which every label is whole, and what was seen between.
      const back = settle + nulls, arrived = drifted.slice(back), firstLabel = arrived.findIndex(ls => ls.length > 0), allHeld = arrived.findIndex(ls => ls.length > 0 && ls.every(l => l.state === 'held'));
      const between = arrived.slice(Math.max(0, firstLabel), Math.max(0, allHeld));
      row[mode + 'NullEnvelope'] = {FIXTURE: true, driftPx: round(driftPx), widen, settled: meets(0, settle), lastFrameBeforeNull: {parts: driftedAll[settle - 1].parts, labels: drifted[settle - 1].length}, firstNullFrame: {parts: driftedAll[settle].parts, labels: drifted[settle].length},
        whileNull: {...meets(settle, back), labelMovesWhileNull: textMoved(settle + 1, back)},
        arrival: {firstLabelFrame: firstLabel, labelsOnThatFrame: arrived[Math.max(0, firstLabel)]?.length, allHeldFrame: allHeld, allHeldAfterMs: round(allHeld * 1000 / 60), fadeMs: cfg.motion.reduced.fadeMs, statesBetween: [...new Set(between.flatMap(ls => ls.map(l => l.state)))],
          numberOpacityNeverFalls: between.every((ls, k) => !k || ls.every(l => { const b = between[k - 1].find(x => x.id === l.id); return !b || l.opacity[0] >= b.opacity[0]; })), firstOpacities: arrived[Math.max(0, firstLabel)]?.map(l => l.opacity[0])},
        afterNewEnvelope: {...meets(back, back + tail), framesUntilClear: (() => { const k = drifted.slice(back).findIndex((ls, j) => ls.length && !ls.some(l => hit(l.box, driftFrames[back + j].liveBox))); return k; })()}, lastFrame: meets(back + tail - 1, back + tail)};
      await drifter.screenshot({path: join(out, name + '-FIXTURE-' + mode + '-null-envelope-end.png')});
      // 6. Paint order. A small opaque block is put into the layer (the smoke's own, taken out again) over the heart and
      // over each thing with a layout role, at a point where that thing is the topmost. Two readings:
      // `stack`: which of the two the browser finds first at that point (elementsFromPoint lists the topmost first), so
      // the order itself, whether or not the thing paints anything there.
      // `picture`: what the picture shows there. The block's own colour says only that nothing opaque lies over it: a
      // thing that paints nothing at that point lets it through from either side, so `picture` alone is not the order.
      if (mode === 'plain') {
        const targets = await drifter.evaluate(() => {
          const out = [], add = (role, el) => { const r = el.getBoundingClientRect(); if (r.width < 14 || r.height < 14 || getComputedStyle(el).visibility === 'hidden') return;
            for (let j = 1; j < 8; j++) for (let i = 1; i < 8; i++) { const x = Math.round(r.left + r.width * i / 8), y = Math.round(r.top + r.height * j / 8);
              if (x < 8 || y < 8 || x > innerWidth - 8 || y > innerHeight - 8) continue; const top = document.elementFromPoint(x, y);
              if (top && (top === el || el.contains(top)) && !out.some(o => Math.abs(o.at[0] - x) < 16 && Math.abs(o.at[1] - y) < 16)) { out.push({role, at: [x, y], name: (el.getAttribute('aria-label') ?? el.className ?? '').toString().slice(0, 40)}); (window.__smokeTargets ??= []).push(el); return; } } };
          const canvas = document.querySelector('#priorbeat-heart canvas'); if (canvas) add('heart', canvas);
          for (const el of document.querySelectorAll('[data-layout-role]')) add(el.getAttribute('data-layout-role'), el);
          return out;
        });
        const bare = await pixels(await drifter.screenshot());
        const stacks = await drifter.evaluate(points => { const layer = document.querySelector('[data-hairline-layer]'), box = layer.getBoundingClientRect();
          for (const [x, y] of points) { const b = document.createElement('i'); b.setAttribute('data-smoke-block', ''); b.style.cssText = 'position:absolute;width:12px;height:12px;pointer-events:auto;background:rgb(0,255,0);left:' + (x - 6 - box.left) + 'px;top:' + (y - 6 - box.top) + 'px'; layer.appendChild(b); }
          return points.map(([x, y], k) => { const found = document.elementsFromPoint(x, y), el = window.__smokeTargets[k], block = found.findIndex(e => e.hasAttribute('data-smoke-block')), thing = found.findIndex(e => e === el || el.contains(e));
            return block < 0 || thing < 0 ? 'not found (block ' + block + ', thing ' + thing + ')' : block < thing ? 'layer above' : 'layer beneath'; }); }, targets.map(t => t.at));
        const blocked = await pixels(await drifter.screenshot({path: join(out, name + '-FIXTURE-paint-order-blocks.png')}));
        await drifter.evaluate(() => { for (const b of document.querySelectorAll('[data-smoke-block]')) b.parentNode.removeChild(b); });
        const px = (pic, [x, y]) => [0, 1, 2].map(c => pic.data[(y * pic.w + x) * 4 + c]);
        row.paintOrder = targets.map((t, k) => { const shown = px(blocked, t.at), was = px(bare, t.at), change = Math.max(...shown.map((v, c) => Math.abs(v - was[c]))), own = Math.max(Math.abs(shown[0]), Math.abs(shown[1] - 255), Math.abs(shown[2])) <= 2;
          return {...t, stack: stacks[k], picture: own ? 'block shows whole' : change > 3 ? 'block shows through' : 'block hidden', shown, was}; });
      }
      await turner.screenshot({path: join(out, name + '-FIXTURE-' + mode + '-turn-end.png')});
      await fresh.screenshot({path: join(out, name + '-FIXTURE-' + mode + '-live-end.png')});
      } catch (e) { report.errors.push(name + ' ' + mode + ': ' + String(e?.stack ?? e)); }
      finally { await context.close(); }
    }
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
writeFileSync(join(out, 'FIXTURE-report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
console.log('FIXTURE smoke written to', out);
// A run with an error has read less than it says: it must not pass for a whole one.
if (report.errors.length) { console.log('FAILED with', report.errors.length, 'error(s); sizes read whole:', Object.entries(report.sizes).filter(([, r]) => r.reducedNullEnvelope).map(([n]) => n).join(', ') || 'none'); process.exitCode = 1; }

function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
