// The reset control in a real browser, BUILT: the dist of the checkout, served by vite's preview. No frame is made up here and
// nothing is sent to the scene but what the control itself sends.
//
// At each of the four sizes, on a held page (?studyFrame) and a moving one, it reads:
//   - the control: one in the room, the last control of the bottom line, right of the speed control; words or glyph; its
//     accessible name; its box; whether it is disabled; whether the drawn event carries the fact `atHome`;
//   - a press by pointer, by Enter and by Space: after a turn and a zoom by hand, each must send {view:'reset'} exactly once,
//     and the view must come home. "Home" is judged by the drawn event alone: the envelope of the heart back within 0.5 px of
//     the envelope before any hand touched it. Printed: at once, or over how many ms and pictures;
//   - the key R, pressed once per size on the page (the scene's own key, not this control's): the same reading, for the lead.
// The disabled state cannot be read here until the scene's event carries `atHome`; the script says which it met.
//
// Run after `npm run build`, from the repo root:
//   node src/app/hairlines/smoke-reset.mjs <new folder outside the repo>
// HAIRLINE_SMOKE_SIZES (wide,medium,tablet,phone), HAIRLINE_SMOKE_SCREENS (codes) and HAIRLINE_SMOKE_PAGES (held,moving) narrow it.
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
const sizes = list('HAIRLINE_SMOKE_SIZES', 'wide,medium,tablet,phone'), codes = list('HAIRLINE_SMOKE_SCREENS', 'FI-4,PL-2'), kinds = list('HAIRLINE_SMOKE_PAGES', 'held,moving');
const touch = cfg.layout.minTouchPx, medium = cfg.layout.breakpoints.medium, word = 'Reset view';
const round = n => n === null || n === undefined ? null : Math.round(n * 10) / 10, wait = ms => new Promise(r => setTimeout(r, ms));
const near = (a, b) => !!a && !!b && a.every((v, i) => Math.abs(v - b[i]) <= 0.5);
const server = await preview({logLevel: 'error', preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const commit = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
const report = {BUILT: commit, rows: [], faults: []};
const fault = (where, what) => { report.faults.push(where + ': ' + what); console.log('   FAULT', where + ':', what); };
console.log('BUILT, dist of', commit, '| home = the heart\'s envelope in the drawn event within 0.5 px of the envelope before any hand');

const path = code => cfg.routes.app + cfg.screens.find(s => s.code === code).address;

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!sizes.includes(name)) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height], wantGlyph = width < medium;
    for (const code of codes) for (const kind of kinds) {
      const where = [name + ' ' + width + 'x' + height, code, kind].join(' | ');
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1});
      await context.addInitScript(() => {
        window.__d = []; window.__k = [];
        window.addEventListener('priorbeat:drawn', e => window.__d.push({at: performance.now(), envelope: Array.isArray(e.detail?.envelope) ? [...e.detail.envelope] : null, keys: Object.keys(e.detail ?? {}), atHome: e.detail?.atHome}), true);
        window.addEventListener('keydown', e => window.__k.push({at: performance.now(), what: 'key ' + e.key}), true);
        window.addEventListener('priorbeat:controls', e => window.__k.push({at: performance.now(), what: JSON.stringify(e.detail)}), true);
      });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      try {
        await page.goto(base + path(code) + (kind === 'held' ? '?studyFrame=19' : ''));
        await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 60000});
        // Rest: the same envelope in the last picture that carries one, read twice 1.5 s apart, the latest picture carrying one.
        const rest = async (capMs = 30000) => { const end = Date.now() + capMs; let before = null;
          while (Date.now() < end) { const now = await page.evaluate(() => ({last: window.__d.filter(d => d.envelope).at(-1) ?? null, tail: window.__d.at(-1)?.envelope ?? null}));
            if (now.last && now.tail && before && near(before.last.envelope, now.last.envelope)) return now.last.envelope; before = now.last && now.tail ? now : null; await wait(1500); }
          return null; };
        const home = await rest();
        if (!home) throw Error('no envelope came to rest');

        // The control as it stands in the room.
        const read = () => page.evaluate(() => {
          const box = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(v => Math.round(v * 100) / 100); };
          const all = [...document.querySelectorAll('[data-reset-view]')], el = all[0];
          if (!el) return {count: 0};
          const line = el.closest('section'), controls = [...line.querySelectorAll('button,select,input')], speed = [...line.querySelectorAll('select')].at(-1);
          const b = box(el), at = document.elementFromPoint((b[0] + b[2]) / 2, (b[1] + b[3]) / 2), look = getComputedStyle(el), svg = el.querySelector('svg'), other = line.querySelector('button:not([data-reset-view]) svg');
          const stroke = g => g ? (({strokeWidth, strokeLinecap, strokeLinejoin, fill}) => ({strokeWidth, strokeLinecap, strokeLinejoin, fill, box: (r => [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10])(g.getBoundingClientRect())}))(getComputedStyle(g)) : null;
          return {count: all.length, kind: el.dataset.resetView, text: el.textContent, name: el.getAttribute('aria-label') ?? el.textContent, disabled: el.disabled, box: b, line: line.getAttribute('aria-label'), lineBox: box(line),
            last: controls.at(-1) === el, lastChild: el.parentElement.lastElementChild === el, speedBox: speed ? box(speed) : null, others: controls.filter(c => c !== el).map(c => [c.tagName.toLowerCase(), ...box(c)]),
            hit: at === el || el.contains(at), opacity: look.opacity, font: look.fontSize, border: look.borderTopWidth + ' ' + look.borderTopStyle, radius: look.borderTopLeftRadius, glyph: stroke(svg), otherGlyph: stroke(other),
            window: [innerWidth, innerHeight], drawnKeys: window.__d.at(-1)?.keys ?? null, atHome: window.__d.at(-1)?.atHome};
        });
        const c = await read();
        const row = {where, control: c, presses: [], errors};
        report.rows.push(row);
        if (c.count !== 1) { fault(where, 'controls in the room: ' + c.count); continue; }
        const w = c.box[2] - c.box[0], h = c.box[3] - c.box[1], hasFact = c.drawnKeys?.includes('atHome') ?? false;
        console.log(where, '| line "' + c.line + '" | the control:', c.kind, JSON.stringify(c.text), '| accessible name', JSON.stringify(c.name), '| box', JSON.stringify(c.box), '(' + round(w) + ' by ' + round(h) + ')',
          '| last control of the line', c.last, '| speed control', JSON.stringify(c.speedBox), '| font', c.font, '| border', c.border, 'radius', c.radius, '| opacity', c.opacity, '| disabled', c.disabled);
        console.log('   the line', JSON.stringify(c.lineBox), '| its other controls', JSON.stringify(c.others), c.glyph ? '| glyph ' + JSON.stringify(c.glyph) + ' | the row\'s other glyph ' + JSON.stringify(c.otherGlyph) : '');
        console.log('   the drawn event\'s detail keys', JSON.stringify(c.drawnKeys), '|', hasFact ? 'it carries atHome = ' + c.atHome + ' at home' : 'it carries NO atHome: the disabled state cannot be read here, the control must be enabled');
        if (!c.last || !c.lastChild) fault(where, 'not the last control of the line');
        if (!c.speedBox || c.box[0] < c.speedBox[2]) fault(where, 'not right of the speed control');
        if (c.name !== word) fault(where, 'accessible name ' + JSON.stringify(c.name));
        if ((c.kind === 'glyph') !== wantGlyph) fault(where, 'shows ' + c.kind);
        if (c.kind === 'words' && c.text !== word) fault(where, 'words ' + JSON.stringify(c.text));
        if (wantGlyph && (w < touch || h < touch)) fault(where, 'target ' + round(w) + ' by ' + round(h) + ' under ' + touch);
        if (c.box[0] < 0 || c.box[1] < 0 || c.box[2] > c.window[0] || c.box[3] > c.window[1]) fault(where, 'out of the window');
        if (c.box[0] < c.lineBox[0] - 0.5 || c.box[2] > c.lineBox[2] + 0.5 || c.box[1] < c.lineBox[1] - 0.5 || c.box[3] > c.lineBox[3] + 0.5) fault(where, 'out of its line');
        if (!c.hit) fault(where, 'something stands over its middle');
        if (hasFact ? c.disabled !== (c.atHome === true) : c.disabled) fault(where, 'disabled ' + c.disabled + ' with atHome ' + c.atHome);
        const clip = {x: Math.max(0, c.lineBox[0]), y: Math.max(0, c.lineBox[1] - 8), width: Math.min(width, c.lineBox[2]) - Math.max(0, c.lineBox[0]), height: Math.min(height, c.lineBox[3] + 8) - Math.max(0, c.lineBox[1] - 8)};
        await page.screenshot({path: join(out, [name, code, kind, 'line'].join('-') + '.png'), clip});
        await page.screenshot({path: join(out, [name, code, kind, 'control'].join('-') + '.png'), clip: {x: Math.max(0, c.box[0] - 60), y: Math.max(0, c.box[1] - 12), width: Math.min(width - Math.max(0, c.box[0] - 60), w + 72), height: Math.min(height - Math.max(0, c.box[1] - 12), h + 24)}});

        const canvas = await page.locator('#priorbeat-heart canvas').boundingBox(), cx = canvas.x + canvas.width / 2, cy = canvas.y + canvas.height / 2;
        const ways = [['the control, by pointer', async () => { await page.mouse.click((c.box[0] + c.box[2]) / 2, (c.box[1] + c.box[3]) / 2); }],
          ['the control, by Enter', async () => { await page.locator('[data-reset-view]').focus(); await page.keyboard.press('Enter'); }],
          ['the control, by Space', async () => { await page.locator('[data-reset-view]').focus(); await page.keyboard.press('Space'); }],
          ['the key R', async () => { await page.keyboard.press('r'); }]];
        for (const [how, press] of ways) {
          // Away by hand: a turn and a zoom on the heart.
          await page.mouse.move(cx, cy); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(cx + i * 20, cy); await wait(30); } await page.mouse.up();
          await page.mouse.wheel(0, -240);
          const away = await rest(), moved = away ? round(Math.max(...away.map((v, i) => Math.abs(v - home[i])))) : null;
          const before = await page.evaluate(() => ({d: window.__d.length, k: window.__k.length, disabled: document.querySelector('[data-reset-view]')?.disabled ?? null, atHome: window.__d.at(-1)?.atHome}));
          await press();
          const end = Date.now() + 20000; let back = null;
          while (Date.now() < end) {
            back = await page.evaluate(([m, home]) => { const t = window.__k[m.k]?.at ?? null, after = window.__d.slice(m.d);
              const i = after.findIndex(d => d.envelope && d.envelope.every((v, j) => Math.abs(v - home[j]) <= 0.5)); return i < 0 ? null : {t, i, after: after.slice(0, i + 1)}; }, [before, home]);
            if (back) break; await wait(200);
          }
          await wait(700);
          const after = await page.evaluate(m => ({said: window.__k.slice(m.k).map(k => k.what), focus: document.activeElement?.hasAttribute('data-reset-view') ? 'the control' : document.activeElement?.tagName.toLowerCase() ?? null,
            disabled: document.querySelector('[data-reset-view]')?.disabled ?? null, atHome: window.__d.at(-1)?.atHome, late: window.__d.slice(m.d).map(d => d.envelope)}), before);
          const resets = after.said.filter(x => x === '{"view":"reset"}').length, ms = back ? round(back.after[back.i].at - back.t) : null, bare = back ? back.after.filter(d => !d.envelope).length : null;
          const stayed = back ? near(after.late.filter(Boolean).at(-1), home) : false;
          const one = {how, movedAwayPx: moved, said: after.said, resets, homeAfterMs: ms, pictures: back ? back.i + 1 : null, picturesWithoutEnvelope: bare, stayedHome: stayed, disabledBefore: before.disabled, disabledAfter: after.disabled, focusAfter: after.focus};
          row.presses.push(one);
          console.log('   ' + how, '| away by', moved, 'px of envelope | said', JSON.stringify(after.said), '| home again:', back ? (back.i === 0 ? 'AT ONCE, in the first picture, ' : 'over ') + ms + ' ms, ' + (back.i + 1) + ' picture(s)' + (bare ? ', ' + bare + ' of them without an envelope' : '') : 'NOT in 20 s',
            '| still home 0.7 s later', stayed, '| control disabled before/after', before.disabled + '/' + after.disabled, hasFact ? '| atHome before/after ' + before.atHome + '/' + after.atHome : '', '| focus after:', after.focus);
          if (moved === null || moved <= 0.5) fault(where, how + ': the hand did not move the view away (' + moved + ')');
          if (how !== 'the key R' && resets !== 1) fault(where, how + ': sent the reset ' + resets + ' times');
          if (how === 'the key R' && resets !== 0) fault(where, how + ': the page sent a reset of its own');
          if (!back) fault(where, how + ': the view did not come home in 20 s');
          else if (!stayed) fault(where, how + ': the view did not stay home');
          if (!hasFact && (before.disabled || after.disabled)) fault(where, how + ': disabled without the fact');
          if (hasFact && (before.disabled !== (before.atHome === true) || after.disabled !== (after.atHome === true))) fault(where, how + ': disabled does not follow atHome');
        }
        if (errors.length) fault(where, 'page errors ' + JSON.stringify(errors));
      } catch (e) { fault(where, 'ERROR ' + e.message + ' ' + JSON.stringify(errors)); }
      finally { await context.close(); }
    }
  }
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
console.log(report.faults.length ? 'FAULTS ' + report.faults.length : 'no faults', '| output', out);
process.exit(report.faults.length ? 1 : 0);
