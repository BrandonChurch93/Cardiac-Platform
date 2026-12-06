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
// WHERE THE COUNT STARTS (the lead's ruling, 9:43 PM MT, 5 December 2026): "THE COUNT STARTS AT THE CLICK. For every press, by
// pointer or by key, the first counted picture is the first one after the click event the browser gives the control, heard by
// the smoke's own listener (nothing in the product). Not the key down, and not the control's own message." The browser gives a
// press by Space to the control at the key's release and a press by Enter at the key down; the page cannot answer a press the
// browser has not yet given it, and a count from the control's own message would hide a message sent late. The key R is no
// press of the control and the browser gives no click for it: its count starts at the key down, as it did. Before and after are
// told by the order in which this page heard the events (one running number for all of them), not by their times.
// A HELD KEY (the lead, 9:46 PM MT, 5 December 2026: "one press held over two pictures heard, on the moving page of the first
// screen at each size"): after the other presses, Space is pressed on the control and let go only when the page has heard two
// pictures since the key went down; the hold is counted in pictures heard in the run, in no typed time. A person holds a key
// longer than the automation does. The pictures drawn while the key is held stand before the click and are not counted; the
// press is judged as every key-made press is. Where two pictures do not come in 20 s the press is a fault that says NOT MADE.
// It is made on a moving page only: the page is asked for two pictures, and whether a held page (?studyFrame) would draw them
// while it waits is not read here.
// A key-made press that is not home in the first picture is a FAULT (the strict count). What stands for home in a picture that
// carries no envelope is ruled in the lines that follow, and the strict count is read with them.
// A PICTURE WITHOUT AN ENVELOPE (the lead's ruling, 10:39 PM MT, 5 December 2026). The scene sends a picture's envelope only when
// it holds a finished box for that picture's view; a picture of a new view can come without one. Left unjudged, a reset that
// travelled through such pictures read UNPROVEN and the run ended 0: a hole. So: "The counted pictures carry the event's
// `atHome` as the event said it", and "A bare picture before the home one is judged by the scene's word. `atHome` false is a
// FAULT in the words you have for it ... `atHome` true is home BY THE SCENE'S WORD ALONE: printed so on the row, counted apart
// in the last line, exit 0." Where every picture before the first one with the home envelope came without an envelope: one
// that says `atHome` false makes the press a fault, in the strict count's own words with the picture named; where each says
// true the press is home by the scene's word alone. "So that the scene's word is not taken on trust: for every picture heard
// while a press is read that carries an envelope and says `atHome` true, the envelope is the home one within the 0.5 px you
// already use; if not, a FAULT in its own words. One way only: an envelope at home with `atHome` false is not a fault (the end
// of a pointer's travel)." That is asked of every picture heard between the reading before a press and the reading after it,
// for every way of pressing, the key R too. "UNPROVEN remains only where the event has no `atHome` at all, and there it is a
// failure: exit 1, in its own words." On the key R's rows `atHome` is printed beside a bare picture and judged no further.
// WHERE THE CODE IS NARROWER OR WIDER THAN THE WORDS QUOTED ABOVE (said at the lead's order, 11:40 PM MT, 5 December 2026):
// - "A bare picture before the home one is judged by the scene's word": the scene's word is asked only where EVERY picture
//   before the home one is bare (`judge`: where one of them carries an envelope the press is the fault it was, and no word is
//   asked), and only of a key-made press (Enter, Space, Space held) and of a pointer's press under reduced motion (the two
//   calls of `judge`). A pointer's press with motion on travels, so there, as on the key R's rows, `atHome` is printed beside
//   a bare picture and judged no further.
// - "printed so on the row": the words HOME BY THE SCENE'S WORD ALONE are printed on a line of their own under the row.
// - "UNPROVEN remains only where the event has no `atHome` at all": as the code has it, a press is UNPROVEN where no bare
//   picture before the home one said false and at least one of them carried no boolean `atHome`; a mix of true and none is
//   UNPROVEN too. A false on any of them is the fault, whatever the others carried.
// The frame-rate fallback: with every picture the canvas's own width and height are noted (two attributes, no read of the
// scene). The scene's readout (canvas.pixelRatio, quality.log) is read when "home" is taken, at each press, and after each
// press's reading, not at every picture: one read takes tens of ms here and would itself lower the rate it asks about. A step
// is placed by the picture at which the canvas's size first differs, and by the log's new entries with their own `atFrame`
// beside the frame index of each picture counted.
// Beside each counted picture that came without an envelope (the lead, 5 December 2026): the canvas's box, the readout's word on
// the canvas (buffer and ratio), read at that picture and only there, while a press is read. The heart's own word for the
// surface's detail is not read here: a smoke reads the page as the product does, and nothing in the product reads that word.
// The cursor: disabled, the control's computed cursor must be the enabled control's and the product's dot (index.html's, read
// on the page's root element), a picture by address; 'default' or an arrow is a fault. The disabled look is opacity 0.35 alone.
// The scale (the lead's order C, 5 December 2026): where the control stands in the heartbeat line, the width of the line's scale
// (the trace and the scrubber) is read and printed beside the least (config layout.phone.beatScaleMinPx), with whether the
// rate's words are drawn, their own width and the line's gap. Faults: a scale under the least; words not drawn where the line
// would hold them and the least; words not drawn that are no longer in the page; and the words read both ways in the frames
// since the load (each frame is asked before it is painted: words drawn and then taken away would show there). Drawn or
// not is read from the words' own box (in the line's flow, or held out of it); the page carries no mark for this smoke.
// THE LATE FONT (the lead's rule, 8:18 PM MT, 5 December 2026: "The words are decided before the first picture, and decided again
// when a font comes, as a resize decides them again, and at no other time. So the frames from load until the font comes are of
// one kind, and the frames after it are of one kind and are what the rule gives with the widths read after. Anything else is
// 'drawn one way and then the other' and stands as a fault."). After a size's pages, on fresh held pages: the font is held back by
// this smoke's own route (every request for a .woff or .woff2 waits; nothing in the product is changed), the line is read, the
// font is let go, and the line is read again two frames after the page's fonts are ready; no other wait. Read at the size
// itself, and at THE EDGE: the narrowest window of this size's height at which the words are drawn with the font held back,
// found at run time by halving between 320 px and 1920 px and printed, and the window 1 px under it. Faults: the words against
// the line as measured, before the font and after it; and a change of the words in the frames that no font's coming stands
// before (each frame is asked, and each change is kept with how many times the fonts had come by then). A reading the smoke
// could not make (the font was not held back, or did not come, or the edge's two windows read the same) is a fault that says
// NOT MADE. Where a screen has no rate's words at a size, or no edge between 320 px and 1920 px, there is nothing to read; it is
// printed and counted, and is no fault.
// THE TIMES OF A PRESS (print only; the lead, 9:01 PM and 9:43 PM MT, 5 December 2026): beside the counted pictures, what the
// page heard from the reading before the press up to the first counted picture, in the order it was heard and numbered so: the
// key going down, the key's release, the click, the control's own message, each picture drawn before the count starts, and the
// first counted picture; each with its time from where the count starts. And beside the canvas, the scene's own frame.settled
// and scene.drawn, read where the readout is already read. Nothing is judged on them.
//
// Run after `npm run build`, from the repo root:
//   node src/app/hairlines/smoke-reset.mjs <new folder outside the repo>
// HAIRLINE_SMOKE_SIZES (wide,medium,tablet,phone), HAIRLINE_SMOKE_SCREENS (codes) and HAIRLINE_SMOKE_PAGES (held,moving) narrow it.
// HAIRLINE_SMOKE_MORE_SIZES (as 375x667,360x640) adds sizes the config does not name; they are read after the config's own.
// HAIRLINE_SMOKE_PAGES given empty reads no page of the control (the late font alone); HAIRLINE_SMOKE_FONT=off leaves the late font out.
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
const fontStep = (process.env.HAIRLINE_SMOKE_FONT ?? 'on') !== 'off';
const touch = cfg.layout.minTouchPx, medium = cfg.layout.breakpoints.medium, word = 'Reset view';
const round = n => n === null || n === undefined ? null : Math.round(n * 10) / 10, wait = ms => new Promise(r => setTimeout(r, ms));
const near = (a, b) => !!a && !!b && a.every((v, i) => Math.abs(v - b[i]) <= 0.5);
const server = await preview({logLevel: 'error', preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const commit = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
const report = {BUILT: commit, rows: [], font: [], faults: [], byWord: [], unproven: []};
const fault = (where, what) => { report.faults.push(where + ': ' + what); console.log('   FAULT', where + ':', what); };
console.log('BUILT, dist of', commit, '| home = the heart\'s envelope in the drawn event within 0.5 px of the envelope before any hand');

const path = code => cfg.routes.app + cfg.screens.find(s => s.code === code).address;

try {
  const more = list('HAIRLINE_SMOKE_MORE_SIZES', '').map(s => [s, s.split('x').map(Number)]);
  for (const [name, size] of [...Object.entries(cfg.layout.sizes).filter(([name]) => sizes.includes(name)), ...more]) {
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height], wantGlyph = width < medium;
    const runs = codes.flatMap(code => kinds.map(kind => ({code, kind, reduced: false})));
    if (kinds.length) runs.push({code: codes[0], kind: kinds.includes('moving') ? 'moving' : kinds[0], reduced: true});
    for (const {code, kind, reduced} of runs) {
      const where = [name + ' ' + width + 'x' + height, code, kind, ...(reduced ? ['REDUCED MOTION'] : [])].join(' | ');
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, reducedMotion: reduced ? 'reduce' : 'no-preference'});
      await context.addInitScript(() => {
        window.__d = []; window.__k = []; window.__up = []; window.__c = []; window.__n = 0; window.__marks = [];
        // Where the count of a press starts: the click the browser gave the control, the first since the reading before the press `m`;
        // for the key R, which is no press of the control, the key going down. Null where none was heard.
        window.__zero = (m, byClick) => (byClick ? window.__c[m.c] : window.__k[m.k]) ?? null;
        // The rate's words in every frame, asked before the frame is painted: whether they lie in the line's flow (drawn) or are held out of it
        // (the sheet's rule for a screen reader's words). Each change is kept, in order.
        const frame = () => { const el = document.querySelector('[data-beat-rate]'), m = !el ? null : getComputedStyle(el).position === 'absolute' ? 'not drawn' : 'drawn'; if (m !== null && window.__marks.at(-1) !== m) window.__marks.push(m); requestAnimationFrame(frame); };
        requestAnimationFrame(frame);
        // The window hears a picture before the page does. While the fixture is on, every picture is made to say "at home".
        window.addEventListener('priorbeat:drawn', e => { if (window.__fix && e.detail && typeof e.detail === 'object') e.detail.atHome = true; window.__last = e.detail; }, true);
        window.addEventListener('priorbeat:drawn', e => { const c = document.querySelector('#priorbeat-heart canvas');
          const envelope = Array.isArray(e.detail?.envelope) ? [...e.detail.envelope] : null;
          // Beside a picture that came without an envelope, while a press is read (the lead, 5 December 2026): the canvas's box, the readout's
          // word on the canvas (its buffer and ratio), both at that picture. Printed; nothing is judged on it.
          const bare = envelope || !window.__watch ? null : (() => { const heart = document.getElementById('priorbeat-heart'), b = c?.getBoundingClientRect(); let r = null; try { r = heart?.priorbeatReadout?.() ?? null; } catch (error) { r = {error: String(error)}; }
            return {box: b ? [b.left, b.top, b.width, b.height].map(v => Math.round(v * 10) / 10) : null, readoutCanvas: r?.error ? r : r?.canvas ? JSON.parse(JSON.stringify(r.canvas)) : null}; })();
          window.__d.push({n: ++window.__n, at: performance.now(), envelope, keys: Object.keys(e.detail ?? {}), atHome: e.detail?.atHome, frame: e.detail?.frame?.index ?? null, canvas: c ? [c.width, c.height] : null, bare}); }, true);
        window.addEventListener('keydown', e => window.__k.push({n: ++window.__n, at: performance.now(), what: 'key ' + e.key}), true);
        // The key's release, kept apart from what the press said: printed with its time, nothing is judged on it.
        window.addEventListener('keyup', e => window.__up.push({n: ++window.__n, at: performance.now(), what: 'the release of key ' + e.key}), true);
        // The click the browser gives the control, heard at the window before the page's own handlers hear it.
        window.addEventListener('click', e => { if (e.target instanceof Element && e.target.closest('[data-reset-view]')) window.__c.push({n: ++window.__n, at: performance.now(), what: 'the click'}); }, true);
        window.addEventListener('priorbeat:controls', e => window.__k.push({n: ++window.__n, at: performance.now(), what: JSON.stringify(e.detail)}), true);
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
          return {canvas: c ? [c.width, c.height] : null, css: c ? [c.clientWidth, c.clientHeight] : null, ratio: r?.canvas?.pixelRatio ?? null, log: (r?.quality?.log ?? []).map(e => ({...e})), settled: r?.frame?.settled ?? null, drawn: r?.scene?.drawn ?? null}; });
        const size = c => c ? c.join('x') : 'none', step = e => e.kind + ' ' + e.from + ' to ' + e.to + ' atFrame ' + e.atFrame;
        // The scene's own words on its pictures, as the readout gave them at that read. Printed; nothing is judged on them.
        const scene = q => 'frame.settled ' + q.settled + ', scene.drawn ' + q.drawn;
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
            beat: (() => { if (!line.hasAttribute('data-beat-line')) return null; const scale = line.querySelector('input[type="range"]')?.closest('label'), rate = line.querySelector('[data-beat-rate]'), range = rate ? document.createRange() : null; range?.selectNodeContents(rate);
              return {scalePx: scale ? scale.getBoundingClientRect().width : null, mark: !rate ? null : getComputedStyle(rate).position === 'absolute' ? 'not drawn' : 'drawn', words: rate?.textContent ?? null, wordsPx: range ? range.getBoundingClientRect().width : null, boxPx: rate ? rate.getBoundingClientRect().width : null,
                gapPx: parseFloat(getComputedStyle(line).columnGap) || 0, linePx: line.getBoundingClientRect().width, marks: [...window.__marks]}; })(),
            window: [innerWidth, innerHeight], drawnKeys: window.__d.at(-1)?.keys ?? null, atHome: window.__d.at(-1)?.atHome};
        });
        const c = await read();
        const row = {where, control: c, presses: [], errors};
        report.rows.push(row);
        if (c.count !== 1) { fault(where, 'controls in the room: ' + c.count); continue; }
        const w = c.box[2] - c.box[0], h = c.box[3] - c.box[1], hasFact = c.drawnKeys?.includes('atHome') ?? false;
        console.log(where, '| line "' + c.line + '" | the control:', c.kind, JSON.stringify(c.text), '| accessible name', JSON.stringify(c.name), '| box', JSON.stringify(c.box), '(' + round(w) + ' by ' + round(h) + ')',
          '| the canvas when home was taken ' + size(atRest.canvas) + ' (css ' + size(atRest.css) + '), pixelRatio ' + atRest.ratio + ', quality.log ' + atRest.log.length + (atRest.log.length ? ' [' + atRest.log.map(step).join('; ') + ']' : '') + ', ' + scene(atRest),
          '| last control of the line', c.last, '| speed control', JSON.stringify(c.speedBox), '| font', c.font, '(the speed control\'s font ' + c.speedFont + ')', '| border', c.border, 'radius', c.radius, '(the speed control\'s border ' + c.speedBorder + ')', '| opacity', c.opacity, '| disabled', c.disabled, '(native ' + c.native + ', aria-disabled ' + JSON.stringify(c.aria) + ')', reduced ? '| the page says reduce motion: ' + c.reduced : '');
        console.log('   the line', JSON.stringify(c.lineBox), '| its other controls', JSON.stringify(c.others), c.glyph ? '| glyph ' + JSON.stringify(c.glyph) + ' | the row\'s other glyph ' + JSON.stringify(c.otherGlyph) : '');
        console.log('   the drawn event\'s detail keys', JSON.stringify(c.drawnKeys), '|', hasFact ? 'it carries atHome = ' + c.atHome + ' at home' : 'it carries NO atHome: the disabled state cannot be read here, the control must be enabled');
        if (c.beat) { const b = c.beat, least = cfg.layout.phone?.beatScaleMinPx, r2 = n => n === null ? null : Math.round(n * 100) / 100;
          console.log('   the scale of the line', r2(b.scalePx), 'px wide | the least (config layout.phone.beatScaleMinPx)', least, '| the line', r2(b.linePx), 'px, its gap', b.gapPx, 'px | the rate\'s words', JSON.stringify(b.words),
            b.mark === null ? '| the record has no rate' : b.mark === 'drawn' ? '| DRAWN, ' + r2(b.wordsPx) + ' px wide' : '| NOT DRAWN, in the page for a screen reader in a box ' + r2(b.boxPx) + ' px wide; drawn they would take ' + r2(b.wordsPx) + ' px and leave the scale ' + r2(b.scalePx - b.wordsPx - b.gapPx) + ' px',
            '| the words in the frames since the load', JSON.stringify(b.marks));
          if (typeof least !== 'number') fault(where, 'config key layout.phone.beatScaleMinPx is missing');
          else { if (b.scalePx === null || b.scalePx < least) fault(where, 'the scale is ' + r2(b.scalePx) + ' px wide, under the least ' + least);
            if (b.mark === 'not drawn' && b.scalePx - b.wordsPx - b.gapPx >= least) fault(where, 'the rate\'s words are not drawn though the line would hold them and a scale of ' + r2(b.scalePx - b.wordsPx - b.gapPx) + ' px');
            if (b.mark === 'not drawn' && !b.words) fault(where, 'the rate\'s words are not drawn and not in the page'); }
          if (b.marks.length > 1) fault(where, 'the rate\'s words were drawn one way and then the other in the frames since the load, at one size: ' + JSON.stringify(b.marks)); }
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
          return {focus: a === el ? 'the control' : a?.tagName.toLowerCase() ?? null, native: el.disabled, aria: el.getAttribute('aria-disabled'), opacity: look.opacity, cursor: look.cursor, dot: getComputedStyle(document.documentElement).cursor, tabIndex: el.tabIndex, sent: window.__k.filter(k => k.what.includes('"view"')).length}; });
        const all = [['the control, by pointer', async () => { await page.mouse.click((c.box[0] + c.box[2]) / 2, (c.box[1] + c.box[3]) / 2); }],
          ['the control, by Enter', async () => { await page.locator('[data-reset-view]').focus(); await page.keyboard.press('Enter'); }],
          ['the control, by Space', async () => { await page.locator('[data-reset-view]').focus(); await page.keyboard.press('Space'); }],
          ['the key R', async () => { await page.keyboard.press('r'); }]];
        // Space held over two pictures heard since the key went down, then let go. It answers how many it heard, for the fault below.
        const held = ['the control, by Space held over two pictures', async () => { await page.locator('[data-reset-view]').focus();
          const from = await page.evaluate(() => window.__n); await page.keyboard.down('Space');
          const end = Date.now() + 20000; let pictures = 0;
          while (Date.now() < end && pictures < 2) pictures = await page.evaluate(from => { const down = window.__k.find(k => k.n > from && k.what === 'key  '); return down ? window.__d.filter(d => d.n > down.n).length : 0; }, from);
          await page.keyboard.up('Space'); return pictures; }];
        const ways = reduced ? all.slice(0, 1) : kind === 'moving' && code === codes[0] ? [...all, held] : all;
        for (const [how, press] of ways) {
          // The count starts at the click the browser gives the control; for the key R, which the browser gives no click, at the key down.
          const byClick = how !== 'the key R';
          // The event's `atHome` as the event said it: true, false, or none where the event carried no such key.
          const word = v => typeof v === 'boolean' ? String(v) : 'none';
          // Away by hand: a turn and a zoom on the heart.
          await page.mouse.move(cx, cy); await page.mouse.down(); for (let i = 1; i <= 8; i++) { await page.mouse.move(cx + i * 20, cy); await wait(30); } await page.mouse.up();
          await page.mouse.wheel(0, -240);
          const away = await rest(), moved = away ? round(Math.max(...away.map((v, i) => Math.abs(v - home[i])))) : null;
          const q0 = await quality();
          const before = await page.evaluate(() => ({d: window.__d.length, k: window.__k.length, c: window.__c.length, n: window.__n, disabled: (el => el ? el.disabled || el.getAttribute('aria-disabled') === 'true' : null)(document.querySelector('[data-reset-view]')), atHome: window.__d.at(-1)?.atHome}));
          await page.evaluate(() => { window.__watch = true; });
          const heldOver = await press();
          if (how === held[0] && heldOver < 2) fault(where, how + ': NOT MADE: ' + heldOver + ' picture(s) were heard in 20 s with the key held');
          const end = Date.now() + 20000; let back = null;
          while (Date.now() < end) {
            back = await page.evaluate(([m, home, byClick]) => { const zero = window.__zero(m, byClick), after = zero === null ? [] : window.__d.slice(m.d).filter(d => d.n > zero.n);
              const i = after.findIndex(d => d.envelope && d.envelope.every((v, j) => Math.abs(v - home[j]) <= 0.5)); return i < 0 ? null : {t: zero.at, i, after: after.slice(0, i + 1)}; }, [before, home, byClick]);
            if (back) break; await wait(200);
          }
          await wait(700);
          const after = await page.evaluate(([m, byClick, home]) => (zero => ({said: window.__k.slice(m.k).map(k => k.what), zero: zero !== null,
            // What the page heard since the reading before the press, in the order it was heard (the running number): the key, its release,
            // the click, the control's message; the pictures up to the first counted one. Each with its time from where the count starts
            // (from the first of them where no start was heard).
            heard: (() => { const pictures = window.__d.slice(m.d), first = zero === null ? null : pictures.find(d => d.n > zero.n) ?? null;
              const list = [...window.__k.slice(m.k), ...window.__up.filter(u => u.n > m.n), ...window.__c.slice(m.c),
                ...pictures.filter(d => first ? d.n <= first.n : zero === null).map(d => ({n: d.n, at: d.at, what: d === first ? 'counted picture #1' : zero === null ? 'a picture' : 'a picture before the count starts, not counted'}))].sort((a, b) => a.n - b.n);
              const t = zero?.at ?? list[0]?.at ?? 0; return list.map(e => ({what: e.what, ms: Math.round((e.at - t) * 10) / 10})); })(),
            focus: document.activeElement?.hasAttribute('data-reset-view') ? 'the control' : document.activeElement?.tagName.toLowerCase() ?? null,
            disabled: (el => el ? el.disabled || el.getAttribute('aria-disabled') === 'true' : null)(document.querySelector('[data-reset-view]')), atHome: window.__d.at(-1)?.atHome, late: window.__d.slice(m.d).map(d => d.envelope),
            all: zero === null ? [] : window.__d.slice(m.d).filter(d => d.n > zero.n).map(d => ({ms: Math.round((d.at - zero.at) * 10) / 10, frame: d.frame, canvas: d.canvas, envelope: d.envelope, bare: d.bare, atHome: d.atHome})),
            // The scene's word, not taken on trust: every picture heard since the reading before the press that carries an envelope and
            // says `atHome` true, and whose envelope is not the home one within 0.5 px. Its place is among the pictures heard since then.
            wordWrong: window.__d.slice(m.d).map((d, i) => ({d, i})).filter(({d}) => d.envelope && d.atHome === true && !d.envelope.every((v, j) => Math.abs(v - home[j]) <= 0.5))
              .map(({d, i}) => ({heard: i + 1, frame: d.frame, envelope: d.envelope, offPx: Math.round(Math.max(...d.envelope.map((v, j) => Math.abs(v - home[j]))) * 10) / 10}))}))(window.__zero(m, byClick)), [before, byClick, home]);
          await page.evaluate(() => { window.__watch = false; });
          const q1 = await quality();
          // The pictures the count rests on: up to the home picture, or every picture since the press where it never came home.
          const counted = back ? after.all.slice(0, back.i + 1) : after.all, newSteps = q1.log.slice(q0.log.length);
          const changed = counted.findIndex((d, i) => size(d.canvas) !== size(i ? counted[i - 1].canvas : q0.canvas));
          // A step of the pixel ratio is told by the canvas's size alone; any other kind by its atFrame against the pictures' frame indices.
          const stepIn = changed >= 0 || newSteps.some(e => e.kind !== 'pixel-ratio' && counted.some(d => d.frame !== null && d.frame >= e.atFrame));
          const stepLine = 'heard, in the order heard, timed from ' + (!after.zero ? 'the first of them (NO START OF THE COUNT WAS HEARD)' : byClick ? 'the click' : 'the key down') + ' (print only): '
            + (after.heard.length ? after.heard.map((h, i) => (i + 1) + ' ' + h.what + ' ' + (h.ms >= 0 ? '+' : '') + h.ms + ' ms').join(', ') : 'nothing')
            + ' | canvas at the press ' + size(q0.canvas) + ', pixelRatio ' + q0.ratio + ', quality.log ' + q0.log.length + ', ' + scene(q0) + ' | the counted pictures: ' + counted.map((d, i) => '#' + (i + 1) + ' +' + d.ms + ' ms frame ' + d.frame + ' canvas ' + size(d.canvas) + (d.envelope ? '' : ' NO ENVELOPE, atHome ' + word(d.atHome) + (d.bare ? ' (the canvas\'s box ' + JSON.stringify(d.bare.box) + ', the readout\'s canvas ' + JSON.stringify(d.bare.readoutCanvas) + ')' : ' (nothing read beside it)'))).slice(0, 12).join(', ') + (counted.length > 12 ? ', and ' + (counted.length - 12) + ' more' : '')
            + ' | after the reading: canvas ' + size(q1.canvas) + ', pixelRatio ' + q1.ratio + ', quality.log ' + q1.log.length + ', ' + scene(q1) + (newSteps.length ? ' (new: ' + newSteps.map(step).join('; ') + ')' : '')
            + ' | A STEP BETWEEN THE PRESS AND THE ' + (back ? 'HOME PICTURE' : 'LAST PICTURE') + ': ' + (stepIn ? 'YES' + (changed >= 0 ? ', the canvas\'s size first differs at picture #' + (changed + 1) : ', by the log\'s atFrame alone') : 'no' + (newSteps.length ? ' (the new step fell after the counted pictures)' : ''));
          const byKey = how.includes('Enter') || how.includes('Space'), want = byKey ? '{"view":"reset","atOnce":true}' : '{"view":"reset"}';
          const resets = after.said.filter(x => x.includes('"view":"reset"')).length, ms = back ? round(back.after[back.i].at - back.t) : null, bare = back ? back.after.filter(d => !d.envelope).length : null;
          const stayed = back ? near(after.late.filter(Boolean).at(-1), home) : false;
          const one = {how, movedAwayPx: moved, said: after.said, heard: after.heard, resets, homeAfterMs: ms, pictures: back ? back.i + 1 : null, picturesWithoutEnvelope: bare, stayedHome: stayed, atHomeBeforeTheHomePicture: back ? back.after.slice(0, back.i).map(d => word(d.atHome)) : null, sceneWordWrong: after.wordWrong.slice(0, 40), disabledBefore: before.disabled, disabledAfter: after.disabled, focusAfter: after.focus,
            atThePress: q0, afterTheReading: q1, counted: counted.slice(0, 40), newSteps, stepBetween: stepIn, canvasFirstDiffersAtPicture: changed >= 0 ? changed + 1 : null, home, lastEnvelope: after.late.filter(Boolean).at(-1) ?? null};
          row.presses.push(one);
          console.log('   ' + how, '| away by', moved, 'px of envelope | said', JSON.stringify(after.said), '| home again:', back ? (back.i === 0 ? 'AT ONCE, in the first picture, ' : 'over ') + ms + ' ms, ' + (back.i + 1) + ' picture(s)' + (bare ? ', ' + bare + ' of them without an envelope' : '') : 'NOT in 20 s',
            '| still home 0.7 s later', stayed, '| control disabled before/after', before.disabled + '/' + after.disabled, hasFact ? '| atHome before/after ' + before.atHome + '/' + after.atHome : '', '| focus after:', after.focus);
          if (moved === null || moved <= 0.5) fault(where, how + ': the hand did not move the view away (' + moved + ')');
          if (!after.zero) fault(where, how + ': NOT MADE: ' + (byClick ? 'no click on the control was heard' : 'no key down was heard') + ', so no picture is counted');
          if (how !== 'the key R' && resets !== 1) fault(where, how + ': sent the reset ' + resets + ' times');
          if (how !== 'the key R' && resets === 1 && !after.said.includes(want)) fault(where, how + ': said ' + JSON.stringify(after.said) + ', not ' + want);
          console.log('      ' + stepLine);
          if (!back) console.log('      the envelope taken as home ' + JSON.stringify(home.map(round)) + ' | the last envelope read ' + JSON.stringify((after.late.filter(Boolean).at(-1) ?? []).map(round)) + ' | the canvas when home was taken ' + size(atRest.canvas) + ', now ' + size(q1.canvas));
          // The pictures before the first one with the home envelope. One of them with an envelope: the view was seen away, the fault as
          // it was. Every one of them bare: judged by the scene's word, the event's `atHome` (the lead, 10:39 PM MT, 5 December 2026).
          // false on any: the same fault, naming the picture. true on each: home BY THE SCENE'S WORD ALONE, counted apart. An event
          // with no `atHome` at all: UNPROVEN, a failure.
          const judge = (seen, wasHome) => {
            const pre = back.after.slice(0, back.i), said = pre.map(d => word(d.atHome)), tail = ' | a step between: ' + (stepIn ? 'YES' : 'no');
            if (bare !== back.i) { fault(where, how + ': ' + seen + tail); return; }
            const away = said.flatMap((v, i) => v === 'false' ? ['#' + (i + 1)] : []), w = where + ': ' + how + ': ' + wasHome + tail;
            if (away.length) fault(where, how + ': ' + seen + tail + ' | picture(s) ' + away.join(', ') + ' carried no envelope and the scene said it was not home (atHome false)');
            else if (said.includes('none')) { const u = w + ' | the ' + bare + ' picture(s) before it carried no envelope and the event carried no atHome: nothing says where the view was'; report.unproven.push(u); console.log('   UNPROVEN, A FAILURE', u); }
            else { const b = w + ' | the ' + bare + ' picture(s) before it carried no envelope and each said atHome true'; report.byWord.push(b); console.log('   HOME BY THE SCENE\'S WORD ALONE, in the first picture:', b); }
          };
          if (byKey && back && back.i !== 0) judge('a key-made press was not home in the first picture: picture ' + (back.i + 1) + ', ' + ms + ' ms',
            'the control said ' + JSON.stringify(after.said) + ' and the home envelope came in picture ' + (back.i + 1) + ', ' + ms + ' ms');
          // Reduced motion, by pointer (a key-made press is judged above): the same rule for a picture without an envelope.
          if (reduced && !byKey && back && back.i !== 0) judge('under reduced motion the view travelled, ' + ms + ' ms over ' + (back.i + 1) + ' pictures',
            'under reduced motion the home envelope came in picture ' + (back.i + 1) + ', ' + ms + ' ms');
          // The scene's word against the envelope, on every picture heard while this press was read; one way only.
          if (after.wordWrong.length) fault(where, how + ': the scene said atHome true on ' + after.wordWrong.length + ' picture(s) whose envelope was not the home one within 0.5 px; the first: picture ' + after.wordWrong[0].heard
            + ' heard since the reading before the press, frame ' + after.wordWrong[0].frame + ', envelope ' + JSON.stringify(after.wordWrong[0].envelope.map(round)) + ', off by ' + after.wordWrong[0].offPx + ' px from home ' + JSON.stringify(home.map(round)));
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
          if (f1.opacity !== '0.35') fault(where, tag + ': the disabled look is opacity ' + f1.opacity);
          // The cursor (the lead's ruling, 5 December 2026): disabled, the control's computed cursor is the enabled control's and is the product's
          // dot (index.html's, read on the page's root element): a picture by address, not 'default', not an arrow.
          const short = c => c.length > 60 ? c.slice(0, 24) + '…' + c.slice(-24) : c;
          console.log('   ' + tag, 'the cursor | enabled (focused, away)', short(f0.cursor), '| disabled', short(f1.cursor), '| enabled again', short(f4.cursor), '| the product\'s dot on the root element', short(f1.dot),
            '| disabled = enabled:', f1.cursor === f0.cursor && f1.cursor === f4.cursor, '| disabled = the dot:', f1.cursor === f1.dot, '| the dot is a picture:', f1.dot.startsWith('url('));
          if (f1.cursor !== f0.cursor || f1.cursor !== f4.cursor) fault(where, tag + ': the disabled control\'s cursor ' + short(f1.cursor) + ' is not the enabled control\'s (' + short(f0.cursor) + ' before, ' + short(f4.cursor) + ' after)');
          if (f1.cursor !== f1.dot || !f1.dot.startsWith('url(')) fault(where, tag + ': the disabled control\'s cursor ' + short(f1.cursor) + ' is not the product\'s dot (' + short(f1.dot) + ')');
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
    if (fontStep) {
      // THE LATE FONT: see the head of this file. Fresh pages of their own; the control's pages above are not touched.
      const least = cfg.layout.phone?.beatScaleMinPx, r2 = n => n === null || n === undefined ? null : Math.round(n * 100) / 100;
      const open = async (code, w) => {
        const context = await browser.newContext({viewport: {width: w, height}, deviceScaleFactor: 1});
        await context.addInitScript(() => {
          // How many times the page's fonts have said a load is done, and the words in every frame beside that count, asked before the
          // frame is painted: each change of either is kept, in order. This listener is set before any of the page's own.
          window.__came = 0; window.__seen = [];
          document.fonts.addEventListener('loadingdone', () => { window.__came++; });
          const frame = () => { const el = document.querySelector('[data-beat-rate]'), mark = !el ? null : getComputedStyle(el).position === 'absolute' ? 'not drawn' : 'drawn', last = window.__seen.at(-1);
            if (mark !== null && (!last || last.mark !== mark || last.came !== window.__came)) window.__seen.push({mark, came: window.__came}); requestAnimationFrame(frame); };
          requestAnimationFrame(frame);
        });
        const page = await context.newPage(), errors = [], held = {asked: 0};
        page.on('pageerror', e => errors.push(e.message));
        const gate = new Promise(r => { held.release = r; });
        // The font held back by this smoke's own route, and by nothing in the product: every request for a font file waits here.
        await page.route(/\.woff2?(\?|$)/, async route => { held.asked++; await gate; await route.continue().catch(() => {}); });
        await page.goto(base + path(code) + '?studyFrame=19', {waitUntil: 'commit'});
        await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 60000});
        const rest = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        const read = () => page.evaluate(() => { const rate = document.querySelector('[data-beat-rate]'), line = rate?.parentElement, scale = line?.querySelector('input[type="range"]')?.closest('label'), range = rate ? document.createRange() : null; range?.selectNodeContents(rate);
          return {fonts: document.fonts.status, came: window.__came, rate: !!rate, words: rate?.textContent ?? null, mark: !rate ? null : getComputedStyle(rate).position === 'absolute' ? 'not drawn' : 'drawn',
            scalePx: scale ? scale.getBoundingClientRect().width : null, wordsPx: range ? range.getBoundingClientRect().width : null, gapPx: line ? parseFloat(getComputedStyle(line).columnGap) || 0 : null, linePx: line ? line.getBoundingClientRect().width : null,
            seen: window.__seen.map(s => ({...s}))}; });
        await rest();
        return {context, page, errors, held, rest, read};
      };
      // The words against the line as it is measured, in the state the words are in: drawn, the scale is no narrower than the least;
      // not drawn, the line would not hold them and a scale of the least.
      const agrees = b => b.mark === 'drawn' ? b.scalePx >= least : b.scalePx - b.wordsPx - b.gapPx < least;
      const say = b => 'fonts ' + b.fonts + ', loads done ' + b.came + ' | words ' + JSON.stringify(b.words) + ' ' + b.mark.toUpperCase() + ', their own width ' + r2(b.wordsPx) + ' px | scale ' + r2(b.scalePx) + ' px | gap ' + b.gapPx + ' | line ' + r2(b.linePx) + ' px'
        + (b.mark === 'not drawn' ? ' | drawn they would leave the scale ' + r2(b.scalePx - b.wordsPx - b.gapPx) + ' px' : '');
      // One held page from the font held back to the font come, read and judged. It answers whether the page had the rate's words.
      const late = async (code, w, what) => {
        const where = [name + ' ' + width + 'x' + height, code, 'THE LATE FONT', what + ' ' + w + 'x' + height].join(' | ');
        let p = null;
        try {
          p = await open(code, w);
          const early = await p.read();
          if (!early.rate) { console.log(where, '| the record has no rate\'s words here: nothing to read'); report.font.push({where, read: false, why: 'no rate\'s words'}); return false; }
          p.held.release(); await p.page.evaluate(() => document.fonts.ready.then(() => null)); await p.rest();
          const after = await p.read(), row = {where, read: true, fontRequestsHeld: p.held.asked, early, after, changed: early.mark !== after.mark};
          report.font.push(row);
          console.log(where, '| font requests held', p.held.asked);
          console.log('   FONT HELD BACK:', say(early));
          console.log('   FONT COME     :', say(after), '| the font changed the words\' width by', r2(after.wordsPx - early.wordsPx), 'px | the words changed:', row.changed ? 'YES, ' + early.mark + ' to ' + after.mark : 'no');
          console.log('   the words in the frames since the load, each with the loads done by then:', after.seen.map(s => s.mark + ' (' + s.came + ')').join(', ') || 'none');
          if (typeof least !== 'number') { fault(where, 'config key layout.phone.beatScaleMinPx is missing'); return true; }
          if (early.fonts !== 'loading' || early.came !== 0 || p.held.asked === 0) fault(where, 'NOT MADE: the font was not held back (document.fonts ' + early.fonts + ', loads done ' + early.came + ', font requests held ' + p.held.asked + ')');
          else if (after.fonts !== 'loaded' || after.came === 0) fault(where, 'NOT MADE: the font did not come (document.fonts ' + after.fonts + ', loads done ' + after.came + ')');
          else {
            if (!agrees(early)) fault(where, 'before the font the rate\'s words are ' + early.mark + ' against the line as measured then (scale ' + r2(early.scalePx) + ' px, words ' + r2(early.wordsPx) + ' px, gap ' + early.gapPx + ', least ' + least + ')');
            if (!agrees(after)) fault(where, 'after the font the rate\'s words are ' + after.mark + ' against the line as measured then (scale ' + r2(after.scalePx) + ' px, words ' + r2(after.wordsPx) + ' px, gap ' + after.gapPx + ', least ' + least + ')');
            // The frames: between two comings of a font the words are of one kind. A change with no coming before it is the fault.
            const loose = after.seen.filter((s, i) => i > 0 && s.mark !== after.seen[i - 1].mark && s.came === after.seen[i - 1].came);
            if (loose.length) fault(where, 'the rate\'s words were drawn one way and then the other with no font\'s coming between: ' + after.seen.map(s => s.mark + ' (' + s.came + ')').join(', '));
            if (after.seen.length && after.seen.at(-1).mark !== after.mark) fault(where, 'the last frame asked says ' + after.seen.at(-1).mark + ' and the page read after it says ' + after.mark);
          }
          if (p.errors.length) fault(where, 'page errors ' + JSON.stringify(p.errors));
          return true;
        } catch (e) { fault(where, 'ERROR ' + e.message); return true; }
        finally { p?.held.release(); await p?.context.close(); }
      };
      let on = null;
      for (const code of codes) if (await late(code, width, 'this size') && on === null) on = code;
      // THE EDGE, on the first screen that has the rate's words at this size: with the font held back, the narrowest window of this
      // size's height at which the words are drawn, found by halving between 320 px and 1920 px; then two fresh pages, at that width
      // and 1 px under it. No width here is typed: the edge is where the page puts it in this run.
      const where = [name + ' ' + width + 'x' + height, on ?? 'no screen', 'THE LATE FONT', 'THE EDGE'].join(' | ');
      if (on === null) { console.log(where, '| no screen read here has the rate\'s words: nothing to read'); report.font.push({where, read: false, why: 'no rate\'s words'}); }
      else {
        let edge = null, why = null, made = true, seek = null;
        try {
          seek = await open(on, width);
          const at = async w => { await seek.page.setViewportSize({width: w, height}); await seek.rest(); return (await seek.read()).mark; };
          const first = await seek.read();
          if (first.fonts !== 'loading' || first.came !== 0) { why = 'the font was not held back (document.fonts ' + first.fonts + ', loads done ' + first.came + ')'; made = false; }
          else { let lo, hi;   // lo: not drawn, hi: drawn
            if (first.mark === 'drawn') { hi = width; lo = 320; if (lo >= hi || await at(lo) === 'drawn') why = 'the words are drawn at every width from 320 px to ' + width + ' px'; }
            else { lo = width; hi = 1920; if (lo >= hi || await at(hi) !== 'drawn') why = 'the words are not drawn at any width from ' + width + ' px to 1920 px'; }
            if (!why) { while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (await at(mid) === 'drawn') hi = mid; else lo = mid; }
              const pair = [await at(hi), await at(lo)], still = await seek.read();
              if (still.fonts !== 'loading' || still.came !== 0) { why = 'the font came while the edge was sought'; made = false; }
              else if (pair[0] !== 'drawn' || pair[1] !== 'not drawn') { why = 'asked again, ' + hi + ' px says ' + pair[0] + ' and ' + lo + ' px says ' + pair[1]; made = false; }
              else edge = hi; } }
        } catch (e) { why = 'ERROR ' + e.message; made = false; }
        finally { seek?.held.release(); await seek?.context.close(); }
        if (edge === null) { report.font.push({where, read: false, why});
          if (made) console.log(where, '| no edge between 320 px and 1920 px: ' + why + ': nothing to read'); else fault(where, 'NOT MADE: ' + why); }
        else {
          console.log(where, '| found in this run: ' + edge + ' px, the narrowest window ' + height + ' px high at which the words are drawn with the font held back');
          report.font.push({where, read: true, edgePx: edge});
          const before = report.font.length;
          await late(on, edge, 'the edge'); await late(on, edge - 1, '1 px under the edge');
          const [a, b] = report.font.slice(before).map(r => r.early?.mark ?? null);
          if (a !== 'drawn' || b !== 'not drawn') fault(where, 'NOT MADE: on fresh pages with the font held back the words at ' + edge + ' px are ' + a + ' and at ' + (edge - 1) + ' px ' + b);
        }
      }
    }
  }
} finally { await browser.close(); await new Promise(r => server.httpServer.close(r)); }
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
if (fontStep) console.log('the late font: read ' + report.font.filter(r => r.early).length + ' page(s), the words changed when the font came on ' + report.font.filter(r => r.changed).length + ' | nothing to read ' + report.font.filter(r => !r.read).length + ' | the edges found in this run: ' + (report.font.filter(r => r.edgePx).map(r => r.where.split(' | ')[0] + ' ' + r.edgePx + ' px').join(', ') || 'none'));
console.log(report.faults.length ? 'FAULTS ' + report.faults.length : 'no faults', '| home by the scene\'s word alone (no envelope in the pictures before the home one, each saying atHome true)', report.byWord.length,
  '| UNPROVEN, a failure (no envelope in them and no atHome in the event)', report.unproven.length, '| output', out);
process.exit(report.faults.length || report.unproven.length ? 1 : 0);
