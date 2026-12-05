// SURVEY COPY smoke for crowded spots: does a finger's press go to the spot whose centre is nearest?
// Not product evidence and not the judge. Config now lists the five sites by id (sites.list) and a panel row names one
// of them (speed-channel-entrance); the places here are still the survey's copy, written by this script, and the labels
// are added in memory.
//
// The sites are the surveyor's five as the lead stated them (1:00 AM MT, 5 December 2026: product camera, heart at
// rest, page px), written into the scene's own drawn events as in smoke-sites.mjs, with no fitting and no travel. The
// labels wait for a press ("show": "dwell"), added to config in memory in the build this script makes; no file in
// config/ is touched. The press, its end and the spot it names are the scene's own (BUILT, not the development server).
//
// Read at each size, the wave held, on one page:
// - every site accounted for (the lead, 1:59 PM MT, 5 December 2026): by a spot, or by a panel row's line that holds
//   it. Where a row names a site and the band draws rows' lines the layer offers no spot there, so the smoke asserts,
//   from what the page gives, that the row's line is in the page, at rest, and that its site end stands within 0.5 px
//   (the layout check's own) of the site. A site with neither fails; so does a spot where a row's line holds the site.
//   A tap and the Tab key are judged against the spots the page offers: where the row's line holds a site, one fewer;
// - each spot's target: whole or cut, and what is on top at its middle;
// - a finger's tap at each spot's middle, and at two points between each pair of spots nearer than a fingertip is wide
//   (three tenths and seven tenths of the way): the spot whose centre is nearest by the figures, the spot the scene's
//   press names, how the press ended, and the spot whose selection changed;
// - the keyboard: Tab to each spot in turn; for a cut spot, where the outline's own piece stands, how wide it is, and
//   whether its outline is the one the spot itself has.
//
// What this cannot show: a real finger (these touches are a point with no area), a beating heart, a real spot.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-nearest.mjs <new folder outside the repo>
// Sizes: both, or those named in HAIRLINE_SMOKE_SIZES (wide,phone).
// Ends with exit 1 on an error, where a press went to a spot that is not the nearest, or where a site is accounted for
// neither by a spot nor by a row's line; exit 3 where the frame does not fit.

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
const fingertip = cfg.layout.minTouchPx, radius = fingertip / 2;
const wanted = (process.env.HAIRLINE_SMOKE_SIZES ?? 'wide,phone').split(',');
const screen = 'FI-4';

// SURVEY COPY. In config's order here: the order the lead listed them in.
const sites = [
  {name: 'healthy', id: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle', wide: [1104.0, 756.6], phone: [256.9, 437.4]},
  {name: 'channel', id: 'speed-channel', value: 'cases.wren.speeds.channel1', wide: [1197.0, 553.4], phone: [296.9, 350.0]},
  {name: 'entrance', id: 'speed-channel-entrance', value: 'cases.wren.speeds.channel1Entrance', wide: [1182.4, 661.2], phone: [290.7, 396.4]},
  {name: 'channel 2', id: 'speed-channel-2', value: 'cases.wren.speeds.channel2', wide: [1123.7, 602.0], phone: [265.4, 370.9]},
  {name: 'channel 3', id: 'speed-channel-3', value: 'cases.wren.speeds.channel3', wide: [1218.3, 520.5], phone: [306.1, 335.9]},
];
const nameOf = id => sites.find(s => s.id === id)?.name ?? id ?? null;
const round = (n, to = 10) => n === null || n === undefined ? null : Math.round(n * to) / to, wait = ms => new Promise(r => setTimeout(r, ms));
const report = {SURVEY_COPY: 'the five sites as stated by the lead from the surveyor\'s figures, written into the scene\'s drawn events; dwell labels added to config in memory', BUILT: true, NOT_A_PRODUCT_READING: true,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), screen, fromConfig: {minTouchPx: fingertip}, sizes: {}, errors: [], failed: [], stopped: null};

const inPage = () => {
  window.__sites = null; window.__envelope = null; window.__drawn = 0; window.__press = [];
  window.addEventListener('priorbeat:drawn', e => {
    const d = e.detail;
    if (!d || !Array.isArray(d.envelope)) return;
    window.__envelope = d.envelope; window.__drawn++;
    if (!window.__sites) return;
    const made = window.__sites.map(([id, x, y]) => ({id, screen: [x, y], rest: [x, y], travel: 0, depth: 0, facing: true}));
    try { d.anchors = made; d.SURVEY_COPY = 'the sites'; } catch { /* read below */ }
    if (d.anchors !== made) window.__notWritten = true;
  }, true);
  for (const type of ['priorbeat:press', 'priorbeat:press-end']) window.addEventListener(type, e => { window.__press.push({type: type.replace('priorbeat:', ''), why: e.detail?.why ?? null, spot: e.detail?.spot ?? null}); }, true);
};
const spotsNow = () => [...document.querySelectorAll('button[data-hairline-spot]')].map(b => { const r = b.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2], top = document.elementFromPoint(c[0], c[1]);
  return {id: b.getAttribute('data-hairline-spot'), middle: c, target: b.style.clipPath !== '' ? 'cut' : 'whole', corners: b.style.clipPath ? b.style.clipPath.split(',').length : 0, selected: b.getAttribute('aria-pressed') === 'true',
    onTopAtItsMiddle: top === b ? 'itself' : top?.getAttribute?.('data-hairline-spot') ?? top?.tagName?.toLowerCase() ?? null}; });
// The lines panel rows draw to their sources, as the page gives them: each carries its site's id, and its first end stands on the site (the layer's own px, put into the window's by the layer's box).
const rowsLines = () => { const layer = document.querySelector('[data-hairline-layer]').getBoundingClientRect();
  return [...document.querySelectorAll('[data-hairline-layer] line[data-hairline-part="line"][data-hairline-kind="source"]')].map(l => ({id: (l.getAttribute('data-hairline-id') ?? '').replace(/^source:/, ''), state: l.getAttribute('data-hairline-state'),
    siteEnd: [Number(l.getAttribute('x1')) + layer.left, Number(l.getAttribute('y1')) + layer.top]})); };

const dist = join(out, 'dist');
await buildInto(out, {logLevel: 'error', plugins: [{name: 'survey-copy-labels', enforce: 'pre', transform(code, id) {
  if (!id.split('?')[0].endsWith('/config/showcase.json')) return null;
  const c = JSON.parse(code); c.layout.hairlines.labels = {[screen]: sites.map(s => ({id: s.id, anchor: s.id, value: s.value, show: 'dwell'}))}; return JSON.stringify(c);
}}]});
// buildInto runs the build line of package.json step by step and stops at the first step that fails: past this line every step has exited 0.
const built = {command: buildSteps().map(s => s.step).join(' && '), by: 'buildInto of src/app/smoke-build.mjs', bundle: 'the bundle into the run folder\'s dist, with this smoke\'s labels added to config in memory', exit: 0};
console.log('build |', built.command, '| by', built.by, '|', built.bundle, '| exit', built.exit);
report.built = built;
const server = await preview({logLevel: 'error', build: {outDir: dist}, preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!wanted.includes(name) || !(name in sites[0])) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    const row = report.sizes[name] = {viewport: [width, height]};
    const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: true, isMobile: width < 1000});
    try {
      await context.addInitScript(inPage);
      const page = await context.newPage(), cdp = await context.newCDPSession(page);
      page.on('pageerror', e => report.errors.push(name + ': ' + e.message));
      await page.goto(base + path(screen));
      await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 60000});
      await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
      row.waveHeld = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Pause wave"]'); if (!b) return false; b.click(); return true; });
      const ask = () => page.evaluate(() => document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:picture')));
      await ask();
      await page.waitForFunction(() => !!window.__envelope, null, {timeout: 60000});
      const [l, t, r, b] = await page.evaluate(() => window.__envelope);
      if (sites.some(s => !(s[name][0] >= l && s[name][0] <= r && s[name][1] >= t && s[name][1] <= b))) { report.stopped = name + ': a site lies outside the heart\'s envelope; nothing is read. Ask the surveyor.'; throw Error(report.stopped); }
      await page.evaluate(list => { window.__sites = list; }, sites.map(s => [s.id, ...s[name]]));
      // A held page draws a picture only when asked: four more, and every part the layer has in the page at rest.
      const settle = async () => {
        await page.evaluate(() => { window.__from = window.__drawn; });
        await page.waitForFunction(() => { document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:picture'));
          return window.__drawn - window.__from >= 4 && [...document.querySelectorAll('[data-hairline-part]')].every(p => ['held', null].includes(p.getAttribute('data-hairline-state'))); }, null, {timeout: 60000, polling: 250}).catch(() => { row.didNotComeToRest = true; });
        await wait(300); };
      await settle();
      const before = await page.evaluate(spotsNow);
      if (await page.evaluate(() => !!window.__notWritten)) throw Error('the sites could not be written into the drawn event');
      row.spots = before.map(s => ({site: nameOf(s.id), target: s.target, corners: s.corners, middleToSitePx: round(Math.hypot(s.middle[0] - sites.find(x => x.id === s.id)[name][0], s.middle[1] - sites.find(x => x.id === s.id)[name][1]), 100), onTopAtItsMiddle: s.onTopAtItsMiddle === 'itself' ? 'itself' : nameOf(s.onTopAtItsMiddle)}));
      // Every site is accounted for: by a spot, or by a row's line that holds it. Neither: a failure. Both: a failure (no spot is offered where a row's line holds the dot's place).
      const lines = await page.evaluate(rowsLines), offered = sites.filter(s => before.some(b => b.id === s.id));
      row.heldByARowsLine = [];
      for (const s of sites) { const spot = offered.includes(s), line = lines.find(l => l.id === s.id), off = line ? Math.hypot(line.siteEnd[0] - s[name][0], line.siteEnd[1] - s[name][1]) : null;
        if (line) row.heldByARowsLine.push({site: s.name, state: line.state, siteEndToTheSitePx: round(off, 100), aSpotToo: spot});
        if (!spot && !line) report.failed.push(name + ', ' + s.name + ': neither a spot nor a row\'s line is in the page for it');
        else if (spot && line) report.failed.push(name + ', ' + s.name + ': a spot is offered where a row\'s line holds the site');
        else if (line && (line.state !== 'held' || !(off <= 0.5))) report.failed.push(name + ', ' + s.name + ': the row\'s line for it reads ' + line.state + ' and its site end stands ' + round(off, 100) + ' px from the site; held and within 0.5 px are wanted'); }
      row.spotsWanted = sites.length - row.heldByARowsLine.length;
      if (!offered.length) throw Error('no spot is in the page');
      // Where the finger comes down: each middle, then two points between each crowded pair.
      const points = sites.map(s => ({what: 'the middle of ' + s.name, at: s[name]}));
      sites.forEach((a, i) => sites.forEach((c, j) => { if (j <= i) return; const d = Math.hypot(a[name][0] - c[name][0], a[name][1] - c[name][1]); if (d >= fingertip) return;
        for (const share of [0.3, 0.7]) points.push({what: round(share * 10, 1) + ' tenths of the way from ' + a.name + ' to ' + c.name + ' (' + round(d) + ' px apart)', at: [a[name][0] + (c[name][0] - a[name][0]) * share, a[name][1] + (c[name][1] - a[name][1]) * share]}); }));
      row.pairsNearerThanAFingertipIsWide = (points.length - sites.length) / 2;
      row.taps = [];
      for (const point of points) {
        const [x, y] = point.at, far = offered.map(s => Math.hypot(s[name][0] - x, s[name][1] - y)), least = Math.min(...far), nearest = offered[far.indexOf(least)];
        const next = [...far].sort((a, c) => a - c)[1];
        const was = await page.evaluate(() => ({press: window.__press.length, selected: [...document.querySelectorAll('button[data-hairline-spot][aria-pressed="true"]')].map(b => b.getAttribute('data-hairline-spot'))}));
        const touch = (type, px, py) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: px, y: py, id: 1, radiusX: 1, radiusY: 1, force: 1}]});
        await touch('touchStart', x, y); await wait(60); await touch('touchEnd', 0, 0);
        await settle();
        const now = await page.evaluate(m => ({press: window.__press.slice(m), selected: [...document.querySelectorAll('button[data-hairline-spot][aria-pressed="true"]')].map(b => b.getAttribute('data-hairline-spot'))}), was.press);
        const changed = sites.filter(s => was.selected.includes(s.id) !== now.selected.includes(s.id)).map(s => s.name);
        const pressed = now.press.find(p => p.type === 'press')?.spot ?? null, tap = {finger: point.what, at: point.at.map(v => round(v)), nearestCentre: nearest.name, itsCentrePx: round(least), theNextCentrePx: round(next),
          sceneSaysPressed: nameOf(pressed), endedAs: now.press.filter(p => p.type === 'press-end').map(p => p.why), selectionChanged: changed};
        row.taps.push(tap);
        if (least <= radius && pressed !== nearest.id) report.failed.push(name + ', ' + point.what + ': the press went to ' + nameOf(pressed) + ', the nearest centre is ' + nearest.name);
        if (least <= radius && (changed.length !== 1 || changed[0] !== nearest.name)) report.failed.push(name + ', ' + point.what + ': the selection that changed is ' + JSON.stringify(changed) + ', the nearest centre is ' + nearest.name);
      }
      // The keyboard: Tab to each spot in turn, in the page's order.
      row.byKeyboard = [];
      await page.evaluate(() => { document.activeElement?.blur?.(); });
      const reached = [];
      for (let i = 0; i < 400 && reached.length < offered.length; i++) {
        await page.keyboard.press('Tab');
        const on = await page.evaluate(() => { const a = document.activeElement, id = a?.getAttribute?.('data-hairline-spot') ?? null; if (!id) return null;
          const r = a.getBoundingClientRect(), ring = [...document.querySelectorAll('[data-hairline-layer] i[aria-hidden="true"]')].find(el => getComputedStyle(el).display !== 'none'), q = ring?.getBoundingClientRect(), st = ring ? getComputedStyle(ring) : null;
          const own = getComputedStyle(a);
          return {id, focusVisible: a.matches(':focus-visible'), target: a.style.clipPath !== '' ? 'cut' : 'whole', middle: [r.left + r.width / 2, r.top + r.height / 2], ownOutline: [own.outlineStyle, own.outlineWidth, own.outlineColor, 'offset ' + own.outlineOffset].join(' '),
            piece: ring ? {middle: [q.left + q.width / 2, q.top + q.height / 2], widthPx: q.width, heightPx: q.height, outline: [st.outlineStyle, st.outlineWidth, st.outlineColor, 'offset ' + st.outlineOffset].join(' '), takesThePointer: st.pointerEvents !== 'none'} : null}; });
        if (!on || reached.includes(on.id)) continue;
        reached.push(on.id);
        row.byKeyboard.push({site: nameOf(on.id), focusVisible: on.focusVisible, target: on.target, ownOutline: on.ownOutline, outlinePiece: on.piece ? {fromTheSpotsMiddlePx: round(Math.hypot(on.piece.middle[0] - on.middle[0], on.piece.middle[1] - on.middle[1]), 100), widthPx: round(on.piece.widthPx), heightPx: round(on.piece.heightPx), outline: on.piece.outline, takesThePointer: on.piece.takesThePointer} : null});
        if (on.target === 'cut' && on.focusVisible && !on.piece) report.failed.push(name + ', ' + nameOf(on.id) + ': a cut spot focused by key has no outline piece in the page');
        if (on.piece && on.piece.outline !== on.ownOutline) report.failed.push(name + ', ' + nameOf(on.id) + ': the outline piece reads ' + on.piece.outline + ', the spot\'s own outline reads ' + on.ownOutline);
        if (on.target === 'whole' && on.piece) report.failed.push(name + ', ' + nameOf(on.id) + ': a whole spot has an outline piece');
        if (on.id === 'speed-channel-3') await page.screenshot({path: join(out, name + '-SURVEY-COPY-channel-3-focused-by-key.png')});
      }
      if (reached.length < offered.length) report.failed.push(name + ': the Tab key reached ' + reached.length + ' of ' + offered.length + ' spots');
      await page.screenshot({path: join(out, name + '-SURVEY-COPY-nearest.png')});
    } catch (e) { report.errors.push(name + ': ' + String(e?.stack ?? e).slice(0, 400)); }
    finally { await context.close(); }
    if (report.stopped) break;
  }
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
writeFileSync(join(out, 'SURVEY-COPY-nearest-report.json'), JSON.stringify(report, null, 1));
console.log('SURVEY COPY, BUILT at', report.commit.slice(0, 7), '(not a product reading)');
for (const [name, row] of Object.entries(report.sizes)) { console.log('==', name, row.viewport.join('x'), '| wave held', row.waveHeld, '| crowded pairs', row.pairsNearerThanAFingertipIsWide, '| spots wanted', row.spotsWanted ?? null, 'in the page', row.spots?.length ?? null, row.didNotComeToRest ? '| DID NOT COME TO REST' : '');
  for (const h of row.heldByARowsLine ?? []) console.log('   held by a row\'s line', JSON.stringify(h));
  for (const s of row.spots ?? []) console.log('   spot', JSON.stringify(s)); for (const t of row.taps ?? []) console.log('   tap', JSON.stringify(t)); for (const k of row.byKeyboard ?? []) console.log('   key', JSON.stringify(k)); }
console.log('errors', JSON.stringify(report.errors));
console.log('failed', JSON.stringify(report.failed));
console.log('stopped', JSON.stringify(report.stopped));
console.log('Nearest smoke written to', out);
process.exitCode = report.stopped ? 3 : report.errors.length || report.failed.length ? 1 : 0;
