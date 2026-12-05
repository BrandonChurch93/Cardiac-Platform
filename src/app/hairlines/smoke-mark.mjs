// SURVEY COPY smoke: on a held page and on a moving one, how long after the mark the first label is placed in the page.
//
// Asked by the lead (3:54 AM MT, 5 December 2026): "BUILT, FI-4 held (?studyFrame=19), four sizes, two loads each: the
// time from the mark to the first label placed in the page. The judge reads pages after the mark and must know it."
//
// The mark is the one the judge waits for (tools/layoutcheck/visit.mjs): `#priorbeat-heart[data-heart-ready="true"]` in
// the page. The layer places nothing until a drawn event carries an envelope (frame.ts, readDrawn), so a page read at
// the mark may hold no label. This script reads the clock of the page itself, from before any of the page's code runs:
// when the mark stood, when the first drawn event came, when the first came with an envelope, when the first label's
// words were in the page with a box, and when every label read held. It asks the scene for nothing: no picture is
// requested and nothing is pressed, so the times are the page's own.
//
// And the moving page (the lead, 4:17 AM MT, 5 December 2026: "add the moving page (no studyFrame) at the four sizes,
// two loads each, the same reading ... The judge reads moving pages too."): the same address without ?studyFrame, the
// wave running as the page loads it. There the scene works the envelope out between its pictures, so the first drawn
// events carry none.
//
// Not a product reading. The product has no label and its drawn events carry no site, so nothing would ever be placed.
// Five labels shown at the load are added to config in memory, in the build this script makes in the folder it is
// given, and five places are written into each drawn event that has an envelope. THE PLACES ARE STAND-INS: each is a
// share of the envelope (the surveyor's five sites as shares of the envelope at 1920x1080, read by smoke-sites.mjs),
// because the survey has figures at two sizes only. Only the times are the reading; no place here is evidence.
//
// A site held by a panel row's line (the lead, 1:59 PM MT, 5 December 2026). Config's Channel 1 row now names one of the
// five (speed-channel-entrance). Where a row names a site and the band draws rows' lines, the layer places no label
// there: the row's line holds the site. So a site is accounted for by its label reading held, or by the row's line:
// in the page, at rest, its site end within 0.5 px (the layout check's own) of the place this script wrote into that
// picture, read from what the page gives. "Every label held" is the moment all five are accounted for, one way or the
// other; a site accounted for neither way in the time waited fails, and is named.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-mark.mjs <new folder outside the repo>
// Sizes: all four, or those named in HAIRLINE_SMOKE_SIZES (wide,medium,tablet,phone). Pages: both, or the one named in
// HAIRLINE_SMOKE_CASE (held, moving). Loads per size and page: two, the first in a browser context that has never seen
// the page, the second a reload in the same context.
// Ends with exit 1 on an error, where the mark or a label never came in the time waited, or where a site was accounted
// for neither by a label that reads held nor by a row's line that holds it.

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
const screen = 'FI-4', frame = 19, loads = 2, waitedMs = 60000;
const path = cfg.routes.app + cfg.screens.find(s => s.code === screen).address;
const pages = [{name: 'held', address: path + (path.includes('?') ? '&' : '?') + 'studyFrame=' + frame}, {name: 'moving', address: path}]
  .filter(p => !process.env.HAIRLINE_SMOKE_CASE || process.env.HAIRLINE_SMOKE_CASE.split(',').includes(p.name));
const wanted = (process.env.HAIRLINE_SMOKE_SIZES ?? 'wide,medium,tablet,phone').split(',');
const round = n => n === null || n === undefined ? null : Math.round(n * 10) / 10;

// STAND-IN places: [id, config value, share across the envelope, share down it].
const places = [
  ['speed-healthy', 'cases.wren.speeds.healthyMuscle', 0.773, 0.925],
  ['speed-channel', 'cases.wren.speeds.channel1', 0.938, 0.643],
  ['speed-channel-entrance', 'cases.wren.speeds.channel1Entrance', 0.912, 0.793],
  ['speed-channel-2', 'cases.wren.speeds.channel2', 0.808, 0.711],
  ['speed-channel-3', 'cases.wren.speeds.channel3', 0.976, 0.597],
];

const report = {SURVEY_COPY: 'five labels shown at the load, added to config in memory; their places are stand-ins, shares of the envelope', BUILT: true, NOT_A_PRODUCT_READING: true,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), screen, pages, theMark: '#priorbeat-heart[data-heart-ready="true"]', loads: [], failed: [], errors: []};

/** What the page is made to note, before any of its own code runs. Times are the page's own clock (performance.now()). */
const inPage = shares => {
  const t = window.__mark = {mark: null, firstDrawn: null, firstEnvelope: null, firstPart: null, partsAtTheMark: null, firstLabel: null, allHeld: null, byARowsLine: [], unaccounted: null, places: null, drawn: 0, withEnvelope: 0, drawnBeforeTheMark: 0, envelopesBeforeTheMark: 0, labelsAtTheMark: null, markDown: 0, notWritten: false};
  const labels = () => [...document.querySelectorAll('[data-hairline-part="label"][data-hairline-kind="label"]')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  // A row's line that holds a site, as the page gives it: the line carries the site's id, it is at rest, and its first end (the layer's own px, put into
  // the window's by the layer's box) stands within 0.5 px of the place written into the last picture.
  const rowHolds = id => { const l = document.querySelector('[data-hairline-layer] line[data-hairline-part="line"][data-hairline-kind="source"][data-hairline-id="source:' + id + '"]'), at = t.places?.[id], box = document.querySelector('[data-hairline-layer]')?.getBoundingClientRect();
    return !!l && !!at && !!box && l.getAttribute('data-hairline-state') === 'held' && Math.hypot(Number(l.getAttribute('x1')) + box.left - at[0], Number(l.getAttribute('y1')) + box.top - at[1]) <= 0.5; };
  const look = () => {
    const now = performance.now();
    const up = !!document.querySelector('#priorbeat-heart[data-heart-ready="true"]');
    if (t.mark !== null && t.up && !up) t.markDown++;
    t.up = up;
    if (t.mark === null && up) { t.mark = now; t.drawnBeforeTheMark = t.drawn; t.envelopesBeforeTheMark = t.withEnvelope; t.labelsAtTheMark = labels().length; t.partsAtTheMark = document.querySelectorAll('[data-hairline-part]').length; }
    // Any part of a label (its dot, its line, its words): on a moving page a label is drawn in, the line first.
    if (t.firstPart === null && document.querySelector('[data-hairline-part]')) t.firstPart = now;
    if (t.firstLabel === null || t.allHeld === null) {
      const seen = labels();
      if (t.firstLabel === null && seen.length) t.firstLabel = now;
      // Every site accounted for: by its label reading held, or by a row's line that holds it.
      const own = seen.map(el => el.getAttribute('data-hairline-id')), byRow = shares.map(s => s[0]).filter(id => !own.includes(id) && rowHolds(id));
      if (t.allHeld === null) { t.unaccounted = shares.map(s => s[0]).filter(id => !byRow.includes(id) && !seen.some(el => el.getAttribute('data-hairline-id') === id && el.getAttribute('data-hairline-state') === 'held'));
        if (seen.length + byRow.length === shares.length && t.unaccounted.length === 0) { t.allHeld = now; t.byARowsLine = byRow; } }
    }
  };
  window.addEventListener('priorbeat:drawn', e => {
    const d = e.detail, now = performance.now();
    t.drawn++; if (t.firstDrawn === null) t.firstDrawn = now;
    if (!d || !Array.isArray(d.envelope)) return;
    t.withEnvelope++; if (t.firstEnvelope === null) t.firstEnvelope = now;
    const [l, top, r, b] = d.envelope, made = shares.map(([id, x, y]) => { const at = [l + x * (r - l), top + y * (b - top)]; return {id, screen: at, rest: at, travel: 0, depth: 0, facing: true}; });
    try { d.anchors = made; d.SURVEY_COPY = 'stand-in places'; } catch { /* read below */ }
    t.places = Object.fromEntries(made.map(m => [m.id, m.rest]));
    if (d.anchors !== made) t.notWritten = true;
  }, true);
  new MutationObserver(look).observe(document, {subtree: true, childList: true, attributes: true, attributeFilter: ['data-heart-ready', 'data-hairline-state', 'style', 'class']});
};

const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
let server = null;
try {
  const labels = {[screen]: places.map(([id, value]) => ({id, anchor: id, value}))};
  await buildInto(out, {logLevel: 'error', plugins: [{name: 'survey-copy-labels', enforce: 'pre', transform(code, id) {
    if (!id.split('?')[0].endsWith('/config/showcase.json')) return null;
    const c = JSON.parse(code); c.layout.hairlines.labels = labels; return JSON.stringify(c);
  }}]});
  // buildInto runs the build line of package.json step by step and stops at the first step that fails: past this line every step has exited 0.
  report.built = {command: buildSteps().map(s => s.step).join(' && '), by: 'buildInto of src/app/smoke-build.mjs', bundle: 'the bundle into the run folder\'s dist, with this smoke\'s labels added to config in memory', exit: 0};
  console.log('build |', report.built.command, '| by', report.built.by, '|', report.built.bundle, '| exit', report.built.exit);
  server = await preview({logLevel: 'error', build: {outDir: join(out, 'dist')}, preview: {host: '127.0.0.1', port: 0}});
  const base = 'http://127.0.0.1:' + server.httpServer.address().port;
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!wanted.includes(name)) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    for (const {name: kind, address} of pages) {
    const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: true, isMobile: width < 1000});
    try {
      await context.addInitScript(inPage, places.map(([id, , x, y]) => [id, x, y]));
      const page = await context.newPage();
      for (let n = 1; n <= loads; n++) {
        const row = {page: kind, size: name, viewport: [width, height], load: n, how: n === 1 ? 'a context that has never seen the page' : 'a reload in the same context'};
        report.loads.push(row);
        page.removeAllListeners('pageerror');
        page.on('pageerror', e => report.errors.push([kind, name, 'load ' + n].join(', ') + ': ' + e.message));
        if (n === 1) await page.goto(base + address); else await page.reload();
        const came = await page.waitForFunction(() => window.__mark && window.__mark.mark !== null && window.__mark.allHeld !== null, null, {timeout: waitedMs, polling: 100}).then(() => true, () => false);
        const t = await page.evaluate(() => window.__mark);
        if (t.notWritten) throw Error('the places could not be written into the drawn event');
        const after = v => v === null || t.mark === null ? null : round(v - t.mark);
        Object.assign(row, {
          rendered: await page.evaluate(() => { const h = document.getElementById('priorbeat-heart'); return {frame: h?.dataset.frame ?? null, heartReady: h?.dataset.heartReady ?? null}; }),
          // Whether the mark stood the whole time once it was up (it is read again at every change of it in the page).
          theMarkCameDown: t.markDown,
          theMarkMsAfterThePageBegan: round(t.mark),
          // Each in ms after the mark; a figure below nought stood before the mark.
          afterTheMarkMs: {firstDrawnEvent: after(t.firstDrawn), firstDrawnEventWithAnEnvelope: after(t.firstEnvelope), firstPartOfALabelInThePage: after(t.firstPart), firstLabelsWordsInThePage: after(t.firstLabel), everyLabelHeld: after(t.allHeld)},
          atTheMark: {labelsWithWordsInThePage: t.labelsAtTheMark, partsOfLabelsInThePage: t.partsAtTheMark, drawnEventsBefore: t.drawnBeforeTheMark, withAnEnvelopeBefore: t.envelopesBeforeTheMark},
          drawnEventsInAll: t.drawn, withAnEnvelopeInAll: t.withEnvelope,
          // The sites a row's line held at the moment every site was accounted for; and, where that moment never came, the sites accounted for neither way at the last look.
          heldByARowsLine: t.byARowsLine, labelsWanted: places.length - t.byARowsLine.length, accountedForNeitherWay: t.allHeld === null ? t.unaccounted : [],
        });
        if (t.mark === null) report.failed.push(kind + ', ' + name + ', load ' + n + ': the mark did not come in ' + waitedMs + ' ms');
        else if (t.firstLabel === null) report.failed.push(kind + ', ' + name + ', load ' + n + ': no label was placed in ' + waitedMs + ' ms');
        else if (!came) report.failed.push(kind + ', ' + name + ', load ' + n + ': not every site was accounted for in ' + waitedMs + ' ms (a label that reads held, or a row\'s line that holds it); neither way: ' + JSON.stringify(t.unaccounted));
      }
    } catch (e) {
      report.errors.push(kind + ', ' + name + ': ' + e.message);
    } finally { await context.close(); }
    }
  }
} finally {
  await browser.close();
  if (server) await new Promise(r => server.httpServer.close(r));
}
writeFileSync(join(out, 'SURVEY-COPY-mark-report.json'), JSON.stringify(report, null, 1));
console.log('SURVEY COPY, BUILT at', report.commit.slice(0, 7), '(not a product reading; the places are stand-ins, the times are the reading)');
console.log(screen, JSON.stringify(report.pages), '| the mark:', report.theMark);
for (const r of report.loads) console.log('mark to label |', screen, r.page, '|', r.size, r.viewport.join('x'), '| load', r.load, '(' + r.how + ') | the mark', r.theMarkMsAfterThePageBegan, 'ms after the page began | after the mark, ms:', JSON.stringify(r.afterTheMarkMs), '| at the mark:', JSON.stringify(r.atTheMark), '| drawn events in all', r.drawnEventsInAll, 'with an envelope', r.withAnEnvelopeInAll, '| the mark came down', r.theMarkCameDown, 'times after it was up | rendered', JSON.stringify(r.rendered));
for (const r of report.loads) console.log('held by a row\'s line |', screen, r.page, '|', r.size, '| load', r.load, '|', JSON.stringify(r.heldByARowsLine ?? null), '| labels wanted', r.labelsWanted ?? null, '| accounted for neither way', JSON.stringify(r.accountedForNeitherWay ?? null));
console.log('failed', JSON.stringify(report.failed));
console.log('errors', JSON.stringify(report.errors));
console.log('Mark smoke written to', out);
process.exitCode = report.errors.length || report.failed.length ? 1 : 0;
