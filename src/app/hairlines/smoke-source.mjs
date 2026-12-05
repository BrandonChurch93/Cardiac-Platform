// FIXTURE smoke for one question about a panel row's line: is a row that has
// scrolled out of sight inside its panel left without a line, when the layout
// mark sits on the glass and the pane that scrolls inside it carries no mark?
// Not product evidence and not the judge.
//
// The script puts a page shaped like that one over a product screen: one marked
// glass, one unmarked pane inside it that scrolls, and twenty rows in the pane,
// one of which names an anchor. It sends one made-up held frame with that anchor
// and reads the layer's source line three times: with the row below the pane's
// window, with the row in it, and with the row above it. Only the second may
// have a line, and that line ends on the glass's edge at the row's height.
// The script stops with an error if any reading differs.
//
// Run from the repo root:
//   node src/app/hairlines/smoke-source.mjs <new folder outside the repo>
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
const dist = join(out, 'dist');
await buildInto(out, {logLevel: 'error'});
// buildInto runs the build line of package.json step by step and stops at the first step that fails: past this line every step has exited 0.
const built = {command: buildSteps().map(s => s.step).join(' && '), by: 'buildInto of src/app/smoke-build.mjs', bundle: 'the bundle into the run folder\'s dist', exit: 0};
console.log('build |', built.command, '| by', built.by, '|', built.bundle, '| exit', built.exit);
const server = await preview({logLevel: 'error', build: {outDir: dist}, preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const report = {FIXTURE: true, commit: execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), sizes: {}, errors: [], failed: []};
const round = n => Math.round(n * 100) / 100;

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    const touch = width < 1000, row = report.sizes[name] = {viewport: [width, height]}, lines = width >= cfg.layout.breakpoints.medium;
    const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch});
    // A fixture run answers only its own made-up frames.
    await context.addInitScript(() => window.addEventListener('priorbeat:drawn', e => { if (!e.detail?.FIXTURE) e.stopImmediatePropagation(); }, true));
    const page = await context.newPage();
    page.on('pageerror', e => report.errors.push(name + ': ' + e.message));
    try {
      await page.goto(base + path + '?studyFrame=19');
      row.heart = await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 20000}).then(() => true, () => false);
      await page.waitForTimeout(500);
      // FIXTURE: the glass carries the mark, the pane that scrolls inside it carries none.
      row.page = await page.evaluate(anchor => {
        const glass = document.createElement('div'), pane = document.createElement('div'), w = Math.min(320, innerWidth * 0.4);
        glass.setAttribute('data-layout-role', 'supporting'); glass.setAttribute('data-smoke-glass', '');
        glass.style.cssText = 'position:fixed;z-index:5;right:24px;top:80px;width:' + w + 'px;height:560px;background:rgba(20,30,40,.6)';
        pane.setAttribute('data-smoke-pane', '');
        pane.style.cssText = 'margin-top:160px;height:200px;overflow-y:auto';
        for (let i = 0; i < 20; i++) { const r = document.createElement('div'); r.style.cssText = 'height:40px;box-sizing:border-box;border-bottom:1px solid rgba(255,255,255,.2)'; r.textContent = 'row ' + i;
          if (i === 9) { r.setAttribute('data-hairline-source', anchor); r.setAttribute('data-smoke-row', ''); } pane.appendChild(r); }
        glass.appendChild(pane); document.body.appendChild(glass);
        const b = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
        return {glass: b(glass), pane: b(pane), marksInsideGlass: glass.querySelectorAll('[data-layout-role]').length};
      }, anchorId);
      const glass = row.page.glass, left = glass[0];
      const cx = left / 2, cy = height / 2, h = Math.min(height * 0.5, left * 0.6), w = h * 0.86, at = [Math.round(cx) + 0.5, Math.round(cy) + 0.5];
      const frame = {FIXTURE: true, frame: {index: 19, frozen: true}, envelope: [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], anchors: [{id: anchorId, screen: at, rest: at, travel: 0, facing: true}]};
      const read = async (what, scrollTop) => {
        const seen = await page.evaluate(([d, top]) => {
          document.querySelector('[data-smoke-pane]').scrollTop = top;
          document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:drawn', {detail: d}));
          const b = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
          const line = document.querySelector('[data-hairline-layer] line[data-hairline-kind="source"]'), layer = document.querySelector('[data-hairline-layer]').getBoundingClientRect();
          return {row: b(document.querySelector('[data-smoke-row]')), pane: b(document.querySelector('[data-smoke-pane]')),
            lineEndInWindow: line ? [+line.getAttribute('x2') + layer.left, +line.getAttribute('y2') + layer.top] : null};
        }, [frame, scrollTop]);
        const middle = (seen.row[1] + seen.row[3]) / 2, inPane = middle >= seen.pane[1] && middle <= seen.pane[3], inGlass = middle >= glass[1] && middle <= glass[3];
        const want = lines && inPane, got = !!seen.lineEndInWindow;
        const entry = {rowMiddle: round(middle), rowMiddleInsidePane: inPane, rowMiddleInsideGlass: inGlass, lineWanted: want, lineDrawn: got,
          lineEnd: seen.lineEndInWindow?.map(round) ?? null, endToGlassEdgePx: got ? round(Math.abs(seen.lineEndInWindow[0] - left)) : null, endToRowMiddlePx: got ? round(Math.abs(seen.lineEndInWindow[1] - middle)) : null};
        if (want !== got) report.failed.push(name + ', ' + what + ': a line was ' + (want ? '' : 'not ') + 'wanted and ' + (got ? 'one was drawn' : 'none was drawn'));
        else if (got && (entry.endToGlassEdgePx > 0.5 || entry.endToRowMiddlePx > 0.5)) report.failed.push(name + ', ' + what + ': the line ends ' + entry.endToGlassEdgePx + ' px from the glass edge and ' + entry.endToRowMiddlePx + ' px from the row height');
        // The fixture must be the page it claims to be: out of the pane, yet inside the glass.
        if (what !== 'row in the pane' && (inPane || !inGlass)) report.failed.push(name + ', ' + what + ': the fixture row is not out of the pane and inside the glass');
        row[what] = entry;
        await page.screenshot({path: join(out, name + '-FIXTURE-' + what.replace(/ /g, '-') + '.png')});
      };
      await read('row below the pane', 0);
      await read('row in the pane', 280);
      await read('row above the pane', 500);
    } catch (e) { row.error = String(e).slice(0, 300); report.failed.push(name + ': ' + row.error); }
    finally { await page.close(); await context.close(); }
  }
} catch (e) { report.errors.push(String(e?.stack ?? e)); }
finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
report.built = built;
writeFileSync(join(out, 'FIXTURE-source-report.json'), JSON.stringify(report, null, 1));
for (const [name, row] of Object.entries(report.sizes)) {
  console.log('==', name, JSON.stringify(row.viewport), 'heart', row.heart, 'glass', JSON.stringify(row.page?.glass.map(round)), 'pane', JSON.stringify(row.page?.pane.map(round)), 'marks inside glass', row.page?.marksInsideGlass, row.error ?? '');
  for (const what of ['row below the pane', 'row in the pane', 'row above the pane']) if (row[what]) console.log('   ', what, '|', JSON.stringify(row[what]));
}
console.log('errors', JSON.stringify(report.errors));
console.log('failed', JSON.stringify(report.failed, null, 1));
console.log('FIXTURE source smoke written to', out);
if (report.failed.length || report.errors.length) { console.error('FIXTURE source smoke: ' + (report.failed.length + report.errors.length) + ' reading(s) differ'); process.exitCode = 1; }
