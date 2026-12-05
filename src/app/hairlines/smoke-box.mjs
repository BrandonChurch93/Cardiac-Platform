// The hairline layer's own box, in a real browser, on the product as built: no made-up frame, no made-up site.
//
// The layer paints nothing until the scene reports a site, but its box must stand on the window's box from its mount,
// before any drawn frame, so that the page lays out alike with and without a picture (ruling of the lead). This script
// reads the box from before the page's own code runs to a few seconds after, and prints every change of it.
//
// Read on each page:
// - the box each time it changes, with the time, how many drawn events the page had heard by then and how many of
//   them carried an envelope. Readings are taken when the layer is first seen in the page, at every animation callback,
//   and before and after the layer hears each drawn event;
// - the box as the first drawn event finds it, before the layer has heard that event: the layer was mounted before
//   the scene drew anything, so this is the box "at mount, before any drawn frame";
// - which elements above the layer hold a fixed box (a transform, a perspective, a filter, containment), since the
//   style sheet alone places the layer from the nearest of them and not from the window;
// - after a resize of the window (to the next size and back), the box again.
// Fails where the box, from the first drawn event on, is ever not the window's box [0, 0, width, height].
//
// Run after `npm run build`, from the repo root:
//   node src/app/hairlines/smoke-box.mjs <new folder outside the repo>
// Sizes: all four, or those named in HAIRLINE_SMOKE_SIZES (wide,medium,tablet,phone). Screens: those named in
// HAIRLINE_SMOKE_SCREENS (codes, comma separated), else FI-4, PL-5, HO-3 and IN-1.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {execFileSync} from 'node:child_process';

const out = resolve(process.argv[2] ?? '');
if (!process.argv[2] || existsSync(out) || out.startsWith(resolve('.') + '/')) throw Error('Give a new folder outside the repo');
mkdirSync(out, {recursive: true});
const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
const path = code => cfg.routes.app + cfg.screens.find(s => s.code === code).address;
const wanted = (process.env.HAIRLINE_SMOKE_SIZES ?? 'wide,medium,tablet,phone').split(','), codes = (process.env.HAIRLINE_SMOKE_SCREENS ?? 'FI-4,PL-5,HO-3,IN-1').split(',');
const server = await preview({logLevel: 'error', preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const report = {FIXTURE: false, BUILT: true, commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), sizes: {}, errors: [], failed: []};
const sizes = Object.entries(cfg.layout.sizes).map(([name, size]) => [name, Array.isArray(size) ? size : [size.width, size.height]]);

/** What the page is made to note, before any of its own code runs. */
const inPage = () => {
  const seen = window.__box = {changes: [], drawn: 0, withEnvelope: 0, atFirstDrawn: null, atFirstEnvelope: null};
  let last = '';
  const read = when => { const el = document.querySelector('[data-hairline-layer]'); if (!el) return null;
    const r = el.getBoundingClientRect(), box = [r.left, r.top, r.width, r.height].map(v => Math.round(v * 100) / 100), text = box.join();
    if (text !== last) { last = text; seen.changes.push({ms: Math.round(performance.now()), when, box, drawn: seen.drawn, withEnvelope: seen.withEnvelope}); }
    return box; };
  new MutationObserver(() => read('the page changed')).observe(document, {childList: true, subtree: true});
  const tick = () => { read('animation callback'); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  // Before the layer hears it (the window's capture comes first), and after (a bubbling event reaches the window last).
  window.addEventListener('priorbeat:drawn', e => { const box = read('before the layer hears a drawn event'), has = Array.isArray(e.detail?.envelope);
    if (seen.drawn === 0) seen.atFirstDrawn = box; if (has && seen.withEnvelope === 0) seen.atFirstEnvelope = box;
    seen.drawn++; if (has) seen.withEnvelope++; }, true);
  window.addEventListener('priorbeat:drawn', () => read('after the layer heard a drawn event'));
};

try {
  for (const [index, [name, [width, height]]] of sizes.entries()) {
    if (!wanted.includes(name)) continue;
    const row = report.sizes[name] = {viewport: [width, height], screens: {}}, [otherWidth, otherHeight] = sizes[(index + 1) % sizes.length][1];
    for (const code of codes) {
      const line = row.screens[code] = {};
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1});
      try {
        await context.addInitScript(inPage);
        const page = await context.newPage();
        page.on('pageerror', e => report.errors.push(name + ' ' + code + ': ' + e.message));
        await page.goto(base + path(code));
        await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 60000});
        await page.locator('[data-hairline-layer]').waitFor({state: 'attached'});
        await page.waitForTimeout(3000);
        const windowBox = await page.evaluate(() => [0, 0, document.documentElement.clientWidth, document.documentElement.clientHeight]);
        Object.assign(line, await page.evaluate(() => {
          const seen = window.__box, layer = document.querySelector('[data-hairline-layer]'), holders = [];
          for (let el = layer.parentElement; el; el = el.parentElement) { const s = getComputedStyle(el), why = [];
            if (s.transform !== 'none') why.push('transform'); if (s.perspective !== 'none') why.push('perspective'); if (s.filter !== 'none') why.push('filter');
            if (s.backdropFilter && s.backdropFilter !== 'none') why.push('backdrop-filter'); if (/layout|paint|strict|content/.test(s.contain)) why.push('contain: ' + s.contain);
            if (s.containerType && s.containerType !== 'normal') why.push('container-type: ' + s.containerType); if (/transform|perspective|filter/.test(s.willChange)) why.push('will-change: ' + s.willChange);
            if (why.length) { const r = el.getBoundingClientRect(); holders.push({element: el.tagName.toLowerCase() + (el.id ? '#' + el.id : ''), why, box: [r.left, r.top, r.width, r.height].map(v => Math.round(v * 100) / 100)}); } }
          return {atFirstDrawnEvent: seen.atFirstDrawn, atFirstEventWithAnEnvelope: seen.atFirstEnvelope, drawnEvents: seen.drawn, withEnvelope: seen.withEnvelope, changes: seen.changes, holdersOfAFixedBox: holders};
        }));
        line.windowBox = windowBox;
        // A resize of the window, and back: the box follows the window each time.
        const boxNow = () => page.evaluate(() => { const r = document.querySelector('[data-hairline-layer]').getBoundingClientRect(); return {box: [r.left, r.top, r.width, r.height].map(v => Math.round(v * 100) / 100), window: [0, 0, document.documentElement.clientWidth, document.documentElement.clientHeight]}; });
        await page.setViewportSize({width: otherWidth, height: otherHeight}); await page.waitForTimeout(1500); line.afterResizeTo = {size: [otherWidth, otherHeight], ...await boxNow()};
        await page.setViewportSize({width, height}); await page.waitForTimeout(1500); line.afterResizeBack = await boxNow();

        const same = (a, b) => !!a && a.every((v, i) => Math.abs(v - b[i]) < 0.01), where = name + ' ' + code + ': ';
        const firstAt = line.changes.findIndex(c => c.drawn > 0 || c.when === 'before the layer hears a drawn event');
        // From the first drawn event on: the box that event found, and every change of the box after it.
        const late = line.changes.filter((c, i) => (firstAt >= 0 && i >= firstAt) && !same(c.box, windowBox));
        line.atMountIsTheWindowsBox = same(line.atFirstDrawnEvent, windowBox);
        if (!line.atFirstDrawnEvent) report.failed.push(where + 'no drawn event was heard');
        else if (!line.atMountIsTheWindowsBox) report.failed.push(where + 'before any drawn frame the box is ' + line.atFirstDrawnEvent.join(',') + ', the window\'s is ' + windowBox.join(','));
        if (late.length) report.failed.push(where + late.length + ' reading(s) from the first drawn event on are not the window\'s box, the last ' + late.at(-1).box.join(',') + ' at ' + late.at(-1).ms + ' ms');
        if (!same(line.afterResizeTo.box, line.afterResizeTo.window)) report.failed.push(where + 'after a resize to ' + otherWidth + 'x' + otherHeight + ' the box is ' + line.afterResizeTo.box.join(',') + ', the window\'s is ' + line.afterResizeTo.window.join(','));
        if (!same(line.afterResizeBack.box, line.afterResizeBack.window)) report.failed.push(where + 'after the resize back the box is ' + line.afterResizeBack.box.join(',') + ', the window\'s is ' + line.afterResizeBack.window.join(','));
      } catch (e) { line.error = String(e?.stack ?? e).slice(0, 500); report.errors.push(name + ' ' + code + ': ' + line.error); }
      finally { await context.close(); }
    }
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }

writeFileSync(join(out, 'box-report.json'), JSON.stringify(report, null, 1));
console.log('The product as built, no made-up frame or site. BUILT. commit', report.commit);
for (const [name, row] of Object.entries(report.sizes)) { console.log('==', name, row.viewport.join('x'));
  for (const [code, l] of Object.entries(row.screens)) console.log('  ', code, JSON.stringify({atFirstDrawnEvent: l.atFirstDrawnEvent, atFirstEventWithAnEnvelope: l.atFirstEventWithAnEnvelope, atMountIsTheWindowsBox: l.atMountIsTheWindowsBox,
    changes: l.changes?.map(c => c.ms + ' ms, ' + c.when + ', drawn ' + c.drawn + '/' + c.withEnvelope + ': ' + c.box.join(',')), holders: l.holdersOfAFixedBox, afterResizeTo: l.afterResizeTo, afterResizeBack: l.afterResizeBack, error: l.error})); }
console.log('errors', JSON.stringify(report.errors));
console.log('failed', JSON.stringify(report.failed));
console.log('Box smoke written to', out);
if (report.errors.length || report.failed.length) process.exitCode = 1;
