// Runs under `npm test` (Vitest) and under `node --test`.
// The reading "acts" (acts.mjs): the judge acts on the page and reads what the page does.
// The browser test here runs the reading's own fixture pages only, through the judge's three visits and the seam, exactly as
// live.test.mjs runs every page; it is asked for the same way (LAYOUTCHECK_LIVE_FIXTURES=1) and is skipped, and says so, otherwise.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {existsSync, mkdtempSync, readdirSync, readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {quoteFinder} from './basis.mjs';
import {root} from './bind.mjs';
import {judgeFromDisk} from './disk.mjs';
import {fixtureDir, unsaid} from './fixtures/index.mjs';
import {ACTS, capsOf, chainVerdict, censusWithClaims, claimsIn, stateOf, unstatedOf, changedPx, edgeRatio, glassAt, inkCore, inkIn, lightAt, quadOff, tissueOf} from './acts.mjs';
import {glassHalfUnread, lines} from './acts-unread.mjs';
import {KIT_CHIP, noPressKind, noPressSays} from './acts.mjs';
import * as actsAll from './acts.mjs';
import * as actsPages from './fixtures/acts.mjs';
import {actsBoundPages, actsFixtures, actsGlassPages, dim, fold, hover, light} from './fixtures/acts.mjs';
import {decode} from './ink.mjs';
import {opened} from './reading-kit.mjs';
import {readoutRefusal} from './readout.mjs';
import {fixtureTuple, inventory} from './inventory.mjs';
import {checkReadings, fixtureParts, readings, readingsFor, visitAll} from './readings.mjs';
import {serve} from './serve.mjs';
import {readingUnstated, readingVoid} from './tree.mjs';
import {browserPath, launch} from './visit.mjs';

const configText = readFileSync(join(root, 'config/showcase.json'), 'utf8'), config = JSON.parse(configText);
const have = existsSync(browserPath()), asked = process.env.LAYOUTCHECK_LIVE_FIXTURES === '1';
const skip = !asked ? 'not asked for: set LAYOUTCHECK_LIVE_FIXTURES=1' : have ? false : 'no browser at ' + browserPath();
// THE PAGES THIS FILE JUDGES IN A REAL BROWSER: one place. Each real-browser test below that judges pages takes its name and its
// pages from here and from nowhere else, and the test without a browser (the registered list) holds every page and every case
// on disk to this list or to the registered one (ACTS.md, ruling 47).
const liveHere = [
  {test: 'every page of the reading acts is judged as written, in a real browser', pages: actsFixtures},
  {test: 'the glass half is read as written on every page of its own, at the live address after the page\'s own Pause, in a real browser', pages: actsGlassPages},
  {test: 'with the real browser: a page of the reading\'s own that never answers again is void at the bound, its page is closed, and the next view is read as written', pages: actsBoundPages}];
const only = process.env.LAYOUTCHECK_ACTS_ONLY ? process.env.LAYOUTCHECK_ACTS_ONLY.split(',') : null; // a builder's shortcut: names of pages, in part

test('the reading acts is on the list, owns its four clauses, and each is bitten both ways by a page of its own', () => {
  const mine = readings.find(r => r.name === 'acts');
  assert.deepEqual(mine.clauses, ['angles/hover-panel-facing', 'light/other-panels-dim', 'light/pointer-light-on-tissue-and-nearest-glass', 'count/oldest-fold-on-overflow']);
  assert.equal(checkReadings([mine], new Set(inventory(config).flatMap(c => c.clauses.map(k => c.limit + '/' + k.id)))), true);
  for (const f of actsFixtures) assert.match(f.path, /^\/acts\.html\?case=[a-z0-9-]+$/);
  // The judge owner's rule for every fixture page (live.test.mjs: "the pages named readout- have one, the others none"): this
  // reading's page gives the scene's readout exactly where its address says case=readout-, and one page, no-readout, gives none.
  assert.deepEqual(actsFixtures.filter(f => !f.path.includes('case=readout-')).map(f => [f.name, f.path]), [['acts-no-readout-wide', '/acts.html?case=no-readout']]);
  const html = readFileSync(join(fixtureDir, 'acts.html'), 'utf8');
  assert.ok(html.includes("readout: named.startsWith('readout-')"), 'the page gives a readout where its address says case=readout-, and nowhere else');
  assert.ok(!/\breadout: (true|false)\b/.test(html), 'no case of the page sets the readout by itself');
  // The rest reader's word: one element of the page, its main, says data-hairlines="none"; the attribute is written once.
  assert.ok(html.includes("const main = el('main', {'data-screen': 'FX-1', class: band, 'data-hairlines': 'none'});"), 'the page\'s main says data-hairlines none');
  assert.equal(html.split("'data-hairlines'").length - 1, 1, 'one element of the page carries the layer\'s word');
  // The level: the page says quality.held as its address names the level, and no page of the reading's lists writes the word into its own address.
  assert.ok(html.includes("held: levelNamed, log: []") && html.includes("const levelNamed = new URLSearchParams(location.search).get('tier') === 'balanced';"), 'the page says quality.held where its address names the level');
  for (const f of [...actsFixtures, ...actsGlassPages, ...actsBoundPages]) assert.ok(!/[?&]tier=/.test(f.path), f.name + ' adds no word to its address');
  assert.equal(config.motion.interactions.find(x => x.n === 11).values.resetKey, 'R'); // the key fixtures/acts.html answers; a changed config changes the page
  // The glass half's pages: the same page at the live address, each a case the page knows; the half is bitten both ways.
  for (const f of actsGlassPages) { assert.match(f.path, /^\/acts\.html\?case=readout-[a-z0-9-]+$/); assert.ok(html.includes("'" + f.path.split('case=readout-')[1] + "': {"), 'fixtures/acts.html knows no case ' + f.path); }
  assert.deepEqual([...new Set(actsGlassPages.map(f => f.glass))].sort(), ['failed', 'none', 'satisfied', 'unproven']);
  assert.ok(html.includes("'aria-label', held ? 'Play wave' : 'Pause wave'"), 'the page carries its own Pause wave control at the live address');
});

// THE REGISTERED LIST (ACTS.md, ruling 47). What the reading registers with the judge is its whole list, every page of it: so
// the judge owner's live fixture test (a part of its own for this reading, readings.mjs, fixtureParts) and every pass's
// self-test judge every page. Two things are held here, without a browser:
//   (a) the registered list is the whole list itself; a list shorter than the whole is red, and names the pages left out;
//   (b) every list of pages fixtures/acts.mjs holds, every case fixtures/acts.html knows and every page of the reading on disk
//       is judged in a real browser by a test of this file or is registered. One in neither is red.
test('the registered list is the reading\'s whole list, and a shorter one is red; every page, every case and every list on disk is judged in a real browser by this file or is registered', async () => {
  const {judgedNowhere, leftOut} = actsPages;
  assert.equal(typeof judgedNowhere, 'function', 'fixtures/acts.mjs exports judgedNowhere'); assert.equal(typeof leftOut, 'function', 'fixtures/acts.mjs exports leftOut');
  const mine = readings.find(r => r.name === 'acts');
  // (a)
  assert.deepEqual(leftOut(actsFixtures, mine.fixtures), [], 'every page of the whole list is registered');
  assert.equal(mine.fixtures, actsFixtures, 'the reading registers its whole list and no other');
  assert.equal(actsPages.actsSeamPages, undefined, 'no shorter list stands in fixtures/acts.mjs to be registered in its place');
  // Both ways, with stand-ins: the whole but one, and the thirteen the list was once cut to.
  assert.deepEqual(leftOut(actsFixtures, actsFixtures.slice(1)), ['the page ' + actsFixtures[0].name + ' of the reading\'s whole list is not registered: neither the judge owner\'s live fixture test nor a pass\'s self-test would judge it']);
  assert.equal(leftOut(actsFixtures, actsFixtures.filter(f => ['acts-faces-wide', 'acts-no-facing-wide', 'acts-flat-wide', 'acts-no-dim-wide', 'acts-dim-half-wide', 'acts-flat-no-dim-wide', 'acts-flat-dim-half-wide',
    'acts-light-tissue-only-wide', 'acts-no-readout-wide', 'acts-fold-wide', 'acts-no-fold-wide', 'acts-asks-download-medium', 'acts-moves-address-medium'].includes(f.name))).length, actsFixtures.length - 13);
  assert.deepEqual(leftOut(actsFixtures, [...actsFixtures]), [], 'a copy that holds every entry leaves none out');
  // In the judge owner's live fixture test the reading's pages are a part of their own, and that part is the whole list.
  assert.deepEqual(fixtureParts().filter(p => p.pages === actsFixtures).map(p => p.name), ['the pages of the registered reading acts']);
  // ACTS.md says in plain words what a pass's self-test shows of the acts and what it does not, with the counts as they stand.
  const md = readFileSync(join(root, 'tools/layoutcheck/ACTS.md'), 'utf8').replace(/\s+/g, ' ');
  assert.ok(md.includes('## What a pass\'s self-test shows of the acts, and what it does not'), 'ACTS.md has the section');
  assert.ok(md.includes('its whole list, ' + actsFixtures.length + ' pages'), 'ACTS.md names the pages a pass judges, ' + actsFixtures.length + ' as the list stands');
  assert.ok(md.includes('What it does not show: the ' + actsGlassPages.length + ' pages of the glass half'), 'ACTS.md names the pages a pass does not judge, ' + actsGlassPages.length + ' as the list stands');
  // (b)
  const html = readFileSync(join(fixtureDir, 'acts.html'), 'utf8'), from = html.indexOf('const cases = {'), cases = [...html.slice(from, html.indexOf('};', from)).matchAll(/^\s*'([a-z0-9-]+)': \{/gm)].map(m => m[1]);
  assert.ok(cases.includes('faces') && cases.includes('moves-address'), 'the cases of fixtures/acts.html were read: ' + cases.length);
  const lists = Object.entries(actsPages).filter(([, v]) => Array.isArray(v)).map(([name, pages]) => ({name, pages}));
  const files = readdirSync(fixtureDir).filter(n => /^acts.*\.html$/.test(n));
  const now = {cases, files, lists, live: liveHere, registered: mine.fixtures};
  assert.deepEqual(judgedNowhere(now), []);
  // Both ways, with stand-ins: a page in no browser test and not registered, a list no test walks, a case no page names, a file no page is served from.
  const stray = {name: 'acts-stray-wide', size: 'wide', path: '/acts.html?case=readout-stray', expect: {}};
  assert.deepEqual(judgedNowhere({...now, lists: [...lists, {name: 'actsStrayPages', pages: [stray]}]}), ['the page acts-stray-wide (list actsStrayPages of fixtures/acts.mjs) is judged in a real browser by no test of acts.test.mjs and is not registered']);
  assert.deepEqual(judgedNowhere({...now, cases: [...cases, 'stray']}), ['the case stray of fixtures/acts.html is named by no page that is judged in a real browser']);
  assert.deepEqual(judgedNowhere({...now, files: [...files, 'acts-other.html']}), ['the file fixtures/acts-other.html is the page of nothing that is judged in a real browser']);
  assert.deepEqual(judgedNowhere({...now, live: liveHere.filter(l => l.pages !== actsGlassPages)}).filter(x => x.startsWith('the page ')).length, actsGlassPages.length, 'with the glass test gone every page of its list is named');
  assert.deepEqual(judgedNowhere({...now, live: liveHere.filter(l => l.pages !== actsBoundPages)}), ['the page acts-hangs-wide (list actsBoundPages of fixtures/acts.mjs) is judged in a real browser by no test of acts.test.mjs and is not registered', 'the case hangs of fixtures/acts.html is named by no page that is judged in a real browser'], 'with the bound\'s test gone its page and its case are named');
  assert.deepEqual(judgedNowhere({...now, registered: [...mine.fixtures, stray]}), ['the registered page acts-stray-wide is an entry of no list of fixtures/acts.mjs', 'the case stray of the registered page acts-stray-wide is not one fixtures/acts.html knows']);
  // The registered page and the stray list together: registered, it is judged by the judge owner's live test and by every pass.
  assert.deepEqual(judgedNowhere({...now, cases: [...cases, 'stray'], lists: [...lists, {name: 'actsStrayPages', pages: [stray]}], registered: [...mine.fixtures, stray]}), []);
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
// WHICH PANEL A PANEL IS, ACROSS A PRESS (ACTS.md, ruling 49).
test('which panel a panel is: what the page states of it, whole, by the band; its first text decides nothing; one that states nothing is named', () => {
  const el = (i, role, extra = {}) => ({i, role, desc: 'section.p' + i, visible: [0, 0, 10, 10], rect: [0, 0, 10, 10], transforms: [], ancestors: [], ...extra});
  const c = {elements: [el(0, 'main'), el(1, 'supporting'), el(2, 'chip'), el(3, null, {tag: 'button', ancestors: [2], target: {name: 'Findings +', disabled: false, reached: true}})],
    runs: [{markedBy: 0, text: 'Working copy'}, {markedBy: 1, text: 'Views'}, {markedBy: 2, text: 'Findings +'}]};
  const claims = [{i: 0, role: 'main', id: 'panel-copy', label: 'Working copy sheet', controls: null}, {i: 1, role: 'supporting', id: '', label: null, controls: null}, {i: 2, role: 'chip', id: null, label: null, controls: 'panel-findings'}];
  const wide = stateOf(c, 'wide', claims), sheets = stateOf(c, 'sheets', claims);
  // at wide and medium the id of the place, and a chip's aria-controls; below medium the element's own aria-label, and a chip's words
  assert.deepEqual(wide.panels.map(p => p.says), ['panel-copy', null]); assert.deepEqual(stateOf(c, 'medium', claims).panels.map(p => p.says), ['panel-copy', null]);
  assert.deepEqual(sheets.panels.map(p => p.says), ['Working copy sheet', null]);
  assert.equal(wide.chips[0].says, 'panel-findings'); assert.equal(sheets.chips[0].says, 'Findings +');
  // the first run of text is kept for the words of a reason and is no statement: with no claims every panel states nothing
  assert.deepEqual(wide.panels.map(p => p.name), ['Working copy', 'Views']); assert.deepEqual(stateOf(c, 'wide', null).panels.map(p => p.says), [null, null]); assert.deepEqual(stateOf(c).panels.map(p => p.says), [null, null]);
  // an empty id is no statement; the one that states nothing is named, with what it does not state
  assert.deepEqual(unstatedOf(wide, 'wide', 'at rest'), [{element: 'section.p1', role: 'supporting', when: 'at rest', why: 'states no id'}]);
  assert.deepEqual(unstatedOf(sheets, 'sheets', 'at rest'), [{element: 'section.p1', role: 'supporting', when: 'at rest', why: 'states no aria-label'}]);
  // the claims are read in the same call as the judge owner's census: one function for the page, made of both, with nothing awaited in it
  const src = String(censusWithClaims);
  assert.ok(src.includes('function census(opts)') && src.includes(String(claimsIn)), 'the one function holds the census and the claims'); assert.ok(!/\bawait\b|\basync\b|\.then\(/.test(src), 'nothing is awaited inside it');
  assert.match(src, /return \{census: \(function census\(opts\)/);
});
test('the chain by what the page states: at wide the chip whose aria-controls is the place; below medium the chip is tied to a panel only by the press', () => {
  const S = (role, name) => ({role, name}), U = role => ({role, name: null, element: 'section.x'}), st = (kind, panels, chips = [], extra = {}) => ({kind, panels, chips: chips.map(c => typeof c === 'string' ? {name: c} : c), ...extra});
  const m = S('main', 'panel-findings'), r = S('supporting', 'panel-rhythm'), n = k => S('supporting', 'panel-notes-' + k), rest = st('rest', [m, r]), one = st('open', [m, r, n(1)]);
  // wide: the chip that came names the place that left, word for word
  const ok = chainVerdict([rest, one, st('open', [m, n(1), n(2)], ['panel-rhythm'])], 'wide', config);
  assert.deepEqual(ok.faults, []); assert.deepEqual(ok.unclear, []); assert.deepEqual(ok.pending, {panel: 'panel-rhythm', chip: 'panel-rhythm'});
  // twins: it names another place (failed); it names none (unproven); never a likeness: a statement that only begins alike is another
  assert.match(chainVerdict([rest, one, st('open', [m, n(1), n(2)], ['panel-other'])], 'wide', config).faults[0], /no chip stands for it: the chip that came names "panel-other" by its aria-controls \(ACTS\.md, ruling 49\)/);
  assert.match(chainVerdict([rest, one, st('open', [m, n(1), n(2)], ['panel-rhythm-2'])], 'wide', config).faults[0], /no chip stands for it/);
  const mute = chainVerdict([rest, one, st('open', [m, n(1), n(2)], [{name: null, element: 'div.chip'}])], 'wide', config);
  assert.deepEqual(mute.faults, []); assert.match(mute.unclear[0], /a chip came \(div\.chip\) that names no place \(it has no aria-controls\)/); assert.equal(mute.pending, null);
  // a panel that states nothing: nothing is said of the chain
  const none = chainVerdict([st('rest', [m, U('supporting')]), one], 'wide', config);
  assert.deepEqual(none.faults, []); assert.match(none.unclear[0], /the panel section\.x states no id at rest, so the judge cannot tell which panel it is across a press \(ACTS\.md, ruling 49\)/);
  assert.match(chainVerdict([st('rest', [U('main')]), st('open', [U('main')])], 'sheets', config).unclear[0], /states no aria-label at rest/);
  // below medium: the sheet by its aria-label, the chip by its words; the chip that came is pressed, and stands for the panel only if the sheet of that very label comes back
  const a = S('main', 'Working copy sheet'), b = S('main', 'Workspace views sheet'), down = [st('rest', [a], ['Workspace views +']), st('open', [b], ['Working copy +'])];
  const fold = chainVerdict(down, 'sheets', config);
  assert.deepEqual(fold.faults, []); assert.deepEqual(fold.unclear, []); assert.deepEqual(fold.pending, {panel: 'Working copy sheet', chip: 'Working copy +'});
  const back = chainVerdict([...down, st('chip', [a], ['Workspace views +'], {reopens: 'Working copy sheet', at: [10, 20], landed: true})], 'sheets', config);
  assert.deepEqual(back.faults, []); assert.equal(back.reopened, 1); assert.deepEqual(back.pending, {panel: 'Workspace views sheet', chip: 'Workspace views +'});
  // twins: the press landed and another sheet came, or none: failed, saying where it landed; a press not shown to land: unproven, never failed
  assert.match(chainVerdict([...down, st('chip', [S('main', 'Working copy')], ['Workspace views +'], {reopens: 'Working copy sheet', at: [10, 20], landed: true})], 'sheets', config).faults[0], /the chip of "Working copy sheet" was pressed at 10,20, where the page's own hit test named it, and did not open it again/);
  const off = chainVerdict([...down, st('chip', [b], ['Working copy +'], {reopens: 'Working copy sheet', at: [10, 20], landed: false})], 'sheets', config);
  assert.deepEqual(off.faults, []); assert.match(off.unclear[0], /is not shown to have landed on it \(ACTS\.md, ruling 49\)/);
  // two chips of one view that state the same thing: the reading does not choose between them
  const alike = chainVerdict([st('rest', [a], ['Working copy +']), st('open', [b], ['Working copy +', 'Working copy +'])], 'sheets', config);
  assert.deepEqual(alike.faults, []); assert.match(alike.unclear[0], /two chips carry the same words "Working copy \+" after press 1: the judge does not choose between them \(ACTS\.md, ruling 49\)/);
  assert.match(chainVerdict([rest, one, st('open', [m, n(1), n(2)], ['panel-rhythm', 'panel-rhythm'])], 'wide', config).unclear[0], /two chips name the same place by their aria-controls "panel-rhythm" after press 2/);
  // no chip came at all: failed, below medium as above it
  assert.match(chainVerdict([st('rest', [a]), st('open', [b])], 'sheets', config).faults[0], /"Working copy sheet" left the view, but no chip stands for it/);
});
test('a chip nobody can press: which of the three was read, no press made, the kit\'s line; below medium failed only where one chip came (ruling 50)', async () => {
  // the kit's sentence stands once in the config, in one row of motion.interactions, and the reason names that row
  assert.equal(configText.split(KIT_CHIP).length - 1, 1); const row = config.motion.interactions.find(x => x.moves.includes(KIT_CHIP)), kit = 'The kit: "Pressing the chip opens it again." (config/showcase.json, motion.interactions n ' + row.n + ', "' + row.name + '"; ACTS.md, ruling 50).';
  // which of the three: no control; the browser's own word first; aria-disabled "true"; a census word with neither behind it is said as that
  assert.equal(noPressKind(null), 'no-control'); assert.equal(noPressKind({off: {i: 3, browser: true, aria: null}}), 'browser-disabled'); assert.equal(noPressKind({off: {i: 3, browser: true, aria: 'true'}}), 'browser-disabled');
  assert.equal(noPressKind({off: {i: 3, browser: false, aria: 'true'}}), 'aria-disabled'); assert.equal(noPressKind({off: {i: 3, browser: false, aria: 'false'}}), 'disabled'); assert.equal(noPressKind({off: null}), 'disabled');
  // The first of the three says what was read and no more (the lead, December 5, 2026, 6:43 PM MT): what the judge owner's census
  // lists as a control, by its own test, and that it lists none on the chip or in it. The two lines of census.mjs the words name
  // are held here as they stand: if what the census lists as a control changes, this goes red and the words are read again.
  const censusLines = readFileSync(join(root, 'tools/layoutcheck/census.mjs'), 'utf8').split('\n');
  assert.equal(censusLines[96], "  const targetSel = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=link],[role=slider],' +");
  assert.equal(censusLines[97], "    '[role=checkbox],[role=switch],[role=radio],[role=menuitem],[role=option],[tabindex]:not([tabindex=\"-1\"]),[contenteditable=\"\"],[contenteditable=true]';");
  // THE FOURTH WORD IS A GUARD (the lead, December 5, 2026, 6:43 and 6:59 PM MT). The census's `disabled` comes true in one line
  // only, held here as it stands: by `:disabled` or by aria-disabled "true", the two the reading names. No page can make a
  // census `disabled` with neither behind it, so the word 'disabled' is never read from a page; if this line moves, this goes
  // red and the guard is read again.
  assert.equal(censusLines[153], "      row.target = {disabled: e.matches(':disabled') || e.getAttribute('aria-disabled') === 'true', pointerEvents: s.pointerEvents,");
  assert.equal(censusLines.filter(l => /\bdisabled:/.test(l)).length, 1);
  assert.match(noPressSays({chip: 'panel-rhythm', element: 'div.chip', panel: 'panel-rhythm', afterPress: 2, came: 1, kind: 'disabled', control: {element: 'button', name: 'Rhythm +', browser: false, aria: 'false'}}, 'wide', config).words, /holds a control \(button\) that the census reads disabled at rest\. No press was made\./);
  // WHAT STOPPED THE CHAIN, in the record (the lead, 6:59 PM MT): "cannot be pressed" is said only where the page itself says
  // it, the two disabled kinds. Where the census lists no control with a part in view, that is said and no more.
  const {stoppedSays} = await import('./acts.mjs'); assert.equal(typeof stoppedSays, 'function');
  assert.equal(stoppedSays('panel-rhythm', 'div.chip', null), 'the census lists no control with a part in view on the chip "panel-rhythm" or in it, so no press was made');
  assert.equal(stoppedSays(null, 'div.chip', null), 'the census lists no control with a part in view on the chip (div.chip) or in it, so no press was made');
  assert.equal(stoppedSays(null, null, null), 'the census lists no control with a part in view on the chip (a chip) or in it, so no press was made');
  assert.equal(stoppedSays('panel-rhythm', 'div.chip', {off: {i: 3, browser: true, aria: null}}), 'the chip "panel-rhythm" holds a control that cannot be pressed: the browser reports it disabled (:disabled)');
  assert.equal(stoppedSays('panel-rhythm', 'div.chip', {off: {i: 3, browser: false, aria: 'true'}}), 'the chip "panel-rhythm" holds a control that the page says is not to be pressed: it states aria-disabled "true"');
  assert.equal(stoppedSays('panel-rhythm', 'div.chip', {off: null}), 'the chip "panel-rhythm" holds a control that the census reads disabled at rest, so no press was made');
  for (const k of [null, {off: null}]) assert.doesNotMatch(stoppedSays('panel-rhythm', 'div.chip', k), /holds no control|cannot be pressed|nothing in it/);
  const unseen = 'is not seen to hold a control: the judge owner\'s census lists as a control a link with an href, a button, a form field, a summary, and an element with a pressable role, a tabindex other than -1 or contenteditable (tools/layoutcheck/census.mjs, lines 97 and 98), and at rest it lists none with a part in view on the chip or in it';
  const button = (browser, aria) => ({element: 'button', name: 'Rhythm +', browser, aria}), n = (kind, control, more = {}) => ({chip: 'panel-rhythm', element: 'div.chip', panel: 'panel-rhythm', afterPress: 2, came: 1, kind, control, ...more});
  // wide and medium: failed for each of the three, whatever came; the words say which, that no press was made, and carry the kit's line
  for (const band of ['wide', 'medium']) {
    const none = noPressSays(n('no-control', null), band, config), off = noPressSays(n('browser-disabled', button(true, null)), band, config), aria = noPressSays(n('aria-disabled', button(false, 'true'), {came: 2}), band, config);
    assert.deepEqual([none.result, off.result, aria.result], ['failed', 'failed', 'failed']);
    assert.equal(none.words, 'The oldest panel "panel-rhythm" folded into a chip after press 2, and the chip that names its place (div.chip, aria-controls "panel-rhythm") ' + unseen + '. No press was made. ' + kit);
    assert.ok(!none.words.includes('holds no control') && !none.words.includes('nothing in it to press'), 'the reason does not say bare that the chip holds no control, nor that nothing in it can be pressed');
    assert.equal(off.words, 'The oldest panel "panel-rhythm" folded into a chip after press 2, and the chip that names its place (div.chip, aria-controls "panel-rhythm") holds a control (button) that the browser itself reports disabled at rest (:disabled): the browser gives it no press. No press was made. ' + kit);
    assert.equal(aria.words, 'The oldest panel "panel-rhythm" folded into a chip after press 2, and the chip that names its place (div.chip, aria-controls "panel-rhythm") holds a control (button) that states aria-disabled "true" at rest: the page itself says it is not to be pressed. No press was made. ' + kit);
    for (const x of [none, off, aria]) assert.ok(!x.words.includes('did not open it again'), 'no press was made, and the reason does not say one was');
  }
  assert.match(noPressSays(n('browser-disabled', button(true, 'true')), 'wide', config).words, /reports disabled at rest \(:disabled\) and that states aria-disabled "true": the browser gives it no press/);
  // below medium, exactly one chip came with the press: failed, with the ground in one sentence, both halves
  const sheet = (kind, control, more = {}) => ({chip: 'Findings +', element: 'div.chip', panel: 'Findings sheet', afterPress: 1, came: 1, kind, control, ...more});
  const ground = 'Either that chip stands for "Findings sheet", and then it cannot be pressed to open it again; or it does not, and then the panel that left folded into no chip (the same row: "The oldest panel moves back and shrinks to a chip."): the kit\'s line fails both ways. ' + kit;
  const one = noPressSays(sheet('browser-disabled', button(true, null)), 'sheets', config); assert.equal(one.result, 'failed');
  assert.equal(one.words, 'After press 1 the panel "Findings sheet" left the view and exactly one chip came with that press (div.chip, words "Findings +"). It holds a control (button) that the browser itself reports disabled at rest (:disabled): the browser gives it no press. No press was made. ' + ground);
  const said = noPressSays(sheet('aria-disabled', button(false, 'true')), 'sheets', config); assert.equal(said.result, 'failed'); assert.ok(said.words.includes('It holds a control (button) that states aria-disabled "true" at rest: the page itself says it is not to be pressed. No press was made. ' + ground));
  const bare = noPressSays(sheet('no-control', null, {chip: null}), 'sheets', config); assert.equal(bare.result, 'failed');
  assert.equal(bare.words, 'After press 1 the panel "Findings sheet" left the view and exactly one chip came with that press (div.chip). It ' + unseen + '. No press was made. ' + ground.replace('then it cannot be pressed to open it again', 'then the census lists no control to press it by and open it again'));
  assert.ok(!bare.words.includes('holds no control') && !bare.words.includes('nothing in it to press') && !bare.words.includes('cannot be pressed'), 'below medium too, and the ground says what was read');
  assert.ok(ground.includes('then it cannot be pressed to open it again'), 'the two disabled words keep the ground as it was');
  // twin: two chips came with the one press, or the count is not known: the ground does not reach, unproven for each of the three, never failed
  for (const came of [2, 3, null]) for (const x of [sheet('browser-disabled', button(true, null), {came}), sheet('aria-disabled', button(false, 'true'), {came}), sheet('no-control', null, {chip: null, came})]) {
    const two = noPressSays(x, 'sheets', config); assert.equal(two.result, 'unproven'); assert.match(two.words, /No press was made\. Below medium a chip stands for a panel only by the press \(ACTS\.md, ruling 49\): with more than one chip come, the judge cannot say that the one it cannot press is the one that stands for "Findings sheet", so the clause is neither passed nor failed \(ACTS\.md, ruling 50\)\.$/); }
  assert.match(noPressSays(sheet('browser-disabled', button(true, null), {came: 2}), 'sheets', config).words, /^After press 1 the panel "Findings sheet" left the view and 2 chips came with that press\. The one the judge would press \(div\.chip, words "Findings \+"\) holds a control \(button\) that the browser itself reports disabled at rest/);
  // the chain below medium: how many chips came is kept beside the chip to be pressed; a chip of no words that holds no control at all goes on to the visit
  const S = (role, name) => ({role, name}), st = (kind, panels, chips = []) => ({kind, panels, chips: chips.map(c => typeof c === 'string' ? {name: c} : c)}), a = S('main', 'Findings sheet'), b = S('main', 'Notes 1 sheet');
  const named = chainVerdict([st('rest', [a]), st('open', [b], ['Findings +'])], 'sheets', config); assert.equal(named.came, 1); assert.deepEqual(named.pending, {panel: 'Findings sheet', chip: 'Findings +'});
  assert.equal(chainVerdict([st('rest', [a]), st('open', [b], ['Findings +', 'Other +'])], 'sheets', config).came, 2);
  const none = chainVerdict([st('rest', [a]), st('open', [b], [{name: null, element: 'div.chip', control: 'none'}])], 'sheets', config);
  assert.deepEqual(none.faults, []); assert.deepEqual(none.unclear, []); assert.deepEqual(none.pending, {panel: 'Findings sheet', chip: null, element: 'div.chip'}); assert.equal(none.came, 1);
  // twin: a control that only lacks a name can be pressed by a visitor: unproven, in ruling 49's words, which gain that it was found
  const old = 'a further panel "Notes 1 sheet" opened and "Findings sheet" left the view; a chip came (div.chip) that holds no control with a name, so it cannot be pressed to show which panel it stands for (ACTS.md, ruling 49)';
  const nameless = chainVerdict([st('rest', [a]), st('open', [b], [{name: null, element: 'div.chip', control: 'unnamed', controlElement: 'button'}])], 'sheets', config);
  assert.deepEqual(nameless.faults, []); assert.equal(nameless.pending, null); assert.equal(nameless.unclear[0], old + '; a control without a name was found in it (button): a visitor can press it, and this judge, which tells a chip below medium by the name of its control, does not (ACTS.md, ruling 50)');
  // a step kept before this ruling says nothing of the chip's control: ruling 49's words, as they were
  assert.equal(chainVerdict([st('rest', [a]), st('open', [b], [{name: null, element: 'div.chip'}])], 'sheets', config).unclear[0], old);
  // what a chip holds that is not to be pressed is the reading's own claim, read with the census, and the chip's control carries it
  const el = (i, role, extra = {}) => ({i, role, desc: i === 1 ? 'button' : 'div.chip', visible: [0, 0, 10, 10], rect: [0, 0, 10, 10], transforms: [], ancestors: [], ...extra});
  const c = {elements: [el(0, 'chip'), el(1, null, {tag: 'button', ancestors: [0], target: {name: 'Findings +', disabled: true, reached: true}})], runs: []};
  const held = stateOf(c, 'sheets', [{i: 0, role: 'chip', id: null, label: null, controls: 'sheet-body', holds: [{i: 1, browser: false, aria: 'true'}]}]).chips[0].control;
  assert.deepEqual(held.off, {i: 1, browser: false, aria: 'true'}); assert.equal(held.desc, 'button'); assert.equal(noPressKind(held), 'aria-disabled');
  assert.equal(stateOf(c, 'sheets', [{i: 0, role: 'chip', id: null, label: null, controls: 'sheet-body'}]).chips[0].control.off, null);
  assert.ok(String(claimsIn).includes("x.matches(':disabled') || x.hasAttribute('aria-disabled')"), 'both words are read, each as it stands');
});
test('below medium a chip that stands after the press with the very words of one that stood before it: unproven, not failed (ruling 51)', () => {
  const S = (role, name) => ({role, name}), st = (kind, panels, chips = []) => ({kind, panels, chips: chips.map(c => typeof c === 'string' ? {name: c} : c)}), a = S('main', 'Findings sheet'), b = S('main', 'Notes 1 sheet');
  const same = chainVerdict([st('rest', [a], ['Findings +']), st('open', [b], ['Findings +'])], 'sheets', config);
  assert.deepEqual(same.faults, []); assert.equal(same.pending, null);
  assert.equal(same.unclear[0], 'a further panel "Notes 1 sheet" opened and "Findings sheet" left the view; no chip with words of its own came, and a chip stands there after the press with the very words "Findings +" that a chip carried before it: the judge cannot tell a chip that came from one that stayed, so it has not seen that no chip stands for "Findings sheet" (ACTS.md, ruling 51)');
  // twins: no chip stands after the press at all, or only one of no words that stood before it: failed, as before
  assert.match(chainVerdict([st('rest', [a], ['Findings +']), st('open', [b])], 'sheets', config).faults[0], /"Findings sheet" left the view, but no chip stands for it$/);
  assert.match(chainVerdict([st('rest', [a]), st('open', [b])], 'sheets', config).faults[0], /"Findings sheet" left the view, but no chip stands for it$/);
  // a chip with words of its own came beside the one that stood: the fold goes on to the press, as before
  assert.deepEqual(chainVerdict([st('rest', [a], ['Other +']), st('open', [b], ['Other +', 'Findings +'])], 'sheets', config).pending, {panel: 'Findings sheet', chip: 'Findings +'});
  // built below medium only: at wide and medium a chip that names another place before the press and after it is no chip for the panel, failed as before
  const m = S('main', 'panel-findings'), r = S('supporting', 'panel-rhythm'), n = k => S('supporting', 'panel-notes-' + k);
  assert.match(chainVerdict([st('rest', [m, r], ['panel-other']), st('open', [m, r, n(1)], ['panel-other']), st('open', [m, n(1), n(2)], ['panel-other'])], 'wide', config).faults[0], /"panel-rhythm" left the view, but no chip stands for it$/);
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

// ---- the glass half, the tissue half, the clause from its halves, the box, the reset: the tables, with no browser ----
// A panel painted by hand: `quad` is its corners as drawn, `body` its glass, `lit` the edge (0 top, 1 right, 2 bottom, 3 left)
// that carries a band of light 4 px deep inside it, 'all' for every edge, null for none.
const corners = q => [0, 1, 2, 3].map(i => [q[2 * i], q[2 * i + 1]]);
const inQuad = (q, x, y) => { const v = corners(q); return v.every((a, k) => { const b = v[(k + 1) % 4]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= 0; }); };
const offEdge = (q, k, x, y) => { const v = corners(q), a = v[k], b = v[(k + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
const glassPic = (quad, lit, body = 34, by = 60) => picture(400, 200, (x, y) => { const cx = x + 0.5, cy = y + 0.5; if (!inQuad(quad, cx, cy)) return ground;
  const on = lit === 'all' ? [0, 1, 2, 3].some(k => offEdge(quad, k, cx, cy) <= 4) : lit !== null && offEdge(quad, lit, cx, cy) <= 4; return on ? [body + by, body + by, body + by] : [body, body, body]; });
const cut = (p, x0, y0, w, h) => { const data = new Uint8Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) data.set(p.data.subarray(((y + y0) * p.width + x + x0) * 3, ((y + y0) * p.width + x + x0) * 3 + 3), (y * w + x) * 3); return {data, width: w, height: h, x: x0, y: y0}; };
test('the glass is measured in each picture\'s own band: an edge is brighter than in the picture with the pointer at the opposite point, never than at rest', async () => {
  const {edgeBrighter, nearestEdge, edgePoints} = await import('./acts.mjs');
  assert.equal(typeof edgeBrighter, 'function', 'acts.mjs exports edgeBrighter'); assert.equal(typeof nearestEdge, 'function', 'acts.mjs exports nearestEdge'); assert.equal(typeof edgePoints, 'function', 'acts.mjs exports edgePoints');
  const rule = ACTS.light, Q = square(100, 40, 200, 100);
  // The pointer's four places: a quarter of the shorter side inside the middle of each edge; each is nearest its own edge.
  assert.deepEqual(edgePoints(Q), [[200, 65], [275, 90], [200, 115], [125, 90]]);
  assert.deepEqual(edgePoints(Q).map(p => nearestEdge(Q, p).edge), ['top', 'right', 'bottom', 'left']);
  assert.deepEqual(nearestEdge(Q, [275, 90]), {k: 1, edge: 'right', d: 25});
  // A flat panel with the light: the right edge lit with the pointer by it, the left one with the pointer at the opposite point.
  const A = {pic: glassPic(Q, 1), quad: Q}, B = {pic: glassPic(Q, 3), quad: Q}, none = {pic: glassPic(Q, null), quad: Q};
  assert.deepEqual(edgeBrighter(A, B, 1), {litAlongPx: 100, edgePx: 100, seenAlongPx: 100, mostLevels: 60});
  assert.equal(edgeBrighter(A, B, 3).litAlongPx, 0);                                  // the far edge is the darker one
  assert.equal(edgeBrighter(none, none, 1).litAlongPx, 0);                            // no light at either place
  assert.equal(edgeBrighter({pic: glassPic(Q, 'all'), quad: Q}, {pic: glassPic(Q, 'all'), quad: Q}, 1).litAlongPx, 0); // every edge lit wherever the pointer is: the nearest is no brighter
  assert.equal(edgeBrighter({pic: glassPic(Q, 1, 34, rule.levels - 1), quad: Q}, B, 1).litAlongPx, 0); // one level short
  assert.equal(edgeBrighter({pic: glassPic(Q, 1, 34, rule.levels), quad: Q}, B, 1).litAlongPx, 100);
  // A panel that turns to the pointer with no light. At rest it stands turned and darker; under the pointer, at either place, it
  // faces and its glass is brighter all over. Against the opposite place nothing is brighter; against rest the turn itself reads
  // as light along the whole edge, which is why the measure is never taken against rest.
  const T = [100, 40, 290, 50, 290, 130, 100, 140], atRest = {pic: glassPic(T, null, 34), quad: T}, facedA = {pic: glassPic(Q, null, 60), quad: Q}, facedB = {pic: glassPic(Q, null, 60), quad: Q};
  assert.equal(edgeBrighter(facedA, facedB, 1).litAlongPx, 0);
  assert.equal(edgeBrighter(facedA, atRest, 1).litAlongPx >= rule.acrossPx, true);
  // Each picture's own corners: the panel stands 6 px farther right in one picture than in the other. With each band laid from
  // its own picture's edge the light is found; laid on the same pixels of the window for both, it is missed.
  const Q6 = square(106, 40, 200, 100), moved = {pic: glassPic(Q6, 1), quad: Q6};
  assert.equal(edgeBrighter(moved, B, 1).litAlongPx, 100);
  assert.equal(edgeBrighter({pic: moved.pic, quad: Q}, B, 1).litAlongPx, 0);
  // A picture cut from the window is laid where it was cut.
  assert.deepEqual(edgeBrighter({pic: cut(A.pic, 90, 30, 220, 120), quad: Q}, {pic: cut(B.pic, 80, 20, 240, 140), quad: Q}, 1), {litAlongPx: 100, edgePx: 100, seenAlongPx: 100, mostLevels: 60});
  // An edge that does not lie in its picture is not seen there, and says along how much of itself it was seen: unseen is not dark.
  assert.deepEqual(edgeBrighter({pic: cut(A.pic, 90, 30, 150, 120), quad: Q}, B, 1), {litAlongPx: 0, edgePx: 100, seenAlongPx: 0, mostLevels: 0});
  assert.deepEqual(edgeBrighter({pic: cut(A.pic, 90, 30, 220, 60), quad: Q}, B, 1), {litAlongPx: 50, edgePx: 100, seenAlongPx: 50, mostLevels: 60});
  assert.equal(edgeBrighter(A, {pic: cut(B.pic, 90, 30, 150, 120), quad: Q}, 1).seenAlongPx, 0);
});
test('the glass half: every edge read is brighter along 16 px against the opposite place, or it failed; nothing read, a picture never steady, or a page that changes by itself, is unproven', async () => {
  const {glassHalf, unmovedGapMs} = await import('./acts.mjs');
  assert.equal(typeof glassHalf, 'function', 'acts.mjs exports glassHalf'); assert.equal(typeof unmovedGapMs, 'function', 'acts.mjs exports unmovedGapMs');
  const px = ACTS.light.acrossPx, row = (panel, edge, more = {}) => ({panel, edge, onTop: true, oppositeOnTop: true, steady: true, nearPx: 180, edgePx: 186, seenPx: 186, farPx: 0, unmovedPx: 0, gapMs: 1730, unmovedMs: 1730, steadyMs: [12, 9], ...more});
  const four = (more = {}) => ['top', 'right', 'bottom', 'left'].map(e => row('Findings', e, more));
  const none = glassHalf([]); assert.equal(none.result, 'none'); assert.match(none.why, /no panel is open at rest/);
  const good = glassHalf(four()); assert.equal(good.result, 'satisfied'); assert.equal(good.read, 4);
  assert.match(good.why, /never against the picture at rest/); assert.match(good.why, /provisional until the look sample/);
  assert.match(good.why, /"Findings"/); assert.match(good.why, /1730 ms/); // each figure with the time that stood between its two pictures
  assert.equal(glassHalf(four({nearPx: px})).result, 'satisfied');
  // Every verdict says how many edges were read, how many are unproven and how many had a point not on top, and the reason prints the counts.
  assert.deepEqual([good.read, good.unproven, good.notOnTop], [4, 0, 0]); assert.match(good.why, /edges read 4, unproven 0, with a point not on top 0/);
  const dark = glassHalf([...four().slice(1), row('Findings', 'top', {nearPx: px - 1})]); assert.equal(dark.result, 'failed'); assert.match(dark.why, /the nearest edge of glass did not light/);
  assert.equal(glassHalf(four({farPx: 400})).result, 'satisfied');                    // the far edge is printed and decides nothing
  assert.match(glassHalf(four({farPx: 400})).why, /400 px/);
  // No pair of opposite points on top: nothing is read.
  const covered = glassHalf(four({onTop: false, oppositeOnTop: false, nearPx: null})); assert.equal(covered.result, 'unproven'); assert.equal(covered.read, 0); assert.match(covered.why, /no pair of opposite points is on top/);
  const onePair = glassHalf([row('Findings', 'top', {oppositeOnTop: false, nearPx: null}), row('Findings', 'bottom', {onTop: false, nearPx: null}), row('Findings', 'left'), row('Findings', 'right')]);
  assert.equal(onePair.result, 'unproven'); assert.deepEqual([onePair.read, onePair.unproven, onePair.notOnTop], [2, 0, 2]); // one pair is read, and it lit; the other is not reached, counted apart and named, and the half is unproven (ACTS.md, ruling 41)
  assert.deepEqual([covered.read, covered.unproven, covered.notOnTop], [0, 0, 4]);
  // A picture that never came steady is no reading; an edge read and dark beside it fails all the same.
  const moving = glassHalf([...four().slice(1), row('Findings', 'top', {steady: false})]); assert.equal(moving.result, 'unproven'); assert.match(moving.why, /never came steady/);
  assert.deepEqual([moving.read, moving.unproven, moving.notOnTop], [3, 1, 0]); assert.match(moving.why, /edges read 3, unproven 1, with a point not on top 0/);
  // One unproven edge, whatever its reason, and the glass is not passed, though every other edge lit.
  for (const more of [{steady: false}, {misplaced: true}, {seenPx: 185}, {unmovedPx: px}]) { const one = glassHalf([...four().slice(1), row('Findings', 'top', more)]); assert.equal(one.result, 'unproven', JSON.stringify(more)); assert.equal(one.unproven, 1, JSON.stringify(more)); }
  // Unproven hides no failure: a dark edge read fails beside an unproven one, whatever made that one unproven.
  for (const more of [{steady: false}, {misplaced: true}, {seenPx: 185}, {unmovedPx: px}]) { const both = glassHalf([row('Findings', 'top', more), row('Findings', 'right', {nearPx: 0}), ...four().slice(2)]); assert.equal(both.result, 'failed', JSON.stringify(more)); assert.deepEqual([both.read, both.unproven], [3, 1], JSON.stringify(more)); }
  assert.equal(glassHalf([row('Findings', 'top', {steady: false}), row('Findings', 'right', {nearPx: 0}), ...four().slice(2)]).result, 'failed');
  // An edge that did not lie wholly in its pictures is not read, lit or dark: what was not seen is not called dark.
  const unseen = glassHalf([...four().slice(1), row('Findings', 'top', {nearPx: 0, seenPx: 185})]); assert.equal(unseen.result, 'unproven'); assert.match(unseen.why, /did not lie wholly in its pictures/);
  assert.equal(glassHalf([...four().slice(1), row('Findings', 'top', {seenPx: 0, nearPx: 0})]).result, 'unproven');
  assert.equal(glassHalf([...four().slice(1), row('Findings', 'top', {seenPx: undefined})]).result, 'unproven');
  // The unmoved pair alone reaches the rule on an edge: the page changes by itself there, lit or dark.
  const self = glassHalf([...four().slice(1), row('Findings', 'top', {unmovedPx: px})]); assert.equal(self.result, 'unproven'); assert.match(self.why, /the page changes by itself/);
  assert.equal(glassHalf([...four().slice(1), row('Findings', 'top', {unmovedPx: px, nearPx: 0})]).result, 'unproven');
  assert.equal(glassHalf([...four().slice(1), row('Findings', 'top', {unmovedPx: px - 1})]).result, 'satisfied');
  // The unmoved pair stands apart by the time between the two pictures it sits beside, and by no less than 1,000 ms.
  assert.equal(ACTS.glass.unmovedLeastMs, 1000); assert.equal(unmovedGapMs(400), 1000); assert.equal(unmovedGapMs(1730), 1730);
});
test('the tissue half and the clause: a held frame is unproven whatever the pixels read; live, one half failed fails, one unproven is unproven', async () => {
  const {tissueHalf, lightClause, inBoth} = await import('./acts.mjs');
  assert.equal(typeof tissueHalf, 'function', 'acts.mjs exports tissueHalf'); assert.equal(typeof lightClause, 'function', 'acts.mjs exports lightClause'); assert.equal(typeof inBoth, 'function', 'acts.mjs exports inBoth');
  const px = ACTS.light.acrossPx, lit = (more = {}) => ({acrossPx: 120, nearerItsOwnPoint: true, unmovedAcrossPx: 0, ...more});
  assert.equal(tissueHalf([lit(), lit()]).result, 'satisfied');
  assert.equal(tissueHalf([lit(), lit({acrossPx: px - 1})]).result, 'failed'); assert.match(tissueHalf([lit(), lit({acrossPx: 0})]).why, /no light crossed the tissue/);
  assert.equal(tissueHalf([lit(), lit({nearerItsOwnPoint: false})]).result, 'failed'); assert.match(tissueHalf([lit(), lit({nearerItsOwnPoint: false})]).why, /did not follow/);
  for (const more of [{unmovedAcrossPx: px}, {unmovedAcrossPx: px, acrossPx: 0}]) { const t = tissueHalf([lit(), lit(more)]); assert.equal(t.result, 'unproven'); assert.match(t.why, /the page changes by itself/); }
  assert.equal(tissueHalf([lit(), lit({unmovedAcrossPx: px - 1})]).result, 'satisfied');
  // The clause from its halves.
  const S = 'satisfied', F = 'failed', U = 'unproven';
  for (const tissue of [S, F, U]) for (const glass of [S, F, U, 'none']) assert.equal(lightClause({held: true, tissue, glass}), U, 'held, tissue ' + tissue + ', glass ' + glass);
  const live = (tissue, glass) => lightClause({held: false, tissue, glass});
  assert.equal(live(S, S), S); assert.equal(live(S, 'none'), S); // no panel open at rest: judged on the tissue half alone
  assert.equal(live(F, S), F); assert.equal(live(S, F), F); assert.equal(live(F, 'none'), F); assert.equal(live(F, U), F); assert.equal(live(U, F), F);
  assert.equal(live(S, U), U); assert.equal(live(U, S), U); assert.equal(live(U, 'none'), U); // an open panel and no glass reading: never satisfied
  assert.throws(() => lightClause({held: null, tissue: S, glass: S}), /held/); // held is the readout's frame.frozen, true or false, and nothing else
  // A point is taken only where it lies inside the box read before the picture and the box read after it.
  assert.equal(inBoth([150, 100], [100, 50, 300, 150], [100, 50, 300, 150]), true);
  assert.equal(inBoth([150, 100], [100, 50, 300, 150], [160, 50, 360, 150]), false); assert.equal(inBoth([150, 100], [160, 50, 360, 150], [100, 50, 300, 150]), false);
  assert.equal(inBoth([150, 100], [100, 50, 300, 150], null), false); assert.equal(inBoth([150, 100], null, [100, 50, 300, 150]), false);
});
test('the reset by key: the page\'s own word that it is at rest, twice, then its outline against the outline at rest; by control, unproven', async () => {
  const {resetByKey, resetByControl} = await import('./acts.mjs');
  assert.equal(typeof resetByKey, 'function', 'acts.mjs exports resetByKey'); assert.equal(typeof resetByControl, 'function', 'acts.mjs exports resetByControl');
  const home = [768.5841591565052, 382.7543629888788, 1081.0577209281143, 786.5192948791396], away = [752.8532466444155, 384.72151492347484, 1094.6039404608405, 778.8132539173018];
  const read = (ms, atRest, outline) => ({ms, atRest, outline}), ask = reads => resetByKey({rest: home, held: away, reads});
  const back = ask([read(21, true, home), read(121, true, home)]); assert.equal(back.result, 'satisfied'); assert.equal(back.atMs, 121); assert.match(back.why, /equal to the outline at rest/);
  // At rest before the key too, where it stood turned and still: the word proves nothing by itself; the outline decides.
  const dead = ask([read(21, true, away), read(121, true, away)]); assert.equal(dead.result, 'failed'); assert.match(dead.why, /is not the outline at rest/);
  assert.equal(ask([read(21, true, home.map((v, i) => i ? v : v + 1e-9)), read(121, true, home.map((v, i) => i ? v : v + 1e-9))]).result, 'failed'); // equal is equal: no number of the judge's decides
  // On its way back: not at rest until it is there; read at once it would not be home.
  const slow = ask([read(20, false, away), read(120, false, [760, 383, 1088, 782]), read(220, true, home), read(320, true, home)]); assert.equal(slow.result, 'satisfied'); assert.equal(slow.atMs, 320);
  assert.equal(ask([read(20, true, away), read(120, false, away), read(220, true, home), read(320, true, home)]).atMs, 320); // two reads that agree, one after the other
  const never = ask(Array.from({length: 21}, (_, k) => read(k * 100, false, home))); assert.equal(never.result, 'unproven'); assert.match(never.why, /never at rest inside 2000 ms/); assert.match(never.why, /provisional/i);
  const once = ask([...Array.from({length: 20}, (_, k) => read(k * 100, false, home)), read(2000, true, home)]); assert.equal(once.result, 'unproven'); // one read at rest is not two
  for (const reads of [[read(21, undefined, home), read(121, undefined, home)], [read(21, null, home), read(121, null, home)]]) { const v1 = ask(reads); assert.equal(v1.result, 'unproven'); assert.match(v1.why, /no frame\.atRest in the readout/); }
  assert.equal(ask([]).result, 'unproven'); assert.match(resetByKey({rest: null, held: away, reads: [read(21, true, home), read(121, true, home)]}).why, /no outline at rest/);
  // A drag that did not move the outline leaves nothing for a reset to bring back: equal to rest would rest on nothing.
  const still = resetByKey({rest: home, held: home, reads: [read(21, true, home), read(121, true, home)]}); assert.equal(still.result, 'unproven'); assert.match(still.why, /the drag did not move the heart's outline/);
  // The 600 ms asked of ruling 29 stays printed and decides nothing: it is no argument here.
  assert.equal(resetByControl([]).result, 'unproven'); assert.equal(resetByControl(['Pause wave', 'Open notes']).why, 'no control named "Reset view" on the page; the reset control is looked for by that accessible name alone (ACTS.md, ruling 45)');
  const named = resetByControl(['Pause wave', 'Reset view']); assert.equal(named.result, 'unproven'); assert.match(named.why, /"Reset view"/); assert.match(named.why, /does not press it/);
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

// A POINT NOT ON TOP (ACTS.md, ruling 41). Three places, ONE point each and no other: the point of an edge in the glass walk, the
// middle of the page's Pause, the middle of a depth-1 control of the resting view. Where the point is not on top the place is
// "not reached": not pressed, not read. A clause that bears on it is unproven on that view; a place read that fails makes the
// clause failed, whatever was not reached.
test('a point not on top is not reached: counted and named with what covers it; a clause that bears on it is unproven, and what was read and failed stays failed; the views that hold one are listed apart', async () => {
  const {notReached, underNotReached, glassHalf, pauseHalf} = await import('./acts.mjs'), {pointsNotOnTop, coveredLines} = await import('./acts-unread.mjs');
  assert.equal(typeof notReached, 'function', 'acts.mjs exports notReached'); assert.equal(typeof underNotReached, 'function', 'acts.mjs exports underNotReached');
  assert.equal(typeof pauseHalf, 'function', 'acts.mjs exports pauseHalf'); assert.equal(typeof pointsNotOnTop, 'function', 'acts-unread.mjs exports pointsNotOnTop');
  // The words: the count first, then every place with its point and what covers it, and that ONE place was tried.
  const none = notReached([]); assert.equal(none.count, 0); assert.equal(none.words, 'points not on top: 0');
  const places = [{place: 'control', what: 'the control "Open notes"', at: [612, 28], cover: 'i.cover (note) "Notice"'}, {place: 'pause', what: 'the control "Pause wave"', at: [540, 28], cover: 'i.cover'}];
  const two = notReached(places); assert.equal(two.count, 2); assert.deepEqual(two.places, places);
  assert.equal(two.words, 'points not on top: 2 (the control "Open notes" at 612,28 under i.cover (note) "Notice"; the control "Pause wave" at 540,28 under i.cover); ' +
    'each was tried at ONE place and no other, and is not reached: it is not pressed and not read, and a clause that bears on it is unproven on this view unless a place that was read failed (ACTS.md, ruling 41)');
  assert.throws(() => notReached([{place: 'control', what: 'the control "x"', at: [1, 2], cover: null}]), /names what covers/);
  // The rule of a clause that bears on a place not reached: never satisfied, never let off; failed stays failed; with none, as it read.
  assert.deepEqual(['satisfied', 'not-applicable', 'unproven', 'failed'].map(r => underNotReached(r, 1)), ['unproven', 'unproven', 'unproven', 'failed']);
  assert.deepEqual(['satisfied', 'not-applicable', 'unproven', 'failed'].map(r => underNotReached(r, 0)), ['satisfied', 'not-applicable', 'unproven', 'failed']);
  // The glass half: an edge whose point is not on top says what covers it and is counted apart; the half is unproven though every edge read lit.
  const row = (edge, more = {}) => ({panel: 'Findings', edge, at: [10, 20], onTop: true, oppositeOnTop: true, cover: null, oppositeCover: null, steady: true, nearPx: 180, edgePx: 186, seenPx: 186, farPx: 0, unmovedPx: 0, gapMs: 1730, unmovedMs: 1730, steadyMs: [12, 9], ...more});
  const pair = [row('top', {onTop: false, cover: 'i.cover', nearPx: null}), row('bottom', {oppositeOnTop: false, oppositeCover: 'i.cover', nearPx: null})];
  const half = glassHalf([...pair, row('left'), row('right')]);
  assert.equal(half.result, 'unproven'); assert.deepEqual([half.read, half.unproven, half.notOnTop], [2, 0, 2]);
  assert.match(half.why, /^2 edges were not reached \(top of "Findings", bottom of "Findings"\)/); assert.match(half.why, /every edge that was read \(2\) was brighter/); assert.match(half.why, /ACTS\.md, ruling 41/);
  assert.match(half.why, /the top edge of "Findings", not reached: its point at 10,20 is not on top \(i\.cover stands on it\)/); assert.match(half.why, /the bottom edge of "Findings", not reached: the opposite point is not on top \(i\.cover stands on it\)/);
  assert.ok(half.why.includes('points not on top: 1 (the top edge of "Findings" at 10,20 under i.cover); each was tried at ONE place and no other'), half.why);
  assert.deepEqual(half.covered, [{place: 'edge', what: 'the top edge of "Findings"', at: [10, 20], cover: 'i.cover'}]); // the point, once: the opposite edge is not reached by the same point
  assert.deepEqual(glassHalf([row('top'), row('bottom'), row('left'), row('right')]).covered, []);
  assert.equal(glassHalf([row('top'), row('bottom'), row('left'), row('right')]).result, 'satisfied'); // its twin: nothing on top of a point, and every edge lit
  const dark = glassHalf([...pair, row('left', {nearPx: 0}), row('right')]); assert.equal(dark.result, 'failed'); assert.equal(dark.covered.length, 1); // a place read that fails makes it failed, whatever was not reached
  // Every point covered: nothing read, in the words the half has always said, with every point named.
  const all = glassHalf(['top', 'right', 'bottom', 'left'].map(e => row(e, {onTop: false, oppositeOnTop: false, cover: 'main.wide', oppositeCover: 'main.wide', nearPx: null})));
  assert.equal(all.result, 'unproven'); assert.match(all.why, /no pair of opposite points is on top/); assert.equal(all.covered.length, 4); assert.match(all.why, /points not on top: 4 \(/);
  // The Pause: found and not on top at its middle, it is not reached and not pressed, and the half is unproven; pressed, the edges speak.
  const stuck = pauseHalf({control: 'Pause wave', found: 1, pressed: false, notReached: [places[1]]});
  assert.equal(stuck.result, 'unproven'); assert.deepEqual(stuck.covered, [places[1]]);
  assert.ok(stuck.why.startsWith('the "Pause wave" control is not reached: points not on top: 1 (the control "Pause wave" at 540,28 under i.cover); each was tried at ONE place and no other'), stuck.why);
  assert.match(stuck.why, /the light was not read/); assert.equal(pauseHalf({control: 'Pause wave', found: 1, pressed: true, notReached: []}), null);
  // The list of a pass: every view on which the reading says a count above 0, once, with its places.
  const o = (clause, covered) => ({clause, result: 'unproven', reason: 'r', facts: {reading: 'acts', ...(covered ? {covered} : {})}});
  const audit = {cells: [
    {screen: 'A-1', size: 'wide', width: 1920, height: 1080, limit: 'count', observations: [o('oldest-fold-on-overflow', {count: 1, places: [places[0]]})]},
    {screen: 'A-1', size: 'wide', width: 1920, height: 1080, limit: 'light', observations: [o('other-panels-dim', {count: 1, places: [places[0]]}), o('pointer-light-on-tissue-and-nearest-glass', {count: 1, places: [places[1]]})]},
    {screen: 'A-2', size: 'wide', width: 1920, height: 1080, limit: 'count', observations: [o('oldest-fold-on-overflow', {count: 0, places: []})]},
    {screen: 'A-3', size: 'wide', width: 1920, height: 1080, limit: 'count', observations: [{clause: 'oldest-fold-on-overflow', result: 'unproven', facts: {reading: 'other', covered: {count: 3, places: []}}}]}]};
  assert.deepEqual(pointsNotOnTop(audit), [{view: 'A-1/wide', width: 1920, height: 1080, count: 2, places}]);
  assert.deepEqual(coveredLines(audit), ['Points not on top (not reached; ONE place tried at each and no other; ACTS.md, ruling 41): on 1 of the 2 views the reading acts spoke of; by place: control 1, pause 1, edge 0.',
    '  A-1/wide (1920 x 1080) count 2: the control "Open notes" at 612,28 under i.cover (note) "Notice"; the control "Pause wave" at 540,28 under i.cover']);
  assert.match(coveredLines({cells: []}).at(-1), /spoke of no view in this audit: the list says nothing/);
});

// THE PAUSE'S NAME (ACTS.md, ruling 42): looked for by its accessible name "Pause wave", held in ONE place in the code; renamed
// or not found is unproven, and the reason says it was looked for by that name alone.
test('the Pause is looked for by its accessible name, held in one place in the code; not found, the half is unproven and says it was looked for by that name alone', async () => {
  const {PAUSE, pauseHalf} = await import('./acts.mjs');
  assert.equal(PAUSE, 'Pause wave'); assert.equal(typeof pauseHalf, 'function', 'acts.mjs exports pauseHalf');
  // One place: the name stands in one line of acts.mjs that is not a comment, the line that holds it, and every other use is PAUSE.
  const code = readFileSync(join(root, 'tools/layoutcheck/acts.mjs'), 'utf8').split('\n').filter(l => !l.trimStart().startsWith('//'));
  assert.deepEqual(code.filter(l => l.includes('Pause wave')), ["export const PAUSE = 'Pause wave';"]);
  const lost = pauseHalf({control: PAUSE, found: 0, pressed: false, notReached: []});
  assert.equal(lost.result, 'unproven'); assert.deepEqual(lost.covered, []);
  assert.equal(lost.why, 'no "Pause wave" control stands on the page at the live address; it was looked for by that name alone (its accessible name, exactly), and a control that was renamed is not found, ' +
    'so the page could not be stopped by its own control and the light was not read (ACTS.md, ruling 30 and ACTS.md, ruling 42)');
  // Both ways: pressed, this says nothing and the edges are read.
  assert.equal(pauseHalf({control: PAUSE, found: 1, pressed: true, notReached: []}), null);
  // Its pages: the page whose control is renamed, and its twin, the same page with the control so named.
  const html = readFileSync(join(fixtureDir, 'acts.html'), 'utf8');
  assert.ok(html.includes("'pause-renamed': {pause: 'Pause the wave'}"), 'fixtures/acts.html holds the page whose control is renamed');
  assert.deepEqual(actsGlassPages.filter(f => /-(pause-renamed|faces)-wide$/.test(f.name)).map(f => [f.name, f.glass]), [['acts-glass-faces-wide', 'satisfied'], ['acts-glass-pause-renamed-wide', 'unproven']]);
});

// THE DRAG (ACTS.md, ruling 44). As its own observation it reads unproven until the lead names a subject id; the amount dragged
// is a named limit, not a pass. Inside the light clause the turn is printed and turns nothing: its figure only says whether a
// page answers a pointer, which can make a failure and can never make a pass.
test('the drag: its own observation is unproven until the lead names the id; in the light clause its figure can make a failure and never a pass', async () => {
  const {dragObservation, stillLight, DRAG_UNJUDGED} = await import('./acts.mjs');
  assert.equal(typeof dragObservation, 'function', 'acts.mjs exports dragObservation'); assert.equal(typeof stillLight, 'function', 'acts.mjs exports stillLight');
  assert.equal(DRAG_UNJUDGED, 'the drag is not judged until the lead names the subject id that holds it; the amount dragged is a named limit, not a pass');
  const home = [768.5, 382.7, 1081, 786.5], away = [752.8, 384.7, 1094.6, 778.8];
  for (const turn of [{byPx: 240, steps: 8, outlineAtRest: home, outlineHeld: away}, {byPx: 240, steps: 8, outlineAtRest: home, outlineHeld: home}, null]) { const d = dragObservation(turn);
    assert.equal(d.result, 'unproven', JSON.stringify(turn)); assert.ok(d.why.startsWith('unproven: ' + DRAG_UNJUDGED + ' (ACTS.md, ruling 44)'), d.why); }
  assert.match(dragObservation({byPx: 240, steps: 8, outlineAtRest: home, outlineHeld: away}).why, /dragged by 240 px in 8 steps/);
  // The light clause at the still address, every case. wrong: a light was missing or did not follow. answers: the page answered
  // a pointer (a panel turned under it, or the drag changed the heart's picture).
  const cases = []; for (const finger of [false, true]) for (const wrong of [false, true]) for (const noGlass of [false, true]) for (const held of [false, true]) for (const answers of [false, true]) cases.push({finger, wrong, noGlass, held, answers});
  // NEVER A PASS: a page on which the drag answers and the light does not must not read satisfied.
  for (const c of cases.filter(c => c.wrong)) assert.notEqual(stillLight(c), 'satisfied', JSON.stringify(c));
  assert.equal(stillLight({finger: false, wrong: true, noGlass: false, held: false, answers: true}), 'failed');
  assert.equal(stillLight({finger: false, wrong: true, noGlass: true, held: false, answers: true}), 'failed');
  // The figure changes one thing only: where a light is missing on a live page at a mouse size, unproven becomes failed. Elsewhere the word is the same with it and without it.
  for (const c of cases) { const without = stillLight({...c, answers: false}), with_ = stillLight({...c, answers: true});
    if (c.wrong && !c.held && !c.finger) assert.deepEqual([without, with_], ['unproven', 'failed'], JSON.stringify(c)); else assert.equal(without, with_, JSON.stringify(c)); }
  // And a pass is a pass by the light alone: nothing missing, a panel open, a mouse size, whatever the drag did.
  for (const c of cases) assert.equal(stillLight(c) === 'satisfied', !c.wrong && !c.noGlass && !c.finger, JSON.stringify(c));
  // The reason of the clause prints the turn in the ruled words: the judge builds it from DRAG_UNJUDGED and cites the ruling.
  const src = readFileSync(join(root, 'tools/layoutcheck/acts.mjs'), 'utf8');
  assert.ok(src.includes("A drag of one eighth of the width changed ' + turnPx + ' px of the heart\\'s picture (' + DRAG_UNJUDGED + '; its figure says only whether the page answers a pointer, which can make a failure and never a pass; ' + cite(44) + ')"), 'the light clause prints the turn in the ruled words');
});

// THE RESET (ACTS.md, ruling 45): ONE observation with both halves, by key and by control; the control looked for by its
// accessible name "Reset view", held in one place; unproven until the reset control is joined and the lead names the id,
// whatever the halves read, each half printed inside as it read.
test('the reset is one observation with both halves, the control looked for by its accessible name "Reset view" alone; unproven until the lead names the id, each half printed as it read', async () => {
  const {RESET, resetByControl, resetObservation} = await import('./acts.mjs');
  assert.equal(RESET, 'Reset view'); assert.equal(typeof resetObservation, 'function', 'acts.mjs exports resetObservation');
  const code = readFileSync(join(root, 'tools/layoutcheck/acts.mjs'), 'utf8').split('\n').filter(l => !l.trimStart().startsWith('//'));
  assert.deepEqual(code.filter(l => l.includes('Reset view')), ["export const RESET = 'Reset view';"]);
  // Exactly that name: a control whose name only says reset is not it.
  for (const names of [['Reset'], ['reset view'], ['Reset view now'], ['Reset the view', 'Pause wave'], []]) { const v = resetByControl(names); assert.equal(v.result, 'unproven'); assert.equal(v.found, false, JSON.stringify(names)); assert.match(v.why, /^no control named "Reset view" on the page/); }
  assert.equal(resetByControl(['Pause wave', 'Reset view']).found, true);
  const home = [768.5841591565052, 382.7543629888788, 1081.0577209281143, 786.5192948791396], away = [752.8532466444155, 384.72151492347484, 1094.6039404608405, 778.8132539173018];
  const read = (ms, atRest, outline) => ({ms, atRest, outline}), one = (reads, names) => resetObservation({key: {rest: home, held: away, reads}, names});
  // Whatever the halves read, the one observation is unproven, and says until when; each half stands inside as it read.
  const back = one([read(21, true, home), read(121, true, home)], ['Reset view']);
  assert.equal(back.result, 'unproven'); assert.deepEqual([back.halves.key.result, back.halves.control.result], ['satisfied', 'unproven']);
  assert.ok(back.why.startsWith('unproven until the reset control is joined and the lead names the subject id that holds it, whatever the halves read (ACTS.md, ruling 45). By key, satisfied: '), back.why);
  assert.match(back.why, /By control, unproven: a control named "Reset view" is on the page/);
  const dead = one([read(21, true, away), read(121, true, away)], []);
  assert.equal(dead.result, 'unproven'); assert.equal(dead.halves.key.result, 'failed'); assert.match(dead.why, /By key, failed: .*is not the outline at rest/); // a failed key half is printed as failed
  assert.match(dead.why, /By control, unproven: no control named "Reset view" on the page/);
  assert.equal(one([], []).halves.key.result, 'unproven');
});

// SETTLED (ACTS.md, ruling 52). What these hold without a browser: the decision on one pair of readings; the order and the
// bound of the readings against a page that is played here (its frames, its corners as of the last frame it ran, its running
// animations); the two questions asked inside the page, against stand-ins; the words; and that every place of the visit that
// decides rest by corners goes through the one rule. The page played here can do what no page of fixtures/acts.html does
// to the same result on every machine: run no frame for a time while it still answers.
const QUAD_REST = [0, 0, 100, 0, 100, 50, 0, 50], QUAD_PART = [0, 0, 102.109, 0, 102.109, 50, 0, 50];
const playedPage = ({frameAt, quadAt, runningAt = () => [], costMs = 1}) => { let t = 0; const calls = [], shown = () => Math.max(0, ...frameAt.filter(f => f <= t));
  return {calls, at: () => t, io: {now: () => t,
    quad: async () => { calls.push('quad'); t += costMs; return quadAt(shown()); },
    running: async () => { calls.push('running'); t += costMs; return runningAt(t); },
    // As the page answers it: at the first frame of its own by which "least" frames have run and leastMs have passed, or at capMs.
    ran: async ({least, leastMs, capMs}) => { calls.push('ran'); const t0 = t, later = frameAt.filter(f => f > t0), end = later.find((f, n) => n + 1 >= least && f - t0 >= leastMs);
      t = end !== undefined && end - t0 <= capMs ? end : t0 + capMs; return {frames: later.filter(f => f <= t).length, ms: t - t0}; }}}; };
const every = (ms, from, to) => { const out = []; for (let f = from; f <= to; f += ms) out.push(f); return out; };

test('a chip whose control the census lists with no part in view (ruling 50, the third of the named limit): the result stands as built, and the words tell it from a chip where the census lists nothing', () => {
  const {stoppedSays} = actsAll, UN = 'is not seen to hold a control: the judge owner\'s census lists as a control a link with an href, a button, a form field, a summary, and an element with a pressable role, a tabindex other than -1 or contenteditable (tools/layoutcheck/census.mjs, lines 97 and 98), and at rest it lists none with a part in view on the chip or in it';
  // the census as the judge owner's gives it: the chip in view, and a button in it with a box and no part in view
  const el = (i, role, extra = {}) => ({i, role, desc: 'div.chip', visible: [0, 0, 10, 10], rect: [0, 0, 10, 10], transforms: [], ancestors: [], ...extra});
  const button = extra => el(1, null, {desc: 'button', tag: 'button', ancestors: [0], target: {name: 'Findings +', disabled: false, reached: false}, ...extra});
  const hidden = stateOf({elements: [el(0, 'chip'), button({visible: null, rect: [40, 300, 86.4, 21]})], runs: []}, 'wide', [{i: 0, role: 'chip', id: null, label: null, controls: 'panel-findings'}]).chips[0];
  assert.equal(hidden.control, null, 'the reading\'s own filter drops it: the chip reads as the first of the three');
  assert.deepEqual(hidden.unseen, [{element: 'button', name: 'Findings +', rect: [40, 300, 86.4, 21]}], 'and what the census lists there is kept, with what it is and its box');
  assert.equal(noPressKind(hidden.control), 'no-control');
  // its twins: a chip in which the census lists nothing, and one whose button has a part in view
  const bare = stateOf({elements: [el(0, 'chip')], runs: []}, 'wide', []).chips[0]; assert.equal(bare.control, null); assert.ok(!('unseen' in bare), 'nothing listed, nothing kept');
  const seen = stateOf({elements: [el(0, 'chip'), button({})], runs: []}, 'wide', []).chips[0]; assert.equal(seen.control.desc, 'button'); assert.ok(!('unseen' in seen), 'a control with a part in view is the chip\'s control');
  // a control with no part in view that is outside the chip is not the chip's
  assert.ok(!('unseen' in stateOf({elements: [el(0, 'chip'), button({visible: null, ancestors: []})], runs: []}, 'wide', []).chips[0]));
  // the words: the first of the three word for word, then what the census does list, what it is, its box, and whose filter drops it
  const told = '; it does list 1 there with no part in view, and this reading drops what has no part in view by its own filter (tools/layoutcheck/acts.mjs, stateOf, its first line), so no press is tried on it or on the chip\'s box: button "Findings +" at left 40, top 300, 86.4 wide and 21 high (px, its box as the census gives it)';
  const kit = 'The kit: "' + KIT_CHIP + '" (config/showcase.json, motion.interactions n 8, "' + config.motion.interactions.find(x => x.n === 8).name + '"; ACTS.md, ruling 50).';
  const n = (band, more = {}) => ({chip: band === 'sheets' ? null : 'panel-findings', element: 'div.chip', panel: band === 'sheets' ? 'Findings sheet' : 'panel-findings', afterPress: 1, came: 1, kind: 'no-control', control: null, ...more});
  for (const band of ['wide', 'medium']) { const w = noPressSays(n(band, {unseen: hidden.unseen}), band, config); assert.equal(w.result, 'failed', 'the result stands as built');
    assert.equal(w.words, 'The oldest panel "panel-findings" folded into a chip after press 1, and the chip that names its place (div.chip, aria-controls "panel-findings") ' + UN + told + '. No press was made. ' + kit);
    const none = noPressSays(n(band), band, config); assert.equal(none.result, 'failed');
    assert.equal(none.words, 'The oldest panel "panel-findings" folded into a chip after press 1, and the chip that names its place (div.chip, aria-controls "panel-findings") ' + UN + '. No press was made. ' + kit, 'where the census lists nothing the words stand as they stood');
    assert.ok(!none.words.includes('it does list') && !w.words.includes(UN + '. No press'), 'each says what the other does not'); }
  // below medium: failed by the ground where one chip came, and the ground says a part in view; unproven where two came
  const one = noPressSays(n('sheets', {unseen: hidden.unseen}), 'sheets', config); assert.equal(one.result, 'failed');
  assert.equal(one.words, 'After press 1 the panel "Findings sheet" left the view and exactly one chip came with that press (div.chip). It ' + UN + told + '. No press was made. Either that chip stands for "Findings sheet", and then the census lists no control with a part in view to press it by and open it again; or it does not, and then the panel that left folded into no chip (the same row: "The oldest panel moves back and shrinks to a chip."): the kit\'s line fails both ways. ' + kit);
  assert.ok(noPressSays(n('sheets'), 'sheets', config).words.includes('and then the census lists no control to press it by and open it again;'), 'where the census lists nothing the ground stands as it stood');
  const two = noPressSays(n('sheets', {unseen: hidden.unseen, came: 2}), 'sheets', config); assert.equal(two.result, 'unproven'); assert.ok(two.words.includes('The one the judge would press (div.chip) ' + UN + told + '. No press was made. Below medium'));
  // two listed, and one with no name
  const more = noPressSays(n('wide', {unseen: [...hidden.unseen, {element: 'a.more', name: '', rect: [0, 0, 5, 5]}]}), 'wide', config).words;
  assert.ok(more.includes('; it does list 2 there with no part in view, and this reading drops') && more.includes('box: button "Findings +" at left 40, top 300, 86.4 wide and 21 high; a.more (no name) at left 0, top 0, 5 wide and 5 high (px, their boxes as the census gives them). No press was made.'));
  // the record's own word for what stopped the chain says the same
  assert.equal(stoppedSays('panel-findings', 'div.chip', null, hidden.unseen), 'the census lists no control with a part in view on the chip "panel-findings" or in it (it lists 1 there with no part in view, dropped by this reading\'s own filter: button "Findings +" at left 40, top 300, 86.4 wide and 21 high), so no press was made');
  assert.equal(stoppedSays('panel-findings', 'div.chip', null), 'the census lists no control with a part in view on the chip "panel-findings" or in it, so no press was made');
  assert.equal(stoppedSays('panel-findings', 'div.chip', null, []), stoppedSays('panel-findings', 'div.chip', null));
  // the filter the words name stands where they say, and the visit hands what it dropped to the record
  const src = readFileSync(join(root, 'tools/layoutcheck/acts.mjs'), 'utf8'), at = src.indexOf('export function stateOf(');
  assert.ok(src.slice(at).split('\n')[1].includes('const seen = c.elements.filter(e => e.visible)'), 'stateOf, its first line');
  assert.ok(src.includes('...(!k && v.pending.unseen?.length ? {unseen: v.pending.unseen} : {})') && src.includes('stoppedSays(v.pending.chip, element, k, k ? [] : v.pending.unseen)'), 'the visit keeps what the filter dropped');
  // the chip the verdict would press carries what was dropped in it: at wide by the place it names, below medium by its place among the chips without words
  const P = name => ({role: 'supporting', name}), step = (kind, panels, chips = []) => ({kind, panels, chips});
  const atWide = chainVerdict([step('rest', [P('panel-a'), P('panel-b')]), step('open', [P('panel-b'), P('panel-c')], [{name: 'panel-a', control: 'none', unseen: hidden.unseen}])], 'wide', config);
  assert.deepEqual(atWide.pending, {panel: 'panel-a', chip: 'panel-a', unseen: hidden.unseen});
  const below = chainVerdict([step('rest', [{role: 'main', name: 'A sheet'}], [{name: null, element: 'div.chip', control: 'none'}]), step('open', [{role: 'main', name: 'B sheet'}], [{name: null, element: 'div.chip', control: 'none'}, {name: null, element: 'div.chip', control: 'none', unseen: hidden.unseen}])], 'sheets', config);
  assert.deepEqual(below.pending, {panel: 'A sheet', chip: null, element: 'div.chip', unseen: hidden.unseen}, 'the second chip without words is the one that came, and what was dropped in it comes with it');
  const plain = chainVerdict([step('rest', [P('panel-a'), P('panel-b')]), step('open', [P('panel-b'), P('panel-c')], [{name: 'panel-a', control: 'none'}])], 'wide', config);
  assert.deepEqual(plain.pending, {panel: 'panel-a', chip: 'panel-a'}, 'nothing dropped, nothing carried');
});
test('settled, one pair of readings (ruling 52): no running animation with an end before or after, 100 ms and two frames of the page between, within 0.5 px; and nothing the mended rule calls settled was unsettled by the rule before it', () => {
  const {settledPair} = actsAll, S = ACTS.settle;
  assert.equal(typeof settledPair, 'function', 'acts.mjs exports settledPair');
  assert.deepEqual(S, {everyMs: 100, withinPx: 0.5, boundMs: 2000, frames: 2}, 'the figures: 100 ms, 0.5 px and 2,000 ms as they stood (ruling 6), and two frames (ruling 52)');
  const pair = over => ({first: QUAD_REST, second: QUAD_REST, gapMs: 100, frames: 2, before: [], after: [], ...over}), moved = by => QUAD_REST.map((v, k) => k === 2 ? v + by : v), one = [{where: 'on', what: 'transition of transform', endMs: 250}];
  assert.deepEqual(settledPair(pair({})), {settled: true, why: null, offPx: 0});
  assert.equal(settledPair(pair({second: moved(0.5)})).settled, true, 'within 0.5 px: 0.5 agrees');
  assert.deepEqual(settledPair(pair({second: moved(0.501)})), {settled: false, why: 'moved', offPx: 0.501});
  assert.equal(settledPair(pair({frames: 1})).why, 'frames', 'one frame between is not two');
  assert.equal(settledPair(pair({frames: 0})).why, 'frames');
  assert.equal(settledPair(pair({gapMs: 99})).why, 'early', '99 ms apart is not 100');
  assert.equal(settledPair(pair({before: one})).why, 'animation', 'a running animation seen before the first reading');
  assert.equal(settledPair(pair({after: one})).why, 'animation', 'and one seen after the second');
  assert.equal(settledPair(pair({after: one, second: moved(3), frames: 0})).why, 'animation', 'the animation is said first');
  // NOTHING LOOSENED. The rule before this ruling, word for word of its code: quadOff(q, prev) <= S.withinPx, on two readings
  // 100 ms apart. Over pairs of every kind, each one the mended rule calls settled the rule before it calls settled too.
  const before52 = p => quadOff(p.second, p.first) <= 0.5 && p.gapMs >= 100; let both = 0, olderOnly = 0, seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (let n = 0; n < 4000; n++) { const p = pair({second: moved(rnd() < .5 ? rnd() * .5 : rnd() * 3), gapMs: 90 + Math.floor(rnd() * 40), frames: Math.floor(rnd() * 4), before: rnd() < .2 ? one : [], after: rnd() < .2 ? one : []}), now = settledPair(p).settled;
    assert.ok(!now || before52(p), 'the mended rule called settled a pair the rule before it did not: ' + JSON.stringify(p));
    if (now) both++; else if (before52(p)) olderOnly++; }
  assert.ok(both > 100 && olderOnly > 100, 'pairs of both kinds were tried: ' + both + ' settled by both, ' + olderOnly + ' by the rule before only');
});

test('settled, the readings (ruling 52): a look, a reading, the wait for the page\'s frames, a reading, a look; a page that ran no frame, or holds an animation, is not settled where it stands; past the bound it is not settled, and says why', async () => {
  const {settleBy} = actsAll, S = ACTS.settle;
  assert.equal(typeof settleBy, 'function', 'acts.mjs exports settleBy');
  // A page at rest: one pair, in this order, and the second reading carries the frames that ran.
  const still = playedPage({frameAt: every(16, 16, 4000), quadAt: () => QUAD_REST}), a = await settleBy(still.io, S);
  assert.deepEqual(still.calls, ['running', 'quad', 'ran', 'quad', 'running']);
  assert.equal(a.settled, true); assert.deepEqual(a.quad, QUAD_REST); assert.equal(a.frames.length, 2); assert.ok(a.frames[1].ran >= 2 && a.frames[1].ms >= 100, JSON.stringify(a.frames));
  // The page of IN-1 as it was measured: the panel is on its way back, the page runs no frame for 290 ms and still answers, so
  // two readings 100 ms apart both give the corners of the last frame, 2.109 px from rest, and the rule before this ruling
  // called that settled. Nothing here is an animation the look can see: the two frames alone hold it.
  const stalled = {frameAt: [...every(16, 0, 0), ...every(16, 290, 4000)], quadAt: shown => shown < 290 ? QUAD_PART : QUAD_REST};
  const older = playedPage(stalled), first = await older.io.quad(); older.io.ran({least: 0, leastMs: 100, capMs: 100}); const second = await older.io.quad();
  assert.ok(quadOff(second, first) <= S.withinPx && quadOff(first, QUAD_REST) > 2, 'two readings 100 ms apart agree while the panel stands 2.109 px from rest');
  const b = await settleBy(playedPage(stalled).io, S);
  assert.equal(b.settled, true); assert.deepEqual(b.quad, QUAD_REST, 'settled only where the panel came to rest'); assert.equal(b.frames.length, 4, 'two pairs: the first moved across the frames waited for');
  // The same with frames running and an animation with an end holding the panel part-way for 700 ms (the pages returns-held and faces-held): the look alone holds it.
  const heldBy = {frameAt: every(16, 16, 4000), quadAt: shown => shown < 800 ? QUAD_PART : QUAD_REST, runningAt: t => t < 800 ? [{where: 'on', what: 'a script\'s animation', endMs: 800}] : []};
  const c = await settleBy(playedPage(heldBy).io, S);
  assert.equal(c.settled, true); assert.deepEqual(c.quad, QUAD_REST); assert.ok(c.frames.at(-1).ms >= 800 && c.frames.at(-1).ms < S.boundMs, JSON.stringify(c.frames.at(-1)));
  // Past the bound: an animation that does not end in time; a page that runs no frame at all; a panel that never stands still.
  const late = playedPage({...heldBy, quadAt: () => QUAD_PART, runningAt: () => [{where: 'above', what: 'transition of transform', endMs: 6000}]}), d = await settleBy(late.io, S);
  assert.equal(d.settled, false); assert.equal(d.why, 'animation'); assert.deepEqual(d.running, [{where: 'above', what: 'transition of transform', endMs: 6000}]); assert.ok(late.at() >= S.boundMs && late.at() < S.boundMs + 300, 'it stops at the bound: ' + late.at());
  const frameless = playedPage({frameAt: [], quadAt: () => QUAD_REST}), e = await settleBy(frameless.io, S);
  assert.equal(e.settled, false); assert.equal(e.why, 'frames'); assert.equal(e.ran, 0); assert.ok(frameless.at() >= S.boundMs && frameless.at() < S.boundMs + 300, 'a page that runs no frame is not waited for past the bound: ' + frameless.at());
  const restless = playedPage({frameAt: every(16, 16, 4000), quadAt: shown => QUAD_REST.map((v, k) => k === 2 ? v + shown / 10 : v)}), f = await settleBy(restless.io, S);
  assert.equal(f.settled, false); assert.equal(f.why, 'moved'); assert.ok(f.offPx > S.withinPx);
});

test('settled, the two questions asked in the page (ruling 52): the running animations with an end on the panel, above it or inside it, and no other; the frames the page itself ran', async () => {
  const {runningOn, framesRun} = actsAll;
  assert.equal(typeof runningOn, 'function', 'acts.mjs exports runningOn'); assert.equal(typeof framesRun, 'function', 'acts.mjs exports framesRun');
  // Elements stood in for by what the question asks of them: contains().
  const child = {name: 'child', contains: () => false}, panel = {name: 'panel', contains: x => x === panel || x === child},
    above = {name: 'main', contains: x => [above, panel, child].includes(x)}, other = {name: 'other', contains: x => x === other};
  const anim = (target, over = {}) => ({playState: 'running', transitionProperty: 'transform', effect: {target, getComputedTiming: () => ({endTime: 250})}, ...over});
  const doc = list => ({getAnimations: () => list});
  assert.deepEqual(runningOn.call(panel, doc([anim(panel), anim(above), anim(child), anim(other)])), [{where: 'on', what: 'transition of transform', endMs: 250}, {where: 'above', what: 'transition of transform', endMs: 250}, {where: 'inside', what: 'transition of transform', endMs: 250}], 'another element\'s animation is not the panel\'s');
  assert.deepEqual(runningOn.call(panel, doc([anim(panel, {playState: 'finished'}), anim(panel, {playState: 'paused'}), anim(panel, {effect: {target: panel, getComputedTiming: () => ({endTime: Infinity})}}), anim(panel, {effect: null})])), [], 'one that is not running, one with no end, one with nothing to read: none is waited for');
  assert.deepEqual(runningOn.call(panel, doc([anim(panel, {transitionProperty: undefined, animationName: 'sway'}), anim(panel, {transitionProperty: undefined})])).map(x => x.what), ['animation sway', 'a script\'s animation']);
  // The frames: a window stood in for, whose clock and frames are moved by hand.
  const windowOf = () => { let now = 0, frames = [], timers = []; return {performance: {now: () => now}, requestAnimationFrame: f => { frames.push(f); }, setTimeout: (f, ms) => { timers.push({f, at: now + ms}); },
    frame: ms => { now = ms; const run = frames; frames = []; for (const f of run) f(ms); }, pass: ms => { now = ms; for (const x of timers.filter(x => x.at <= now)) x.f(); timers = timers.filter(x => x.at > now); }}; };
  let w = windowOf(), got = null; framesRun({least: 2, leastMs: 100, capMs: 2000}, w).then(x => { got = x; });
  w.frame(16); w.frame(33); await null; assert.equal(got, null, 'two frames in 33 ms: 100 ms have not passed');
  w.frame(120); await null; assert.deepEqual(got, {frames: 3, ms: 120}, 'it answers on a frame of the page, with the count of frames the page ran');
  w = windowOf(); got = null; framesRun({least: 2, leastMs: 100, capMs: 2000}, w).then(x => { got = x; });
  w.frame(150); await null; assert.equal(got, null, 'one frame in 150 ms is not two');
  w.pass(2000); await null; assert.deepEqual(got, {frames: 1, ms: 2000}, 'a page that does not run two frames is waited for no longer than it was told');
  w.frame(2100); await null; assert.deepEqual(got, {frames: 1, ms: 2000}, 'and answers once');
});

test('settled, the words and the places (ruling 52): the reason says the rule in its own terms and names its two limits; every place of the visit that decides rest by corners goes through the one rule; a picture is taken before the frames are asked', () => {
  const {settledSays, unsettledSays, steadySays} = actsAll;
  assert.equal(typeof settledSays, 'function', 'acts.mjs exports settledSays'); assert.equal(typeof unsettledSays, 'function', 'acts.mjs exports unsettledSays'); assert.equal(typeof steadySays, 'function', 'acts.mjs exports steadySays');
  assert.equal(settledSays(), 'settled is no running animation with an end on the panel, above it or inside it, looked for before the first reading and again after the second, and two readings of its corners, 100 ms or more apart and with 2 or more of the page\'s own animation frames between them, that agree within 0.5 px, for 2000 ms at most (provisional until the look sample; ACTS.md, ruling 6 and ACTS.md, ruling 52); a frame the page ran is counted, not a picture shown on a screen, and style that a script writes each frame is not an animation the look can see');
  assert.equal(steadySays(), 'A picture is steady where no running animation with an end is on the panel, above it or inside it, looked for before the first reading of its corners and again after the second, and the corners read before the picture and after it, 100 ms or more apart and with 2 or more of the page\'s own animation frames between them (asked once the picture is taken), agree within 0.5 px; it is taken again every 100 ms, for 2000 ms at most (provisional until the look sample; ACTS.md, ruling 6 and ACTS.md, ruling 52). A frame the page ran is counted, not a picture shown on a screen, and style that a script writes each frame is not an animation the look can see.');
  const frames = [{ms: 0, ratio: 0.9}, {ms: 2004, ratio: 0.95, ran: 31, running: 1}];
  assert.equal(unsettledSays({settled: false, frames, why: 'animation', running: [{where: 'on', what: 'a script\'s animation', endMs: 4000}], ran: 31, offPx: 0}), '2 readings, the last at 2004 ms with the shorter edge at 0.95 of the longer; a running animation with an end stood on it at the last look: a script\'s animation, 4000 ms long');
  assert.equal(unsettledSays({settled: false, frames, why: 'animation', running: [{where: 'above', what: 'transition of transform', endMs: 250}, {where: 'inside', what: 'animation sway', endMs: 600}], ran: 31, offPx: 0}), '2 readings, the last at 2004 ms with the shorter edge at 0.95 of the longer; 2 running animations with an end stood on it, above it or inside it at the last look, the first above it: transition of transform, 250 ms long');
  assert.equal(unsettledSays({settled: false, frames, why: 'frames', running: [], ran: 1, offPx: 0}), '2 readings, the last at 2004 ms with the shorter edge at 0.95 of the longer; the page ran 1 animation frame of its own between the last two, and 2 are asked');
  assert.equal(unsettledSays({settled: false, frames, why: 'moved', running: [], ran: 31, offPx: 1.25}), '2 readings, the last at 2004 ms with the shorter edge at 0.95 of the longer; the last two stood 1.25 px apart');
  assert.equal(unsettledSays({settled: false, frames}), '2 readings, the last at 2004 ms with the shorter edge at 0.95 of the longer', 'a record that says no why is given none');
  const src = readFileSync(join(root, 'tools/layoutcheck/acts.mjs'), 'utf8'), body = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); assert.ok(a >= 0 && b > a, 'acts.mjs holds "' + from + '" and then "' + to + '"'); return src.slice(a, b); };
  assert.equal(src.split('quadOff(').length - 1 - (src.split('quadOff(h.').length - 1) - (src.split('quadOff(mine.quad, p.rest)').length - 1), 0, 'no place of the visit or the judge holds two readings of the corners against each other by itself: that is settledPair\'s alone, and every use of quadOff left reads a panel against its own rest');
  assert.ok(src.split('settledPair(').length - 1 >= 3 && src.split('settleBy(').length - 1 >= 3, 'the one rule is written once and used by the hover, by the corners the glass is laid from and by every picture of the glass');
  assert.ok(!/settled: true, quad: await quadOf/.test(src), 'no place calls a panel settled on one reading');
  assert.equal(src.split('h.off = await settle(node.nodeId)').length - 1, 2, 'after the pointer leaves the corners are read under the rule whether the panel had turned or not'); assert.equal(src.split('h.on = await settle(node.nodeId)').length - 1, 1);
  const take = body('const take = async (suffix, came)', '// The corners as they stand once'), drawn = body('const drawn = async ()', '// The pointer comes to place k');
  assert.ok(take.includes('settledPair(') && take.indexOf('page.screenshot(') > take.indexOf('await moving()') && take.indexOf('page.screenshot(') < take.indexOf('framesRun') && take.indexOf('framesRun') < take.lastIndexOf('await moving()'), 'the picture: a look, a reading, the picture, the frames, a reading, a look');
  assert.ok(drawn.includes('settleBy('), 'the corners the place is laid from are read by the same rule');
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

// The measure of the glass makes no input: what it holds in place of the page answers and takes pictures, and stops at the first
// word that would move a pointer, press a key or go to another address. Both ways: the same words on the page itself go through.
test('the walk of the glass makes no input of its own: a press and a move are functions handed in, and the page it holds refuses the rest', async () => {
  const {inputless, liveGlass} = await import('./acts.mjs');
  assert.equal(typeof inputless, 'function', 'acts.mjs exports inputless');
  const calls = [], page = {mouse: {move: async (x, y) => { calls.push(['move', x, y]); }, click: async () => { calls.push(['click']); }}, keyboard: {press: async k => { calls.push(['key', k]); }}, touchscreen: {}, click: async () => { calls.push(['click']); },
    hover: async () => {}, locator: () => ({click: async () => {}}), goto: async () => {}, url() { return this.address; }, address: 'http://x/', evaluate: async fn => 'answered', waitForTimeout: async () => {}, screenshot: async () => Buffer.from('p')};
  const held = inputless(page);
  for (const word of ['mouse', 'keyboard', 'touchscreen', 'click', 'hover', 'locator', 'goto']) assert.throws(() => held[word], new RegExp('page\\.' + word + '.*makes no input'), word + ' is refused');
  assert.equal(held.url(), 'http://x/'); assert.equal(await held.evaluate(() => 1), 'answered'); assert.equal((await held.screenshot()).toString(), 'p');
  await page.mouse.move(1, 2); assert.deepEqual(calls, [['move', 1, 2]], 'the page itself is untouched by the guard');
  // Without a press, and without a move, the walk does not begin.
  const args = {where: {viewport: {width: 1920, height: 1080}}, config};
  await assert.rejects(liveGlass(page, () => {}, {...args, move: async () => {}}), /the press is handed in/);
  await assert.rejects(liveGlass(page, () => {}, {...args, press: async () => {}}), /the move is handed in, move\(x, y, restMs\)/);
  assert.deepEqual(calls, [['move', 1, 2]], 'and it made no input meanwhile');
});

// ONE BROWSER AT A TIME. A test of this file takes its browser through here. It waits until the browser of the test before it
// has gone; and when its own time runs out (the test's own signal says so) its browser is closed there and then, so that the
// next test never starts one beside it. Closing the browser also ends whatever the test still waited for from it.
let gone = Promise.resolve();
async function withBrowser(t, body, start = launch) {
  const before = gone; let free; gone = new Promise(r => { free = r; });
  await before;
  if (t.signal.aborted) { free(); throw Error('the time of this test ran out before the browser of the test before it had gone: it starts none'); }
  let browser; try { browser = await start(); } catch (e) { free(); throw e; }
  let closing = null; const close = () => closing ??= Promise.resolve().then(() => browser.close()).catch(() => {}).then(free);
  t.signal.addEventListener('abort', close, {once: true});
  try { return await body(browser); } finally { t.signal.removeEventListener('abort', close); await close(); }
}

// ONE BROWSER AT A TIME, in this file as in every run. Shown first with browsers that are not browsers (so that it is held in
// every run, asked for or not), then with the real one on a page of the reading's own whose answer never comes.
test('no test of this file starts a browser while another stands, and a test whose time runs out closes its own', async () => {
  const log = [], up = () => log.filter(x => x === 'up').length - log.filter(x => x === 'down').length, pause = ms => new Promise(r => setTimeout(r, ms));
  const start = async () => { log.push('up'); assert.equal(up(), 1, 'a browser was started while another stood'); return {close: async () => { await pause(20); log.push('down'); }}; };
  const one = new AbortController(), two = new AbortController(), three = new AbortController();
  const first = withBrowser({signal: one.signal}, () => new Promise(() => {}), start); // a test whose body never ends
  const second = withBrowser({signal: two.signal}, async () => { await pause(10); return 'the second ran'; }, start);
  const third = withBrowser({signal: three.signal}, async () => 'the third ran', start);
  await pause(60); assert.deepEqual(log, ['up'], 'the second and the third wait while the first stands');
  one.abort(); // the first test's time runs out
  assert.equal(await second, 'the second ran'); assert.equal(await third, 'the third ran');
  assert.deepEqual(log, ['up', 'down', 'up', 'down', 'up', 'down'], 'each began when the one before had gone');
  // A test whose time ran out while it waited starts no browser at all, and does not keep the next from its turn.
  const four = new AbortController(), five = new AbortController(), held = withBrowser({signal: four.signal}, () => pause(80), start);
  const late = withBrowser({signal: five.signal}, async () => 'never', start); five.abort();
  await assert.rejects(late, /ran out before the browser of the test before it had gone/); await held;
  assert.equal(await withBrowser({signal: new AbortController().signal}, async () => 'the next ran', start), 'the next ran');
  assert.equal(log.length, 10); assert.equal(up(), 0);
  // A body that throws closes its browser too.
  await assert.rejects(withBrowser({signal: new AbortController().signal}, async () => { throw Error('the body threw'); }, start), /the body threw/); assert.equal(up(), 0);
});
test('with the real browser: a page that never answers is ended by the time running out, and the next browser starts only when that one has gone', {skip, timeout: 120000}, async t => {
  const fx = await serve(fixtureDir), one = new AbortController(); let up = 0, most = 0;
  const start = async () => { const b = await launch(); up++; most = Math.max(most, up); b.on('disconnected', () => { up--; }); return b; };
  try {
    // A short time on a page of the reading's own: the page is asked something it never answers.
    const first = withBrowser({signal: one.signal}, async b => { const page = await b.newPage(); await page.goto(fx.origin + '/acts.html?case=readout-faces', {waitUntil: 'domcontentloaded'}); setTimeout(() => one.abort(), 1500);
      await page.evaluate(() => new Promise(() => {})); return 'answered'; }, start).then(v => v, e => 'ended: ' + String(e.message ?? e).split('\n')[0]);
    const second = withBrowser(t, async b => { const stood = up, page = await b.newPage(); await page.goto(fx.origin + '/acts.html?case=readout-faces', {waitUntil: 'domcontentloaded'}); return {stood, title: await page.title()}; }, start);
    const got = await second;
    assert.equal(got.stood, 1, 'one browser stood when the second test had its own'); assert.equal(most, 1, 'never two at once');
    assert.match(await first, /^ended: .*(closed|disconnected)/i, 'the first body was ended by its browser closing');
    assert.equal(typeof got.title, 'string');
  } finally { await fx.close(); }
  assert.equal(up, 0, 'no browser is left standing');
});

// ONE PAGE'S READING HAS A BOUND OF ITS OWN (ACTS.md, ruling 40). A reading that outlasts it is void, with the reason; its page
// is closed and the pass goes on to the next view. Never a pass, never a fail. First with a kit that is not the kit (held in
// every run), then with the real browser on a page of the reading's own that never answers again (liveHere[2]).
const BOUND_SAYS = 'provisional until a full pass on the product has given the largest reading of one page; ACTS.md, ruling 40';
test('a reading that outlasts its bound on one page is void, with the reason and what it was doing; its page is closed; inside the bound nothing changes', async () => {
  const {visitWithin} = await import('./acts.mjs');
  assert.equal(typeof visitWithin, 'function', 'acts.mjs exports visitWithin');
  assert.ok(Number.isInteger(ACTS.reading?.boundMs) && Number.isInteger(ACTS.reading?.closeMs), 'ACTS.reading holds the bound and the time a page is given to close');
  const where = {origin: 'http://x', path: '/p', code: 'FX-1', viewport: {width: 1920, height: 1080, band: 'wide'}, id: 'fixture/x', dir: '/nowhere'}, never = new Promise(() => {});
  const whole = {id: 'fixture/x', reading: 'acts', load: {address: 'http://x/p?studyFrame=0'}, files: [{name: 'fixture-x.acts.a.json', bytes: 1, sha256: 'a'}], faults: []}, short = {boundMs: 60, closeMs: 60};
  const voided = 'VOID: the reading acts outlasted its bound of 60 ms on this page (' + BOUND_SAYS + ') while the pointer was on the panels; its page was closed, nothing of it is judged, and the pass goes on';
  // Inside the bound: what the kit returned, untouched, whether the kit recorded a fault of its own or not.
  assert.equal(await visitWithin(null, where, short, {open: async () => whole}), whole);
  const faulty = {...whole, faults: ['the page threw']}; assert.equal(await visitWithin(null, where, short, {open: async () => faulty}), faulty);
  // The work is handed what the kit hands (the page, the save, the kit's act and load) and the reading's own state.
  const kit = {act: () => {}, load: () => {}}; let handed = null;
  await visitWithin(null, where, short, {open: async (browser, at, name, work) => { await work('the page', 'the save', kit); return whole; }, act: async (...all) => { handed = all; }});
  assert.equal(handed[0], 'the page'); assert.equal(handed[1], 'the save'); assert.equal(handed[2], where); assert.equal(handed[4], kit); assert.deepEqual(handed[5].kept, []);
  // Outlasted, and the kit comes back once the page is closed: the kit's record, its files listed, the void said first.
  let closed = 0;
  const hung = (browser, at, name, work) => new Promise(resolve => { const page = {close: async () => { closed++; resolve({...whole, faults: ['page.evaluate: Target page, context or browser has been closed']}); }}; work(page, () => 'f', kit); });
  const act = (page, save, at, config, k, state) => { state.during = 'the pointer was on the panels'; return never; };
  const a = await visitWithin(null, where, short, {open: hung, act});
  assert.equal(closed, 1, 'the page was closed, once'); assert.equal(a.faults[0], voided); assert.equal(a.faults.length, 2); assert.deepEqual(a.files, whole.files); assert.equal(a.load, whole.load);
  // Outlasted, and the kit never comes back although the page was asked to close: a record of the reading's own, the files it kept listed.
  const deaf = (browser, at, name, work) => { work({close: async () => { closed++; }}, () => 'f', kit); return never; };
  const keeps = (page, save, at, config, k, state) => { state.during = 'the pointer was on the panels'; state.kept.push({name: 'fixture-x.acts.rest.census.json', bytes: 2, sha256: 'b'}); return never; };
  const b = await visitWithin(null, where, short, {open: deaf, act: keeps});
  assert.equal(closed, 2); assert.equal(b.faults[0], voided); assert.equal(b.faults[1], 'the visit did not end inside 60 ms of its page being closed (' + BOUND_SAYS + '): the files listed are those the reading had kept');
  assert.deepEqual(b.files, [{name: 'fixture-x.acts.rest.census.json', bytes: 2, sha256: 'b'}]); assert.equal(b.load.address, 'http://x/p'); assert.equal(b.reading, 'acts'); assert.ok(b.started && b.ended);
  // Outlasted before the kit had a page to hand over: nothing to close, and the reason says where it stood.
  const c = await visitWithin(null, where, short, {open: () => never, act});
  assert.equal(c.faults[0], 'VOID: the reading acts outlasted its bound of 60 ms on this page (' + BOUND_SAYS + ') while the page was being opened; it had no page to close, nothing of it is judged, and the pass goes on'); assert.deepEqual(c.files, []);
  // A page handed over only after the bound is not acted on: the kit is told so (and closes it, as it does after any fault).
  let acted = 0, told = null;
  const slow = (browser, at, name, work) => { setTimeout(() => { try { work({close: async () => {}}, () => 'f', kit); } catch (e) { told = e.message; } }, 90); return never; };
  await visitWithin(null, where, short, {open: slow, act: () => { acted++; return never; }}); await new Promise(r => setTimeout(r, 60));
  assert.equal(acted, 0); assert.match(told ?? '', /^the reading acts was void before its page was handed over/);
  // A kit that throws is the seam's to report, as before.
  await assert.rejects(visitWithin(null, where, short, {open: async () => { throw Error('no browser'); }}), /no browser/);
  // The bound of a pass: one constant, the one the registered visit hands in, and the figures as ruled.
  assert.deepEqual(ACTS.reading, {boundMs: 180000, closeMs: 5000});
  assert.ok(readFileSync(join(root, 'tools/layoutcheck/acts.mjs'), 'utf8').includes('export function visit(browser, where) { return visitWithin(browser, where, ACTS.reading); }'), 'the registered visit is the bounded one, under ACTS.reading');
  // The hanging page stands in no list a pass or the judge owner's live test walks, and its twin is a page of the whole list.
  for (const f of actsBoundPages) { assert.ok(!actsFixtures.includes(f) && !readings.find(r => r.name === 'acts').fixtures.includes(f), f.name + ' is not registered'); assert.ok(actsFixtures.some(w => w.name === f.twin), f.name + ' has its twin in the whole list'); }
});
test(liveHere[2].test, {skip, timeout: 240000}, async t => {
  const {visitWithin} = await import('./acts.mjs');
  assert.equal(typeof visitWithin, 'function', 'acts.mjs exports visitWithin');
  const dir = mkdtempSync(join(tmpdir(), 'layout-acts-bound-')), fx = await serve(fixtureDir), basis = quoteFinder(root);
  await withBrowser(t, async browser => { try {
    const pages = () => browser.contexts().flatMap(c => c.pages()).length;
    const at = (name, path) => ({origin: fx.origin, path, code: 'FX-1', viewport: fixtureTuple({size: 'wide'}, config), id: 'fixture-' + name, dir, readyMs: 20000});
    const [hangs] = liveHere[2].pages, well = actsFixtures.find(f => f.name === hangs.twin), tuple = fixtureTuple(well, config);
    // (1) The page that is well, given a bound it cannot keep: void while it worked, and judged unproven for every clause, never passed or failed.
    const one = at('acts-bound-short-wide', well.path), record = await visitAll(browser, one, []), t0 = Date.now(); record.readings = {acts: await visitWithin(browser, one, {boundMs: 2500, closeMs: 5000})};
    const own = record.readings.acts, took = Date.now() - t0;
    assert.ok(own.faults[0].startsWith('VOID: the reading acts outlasted its bound of 2500 ms on this page (' + BOUND_SAYS + ') while '), own.faults.join(' | ')); assert.ok(took < 2500 + 5000 + 2000, 'it came back at the bound, not at the reading\'s end: ' + took + ' ms');
    assert.equal(pages(), 0, 'its page was closed');
    const got = await judgeFromDisk({dir, record, tuple, config, configText, basis, asked: readingsFor(well)});
    for (const clause of Object.keys(well.expect)) { const seen = got.observations.filter(o => o.clause === clause);
      assert.equal(seen.length, 1, clause); assert.equal(seen[0].result, 'unproven', clause + ' is ' + seen[0].result); assert.ok(seen[0].reason.includes('VOID: the reading acts outlasted its bound of 2500 ms'), clause + ': ' + seen[0].reason); }
    // (2) The page that never answers again once the pointer rests in a panel (case hangs): void, its page closed although it was deaf.
    const two = at(hangs.name, hangs.path), h0 = Date.now(), hung = await visitWithin(browser, two, {boundMs: 10000, closeMs: 5000}), hungMs = Date.now() - h0;
    assert.ok(hung.faults[0]?.startsWith('VOID: the reading acts outlasted its bound of 10000 ms on this page (' + BOUND_SAYS + ') while '), hung.faults.join(' | ')); assert.ok(hung.faults[0].includes(hangs.void), hung.faults.join(' | '));
    assert.ok(hungMs >= 10000 && hungMs < 10000 + 5000 + 2000, 'it came back ' + hungMs + ' ms after it began'); assert.equal(pages(), 0, 'the deaf page was closed');
    if (process.env.LAYOUTCHECK_ACTS_TIMES) console.log('the bound: the well page under 2500 ms came back in ' + took + ' ms; the hanging page under 10000 ms in ' + hungMs + ' ms: ' + hung.faults.join(' | '));
    // (3) The pass goes on: the next view, in the same browser, under the bound a pass has, is read as written.
    const next = at('acts-bound-next-wide', well.path), after = await visitAll(browser, next, readingsFor(well));
    assert.deepEqual(after.readings.acts.faults, []);
    const said = await judgeFromDisk({dir, record: after, tuple, config, configText, basis, asked: readingsFor(well)});
    for (const [clause, want] of Object.entries(well.expect)) assert.equal(said.observations.find(o => o.clause === clause)?.result, want, clause);
  } finally { await fx.close(); } });
});

test(liveHere[0].test, {skip, timeout: 900000}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'layout-acts-')), fx = await serve(fixtureDir), wrong = [], took = [];
  await withBrowser(t, async browser => { try {
    for (const f of liveHere[0].pages) {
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
      // The drag inside the light clause (ACTS.md, ruling 44): wherever the reason speaks of it, it is printed in the ruled words;
      // and the clause never reads satisfied where a light was missing or did not follow, whatever the drag changed.
      for (const o of got.observations.filter(o => o.clause === light && o.facts?.reading === 'acts')) {
        if (/drag of one eighth/i.test(o.reason) && !(o.reason.includes('the drag is not judged until the lead names the subject id that holds it; the amount dragged is a named limit, not a pass') && o.reason.includes('ACTS.md, ruling 44'))) wrong.push(f.name + ' ' + o.clause + ': the reason speaks of the drag and not in the ruled words: ' + o.reason);
        const px = ACTS.light.acrossPx, t = o.facts.tissueLight, g = o.facts.glassLight;
        if (o.result === 'satisfied' && !(Array.isArray(t) && t.every(x => x.acrossPx >= px && x.nearerItsOwnPoint) && Array.isArray(g) && g.every(x => x !== null && x.litAlongPx >= px))) wrong.push(f.name + ' ' + o.clause + ': reads satisfied where a light was missing or did not follow (the drag changed ' + o.facts.turnChangedPx + ' px)'); }
    }
  } finally { await fx.close(); } });
  if (process.env.LAYOUTCHECK_ACTS_TIMES) console.log(took.join('\n'));
  assert.deepEqual(wrong, []);
});

// The glass half on the reading's own pages, at the live address after the page's own "Pause wave": through the walk the reading
// is to make (liveGlass), the figures it is to read from the saved pictures (glassRows) and its verdict (glassHalf). The page is
// opened as every reading's is (reading-kit.mjs `opened`), with no ?studyFrame; its files are read back from the run folder.
test(liveHere[1].test, {skip, timeout: 900000}, async t => {
  const {liveGlass, glassRows, glassHalf, pauseHalf} = await import('./acts.mjs');
  assert.equal(typeof liveGlass, 'function', 'acts.mjs exports liveGlass'); assert.equal(typeof glassRows, 'function', 'acts.mjs exports glassRows'); assert.equal(typeof glassHalf, 'function', 'acts.mjs exports glassHalf');
  const dir = mkdtempSync(join(tmpdir(), 'layout-acts-glass-')), fx = await serve(fixtureDir), wrong = [], took = [];
  await withBrowser(t, async browser => { try {
    for (const f of liveHere[1].pages) {
      if (only && !only.some(n => f.name.includes(n))) continue;
      const tuple = fixtureTuple(f, config), id = 'fixture-' + f.name, t0 = Date.now(), presses = [], moves = []; let live = null;
      const rec = await opened(browser, {origin: fx.origin, path: f.path, code: 'FX-1', viewport: tuple, id, dir, readyMs: 20000}, 'actsglass', async (page, save, {act}) => { live = await liveGlass(page, save, {where: {viewport: tuple}, config,
        // Each is one act of the judge owner's kit: a press; the pointer's coming together with its rest.
        press: async (x, y) => { presses.push([x, y]); await act('a press at ' + x + ',' + y, p => p.mouse.click(x, y)); },
        move: async (x, y, restMs) => { moves.push([x, y, restMs]); let came; await act('the pointer comes to ' + x + ',' + y + ' and rests ' + restMs + ' ms', async p => { await p.mouse.move(x, y, {steps: 3}); came = Date.now(); await p.waitForTimeout(restMs); }); return came; }}); });
      took.push(f.name + ' ' + (Date.now() - t0) + ' ms');
      if (rec.faults.length || !live) { wrong.push(f.name + ': the visit had a fault: ' + (rec.faults.join('; ') || 'nothing came back')); continue; }
      // Under the kit's watch: the walk did nothing to the page outside the acts handed in, each move rested as long as the walk asked, and each is an act of the record.
      const void_ = readingVoid(rec), acts = rec.load.tree.work.steps.filter(x => x.kind === 'act');
      if (void_ && f.void !== true) wrong.push(f.name + ': the walk\'s visit is void: ' + void_.sentence);
      if (acts.length !== presses.length + moves.length) wrong.push(f.name + ': wanted one act of the kit for every press and move handed in (' + (presses.length + moves.length) + '), got ' + acts.length);
      if (moves.some(m => !Number.isFinite(m[2]) || m[2] <= 0)) wrong.push(f.name + ': a move was handed in with no rest: ' + JSON.stringify(moves.find(m => !Number.isFinite(m[2]) || m[2] <= 0)));
      // The live address, as the judge owner's kit opened and recorded it: the page's own path, and after it nothing, or the level's
      // word as his record names it (readout.mjs, THE LEVEL). The reading and this test add no word to an address themselves.
      const asked = rec.load.askedPath ?? '', level = rec.load.level, tail = asked.slice(f.path.length);
      if (rec.load.address !== fx.origin + asked || !asked.startsWith(f.path) || !(tail === '' || (level && tail === '&' + level.word + '=' + level.value)) || rec.load.address.includes('studyFrame')) wrong.push(f.name + ': not read at the live address: ' + rec.load.address);
      // His guard, asked as a pass asks it: at an address that names the level the page's readout says quality.held true, at both looks.
      const refused = readoutRefusal({readings: {actsglass: rec}}, id);
      if (refused) wrong.push(f.name + ': ' + refused);
      // His rest reader, asked as his seam asks it: the label layer said its word at the look before the reading and after every act.
      const unstated = readingUnstated(rec);
      if (unstated) wrong.push(f.name + ': ' + unstated.sentence);
      if (!rec.load.tree.rest?.atStart) wrong.push(f.name + ': the visit\'s record holds no look of the rest reader before the reading');
      if (level?.inTheAddress && !(rec.load.tree.fallback?.atStart?.named && rec.load.tree.fallback?.atEnd?.named)) wrong.push(f.name + ': the kit named the level in the address and its two looks do not say so: ' + JSON.stringify(rec.load.tree.fallback));
      const png = async (suffix, clip) => { const file = rec.files.find(x => x.name === id + '.actsglass' + suffix); return file ? {...await decode(readFileSync(join(dir, file.name))), x: clip?.x ?? 0, y: clip?.y ?? 0} : null; };
      const rows = live.glass ? await glassRows(live.glass, png) : [];
      const half = pauseHalf(live.pause) ?? glassHalf(rows);
      if (half.result !== f.glass) wrong.push(f.name + ': wanted ' + f.glass + ', got ' + half.result + ' (' + half.why + ')');
      if (!half.why.includes(f.says)) wrong.push(f.name + ': wanted a reason holding: ' + f.says + ', got ' + half.why);
      if (!/ACTS\.md, ruling /.test(half.why) || /AM MT/.test(half.why)) wrong.push(f.name + ': the reason cites no ruling of ACTS.md, or cites a minute: ' + half.why);
      // The walk presses nothing itself: the one press is the one handed in, on the page's own Pause, and none where there is no such control.
      if (presses.length !== (live.pause.pressed ? 1 : 0)) wrong.push(f.name + ': wanted ' + (live.pause.pressed ? 'one press' : 'no press') + ' through the press handed in, got ' + presses.length);
      // The walk moves no pointer itself either: every move is one handed in, and the record accounts for each. Once to the parking
      // place after the Pause; then, for every pair of places read, three comings to a place, each followed by a parking, and one
      // move more wherever the place was laid again from the corners as they stood with the pointer in the panel.
      const pictures = (live.glass?.panels ?? []).flatMap(p => p.pairs).flatMap(pair => [pair.q, pair.a, pair.b]);
      const owed = !live.pause.pressed ? 0 : 1 + 2 * pictures.length + pictures.filter(x => x.point[0] !== x.cameTo[0] || x.point[1] !== x.cameTo[1]).length;
      if (moves.length !== owed) wrong.push(f.name + ': wanted ' + owed + ' move(s) of the pointer through the move handed in, as the record accounts for them, got ' + moves.length);
      if (live.made?.presses !== presses.length || live.made?.moves !== moves.length) wrong.push(f.name + ': the record says ' + JSON.stringify(live.made) + ' of its presses and moves, and ' + presses.length + ' press(es) and ' + moves.length + ' move(s) were handed in');
      // The reason prints the counts; a view with one unproven edge is not passed for the glass.
      if (live.pause.pressed && rows.length && !/edges read \d+, unproven \d+, with a point not on top \d+/.test(half.why)) wrong.push(f.name + ': the reason does not print the counts of edges read and unproven: ' + half.why);
      if (half.result === 'satisfied' && half.unproven !== 0) wrong.push(f.name + ': satisfied with ' + half.unproven + ' edge(s) unproven');
      // A page that must fail fails on an edge that was read whole: on top, in place, steady, wholly inside its pictures, the pointer
      // unmoved quiet on it, and dark. Where the panel turns to the pointer, that edge stood turned from rest in its picture.
      if (f.glass === 'failed') { const dark = rows.filter(r => r.onTop && r.oppositeOnTop && r.steady && !r.misplaced && r.seenPx === r.edgePx && r.unmovedPx < ACTS.light.acrossPx && r.nearPx < ACTS.light.acrossPx);
        if (!dark.length) wrong.push(f.name + ': failed, and no edge read whole was dark');
        if (f.turns && !dark.some(r => r.fromRestPx > ACTS.settle.withinPx)) wrong.push(f.name + ': failed, and no dark edge stood turned from rest in its picture'); }
      // Whether a panel turned under the pointer, by the corners read beside each picture against the corners at rest.
      const turned = rows.some(r => r.fromRestPx > ACTS.settle.withinPx);
      if (f.turns !== undefined && turned !== f.turns) wrong.push(f.name + ': wanted a panel ' + (f.turns ? 'turned' : 'not turned') + ' under the pointer, got corners ' + rows.map(r => r.fromRestPx).join(', ') + ' px from rest');
      // Every picture read says how long its corners took to come steady.
      if (rows.some(r => r.nearPx !== null && !(Array.isArray(r.steadyMs) && r.steadyMs.every(Number.isFinite)))) wrong.push(f.name + ': a picture does not say how long its corners took to come steady');
    }
  } finally { await fx.close(); } });
  if (process.env.LAYOUTCHECK_ACTS_TIMES) console.log(took.join('\n'));
  assert.deepEqual(wrong, []);
});
