// Runs under `npm test` (Vitest) and under `node --test`. No browser: the pictures are made here.
// panelZones/only-permitted-occluders (ordered by the lead, 5 December 2026, 4:50 PM MT; ruled 5:34 PM MT). The kit:
// kit/02-SUBJECT.md, "Nothing covers the heart: no panel, chip or line of text overlaps the heart's outline. The cutting plane and
// the before-and-after divider are the only exceptions." The lead, 5:34 PM: "\"nothing\" is read by the kit's own list ...: panel,
// chip, line of text. Hairlines and their dots, controls with no text, the pointer's ring and anything drawn inside the canvas are
// not read, and the sentence says so each time. A hairline's label is a line of text and is read. A line of text that lies over the
// outline fails and is named with its element".
// What a real browser makes of it is held by the pages named in fixtures/index.mjs under WHAT MAY STAND OVER THE HEART.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as J from './judge.mjs';
import * as O from './outline.mjs';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const picture = (w, h, fill) => { const data = Buffer.alloc(w * h * 3); for (let i = 0; i < w * h; i++) data.set(fill, i * 3); return {data, width: w, height: h}; };
const paint = (p, [l, t, r, b], rgb) => { for (let y = t; y < b; y++) for (let x = l; x < r; x++) p.data.set(rgb, (y * p.width + x) * 3); return p; };
const copy = p => ({data: Buffer.from(p.data), width: p.width, height: p.height});
const GROUND = [20, 19, 17], TISSUE = [122, 44, 34], FILL = [43, 58, 74], INK = [243, 240, 233];
// A heart shaped as a plus: 20..40 by 10..50 and 10..50 by 20..40, in a picture 60 by 60. Its box is 10,10,50,50; its four corners are bare.
const HEART = [[20, 10, 40, 50], [10, 20, 50, 40]];
// The pictures of one page: a1 and a3 (as shown, first and last), b (text hidden), c (canvases hidden as well), d (text and marked
// elements hidden), e (those and the canvases hidden). `marked` are opaque boxes of marked elements; `ink` are boxes of painted text;
// `late` are boxes of text painted in the last picture alone.
const six = ({marked = [], ink = [], late = []} = {}) => {
  const e = picture(60, 60, GROUND), d = picture(60, 60, GROUND); for (const h of HEART) paint(d, h, TISSUE);
  const c = picture(60, 60, GROUND), b = picture(60, 60, GROUND); for (const h of HEART) paint(b, h, TISSUE);
  for (const p of marked) { paint(b, p, FILL); paint(c, p, FILL); }
  const a1 = copy(b), a3 = copy(b); for (const p of ink) { paint(a1, p, INK); paint(a3, p, INK); } for (const p of late) paint(a3, p, INK);
  return {a1, a3, b, c, d, e};
};
const wh = ([l, t, r, b]) => [l, t, r - l, b - t];
const chip = (box, i = 9) => ({i, element: 'div.chip', role: 'chip', box: wh(box), hidden: true});
const line = (boxes, run = 3, words = 'Wall 11 mm', element = 'span') => ({run, element, words, boxes: boxes.map(wh)});
const cover = (pics, more) => O.coverOf({...pics, canvases: [[0, 0, 60, 60]], ...more});

test('a chip\'s paint is read as a panel\'s is: what changed inside its box when the marked elements were hidden, counted on the heart\'s shape', () => {
  const got = cover(six({marked: [[36, 12, 46, 22]]}), {marks: [chip([36, 12, 46, 22])]});
  assert.deepEqual(got.marks, [{i: 9, element: 'div.chip', role: 'chip', box: [36, 12, 10, 10], hidden: true, paintedPixels: 100, onHeartPixels: 4 * 10 + 6 * 2, onHeartBox: [36, 12, 46, 22]}]);
  // in the bare corner of the heart's box: none
  assert.deepEqual(cover(six({marked: [[41, 11, 49, 19]]}), {marks: [chip([41, 11, 49, 19])]}).marks.map(c => [c.paintedPixels, c.onHeartPixels, c.onHeartBox]), [[64, 0, null]]);
  // none asked, none read; the panels are read as before
  const bare = cover(six(), {});
  assert.deepEqual([bare.marks, bare.panels, bare.texts], [[], [], null]);
});

test('a line of text is where its ink is: what changed inside one of its characters\' boxes when the text was hidden', () => {
  // two characters, 4 by 6 each, the boxes 5 by 8; the first on the heart's arm, the second beside the heart
  const pics = six({ink: [[44, 26, 48, 32], [52, 26, 56, 32]]});
  let [t] = cover(pics, {texts: [line([[44, 25, 49, 33], [52, 25, 57, 33]])]}).texts;
  assert.deepEqual(t, {run: 3, element: 'span', words: 'Wall 11 mm', inkPixels: 48, onHeartPixels: 24, onHeartBox: [44, 26, 48, 32], movingOnHeartPixels: 0});
  // ink that lies outside every box of the line is not the line's
  [t] = cover(pics, {texts: [line([[52, 25, 57, 33]])]}).texts;
  assert.deepEqual([t.inkPixels, t.onHeartPixels, t.onHeartBox], [24, 0, null]);
  // a box over the heart that holds no ink there: the box is not the line
  [t] = cover(six({ink: [[52, 26, 56, 32]]}), {texts: [line([[40, 25, 57, 33]])]}).texts;
  assert.deepEqual([t.inkPixels, t.onHeartPixels], [24, 0]);
  // in the bare corner of the heart's box: ink, and none of it on the shape
  [t] = cover(six({ink: [[42, 12, 48, 18]]}), {texts: [line([[41, 11, 49, 19]])]}).texts;
  assert.deepEqual([t.inkPixels, t.onHeartPixels], [36, 0]);
  // ink on a drawn body that is not the heart (a smaller one, apart from it) is not on the heart's shape
  const two = six(); for (const p of [two.a1, two.a3, two.b, two.d]) paint(p, [1, 1, 9, 9], TISSUE); for (const p of [two.a1, two.a3]) paint(p, [3, 3, 7, 7], INK);
  const apart = cover(two, {texts: [line([[2, 2, 8, 8]])]});
  assert.deepEqual([apart.drawn.bodies, apart.texts[0].inkPixels, apart.texts[0].onHeartPixels], [2, 16, 0]);
  // under the figure the pictures differ by, nothing is ink: 7 levels of 255
  const faint = six(); for (let y = 26; y < 32; y++) for (let x = 44; x < 48; x++) for (const p of [faint.a1, faint.a3]) p.data[(y * 60 + x) * 3] += 7;
  assert.deepEqual(cover(faint, {texts: [line([[44, 25, 49, 33]])]}).texts.map(x => [x.inkPixels, x.onHeartPixels]), [[0, 0]]);
  for (let y = 26; y < 32; y++) for (let x = 44; x < 48; x++) for (const p of [faint.a1, faint.a3]) p.data[(y * 60 + x) * 3] += 1;
  assert.deepEqual(cover(faint, {texts: [line([[44, 25, 49, 33]])]}).texts.map(x => [x.inkPixels, x.onHeartPixels]), [[24, 24]]);
});

test('where the first and the last picture differ on the heart inside a line\'s boxes, those pixels are counted as moving and not as ink', () => {
  const [t] = cover(six({late: [[44, 26, 48, 32]]}), {texts: [line([[44, 25, 49, 33]])]}).texts;
  assert.deepEqual([t.inkPixels, t.onHeartPixels, t.onHeartBox, t.movingOnHeartPixels], [0, 0, null, 24]);
  // moving beside the heart is not counted here: the capital height's own reading holds that
  assert.equal(cover(six({late: [[52, 26, 56, 32]]}), {texts: [line([[52, 25, 57, 33]])]}).texts[0].movingOnHeartPixels, 0);
  // without the pictures as shown, no line is read
  const {a1, a3, ...rest} = six({ink: [[44, 26, 48, 32]]});
  assert.equal(cover(rest, {texts: [line([[44, 25, 49, 33]])]}).texts, null);
  assert.throws(() => cover({...rest, a1, a3: picture(50, 60, GROUND)}, {texts: []}), /not one size/);
});

// The judge's sentence, from a reading written by hand as disk.mjs writes it.
const W = 1920, H = 1080, none = {background: false, image: false, backdrop: false, border: false, shadow: false};
const row = (i, desc, over = {}) => ({i, desc, tag: desc.split(/[.#]/)[0], rect: [0, 0, W, H], laid: [W, H], visible: [0, 0, W, H], role: null, opened: null, markedBy: -1, parent: -1,
  paint: none, transforms: [], opacity: 1, pointerEvents: 'auto', position: 'static', inTarget: false, ancestors: [], ...over});
const page = (more = [], runs = []) => ({viewport: [W, H], devicePixelRatio: 1, scroll: [0, 0], document: [W, H], host: {i: 2, rect: [576, 64, 768, 522], data: {heartReady: 'true'}},
  elements: [row(1, 'main', {screen: 'FI-4'}), row(2, 'div#priorbeat-heart', {parent: 1, ancestors: [1], rect: [576, 64, 768, 522], visible: [576, 64, 768, 522]}), row(3, 'canvas', {parent: 2, ancestors: [2, 1], rect: [576, 64, 768, 522], visible: [576, 64, 768, 522], canvas: {backing: [768, 522]}}), ...more], runs, clippedToNothing: [], outOfView: [], scrollers: []});
const visit = {files: [], faults: [], load: {address: 'a', http: 200, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []}};
const BOX = [791, 308, 1129, 580], readout = (b = BOX, over = {}) => ({version: 1, frame: {frozen: true, timeMs: 0}, heart: {outline: b}, ...over});
const read = (i, element, role, box, painted, on, onBox = null, hidden = true) => ({i, element, role, box, hidden, paintedPixels: painted, onHeartPixels: on, onHeartBox: onBox});
const text = (run, element, words, ink, on, onBox = null, moving = 0) => ({run, element, words, inkPixels: ink, onHeartPixels: on, onHeartBox: onBox, movingOnHeartPixels: moving});
const covered = ({panels = [], marks = [], texts = [], heart = BOX} = {}) => ({differ: 8, drawn: {bodies: heart ? 1 : 0, largest: heart ? {pixels: 72000, box: heart} : null, next: []}, heart: heart ? {pixels: 72000, box: heart} : null, panels, marks, texts});
const still = (cover, said = readout(), after = said) => ({record: {path: '/x', faults: [], load: {...visit.load, address: 'a?still'}}, census: null, readout: said ? {before: said, after} : null, ink: null, layout: null, scrolled: null, error: null,
  outline: {bodySum: 80, canvases: [[576, 64, 768, 522]], bodies: 1, heart: {box: BOX}, drawn: {bodies: 1, largest: {box: BOX}, next: []}}, cover});
const tuple = (over = {}) => ({screen: 'FI-4', size: 'wide', width: W, height: H, band: 'wide', path: '/x', id: 'FI-4/wide', ...over});
const judge = (s, census = page(), t = tuple()) => J.judgeTuple({tuple: t, config, configText: '', visit, census, probe: {fonts: [], styles: []}, picture: {width: t.width, height: t.height}, basis: () => null, still: s});
const said = (...a) => judge(...a).observations.filter(o => o.clause === 'only-permitted-occluders');
const LEFT = [38, 120, 461, 240], RIGHT = [1421, 120, 461, 240], OVER = [1100, 300, 461, 170], CHIP = [1800, 60, 90, 28];
const PANELS = [read(4, 'section.panel', 'main', LEFT, 9000, 0), read(5, 'section.panel', 'supporting', RIGHT, 9000, 0)], CHIPS = [read(6, 'div.chip', 'chip', CHIP, 2500, 0)];
const TEXTS = [text(0, 'h2', 'Findings', 300, 0), text(1, 'p', 'Rate 72.', 280, 0), text(2, 'div.chip', 'Layers', 200, 0)];
const NOT_READ = 'not read here: hairlines and their dots, controls with no text, the pointer\'s ring, anything drawn inside a canvas, and the element marked stage, which holds the heart';

test('satisfied where no panel, chip or line of text paints on the heart\'s shape; the sentence says how it was read and what is not read', () => {
  const [ok, ...more] = said(still(covered({panels: PANELS, marks: CHIPS, texts: TEXTS})));
  assert.equal(more.length, 0); assert.equal(ok.limit, 'panelZones'); assert.equal(ok.result, 'satisfied');
  assert.ok(ok.reason.startsWith('none of the 2 panel(s), 1 other marked element(s) and 3 line(s) of text on this view paints a pixel on the heart\'s shape; '), ok.reason);
  assert.ok(ok.reason.includes('every marked element is read, whatever its role, and every line of text (kit/02-SUBJECT.md: "Nothing covers the heart: no panel, chip or line of text overlaps the heart\'s outline")'), ok.reason);
  assert.ok(ok.reason.includes('the shape is read from the judge\'s pictures because the page states the heart\'s outline only as a box'), ok.reason);
  assert.ok(ok.reason.includes('by 8 levels of 255 or more'), ok.reason);
  assert.ok(ok.reason.includes('(72000 px, box 791,308,1129,580), which is the readout\'s heart box within 2 px (provisional)'), ok.reason);
  assert.ok(ok.reason.includes('a pixel is a marked element\'s where the picture changed as much inside its box when the marked elements were hidden, and a line of text\'s where it changed as much inside one of its characters\' boxes when the text was hidden'), ok.reason);
  assert.ok(ok.reason.endsWith(NOT_READ), ok.reason);
  assert.deepEqual(ok.facts.onTheHeart, []);
  // nothing of the three on the view at all, the heart read: nothing stands over it
  const [empty] = said(still(covered()));
  assert.equal(empty.result, 'satisfied'); assert.ok(empty.reason.startsWith('none of the 0 panel(s), 0 other marked element(s) and 0 line(s) of text on this view paints a pixel on the heart\'s shape; '), empty.reason);
});

test('failed where a panel, a chip or a line of text paints on the heart\'s shape; each is named with its element, its pixels there and where', () => {
  const chipOver = [read(6, 'div.chip', 'chip', [1000, 378, 90, 28], 2500, 2500, [1000, 378, 1090, 406])];
  const [c] = said(still(covered({panels: PANELS, marks: chipOver, texts: TEXTS})));
  assert.equal(c.result, 'failed');
  assert.ok(c.reason.startsWith('1 of the 2 panel(s), 1 other marked element(s) and 3 line(s) of text on this view paints on the heart\'s shape: div.chip (chip) on 2500 px, inside 1000,378,1090,406 (left, top, right, bottom); every marked element is read, whatever its role'), c.reason);
  assert.ok(c.reason.endsWith(NOT_READ), c.reason);
  assert.deepEqual(c.facts.onTheHeart.map(x => [x.kind, x.element]), [['marked element', 'div.chip']]);
  // a hairline's label is a line of text: named with its element and its words
  const label = [...TEXTS, text(3, 'span', 'Wall 11 mm', 260, 37, [1101, 371, 1128, 383])];
  const [t] = said(still(covered({panels: PANELS, marks: CHIPS, texts: label})));
  assert.equal(t.result, 'failed');
  assert.ok(t.reason.startsWith('1 of the 2 panel(s), 1 other marked element(s) and 4 line(s) of text on this view paints on the heart\'s shape: span "Wall 11 mm" (line of text) on 37 px, inside 1101,371,1128,383 (left, top, right, bottom); '), t.reason);
  // one pixel is an overlap: the kit gives no figure for how much may overlap, and none is made
  assert.equal(said(still(covered({texts: [text(0, 'p', 'x', 30, 1, [900, 400, 901, 401])]})))[0].result, 'failed');
  // all three kinds over the heart: all named, panels first, then chips, then lines of text
  const [all] = said(still(covered({panels: [PANELS[0], read(5, 'section.panel', 'supporting', OVER, 70000, 2310, [1100, 368, 1129, 470])], marks: chipOver, texts: label})));
  assert.ok(all.reason.startsWith('3 of the 2 panel(s), 1 other marked element(s) and 4 line(s) of text on this view paint on the heart\'s shape: section.panel (supporting) on 2310 px, inside 1100,368,1129,470; div.chip (chip) on 2500 px, inside 1000,378,1090,406; span "Wall 11 mm" (line of text) on 37 px, inside 1101,371,1128,383 (left, top, right, bottom); '), all.reason);
  assert.equal(all.facts.onTheHeart.length, 3);
  // a failure stands over anything unproven beside it
  const [both] = said(still(covered({marks: chipOver, texts: [text(0, 'p', 'x', 0, 0, null, 12)]})));
  assert.equal(both.result, 'failed');
});

test('unproven, with the reason, wherever the pictures and the readout do not make one witnessed heart, or a thing of the list could not be read', () => {
  const reasons = (s, c) => said(s, c).map(o => [o.result, o.reason]);
  assert.deepEqual(reasons({...still(null), cover: null}), [['unproven', 'no picture of the still page with its marked elements hidden']]);
  assert.deepEqual(reasons(still(covered({heart: null}))), [['unproven', 'no pixel changed inside any canvas when the canvases were hidden with every marked element hidden as well, so no heart\'s shape is in the pictures to hold a marked element or a line of text clear of']]);
  assert.deepEqual(reasons(still(covered({marks: CHIPS, texts: TEXTS}), null)), [['unproven', 'no scene readout on this page, so which drawn body is the heart is not shown and nothing is held to it; the largest drawn body with the marked elements hidden is at 791,308,1129,580 (left, top, right, bottom)']]);
  assert.deepEqual(reasons(still(covered(), {error: 'boom'})), [['unproven', 'the scene readout threw: boom']]);
  assert.deepEqual(reasons(still(covered(), readout(), readout(BOX, {frame: {frozen: true, timeMs: 5}}))), [['unproven', 'the scene readout changed between the first and the last still picture, so the pictures and the readout are not of one frame']]);
  assert.deepEqual(reasons(still(covered(), readout(BOX, {frame: {frozen: false}}))), [['unproven', 'the scene readout does not say the frame is frozen at the still address (frame.frozen is false)']]);
  const [off] = said(still(covered(), readout([801, 318, 1139, 590])));
  assert.equal(off.result, 'unproven'); assert.ok(off.reason.startsWith('the scene readout and the pictures disagree by more than 2 px (provisional), so which drawn body is the heart is not shown and nothing is held to it: '), off.reason);
  // the pictures as shown are missing: no line of text was read
  assert.deepEqual(reasons(still({...covered({marks: CHIPS}), texts: null})), [['unproven', 'no picture of the still page as shown, first and last, so no line of text is read against the heart\'s shape']]);
  // a line of text over pixels of the heart that differ between the first and the last picture
  const [m] = said(still(covered({marks: CHIPS, texts: [...TEXTS, text(3, 'span.clock', '12:01', 0, 0, null, 12)]})));
  assert.equal(m.result, 'unproven');
  assert.equal(m.reason, '1 of the 4 line(s) of text on this view lies over pixels of the heart\'s shape that differ between the first and the last still picture, so its ink there is not read: span.clock "12:01" over 12 such px');
  // a chip or a panel the judge's style cannot hide
  const [u] = said(still(covered({panels: PANELS, marks: [read(6, 'div.chip', 'chip', CHIP, null, null, null, false)], texts: TEXTS})));
  assert.equal(u.result, 'unproven');
  assert.equal(u.reason, '1 of the 2 panel(s) and 1 other marked element(s) on this view could not be hidden by the judge\'s style, because it holds the heart\'s own host or is that host, so its paint is not read: div.chip (chip)');
});

test('the cover of the marks stands where nothing is read over the heart: a loose surface leaves it unproven, a role fault of the panel kind fails it', () => {
  // a painted surface with no mark: the judge's style does not hide it, so its paint is not read
  const loose = page([row(4, 'div.loose', {parent: 1, ancestors: [1], rect: [100, 700, 200, 100], visible: [100, 700, 200, 100], paint: {...none, background: true}}),
    row(5, 'button', {parent: 4, ancestors: [4, 1], rect: [110, 710, 60, 48], visible: [110, 710, 60, 48], target: true})]);
  const [l] = said(still(covered({texts: TEXTS})), loose);
  assert.equal(l.result, 'unproven'); assert.ok(l.reason.startsWith('not every surface is accounted for'), l.reason);
  assert.equal(l.facts.pictures.result, 'satisfied');
  // a role fault of the panel kind fails it, and the sentence says by what: the fault named, and that the pictures show no overlap
  const sheet = row(4, 'section.panel', {role: 'sheet', markedBy: 4, parent: 1, ancestors: [1], rect: LEFT, visible: LEFT, paint: {...none, background: true}});
  const [fault] = said(still(covered({panels: [read(4, 'section.panel', 'sheet', LEFT, 9000, 0)], texts: TEXTS})), page([sheet]));
  assert.equal(fault.result, 'failed');
  assert.ok(fault.reason.startsWith('failed by a role fault, not by paint on the heart: '), fault.reason);
  assert.ok(fault.reason.includes('sheet at or above the medium breakpoint'), fault.reason);
  assert.ok(fault.reason.endsWith('; the pictures show no marked element or line of text painting on the heart\'s shape'), fault.reason);
  const [blind] = said(still(covered({panels: [read(4, 'section.panel', 'sheet', LEFT, 9000, 0)], texts: TEXTS}), null), page([sheet]));
  assert.equal(blind.result, 'failed');
  assert.ok(blind.reason.includes('; whether a marked element or line of text paints on the heart\'s shape the pictures do not show: no scene readout on this page'), blind.reason);
  // and a thing read on the heart fails it all the same
  assert.equal(said(still(covered({texts: [text(0, 'p', 'x', 30, 1, [900, 400, 901, 401])]})), loose)[0].result, 'failed');
});

test('what is asked: every marked element in view whatever its role, but the stage and a hairline\'s line and dot; and every text node of the census by the boxes of its characters as far as they are in view', () => {
  // lead, 5 December 2026, 7:13 PM MT: "any marked element's paint on the heart's shape fails clause 3, whatever its role (panel,
  // chip, card, chrome, popover, notice), and any line of text; except the two things the kit names, and except a hairline's line and dot"
  const at = (i, x) => [x, 60, 90, 28], mark = (i, desc, role, x, more = {}) => row(i, desc, {parent: 1, ancestors: [1], role, rect: at(i, x), visible: at(i, x), ...more});
  const census = page([mark(4, 'div.chip', 'chip', 1800), mark(5, 'div.chip', 'chip', 2000, {visible: null}), mark(6, 'section.p', 'supporting', 10), mark(7, 'a.card', 'card', 200), mark(8, 'header.top', 'chrome', 300),
    mark(9, 'span.notice', 'notice', 400), mark(10, 'div.pop', 'popover', 500), mark(11, 'line', 'hairline', 600, {hairline: {part: 'line'}}), mark(12, 'div.stage', 'stage', 700), mark(13, 'div.odd', 'banner', 800),
    // lead, 8:15 PM MT: "the line and the dot excused; the label read as a marked element by its box paint". A part that is neither, and a
    // hairline row that names no part, are not known to be a line or a dot and are read.
    mark(14, 'circle', 'hairline', 900, {hairline: {part: 'dot'}}), mark(15, 'span.label', 'hairline', 1000, {hairline: {part: 'label'}}), mark(16, 'i.tick', 'hairline', 1100, {hairline: {part: 'tick'}}), mark(17, 'b.bare', 'hairline', 1200)],
  [{text: 'Hi', parentDesc: 'p', style: {}, opacity: 1, visible: [105, 104, 10, 12], chars: [['H', 100, 100, 10, 20], ['i', 110, 100, 10, 20]]}, // cut on all four sides
    {text: 'gone', parentDesc: 'p.out', style: {}, opacity: 1, visible: [0, 0, 0, 0], chars: [['g', 3000, 100, 10, 20]]}, {text: 'none', parentDesc: 'p.none', style: {}, opacity: 1, visible: [0, 0, 50, 50], chars: null}]);
  assert.deepEqual(J.marksRead(census).map(m => [m.i, m.element, m.role, m.hidden]), [[4, 'div.chip', 'chip', true], [7, 'a.card', 'card', true], [8, 'header.top', 'chrome', true], [9, 'span.notice', 'notice', true], [13, 'div.odd', 'banner', true],
    [15, 'span.label', 'hairline label', true], [16, 'i.tick', 'hairline tick', true], [17, 'b.bare', 'hairline', true]]);
  assert.deepEqual(J.panelsToHide(census).map(m => [m.i, m.role]), [[6, 'supporting'], [10, 'popover']]);
  assert.deepEqual(J.textsToRead(census), [{run: 0, element: 'p', words: 'Hi', boxes: [[105, 104, 5, 12], [110, 104, 5, 12]]}, {run: 1, element: 'p.out', words: 'gone', boxes: []}, {run: 2, element: 'p.none', words: 'none', boxes: []}]);
  assert.deepEqual([J.marksRead(null), J.textsToRead(null)], [[], []]);
});

test('a card, a line of chrome, a notice and an element of a role the judge does not know fail it by their own paint, each named with its role', () => {
  for (const [desc, role] of [['a.card', 'card'], ['header.top', 'chrome'], ['span.notice', 'notice'], ['div.odd', 'banner'], ['span.label', 'hairline label']]) {
    const [o] = said(still(covered({panels: PANELS, marks: [read(6, desc, role, [1000, 378, 90, 28], 2500, 2500, [1000, 378, 1090, 406])], texts: TEXTS})));
    assert.equal(o.result, 'failed', role);
    assert.ok(o.reason.startsWith('1 of the 2 panel(s), 1 other marked element(s) and 3 line(s) of text on this view paints on the heart\'s shape: ' + desc + ' (' + role + ') on 2500 px, inside 1000,378,1090,406 (left, top, right, bottom); '), o.reason);
    assert.ok(o.reason.includes('every marked element is read, whatever its role, and every line of text'), o.reason);
    assert.ok(o.reason.endsWith(NOT_READ), o.reason);
  }
});

test('on the views where the kit puts the cutting plane and the divider: satisfied where nothing read paints on the heart and the cover of the marks holds; unproven where anything read paints there or anything leaves it unproven; a role fault fails as on any view', () => {
  // lead, 5 December 2026, 7:13 PM MT: "if nothing in the page tells it, those views read unproven for this clause and you name the views"
  // lead, 8:15 PM MT: "FI-9 and PL-4: YES, satisfied, where nothing the clause reads paints on the heart and the cover of the marks
  // holds. The sentence says that nothing read paints on the heart, so the kit's exception was not called on, and that the page tells
  // no cutting plane or divider. Anything read painting there, or anything that leaves the clause unproven on any view: unproven as
  // now. A role fault of the panel kind fails as now. ... a view with no painter has nothing to excuse."
  const basis = (file, sentence) => ({file, line: 7, quote: sentence});
  const on = (screen, s, more = []) => { const t = tuple({screen, id: screen + '/wide'}), p = page(more), census = {...p, elements: p.elements.map(e => e.i === 1 ? {...e, screen} : e)};
    return J.judgeTuple({tuple: t, config, configText: '', visit, census, probe: {fonts: [], styles: []}, picture: {width: t.width, height: t.height}, basis, still: s}).observations.filter(o => o.clause === 'only-permitted-occluders'); };
  const CHIP_OVER = [read(6, 'div.chip', 'chip', [1000, 378, 90, 28], 2500, 2500, [1000, 378, 1090, 406])];
  const clear = still(covered({panels: PANELS, marks: CHIPS, texts: TEXTS})), over = still(covered({panels: PANELS, marks: CHIP_OVER, texts: TEXTS}));
  const loose = [row(4, 'div.loose', {parent: 1, ancestors: [1], rect: [100, 700, 200, 100], visible: [100, 700, 200, 100], paint: {...none, background: true}}),
    row(5, 'button', {parent: 4, ancestors: [4, 1], rect: [110, 710, 60, 48], visible: [110, 710, 60, 48], target: true})];
  const sheet = [row(4, 'section.panel', {role: 'sheet', markedBy: 4, parent: 1, ancestors: [1], rect: LEFT, visible: LEFT, paint: {...none, background: true}})], SHEET = [read(4, 'section.panel', 'sheet', LEFT, 9000, 0)];
  for (const [screen, thing, sentence] of [['FI-9', 'the cutting plane', 'Glass cutting plane, layers lifting away, chamber sizes'], ['PL-4', 'the before-and-after divider', '`PL-4`: the divider drags.']]) {
    const kit = 'the kit lets ' + thing + ' cover the heart and puts it on ' + screen + ' (kit/02A-SCREENS.md line 7: "' + sentence + '")';
    const waits = kit + ', and nothing in the page tells the judge which element that is, so nothing read on the heart here is held against the clause; the pictures read ';
    const facts = o => [o.facts.pictures.result, o.facts.exception.screen, o.facts.exception.thing, o.facts.exception.basis.line];
    // nothing read paints on the heart, and the cover of the marks holds: satisfied, and the sentence says the exception was not called on
    let got = on(screen, clear); assert.equal(got.length, 1);
    assert.equal(got[0].result, 'satisfied', screen);
    assert.equal(got[0].limit, 'panelZones');
    assert.ok(got[0].reason.startsWith('nothing read paints on the heart\'s shape, so the kit\'s exception was not called on (' + kit + '; the page tells the judge no cutting plane and no divider): '
      + 'none of the 2 panel(s), 1 other marked element(s) and 3 line(s) of text on this view paints a pixel on the heart\'s shape; '), got[0].reason);
    assert.ok(got[0].reason.endsWith(NOT_READ), got[0].reason);
    assert.deepEqual(facts(got[0]), ['satisfied', screen, thing, 7]);
    // a thing read painting there: unproven as before, with what the pictures read
    got = on(screen, over); assert.equal(got.length, 1);
    assert.equal(got[0].result, 'unproven', screen);
    assert.ok(got[0].reason.startsWith(waits + 'failed: 1 of the 2 panel(s), 1 other marked element(s) and 3 line(s) of text on this view paints on the heart\'s shape: div.chip (chip)'), got[0].reason);
    assert.deepEqual(facts(got[0]), ['failed', screen, thing, 7]);
    // the pictures leave it unproven, as they would on any view: unproven as before
    got = on(screen, still(covered({panels: PANELS, marks: CHIPS, texts: TEXTS}), null));
    assert.equal(got[0].result, 'unproven', screen);
    assert.ok(got[0].reason.startsWith(waits + 'unproven: no scene readout on this page'), got[0].reason);
    got = on(screen, still(covered({panels: PANELS, marks: CHIPS, texts: [...TEXTS, text(3, 'span.clock', '12:01', 0, 0, null, 12)]})));
    assert.equal(got[0].result, 'unproven', screen);
    assert.ok(got[0].reason.startsWith(waits + 'unproven: 1 of the 4 line(s) of text on this view lies over pixels of the heart\'s shape that differ'), got[0].reason);
    // the cover of the marks does not hold: a surface outside every mark leaves it unproven, though nothing read paints on the heart
    got = on(screen, still(covered({texts: TEXTS})), loose);
    assert.equal(got[0].result, 'unproven', screen);
    assert.ok(got[0].reason.startsWith('not every surface is accounted for'), got[0].reason);
    assert.deepEqual(facts(got[0]), ['satisfied', screen, thing, 7]);
    // and with a thing read on the heart beside the loose surface: unproven, by the exception
    got = on(screen, still(covered({marks: CHIP_OVER, texts: TEXTS})), loose);
    assert.equal(got[0].result, 'unproven', screen);
    assert.ok(got[0].reason.startsWith(waits + 'failed: '), got[0].reason);
    // a role fault of the panel kind fails it, as on any view
    got = on(screen, still(covered({panels: SHEET, texts: TEXTS})), sheet);
    assert.equal(got[0].result, 'failed', screen);
    assert.ok(got[0].reason.startsWith('failed by a role fault, not by paint on the heart: '), got[0].reason);
    assert.ok(got[0].reason.includes('sheet at or above the medium breakpoint'), got[0].reason);
    assert.ok(got[0].reason.endsWith('; the pictures show no marked element or line of text painting on the heart\'s shape'), got[0].reason);
    got = on(screen, still(covered({panels: SHEET, marks: CHIP_OVER, texts: TEXTS})), sheet);
    assert.equal(got[0].result, 'failed', screen);
    assert.ok(got[0].reason.includes('; whether a marked element or line of text paints on the heart\'s shape the pictures do not show: ' + waits + 'failed: '), got[0].reason);
  }
  // every other view is read as it stands, and says nothing of the exception
  const plain = on('FI-4', clear)[0];
  assert.equal(plain.result, 'satisfied'); assert.ok(plain.reason.startsWith('none of the 2 panel(s)'), plain.reason); assert.equal(plain.facts.exception, undefined);
  assert.equal(on('FI-4', over)[0].result, 'failed');
});
