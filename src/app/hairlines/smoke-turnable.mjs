// Where the reset control stands, can the heart be turned? BUILT: the dist of the checkout, served by vite's preview.
//
// On every screen of the config, at each of the four sizes, it reads:
//   - the line: how many reset controls stand in the room, and in which line ("Wave playback" is BeatLine's, "Wave playback
//     study" is the wave screen's transport);
//   - the heart: its canvas, its box, and at how many of 25 points spread over the part of that box inside the window the
//     canvas (or a spot of the label layer, which hands a moving press to the heart) is the thing under the pointer;
//   - a turn by hand: a press at the first such point nearest the middle, moved 80 px to the right and let go. "Turned" is the
//     camera's azimuth in the scene's readout (`priorbeatReadout().camera.azimuth`) changed by more than 0.5 degree. That read
//     is the smoke's alone; the product never makes it. By a mouse at every size, and below the medium breakpoint by a finger too.
// Nothing is sent to the scene but the hand's own events. A screen where the control stands and the heart cannot be turned is
// printed as CANNOT TURN: it is a fault to name, not one this script mends.
//
// Run after `npm run build`, from the repo root:
//   node src/app/hairlines/smoke-turnable.mjs <new folder outside the repo>
// HAIRLINE_SMOKE_SIZES (wide,medium,tablet,phone) and HAIRLINE_SMOKE_SCREENS (codes) narrow it.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {execFileSync} from 'node:child_process';

const out = resolve(process.argv[2] ?? '');
if (!process.argv[2] || existsSync(out) || out.startsWith(resolve('.') + '/')) throw Error('Give a new folder outside the repo');
mkdirSync(out, {recursive: true});
const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
const list = (name, all) => (process.env[name] ?? all).split(',').map(s => s.trim()).filter(Boolean);
const sizes = list('HAIRLINE_SMOKE_SIZES', 'wide,medium,tablet,phone'), codes = list('HAIRLINE_SMOKE_SCREENS', cfg.screens.map(s => s.code).join(','));
const medium = cfg.layout.breakpoints.medium, wait = ms => new Promise(r => setTimeout(r, ms)), round = n => typeof n === 'number' ? Math.round(n * 10) / 10 : null;
const server = await preview({logLevel: 'error', preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const commit = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
const report = {BUILT: commit, rows: [], cannotTurn: [], noControl: [], errors: []};
console.log('BUILT, dist of', commit, '| turned = the camera\'s azimuth in the scene\'s readout changed by more than 0.5 degree after a press moved 80 px');

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!sizes.includes(name)) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height], finger = width < medium;
    for (const screen of cfg.screens) {
      if (!codes.includes(screen.code)) continue;
      const where = [name + ' ' + width + 'x' + height, screen.code, screen.heartState].join(' | ');
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, hasTouch: finger, isMobile: finger && width < 1000});
      const page = await context.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      try {
        await page.goto(base + cfg.routes.app + screen.address);
        const ready = await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 45000}).then(() => true, () => false);
        await wait(1200);
        const read = () => page.evaluate(() => {
          const controls = [...document.querySelectorAll('[data-reset-view]')], canvas = document.querySelector('#priorbeat-heart canvas');
          const lines = controls.map(c => c.closest('section')?.getAttribute('aria-label') ?? null);
          if (!canvas) return {controls: controls.length, lines, canvas: null};
          const r = canvas.getBoundingClientRect(), box = [Math.max(0, r.left), Math.max(0, r.top), Math.min(innerWidth, r.right), Math.min(innerHeight, r.bottom)];
          const points = [], mid = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
          if (box[2] > box[0] && box[3] > box[1]) for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
            const x = box[0] + (box[2] - box[0]) * (i + 0.5) / 5, y = box[1] + (box[3] - box[1]) * (j + 0.5) / 5, at = document.elementFromPoint(x, y);
            const what = at === canvas ? 'canvas' : at?.closest?.('[data-hairline-layer] button') ? 'spot' : (at?.closest?.('[data-layout-role]')?.getAttribute('data-layout-role') ?? at?.tagName.toLowerCase() ?? 'nothing');
            points.push({x, y, what, far: Math.hypot(x - mid[0], y - mid[1])});
          }
          const open = points.filter(p => p.what === 'canvas').sort((a, b) => a.far - b.far), over = {};
          for (const p of points) if (p.what !== 'canvas') over[p.what] = (over[p.what] ?? 0) + 1;
          return {controls: controls.length, lines, off: controls.map(c => c.getAttribute('aria-disabled')), canvas: [r.left, r.top, r.right, r.bottom].map(v => Math.round(v * 10) / 10), inWindow: box.map(v => Math.round(v * 10) / 10),
            reach: open.length, of: points.length, over, grab: open[0] ? [open[0].x, open[0].y] : null, touchAction: getComputedStyle(canvas).touchAction, pointerEvents: getComputedStyle(canvas).pointerEvents};
        });
        const azimuth = () => page.evaluate(() => document.getElementById('priorbeat-heart')?.priorbeatReadout?.()?.camera?.azimuth ?? null);
        const c = await read(), row = {where, ready, ...c, turns: [], errors};
        report.rows.push(row);
        const turned = (a, b) => typeof a === 'number' && typeof b === 'number' ? Math.abs(((b - a + 540) % 360) - 180) : null;
        if (c.canvas && c.grab) {
          const [x, y] = c.grab, to = x + 80 <= width - 2 ? 80 : -80;
          const a0 = await azimuth();
          await page.mouse.move(x, y); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(x + to * i / 8, y); await wait(25); } await page.mouse.up();
          const a1 = await azimuth();
          row.turns.push({by: 'mouse', from: round(a0), to: round(a1), deg: round(turned(a0, a1))});
          if (finger) {
            await wait(900);
            const cdp = await context.newCDPSession(page), touch = (type, px, py) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x: px, y: py, id: 1, radiusX: 1, radiusY: 1, force: 1}]});
            const b0 = await azimuth();
            await touch('touchStart', x, y); for (let i = 1; i <= 8; i++) { await touch('touchMove', x + to * i / 8, y); await wait(25); } await touch('touchEnd');
            const b1 = await azimuth();
            row.turns.push({by: 'finger', from: round(b0), to: round(b1), deg: round(turned(b0, b1))});
          }
        }
        const can = row.turns.length > 0 && row.turns.every(t => t.deg !== null && t.deg > 0.5);
        row.canTurn = can;
        console.log(where, '| reset controls', c.controls, JSON.stringify(c.lines), '| heart ready', ready, '| canvas', JSON.stringify(c.canvas), c.canvas ? '| under the pointer at ' + c.reach + ' of ' + c.of + ' points' + (Object.keys(c.over).length ? ', else ' + JSON.stringify(c.over) : '') + ' | touch-action ' + c.touchAction : '',
          '| turns', row.turns.map(t => t.by + ' ' + t.from + ' to ' + t.to + ' (' + t.deg + ' deg)').join(', ') || 'none tried', '|', can ? 'CAN TURN' : 'CANNOT TURN');
        if (c.controls !== 1) report.noControl.push(where + ': reset controls ' + c.controls);
        if (c.controls > 0 && !can) report.cannotTurn.push(where + ': ' + (!c.canvas ? 'no heart canvas' : !c.grab ? 'the canvas is under the pointer nowhere (' + JSON.stringify(c.over) + ')' : row.turns.map(t => t.by + ' ' + t.deg + ' deg').join(', ')));
        if (errors.length) report.errors.push(where + ': ' + JSON.stringify(errors));
      } catch (e) { report.errors.push(where + ': ERROR ' + e.message); console.log(where, '| ERROR', e.message); }
      finally { await context.close(); }
    }
  }
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
console.log('pages', report.rows.length, '| CAN TURN', report.rows.filter(r => r.canTurn).length, '| CANNOT TURN', report.cannotTurn.length, '| rooms without exactly one control', report.noControl.length, '| errors', report.errors.length, '| output', out);
for (const kind of ['cannotTurn', 'noControl', 'errors']) for (const line of report[kind]) console.log('  ', kind, line);
