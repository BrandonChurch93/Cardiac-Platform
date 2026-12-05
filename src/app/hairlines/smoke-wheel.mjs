// FIXTURE smoke for the wheel over a spot: does the heart zoom by the same factor as under a wheel over its canvas?
// Not product evidence as to the spot and not the judge.
//
// FIXTURE: the spot. The frame and its anchors are made up, and a "show": "dwell" label is added to the config in
// memory (no file in config/ is touched), because the product has no spot of its own yet.
// REAL: the wheel, the zoom and the heart's size. The zoom is the scene's own code in a build of this checkout (BUILT,
// not the development server); the heart's size is read from the envelope in the scene's own drawn events.
//
// Two cases, each on a freshly loaded page with the wave held, at the wide and the phone size:
//   over the canvas: the wheel at a point of the heart where no spot is;
//   over the spot:   the wheel at the spot's middle.
// In each: two wheels away (the heart larger), then two back, one notch each; after each wheel the envelope's width and
// height over what they were before the first. Read too: what was on top where the wheel was, the wheel events the
// page was handed (the browser's own, and the copy the layer hands the canvas), whether the wheel was taken, and how
// far the page scrolled. The factor the scene's own numbers give for one notch is printed beside.
//
// What this cannot show: a real wheel or trackpad (these are sent by the browser's test channel), or a real spot.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-wheel.mjs <new folder outside the repo>
// Sizes: wide and phone, or those named in HAIRLINE_SMOKE_SIZES (wide,medium,tablet,phone).
// Ends with exit 1 on an error, or where the factors over the spot and over the canvas differ by more than 0.001.

import {createServer, preview} from 'vite';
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
// The scene's own numbers, imported by name (a plain node script cannot import a .ts file, so the repo's build tool loads them).
const reader = await createServer({logLevel: 'error', configFile: false, appType: 'custom', server: {middlewareMode: true, hmr: false, ws: false, watch: null}, optimizeDeps: {noDiscovery: true}});
const zoomOf = await reader.ssrLoadModule('/src/core/heart-zoom.ts');
await reader.close();
if (typeof zoomOf.zoomAfterWheel !== 'function') throw Error('the scene does not export the names this smoke reads: ' + JSON.stringify(Object.keys(zoomOf)));
const wanted = (process.env.HAIRLINE_SMOKE_SIZES ?? 'wide,phone').split(',');
const notch = 40, wheels = [-notch, -notch, notch, notch];

const spot = 'speed-channel-entrance';
const fixtureLabels = {'FI-4': [
  {id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'},
  {id: spot, anchor: spot, value: 'cases.wren.speeds.channel1Entrance', show: 'dwell'},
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
const round = (n, to = 10000) => n === null || n === undefined ? null : Math.round(n * to) / to, wait = ms => new Promise(r => setTimeout(r, ms));
const report = {FIXTURE: 'the spot (made-up frame, made-up anchors, a dwell label added to config in memory)', REAL: 'the wheel, the zoom and the heart\'s envelope (the scene\'s code)', BUILT: true,
  commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(),
  fromTheScene: {notchPx: notch, zoomAfterOneNotchFromRest: round(zoomOf.zoomAfterWheel(1, {deltaY: -notch, deltaMode: 0})), afterTwo: round(zoomOf.zoomAfterWheel(zoomOf.zoomAfterWheel(1, {deltaY: -notch, deltaMode: 0}), {deltaY: -notch, deltaMode: 0})), nearest: round(zoomOf.ZOOM_NEAREST)},
  sizes: {}, errors: [], failed: []};

const frameFor = (slot, index) => {
  const h = Math.min(slot.height * 0.62, slot.width * 0.7), w = h * 0.86, cx = slot.left + slot.width / 2, cy = slot.top + slot.height / 2;
  const envelope = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], on = (u, v) => [envelope[0] + w * u, envelope[1] + h * v];
  const anchors = [['speed-healthy', on(0.34, 0.40)], [spot, on(0.5, 0.62)]].map(([id, rest]) => ({id, rest, screen: rest, travel: 0, facing: true, depth: 0, scenePoint: [0, 0, 0]}));
  return {FIXTURE: true, frame: {index, timeMs: index * 1000 / 60}, pictureMs: index * 1000 / 60, envelope, anchors, at: {canvas: on(0.5, 0.25), spot: on(0.5, 0.62)}};
};

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!wanted.includes(name)) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    const row = report.sizes[name] = {viewport: [width, height], cases: []};
    for (const over of ['canvas', 'spot']) {
      const line = {over: 'the ' + over};
      row.cases.push(line);
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: true, isMobile: width < 1000});
      try {
        // The scene's own frames are kept from the layer (a fixture run answers only its made-up frames), and their envelope is noted first.
        await context.addInitScript(() => { window.__real = null; window.__realCount = 0; window.__wheels = [];
          window.addEventListener('priorbeat:drawn', e => { if (e.detail?.FIXTURE) return; if (Array.isArray(e.detail?.envelope)) { window.__real = e.detail.envelope.slice(0, 4); window.__realCount++; } e.stopImmediatePropagation(); }, true);
          const what = t => t?.closest?.('button[data-hairline-spot]') ? 'spot' : t?.tagName === 'CANVAS' ? 'canvas' : (t?.tagName ?? '').toLowerCase();
          // At the window, after every other listener: what each wheel was, where, and whether it was taken.
          window.addEventListener('wheel', e => { window.__wheels.push({on: what(e.target), fromTheBrowser: e.isTrusted, deltaY: e.deltaY, deltaMode: e.deltaMode, at: [e.clientX, e.clientY], taken: e.defaultPrevented}); }, {passive: true}); });
        const page = await context.newPage();
        page.on('pageerror', e => report.errors.push(name + ', over the ' + over + ': ' + e.message));
        await page.goto(base + path('FI-4'));
        await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 30000});
        await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
        const slot = await page.evaluate(() => { const r = document.getElementById('priorbeat-heart').getBoundingClientRect(); return {left: r.left, top: r.top, width: r.width, height: r.height}; });
        let index = 0;
        const run = n => { const frames = Array.from({length: n}, () => frameFor(slot, index++)); return page.evaluate(frames => { const heart = document.getElementById('priorbeat-heart'); for (const f of frames) heart.dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: f})); }, frames); };
        await run(60);
        // The wave is held so that the heart's size changes only by the zoom, not by the beat.
        line.waveHeld = await page.evaluate(() => { const b = document.querySelector('button[aria-label="Pause wave"]'); if (!b) return false; b.click(); return true; });
        // On this machine the scene works its envelope out over several pictures: it is asked for pictures until one carries it.
        const ask = () => page.evaluate(() => document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:picture')));
        await ask();
        await page.waitForFunction(() => !!window.__real, null, {timeout: 60000});
        await wait(1500);
        const [x, y] = frameFor(slot, 0).at[over];
        line.at = [round(x, 10), round(y, 10)];
        line.onTopThere = await page.evaluate(([x, y]) => { const t = document.elementFromPoint(x, y); return t?.closest?.('button[data-hairline-spot]') ? 'spot ' + t.closest('button[data-hairline-spot]').getAttribute('data-hairline-spot') : t?.tagName === 'CANVAS' ? 'canvas' : (t?.tagName ?? '').toLowerCase(); }, [x, y]);
        if (!line.onTopThere.startsWith(over)) { line.error = 'what is on top there is not the ' + over; report.errors.push(name + ', over the ' + over + ': ' + line.error); continue; }
        const real = () => page.evaluate(() => ({envelope: window.__real, count: window.__realCount, fovDeg: document.getElementById('priorbeat-heart')?.priorbeatReadout?.()?.camera?.fovDeg ?? null, scroll: [window.scrollX, window.scrollY, ...[...document.querySelectorAll('*')].filter(e => e.scrollTop > 0).map(e => e.scrollTop)]}));
        /** Waits until the scene has drawn again and its envelope stands still over two readings. */
        const settled = async from => { let last = await real(); for (let i = 0; i < 40; i++) { await wait(250); const now = await real(); if (now.count > from && JSON.stringify(now.envelope) === JSON.stringify(last.envelope)) return now; last = now; } return last; };
        await page.mouse.move(x, y); await wait(400);
        const before = await real();
        if (!before.envelope) { line.error = 'the scene gave no envelope'; report.errors.push(name + ', over the ' + over + ': ' + line.error); continue; }
        const w0 = before.envelope[2] - before.envelope[0], h0 = before.envelope[3] - before.envelope[1];
        line.envelopeBefore = before.envelope.map(v => round(v, 10)); line.fovDegBefore = round(before.fovDeg);
        line.afterEachWheel = [];
        for (const deltaY of wheels) {
          const from = (await real()).count;
          await page.mouse.wheel(0, deltaY);
          const now = await settled(from);
          line.afterEachWheel.push({deltaY, widthOver: round((now.envelope[2] - now.envelope[0]) / w0), heightOver: round((now.envelope[3] - now.envelope[1]) / h0), fovDeg: round(now.fovDeg), picturesSince: now.count - from});
        }
        const after = await real();
        line.wheels = await page.evaluate(() => window.__wheels);
        line.pageScrolledBy = after.scroll.map((v, i) => round(v - (before.scroll[i] ?? 0), 10)).filter(v => v !== 0);
        await page.screenshot({path: join(out, name + '-FIXTURE-wheel-over-the-' + over + '.png')});
      } catch (e) { line.error = String(e?.stack ?? e).slice(0, 400); report.errors.push(name + ', over the ' + over + ': ' + line.error); }
      finally { await context.close(); }
    }
    const [c, s] = row.cases;
    if (c.afterEachWheel && s.afterEachWheel) {
      row.differenceOverTheSpotAgainstOverTheCanvas = c.afterEachWheel.map((a, i) => ({deltaY: a.deltaY, width: round(s.afterEachWheel[i].widthOver - a.widthOver), height: round(s.afterEachWheel[i].heightOver - a.heightOver)}));
      if (row.differenceOverTheSpotAgainstOverTheCanvas.some(d => Math.abs(d.width) > 0.001 || Math.abs(d.height) > 0.001)) report.failed.push(name + ': the factors over the spot and over the canvas differ');
      if (!(c.afterEachWheel[0].widthOver > 1.001)) report.failed.push(name + ': the wheel over the canvas did not make the heart larger');
      if (!(s.afterEachWheel[0].widthOver > 1.001)) report.failed.push(name + ': the wheel over the spot did not make the heart larger');
    }
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
report.built = built;
writeFileSync(join(out, 'FIXTURE-wheel-report.json'), JSON.stringify(report, null, 1));
console.log('FIXTURE as to the spot; the wheel, the zoom and the envelope are the scene\'s. BUILT. commit', report.commit, '| from the scene', JSON.stringify(report.fromTheScene));
for (const [name, row] of Object.entries(report.sizes)) { console.log('==', name, row.viewport.join('x')); for (const c of row.cases) console.log('  ', JSON.stringify(c)); console.log('   difference, over the spot less over the canvas', JSON.stringify(row.differenceOverTheSpotAgainstOverTheCanvas ?? null)); }
console.log('errors', JSON.stringify(report.errors));
console.log('failed', JSON.stringify(report.failed));
console.log('FIXTURE wheel smoke written to', out);
if (report.errors.length || report.failed.length) process.exitCode = 1;
