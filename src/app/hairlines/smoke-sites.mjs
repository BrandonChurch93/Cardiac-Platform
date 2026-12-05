// SURVEY COPY smoke: the hairline layer with the surveyor's five sites, so that a ruling can be made on real places
// and not on made-up ones. Not product evidence and not the judge: no site is in config, and the product draws none.
//
// The sites below are the surveyor's figures as the lead stated them to this script's author (1:00 AM MT, 5 December
// 2026): product camera, heart at rest, in page px, at 1920x1080 and at 390x844. They are written into the scene's own
// drawn events in the page, as they stand, with no fitting: each site is where it was stated to be. A site has no
// travel here (how far the beat carries it is not in the figures), so nothing in this reading is about the beat.
// The labels are added to config in memory, in the build this script makes in the folder it is given; no file in
// config/ is touched. The words are config's own speeds (cases.wren.speeds).
//
// Before anything is read the frame is checked, by rule and not by eye: every site must lie inside the heart's
// envelope as the scene reports it on FI-4 at that size. If one does not, the script stops with exit 3 and reads
// nothing. It also prints each site's place as a share of the envelope at both sizes, to be compared.
//
// Read, for two sets (healthy with channel; all five) at both sizes, the wave held:
// - shown at load: where each label's words stand, the distance from its spot to the nearest edge of its words, which
//   labels have no words in the page, any words or line within a fingertip's radius of another spot;
// - waiting for a press (dwell): each spot's touch target, how it is reached, which targets overlap, which target is
//   on top at each spot's middle; then every spot opened by key in config's order, and the same reading of the words.
//
// The solver's rules for spots (rulings of the lead, 5 December 2026), judged where the sites are spots (waiting for a
// press), after every spot is opened: a fault fails the smoke.
// (i) a spot's own words no nearer to it than half the least touch size (config, layout.minTouchPx);
// (ii) every label's words and line as far from every OTHER spot; where two spots stand nearer to each other than
//      that, the line no nearer to the other spot than its own dot is (PROVISIONAL). Every such pair is printed by
//      screen and size with its distance, as that ruling asks.
// (iii) at a touch size (a coarse first pointer, or a window narrower than the medium breakpoint; both are read in the
//      page and printed) the words that stand below the heart are named. Whether another rail was free is the
//      solver's own test (solver.test.ts); a page cannot say it, so this part is a reading and fails nothing.
// The sites have no travel here, so nothing in this reading is about the beat.
//
// Every size is read with a finger as its first pointer; 1920x1080 once more with a mouse (a fine first pointer), where
// the size is no touch size.
//
// A list for the lead, not a rule fault (the rules do not move a panel row's line): each place where a panel row's
// line passes nearer than the limit to another spot. FIXTURE as to the row's source: no row in config names one, so
// the script names it on the panel row the page highlights, each of the five sites in turn. Read only where the
// layout has panels beside the heart (1920x1080; the surveyor's figures hold no other such size).
//
// Run from the repo root:
//   node src/app/hairlines/smoke-sites.mjs <new folder outside the repo>
// Sizes: both, or those named in HAIRLINE_SMOKE_SIZES (wide,phone).
// Ends with exit 1 on an error, exit 3 where the frame does not fit.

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
const sets = [{name: 'healthy with channel', ids: ['speed-healthy', 'speed-channel']}, {name: 'all five', ids: sites.map(s => s.id)}];
const modes = ['load', 'dwell'];

const round = (n, to = 10) => n === null || n === undefined ? null : Math.round(n * to) / to, wait = ms => new Promise(r => setTimeout(r, ms));
const toBox = (p, b) => Math.hypot(Math.max(b[0] - p[0], 0, p[0] - b[2]), Math.max(b[1] - p[1], 0, p[1] - b[3]));
const toSegment = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], l = d[0] * d[0] + d[1] * d[1], t = l ? Math.min(1, Math.max(0, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l)) : 0; return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t); };
const side = (p, b) => (b[2] < p[0] ? 'left of the spot by ' + round(p[0] - b[2]) : b[0] > p[0] ? 'right of the spot by ' + round(b[0] - p[0]) : 'over the spot\'s column')
  + ', ' + (b[3] < p[1] ? 'above it by ' + round(p[1] - b[3]) : b[1] > p[1] ? 'below it by ' + round(b[1] - p[1]) : 'level with it');

const report = {SURVEY_COPY: 'the five sites as stated by the lead from the surveyor\'s figures, written into the scene\'s drawn events; labels added to config in memory', BUILT: true, NOT_A_PRODUCT_READING: true,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), screen, fromConfig: {max: cfg.layout.hairlines.max, minTouchPx: fingertip, leastFromASpotPx: radius, mediumBreakpoint: cfg.layout.breakpoints.medium}, fit: {}, readings: [], failed: [], errors: [], stopped: null};

/** What the page is made to note, before any of its own code runs: the sites go into each drawn event that has an envelope. */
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

/** The layer's parts and the spots, as the page holds them. */
const read = () => ({
  parts: [...document.querySelectorAll('[data-hairline-part]')].map(el => { const r = el.getBoundingClientRect(), a = n => el.getAttribute(n);
    return {id: a('data-hairline-id'), part: a('data-hairline-part'), kind: a('data-hairline-kind'), state: a('data-hairline-state'), box: [r.left, r.top, r.right, r.bottom], text: el.tagName === 'SPAN' ? el.textContent : null,
      line: el.tagName === 'line' ? [+a('x1'), +a('y1'), +a('x2'), +a('y2')] : null}; }),
  spots: [...document.querySelectorAll('button[data-hairline-spot]')].map(b => { const r = b.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2], top = document.elementFromPoint(c[0], c[1]);
    return {id: b.getAttribute('data-hairline-spot'), box: [r.left, r.top, r.right, r.bottom], middle: c, target: b.style.clipPath !== '' ? 'cut' : 'whole', selected: b.getAttribute('aria-pressed') === 'true',
      onTopAtItsMiddle: top === b ? 'itself' : top?.getAttribute?.('data-hairline-spot') ?? top?.tagName?.toLowerCase() ?? null}; }),
  panels: [...document.querySelectorAll('[data-layout-role]')].filter(e => e.getAttribute('aria-hidden') !== 'true').map(e => { const r = e.getBoundingClientRect(); return {role: e.getAttribute('data-layout-role'), box: [r.left, r.top, r.right, r.bottom]}; }).filter(p => p.box[2] > p.box[0] && p.box[3] > p.box[1]),
  window: [innerWidth, innerHeight], envelope: window.__envelope, notWritten: !!window.__notWritten,
  coarseFirstPointer: matchMedia('(pointer: coarse)').matches,
});

/** The words, the lines and the spots of one reading, against the sites of its set. */
function judge(page, at, ids) {
  const mine = sites.filter(s => ids.includes(s.id)), where = id => at[id];
  const words = page.parts.filter(p => p.part === 'label' && p.kind === 'label'), lines = page.parts.filter(p => p.part === 'line' && p.kind === 'label');
  const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const labels = mine.map(s => {
    const w = words.find(p => p.id === s.id), l = lines.find(p => p.id === s.id), dot = page.parts.find(p => p.part === 'dot' && p.id === s.id), p = where(s.id);
    if (!w) return {site: s.name, words: null, note: 'no words in the page', dotInPage: !!dot};
    return {site: s.name, words: w.text, state: w.state, box: w.box.map(v => round(v)), stands: side(p, w.box), spotToWordsPx: round(toBox(p, w.box)), linePx: l ? round(Math.hypot(l.line[2] - l.line[0], l.line[3] - l.line[1])) : null,
      dotToSitePx: dot ? round(Math.hypot((dot.box[0] + dot.box[2]) / 2 - p[0], (dot.box[1] + dot.box[3]) / 2 - p[1]), 100) : null,
      belowTheHeart: !!page.envelope && w.box[1] >= page.envelope[3],
      offScreen: w.box[0] < 0 || w.box[1] < 0 || w.box[2] > page.window[0] || w.box[3] > page.window[1], onAPanel: page.panels.filter(q => hit(w.box, q.box)).map(q => q.role)};
  });
  const near = [];
  for (const s of mine) for (const o of mine) {
    if (o.id === s.id) continue;
    const w = words.find(p => p.id === s.id), l = lines.find(p => p.id === s.id);
    if (w && toBox(where(o.id), w.box) < radius) near.push({what: 'the words of ' + s.name, nearTheSpotOf: o.name, px: round(toBox(where(o.id), w.box))});
    if (l && toSegment(where(o.id), [l.line[0], l.line[1]], [l.line[2], l.line[3]]) < radius) near.push({what: 'the line of ' + s.name, nearTheSpotOf: o.name, px: round(toSegment(where(o.id), [l.line[0], l.line[1]], [l.line[2], l.line[3]]))});
  }
  const wordsOverWords = [];
  words.forEach((a, i) => words.forEach((b, j) => { if (j > i && hit(a.box, b.box)) wordsOverWords.push([a.id, b.id]); }));
  return {labels, withinAFingertipOfAnotherSpot: near, wordsOverWords, linesInThePage: page.parts.filter(p => p.part === 'line').map(p => p.id)};
}
/** The spots' rules (i) and (ii) on a reading in which every site of the set is a spot. One line of words per fault. */
function faults(page, at, ids) {
  const mine = sites.filter(s => ids.includes(s.id)), out = [];
  const words = page.parts.filter(p => p.part === 'label' && p.kind === 'label'), lines = page.parts.filter(p => p.part === 'line' && p.kind === 'label');
  for (const s of mine) {
    const w = words.find(p => p.id === s.id), l = lines.find(p => p.id === s.id);
    for (const o of mine) {
      const p = at[o.id], own = o.id === s.id;
      if (w && toBox(p, w.box) < radius) out.push('(' + (own ? 'i' : 'ii') + ') the words of ' + s.name + ' are ' + round(toBox(p, w.box)) + ' px from ' + (own ? 'their own spot' : 'the spot of ' + o.name) + ', under ' + radius);
      if (!l || own) continue;
      const apart = Math.hypot(p[0] - at[s.id][0], p[1] - at[s.id][1]), off = toSegment(p, [l.line[0], l.line[1]], [l.line[2], l.line[3]]);
      if (off < Math.min(radius, apart) - 0.05) out.push('(ii) the line of ' + s.name + ' is ' + round(off) + ' px from the spot of ' + o.name + ', under ' + round(Math.min(radius, apart)) + (apart < radius ? ' (the two spots are ' + round(apart) + ' px apart)' : ''));
    }
  }
  return out;
}
/** Every pair of the set's spots nearer to each other than the least distance, with its distance. */
const nearPairs = (at, ids) => { const mine = sites.filter(s => ids.includes(s.id)), out = [];
  mine.forEach((a, i) => mine.forEach((b, j) => { const d = Math.hypot(at[a.id][0] - at[b.id][0], at[a.id][1] - at[b.id][1]); if (j > i && d < radius) out.push({sites: a.name + ' and ' + b.name, betweenPx: round(d)}); }));
  return out; };
function targets(page, at, ids) {
  const mine = sites.filter(s => ids.includes(s.id));
  const spots = mine.map(s => { const b = page.spots.find(x => x.id === s.id); return b ? {site: s.name, box: b.box.map(v => round(v)), widthPx: round(b.box[2] - b.box[0]), heightPx: round(b.box[3] - b.box[1]), target: b.target, onTopAtItsMiddle: b.onTopAtItsMiddle === 'itself' ? 'itself' : sites.find(x => x.id === b.onTopAtItsMiddle)?.name ?? b.onTopAtItsMiddle, middleToSitePx: round(Math.hypot(b.middle[0] - at[s.id][0], b.middle[1] - at[s.id][1]), 100)} : {site: s.name, spot: null, note: 'no spot in the page'}; });
  const pairs = [];
  mine.forEach((a, i) => mine.forEach((b, j) => { if (j <= i) return; const d = Math.hypot(at[a.id][0] - at[b.id][0], at[a.id][1] - at[b.id][1]), A = page.spots.find(x => x.id === a.id), B = page.spots.find(x => x.id === b.id);
    const boxes = !!A && !!B && A.box[0] < B.box[2] && B.box[0] < A.box[2] && A.box[1] < B.box[3] && B.box[1] < A.box[3];
    pairs.push({sites: a.name + ' and ' + b.name, betweenPx: round(d), circlesOfAFingertipOverlap: d < fingertip, targetBoxesOverlapInThePage: boxes, closerThanAFingertipsRadius: d < radius}); }));
  return {spots, pairs: pairs.filter(p => p.circlesOfAFingertipOverlap || p.targetBoxesOverlapInThePage), pairsRead: pairs.length, leastBetweenPx: Math.min(...pairs.map(p => p.betweenPx))};
}

const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const servers = [];
try {
  for (const set of sets) for (const mode of modes) {
    const folder = join(out, (set.ids.length === 2 ? 'two' : 'five') + '-' + mode), dist = join(folder, 'dist');
    mkdirSync(folder);
    const labels = {[screen]: sites.filter(s => set.ids.includes(s.id)).map(s => ({id: s.id, anchor: s.id, value: s.value, ...(mode === 'dwell' ? {show: 'dwell'} : {})}))};
    await buildInto(folder, {logLevel: 'error', plugins: [{name: 'survey-copy-labels', enforce: 'pre', transform(code, id) {
      if (!id.split('?')[0].endsWith('/config/showcase.json')) return null;
      const c = JSON.parse(code); c.layout.hairlines.labels = labels; return JSON.stringify(c);
    }}]});
    // buildInto runs the build line of package.json step by step and stops at the first step that fails: past this line every step has exited 0.
    const built = {command: buildSteps().map(s => s.step).join(' && '), by: 'buildInto of src/app/smoke-build.mjs', bundle: 'the bundle into the run folder\'s dist, with this smoke\'s labels added to config in memory', exit: 0};
    console.log('build |', built.command, '| by', built.by, '|', built.bundle, '| exit', built.exit);
    (report.built ??= []).push({folder: (set.ids.length === 2 ? 'two' : 'five') + '-' + mode, ...built});
    const server = await preview({logLevel: 'error', build: {outDir: dist}, preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
    servers.push(server);
    for (const [name, size] of Object.entries(cfg.layout.sizes)) {
      if (!wanted.includes(name) || !(name in sites[0])) continue;
      const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
      const at = Object.fromEntries(sites.map(s => [s.id, s[name]]));
      // Every size with a finger as its first pointer; the wide size once more with a mouse (a fine first pointer), where
      // the size is no touch size and rule (iii) asks nothing.
      for (const pointer of name === 'wide' ? ['coarse', 'fine'] : ['coarse']) {
      const row = {set: set.name, shown: mode, size: name, viewport: [width, height], firstPointer: pointer};
      report.readings.push(row);
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: pointer === 'coarse', isMobile: width < 1000});
      try {
        await context.addInitScript(inPage);
        const page = await context.newPage();
        page.on('pageerror', e => report.errors.push([set.name, mode, name, pointer + ' pointer'].join(', ') + ': ' + e.message));
        await page.goto(base + path(screen));
        await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 60000});
        await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
        row.waveHeld = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Pause wave"]'); if (!b) return false; b.click(); return true; });
        const ask = () => page.evaluate(() => document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:picture')));
        // The frame, before any site is written: the envelope the scene reports, and each site against it.
        await ask();
        await page.waitForFunction(() => !!window.__envelope, null, {timeout: 60000});
        const envelope = await page.evaluate(() => window.__envelope), [l, t, r, b] = envelope;
        const fit = sites.map(s => ({site: s.name, at: s[name], inside: s[name][0] >= l && s[name][0] <= r && s[name][1] >= t && s[name][1] <= b, shareOfTheEnvelope: [round((s[name][0] - l) / (r - l), 1000), round((s[name][1] - t) / (b - t), 1000)]}));
        report.fit[name] ??= {envelope: envelope.map(v => round(v)), sites: fit};
        row.envelope = envelope.map(v => round(v));
        if (fit.some(f => !f.inside)) { report.stopped = name + ': a site lies outside the heart\'s envelope; nothing is read. Ask the surveyor.'; throw Error(report.stopped); }
        await page.evaluate(list => { window.__sites = list; }, sites.filter(s => set.ids.includes(s.id)).map(s => [s.id, ...s[name]]));
        // At rest: the layer has been sent four more pictures (a held page draws one only when asked), and every part it has in the page reads held.
        const settle = async () => {
          await page.evaluate(() => { window.__from = window.__drawn; });
          await page.waitForFunction(() => { document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:picture'));
            return window.__drawn - window.__from >= 4 && [...document.querySelectorAll('[data-hairline-part]')].every(p => p.getAttribute('data-hairline-state') === 'held'); }, null, {timeout: 60000, polling: 250}).catch(() => { row.didNotComeToRest = true; });
          await wait(300); };
        if (mode === 'load') {
          await settle();
          const seen = await page.evaluate(read);
          if (seen.notWritten) throw Error('the sites could not be written into the drawn event');
          row.panels = seen.panels.map(p => p.role);
          Object.assign(row, judge(seen, at, set.ids));
        } else {
          await settle();
          const seen = await page.evaluate(read);
          if (seen.notWritten) throw Error('the sites could not be written into the drawn event');
          row.beforeAnyPress = {...targets(seen, at, set.ids), wordsInThePage: seen.parts.filter(p => p.part === 'label').map(p => p.id)};
          // Every spot opened by key, in config's order.
          row.openedByKey = [];
          for (const id of set.ids) {
            const opened = await page.evaluate(id => { const b = document.querySelector('button[data-hairline-spot="' + id + '"]'); if (!b) return false; b.focus(); b.click(); return true; }, id);
            await settle();
            const now = await page.evaluate(read);
            row.openedByKey.push({site: sites.find(s => s.id === id).name, spotInThePage: opened, selected: now.spots.filter(s => s.selected).map(s => sites.find(x => x.id === s.id)?.name), wordsInThePage: now.parts.filter(p => p.part === 'label' && p.kind === 'label').map(p => sites.find(x => x.id === p.id)?.name)});
          }
          const after = await page.evaluate(read);
          row.afterAllAreOpened = {...judge(after, at, set.ids), targets: targets(after, at, set.ids)};
          // The solver's rules for spots, where every site of the set is a spot.
          row.touchSize = {coarseFirstPointer: after.coarseFirstPointer, narrowerThanTheMediumBreakpoint: after.window[0] < cfg.layout.breakpoints.medium};
          row.spotPairsNearerThanTheLeast = nearPairs(at, set.ids).map(p => ({screen, size: name + ' ' + width + 'x' + height, ...p}));
          row.spotRuleFaults = faults(after, at, set.ids);
          for (const x of row.spotRuleFaults) report.failed.push([set.name, mode, name, pointer + ' pointer'].join(', ') + ': ' + x);
          row.wordsBelowTheHeart = row.afterAllAreOpened.labels.filter(x => x.belowTheHeart).map(x => x.site);
          // A panel row's line against the other spots. A list for the lead, not a rule fault: the rules do not move a row's line.
          // FIXTURE as to the row's source: no row in config names one, so the script names it, each site of the set in turn,
          // on the panel row the page highlights. Only where the layout has panels beside the heart, and once per size.
          if (pointer === 'coarse' && set.ids.length === sites.length && await page.evaluate(q => matchMedia(q).matches, '(min-width:' + cfg.layout.breakpoints.medium + 'px)')) {
            row.rowLinesNearASpot = [];
            for (const id of set.ids) {
              const named = await page.evaluate(id => { const el = document.querySelector('[data-layout-role] [data-highlight="true"]'); if (!el) return null; el.setAttribute('data-hairline-source', id);
                return {row: el.textContent.trim().replace(/\s+/g, ' ').slice(0, 60), panel: el.closest('[data-layout-role]').getAttribute('data-layout-role')}; }, id);
              const source = sites.find(s => s.id === id).name;
              if (!named) { row.rowLinesNearASpot.push({rowsSource: source, note: 'no highlighted panel row in the page'}); break; }
              await settle();
              const seen = await page.evaluate(read), l = seen.parts.find(p => p.part === 'line' && p.kind === 'source');
              const entry = {FIXTURE: 'the row\'s source', rowsSource: source, row: named.row, panel: named.panel, line: l ? l.line.map(v => round(v)) : null, passes: []};
              if (l) for (const o of sites) { if (o.id === id) continue;
                const off = toSegment(at[o.id], [l.line[0], l.line[1]], [l.line[2], l.line[3]]), apart = Math.hypot(at[o.id][0] - at[id][0], at[o.id][1] - at[id][1]), limit = Math.min(radius, apart);
                if (!entry.nearest || off < entry.nearest.px) entry.nearest = {spotOf: o.name, px: round(off)};
                if (off < limit - 0.05) entry.passes.push({nearTheSpotOf: o.name, px: round(off), limitPx: round(limit)}); }
              else entry.note = 'the layer drew no line for this row';
              row.rowLinesNearASpot.push(entry);
              await page.evaluate(() => document.querySelector('[data-hairline-source]')?.removeAttribute('data-hairline-source'));
              await settle();
            }
          }
        }
        await page.screenshot({path: join(out, name + '-SURVEY-COPY-' + (set.ids.length === 2 ? 'two' : 'five') + '-' + mode + (pointer === 'fine' ? '-fine-pointer' : '') + '.png')});
      } catch (e) { report.errors.push([set.name, mode, name, pointer + ' pointer'].join(', ') + ': ' + e.message); }
      finally { await context.close(); }
      if (report.stopped) break;
      }
      if (report.stopped) break;
    }
    if (report.stopped) break;
  }
} finally {
  await browser.close();
  for (const s of servers) await new Promise(r => s.httpServer.close(r));
}
writeFileSync(join(out, 'SURVEY-COPY-sites-report.json'), JSON.stringify(report, null, 1));
console.log('SURVEY COPY, BUILT at', report.commit.slice(0, 7), '(not a product reading)');
console.log('fit', JSON.stringify(report.fit));
for (const r of report.readings) console.log('  ', JSON.stringify(r));
for (const r of report.readings) if (r.spotPairsNearerThanTheLeast) {
  for (const p of r.spotPairsNearerThanTheLeast) console.log('spots nearer than', radius, 'px |', p.screen, '|', p.size, '|', p.sites, '|', p.betweenPx, 'px | set:', r.set);
  if (!r.spotPairsNearerThanTheLeast.length) console.log('spots nearer than', radius, 'px |', screen, '|', r.size, '| none | set:', r.set);
  console.log('touch size |', screen, '|', r.size, '| first pointer asked for:', r.firstPointer, '|', JSON.stringify(r.touchSize), '| words below the heart:', JSON.stringify(r.wordsBelowTheHeart), '| set:', r.set);
}
// The list for the lead: each place where a panel row's line passes nearer than the limit to another spot. Not a rule fault.
for (const r of report.readings) for (const e of r.rowLinesNearASpot ?? []) {
  const head = ['row line near a spot (a list, not a fault; FIXTURE as to the row\'s source)', screen, r.size + ' ' + r.viewport.join('x'), 'the row\'s source: ' + e.rowsSource].join(' | ');
  if (!e.line) console.log(head, '|', e.note);
  else if (!e.passes.length) console.log(head, '| none | nearest: the spot of', e.nearest?.spotOf, 'at', e.nearest?.px, 'px | line', JSON.stringify(e.line));
  else for (const p of e.passes) console.log(head, '| passes', p.px, 'px from the spot of', p.nearTheSpotOf, '| limit', p.limitPx, '| line', JSON.stringify(e.line));
}
console.log('failed', JSON.stringify(report.failed));
console.log('errors', JSON.stringify(report.errors));
console.log('stopped', JSON.stringify(report.stopped));
console.log('Sites smoke written to', out);
process.exitCode = report.stopped ? 3 : report.errors.length || report.failed.length ? 1 : 0;
