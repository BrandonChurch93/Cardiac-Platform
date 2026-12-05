// Runs under `npm test` (Vitest) and under `node --test`.
// The reading "acts" (acts.mjs): the judge acts on the page and reads what the page does.
// The browser test here runs the reading's own fixture pages only, through the judge's three visits and the seam, exactly as
// live.test.mjs runs every page; it is asked for the same way (LAYOUTCHECK_LIVE_FIXTURES=1) and is skipped, and says so, otherwise.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {quoteFinder} from './basis.mjs';
import {root} from './bind.mjs';
import {judgeFromDisk} from './disk.mjs';
import {fixtureDir, unsaid} from './fixtures/index.mjs';
import {ACTS, capsOf, chainVerdict, changedPx, edgeRatio, glassAt, inkCore, inkIn, lightAt, quadOff, tissueOf} from './acts.mjs';
import {glassHalfUnread, lines} from './acts-unread.mjs';
import {actsFixtures, dim, light} from './fixtures/acts.mjs';
import {fixtureTuple, inventory} from './inventory.mjs';
import {checkReadings, readings, readingsFor, visitAll} from './readings.mjs';
import {serve} from './serve.mjs';
import {browserPath, launch} from './visit.mjs';

const configText = readFileSync(join(root, 'config/showcase.json'), 'utf8'), config = JSON.parse(configText);
const have = existsSync(browserPath()), asked = process.env.LAYOUTCHECK_LIVE_FIXTURES === '1';
const skip = !asked ? 'not asked for: set LAYOUTCHECK_LIVE_FIXTURES=1' : have ? false : 'no browser at ' + browserPath();
const only = process.env.LAYOUTCHECK_ACTS_ONLY ? process.env.LAYOUTCHECK_ACTS_ONLY.split(',') : null; // a builder's shortcut: names of pages, in part

test('the reading acts is on the list, owns its four clauses, and each is bitten both ways by a page of its own', () => {
  const mine = readings.find(r => r.name === 'acts');
  assert.deepEqual(mine.clauses, ['angles/hover-panel-facing', 'light/other-panels-dim', 'light/pointer-light-on-tissue-and-nearest-glass', 'count/oldest-fold-on-overflow']);
  assert.equal(mine.fixtures, actsFixtures);
  assert.equal(checkReadings([mine], new Set(inventory(config).flatMap(c => c.clauses.map(k => c.limit + '/' + k.id)))), true);
  for (const f of actsFixtures) assert.match(f.path, /^\/acts\.html\?case=[a-z0-9-]+$/);
  // The judge owner's rule for every fixture page (live.test.mjs: "the pages named readout- have one, the others none"): this
  // reading's page gives the scene's readout exactly where its address says case=readout-, and one page, no-readout, gives none.
  assert.deepEqual(actsFixtures.filter(f => !f.path.includes('case=readout-')).map(f => [f.name, f.path]), [['acts-no-readout-wide', '/acts.html?case=no-readout']]);
  const html = readFileSync(join(fixtureDir, 'acts.html'), 'utf8');
  assert.ok(html.includes("readout: named.startsWith('readout-')"), 'the page gives a readout where its address says case=readout-, and nowhere else');
  assert.ok(!/\breadout: (true|false)\b/.test(html), 'no case of the page sets the readout by itself');
  assert.equal(config.motion.interactions.find(x => x.n === 11).values.resetKey, 'R'); // the key fixtures/acts.html answers; a changed config changes the page
});

// ---- no browser: the reading's own arithmetic ----
const square = (l, t, w, h) => [l, t, l + w, t, l + w, t + h, l, t + h];
test('edge ratio: a facing panel reads 1, a turned one the shorter edge over the longer, upright or level', () => {
  assert.equal(edgeRatio(square(10, 10, 200, 100)), 1);
  assert.equal(edgeRatio([0, 0, 200, 5, 200, 95, 0, 100]), 0.9);   // the right edge is 90 of the left's 100
  assert.equal(edgeRatio([0, 0, 200, 0, 190, 100, 10, 100]), 0.9); // the bottom edge is 180 of the top's 200
  assert.equal(quadOff(square(0, 0, 10, 10), [0, 0, 10, 0.4, 10, 10, 0, 10]), 0.4);
});

const P = (role, name) => ({role, name}), step = (kind, panels, chips = [], more = {}) => ({kind, panels, chips: chips.map(name => ({name})), ...more});
const M = P('main', 'Findings'), R = P('supporting', 'Rhythm'), N = k => P('supporting', 'Notes ' + k);
test('the chain at 1920: within the caps nothing is reached; beyond them the oldest must fold, a chip must stand for it and open it again', () => {
  const within = chainVerdict([step('rest', [M, R]), step('open', [M, R, N(1)])], 'wide', config);
  assert.equal(within.reached, false); assert.deepEqual(within.faults, []);
  const folds = [step('rest', [M, R]), step('open', [M, R, N(1)]), step('open', [M, N(1), N(2)], ['Rhythm'])];
  const v = chainVerdict(folds, 'wide', config);
  assert.equal(v.reached, true); assert.deepEqual(v.faults, []); assert.equal(v.folds, 1); assert.deepEqual(v.pending, {panel: 'Rhythm', chip: 'Rhythm'}); assert.equal(v.ties, false);
  // the chip opens it again, and the oldest of those the judge saw open folds in its turn
  const again = chainVerdict([...folds, step('chip', [M, N(2), R], ['Notes 1'], {reopens: 'Rhythm'})], 'wide', config);
  assert.deepEqual(again.faults, []); assert.equal(again.reopened, 1); assert.equal(again.folds, 2); assert.deepEqual(again.pending, {panel: 'Notes 1', chip: 'Notes 1'});
  // twins
  assert.match(chainVerdict([step('rest', [M, R]), step('open', [M, R, N(1)]), step('open', [M, R, N(1), N(2)])], 'wide', config).faults[0], /and nothing folded: 1 main and 3 supporting open/);
  assert.match(chainVerdict([step('rest', [M, R]), step('open', [M, R, N(1)]), step('open', [M, R, N(2)], ['Notes 1'])], 'wide', config).faults[0], /"Notes 1" left the view, not the oldest \("Rhythm"\)/);
  assert.match(chainVerdict([step('rest', [M, R]), step('open', [M, R, N(1)]), step('open', [M, R, N(1)], ['Notes 2'])], 'wide', config).faults[0], /what was folded is the panel asked for, not the oldest/);
  assert.match(chainVerdict([step('rest', [M, R]), step('open', [M, R, N(1)]), step('open', [M, N(1), N(2)])], 'wide', config).faults[0], /no chip stands for it/);
  assert.match(chainVerdict([...folds, step('chip', [M, N(1), N(2)], ['Rhythm'], {reopens: 'Rhythm'})], 'wide', config).faults[0], /did not open it again/);
  assert.match(chainVerdict([...folds, step('chip', [M, N(1), R], ['Notes 2'], {reopens: 'Rhythm'})], 'wide', config).faults[0], /"Notes 2" left the view, not the oldest \("Notes 1"\)/);
});
test('the chain: among the panels of the resting view the judge saw no order, and says so; two panels of one name are not told apart', () => {
  const v = chainVerdict([step('rest', [M, R, P('supporting', 'Scar')]), step('open', [M, R, N(1)], ['Scar'])], 'wide', config);
  assert.deepEqual(v.faults, []); assert.equal(v.ties, true);
  assert.match(chainVerdict([step('rest', [M, R]), step('open', [M, R, R])], 'wide', config).unclear[0], /two open panels carry one name/);
});
test('the caps: layout.panels at every width, and one panel in all between the medium and the wide breakpoint only', () => {
  assert.deepEqual(capsOf(config, 'wide').cap, {main: config.layout.panels.main, supporting: config.layout.panels.supporting});
  assert.equal(capsOf(config, 'wide').all, null); assert.equal(capsOf(config, 'medium').all, 1); assert.equal(capsOf(config, 'sheets').all, null);
  // 1280: a second panel of any role is beyond the cap. Below 1024 a "sheet" is the main panel.
  assert.match(chainVerdict([step('rest', [M]), step('open', [M, N(1)])], 'medium', config).faults[0], /and nothing folded/);
  assert.deepEqual(chainVerdict([step('rest', [M]), step('open', [N(1)], ['Findings'])], 'medium', config).faults, []);
  assert.match(chainVerdict([step('rest', [P('sheet', 'Findings')]), step('open', [P('sheet', 'Findings'), P('main', 'Notes 1')])], 'sheets', config).faults[0], /and nothing folded: 2 main and 0 supporting open/);
});

// Pictures made here: a dark ground, a heart of tissue, and light laid on by hand.
const picture = (w, h, paint) => { const data = new Uint8Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(paint(x, y), (y * w + x) * 3); return {data, width: w, height: h, x: 0, y: 0}; };
const heart = (x, y) => x >= 100 && x < 300 && y >= 50 && y < 150, ground = [7, 6, 5], tissue = [122, 44, 34];
const rest = picture(400, 200, (x, y) => heart(x, y) ? tissue : ground), canvas = [80, 40, 240, 120];
const lightRound = (cx, cy, radius, by = 40) => picture(400, 200, (x, y) => heart(x, y) ? (Math.hypot(x - cx, y - cy) <= radius ? tissue.map(v => v + by) : tissue) : ground);
test('tissue: what is brighter than the judge\'s body rule inside the area given, and two points a quarter and three quarters along it', () => {
  const t = tissueOf(rest, canvas);
  assert.deepEqual(t.box, [100, 50, 300, 150]); assert.equal(t.pixels, 200 * 100); assert.deepEqual(t.points, [[150, 100], [250, 100]]);
  assert.equal(tissueOf(picture(400, 200, () => ground), canvas), null);
});
test('the heart\'s box: the readout\'s heart.outline, four finite numbers, or the words why there is none; tissue is looked for inside it only', async () => {
  const {heartBox, areaOf} = await import('./acts.mjs');
  assert.equal(typeof heartBox, 'function', 'acts.mjs exports heartBox'); assert.equal(typeof areaOf, 'function', 'acts.mjs exports areaOf');
  assert.deepEqual(heartBox({version: 1, heart: {outline: [10.4, 20, 110, 220.6]}}), {box: [10.4, 20, 110, 220.6], why: null});
  assert.equal(heartBox(null).box, null); assert.match(heartBox(null).why, /gave no readout/); assert.match(heartBox({error: 'x'}).why, /readout threw/);
  for (const bad of [undefined, null, 'box', [1, 2, 3], [1, 2, 3, NaN], [1, 2, 3, '4'], [1, 2, 3, 4, 5], [1, 2, 3, Infinity]]) { const h = heartBox({heart: {outline: bad}}); assert.equal(h.box, null); assert.match(h.why, /not four finite numbers/); }
  assert.deepEqual(areaOf([100, 50, 400, 300], [150, 0, 300, 200]), [150, 50, 150, 150]); // x, y, width, height: the outline inside the canvas
  assert.equal(areaOf([100, 50, 400, 300], [600, 0, 700, 40]), null); // an outline that lies outside the canvas holds no point
  // Something as bright as tissue beside the heart: with the whole canvas the box runs out to it; inside the outline it does not.
  const beside = picture(400, 200, (x, y) => (x >= 150 && x < 250 && y >= 50 && y < 150) || (x >= 20 && x < 120 && y >= 90 && y < 110) || (x >= 280 && x < 380 && y >= 90 && y < 110) ? tissue : ground);
  assert.deepEqual(tissueOf(beside, [0, 0, 400, 200]).box, [20, 50, 380, 150]);
  const inside = tissueOf(beside, areaOf([0, 0, 400, 200], [150, 50, 250, 150]));
  assert.deepEqual(inside.box, [150, 50, 250, 150]); assert.deepEqual(inside.points, [[175, 100], [225, 100]]);
  assert.equal(tissueOf(beside, areaOf([0, 0, 400, 200], [0, 0, 10, 10])), null); // an outline with no tissue in it: no point, and none is guessed
});
test('light on the tissue: counted beyond the ring only, across enough pixels, and nearer its own point than the other', () => {
  const [p1, p2] = tissueOf(rest, canvas).points, rule = ACTS.light;
  const soft = lightAt({parked: rest, shot: lightRound(150, 100, 60), canvas, pointer: p1, other: p2});
  assert.equal(soft.acrossPx >= rule.acrossPx, true); assert.equal(soft.nearerItsOwnPoint, true); assert.equal(soft.litInsideRingPx > 0, true);
  const ring = lightAt({parked: rest, shot: lightRound(150, 100, rule.ringPx - 2), canvas, pointer: p1, other: p2}); // a ring round the pointer and nothing more
  assert.equal(ring.litPx, 0); assert.equal(ring.acrossPx, 0); assert.equal(ring.nearerItsOwnPoint, false);
  const faint = lightAt({parked: rest, shot: lightRound(150, 100, 60, rule.levels - 1), canvas, pointer: p1, other: p2}); // one level short
  assert.equal(faint.litPx, 0);
  const stuck = lightAt({parked: rest, shot: lightRound(250, 100, 60), canvas, pointer: p1, other: p2}); // lit round the other point
  assert.equal(stuck.acrossPx >= rule.acrossPx, true); assert.equal(stuck.nearerItsOwnPoint, false);
  assert.equal(lightAt({parked: rest, shot: rest, canvas, pointer: p1, other: p2}).litPx, 0);
});
test('light on the nearest edge of glass: the nearest drawn edge of the nearest panel, inside it, within the band', () => {
  const left = {name: 'Findings', quad: square(10, 40, 60, 120)}, right = {name: 'Rhythm', quad: square(330, 40, 60, 120)};
  const edgeLit = (x0, x1) => picture(400, 200, (x, y) => x >= x0 && x < x1 && y >= 40 && y < 160 ? [90, 90, 90] : heart(x, y) ? tissue : ground);
  const g = glassAt({parked: rest, shot: edgeLit(67, 70), panels: [left, right], pointer: [150, 100]});
  assert.deepEqual({panel: g.panel, edge: g.edge, edgePx: g.edgePx, fromPointerPx: g.fromPointerPx}, {panel: 'Findings', edge: 'right', edgePx: 120, fromPointerPx: 80});
  assert.equal(g.litAlongPx >= ACTS.light.acrossPx, true);
  assert.equal(glassAt({parked: rest, shot: edgeLit(67, 70), panels: [left, right], pointer: [250, 100]}).panel, 'Rhythm');       // the other point: the other panel's edge,
  assert.equal(glassAt({parked: rest, shot: edgeLit(67, 70), panels: [left, right], pointer: [250, 100]}).litAlongPx, 0);        // which is dark
  assert.equal(glassAt({parked: rest, shot: edgeLit(40, 43), panels: [left, right], pointer: [150, 100]}).litAlongPx, 0);        // lit in the middle of the panel, outside the band
  assert.equal(glassAt({parked: rest, shot: edgeLit(71, 75), panels: [left, right], pointer: [150, 100]}).litAlongPx, 0);        // lit beside the panel, not inside it
  assert.equal(glassAt({parked: rest, shot: rest, panels: [], pointer: [150, 100]}), null);
});
test('ink and change: the text of a box is what differs once the text is hidden; a clip is laid where it was taken', () => {
  const shown = picture(40, 20, (x, y) => x >= 10 && x < 20 && y >= 5 && y < 10 ? [243, 240, 233] : [34, 33, 30]), hidden = picture(40, 20, () => [34, 33, 30]);
  const full = inkIn(shown, hidden, [0, 0, 40, 20]); assert.equal(full, 50 * (209 + 207 + 203));
  const dimmed = picture(40, 20, (x, y) => x >= 10 && x < 20 && y >= 5 && y < 10 ? [201, 199, 192] : [34, 33, 30]);
  assert.equal(Math.abs(inkIn(dimmed, hidden, [0, 0, 40, 20]) / full - 0.8) < 0.005, true);
  assert.equal(inkIn(shown, hidden, [20, 0, 40, 20]), 0);
  assert.equal(inkCore(shown, hidden, [0, 0, 40, 20]), 209 + 207 + 203); assert.equal(inkCore(dimmed, hidden, [0, 0, 40, 20]), 167 + 166 + 162); assert.equal(inkCore(shown, hidden, [20, 0, 40, 20]), 0);
  const clip = {...picture(10, 5, () => [243, 240, 233]), x: 10, y: 5}; // the same letters, pictured as a clip of the window
  assert.equal(inkIn(clip, hidden, [0, 0, 40, 20]), full);
  assert.equal(changedPx(shown, hidden, [0, 0, 40, 20]), 50); assert.equal(changedPx(shown, shown, [0, 0, 40, 20]), 0);
});

test('the ink is read at every known opacity, flat and turned: pages of 0.5, 0.8 and 1 each way, each held to its own figure', () => {
  // The fixture page's own cases (fixtures/acts.html): `turned: false` is flat, `dim` is the opacity the other panels take; 0.8 where unsaid.
  const page = readFileSync(join(fixtureDir, 'acts.html'), 'utf8'), known = [];
  for (const f of actsFixtures.filter(f => f.size === 'wide' && /^\(\d\.\d to one decimal place$/.test(f.says?.[dim] ?? ''))) {
    const name = f.path.split('case=')[1].replace(/^readout-/, ''), line = page.split('\n').find(l => l.trimStart().startsWith("'" + name + "': {"));
    assert.ok(line, 'no case ' + name + ' in fixtures/acts.html');
    const opacity = Number(/\bdim: ([\d.]+)/.exec(line)?.[1] ?? 0.8), flat = /turned: false/.test(line);
    assert.equal(f.says[dim], '(' + opacity.toFixed(1) + ' to one decimal place', name + ' is held to the opacity its page takes');
    assert.equal(f.expect[dim], Math.abs(opacity - (1 - config.motion.interactions.find(x => x.n === 3).values.othersDim)) <= ACTS.dimWithin ? 'satisfied' : 'failed');
    known.push((flat ? 'flat ' : 'turned ') + opacity.toFixed(1));
  }
  assert.deepEqual([...new Set(known)].sort(), ['flat 0.5', 'flat 0.8', 'flat 1.0', 'turned 0.5', 'turned 0.8', 'turned 1.0']);
});
test('the views where the glass half was not read are listed from a pass\'s audit, and an audit the reading did not speak in says so', () => {
  const o = (more = {}) => ({clause: 'pointer-light-on-tissue-and-nearest-glass', result: 'unproven', reason: 'r', facts: {reading: 'acts', ...more}, address: '/x?studyFrame=0'});
  const audit = {cells: [
    {screen: 'A-1', size: 'wide', width: 1920, height: 1080, limit: 'light', observations: [o({glassHalfNotRead: true}), {clause: 'other-panels-dim', result: 'satisfied', facts: {reading: 'acts'}}]},
    {screen: 'A-2', size: 'wide', width: 1920, height: 1080, limit: 'light', observations: [o()]},
    {screen: 'A-1', size: 'wide', width: 1920, height: 1080, limit: 'count', observations: [{clause: 'oldest-fold-on-overflow', result: 'unproven', facts: {reading: 'acts', glassHalfNotRead: true}}]}]};
  assert.deepEqual(glassHalfUnread(audit), [{view: 'A-1/wide', width: 1920, height: 1080, result: 'unproven', address: '/x?studyFrame=0'}]);
  assert.deepEqual(lines(audit), ['Glass half not read (no panel open): 1 of the 2 views the reading acts spoke of for light/pointer-light-on-tissue-and-nearest-glass.', '  A-1/wide (1920 x 1080) unproven /x?studyFrame=0']);
  assert.match(lines({cells: []}).at(-1), /spoke of no view in this audit: the list says nothing/);
  // A view whose tissue half failed is listed too, as failed: the list is of what was not read, whatever the clause came to.
  audit.cells[1].observations[0] = {...o({glassHalfNotRead: true}), result: 'failed'};
  assert.deepEqual(glassHalfUnread(audit).map(r => r.view + ' ' + r.result), ['A-1/wide unproven', 'A-2/wide failed']);
});

test('every ruling a reason cites stands numbered in ACTS.md, and no reason cites a mail\'s minute', async () => {
  const src = readFileSync(join(root, 'tools/layoutcheck/acts.mjs'), 'utf8'), md = readFileSync(join(root, 'tools/layoutcheck/ACTS.md'), 'utf8');
  const head = '## The lead\'s rulings of December 5, 2026, provisional until the look sample', from = md.indexOf(head);
  assert.ok(from >= 0, 'ACTS.md has no head "' + head.slice(3) + '"');
  const body = md.slice(from + head.length).split(/\n## /)[0], numbered = new Set([...body.matchAll(/^(\d+)\. \S/gm)].map(m => Number(m[1])));
  const cited = new Set([...src.matchAll(/\b(?:cite|prov)\(([\d, ]+)\)/g)].flatMap(m => m[1].split(',').map(Number)));
  assert.ok(cited.size >= 10, 'the reasons cite their rulings by number: ' + [...cited].join(', '));
  assert.deepEqual([...cited].filter(n => !numbered.has(n)), []);
  assert.ok(!/AM MT/.test(src), 'acts.mjs cites no minute of a mail');
  const {cite} = await import('./acts.mjs'); assert.equal(typeof cite, 'function', 'acts.mjs exports cite');
  assert.equal(cite(4, 24), 'ACTS.md, ruling 4 and ACTS.md, ruling 24');
});

test('every page of the reading acts is judged as written, in a real browser', {skip, timeout: 900000}, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-acts-')), browser = await launch(), fx = await serve(fixtureDir), wrong = [], took = [];
  try {
    for (const f of actsFixtures) {
      if (only && !only.some(n => f.name.includes(n))) continue;
      const tuple = fixtureTuple(f, config); // the judge owner's: the window and its band (inventory.mjs); the reading makes no band of its own
      const at = {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id: 'fixture-' + f.name, dir, readyMs: 20000};
      const t0 = Date.now(), asked = readingsFor(f), record = await visitAll(browser, at, asked), own = record.readings.acts; // as live.test.mjs and the command line's self-test do
      took.push(f.name + ' ' + (new Date(own.ended) - new Date(own.started)) + ' ms of ' + (Date.now() - t0));
      if (own.faults.length) { wrong.push(f.name + ': the visit had a fault: ' + own.faults.join('; ')); continue; } // said here, whole, before the seam says it in one line
      const got = await judgeFromDisk({dir, record, tuple, config, configText, basis: quoteFinder(root), fixtureTokens: f.tokens, asked});
      for (const [clause, want] of Object.entries(f.expect)) {
        const seen = got.observations.filter(o => o.clause === clause);
        if (seen.length !== 1 || seen[0].result !== want) wrong.push(f.name + ' ' + clause + ': wanted ' + want + ', got ' + (seen.map(o => o.result + ' (' + o.reason + ')').join(' | ') || 'nothing'));
      }
      // Every word of the reading rests on a ruling a reader can find in the tree, never on a mail's minute.
      for (const o of got.observations.filter(o => o.facts?.reading === 'acts')) if (!o.reason.includes('ACTS.md, ruling ') || /AM MT/.test(o.reason)) wrong.push(f.name + ' ' + o.clause + ': the reason cites no ruling of ACTS.md, or cites a minute: ' + o.reason);
      // Where no panel is open the glass half is not read: the fact says so, and the clause is never satisfied.
      for (const o of got.observations.filter(o => o.clause === light && o.facts?.reading === 'acts')) { const none = f.name.includes('no-panel');
        if ((o.facts.glassHalfNotRead === true) !== none || (none && o.result === 'satisfied')) wrong.push(f.name + ' ' + o.clause + ': glassHalfNotRead is ' + o.facts.glassHalfNotRead + ' and the clause reads ' + o.result); }
      for (const u of unsaid(f, got.observations)) wrong.push(f.name + ' ' + u.clause + ': wanted a ' + u.want + ', got ' + (u.got.join(' | ') || 'nothing'));
    }
  } finally { await browser.close(); await fx.close(); }
  if (process.env.LAYOUTCHECK_ACTS_TIMES) console.log(took.join('\n'));
  assert.deepEqual(wrong, []);
});
