// The reset control in a real browser, BUILT: the dist of the checkout, served by vite's preview. No frame is made up here and
// nothing is sent to the scene but what the control itself sends.
//
// At each of the four sizes, on a held page (?studyFrame) and a moving one, it reads:
//   - the control: one in the room, the last control of the bottom line, right of the speed control; words or glyph; its
//     accessible name; its box; its font size, which must be the speed control's wherever both stand; whether it is disabled; whether the drawn event carries the fact `atHome`;
//   - a press by pointer, by Enter and by Space: after a turn and a zoom by hand, each must send the reset exactly once, and
//     the view must come home. A pointer's press sends {view:'reset'} and keeps the row's time; a key-made press sends
//     {view:'reset',atOnce:true}, and must be home in the first picture drawn after it. "Home" is judged by the drawn event alone: the envelope of the heart back within 0.5 px of
//     the envelope before any hand touched it. Printed: at once, or over how many ms and pictures;
//   - the key R, pressed once per size on the page (the scene's own key, not this control's): the same reading, for the lead.
//   - under the system's reduce-motion setting (one page per size): what a press by pointer does.
//   - the control that turns disabled while it holds the focus: it must stay the focused element, stay in the tab order, carry
//     aria-disabled="true" and no native `disabled`, and send nothing when pressed. Where the scene's event carries `atHome` this
//     is read REAL, from the scene's own pictures. Where it does not, that part is a FIXTURE and says so on every line: the last
//     real drawn event is sent again from the heart's element with `atHome: true` added. The script says which it met.
// The pictures counted after a press are those drawn at or after the press's own first event; a picture of the beat that was
// drawn between the reading before the press and the press itself is not one of them.
// A key-made press that is not home in the first picture is a FAULT (the strict count). Where the pictures before the home
// picture carried no envelope, they prove neither way: such a press is UNPROVEN, counted apart, and not a fault of the control.
// The frame-rate fallback: with every picture the canvas's own width and height are noted (two attributes, no read of the
// scene). The scene's readout (canvas.pixelRatio, quality.log) is read when "home" is taken, at each press, and after each
// press's reading, not at every picture: one read takes tens of ms here and would itself lower the rate it asks about. A step
// is placed by the picture at which the canvas's size first differs, and by the log's new entries with their own `atFrame`
// beside the frame index of each picture counted.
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
const report = {BUILT: commit, rows: [], faults: [], unproven: []};
const fault = (where, what) => { report.faults.push(where + ': ' + what); console.log('   FAULT', where + ':', what); };
console.log('BUILT, dist of', commit, '| home = the heart\'s envelope in the drawn event within 0.5 px of the envelope before any hand');

const path = code => cfg.routes.app + cfg.screens.find(s => s.code === code).address;

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!sizes.includes(name)) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height], wantGlyph = width < medium;
    const runs = codes.flatMap(code => kinds.map(kind => ({code, kind, reduced: false})));
    runs.push({code: codes[0], kind: kinds.includes('moving') ? 'moving' : kinds[0], reduced: true});
    for (const {code, kind, reduced} of runs) {
      const where = [name + ' ' + width + 'x' + height, code, kind, ...(reduced ? ['REDUCED MOTION'] : [])].join(' | ');
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, reducedMotion: reduced ? 'reduce' : 'no-preference'});
      await context.addInitScript(() => {
        window.__d = []; window.__k = [];
        // The window hears a picture before the page does. While the fixture is on, every picture is made to say "at home".
        window.addEventListener('priorbeat:drawn', e => { if (window.__fix && e.detail && typeof e.detail === 'object') e.detail.atHome = true; window.__last = e.detail; }, true);
        window.addEventListener('priorbeat:drawn', e => { const c = document.querySelector('#priorbeat-heart canvas');
          window.__d.push({at: performance.now(), envelope: Array.isArray(e.detail?.envelope) ? [...e.detail.envelope] : null, keys: Object.keys(e.detail ?? {}), atHome: e.detail?.atHome, frame: e.detail?.frame?.index ?? null, canvas: c ? [c.width, c.height] : null}); }, true);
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
        // The scene's own word on its buffer and on the fallback's steps so far. Not read at every picture: see the head.
        const quality = () => page.evaluate(() => { const r = document.getElementById('priorbeat-heart')?.priorbeatReadout?.(), c = document.querySelector('#priorbeat-heart canvas');
          return {canvas: c ? [c.width, c.height] : null, css: c ? [c.clientWidth, c.clientHeight] : null, ratio: r?.canvas?.pixelRatio ?? null, log: (r?.quality?.log ?? []).map(e => ({...e}))}; });
        const size = c => c ? c.join('x') : 'none', step = e => e.kind + ' ' + e.from + ' to ' + e.to + ' atFrame ' + e.atFrame;
        const atRest = await quality();

        // The control as it stands in the room.
        const read = () => page.evaluate(() => {
          const box = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(v => Math.round(v * 100) / 100); };
          const all = [...document.querySelectorAll('[data-reset-view]')], el = all[0];
          if (!el) return {count: 0};
          const line = el.closest('section'), controls = [...line.querySelectorAll('button,select,input')], speed = [...line.querySelectorAll('select')].at(-1);
          const b = box(el), at = document.elementFromPoint((b[0] + b[2]) / 2, (b[1] + b[3]) / 2), look = getComputedStyle(el), svg = el.querySelector('svg'), other = line.querySelector('button:not([data-reset-view]) svg');
          const stroke = g => g ? (({strokeWidth, strokeLinecap, strokeLinejoin, fill}) => ({strokeWidth, strokeLinecap, strokeLinejoin, fill, box: (r => [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10])(g.getBoundingClientRect())}))(getComputedStyle(g)) : null;
          return {count: all.length, kind: el.dataset.resetView, text: el.textContent, name: el.getAttribute('aria-label') ?? el.textContent, disabled: el.disabled || el.getAttribute('aria-disabled') === 'true', native: el.disabled, aria: el.getAttribute('aria-disabled'), box: b, line: line.getAttribute('aria-label'), lineBox: box(line),
            last: controls.at(-1) === el, lastChild: el.parentElement.lastElementChild === el, speedBox: speed ? box(speed) : null, others: controls.filter(c => c !== el).map(c => [c.tagName.toLowerCase(), ...box(c)]),
            hit: at === el || el.contains(at), opacity: look.opacity, font: look.fontSize, border: ['Top', 'Right', 'Bottom', 'Left'].map(s => look['border' + s + 'Width'] + ' ' + look['border' + s + 'Style'] + ' ' + look['border' + s + 'Color']).filter((v, i, a) => a.indexOf(v) === i).join(' / '),
            speedBorder: speed ? (l => l.borderTopWidth + ' ' + l.borderTopStyle + ' ' + l.borderTopColor)(getComputedStyle(speed)) : null, speedFont: speed ? getComputedStyle(speed).fontSize : null, cursor: look.cursor, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, radius: look.borderTopLeftRadius, glyph: stroke(svg), otherGlyph: stroke(other),
            window: [innerWidth, innerHeight], drawnKeys: window.__d.at(-1)?.keys ?? null, atHome: window.__d.at(-1)?.atHome};
        });
        const c = await read();
        const row = {where, control: c, presses: [], errors};
        report.rows.push(row);
        if (c.count !== 1) { fault(where, 'controls in the room: ' + c.count); continue; }
        const w = c.box[2] - c.box[0], h = c.box[3] - c.box[1], hasFact = c.drawnKeys?.includes('atHome') ?? false;
        console.log(where, '| line "' + c.line + '" | the control:', c.kind, JSON.stringify(c.text), '| accessible name', JSON.stringify(c.name), '| box', JSON.stringify(c.box), '(' + round(w) + ' by ' + round(h) + ')',
          '| the canvas when home was taken ' + size(atRest.canvas) + ' (css ' + size(atRest.css) + '), pixelRatio ' + atRest.ratio + ', quality.log ' + atRest.log.length + (atRest.log.length ? ' [' + atRest.log.map(step).join('; ') + ']' : ''),
          '| last control of the line', c.last, '| speed control', JSON.stringify(c.speedBox), '| font', c.font, '(the speed control\'s font ' + c.speedFont + ')', '| border', c.border, 'radius', c.radius, '(the speed control\'s border ' + c.speedBorder + ')', '| opacity', c.opacity, '| disabled', c.disabled, '(native ' + c.native + ', aria-disabled ' + JSON.stringify(c.aria) + ')', reduced ? '| the page says reduce motion: ' + c.reduced : '');
        console.log('   the line', JSON.stringify(c.lineBox), '| its other controls', JSON.stringify(c.others), c.glyph ? '| glyph ' + JSON.stringify(c.glyph) + ' | the row\'s other glyph ' + JSON.stringify(c.otherGlyph) : '');
        console.log('   the drawn event\'s detail keys', JSON.stringify(c.drawnKeys), '|', hasFact ? 'it carries atHome = ' + c.atHome + ' at home' : 'it carries NO atHome: the disabled state cannot be read here, the control must be enabled');
        if (!c.last || !c.lastChild) fault(where, 'not the last control of the line');
        if (!c.speedBox || c.box[0] < c.speedBox[2]) fault(where, 'not right of the speed control');
        if (c.speedFont && c.font !== c.speedFont) fault(where, 'the control\'s font size ' + c.font + ' is not the speed control\'s ' + c.speedFont);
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
        if (reduced && !c.reduced) fault(where, 'the page does not say reduce motion');
        if (c.native) fault(where, 'carries the native disabled');
        const state = () => page.evaluate(() => { const el = document.querySelector('[data-reset-view]'), look = getComputedStyle(el), a = document.activeElement;
          return {focus: a === el ? 'the control' : a?.tagName.toLowerCase() ?? null, native: el.disabled, aria: el.getAttribute('aria-disabled'), opacity: look.opacity, cursor: look.cursor, tabIndex: el.tabIndex, sent: window.__k.filter(k => k.what.includes('"view"')).length}; });
        const all = [['the control, by pointer', async () => { await page.mouse.click((c.box[0] + c.box[2]) / 2, (c.box[1] + c.box[3]) / 2); }],
          ['the control, by Enter', async () => { await page.locator('[data-reset-view]').focus(); await page.keyboard.press('Enter'); }],
          ['the control, by Space', async () => { await page.locator('[data-reset-view]').focus(); await page.keyboard.press('Space'); }],
          ['the key R', async () => { await page.keyboard.press('r'); }]];
        const ways = reduced ? all.slice(0, 1) : all;
        for (const [how, press] of ways) {
          // Away by hand: a turn and a zoom on the heart.
          await page.mouse.move(cx, cy); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(cx + i * 20, cy); await wait(30); } await page.mouse.up();
          await page.mouse.wheel(0, -240);
          const away = await rest(), moved = away ? round(Math.max(...away.map((v, i) => Math.abs(v - home[i])))) : null;
          const q0 = await quality();
          const before = await page.evaluate(() => ({d: window.__d.length, k: window.__k.length, disabled: (el => el ? el.disabled || el.getAttribute('aria-disabled') === 'true' : null)(document.querySelector('[data-reset-view]')), atHome: window.__d.at(-1)?.atHome}));
          await press();
          const end = Date.now() + 20000; let back = null;
          while (Date.now() < end) {
            back = await page.evaluate(([m, home]) => { const t = window.__k[m.k]?.at ?? null, after = t === null ? [] : window.__d.slice(m.d).filter(d => d.at >= t);
              const i = after.findIndex(d => d.envelope && d.envelope.every((v, j) => Math.abs(v - home[j]) <= 0.5)); return i < 0 ? null : {t, i, after: after.slice(0, i + 1)}; }, [before, home]);
            if (back) break; await wait(200);
          }
          await wait(700);
          const after = await page.evaluate(m => ({said: window.__k.slice(m.k).map(k => k.what), focus: document.activeElement?.hasAttribute('data-reset-view') ? 'the control' : document.activeElement?.tagName.toLowerCase() ?? null,
            disabled: (el => el ? el.disabled || el.getAttribute('aria-disabled') === 'true' : null)(document.querySelector('[data-reset-view]')), atHome: window.__d.at(-1)?.atHome, late: window.__d.slice(m.d).map(d => d.envelope),
            all: (t => t === null ? [] : window.__d.slice(m.d).filter(d => d.at >= t).map(d => ({ms: Math.round((d.at - t) * 10) / 10, frame: d.frame, canvas: d.canvas, envelope: d.envelope})))(window.__k[m.k]?.at ?? null)}), before);
          const q1 = await quality();
          // The pictures the count rests on: up to the home picture, or every picture since the press where it never came home.
          const counted = back ? after.all.slice(0, back.i + 1) : after.all, newSteps = q1.log.slice(q0.log.length);
          const changed = counted.findIndex((d, i) => size(d.canvas) !== size(i ? counted[i - 1].canvas : q0.canvas));
          // A step of the pixel ratio is told by the canvas's size alone; any other kind by its atFrame against the pictures' frame indices.
          const stepIn = changed >= 0 || newSteps.some(e => e.kind !== 'pixel-ratio' && counted.some(d => d.frame !== null && d.frame >= e.atFrame));
          const stepLine = 'canvas at the press ' + size(q0.canvas) + ', pixelRatio ' + q0.ratio + ', quality.log ' + q0.log.length + ' | the counted pictures: ' + counted.map((d, i) => '#' + (i + 1) + ' +' + d.ms + ' ms frame ' + d.frame + ' canvas ' + size(d.canvas) + (d.envelope ? '' : ' NO ENVELOPE')).slice(0, 12).join(', ') + (counted.length > 12 ? ', and ' + (counted.length - 12) + ' more' : '')
            + ' | after the reading: canvas ' + size(q1.canvas) + ', pixelRatio ' + q1.ratio + ', quality.log ' + q1.log.length + (newSteps.length ? ' (new: ' + newSteps.map(step).join('; ') + ')' : '')
            + ' | A STEP BETWEEN THE PRESS AND THE ' + (back ? 'HOME PICTURE' : 'LAST PICTURE') + ': ' + (stepIn ? 'YES' + (changed >= 0 ? ', the canvas\'s size first differs at picture #' + (changed + 1) : ', by the log\'s atFrame alone') : 'no' + (newSteps.length ? ' (the new step fell after the counted pictures)' : ''));
          const byKey = how.includes('Enter') || how.includes('Space'), want = byKey ? '{"view":"reset","atOnce":true}' : '{"view":"reset"}';
          const resets = after.said.filter(x => x.includes('"view":"reset"')).length, ms = back ? round(back.after[back.i].at - back.t) : null, bare = back ? back.after.filter(d => !d.envelope).length : null;
          const stayed = back ? near(after.late.filter(Boolean).at(-1), home) : false;
          const one = {how, movedAwayPx: moved, said: after.said, resets, homeAfterMs: ms, pictures: back ? back.i + 1 : null, picturesWithoutEnvelope: bare, stayedHome: stayed, disabledBefore: before.disabled, disabledAfter: after.disabled, focusAfter: after.focus,
            atThePress: q0, afterTheReading: q1, counted: counted.slice(0, 40), newSteps, stepBetween: stepIn, canvasFirstDiffersAtPicture: changed >= 0 ? changed + 1 : null, home, lastEnvelope: after.late.filter(Boolean).at(-1) ?? null};
          row.presses.push(one);
          console.log('   ' + how, '| away by', moved, 'px of envelope | said', JSON.stringify(after.said), '| home again:', back ? (back.i === 0 ? 'AT ONCE, in the first picture, ' : 'over ') + ms + ' ms, ' + (back.i + 1) + ' picture(s)' + (bare ? ', ' + bare + ' of them without an envelope' : '') : 'NOT in 20 s',
            '| still home 0.7 s later', stayed, '| control disabled before/after', before.disabled + '/' + after.disabled, hasFact ? '| atHome before/after ' + before.atHome + '/' + after.atHome : '', '| focus after:', after.focus);
          if (moved === null || moved <= 0.5) fault(where, how + ': the hand did not move the view away (' + moved + ')');
          if (how !== 'the key R' && resets !== 1) fault(where, how + ': sent the reset ' + resets + ' times');
          if (how !== 'the key R' && resets === 1 && !after.said.includes(want)) fault(where, how + ': said ' + JSON.stringify(after.said) + ', not ' + want);
          console.log('      ' + stepLine);
          if (!back) console.log('      the envelope taken as home ' + JSON.stringify(home.map(round)) + ' | the last envelope read ' + JSON.stringify((after.late.filter(Boolean).at(-1) ?? []).map(round)) + ' | the canvas when home was taken ' + size(atRest.canvas) + ', now ' + size(q1.canvas));
          if (byKey && back && back.i !== 0) {
            const w = where + ': ' + how + ': the control said ' + JSON.stringify(after.said) + ' and the view was home in picture ' + (back.i + 1) + ', ' + ms + ' ms' + ' | a step between: ' + (stepIn ? 'YES' : 'no');
            // Every picture before the home one carried no envelope: nothing says where the view was in them.
            if (bare === back.i) { report.unproven.push(w + ' | the ' + bare + ' picture(s) before it carried no envelope'); console.log('   UNPROVEN', w, '| the', bare, 'picture(s) before it carried no envelope'); }
            else fault(where, how + ': a key-made press was not home in the first picture: picture ' + (back.i + 1) + ', ' + ms + ' ms | a step between: ' + (stepIn ? 'YES' : 'no'));
          }
          // Reduced motion, by pointer (a key-made press is judged above): the same rule for a picture without an envelope.
          if (reduced && !byKey && back && back.i !== 0) {
            const w = where + ': ' + how + ': under reduced motion the view was home in picture ' + (back.i + 1) + ', ' + ms + ' ms | a step between: ' + (stepIn ? 'YES' : 'no');
            if (bare === back.i) { report.unproven.push(w + ' | the ' + bare + ' picture(s) before it carried no envelope'); console.log('   UNPROVEN', w, '| the', bare, 'picture(s) before it carried no envelope'); }
            else fault(where, how + ': under reduced motion the view travelled, ' + ms + ' ms over ' + (back.i + 1) + ' pictures | a step between: ' + (stepIn ? 'YES' : 'no'));
          }
          if (how === 'the key R' && resets !== 0) fault(where, how + ': the page sent a reset of its own');
          if (!back) fault(where, how + ': the view did not come home in 20 s');
          else if (!stayed) fault(where, how + ': the view did not stay home');
          if (!hasFact && (before.disabled || after.disabled)) fault(where, how + ': disabled without the fact');
          if (hasFact && (before.disabled !== (before.atHome === true) || after.disabled !== (after.atHome === true))) fault(where, how + ': disabled does not follow atHome');
        }
        if (!reduced) {
          // The control that turns disabled while it holds the focus. Where the scene's event says `atHome`, the reading is REAL:
          // the heart is turned away by hand, the control is focused and pressed by Enter, and the scene's own pictures say home.
          // Where it does not, it is a FIXTURE and says so on every line: the last real picture is sent again from the heart's
          // element with `atHome: true` added.
          const tag = hasFact ? 'REAL' : 'FIXTURE';
          const say = (what, s) => console.log('   ' + tag, what, '| focus:', s.focus, '| native disabled', s.native, '| aria-disabled', JSON.stringify(s.aria), '| opacity', s.opacity, '| cursor', s.cursor, '| tabIndex', s.tabIndex);
          const again = on => page.evaluate(on => { window.__fix = on; const {atHome, ...rest} = window.__last ?? {};
            document.getElementById('priorbeat-heart').dispatchEvent(new CustomEvent('priorbeat:drawn', {bubbles: true, detail: on ? {...rest, atHome: true} : rest})); }, on);
          const turnAway = async () => { await page.mouse.move(cx, cy); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(cx + i * 20, cy); await wait(30); } await page.mouse.up(); await rest(); };
          if (hasFact) await turnAway();
          await page.locator('[data-reset-view]').focus();
          const f0 = await state(); say('the control focused, the view ' + (hasFact ? 'turned away by hand' : 'as it stands'), f0);
          if (hasFact) { await page.keyboard.press('Enter'); await rest(); } else { await again(true); await wait(200); }
          const f1 = await state(); say(hasFact ? 'after Enter on it, the view home and the scene saying atHome: true' : 'one picture later that says atHome: true', f1);
          await page.keyboard.press('Enter'); await page.keyboard.press('Space'); await page.mouse.click((c.box[0] + c.box[2]) / 2, (c.box[1] + c.box[3]) / 2); await wait(300);
          const f2 = await state(); say('after Enter, Space and a pointer press on the disabled control: resets sent ' + (f2.sent - f1.sent), f2);
          await page.evaluate(() => [...document.querySelector('[data-reset-view]').closest('section').querySelectorAll('select')].at(-1).focus());
          await page.keyboard.press('Tab');
          const f3 = await state(); say('Tab from the speed control', f3);
          if (hasFact) await turnAway(); else { await again(false); await wait(200); }
          const f4 = await state(); say(hasFact ? 'the view turned away by hand again (the press on the heart takes the focus)' : 'one picture later that says nothing of home', f4);
          row[hasFact ? 'real' : 'fixture'] = {focused: f0, turnedDisabled: f1, pressed: f2, tabbedTo: f3, enabledAgain: f4};
          if (f0.focus !== 'the control') fault(where, tag + ': the control did not take the focus');
          if (f0.aria === 'true' || f0.native) fault(where, tag + ': disabled before the view came home');
          if (f1.aria !== 'true' || f1.native) fault(where, tag + ': turned disabled it carries native disabled ' + f1.native + ', aria-disabled ' + JSON.stringify(f1.aria));
          if (f1.focus !== 'the control') fault(where, tag + ': the focused control turned disabled and is no longer document.activeElement (the focus is on ' + f1.focus + ')');
          if (f1.opacity !== '0.35' || f1.cursor !== 'default') fault(where, tag + ': the disabled look is opacity ' + f1.opacity + ', cursor ' + f1.cursor);
          if (hasFact && f1.sent - f0.sent !== 1) fault(where, tag + ': Enter on the focused control sent ' + (f1.sent - f0.sent) + ' reset(s)');
          if (f2.sent !== f1.sent) fault(where, tag + ': a press on the disabled control sent ' + (f2.sent - f1.sent) + ' reset(s)');
          if (f2.focus !== 'the control') fault(where, tag + ': a press on the disabled control moved the focus to ' + f2.focus);
          if (f3.focus !== 'the control') fault(where, tag + ': Tab from the speed control does not reach the disabled control (the focus is on ' + f3.focus + ')');
          if (f4.native || f4.aria === 'true' || f4.opacity !== '1') fault(where, tag + ': not enabled again (native ' + f4.native + ', aria-disabled ' + JSON.stringify(f4.aria) + ', opacity ' + f4.opacity + ')');
          if (!hasFact && f4.focus !== 'the control') fault(where, tag + ': enabled again, the focus is on ' + f4.focus);
        }
        if (errors.length) fault(where, 'page errors ' + JSON.stringify(errors));
      } catch (e) { fault(where, 'ERROR ' + e.message + ' ' + JSON.stringify(errors)); }
      finally { await context.close(); }
    }
  }
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
console.log(report.faults.length ? 'FAULTS ' + report.faults.length : 'no faults', '| unproven (no envelope in the pictures before the home one)', report.unproven.length, '| output', out);
process.exit(report.faults.length ? 1 : 0);
