// What the layer does with the scene's own drawn-frame event, in a real browser. No made-up frame is sent here.
//
// Until config names anchor sites the scene reports no anchors, so the layer has nothing to draw: this script only
// shows that the event arrives, what it carries, and that the layer takes it without a fault and leaves no part behind.
//
// A moving page draws no label until the scene's first envelope arrives (the layer has no heart box to keep text off
// before then), so a capture of a moving page must wait for the first event that carries an envelope. While the
// envelope is null the layer keeps the last one reported at the same page size. So this script counts, on every drawn
// frame, whether a label's text box meets the heart's live outline box of that frame. The live box is read from the
// scene's readout (`priorbeatReadout().heart.outline`): that read is the smoke's alone; the product never makes it.
//
// Run after `npm run build`, from the repo root:
//   node src/app/hairlines/smoke-real.mjs <new folder outside the repo>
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
const server = await preview({logLevel: 'error', preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const report = {FIXTURE: false, commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), sizes: {}, errors: []};
const movingMs = Number(process.env.HAIRLINE_REAL_MS ?? 6000);

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    const row = report.sizes[name] = {viewport: [width, height]};
    for (const [mode, query] of [['held', '?studyFrame=19'], ['moving', '']]) {
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1});
      await context.addInitScript(() => { window.__drawn = []; window.addEventListener('priorbeat:drawn', e => window.__drawn.push({at: performance.now(), target: e.target?.id, bubbles: e.bubbles, detail: e.detail, parts: document.querySelectorAll('[data-hairline-part]').length}), true);
        // After the layer has taken the frame (the window hears a bubbling event last): label text against the live outline.
        window.__meets = {frames: 0, framesWithLabels: 0, framesWithLabelsAndNoEnvelope: 0, framesALabelMeetsTheLiveOutline: 0, framesWithLabelsAndNoOutlineToRead: 0, deepestPx: 0};
        window.addEventListener('priorbeat:drawn', e => { const m = window.__meets, labels = [...document.querySelectorAll('[data-hairline-part="label"]')]; m.frames++; if (!labels.length) return;
          m.framesWithLabels++; if (!Array.isArray(e.detail?.envelope)) m.framesWithLabelsAndNoEnvelope++;
          const live = e.target?.priorbeatReadout?.()?.heart?.outline; if (!Array.isArray(live)) { m.framesWithLabelsAndNoOutlineToRead++; return; }
          let deepest = 0; for (const el of labels) { const r = el.getBoundingClientRect(); if (r.left < live[2] && live[0] < r.right && r.top < live[3] && live[1] < r.bottom) deepest = Math.max(deepest, Math.min(r.right - live[0], live[2] - r.left, r.bottom - live[1], live[3] - r.top)); }
          if (deepest > 0) { m.framesALabelMeetsTheLiveOutline++; m.deepestPx = Math.max(m.deepestPx, deepest); } });
      });
      const page = await context.newPage(), consoleLines = [];
      page.on('pageerror', e => report.errors.push(name + ' ' + mode + ': ' + e.message));
      page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') consoleLines.push(m.type() + ': ' + m.text().slice(0, 200)); });
      await page.goto(base + path('FI-4') + query);
      await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 60000});
      await page.waitForTimeout(mode === 'held' ? 1000 : movingMs);
      row[mode] = await page.evaluate(() => {
        const seen = window.__drawn, withBox = seen.filter(s => Array.isArray(s.detail?.envelope)), layer = document.querySelector('[data-hairline-layer]');
        return {
          events: seen.length, targets: [...new Set(seen.map(s => s.target))], bubbles: [...new Set(seen.map(s => s.bubbles))],
          first: seen[0]?.detail ?? null, last: seen.at(-1)?.detail ?? null,
          frozen: [...new Set(seen.map(s => s.detail?.frame?.frozen))], withTimeMs: seen.filter(s => typeof s.detail?.frame?.timeMs === 'number').length,
          withEnvelope: withBox.length, firstEnvelopeAtEvent: seen.findIndex(s => Array.isArray(s.detail?.envelope)), envelopes: [...new Set(withBox.map(s => s.detail.envelope.map(v => Math.round(v * 100) / 100).join()))],
          mostAnchors: Math.max(0, ...seen.map(s => s.detail?.anchors?.length ?? 0)), mostPartsSeenAtAnEvent: Math.max(0, ...seen.map(s => s.parts)),
          layer: !!layer, partsAtEnd: document.querySelectorAll('[data-hairline-part]').length, spotsAtEnd: document.querySelectorAll('[data-hairline-spot]').length,
        };
      });
      row[mode].labelAgainstLiveOutline = await page.evaluate(() => window.__meets);
      row[mode].console = consoleLines;
      await context.close();
    }
  }
} finally {
  writeFileSync(join(out, 'REAL-event-report.json'), JSON.stringify(report, null, 1));
  await browser.close(); await new Promise(done => server.httpServer.close(done));
}
console.log(JSON.stringify(report.errors));
