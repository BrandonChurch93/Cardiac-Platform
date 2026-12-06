// SURVEY COPY page test for the surfaces in the labels' way: with the judge's stage mark on the heart's figure, does
// the layer still draw its spots and its labels there? Not product evidence and not the judge. Config now lists the
// five sites by id (sites.list) and a panel row names one of them (speed-channel-entrance); the places here are still
// the survey's copy, written by this script, and the labels are added in memory.
//
// Why it is here: the layer's own tests read its source, not a page. When the stage first carried a mark, the layer
// took the stage itself for a surface that nothing may stand under and drew nothing on it; no test said so.
//
// The page is the product's key screen, BUILT by the build's real steps (src/app/smoke-build.mjs) into the run folder. The
// sites are the surveyor's five as the lead stated them (as in smoke-sites.mjs), written into the scene's own drawn
// events; the labels are added to config in memory, the first three shown from the load (words and a line) and the
// last two waiting for a press (a spot each). No file in config/ is touched.
//
// Read at each size, the wave held:
// - the element that carries the stage mark, and its box; without one in the page the test proves nothing there and
//   says so (it fails: a check that does not run proves nothing);
// - the spots in the page (the two labels that wait for a press), and the words and line of each label shown from
//   the load: in the page or not, and whether they lie inside the marked stage's box (a label that stands on the
//   marked stage crosses it);
// - every site accounted for (the lead, 1:59 PM MT, 5 December 2026): a label shown from the load by its words and
//   line, a label that waits by its spot, or either by a panel row's line that holds its site. Where a row names a
//   site and the band draws rows' lines the layer places no label and offers no spot there, so the smoke asserts, from
//   what the page gives, that the row's line is in the page, at rest, and that its site end stands within 0.5 px (the
//   layout check's own) of the site. A site with neither fails; so does one with both;
// - every marked surface whose role is a wall (./surfaces) that any words lie over: none may;
// - the other marked roles that any words lie over: a reading, not a failure.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-surface.mjs <new folder outside the repo>
// Sizes: wide, or those named in HAIRLINE_SMOKE_SIZES (wide,phone; the sites are stated at those two).
// HAIRLINE_SURFACE_LAYER_AT=<commit>: build with that commit's index.tsx, to show the test fails on an older layer.
// Ends with exit 1 on an error or a failure, exit 3 where the frame does not fit the sites.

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
const wanted = (process.env.HAIRLINE_SMOKE_SIZES ?? 'wide').split(',');
const layerAt = process.env.HAIRLINE_SURFACE_LAYER_AT ?? '';
const older = layerAt ? execFileSync('git', ['show', layerAt + ':src/app/hairlines/index.tsx'], {encoding: 'utf8'}) : null;
const screen = 'FI-4', MARK = '[data-layout-role="stage"]';
// The walls, read from the sources that hold them: the glass roles (src/core/pointer-light.ts) and the layer's own (./surfaces.ts).
const glass = JSON.parse(/GLASS_ROLES:readonly string\[\]=(\[[^\]]*\])/.exec(readFileSync('src/core/pointer-light.ts', 'utf8'))[1].replace(/'/g, '"'));
const listed = [...glass, ...JSON.parse('[' + /WALLS: readonly string\[\] = \[\.\.\.GLASS_ROLES, ([^\]]*)\]/.exec(readFileSync('src/app/hairlines/surfaces.ts', 'utf8'))[1].replace(/'/g, '"') + ']')];

// SURVEY COPY. In config's order here: the order the lead listed them in.
const sites = [
  {name: 'healthy', id: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle', wide: [1104.0, 756.6], phone: [256.9, 437.4]},
  {name: 'channel', id: 'speed-channel', value: 'cases.wren.speeds.channel1', wide: [1197.0, 553.4], phone: [296.9, 350.0]},
  {name: 'entrance', id: 'speed-channel-entrance', value: 'cases.wren.speeds.channel1Entrance', wide: [1182.4, 661.2], phone: [290.7, 396.4]},
  {name: 'channel 2', id: 'speed-channel-2', value: 'cases.wren.speeds.channel2', wide: [1123.7, 602.0], phone: [265.4, 370.9]},
  {name: 'channel 3', id: 'speed-channel-3', value: 'cases.wren.speeds.channel3', wide: [1218.3, 520.5], phone: [306.1, 335.9]},
];
const shown = sites.slice(0, 3), waiting = sites.slice(3);
const round = (n, to = 10) => n === null || n === undefined ? null : Math.round(n * to) / to, wait = ms => new Promise(r => setTimeout(r, ms));
const report = {SURVEY_COPY: 'the five sites as stated by the lead from the surveyor\'s figures, written into the scene\'s drawn events; labels added to config in memory, three shown from the load and two waiting for a press', BUILT: true, NOT_A_PRODUCT_READING: true,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), changedInTheTree: execFileSync('git', ['status', '--short'], {encoding: 'utf8'}).trim().split('\n').filter(Boolean),
  layerFrom: layerAt ? 'index.tsx of ' + layerAt : 'the checkout', screen, mark: MARK, listedRoles: listed, sizes: {}, errors: [], failed: [], stopped: null};

const inPage = () => {
  window.__sites = null; window.__envelope = null; window.__drawn = 0;
  window.addEventListener('priorbeat:drawn', e => {
    const d = e.detail;
    if (!d || !Array.isArray(d.envelope)) return;
    window.__envelope = d.envelope; window.__drawn++;
    if (!window.__sites) return;
    const made = window.__sites.map(([id, x, y]) => ({id, screen: [x, y], rest: [x, y], travel: 0, depth: 0, facing: true}));
    try { d.anchors = made; d.SURVEY_COPY = 'the sites'; } catch { /* read below */ }
    if (d.anchors !== made) window.__notWritten = true;
  }, true);
};
const read = mark => { const box = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  return {
    marked: [...document.querySelectorAll(mark)].map(el => ({tag: el.tagName.toLowerCase(), name: el.getAttribute('aria-label'), box: box(el)})),
    layers: document.querySelectorAll('[data-hairline-layer]').length,
    spots: [...document.querySelectorAll('button[data-hairline-spot]')].map(b => b.getAttribute('data-hairline-spot')),
    parts: [...document.querySelectorAll('[data-hairline-part]')].map(el => ({id: el.getAttribute('data-hairline-id'), part: el.getAttribute('data-hairline-part'), kind: el.getAttribute('data-hairline-kind'), state: el.getAttribute('data-hairline-state'),
      box: box(el), text: el.tagName === 'SPAN' ? el.textContent : null})),
    // The lines panel rows draw to their sources: each carries its site's id, and its first end stands on the site (the layer's own px, put into the window's by the layer's box).
    rowsLines: [...document.querySelectorAll('[data-hairline-layer] line[data-hairline-part="line"][data-hairline-kind="source"]')].map(l => { const layer = document.querySelector('[data-hairline-layer]').getBoundingClientRect();
      return {id: (l.getAttribute('data-hairline-id') ?? '').replace(/^source:/, ''), state: l.getAttribute('data-hairline-state'), siteEnd: [Number(l.getAttribute('x1')) + layer.left, Number(l.getAttribute('y1')) + layer.top]}; }),
    surfaces: [...document.querySelectorAll('[data-layout-role]')].filter(e => e.getAttribute('aria-hidden') !== 'true' && !e.matches(mark)).map(e => ({role: e.getAttribute('data-layout-role'), box: box(e)})).filter(p => p.box[2] > p.box[0] && p.box[3] > p.box[1]),
    notWritten: !!window.__notWritten}; };

const dist = join(out, 'dist');
await buildInto(out, {logLevel: 'error', plugins: [{name: 'survey-copy-labels', enforce: 'pre', transform(code, id) {
  if (!id.split('?')[0].endsWith('/config/showcase.json')) return null;
  const c = JSON.parse(code); c.layout.hairlines.labels = {[screen]: sites.map(s => ({id: s.id, anchor: s.id, value: s.value, ...(shown.includes(s) ? {} : {show: 'dwell'})}))}; return JSON.stringify(c);
}}, ...(older === null ? [] : [{name: 'older-layer', enforce: 'pre', load(id) { return id.split('?')[0].endsWith('/src/app/hairlines/index.tsx') ? older : null; }}])]});
// buildInto runs the build line of package.json step by step and stops at the first step that fails: past this line every step has exited 0.
const built = {command: buildSteps().map(s => s.step).join(' && '), by: 'buildInto of src/app/smoke-build.mjs', bundle: 'the bundle into the run folder\'s dist, with this smoke\'s labels added to config in memory' + (older === null ? '' : ' and index.tsx of ' + layerAt), exit: 0};
console.log('build |', built.command, '| by', built.by, '|', built.bundle, '| exit', built.exit);
report.built = built;
const server = await preview({logLevel: 'error', build: {outDir: dist}, preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!wanted.includes(name) || !(name in sites[0])) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    const row = report.sizes[name] = {viewport: [width, height]}, fail = what => report.failed.push(name + ': ' + what);
    const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: width < 1000, isMobile: width < 1000});
    try {
      await context.addInitScript(inPage);
      const page = await context.newPage();
      page.on('pageerror', e => report.errors.push(name + ': ' + e.message));
      await page.goto(base + path(screen));
      await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 60000});
      row.waveHeld = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Pause wave"]'); if (!b) return false; b.click(); return true; });
      await page.evaluate(() => document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:picture')));
      await page.waitForFunction(() => !!window.__envelope, null, {timeout: 60000});
      const [l, t, r, b] = await page.evaluate(() => window.__envelope);
      if (sites.some(s => !(s[name][0] >= l && s[name][0] <= r && s[name][1] >= t && s[name][1] <= b))) { report.stopped = name + ': a site lies outside the heart\'s envelope; nothing is read. Ask the surveyor.'; throw Error(report.stopped); }
      await page.evaluate(list => { window.__sites = list; }, sites.map(s => [s.id, ...s[name]]));
      // A held page draws a picture only when asked: pictures until every part the layer has in the page is at rest, or the wait runs out.
      await page.evaluate(() => { window.__from = window.__drawn; });
      await page.waitForFunction(ids => { document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:picture'));
        const parts = [...document.querySelectorAll('[data-hairline-part]')], has = (id, part, kind) => parts.some(p => p.getAttribute('data-hairline-id') === id && p.getAttribute('data-hairline-part') === part && p.getAttribute('data-hairline-kind') === kind);
        // Each label shown from the load has its words in the page, or a row's line holds its site.
        return window.__drawn - window.__from >= 4 && ids.every(id => has(id, 'label', 'label') || has('source:' + id, 'line', 'source')) && parts.every(p => ['held', null].includes(p.getAttribute('data-hairline-state'))); }, shown.map(s => s.id), {timeout: 20000, polling: 250}).catch(() => { row.didNotComeToRest = true; });
      await wait(300);
      const seen = await page.evaluate(read, MARK);
      if (seen.notWritten) throw Error('the sites could not be written into the drawn event');
      const inside = (a, o) => a[0] >= o[0] - 0.5 && a[1] >= o[1] - 0.5 && a[2] <= o[2] + 0.5 && a[3] <= o[3] + 0.5, hit = (a, o) => a[0] < o[2] && o[0] < a[2] && a[1] < o[3] && o[1] < a[3];
      const stage = seen.marked[0]?.box ?? null;
      row.markedStage = seen.marked.map(m => ({tag: m.tag, name: m.name, box: m.box.map(v => round(v))}));
      row.sitesInsideTheMarkedStage = stage ? sites.filter(s => s[name][0] > stage[0] && s[name][0] < stage[2] && s[name][1] > stage[1] && s[name][1] < stage[3]).length : null;
      row.layersInThePage = seen.layers; row.spotsInThePage = seen.spots.length;
      row.spotsOf = seen.spots.map(id => sites.find(s => s.id === id)?.name ?? id);
      row.labels = shown.map(s => { const words = seen.parts.find(p => p.id === s.id && p.part === 'label' && p.kind === 'label'), line = seen.parts.find(p => p.id === s.id && p.part === 'line' && p.kind === 'label');
        return {site: s.name, words: words?.text ?? null, state: words?.state ?? null, wordsBox: words?.box.map(v => round(v)) ?? null, lineBox: line?.box.map(v => round(v)) ?? null,
          onTheMarkedStage: stage && words && line ? inside(words.box, stage) && inside(line.box, stage) : null,
          wordsOverAListedSurface: words ? seen.surfaces.filter(q => listed.includes(q.role) && hit(words.box, q.box)).map(q => q.role) : [],
          wordsOverAnotherMarkedRole: words ? seen.surfaces.filter(q => !listed.includes(q.role) && hit(words.box, q.box)).map(q => q.role) : []}; });
      row.surfacesInThePage = seen.surfaces.reduce((n, q) => { n[q.role] = (n[q.role] ?? 0) + 1; return n; }, {});
      const drawn = row.labels.filter(x => x.words !== null && x.lineBox !== null);
      // Every site is accounted for: by its label (shown from the load) or its spot (waiting), or by a row's line that holds it. Neither: a failure. Both: a failure.
      row.heldByARowsLine = [];
      for (const s of sites) { const own = shown.includes(s) ? drawn.some(x => x.site === s.name) : seen.spots.includes(s.id), what = shown.includes(s) ? 'words and a line' : 'a spot';
        const line = seen.rowsLines.find(l => l.id === s.id), off = line ? Math.hypot(line.siteEnd[0] - s[name][0], line.siteEnd[1] - s[name][1]) : null;
        if (line) row.heldByARowsLine.push({site: s.name, state: line.state, siteEndToTheSitePx: round(off, 100), itsOwnToo: own});
        if (!own && !line) fail(s.name + ': neither ' + what + ' nor a row\'s line is in the page for it');
        else if (own && line) fail(s.name + ': ' + what + ' stand where a row\'s line holds the site');
        else if (line && (line.state !== 'held' || !(off <= 0.5))) fail(s.name + ': the row\'s line for it reads ' + line.state + ' and its site end stands ' + round(off, 100) + ' px from the site; held and within 0.5 px are wanted'); }
      const byRow = s => row.heldByARowsLine.some(h => h.site === s.name), spotsWanted = waiting.filter(s => !byRow(s)), labelsWanted = shown.filter(s => !byRow(s));
      row.wanted = {spots: spotsWanted.length, labelsShownFromTheLoad: labelsWanted.length};
      if (!stage) fail('no element carries the stage mark; the test proves nothing at this size');
      else if (row.sitesInsideTheMarkedStage !== sites.length) fail(row.sitesInsideTheMarkedStage + ' of ' + sites.length + ' sites lie inside the marked stage; the test needs all of them there');
      if (spotsWanted.some(s => !seen.spots.includes(s.id)) || seen.spots.length !== spotsWanted.length) fail(seen.spots.length + ' spots are in the page; the ' + spotsWanted.length + ' labels that wait for a press and are not held by a row\'s line have one each');
      if (drawn.length !== labelsWanted.length) fail(drawn.length + ' of the ' + labelsWanted.length + ' labels shown from the load and not held by a row\'s line have words and a line in the page');
      if (stage && drawn.some(x => !x.onTheMarkedStage)) fail('words or a line of ' + drawn.filter(x => !x.onTheMarkedStage).map(x => x.site).join(', ') + ' lie outside the marked stage');
      if (stage && !drawn.some(x => x.onTheMarkedStage)) fail('no label stands, words and line, on the marked stage');
      for (const x of drawn) if (x.wordsOverAListedSurface.length) fail('the words of ' + x.site + ' lie over ' + x.wordsOverAListedSurface.join(', '));
      await page.screenshot({path: join(out, name + '-SURVEY-COPY-surface.png')});
    } catch (e) { report.errors.push(name + ': ' + String(e?.stack ?? e).slice(0, 400)); }
    finally { await context.close(); }
    if (report.stopped) break;
  }
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
if (!Object.keys(report.sizes).length) report.failed.push('no size was read');
writeFileSync(join(out, 'SURVEY-COPY-surface-report.json'), JSON.stringify(report, null, 1));
console.log('SURVEY COPY, BUILT at', report.commit.slice(0, 7), report.changedInTheTree.length ? '+ changed in the tree: ' + report.changedInTheTree.join(', ') : '(tree clean)', '| layer from', report.layerFrom, '| listed roles', listed.join(', '), '(not a product reading)');
for (const [name, row] of Object.entries(report.sizes)) { console.log('==', name, row.viewport.join('x'), '| wave held', row.waveHeld, '| marked stage', JSON.stringify(row.markedStage), '| sites inside it', row.sitesInsideTheMarkedStage, '| layers', row.layersInThePage, '| spots', row.spotsInThePage, JSON.stringify(row.spotsOf ?? []), '| wanted', JSON.stringify(row.wanted ?? null), '| held by a row\'s line', JSON.stringify(row.heldByARowsLine ?? []),
  '| surfaces in the page', JSON.stringify(row.surfacesInThePage), row.didNotComeToRest ? '| DID NOT COME TO REST' : '');
  for (const x of row.labels ?? []) console.log('   label', JSON.stringify(x)); }
console.log('errors', JSON.stringify(report.errors));
console.log('failed', JSON.stringify(report.failed));
console.log('stopped', JSON.stringify(report.stopped));
console.log('Surface smoke written to', out);
process.exitCode = report.stopped ? 3 : report.errors.length || report.failed.length ? 1 : 0;
