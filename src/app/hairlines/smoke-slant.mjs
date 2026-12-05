// FIXTURE smoke for one question: how far from the row's own middle line does a
// panel row's hairline end, on the real FI-4 page, where the panel is turned
// (1920x1080) and where it is flat (1280x800)? Not product evidence and not the judge.
//
// The row is the page's own (the highlighted findings row); the script names its
// anchor by hand, stops the scene's frames and sends one made-up held frame, as
// the other fixture smokes do. Where the row's middle line really is comes from
// the browser's own geometry and not from the layer's way of finding it: two
// boxes of no size are put inside the row, at the middle of its left edge and of
// its right edge, and the browser is asked where each lies in the window. The
// line through the two, carried out to the edge the hairline ends on, is the
// figure the hairline's end is held against. The boxes are taken out again.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-slant.mjs <new folder outside the repo>
//   HAIRLINE_SLANT_FRAME_AT=<commit> builds with that commit's frame.ts and index.tsx, to read a figure from before a change.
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
const code = 'FI-4', path = cfg.routes.app + cfg.screens.find(s => s.code === code).address, anchorId = 'channel-1';
const frameAt = process.env.HAIRLINE_SLANT_FRAME_AT ?? '';
const olderFiles = ['frame.ts', 'index.tsx'], older = frameAt ? Object.fromEntries(olderFiles.map(f => [f, execFileSync('git', ['show', frameAt + ':src/app/hairlines/' + f], {encoding: 'utf8'})])) : null;
const dist = join(out, 'dist');
await buildInto(out, {logLevel: 'error', plugins: older === null ? [] : [{name: 'fixture-older-frame', enforce: 'pre', load(id) { const f = olderFiles.find(f => id.split('?')[0].endsWith('/src/app/hairlines/' + f)); return f ? older[f] : null; }}]});
// buildInto runs the build line of package.json step by step and stops at the first step that fails: past this line every step has exited 0.
const built = {command: buildSteps().map(s => s.step).join(' && '), by: 'buildInto of src/app/smoke-build.mjs', bundle: 'the bundle into the run folder\'s dist, with the older layer files when one is asked for', exit: 0};
console.log('build |', built.command, '| by', built.by, '|', built.bundle, '| exit', built.exit);
const server = await preview({logLevel: 'error', build: {outDir: dist}, preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const report = {FIXTURE: true, commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), frameAndIndexFrom: frameAt || 'the checkout', sizes: {}, errors: []};
const round = n => Math.round(n * 100) / 100;

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    if (width < cfg.layout.breakpoints.medium) continue;
    const row = report.sizes[name] = {viewport: [width, height]};
    const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1});
    await context.addInitScript(() => window.addEventListener('priorbeat:drawn', e => { if (!e.detail?.FIXTURE) e.stopImmediatePropagation(); }, true));
    const page = await context.newPage();
    page.on('pageerror', e => report.errors.push(name + ': ' + e.message));
    try {
      await page.goto(base + path + '?studyFrame=19');
      await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
      await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
      await page.waitForTimeout(500);
      const seen = await page.evaluate(anchor => {
        const el = document.querySelector('[data-layout-role] [data-highlight="true"]'); if (!el) return null;
        el.setAttribute('data-hairline-source', anchor);
        const b = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
        // Where the row's middle line is, from the browser: a box of no size at the middle of each end of the row.
        const was = el.style.position; if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        // The row's middle is the middle of its outer box. A box inside is placed from inside the row's borders, so
        // the borders are read and allowed for.
        const cs = getComputedStyle(el), bw = k => parseFloat(cs['border' + k + 'Width']) || 0, borders = [bw('Top'), bw('Bottom'), bw('Left'), bw('Right')];
        const put = (left, top) => { const p = document.createElement('i'); p.style.cssText = 'position:absolute;width:0;height:0;top:' + top + ';left:' + left; el.appendChild(p); const r = p.getBoundingClientRect(); el.removeChild(p); return [r.left, r.top]; };
        const lefts = [-borders[2] + 'px', 'calc(100% + ' + borders[3] + 'px)'], at = left => put(left, 'calc(50% + ' + (borders[1] - borders[0]) / 2 + 'px)');
        const boxWith = b(el), ends = lefts.map(at), tops = lefts.map(l => put(l, -borders[0] + 'px')), bottoms = lefts.map(l => put(l, 'calc(100% + ' + borders[1] + 'px)'));
        el.style.position = was;
        // What the page answers when asked what lies at a point, read in steps of a 64th of a pixel near each end of
        // the row: the first and the last height at which the row is among the answers, beside its true edges there.
        const edgeAt = (pair, x) => pair[0][1] + (pair[1][1] - pair[0][1]) * (x - pair[0][0]) / (pair[1][0] - pair[0][0]);
        const box = b(el), asked = [box[0] + 2, box[2] - 3].map(x => {
          let first = null, last = null;
          for (let y = box[1] - 3; y <= box[3] + 3; y += 1 / 64) if (document.elementsFromPoint(x, y).some(hit => el.contains(hit))) { if (first === null) first = y; last = y; }
          return {x, firstHeightThatAnswers: first, lastHeightThatAnswers: last, topEdgeThere: edgeAt(tops, x), bottomEdgeThere: edgeAt(bottoms, x), topEdgeHalfAPixelOn: edgeAt(tops, x + 0.5), bottomEdgeHalfAPixelOn: edgeAt(bottoms, x + 0.5)};
        });
        const panel = el.closest('[data-layout-role]'), turns = [];
        for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const t = getComputedStyle(e).transform; if (t && t !== 'none') turns.push((e.className + '').replace(/_[a-z0-9]{5}_\d+/g, '').trim().split(' ')[0] + ': ' + t); }
        const heart = document.getElementById('priorbeat-heart').getBoundingClientRect();
        return {row: b(el), rowWhileProbed: boxWith, ends, panel: b(panel), panelClass: (panel.className + '').replace(/_[a-z0-9]{5}_\d+/g, '').trim(), turns, borders, asked, heart: [heart.left, heart.top, heart.right, heart.bottom]};
      }, anchorId);
      if (!seen) { row.error = 'no highlighted row in a marked panel'; continue; }
      const [l, t, r, b] = seen.heart, cx = (l + r) / 2, cy = (t + b) / 2, h = Math.min((b - t) * 0.62, (r - l) * 0.7), w = h * 0.86, at = [Math.round(cx) + 0.5, Math.round(cy) + 0.5];
      const frame = {FIXTURE: true, frame: {index: 19, frozen: true}, envelope: [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], anchors: [{id: anchorId, screen: at, rest: at, travel: 0, facing: true}]};
      const end = await page.evaluate(d => {
        document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: d}));
        const line = document.querySelector('[data-hairline-layer] line[data-hairline-kind="source"]'), layer = document.querySelector('[data-hairline-layer]').getBoundingClientRect();
        return line ? [+line.getAttribute('x2') + layer.left, +line.getAttribute('y2') + layer.top] : null;
      }, frame);
      await page.screenshot({path: join(out, name + '-FIXTURE-slant.png')});
      const [[ax, ay], [bx, by]] = seen.ends, lineAt = x => ay + (by - ay) * (x - ax) / (bx - ax), boxMiddle = (seen.row[1] + seen.row[3]) / 2;
      Object.assign(row, {panel: seen.panelClass, panelBox: seen.panel.map(round), turnsOnTheWayUp: seen.turns, rowBox: seen.row.map(round), rowBordersTopBottomLeftRightPx: seen.borders, whatThePageAnswers: seen.asked.map(a => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, v === null ? null : Math.round(v * 1000) / 1000]))), probingMovedTheRowPx: round(Math.max(...seen.row.map((v, i) => Math.abs(v - seen.rowWhileProbed[i])))),
        rowMiddleAtItsLeftEnd: seen.ends[0].map(round), rowMiddleAtItsRightEnd: seen.ends[1].map(round), rowMiddleLineFallsPx: round(by - ay),
        lineEnd: end?.map(round) ?? null,
        endToPanelEdgePx: end ? round(Math.min(Math.abs(end[0] - seen.panel[0]), Math.abs(end[0] - seen.panel[2]))) : null,
        rowMiddleLineAtThatEdge: end ? round(lineAt(end[0])) : null,
        endToRowMiddleLinePx: end ? round(end[1] - lineAt(end[0])) : null,
        endToBoxMiddlePx: end ? round(end[1] - boxMiddle) : null, boxMiddleToRowMiddleLineAtThatEdgePx: end ? round(boxMiddle - lineAt(end[0])) : null});
    } catch (e) { row.error = String(e).slice(0, 300); }
    finally { await page.close(); await context.close(); }
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
report.built = built;
writeFileSync(join(out, 'FIXTURE-slant-report.json'), JSON.stringify(report, null, 1));
console.log('frame.ts and index.tsx from', report.frameAndIndexFrom, '| commit', report.commit);
for (const [name, row] of Object.entries(report.sizes)) console.log('==', name, JSON.stringify(row));
// The same limit as the source smoke: the line's end no more than half a pixel from the row's middle line.
const limitPx = 0.5, failed = Object.entries(report.sizes).filter(([, row]) => row.error || row.endToRowMiddleLinePx === null || Math.abs(row.endToRowMiddleLinePx) > limitPx).map(([name, row]) => name + ': ' + (row.error ?? 'the line ends ' + row.endToRowMiddleLinePx + ' px from the row\'s middle line'));
console.log('errors', JSON.stringify(report.errors));
console.log('failed', JSON.stringify(failed));
console.log('FIXTURE slant smoke written to', out);
if (failed.length || report.errors.length) process.exitCode = 1;
