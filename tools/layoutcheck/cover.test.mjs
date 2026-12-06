// Runs under `npm test` (Vitest) and under `node --test`. No browser: the pictures are made here.
// panelZones/panels-outside-heart-outline (ordered by the lead, 5 December 2026, 4:50 PM and 5:34 PM MT). The limit: "Panels stand in
// two wings outside the heart's outline." The kit: kit/02-SUBJECT.md line 120, "Nothing covers the heart: no panel, chip or line of
// text overlaps the heart's outline." The lead, 5:34 PM: "The sentence names that the shape is read from the picture because the page
// states the outline only as a box."
// What a real browser makes of it is held by the pages named in fixtures/index.mjs under THE PANELS AND THE HEART'S SHAPE.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as J from './judge.mjs';
import * as O from './outline.mjs';
import * as V from './visit.mjs';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const picture = (w, h, fill) => { const data = Buffer.alloc(w * h * 3); for (let i = 0; i < w * h; i++) data.set(fill, i * 3); return {data, width: w, height: h}; };
const paint = (p, [l, t, r, b], rgb) => { for (let y = t; y < b; y++) for (let x = l; x < r; x++) p.data.set(rgb, (y * p.width + x) * 3); return p; };
const GROUND = [20, 19, 17], TISSUE = [122, 44, 34], FILL = [43, 58, 74];
// A heart shaped as a plus: 20..40 by 10..50 and 10..50 by 20..40, in a picture 60 by 60. Its box is 10,10,50,50; its four corners are bare.
const HEART = [[20, 10, 40, 50], [10, 20, 50, 40]], HEART_PX = 20 * 40 + 40 * 20 - 20 * 20;
// The four pictures of one page: b (text hidden), c (canvases hidden as well), d (text and marked elements hidden), e (those and the
// canvases hidden). `panels` are opaque boxes; `glass` adds 10 levels to whatever is under it.
const four = ({panels = [], glass = [], heart = HEART} = {}) => {
  const e = picture(60, 60, GROUND), d = picture(60, 60, GROUND); for (const h of heart) paint(d, h, TISSUE);
  const c = picture(60, 60, GROUND), b = picture(60, 60, GROUND); for (const h of heart) paint(b, h, TISSUE);
  for (const p of panels) { paint(b, p, FILL); paint(c, p, FILL); }
  for (const [l, t, r, bt] of glass) for (const pic of [b, c]) for (let y = t; y < bt; y++) for (let x = l; x < r; x++) { const k = (y * 60 + x) * 3; for (let n = 0; n < 3; n++) pic.data[k + n] += 10; }
  return {b, c, d, e};
};
const asked = (box, i = 7) => [{i, element: 'section.panel', role: 'supporting', box: [box[0], box[1], box[2] - box[0], box[3] - box[1]], hidden: true}];
const cover = (pics, boxes) => O.coverOf({...pics, canvases: [[0, 0, 60, 60]], panels: boxes});

test('the heart is read with the marked elements hidden: whole, where an opaque panel stands over it', () => {
  const pics = four({panels: [[35, 15, 58, 45]]}), got = cover(pics, asked([35, 15, 58, 45]));
  assert.deepEqual(got.heart, {pixels: HEART_PX, box: [10, 10, 50, 50]});
  assert.deepEqual(got.drawn, O.outlineOf({b: pics.d, c: pics.e, canvases: [[0, 0, 60, 60]]}).drawn);
  // the pictures the judge had before (text hidden, then canvases hidden) see only what the panel leaves: a smaller body
  assert.equal(O.outlineOf({b: pics.b, c: pics.c, canvases: [[0, 0, 60, 60]]}).drawn.largest.pixels, HEART_PX - 350);
  assert.equal(got.differ, O.STAGE.differ);
});

test('a panel\'s painted pixels are counted on the heart\'s shape, not on its box', () => {
  // beside the heart: none
  let [p] = cover(four({panels: [[52, 5, 60, 55]]}), asked([52, 5, 60, 55])).panels;
  assert.deepEqual([p.paintedPixels, p.onHeartPixels, p.onHeartBox], [8 * 50, 0, null]);
  // in a corner of the heart's box, outside its shape: none, though the box 10,10,50,50 holds every pixel of the panel
  [p] = cover(four({panels: [[40, 10, 50, 20]]}), asked([40, 10, 50, 20])).panels;
  assert.deepEqual([p.paintedPixels, p.onHeartPixels, p.onHeartBox], [100, 0, null]);
  // one pixel into the shape: one
  [p] = cover(four({panels: [[39, 10, 50, 20]]}), asked([39, 10, 50, 20])).panels;
  assert.deepEqual([p.paintedPixels, p.onHeartPixels, p.onHeartBox], [110, 10, [39, 10, 40, 20]]);
  // over the heart's side: the part of the panel's paint that lies on the shape, with its box
  [p] = cover(four({panels: [[35, 15, 58, 45]]}), asked([35, 15, 58, 45])).panels;
  assert.deepEqual([p.paintedPixels, p.onHeartPixels, p.onHeartBox], [23 * 30, 5 * 5 + 15 * 20 + 5 * 5, [35, 15, 50, 45]]);
  assert.deepEqual([p.i, p.element, p.role, p.box], [7, 'section.panel', 'supporting', [35, 15, 23, 30]]);
});

test('paint is what changed when the marked elements were hidden, with the canvases shown or with them hidden', () => {
  // glass: 10 levels over whatever is under it. Over the bare ground it shows with the canvases hidden; over the heart, with them shown.
  let [p] = cover(four({glass: [[35, 15, 58, 45]]}), asked([35, 15, 58, 45])).panels;
  assert.deepEqual([p.paintedPixels, p.onHeartPixels], [23 * 30, 350]);
  // a panel that blurs what is behind it and paints nothing of its own: seen only with the canvases shown (b against d)
  const blur = four(); paint(blur.b, [35, 25, 45, 35], [90, 40, 30]);
  [p] = cover(blur, asked([30, 20, 58, 40])).panels;
  assert.deepEqual([p.paintedPixels, p.onHeartPixels, p.onHeartBox], [100, 100, [35, 25, 45, 35]]);
  // a panel that stands behind the heart, where the canvas is opaque: seen only with the canvases hidden (c against e). It is not
  // outside the heart's outline, so its pixels there are counted as any other's
  const behind = four(); paint(behind.c, [35, 25, 58, 35], FILL); paint(behind.b, [50, 25, 58, 35], FILL);
  [p] = cover(behind, asked([35, 25, 58, 35])).panels;
  assert.deepEqual([p.paintedPixels, p.onHeartPixels, p.onHeartBox], [230, 150, [35, 25, 50, 35]]);
  // a change of exactly the figure is paint
  const just = four(); paint(just.b, [35, 25, 45, 35], [TISSUE[0] - 8, TISSUE[1], TISSUE[2]]);
  [p] = cover(just, asked([30, 20, 58, 40])).panels;
  assert.deepEqual([p.paintedPixels, p.onHeartPixels], [100, 100]);
  // under the figure the stage already uses (8 levels of 255), a change is no paint
  const faint = four(); for (const pic of [faint.b, faint.c]) paint(pic, [35, 25, 45, 35], pic === faint.b ? TISSUE.map(v => v + 7) : GROUND.map(v => v + 7));
  [p] = cover(faint, asked([30, 20, 58, 40])).panels;
  assert.deepEqual([p.paintedPixels, p.onHeartPixels], [0, 0]);
  // paint outside the panel's own box is not the panel's
  [p] = cover(four({panels: [[35, 15, 58, 45]]}), asked([52, 15, 58, 45])).panels;
  assert.deepEqual([p.paintedPixels, p.onHeartPixels], [6 * 30, 0]);
  // a box that is partly outside the picture is cut to it; a panel that was not hidden is not read
  [p] = cover(four({panels: [[35, 15, 60, 45]]}), asked([35, 15, 80, 45])).panels;
  assert.equal(p.paintedPixels, 25 * 30);
  [p] = cover(four({panels: [[35, 15, 58, 45]]}), [{...asked([35, 15, 58, 45])[0], hidden: false}]).panels;
  assert.deepEqual([p.paintedPixels, p.onHeartPixels, p.hidden], [null, null, false]);
});

test('the heart is the largest joined body of pixels that changed inside a canvas; with none, there is none', () => {
  const pics = four(); paint(pics.d, [0, 0, 3, 3], TISSUE); // a small body elsewhere in the canvas
  const got = cover(pics, asked([0, 0, 5, 5]));
  assert.deepEqual(got.heart, {pixels: HEART_PX, box: [10, 10, 50, 50]}); assert.equal(got.drawn.bodies, 2);
  assert.equal(got.panels[0].onHeartPixels, 0); // the small body is not the heart
  const none = cover(four({heart: [], panels: [[35, 15, 58, 45]]}), asked([35, 15, 58, 45]));
  assert.equal(none.heart, null); assert.equal(none.drawn.largest, null); assert.deepEqual(none.panels.map(x => x.onHeartPixels), [null]);
  // a body that touches the heart only at a corner is part of it, as in outlineOf
  const corner = four(); paint(corner.d, [50, 40, 53, 43], TISSUE);
  assert.deepEqual(cover(corner, []).heart, {pixels: HEART_PX + 9, box: [10, 10, 53, 50]});
  assert.deepEqual(cover(corner, []).drawn, O.outlineOf({b: corner.d, c: corner.e, canvases: [[0, 0, 60, 60]]}).drawn);
  // outside every canvas a changed pixel is no part of a body
  const out = O.coverOf({...four(), canvases: [[0, 0, 30, 60]], panels: []});
  assert.deepEqual(out.heart.box, [10, 10, 30, 50]);
  assert.throws(() => O.coverOf({...four(), e: picture(50, 60, GROUND), canvases: [[0, 0, 60, 60]], panels: []}), /not one size/);
});

// The judge's sentence, from a reading written by hand as disk.mjs writes it.
const W = 1920, H = 1080, none = {background: false, image: false, backdrop: false, border: false, shadow: false};
const row = (i, desc, over = {}) => ({i, desc, tag: desc.split(/[.#]/)[0], rect: [0, 0, W, H], laid: [W, H], visible: [0, 0, W, H], role: null, opened: null, markedBy: -1, parent: -1,
  paint: none, transforms: [], opacity: 1, pointerEvents: 'auto', position: 'static', inTarget: false, ancestors: [], ...over});
const page = (more = []) => ({viewport: [W, H], devicePixelRatio: 1, scroll: [0, 0], document: [W, H], host: {i: 2, rect: [576, 64, 768, 522], data: {heartReady: 'true'}},
  elements: [row(1, 'main', {screen: 'FI-4'}), row(2, 'div#priorbeat-heart', {parent: 1, ancestors: [1], rect: [576, 64, 768, 522], visible: [576, 64, 768, 522]}), row(3, 'canvas', {parent: 2, ancestors: [2, 1], rect: [576, 64, 768, 522], visible: [576, 64, 768, 522], canvas: {backing: [768, 522]}}), ...more], runs: [], clippedToNothing: [], outOfView: [], scrollers: []});
const visit = {files: [], faults: [], load: {address: 'a', http: 200, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []}};
const BOX = [791, 308, 1129, 580], readout = (b = BOX, over = {}) => ({version: 1, frame: {frozen: true, timeMs: 0}, heart: {outline: b}, ...over});
const read = (i, role, box, painted, on, onBox = null, hidden = true) => ({i, element: 'section.panel', role, box, hidden, paintedPixels: painted, onHeartPixels: on, onHeartBox: onBox});
const covered = (panels, heart = BOX) => ({differ: 8, drawn: {bodies: heart ? 1 : 0, largest: heart ? {pixels: 72000, box: heart} : null, next: []}, heart: heart ? {pixels: 72000, box: heart} : null, panels});
const still = (cover, said = readout(), after = said) => ({record: {path: '/x', faults: [], load: {...visit.load, address: 'a?still'}}, census: null, readout: said ? {before: said, after} : null, ink: null, layout: null, scrolled: null, error: null,
  outline: {bodySum: 80, canvases: [[576, 64, 768, 522]], bodies: 1, heart: {box: BOX}, drawn: {bodies: 1, largest: {box: BOX}, next: []}}, cover});
const tuple = (over = {}) => ({screen: 'FI-4', size: 'wide', width: W, height: H, band: 'wide', path: '/x', id: 'FI-4/wide', ...over});
const judge = (s, census = page(), t = tuple()) => J.judgeTuple({tuple: t, config, configText: '', visit, census, probe: {fonts: [], styles: []}, picture: {width: t.width, height: t.height}, basis: () => null, still: s});
const said = (...a) => judge(...a).observations.filter(o => o.clause === 'panels-outside-heart-outline');
const LEFT = [38, 120, 461, 240], RIGHT = [1421, 120, 461, 240], OVER = [1100, 300, 461, 170];

test('satisfied where no panel paints a pixel on the heart\'s shape; failed where one does; each says what it read and why from pictures', () => {
  const [ok] = said(still(covered([read(4, 'main', LEFT, 9000, 0), read(5, 'supporting', RIGHT, 9000, 0)])));
  assert.equal(ok.limit, 'panelZones'); assert.equal(ok.result, 'satisfied');
  assert.ok(ok.reason.startsWith('none of the 2 panel(s) on this view paints a pixel on the heart\'s shape'), ok.reason);
  const [bad] = said(still(covered([read(4, 'main', LEFT, 9000, 0), read(5, 'supporting', OVER, 70000, 2310, [1100, 368, 1129, 470])])));
  assert.equal(bad.result, 'failed');
  assert.ok(bad.reason.startsWith('1 of the 2 panel(s) on this view paints on the heart\'s shape: section.panel (supporting) on 2310 px, inside 1100,368,1129,470 (left, top, right, bottom)'), bad.reason);
  for (const o of [ok, bad]) {
    for (const w of ['the shape is read from the judge\'s pictures because the page states the heart\'s outline only as a box', '8 levels of 255', '72000 px', BOX.join(','), 'within 2 px (provisional)', 'cards, chips, lines of text and hairlines are not read here'])
      assert.ok(o.reason.includes(w), w + ' in: ' + o.reason);
    assert.deepEqual(o.facts.cover.heart, {pixels: 72000, box: BOX});
  }
  assert.deepEqual(bad.facts.panelsOnTheHeart.map(p => [p.i, p.onHeartPixels]), [[5, 2310]]);
  // the heart is the one read with the marks hidden: where an opaque panel cuts the body in the earlier pictures (text hidden,
  // canvases hidden), so that those disagree with the readout, this clause still reads the whole heart and fails the panel
  const cut = still(covered([read(5, 'supporting', OVER, 70000, 2310, [1100, 368, 1129, 470])])); cut.outline.drawn.largest.box = [791, 308, 1124, 580]; cut.outline.heart.box = [791, 308, 1124, 580];
  assert.equal(said(cut)[0].result, 'failed'); assert.equal(said(cut)[0].facts.readoutAgainstPixels.agrees, true);
  // one pixel is an overlap: the kit gives no figure for how much may overlap, and none is made
  assert.equal(said(still(covered([read(5, 'supporting', OVER, 70000, 1, [1100, 368, 1101, 369])])))[0].result, 'failed');
  // both over the heart: both counted and each named with its pixels and where
  const [two] = said(still(covered([read(4, 'main', LEFT, 9000, 40, [800, 400, 810, 404]), read(5, 'supporting', OVER, 70000, 2310, [1100, 368, 1129, 470])])));
  assert.ok(two.reason.startsWith('2 of the 2 panel(s) on this view paint on the heart\'s shape: section.panel (main) on 40 px, inside 800,400,810,404; section.panel (supporting) on 2310 px, inside 1100,368,1129,470 (left, top, right, bottom); the shape is read'), two.reason);
  // no panel on the view at all, the heart read: none stands over it
  const [empty] = said(still(covered([])));
  assert.equal(empty.result, 'satisfied'); assert.ok(empty.reason.startsWith('no element marked main, supporting, sheet or popover is in view on this view, so none paints on the heart\'s shape'), empty.reason);
});

test('unproven, with the reason, wherever the pictures and the readout do not make one witnessed heart', () => {
  const ps = [read(5, 'supporting', OVER, 70000, 2310, [1100, 368, 1129, 470])], far = [801, 318, 1139, 590];
  const cases = [
    [null, 'no picture of the still page with its marked elements hidden'],
    [still(null), 'no picture of the still page with its marked elements hidden'],
    [still(covered(ps, null)), 'no pixel changed inside any canvas when the canvases were hidden with every marked element hidden as well, so no heart\'s shape is in the pictures'],
    [still(covered(ps), null), 'no scene readout on this page'],
    [still(covered(ps), {error: 'boom'}), 'the scene readout threw: boom'],
    [still(covered(ps), readout(), readout(far)), 'the scene readout changed between the first and the last still picture'],
    [still(covered(ps), readout(BOX, {frame: {frozen: false, timeMs: 0}})), 'the scene readout does not say the frame is frozen at the still address'],
    [still(covered(ps), readout(far)), 'the scene readout and the pictures disagree by more than 2 px (provisional), so which drawn body is the heart is not shown and no panel is held to it'],
    [still(covered([read(5, 'supporting', OVER, null, null, null, false)])), '1 of the 1 panel(s) on this view could not be hidden by the judge\'s style, because it holds the heart\'s own host or is that host, so its paint is not read: section.panel (supporting)']];
  for (const [s, why] of cases) { const got = said(s); assert.equal(got.length, 1, why); assert.equal(got[0].result, 'unproven', why); assert.ok(got[0].reason.startsWith(why), got[0].reason); }
  // a panel that is read over the heart fails, whatever another panel leaves unread
  assert.equal(said(still(covered([read(4, 'main', LEFT, null, null, null, false), ...ps])))[0].result, 'failed');
});

test('the cover of the marks stands where nothing is read over the heart: a role fault of the panel kind fails the clause', () => {
  const sheet = row(4, 'section.panel', {role: 'sheet', markedBy: 4, parent: 1, ancestors: [1], rect: LEFT, visible: LEFT, paint: {...none, background: true}});
  const clear = still(covered([read(4, 'sheet', LEFT, 9000, 0)]));
  const [fault] = said(clear, page([sheet]));
  assert.equal(fault.result, 'failed'); assert.ok(fault.reason.includes('sheet at or above the medium breakpoint'), fault.reason);
  // the sentence says it failed by the role fault, names the fault, and says the pictures show no overlap (lead, 5 December 2026,
  // 7:08 PM MT: "so no reader takes it for paint on the heart")
  assert.ok(fault.reason.startsWith('failed by a role fault, not by paint on the heart: '), fault.reason);
  assert.ok(fault.reason.endsWith('; the pictures show no panel painting on the heart\'s shape'), fault.reason);
  assert.equal(fault.facts.pictures.result, 'satisfied');
  // where the pictures show nothing either way, it says that instead
  const [blind] = said(still(covered([read(4, 'sheet', LEFT, 9000, 0)]), null), page([sheet]));
  assert.equal(blind.result, 'failed');
  assert.ok(blind.reason.startsWith('failed by a role fault, not by paint on the heart: '), blind.reason);
  assert.ok(blind.reason.includes('sheet at or above the medium breakpoint'), blind.reason);
  assert.ok(blind.reason.includes('; whether a panel paints on the heart\'s shape the pictures do not show: no scene readout on this page'), blind.reason);
  // read over the heart, the pictures' sentence stands first
  const [over] = said(still(covered([read(4, 'sheet', OVER, 70000, 2310, [1100, 368, 1129, 470])])), page([sheet]));
  assert.equal(over.result, 'failed'); assert.ok(over.reason.startsWith('1 of the 1 panel(s) on this view paints on the heart\'s shape'), over.reason);
});

test('which elements are asked: those marked main, supporting, sheet or popover, in view; and which of them the style cannot hide', () => {
  const mk = (i, role, over = {}) => row(i, 'section.p' + i, {role, markedBy: i, parent: 1, ancestors: [1], rect: [10 * i, 20, 30, 40], visible: [10 * i, 20, 30, 40], ...over});
  const census = page([mk(4, 'main'), mk(5, 'supporting'), mk(6, 'sheet'), mk(7, 'popover'), mk(8, 'card'), mk(9, 'chip'), mk(10, 'chrome'), mk(11, 'stage'), mk(12, 'hairline'), mk(13, 'notice'), mk(14, 'main', {visible: null})]);
  assert.deepEqual(J.panelsToHide(census).map(p => [p.i, p.role, p.hidden]), [[4, 'main', true], [5, 'supporting', true], [6, 'sheet', true], [7, 'popover', true]]);
  assert.deepEqual(J.panelsToHide(census)[0], {i: 4, element: 'section.p4', role: 'main', box: [40, 20, 30, 40], hidden: true});
  // a panel that holds the host, and one that is the host, are not hidden by the style
  const holds = page(); holds.elements[0] = {...holds.elements[0], role: 'main', markedBy: 1}; holds.elements[1] = {...holds.elements[1], role: 'supporting', markedBy: 2};
  assert.deepEqual(J.panelsToHide(holds).map(p => [p.i, p.hidden]), [[1, false], [2, false]]);
  // the host is not among the listed elements: what stands above it is read from the canvas inside it
  const bare = page(); bare.elements[0] = {...bare.elements[0], role: 'main', markedBy: 1}; bare.elements.splice(1, 1);
  assert.deepEqual(J.panelsToHide(bare).map(p => [p.i, p.hidden]), [[1, false]]);
  assert.deepEqual(J.panelsToHide(null), []);
});

test('the judge\'s third style hides by opacity alone, names the heart\'s host, and is one of the styles the tree watch knows as the judge\'s own', () => {
  assert.equal(typeof V.hideMarked, 'string');
  assert.ok(/\{opacity:0!important\}$/.test(V.hideMarked), V.hideMarked);
  // visibility and display are what the tree watch reads to call a text node hidden: the style touches neither, so what counts as a change is as it was
  assert.ok(!/visibility|display/.test(V.hideMarked), V.hideMarked);
  for (const part of V.hideMarked.replace(/\{.*$/, '').split(',')) { assert.ok(part.includes(':not(#priorbeat-heart)') && part.includes(':not(:has(#priorbeat-heart))'), part); assert.ok(/^\[data-(layout-role|hairline-part)\]/.test(part), part); }
  assert.ok(V.hideMarked.includes('[data-layout-role]:not([data-layout-role="stage"])'));
  assert.deepEqual(V.ownStyles, [V.hideText, V.hideCanvas, V.hideMarked]);
  const src = readFileSync(new URL('./visit.mjs', import.meta.url), 'utf8');
  assert.ok(src.includes('page.addInitScript(listenForTree, {styles: ownStyles, mark: OWN_MARK})'));
});
