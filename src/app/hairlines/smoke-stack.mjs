// FIXTURE smoke for two questions about the hairline layer on screens other than
// the two that have labels. Not product evidence and not the judge.
//
// 1. Paint order. On each screen named below, at the four sizes, a small block
//    of the smoke's own is put inside the layer over the heart, over everything
//    with a layout role and over the case list, each at a point where that thing
//    is the topmost; the page is then asked which of the two it finds first
//    there (`elementsFromPoint` lists the topmost first). The block is taken out.
// 2. Where the layer places its marks from. Config gives the twin screen no
//    label, so this script makes its own build in the folder it is given, with
//    one made-up label for TW-1 added to the config in memory (no file in
//    config/ is touched), sends one made-up frame with an anchor at a known
//    point of the window, and reads where the dot was painted.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-stack.mjs <new folder outside the repo>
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
const screens = ['FI-4', 'IN-2', 'IN-3', 'TW-1'], marked = 'TW-1';

/** FIXTURE: one label for the twin screen, which has none of its own. */
const fixtureLabels = {[marked]: [{id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'}]};
const dist = join(out, 'dist');
await buildInto(out, {logLevel: 'error', plugins: [{name: 'fixture-twin-label', enforce: 'pre', transform(code, id) {
  if (!id.split('?')[0].endsWith('/config/showcase.json')) return null;
  const c = JSON.parse(code); c.layout.hairlines.labels = fixtureLabels; return JSON.stringify(c);
}}]});
// buildInto runs the build line of package.json step by step and stops at the first step that fails: past this line every step has exited 0.
const built = {command: buildSteps().map(s => s.step).join(' && '), by: 'buildInto of src/app/smoke-build.mjs', bundle: 'the bundle into the run folder\'s dist, with this smoke\'s labels added to config in memory', exit: 0};
console.log('build |', built.command, '| by', built.by, '|', built.bundle, '| exit', built.exit);
const server = await preview({logLevel: 'error', build: {outDir: dist}, preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const report = {FIXTURE: true, commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), sizes: {}, errors: []};
const round = n => Math.round(n * 100) / 100;
const pixels = async buffer => { const {data, info} = await sharp(buffer).ensureAlpha().raw().toBuffer({resolveWithObject: true}); return {data, w: info.width, h: info.height}; };

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    const touch = width < 1000, row = report.sizes[name] = {viewport: [width, height], screens: {}};
    const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch});
    // A fixture run answers only its own made-up frames.
    await context.addInitScript(() => window.addEventListener('priorbeat:drawn', e => { if (!e.detail?.FIXTURE) e.stopImmediatePropagation(); }, true));
    for (const code of screens) {
      const page = await context.newPage(), seen = row.screens[code] = {};
      page.on('pageerror', e => report.errors.push(name + ' ' + code + ': ' + e.message));
      try {
        await page.goto(base + path(code) + '?studyFrame=19');
        seen.heart = await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 20000}).then(() => true, () => false);
        await page.waitForTimeout(500);
        seen.layer = await page.evaluate(() => { const l = document.querySelector('[data-hairline-layer]'); if (!l) return null; const r = l.getBoundingClientRect();
          return {parent: String(l.parentElement.className).replace(/_[a-z0-9]{5}_\d+/g, '').trim(), box: [r.left, r.top, r.right, r.bottom].map(v => Math.round(v * 100) / 100), parts: l.querySelectorAll('[data-hairline-part]').length}; });
        if (!seen.layer) { seen.paintOrder = 'no layer in the page'; continue; }

        // 2. On the twin screen: one made-up frame, held, with an anchor at a known point of the window.
        if (code === marked && seen.heart) {
          const slot = await page.evaluate(() => { const r = document.getElementById('priorbeat-heart').getBoundingClientRect(); return {left: r.left, top: r.top, width: r.width, height: r.height}; });
          const h = Math.min(slot.height * 0.62, slot.width * 0.7), w = h * 0.86, cx = slot.left + slot.width / 2, cy = slot.top + slot.height / 2;
          const anchor = [Math.round(cx - w * 0.16) + 0.5, Math.round(cy - h * 0.1) + 0.5];
          const frame = {FIXTURE: true, frame: {index: 19, frozen: true}, envelope: [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], anchors: [{id: 'speed-healthy', screen: anchor, rest: anchor, travel: 0, facing: true}]};
          await page.evaluate(d => { document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: d})); }, frame);
          const read = await page.evaluate(() => { const layer = document.querySelector('[data-hairline-layer]'), box = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
            // The smoke's own: a fixed box at 0,0 beside the layer shows where the page would place a fixed box that does nothing about it.
            const probe = document.createElement('i'); probe.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;pointer-events:none'; layer.parentElement.appendChild(probe);
            const origin = box(probe).slice(0, 2); probe.parentNode.removeChild(probe);
            let holder = null; for (let e = layer.parentElement; e && e !== document.documentElement; e = e.parentElement) { const s = getComputedStyle(e);
              if (s.transform !== 'none' || s.perspective !== 'none' || s.filter !== 'none' || s.backdropFilter !== 'none' || s.contain.includes('paint') || s.contain.includes('layout') || s.willChange.includes('transform')) { holder = {class: String(e.className).replace(/_[a-z0-9]{5}_\d+/g, '').trim(), transform: s.transform, perspective: s.perspective}; break; } }
            const dot = layer.querySelector('circle[data-hairline-part="dot"]'), line = layer.querySelector('line[data-hairline-part="line"]'), label = layer.querySelector('[data-hairline-part="label"]');
            return {layerBox: box(layer), layerInline: {left: layer.style.left, top: layer.style.top, width: layer.style.width, height: layer.style.height}, fixedBoxBesideLayerSitsAt: origin, holder,
              dotAttr: dot ? [+dot.getAttribute('cx'), +dot.getAttribute('cy'), +dot.getAttribute('r')] : null, dotBox: dot ? box(dot) : null, lineAttr: line ? [+line.getAttribute('x1'), +line.getAttribute('y1')] : null,
              labelBox: label ? box(label) : null, labelStyle: label ? [label.style.left, label.style.top] : null, text: label?.textContent ?? null}; });
          // Where the dot was painted: the picture with the parts against the picture without them.
          const shown = await pixels(await page.screenshot({path: join(out, name + '-FIXTURE-' + code + '-mark.png')}));
          const style = await page.addStyleTag({content: '[data-hairline-part]{visibility:hidden!important}'});
          const hidden = await pixels(await page.screenshot());
          await style.evaluate(el => el.remove());
          let weight = 0, sx = 0, sy = 0, changed = 0; const r = (read.dotAttr?.[2] ?? 0) + 1.5;
          for (let y = Math.floor(anchor[1] - r); y <= anchor[1] + r; y++) for (let x = Math.floor(anchor[0] - r); x <= anchor[0] + r; x++) {
            if (x < 0 || y < 0 || x >= shown.w || y >= shown.h || Math.hypot(x + 0.5 - anchor[0], y + 0.5 - anchor[1]) > r) continue;
            const i = (y * shown.w + x) * 4, d = Math.max(Math.abs(shown.data[i] - hidden.data[i]), Math.abs(shown.data[i + 1] - hidden.data[i + 1]), Math.abs(shown.data[i + 2] - hidden.data[i + 2]));
            if (d) { changed++; weight += d; sx += (x + 0.5) * d; sy += (y + 0.5) * d; } }
          const off = (a, b) => a && b ? round(Math.hypot(a[0] - b[0], a[1] - b[1])) : null, centre = read.dotBox ? [(read.dotBox[0] + read.dotBox[2]) / 2, (read.dotBox[1] + read.dotBox[3]) / 2] : null, painted = weight ? [sx / weight, sy / weight] : null;
          seen.mark = {anchorInWindow: anchor, layerBox: read.layerBox.map(round), layerInline: read.layerInline, fixedBoxBesideLayerSitsAt: read.fixedBoxBesideLayerSitsAt.map(round), holder: read.holder,
            dotNumbersWritten: read.dotAttr?.slice(0, 2), dotNumbersToAnchorPx: off(read.dotAttr, anchor), dotBoxCentreInWindow: centre?.map(round), dotBoxCentreToAnchorPx: off(centre, anchor),
            paintedPixels: changed, paintedCentreInWindow: painted?.map(round), paintedCentreToAnchorPx: off(painted, anchor), lineStartToAnchorPx: off(read.lineAttr, anchor),
            // Had the marks been placed from the box a fixed layer gets there, they would lie this far from the anchor.
            wouldBeOffByPxIfPlacedFromThatBox: round(Math.hypot(read.fixedBoxBesideLayerSitsAt[0], read.fixedBoxBesideLayerSitsAt[1])),
            label: {text: read.text, boxInWindow: read.labelBox?.map(round), numbersWritten: read.labelStyle, numbersToBoxPx: read.labelBox && read.labelStyle ? round(Math.hypot(parseFloat(read.labelStyle[0]) - read.labelBox[0], parseFloat(read.labelStyle[1]) - read.labelBox[1])) : null}};
        }

        // 1. Paint order.
        const targets = await page.evaluate(() => {
          const out = []; window.__smokeTargets = [];
          const add = (role, el) => { if (!el) return; const r = el.getBoundingClientRect(); if (r.width < 14 || r.height < 14 || getComputedStyle(el).visibility === 'hidden') return;
            for (let j = 1; j < 8; j++) for (let i = 1; i < 8; i++) { const x = Math.round(r.left + r.width * i / 8), y = Math.round(r.top + r.height * j / 8);
              if (x < 8 || y < 8 || x > innerWidth - 8 || y > innerHeight - 8) continue; const top = document.elementFromPoint(x, y);
              if (top && (top === el || el.contains(top)) && !out.some(o => Math.abs(o.at[0] - x) < 16 && Math.abs(o.at[1] - y) < 16)) { out.push({role, at: [x, y], name: (el.getAttribute('aria-label') ?? el.textContent.trim().slice(0, 28) ?? '').toString().replace(/\s+/g, ' ').slice(0, 40) || String(el.className).replace(/_[a-z0-9]{5}_\d+/g, '').trim()}); window.__smokeTargets.push(el); return; } } };
          add('heart', document.querySelector('#priorbeat-heart canvas'));
          for (const el of document.querySelectorAll('[data-layout-role]')) if (el.getAttribute('aria-hidden') !== 'true') add(el.getAttribute('data-layout-role'), el);
          // The case list: its heading and its first two rows or cards.
          const board = document.querySelector('[class*="caseBoard"]');
          if (board) { add('case list: heading', board.querySelector('h1,h2,h3,header')); const rows = board.querySelectorAll('[class*="caseList"] > *, [class*="caseRail"] > *'); add('case list: first row', rows[0]); add('case list: second row', rows[1]); }
          return out;
        });
        const stacks = await page.evaluate(points => { const layer = document.querySelector('[data-hairline-layer]'), box = layer.getBoundingClientRect();
          for (const [x, y] of points) { const b = document.createElement('i'); b.setAttribute('data-smoke-block', ''); b.style.cssText = 'position:absolute;width:12px;height:12px;pointer-events:auto;background:rgb(0,255,0);left:' + (x - 6 - box.left) + 'px;top:' + (y - 6 - box.top) + 'px'; layer.appendChild(b); }
          const read = points.map(([x, y], k) => { const found = document.elementsFromPoint(x, y), el = window.__smokeTargets[k], block = found.findIndex(e => e.hasAttribute('data-smoke-block')), thing = found.findIndex(e => e === el || el.contains(e));
            return block < 0 || thing < 0 ? 'not found (block ' + block + ', thing ' + thing + ')' : block < thing ? 'layer in front' : 'layer behind'; });
          return read; }, targets.map(t => t.at));
        await page.screenshot({path: join(out, name + '-FIXTURE-' + code + '-blocks.png')});
        await page.evaluate(() => { for (const b of document.querySelectorAll('[data-smoke-block]')) b.parentNode.removeChild(b); });
        seen.paintOrder = targets.map((t, k) => ({...t, layer: stacks[k]}));
      } catch (e) { seen.error = String(e).slice(0, 300); }
      finally { await page.close(); }
    }
    await context.close();
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
report.built = built;
writeFileSync(join(out, 'FIXTURE-stack-report.json'), JSON.stringify(report, null, 1));
for (const [name, row] of Object.entries(report.sizes)) for (const [code, seen] of Object.entries(row.screens)) {
  console.log('==', name, code, 'heart', seen.heart, 'layer', JSON.stringify(seen.layer), seen.error ?? '');
  if (seen.mark) console.log('   mark', JSON.stringify(seen.mark));
  if (Array.isArray(seen.paintOrder)) for (const p of seen.paintOrder) console.log('   ', p.role, '|', p.layer, '|', p.name, '|', JSON.stringify(p.at)); else console.log('   ', seen.paintOrder);
}
console.log('errors', JSON.stringify(report.errors));
console.log('FIXTURE stack smoke written to', out);
