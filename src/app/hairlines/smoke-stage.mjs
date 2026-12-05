// Smoke for the heart's stage: is a caption painted on it, which element carries the judge's mark for a stage, and how
// far the heart's drawn box stands from the middle of that element's box.
// Not the judge: the judge's own reading of a stage is in tools/layoutcheck. This prints what is in the page.
//
// BUILT: the product as it is in this checkout, built by this script into the run folder (not the development server).
// Nothing is added to config and no frame is made up: the heart's box is the envelope in the scene's own drawn event.
//
// Read on each screen at each size:
// - every figure named "Heart workspace, ...": whose it is (the Stage's or the phone room's), its name, its box, the
//   part of its box inside the window, and its mark, if any;
// - its caption: in the page or not, its words, its box, and whether it paints (shown, not hidden, not clear, a box
//   with a width and a height inside the window);
// - every element that carries the stage mark, and its box;
// - the heart's drawn box, and the distance of its middle from the middle of the marked element's box in the window,
//   as a share of the window's width and height;
// - what the labels' layer has drawn (its marks, counted), and which marked roles lie over the figure.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-stage.mjs <new folder outside the repo>
// Screens: IN-2, IN-3, FI-4, PL-2 and PO-3, or those named in HAIRLINE_SMOKE_SCREENS (codes, or "all").
// Sizes: all four, or those named in HAIRLINE_SMOKE_SIZES (wide,medium,tablet,phone).
// Ends with exit 1 on an error.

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
const asked = process.env.HAIRLINE_SMOKE_SCREENS ?? 'IN-2,IN-3,FI-4,PL-2,PO-3';
const screens = asked === 'all' ? cfg.screens.map(s => s.code) : asked.split(',');
const wanted = (process.env.HAIRLINE_SMOKE_SIZES ?? Object.keys(cfg.layout.sizes).join(',')).split(',');
const MARK = '[data-layout-role="stage"]';
const round = (n, to = 10) => n === null || n === undefined ? null : Math.round(n * to) / to, wait = ms => new Promise(r => setTimeout(r, ms));
const report = {BUILT: true, commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), changedInTheTree: execFileSync('git', ['status', '--short'], {encoding: 'utf8'}).trim().split('\n').filter(Boolean),
  mark: MARK, rows: [], errors: []};

const inPage = () => { window.__envelope = null;
  window.addEventListener('priorbeat:drawn', e => { if (Array.isArray(e.detail?.envelope)) window.__envelope = e.detail.envelope; }, true); };
const read = mark => {
  const box = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const inWindow = b => { const c = [Math.max(0, b[0]), Math.max(0, b[1]), Math.min(innerWidth, b[2]), Math.min(innerHeight, b[3])]; return c[2] > c[0] && c[3] > c[1] ? c : null; };
  const figures = [...document.querySelectorAll('figure[aria-label^="Heart workspace"]')].map(f => { const cap = f.querySelector('figcaption'), st = cap ? getComputedStyle(cap) : null, cb = cap ? box(cap) : null;
    return {whose: f.closest('[data-phone-room]') ? 'the phone room\'s' : 'the Stage\'s', name: f.getAttribute('aria-label'), role: f.getAttribute('data-layout-role'), box: box(f), inWindow: inWindow(box(f)),
      shown: getComputedStyle(f).display !== 'none' && f.getClientRects().length > 0,
      caption: cap ? {words: cap.innerText.replace(/\s+/g, ' ').trim(), box: cb, display: st.display, visibility: st.visibility, opacity: st.opacity,
        paints: st.display !== 'none' && st.visibility === 'visible' && Number(st.opacity) > 0 && cb[2] > cb[0] && cb[3] > cb[1] && !!inWindow(cb)} : null}; });
  const marked = [...document.querySelectorAll(mark)].map(el => ({tag: el.tagName.toLowerCase(), name: el.getAttribute('aria-label'), box: box(el), inWindow: inWindow(box(el))}));
  const canvas = document.querySelector('#priorbeat-heart canvas');
  // What the labels' layer has drawn: every element that carries one of its marks, counted by mark and by value.
  const count = attr => { const n = {}; for (const el of document.querySelectorAll('[' + attr + ']')) { const v = el.getAttribute(attr) || '(no value)'; n[v] = (n[v] ?? 0) + 1; } return n; };
  const hairlines = {layers: document.querySelectorAll('[data-hairline-layer]').length, spots: document.querySelectorAll('button[data-hairline-spot]').length,
    parts: count('data-hairline-part'), kinds: count('data-hairline-kind'), anyMark: document.querySelectorAll('[data-hairline-layer],[data-hairline-spot],[data-hairline-part],[data-hairline-kind],[data-hairline-id],[data-hairline-source]').length};
  // The marked elements whose box in the window lies over the shown figure's box, by role (the labels' ground is that figure).
  const ground = figures.find(f => f.shown && f.inWindow)?.inWindow ?? null, over = {};
  if (ground) for (const el of document.querySelectorAll('[data-layout-role]')) { if (el.getAttribute('aria-hidden') === 'true' || el.matches('figure[aria-label^="Heart workspace"]')) continue;
    const b = inWindow(box(el)); if (b && b[0] < ground[2] && b[2] > ground[0] && b[1] < ground[3] && b[3] > ground[1]) { const r = el.getAttribute('data-layout-role'); over[r] = (over[r] ?? 0) + 1; } }
  return {window: [innerWidth, innerHeight], figures, marked, captionsAnywhereOnAStage: document.querySelectorAll('figure[aria-label^="Heart workspace"] figcaption').length,
    heartCanvas: canvas ? box(canvas) : null, envelope: window.__envelope, hairlines, rolesOverTheFigure: over};
};

const dist = join(out, 'dist');
await buildInto(out, {logLevel: 'error'});
// buildInto runs the build line of package.json step by step and stops at the first step that fails: past this line every step has exited 0.
const built = {command: buildSteps().map(s => s.step).join(' && '), by: 'buildInto of src/app/smoke-build.mjs', bundle: 'the bundle into the run folder\'s dist', exit: 0};
console.log('build |', built.command, '| by', built.by, '|', built.bundle, '| exit', built.exit);
report.built = built;
const server = await preview({logLevel: 'error', build: {outDir: dist}, preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!wanted.includes(name)) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    for (const code of screens) {
      const row = {size: name, viewport: [width, height], screen: code};
      report.rows.push(row);
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: width < 1000, isMobile: width < 1000});
      try {
        await context.addInitScript(inPage);
        const page = await context.newPage();
        page.on('pageerror', e => report.errors.push(name + ' ' + code + ': ' + e.message));
        await page.goto(base + path(code));
        await page.locator('figure[aria-label^="Heart workspace"]').first().waitFor({state: 'attached', timeout: 30000});
        row.heartReady = await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000}).then(() => true, () => false);
        // On this machine the scene's first picture can be late: ask for pictures until one carries the heart's box.
        if (row.heartReady) await page.waitForFunction(() => { document.getElementById('priorbeat-heart')?.dispatchEvent(new CustomEvent('priorbeat:picture')); return !!window.__envelope; }, null, {timeout: 20000, polling: 250}).catch(() => {});
        await wait(400);
        const seen = await page.evaluate(read, MARK);
        const middle = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
        const off = (b, by) => { if (!b || !seen.envelope) return null; const m = middle(b), h = middle(seen.envelope); return {acrossPx: round(h[0] - m[0]), downPx: round(h[1] - m[1]), acrossShareOfWindow: round((h[0] - m[0]) / seen.window[0], 1000), downShareOfWindow: round((h[1] - m[1]) / seen.window[1], 1000), from: by}; };
        Object.assign(row, {
          figures: seen.figures.map(f => ({whose: f.whose, name: f.name, mark: f.role, shown: f.shown, box: f.box.map(v => round(v)), boxInWindow: f.inWindow?.map(v => round(v)) ?? null,
            caption: f.caption ? {words: f.caption.words, paints: f.caption.paints, box: f.caption.box.map(v => round(v)), display: f.caption.display, visibility: f.caption.visibility, opacity: f.caption.opacity} : 'none in the page',
            heartFromItsMiddle: f.shown ? off(f.inWindow, 'the part of the figure\'s box inside the window') : null})),
          marked: seen.marked.map(m => ({tag: m.tag, name: m.name, box: m.box.map(v => round(v)), boxInWindow: m.inWindow?.map(v => round(v)) ?? null, heartFromItsMiddle: off(m.inWindow, 'the part of the marked box inside the window')})),
          hairlines: seen.hairlines, rolesOverTheFigure: seen.rolesOverTheFigure,
          heartsDrawnBox: seen.envelope?.map(v => round(v)) ?? null, heartCanvas: seen.heartCanvas?.map(v => round(v)) ?? null,
        });
        await page.screenshot({path: join(out, name + '-' + code + '.png')});
      } catch (e) { row.error = String(e?.stack ?? e).slice(0, 300); report.errors.push(name + ' ' + code + ': ' + row.error); }
      finally { await context.close(); }
    }
  }
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
writeFileSync(join(out, 'stage-report.json'), JSON.stringify(report, null, 1));
console.log('BUILT at', report.commit.slice(0, 7), report.changedInTheTree.length ? '+ changed in the tree: ' + report.changedInTheTree.join(', ') : '(tree clean)');
for (const row of report.rows) { console.log('==', row.size, row.viewport.join('x'), row.screen, '| heart ready', row.heartReady, '| heart\'s drawn box', JSON.stringify(row.heartsDrawnBox), row.error ?? '');
  for (const f of row.figures ?? []) console.log('   figure', JSON.stringify(f)); for (const m of row.marked ?? []) console.log('   marked', JSON.stringify(m)); if (!(row.marked ?? []).length) console.log('   marked: none');
  console.log('   labels\' layer', JSON.stringify(row.hairlines ?? null), '| roles over the figure', JSON.stringify(row.rolesOverTheFigure ?? null)); }
report.drawASpotOrAHairline = report.rows.filter(r => r.hairlines && (r.hairlines.spots > 0 || Object.keys(r.hairlines.parts).length > 0 || Object.keys(r.hairlines.kinds).length > 0)).map(r => r.size + ' ' + r.screen + ' ' + JSON.stringify(r.hairlines));
report.read = report.rows.filter(r => r.hairlines).length; report.notRead = report.rows.filter(r => !r.hairlines).map(r => r.size + ' ' + r.screen);
console.log('screens and sizes read', report.read, '| not read', JSON.stringify(report.notRead));
console.log('pages with the labels\' layer in them', report.rows.filter(r => r.hairlines?.layers > 0).length, '| draw a spot or a hairline (a spot, or any part the layer marks: line, dot, words)', report.drawASpotOrAHairline.length, JSON.stringify(report.drawASpotOrAHairline));
console.log('errors', JSON.stringify(report.errors));
console.log('Stage smoke written to', out);
if (report.errors.length) process.exitCode = 1;
