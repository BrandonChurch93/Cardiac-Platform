// Why a label stands or does not, BUILT: the dist of the checkout, served by vite's preview, with the sites config
// holds. No site, frame or row is made up here.
//
// At each of the four sizes, on FI-4 (HAIRLINE_SMOKE_SCREENS for others), a page that moves from load and a page held
// for study (?studyFrame), it reads:
//   (a) each label of the screen: in the page or not, and for one that is not, the solver's own reason. The reason is
//       not printed by the product, so the layer's own code (frame.ts, labels.ts, surfaces.ts, bundled as they stand
//       into the output folder) is run here on what the BUILT page gives: the last drawn event that carries an
//       envelope, the marked surfaces, the rows (each with its panel's box and its middle line, asked of the page by
//       the layer's own rowMiddle, as the layer asks), the measured words. The answer counts only where the same run gives
//       the labels the page shows, each within 0.5 px of where the page shows it, and the rows' lines the page shows,
//       each ending within 0.5 px of where the page ends it; the script prints which it met;
//   (b) on the moving page, when the first picture came, when the first picture with an envelope came, and when the
//       first part of a label came into the page: so, whether labels stand in the first picture or wait for the first
//       envelope;
//   (c) which rows of the page name a source ([data-hairline-source]) and which lines of kind "source" are in the
//       page; and, marked WHAT-IF and not a product reading, what the layer's own code gives on the same BUILT inputs
//       if the Channel 1 row named a site (HAIRLINE_SMOKE_ROW_ANCHOR, default speed-channel-entrance);
//   also: every line and circle of the layer with the marks it carries (and any without one); the keys of a site in
//   the drawn event (whether the scene's `visibleThroughBeat` is among them, the word the layer goes by); what the
//   scene's readout says of each site when asked for `visible` (the readout's own name), and how long that read takes beside an ordinary one.
//
// Run after `npm run build`, from the repo root:
//   node src/app/hairlines/smoke-why.mjs <new folder outside the repo>
// HAIRLINE_SMOKE_SIZES (wide,medium,tablet,phone), HAIRLINE_SMOKE_SCREENS (codes) and HAIRLINE_SMOKE_PAGES (moving,held) narrow it.
import {preview} from 'vite';
import {build} from 'rolldown';
import {chromium} from 'playwright-core';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';

const out = resolve(process.argv[2] ?? '');
if (!process.argv[2] || existsSync(out) || out.startsWith(resolve('.') + '/')) throw Error('Give a new folder outside the repo');
mkdirSync(out, {recursive: true});
const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
const list = (name, all) => (process.env[name] ?? all).split(',').map(s => s.trim()).filter(Boolean);
const sizes = list('HAIRLINE_SMOKE_SIZES', 'wide,medium,tablet,phone'), codes = list('HAIRLINE_SMOKE_SCREENS', 'FI-4'), kinds = list('HAIRLINE_SMOKE_PAGES', 'moving,held');
const rowAnchor = process.env.HAIRLINE_SMOKE_ROW_ANCHOR ?? 'speed-channel-entrance';
const r1 = n => n === null || n === undefined ? null : Math.round(n * 10) / 10, wait = ms => new Promise(r => setTimeout(r, ms));

// The layer's own code, as it stands in the checkout, for Node.
const entry = join(out, 'layer-entry.mjs'), here = p => JSON.stringify(resolve(p));
writeFileSync(entry, `export * from ${here('src/app/hairlines/frame.ts')};\nexport {labelsFor} from ${here('src/app/hairlines/labels.ts')};\nexport {inTheWay} from ${here('src/app/hairlines/surfaces.ts')};\nexport {resolveSpacing} from ${here('src/app/hairlines/solver.ts')};\n`);
await build({input: entry, platform: 'node', logLevel: 'silent', output: {file: join(out, 'layer.mjs'), format: 'esm'}});
const layer = await import(pathToFileURL(join(out, 'layer.mjs')).href);
// The layer's own `rowMiddle`, as it stands, for the page: the layer asks the page which pixels a row touches, so that question
// is asked in the page here too. A row given to the solver without its panel and its middle is not the row the page gave it.
const entryInPage = join(out, 'layer-in-page-entry.mjs');
writeFileSync(entryInPage, `export {rowMiddle} from ${here('src/app/hairlines/frame.ts')};\n`);
await build({input: entryInPage, platform: 'browser', logLevel: 'silent', output: {file: join(out, 'layer-in-page.js'), format: 'iife', name: '__hairlineInPage'}});
const rowMiddleForPage = readFileSync(join(out, 'layer-in-page.js'), 'utf8') + '\n;globalThis.__hairlineInPage = __hairlineInPage;';

const server = await preview({logLevel: 'error', preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const commit = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
const report = {BUILT: commit, pages: [], faults: []};
const fault = (where, what) => { report.faults.push(where + ': ' + what); console.log('   FAULT', where + ':', what); };
console.log('BUILT, dist of', commit, '| the reasons are the layer\'s own code run on what the BUILT page gives');
const path = code => cfg.routes.app + cfg.screens.find(s => s.code === code).address;

try {
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!sizes.includes(name)) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    for (const code of codes) for (const kind of kinds) {
      const where = [name + ' ' + width + 'x' + height, code, kind].join(' | '), state = cfg.screens.find(s => s.code === code).heartState;
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1});
      await context.addInitScript(() => {
        window.__n = 0; window.__e = 0; window.__first = null; window.__firstEnvelope = null; window.__last = null; window.__parts = []; window.__before = 0;
        document.addEventListener('priorbeat:drawn', e => {
          const d = e.detail, has = Array.isArray(d?.envelope), at = performance.now();
          window.__n++; if (has) window.__e++;
          const copy = () => JSON.parse(JSON.stringify(d));
          if (!window.__first) window.__first = {at, nth: window.__n, detail: copy()};
          if (has && !window.__firstEnvelope) window.__firstEnvelope = {at, nth: window.__n, detail: copy()};
          if (has) window.__last = {at, nth: window.__n, detail: copy()};
        }, true);
        new MutationObserver(records => {
          for (const record of records) for (const node of record.addedNodes) {
            if (node.nodeType !== 1 || !node.hasAttribute?.('data-hairline-part')) continue;
            if (!window.__e) window.__before++;
            window.__parts.push({at: performance.now(), id: node.getAttribute('data-hairline-id'), part: node.getAttribute('data-hairline-part'), pictures: window.__n, envelopes: window.__e});
          }
        }).observe(document, {childList: true, subtree: true});
      });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      try {
        await page.goto(base + path(code) + (kind === 'held' ? '?studyFrame=19' : ''));
        await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 60000});
        // Until the page's parts stop changing: the same list of parts and states, read twice 2 s apart, after an envelope has come.
        const partsNow = () => page.evaluate(() => window.__e ? [...document.querySelectorAll('[data-hairline-layer] [data-hairline-part]')].map(el => el.getAttribute('data-hairline-id') + '/' + el.getAttribute('data-hairline-part') + '/' + el.getAttribute('data-hairline-state')).sort().join() : null);
        let settled = null;
        for (const end = Date.now() + 40000; Date.now() < end;) { const a = await partsNow(); await wait(2000); const b = await partsNow(); if (a !== null && a === b) { settled = b; break; } }
        if (settled === null) fault(where, 'the labels did not come to rest in 40 s');

        await page.evaluate(rowMiddleForPage);
        const read = await page.evaluate(([mediumQuery, texts]) => {
          const boxOf = el => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
          const layerEl = document.querySelector('[data-hairline-layer]');
          const clippers = el => { const list = []; for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.overflowX !== 'visible' || s.overflowY !== 'visible') list.push(p); } return list; };
          const cut = el => clippers(el).reduce((b, by) => { const c = boxOf(by); return [Math.max(b[0], c[0]), Math.max(b[1], c[1]), Math.min(b[2], c[2]), Math.min(b[3], c[3])]; }, boxOf(el));
          const surfaces = [...document.querySelectorAll('[data-layout-role]')].filter(el => el.getAttribute('aria-hidden') !== 'true' && !layerEl?.contains(el)).map(el => ({role: el.getAttribute('data-layout-role'), box: cut(el)})).filter(s => s.box[2] > s.box[0] && s.box[3] > s.box[1]);
          const parts = [...(layerEl?.querySelectorAll('[data-hairline-part]') ?? [])].map(el => ({tag: el.tagName.toLowerCase(), id: el.getAttribute('data-hairline-id'), part: el.getAttribute('data-hairline-part'), kind: el.getAttribute('data-hairline-kind'), state: el.getAttribute('data-hairline-state'),
            class: el.getAttribute('class'), idAttr: el.getAttribute('id'), box: boxOf(el), text: el.tagName === 'SPAN' ? el.textContent : null, html: el.tagName === 'SPAN' ? null : el.outerHTML}));
          const unmarked = [...(layerEl?.querySelectorAll('svg *') ?? [])].filter(el => !el.hasAttribute('data-hairline-part')).map(el => el.outerHTML.slice(0, 200));
          // The words measured as the layer measures them: a copy of a label that stands, with the other words in it.
          const model = layerEl?.querySelector('[data-hairline-part="label"]'), measured = {};
          if (model) for (const [id, text] of texts) { const m = model.cloneNode(false); m.removeAttribute('data-hairline-part'); m.removeAttribute('data-hairline-id'); m.style.visibility = 'hidden'; m.style.left = '0px'; m.style.top = '0px'; m.textContent = text; model.parentElement.appendChild(m); const b = m.getBoundingClientRect(); measured[id] = {width: Math.ceil(b.width), height: Math.ceil(b.height)}; m.remove(); }
          // Each row that names a source, as the layer reads it (index.tsx): its box, its panel's box, what clips it, and two points on its middle line.
          const sourceRows = [...document.querySelectorAll('[data-hairline-source]')].map(el => { const box = boxOf(el), panel = el.closest('[data-layout-role]');
            return {anchor: el.getAttribute('data-hairline-source'), box, panel: panel ? boxOf(panel) : null, panelHidden: panel?.getAttribute('aria-hidden') === 'true', clips: clippers(el).map(boxOf),
              middle: window.__hairlineInPage.rowMiddle(box, (x, y) => document.elementsFromPoint(x, y).some(hit => el.contains(hit)))}; });
          const findings = [...document.querySelectorAll('section[aria-label="Wave findings"] dl > div')].map(el => { const panel = el.closest('[data-layout-role]'); return {name: el.querySelector('dt')?.textContent, highlight: el.getAttribute('data-highlight'), box: boxOf(el), panel: panel ? boxOf(panel) : null, panelHidden: panel?.getAttribute('aria-hidden') === 'true', clips: clippers(el).map(boxOf)}; });
          const host = document.getElementById('priorbeat-heart'), time = ask => { const t = performance.now(); const got = host.priorbeatReadout?.(ask); return {ms: performance.now() - t, got}; };
          const plain = [1, 2, 3, 4, 5].map(() => time(undefined).ms), asked = [1, 2, 3, 4, 5].map(() => time({visible: true}));
          return {viewport: {width: document.documentElement.clientWidth, height: document.documentElement.clientHeight}, wider: matchMedia(mediumQuery).matches, coarse: matchMedia('(pointer: coarse)').matches,
            surfaces, parts, unmarked, measured, hasModel: !!model, sourceRows, findings, n: window.__n, e: window.__e, first: window.__first, firstEnvelope: window.__firstEnvelope, last: window.__last, firstParts: window.__parts.slice(0, 12), before: window.__before,
            readout: {plainMs: plain, visibleMs: asked.map(a => a.ms), version: asked[0].got?.version ?? null, anchors: (asked.at(-1).got?.anchors ?? []).map(a => ({id: a.id, facing: a.facing, visible: a.visible, screen: a.screen}))}};
        }, [layer.mediumQuery, layer.labelsFor(code, state).map(l => [l.id, l.text])]);
        await page.screenshot({path: join(out, [name, code, kind].join('-') + '.png')});

        const labels = layer.labelsFor(code, state), drawn = read.last ? layer.readDrawn(read.last.detail) : null;
        const row = {where, ...read, labels: labels.map(l => l.id), last: read.last && {at: read.last.at, nth: read.last.nth}, lastDetail: read.last?.detail ?? null};
        report.pages.push(row);
        console.log(where + ' | labels of the screen ' + JSON.stringify(labels.map(l => l.id + ' "' + l.text + '"')) + ' | pictures so far ' + read.n + ', with an envelope ' + read.e);
        if (!drawn) { fault(where, 'no drawn event with an envelope to read'); continue; }
        const site = read.last.detail.anchors?.[0];
        console.log('   the drawn event: keys ' + JSON.stringify(Object.keys(read.last.detail)) + ' | a site\'s keys ' + JSON.stringify(site ? Object.keys(site) : []) + ' | carries the scene\'s visibleThroughBeat: ' + (site ? 'visibleThroughBeat' in site : 'no site'));
        console.log('   sites in the event: ' + read.last.detail.anchors.map(a => a.id + ' at ' + (a.screen ? a.screen.map(r1).join(',') : 'none') + ' facing ' + a.facing + ('visibleThroughBeat' in a ? ' visibleThroughBeat ' + a.visibleThroughBeat : '')).join(' | '));
        console.log('   the readout asked for visible (version ' + read.readout.version + '): ' + read.readout.anchors.map(a => a.id + ' facing ' + a.facing + ' visible ' + a.visible).join(' | '));
        console.log('   the readout\'s time, 5 reads each: ordinary ' + read.readout.plainMs.map(r1).join(', ') + ' ms | asked for visible ' + read.readout.visibleMs.map(r1).join(', ') + ' ms');

        // (b) the first picture, the first envelope, the first part.
        if (kind === 'moving') {
          const p = read.firstParts[0];
          console.log('   (b) first picture at ' + r1(read.first?.at) + ' ms, with an envelope: ' + Array.isArray(read.first?.detail?.envelope) + ', sites in it ' + (read.first?.detail?.anchors?.length ?? 0)
            + ' | first picture with an envelope: number ' + read.firstEnvelope?.nth + ' at ' + r1(read.firstEnvelope?.at) + ' ms'
            + ' | first part of a label in the page: ' + (p ? p.id + '/' + p.part + ' at ' + r1(p.at) + ' ms, after ' + p.pictures + ' picture(s), ' + p.envelopes + ' with an envelope' : 'none')
            + ' | parts that came before any envelope: ' + read.before);
          if (read.before) fault(where, 'a part of a label came into the page before any envelope');
        }

        // (a) the layer's own code on the page's inputs.
        const panels = read.surfaces.filter(s => layer.inTheWay(s.role));
        // The rows as the layer gives them to its solver: only those a visitor can see, each with its panel's box and its middle line.
        const sourceRows = read.sourceRows.filter(r => !r.panelHidden && layer.rowSeen(r.box, [...(r.panel ? [r.panel] : []), ...r.clips])).map(r => ({anchor: r.anchor, box: r.box, panel: r.panel, middle: r.panel ? r.middle : null}));
        const scene = rows => ({viewport: read.viewport, drawn, labels, sizes: read.measured, panels, rows, spots: [], touch: layer.touchSize(read.wider, read.coarse), mediumOrWider: read.wider});
        const solved = layer.layOut(scene(sourceRows));
        const inPage = read.parts.filter(p => p.part === 'label').map(p => p.id).sort(), shown = solved.solution.shown.map(s => s.id).sort();
        const far = solved.solution.shown.map(s => { const p = read.parts.find(x => x.part === 'label' && x.id === s.id); return p ? Math.max(Math.abs(p.box[0] - s.box[0]), Math.abs(p.box[1] - s.box[1])) : Infinity; });
        // The rows' lines: the same lines in the page as from the code, each ending on its row within 0.5 px (the other end follows the tissue).
        const number = (html, name) => Number(html?.match(new RegExp(' ' + name + '="([^"]*)"'))?.[1] ?? NaN);
        const rowLines = solved.sources.map(s => { const p = read.parts.find(x => x.part === 'line' && x.id === s.id); return {id: s.id, code: s.line[1], page: p ? [number(p.html, 'x2'), number(p.html, 'y2')] : null}; });
        const linesInPage = read.parts.filter(p => p.part === 'line' && p.kind === 'source').map(p => p.id).sort();
        const rowsAgree = JSON.stringify(linesInPage) === JSON.stringify(rowLines.map(l => l.id).sort()) && rowLines.every(l => l.page && Math.abs(l.page[0] - l.code[0]) <= 0.5 && Math.abs(l.page[1] - l.code[1]) <= 0.5);
        const agrees = read.hasModel && JSON.stringify(inPage) === JSON.stringify(shown) && far.every(d => d <= 0.5) && rowsAgree;
        console.log('   (a) in the page: ' + JSON.stringify(inPage) + ' | the layer\'s code on the page\'s inputs shows ' + JSON.stringify(solved.solution.shown.map(s => s.id + ' on the ' + s.rail + ' rail')) + ' and hides ' + JSON.stringify(solved.solution.hidden.map(h => h.id + ': ' + h.reason))
          + ' | the two agree (same labels, each within 0.5 px): ' + agrees + (agrees ? '' : ' (farthest ' + JSON.stringify(far.map(r1)) + ', words measured ' + read.hasModel + ')')
          + ' | rows\' lines in the page ' + JSON.stringify(linesInPage) + ', each row\'s end from the code and in the page ' + JSON.stringify(rowLines.map(l => [l.id, l.code.map(r1), l.page && l.page.map(r1)])) + ', agree: ' + rowsAgree);
        if (!agrees) fault(where, 'the layer\'s code run here does not give what the page shows: its reasons are not to be relied on');
        for (const label of labels) {
          if (inPage.includes(label.id)) continue;
          const a = drawn.anchors.find(x => x.id === label.anchor), reason = solved.solution.hidden.find(h => h.id === label.id)?.reason ?? (a ? 'none given' : 'its site is not in the drawn event');
          const under = a ? panels.filter(s => a.rest[0] >= s.box[0] && a.rest[0] <= s.box[2] && a.rest[1] >= s.box[1] && a.rest[1] <= s.box[3]).map(s => s.role + ' ' + JSON.stringify(s.box.map(r1))) : [];
          // For a dot that shares a place: with which dot, how far apart they rest, and the solver's limit (its least distance between two dots plus how far the beat carries each).
          const separation = layer.resolveSpacing(solved.input).dotSeparation, travelOf = x => x.travel > 0 ? x.travel : 0;
          const shares = a && reason === 'shared-dot' ? solved.solution.shown.map(s => { const b = drawn.anchors.find(x => x.id === labels.find(l => l.id === s.id)?.anchor); const d = Math.hypot(a.rest[0] - b.rest[0], a.rest[1] - b.rest[1]), limit = separation + travelOf(a) + travelOf(b), now = Math.hypot(a.screen[0] - b.screen[0], a.screen[1] - b.screen[1]);
            return s.id + ': ' + r1(d) + ' px apart at rest (' + r1(now) + ' px in this picture), limit ' + r1(limit) + ' px = ' + r1(separation) + ' + travel ' + r1(travelOf(a)) + ' + travel ' + r1(travelOf(b)) + (d < limit ? ' -> SHARES' : ' -> clear'); }) : [];
          if (shares.length) console.log('       ' + label.id + ' against each label that stands: ' + shares.join(' | '));
          console.log('       ' + label.id + ' is not in the page. The solver\'s reason: ' + reason + (a ? ' | its site rests at ' + a.rest.map(r1).join(',') + ', travel ' + r1(a.travel) + ' px, facing ' + a.facing + ', visibleThroughBeat ' + a.visibleThroughBeat + ', words ' + JSON.stringify(read.measured[label.id]) + ' | surfaces over its resting place: ' + JSON.stringify(under) : ''));
        }
        console.log('       the surfaces in the labels\' way: ' + panels.map(s => s.role + ' ' + JSON.stringify(s.box.map(r1))).join(' | ') + ' | envelope ' + JSON.stringify(drawn.envelope.map(r1)) + ' | window ' + read.viewport.width + 'x' + read.viewport.height + ' | medium or wider ' + read.wider + ' | coarse pointer ' + read.coarse);

        // (c) rows.
        const sourceParts = read.parts.filter(p => p.kind === 'source');
        console.log('   (c) rows that name a source in the page: ' + read.sourceRows.length + ' ' + JSON.stringify(read.sourceRows.map(r => r.anchor)) + ' | parts of kind source in the page: ' + sourceParts.length
          + ' | rows of the findings panel: ' + JSON.stringify(read.findings.map(f => f.name)));
        const channel = read.findings.find(f => f.highlight === 'true');
        if (channel && channel.panel && !channel.panelHidden && layer.rowSeen(channel.box, [channel.panel, ...channel.clips])) {
          const what = layer.layOut(scene([{anchor: rowAnchor, box: channel.box, panel: channel.panel, middle: null}]));
          console.log('       WHAT-IF, not a product reading (the row "' + channel.name + '" naming ' + rowAnchor + ', the row\'s middle taken from its box): lines of rows ' + JSON.stringify(what.sources.map(s => s.anchor + ' from ' + s.line[0].map(r1).join(',') + ' to ' + s.line[1].map(r1).join(',')))
            + ' | labels shown ' + JSON.stringify(what.solution.shown.map(s => s.id + ' on the ' + s.rail + ' rail')) + ' | hidden ' + JSON.stringify(what.solution.hidden.map(h => h.id + ': ' + h.reason)));
        } else console.log('       WHAT-IF not made: the highlighted row is ' + (channel ? 'not seen beside the heart here' : 'not in the page'));

        // The marks on every line and circle.
        const drawnParts = read.parts.filter(p => p.tag !== 'span');
        console.log('   the layer\'s lines and circles: ' + drawnParts.map(p => '<' + p.tag + '> data-hairline-id="' + p.id + '" data-hairline-part="' + p.part + '" data-hairline-kind="' + p.kind + '" data-hairline-state="' + p.state + '" class ' + JSON.stringify(p.class) + ' id ' + JSON.stringify(p.idAttr)).join(' | ') + ' | svg children with no mark: ' + read.unmarked.length);
        if (read.unmarked.length) fault(where, 'a line or circle of the layer carries no mark: ' + read.unmarked[0]);
        if (errors.length) fault(where, 'page errors: ' + errors.join(' ; '));
      } catch (e) { fault(where, String(e?.message ?? e)); }
      finally { await context.close(); }
    }
  }
} finally {
  await browser.close(); await server.close();
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
  console.log((report.faults.length ? report.faults.length + ' FAULT(S)' : 'no faults') + ' | output ' + out);
  process.exitCode = report.faults.length ? 1 : 0;
}
