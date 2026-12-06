// The judge. Pure: it takes what a visit saved and returns observations. It
// opens no browser and reads no file. Every "satisfied" means the whole
// clause was shown on this tuple in this run; anything less is "unproven"
// with the reason, or "failed" with the measured facts.
//
// Markers on the page are claims. Three things are measured against them:
// (i) every painted surface and every text node must lie inside a marked
// element; (ii) each role must measure as that role; (iii) the open order is
// checked in a visit where the judge opens the panels itself (slice 2).
import {heartExceptions, noStageHeart, notApplicableRules} from './basis.mjs';
import {againstReadout, seenTwice, stoodFrom, BEAT_MIN_PX, BEAT_STILL_MS} from './outline.mjs';
import {textAfterScroll, elementAfterScroll} from './scroll.mjs';

export const EPS = 0.02;           // CSS px. Chrome lays out in 1/64 px; values are saved to 0.001.
// Provisional, the lead's numbers: how far the bottom line's bottom edge stands above the sheet's resting top below 1024 px.
// 8 to 16 px at 7:02 PM MT on 4 December 2026; widened at 7:05 PM MT: "the phone reference P-3 (941x1672, a reference, not an
// approved master) shows the beat row above the sheet with 38 px clear, about 16 to 19 px at 390x844. Widen my provisional gap to 8 to 20 px."
export const SHEET_LINE_GAP_PX = [8, 20];
// Lead's ruling 6 (ii) (4 December 2026, 7:02 PM MT): "at each size the left and right content edges are the same on all 38 screens, within 1 px."
export const LINE_EDGE_PX = 1;
// Report only: the approved picture K1's edges as shares of its width, as the lead gave them (see where they are used).
export const K1_SHARES = {topLineLeft: 0.0239, topLineRight: 0.9833, topLineLettersRight: 0.9737, leftPanelOuterRim: 0.0437, rightPanelOuterRim: 0.9659};
const PANEL = ['main', 'supporting', 'sheet'], ROLES = [...PANEL, 'card', 'chip', 'chrome', 'popover', 'hairline', 'notice', 'stage'];
// The stage: data-layout-role="stage", the room the heart stands in. The lead's ruling of 5 December 2026, 2:57 AM MT: "stage" is a role
// of its own kind, neither panel nor line; it covers nothing (census.mjs, marked); "until S1 to S5 are built every view with a marked
// stage reads unproven on stage/center-and-focal-plane with the sentence that the stage's conditions are not built; never satisfied."
// And, provisional until the look sample: "the window may cut the stage's box, and so may a clipping box above it. The stage is the
// room, not a surface; it is left out of the cut-surface check as canvas and main are." Its visible box is "what is left of its box
// inside the window and inside every clipping box above it"; "the audit prints both boxes for every view with a stage; a stage whose
// visible box is empty fails (say which clause carries it), it is not unproven." The clause that carries it is this one.
export const STAGE_NOT_BUILT = "the stage's conditions (S1 to S5, and the centre rules (i) and (ii)) are not built in this judge yet";
const px1 = v => Math.round(v * 10) / 10;
// Every element marked stage in a census, in view or not: its whole box and its visible box, [left, top, width, height] in CSS px.
export const stageBoxes = census => (census?.elements ?? []).filter(e => e.role === 'stage').map(e => ({element: e.desc, i: e.i, box: e.rect, visibleBox: e.visible ?? null}));
// What the stage clause reads on a view with a marked stage, from what it read without regard to the mark. A view with no stage is untouched.
export function heldByStage(o, plain, still) {
  if (!plain.length && !still.length) return o;
  const say = b => b.element + ': box ' + b.box.map(px1).join(',') + ' px, visible box ' + (b.visibleBox ? b.visibleBox.map(px1).join(',') + ' px' : 'empty');
  const list = still.length ? still : plain, marked = list.length + ' element(s) marked stage at the ' + (still.length ? 'still' : 'plain') + ' address (' + list.map(say).join('; ') + ')';
  const facts = {...o.facts, stage: {markedAtThePlainAddress: plain.length, markedAtTheStillAddress: still.length, atThePlainAddress: plain, atTheStillAddress: still,
    boxes: 'left, top, width, height in CSS px; the visible box is what is left of the box inside the window and inside every clipping box above it', provisional: true}};
  const empty = [['plain', plain], ['still', still]].flatMap(([w, l]) => l.filter(b => !b.visibleBox).map(b => b.element + ' at the ' + w + ' address'));
  if (empty.length) return obs(o.limit, o.clause, 'failed', 'a marked stage has an empty visible box, nothing of its box being left inside the window and inside every clipping box above it (provisional): ' + empty.join(', ') + '; ' + marked + (o.result === 'failed' ? '; and: ' + o.reason : ''), facts);
  if (o.result === 'failed') return obs(o.limit, o.clause, 'failed', o.reason + '; ' + marked, facts);
  return obs(o.limit, o.clause, 'unproven', marked + '; ' + STAGE_NOT_BUILT + ', so on a view with a marked stage this clause is unproven. Read without regard to the mark it was ' + o.result + ': ' + o.reason,
    {...facts, ...(o.basis ? {basisWithoutTheMark: o.basis} : {})});
}
// Proposed, not ruled: the largest side of a small mark that may be called chrome without being a line (the guide's pointer).
export const CHROME_MARK_MAX_PX = 64;
// Where the heart stands, as shares of the window. Ruled by the lead (3:36 PM and 4:45 PM MT, 4 December 2026); the medium range is provisional.
export const STAGE_RULE = {middleX: 0.5, toleranceX: 0.05, wideY: 0.411, toleranceY: 0.05, mediumY: [0.361, 0.55]};
// Provisional, no kit source: how far the scene's readout and the judge's pictures may differ, in CSS px.
export const READOUT_PX = 2;
// Lead, 4 December 2026, 8:18 PM MT: READOUT_PX and the two numbers of the every-word case rule are accepted as provisional;
// "Any failure that rests on them prints the word provisional."
export const readoutSays = READOUT_PX + ' px (provisional)';
// Lead, 4 December 2026, 6:44 PM MT: "The 18 group 2 screens at wide: print 'unproven: no ruled centre for this screen yet
// (lead's table owed)'. Not failed. Do not widen the range." On 5f8f38c these screens drew a 290 x 375 px heart centred at 0.5208
// of the height. Until the lead's table comes, where the heart's centre stands is not judged on them at wide and the clause cannot
// be more than unproven there; that it is whole, inside its canvas and equal to the readout is still judged.
export const NO_RULED_CENTRE_AT_WIDE = ['IN-1', 'IN-4', 'TW-1', 'TW-2', 'TW-3', 'TW-4', 'HO-1', 'HO-2', 'HO-3', 'HO-4', 'HO-5', 'PO-1', 'PO-2', 'PO-3', 'SY-1', 'SY-2', 'SY-3', 'SY-4'];
export const NO_RULED_CENTRE = "no ruled centre for this screen yet (lead's table owed)";
// Where the heart's box [left, top, right, bottom] stands in a window W x H: the faults against the ruled ranges, and whether a range is ruled at all.
export function centreFaults({screen, band, box, W, H, topShare, rule = STAGE_RULE}) {
  const [l, t, r, b] = box, cx = (l + r) / 2 / W, cy = (t + b) / 2 / H, bad = [], R = rule;
  const unruled = band === 'wide' && NO_RULED_CENTRE_AT_WIDE.includes(screen);
  if (!unruled && Math.abs(cx - R.middleX) > R.toleranceX + 1e-9) bad.push('its centre is at ' + cx.toFixed(4) + ' of the width, outside ' + R.middleX + ' +/- ' + R.toleranceX);
  if (!unruled && band === 'wide' && Math.abs(cy - R.wideY) > R.toleranceY + 1e-9) bad.push('its centre is at ' + cy.toFixed(4) + ' of the height, outside ' + R.wideY + ' +/- ' + R.toleranceY);
  if (band === 'medium' && (cy < R.mediumY[0] - 1e-9 || cy > R.mediumY[1] + 1e-9)) bad.push('its centre is at ' + cy.toFixed(4) + ' of the height, outside ' + R.mediumY.join(' to '));
  if (band === 'sheets' && b / H > topShare + 1e-9) bad.push('it ends at ' + (b / H).toFixed(4) + ' of the height, below the top ' + topShare);
  if (l <= 0 || t <= 0 || r >= W || b >= H) bad.push('it touches the edge of the window, so it is cut or larger than the window');
  return {cx, cy, bad, unruled};
}
const area = b => b ? b[2] * b[3] : 0;
const obs = (limit, clause, result, reason, facts = {}, basis) => ({limit, clause, result, reason, facts, ...(basis ? {basis} : {})});

// A transform that neither turns nor tilts: none, or a plain 2D scale and shift.
export function flatTransform(t) {
  if (!t || t === 'none') return true;
  let m = /^matrix\(([^)]+)\)$/.exec(t);
  if (m) { const v = m[1].split(',').map(Number); return Math.abs(v[1]) < 1e-6 && Math.abs(v[2]) < 1e-6; }
  m = /^matrix3d\(([^)]+)\)$/.exec(t);
  if (!m) return false;
  const v = m[1].split(',').map(Number), zero = i => Math.abs(v[i]) < 1e-6;
  return [1, 2, 3, 4, 6, 7, 8, 9, 11].every(zero) && Math.abs(v[10] - 1) < 1e-6 && Math.abs(v[15] - 1) < 1e-6;
}
const flat = e => e.transforms.every(t => flatTransform(t.transform) && (!t.rotate || t.rotate === 'none'));

// Facts every clause shares, measured once per tuple.
// How far a box [left, top, width, height] is painted past the window's four edges (left, top, right, bottom), in CSS px.
// Only what its clipping ancestors let through counts: a box that lies out of view inside a clipping box that itself stands
// inside the window is not painted past the window at all. A census saved without the clipping boxes is read against the
// box's own edges, as before.
// What can only be judged across the screens of one size. Lead's ruling 6 (ii) (4 December 2026, 7:02 PM MT): "at each size
// the left and right content edges are the same on all 38 screens, within 1 px", for the top and the bottom line.
// judged: [{tuple, observations}] as judgeTuple gave them. The edge that more than half the screens of a size share (within
// the limit) is the size's edge; a screen away from it fails the flat-chrome clause. Where no edge has more than half,
// every screen of that size fails. A screen with no such line is left as it was judged. Observations are changed in place.
export function acrossScreens(judged, clause = 'flat-chrome-chip-position-and-maximum') {
  const rows = judged.map(j => ({j, o: j.observations.find(o => o.clause === clause)})).filter(x => x.o?.facts?.lineEdges && !x.o.facts.voided), report = {}; // a void reading's edges are no measure (tree.mjs)
  for (const size of new Set(rows.map(x => x.j.tuple.size))) {
    const here = rows.filter(x => x.j.tuple.size === size), faults = new Map(here.map(x => [x, []]));
    for (const line of ['top', 'bottom']) for (const side of ['left', 'right']) {
      const have = here.filter(x => x.o.facts.lineEdges[line]), values = have.map(x => x.o.facts.lineEdges[line][side]);
      if (have.length < 2) continue;
      const best = values.map(v => ({v, n: values.filter(w => Math.abs(w - v) <= LINE_EDGE_PX).length})).sort((p, q) => q.n - p.n || p.v - q.v)[0], common = best.n * 2 > have.length ? best.v : null;
      (report[size] ??= {})[line + ' line, ' + side + ' edge'] = {screens: have.length, commonPx: common, sharedBy: best.n, minPx: Math.min(...values), maxPx: Math.max(...values)};
      for (const x of have) { const v = x.o.facts.lineEdges[line][side];
        if (common === null) faults.get(x).push('the ' + line + ' line\'s ' + side + ' content edge is at ' + v + ' px and no edge is shared by more than half of the ' + have.length + ' screens at this size (they run from ' + Math.min(...values) + ' to ' + Math.max(...values) + ' px)');
        else if (Math.abs(v - common) > LINE_EDGE_PX) faults.get(x).push('the ' + line + ' line\'s ' + side + ' content edge is at ' + v + ' px (' + x.o.facts.lineEdges[line][side + 'most'] + '); ' + best.n + ' of the ' + have.length + ' screens at this size have it at ' + common + ' px, and ' + LINE_EDGE_PX + ' px is allowed'); }
    }
    for (const [x, f] of faults) { x.o.facts.lineEdgesAcrossScreens = {comparedAmong: here.length, size, limitPx: LINE_EDGE_PX, faults: f, edges: report[size] ?? {}};
      if (f.length && x.o.result !== 'failed') { x.o.reason = f.join('; ') + (x.o.result === 'satisfied' ? '' : '; before this comparison: ' + x.o.result + ', ' + x.o.reason); x.o.result = 'failed'; }
      else if (f.length) x.o.reason += '; also ' + f.join('; '); }
  }
  return report;
}
// The beating check. Lead's ruling 14 (4 December 2026, 5:46 PM MT): the heart beats from load on a page nobody has touched,
// with reduced motion on as well. Proof asked: two drawn events with different frame.timeMs within the bound, and pixels
// that changed inside the heart's box twice: between two pictures, and again between two pictures no earlier than those
// (lead, 5 December 2026, 3:37 AM MT). One change alone can be something arriving on the page; followed by BEAT_STILL_MS of
// scene time with no other, it fails.
// Provisional, no kit source: how many pixels must change inside the box for the judge to say the drawn heart moved, and
// how long the scene's time must have run with no such change before the judge says the heart stands (a heart rests between beats).
export {BEAT_MIN_PX, BEAT_STILL_MS};
export function beatVerdict(x, label) {
  const un = why => ({result: 'unproven', why: label + ': ' + why}), bad = why => ({result: 'failed', why: label + ': ' + why});
  if (!x) return un('no visit was made for the beating check');
  if (x.loadFaults?.length) return {...bad('the page did not load clean: ' + x.loadFaults[0]), byLoadFault: x.loadFaults[0]}; // marked: a load fault needs no rest to be a fault (tree.mjs, applyVoid)
  if (!x.probe) return un('no beating record was written' + (x.faults?.length ? ' (' + x.faults[0] + ')' : ''));
  const p = x.probe, n = p.eventsSinceFirstPicture, later = p.later ?? [], reads = [p.a?.before, p.a?.after, ...later.flatMap(b => [b.before, b.after])].filter(Boolean);
  if (reads.some(r => r.readout?.error)) return un('the scene readout threw: ' + reads.find(r => r.readout?.error).readout.error);
  if (p.end?.frozenSeen || reads.some(r => r.readout?.frame?.frozen === true)) return bad('the scene says its frame is held (frame.frozen true) at the plain address');
  const t1 = p.a?.after?.last?.timeMs ?? null;
  if (!later.length) return n >= 2 ? bad(n + ' drawn events came in the ' + p.boundMs + ' ms after the first picture and frame.timeMs did not pass ' + t1 + ': the heart\'s time does not move on an untouched page')
    : un('only ' + n + ' drawn event(s) came in the ' + p.boundMs + ' ms after the first picture on this machine; two are needed' + (p.end?.events ? '' : ' (no priorbeat:drawn event at all since the page loaded)'));
  if (x.error) return un('the pictures could not be compared: ' + x.error);
  if (!x.box || x.changed.length !== later.length) return un('frame.timeMs moved on from ' + t1 + ', but there is no heart box to compare the pictures inside (no readout outline, and no heart measured in the still pictures)');
  const pairs = x.pairs, last = x.changed[x.changed.length - 1], ran = t1 === null || last.sceneMs === null ? null : last.sceneMs - t1;
  if (!Array.isArray(pairs) || pairs.length !== later.length * (later.length + 1) / 2) return un('frame.timeMs moved on from ' + t1 + ', but this record does not hold the pictures compared pair by pair, so a change cannot be said to have come twice');
  // The change seen twice (lead, 5 December 2026, 3:37 AM MT): one change between two pictures can be an arrival (a layer that is
  // published after the first picture); a beat shows again. Two pairs that do not overlap in time, BEAT_MIN_PX or more each.
  const name = i => i ? 'b' + i : 'a', before = i => (i ? later[i - 1].before?.last?.timeMs : p.a?.before?.last?.timeMs) ?? null, after = i => (i ? later[i - 1].after?.last?.timeMs : t1) ?? null;
  const all = ' (all pairs: ' + pairs.map(q => name(q.from) + '-' + name(q.to) + ' ' + q.pixels).join(', ') + ')', says = q => name(q.from) + ' to ' + name(q.to) + ' by ' + q.pixels + ' pixels';
  const twice = seenTwice(pairs, BEAT_MIN_PX);
  if (twice) return {result: 'satisfied', why: label + ': frame.timeMs moved from ' + t1 + ' to ' + before(twice[1].to) + ' and the picture inside the heart\'s box changed twice: ' + says(twice[0]) + ', then ' + says(twice[1]) + all};
  const once = pairs.filter(q => q.pixels >= BEAT_MIN_PX).sort((q, r) => q.to - r.to || q.from - r.from)[0];
  if (once) {
    const from = stoodFrom(pairs, later.length + 1, BEAT_MIN_PX), t = [after(from), before(later.length)], stood = t.includes(null) ? null : Math.max(0, Math.round(t[1] - t[0]));
    return stood !== null && stood >= BEAT_STILL_MS
      ? bad('the picture inside the heart\'s box changed once (' + says(once) + ') and then stood for ' + stood + ' ms of scene time (' + name(from) + ' to ' + name(later.length) + '), ' + BEAT_STILL_MS + ' or more: one change is an arrival, not a beat' + all)
      : un('the picture inside the heart\'s box changed once (' + says(once) + ') and only ' + (stood === null ? 'an unknown stretch' : stood + ' ms') + ' of scene time were watched after it: a second change would show a beat, ' + BEAT_STILL_MS + ' ms with none would show that the heart stands' + all);
  }
  const most = Math.max(...pairs.map(c => c.pixels));
  return ran !== null && ran >= BEAT_STILL_MS ? bad('frame.timeMs ran on by ' + Math.round(ran) + ' ms (from ' + t1 + ') and at most ' + most + ' pixel(s) changed inside the heart\'s box in ' + later.length + ' later picture(s), under ' + BEAT_MIN_PX + ': the time moves and the drawn heart does not')
    : un('frame.timeMs ran on by ' + (ran === null ? 'an unknown time' : Math.round(ran) + ' ms') + ' within the ' + p.boundMs + ' ms bound and at most ' + most + ' pixel(s) changed inside the heart\'s box; ' + BEAT_STILL_MS + ' ms of scene time with no change are needed to say the heart stands');
}
export function pastWindow(rect, clippedBy, vw, vh) {
  const b = [rect[0], rect[1], rect[0] + rect[2], rect[1] + rect[3]], clips = clippedBy ?? [];
  if (clips.every(c => Array.isArray(c.box) && Array.isArray(c.clips))) for (const c of clips) {
    if (c.clips[0]) { b[0] = Math.max(b[0], c.box[0]); b[2] = Math.min(b[2], c.box[2]); }
    if (c.clips[1]) { b[1] = Math.max(b[1], c.box[1]); b[3] = Math.min(b[3], c.box[3]); }
  }
  if (!(b[2] - b[0] > 0 && b[3] - b[1] > 0)) return [0, 0, 0, 0];
  return [Math.max(0, -b[0]), Math.max(0, -b[1]), Math.max(0, b[2] - vw), Math.max(0, b[3] - vh)];
}
// What must be seen whole (lead, 7:02 PM MT, 4 December 2026): a figure, picture, chart or control. Running text and rows need only be reached.
const wholeKind = e => ['figure', 'img', 'picture', 'svg', 'canvas', 'video'].includes(e.tag) || !!e.target;
// The room's own paint. Lead's ruling of 5 December 2026, 3:14 PM MT, after the product's IN-1/wide failed the count on the element
// that holds the heart's canvas (its two layers paint the floor ring and a glow; kit/02-SUBJECT.md "A thin ring on the floor under
// the heart"): "My 2:57 AM ruling stands for every surface and text node but one case. An element whose nearest mark is the stage,
// which holds no text node and no control other than a canvas whose nearest mark is the stage, is the room's own paint: not a panel,
// not counted under count." "A painted element in the stage that holds a button, a link or any control but that canvas still counts
// as unmarked, as today. Text in it: unmarked, as today." "It is not dropped silently. The audit names each such element: the element,
// its layers' kinds, and the layer's own box" (census.mjs, layerBoxes), or the words that the box printed is the element's.
// A text node here is any the census lists: painted, out of view, or clipped to nothing. A census that does not say where its hidden
// text stands (one made before this rule) names no room paint. Every other check reads these elements as it did: they stay surfaces.
export function roomPaint(census, surfaces) {
  const texts = [...(census.runs ?? []), ...(census.outOfView ?? []), ...(census.clippedToNothing ?? [])], inStage = e => Number.isInteger(e.stage) && e.markedBy < 0;
  return surfaces.filter(e => inStage(e) && texts.every(r => Array.isArray(r.ancestors) && !r.ancestors.includes(e.i)) &&
    census.elements.every(c => !c.target || !c.ancestors.includes(e.i) || (c.tag === 'canvas' && inStage(c))));
}
// One element of the room's paint as the audit names it, and the same in words.
const roomRow = e => { const layers = e.paintFromLayers ?? {}, has = Object.keys(layers).length > 0;
  const own = !has ? 'its own paint: ' + Object.entries(e.paint).filter(x => x[1]).map(x => x[0]).join(', ') : e.paintsOfItsOwn ? 'paint of its own beside its layers\'' : 'no paint of its own';
  const says = [own, ...Object.entries(layers).map(([w, kinds]) => w + ' ' + kinds.join(', ') + (e.layerBoxes?.[w] ? ', its own box ' + e.layerBoxes[w].join(',') + ' px' : ', its own box not read: the box printed is the element\'s, not the layer\'s'))];
  return {element: e.desc, i: e.i, stage: e.stage, box: e.visible, paintOfItsOwn: has ? !!e.paintsOfItsOwn : true, layers, layerBoxes: e.layerBoxes ?? null, says: e.desc + ' at ' + e.visible.join(',') + ' px (' + says.join('; ') + ')'}; };
export const sayRoom = rows => rows.length ? rows.length + ' element(s) in the stage are the room\'s own paint, no panel, and are not counted: ' + rows.map(r => r.says).join('; ') : '';
// WHAT A CARD IS (lead, 5 December 2026, 5:05 PM MT). An element that claims the role card is a card when all four hold at the size
// visited: (1) "It is itself one link: an `a` with an address"; (2) "Its painted words hold the patient of exactly one entry of
// config `cases.list`"; (3) "Its address is that entry's own: the path equals `routes.app` + the `pattern` of the screen whose
// `code` is the entry's `opensOn`, with the entry's `slug` where the pattern says `{case}`"; (4) "It is one press and no panel:
// nothing inside it is a control or takes keyboard focus (your census's own list of controls, the element itself left out); no
// heading inside it; nothing inside it scrolls; it carries no `data-layout-opened`; no other marked element stands inside it."
// All four: the card no longer waits. 1, 3 or 4 fails, or the words hold the patients of two or more entries: "a role fault of the
// panel kind in the words of the condition that failed". No entry's patient: unproven, "claims card and names no case".
// Not read, and each sentence says so: "the card's own line, small heart, stage ring, glass, arc, any size".
// How each is read. The link and its path: the census writes them on the card's own row (census.mjs, `card`: the address as
// written, the path the browser resolves it to, the headings inside); a record written before that reads unproven. The painted
// words: the text nodes in view inside the card, in the page's order, joined by single spaces; a name with no part in view is not
// painted. The words are the page's own text, before any change of case by a style. A control: a row the census lists as a target.
// What scrolls: the census's list of boxes that scroll; a card that scrolls itself is held as something inside it scrolling, and
// says so in words of its own. A marked element: any row with a role, a hairline part among them.
// Returns {faults: [why...], waits: why or null, card: what it measured as, or null}.
export const CARD_NOT_READ = 'not read of a card: its own line, its small heart, the stage ring, its glass, the arc, or any size';
export function cardOf(census, e, config) {
  const end = why => why + '; ' + CARD_NOT_READ, faults = [], out = (waits, card = null) => ({faults: faults.map(end), waits: waits === null ? null : end(waits), card});
  if (!config) return out('no config was given, so the card is not measured');
  if (!e.card) return out('this record does not hold the card\'s address and the headings inside it, so the card is not measured');
  const linked = e.tag === 'a' && typeof e.card.href === 'string' && e.card.href !== '';
  if (!linked) faults.push('a card is itself one link, an `a` with an address: this ' + (e.tag === 'a' ? '`a` has no address' : 'is a `' + e.tag + '`'));
  const within = x => (x.ancestors ?? []).includes(e.i), not = [];
  const controls = census.elements.filter(x => x.target && within(x)), marked = census.elements.filter(x => x.role !== null && x.role !== undefined && within(x));
  const scrolls = (census.scrollers ?? []).filter(within), itself = (census.scrollers ?? []).some(x => x.i === e.i);
  if (controls.length) not.push('it holds a control or something that takes keyboard focus (' + controls.map(x => x.desc).join(', ') + ')');
  if ((e.card.headings ?? []).length) not.push('it holds a heading (' + e.card.headings.join(', ') + ')');
  if (scrolls.length) not.push('something inside it scrolls (' + scrolls.map(x => x.desc).join(', ') + ')');
  if (itself) not.push('it scrolls itself');
  if (e.opened !== null && e.opened !== undefined) not.push('it carries data-layout-opened');
  if (marked.length) not.push('another marked element stands inside it (' + marked.map(x => x.desc + ', marked ' + x.role).join('; ') + ')');
  if (not.length) faults.push('a card is one press and no panel: ' + not.join('; '));
  const painted = census.runs.filter(within).sort((a, b) => a.order - b.order).map(r => r.text).join(' ').replace(/\s+/g, ' ');
  const named = (config.cases?.list ?? []).filter(c => typeof c.patient === 'string' && c.patient !== '' && painted.includes(c.patient));
  if (named.length > 1) { faults.push('a card\'s painted words hold the patient of exactly one entry of config cases.list: these hold ' + named.length + ' (' + named.map(c => c.patient).join(', ') + ')'); return out(null); }
  if (!named.length) return out('claims card and names no case');
  const entry = named[0], screen = (config.screens ?? []).find(s => s.code === entry.opensOn);
  if (!screen || typeof screen.pattern !== 'string' || typeof config.routes?.app !== 'string') return out('the config holds no screen ' + entry.opensOn + ' for the entry ' + entry.slug + ' to open on, so the card\'s address is not measured');
  const want = config.routes.app + screen.pattern.split('{case}').join(entry.slug);
  if (linked && e.card.path !== want) faults.push('a card\'s address is its entry\'s own: the path is ' + e.card.path + ' and the entry\'s (' + entry.patient + ', ' + entry.slug + ', opens on ' + entry.opensOn + ') is ' + want);
  return out(null, faults.length ? null : {element: e.desc, i: e.i, case: entry.slug, patient: entry.patient, opensOn: entry.opensOn, path: e.card.path});
}
export function measure(census, tuple, config = null) {
  const [vw, vh] = census.viewport, byIndex = new Map(census.elements.map(e => [e.i, e]));
  const visible = census.elements.filter(e => e.visible);
  const holds = new Set(); // every element index that holds painted text or a control
  for (const r of census.runs) for (const a of r.ancestors) holds.add(a);
  for (const e of visible) if (e.target) { holds.add(e.i); for (const a of e.ancestors) holds.add(a); }
  // A measured surface: an element that paints something of its own (fill, picture, blur, border or shadow),
  // holds text or a control, is not itself a control or part of one, and is not the page's own ground.
  const surfaces = visible.filter(e => Object.values(e.paint).some(Boolean) && holds.has(e.i) && !e.target && !e.inTarget &&
    !['canvas', 'main'].includes(e.tag) && area(e.visible) < 0.9 * vw * vh);
  const marks = visible.filter(e => e.role !== null);
  const room = roomPaint(census, surfaces);
  const unmarkedSurfaces = surfaces.filter(e => e.markedBy < 0 && !room.includes(e)), unmarkedText = census.runs.filter(r => r.markedBy < 0);
  const host = census.host, centre = host ? [host.rect[0] + host.rect[2] / 2, host.rect[1] + host.rect[3] / 2] : null;
  const top = marks.filter(e => e.role === 'chrome' && e.visible[1] <= 1), topBottom = top.length ? Math.max(...top.map(e => e.visible[1] + e.visible[3])) : null;
  const roleFaults = [], unverified = [], bottomLine = [], cards = [];
  for (const e of marks) {
    // Each fault names the kind of clause it belongs to: panel, line (chrome and chips), hairline, or unknown.
    const kind = PANEL.includes(e.role) || e.role === 'popover' || e.role === 'card' ? 'panel' : e.role === 'chrome' || e.role === 'chip' || e.role === 'notice' ? 'line' : e.role === 'hairline' ? 'hairline' : e.role === 'stage' ? 'stage' : 'unknown';
    const b = e.visible, say = why => roleFaults.push({element: e.desc, i: e.i, role: e.role, kind, why, box: b});
    const overCentre = () => centre && b[0] <= centre[0] && centre[0] <= b[0] + b[2] && b[1] <= centre[1] && centre[1] <= b[1] + b[3];
    if (!ROLES.includes(e.role)) { say('unknown role'); continue; }
    if (e.role === 'stage') continue; // a role of its own kind: nothing is asked of it here (its conditions S1 to S5 are not built)
    if (e.role === 'chrome') {
      if (!flat(e)) say('chrome is turned or tilted');
      let atBottom = b[1] + b[3] >= vh - 1 || e.rect[1] + e.rect[3] + census.scroll[1] >= census.document[1] - 1;
      const atTop = b[1] <= 1;
      // Below the medium breakpoint the bottom line does not stand on the window's bottom edge. Lead's ruling c (4 December 2026,
      // 7:02 PM MT): "Below 1024 the sheet's bottom is on the window's bottom edge and the bottom line stands directly above the
      // sheet's resting top: its bottom edge 8 to 16 px above it (built: 12). Judge it at rest. Print as provisional, the lead's numbers".
      // The range is SHEET_LINE_GAP_PX, which the lead widened three minutes later.
      if (tuple.band === 'sheets' && !atTop && !e.ancestors.some(a => top.some(t => t.i === a)) && (holds.has(e.i) || Math.max(e.rect[2], e.rect[3]) > CHROME_MARK_MAX_PX || e.pointerEvents !== 'none')) {
        const sheet = marks.filter(p => PANEL.includes(p.role) && Math.abs(p.visible[1] + p.visible[3] - vh) <= 1).sort((x, y) => x.rect[1] - y.rect[1])[0];
        const gap = sheet ? sheet.rect[1] - (e.rect[1] + e.rect[3]) : null;
        if (atBottom) say('bottom line stands on the window\'s bottom edge below the medium breakpoint; it is ruled to stand above the sheet\'s resting top');
        else if (gap === null) say('bottom line below the medium breakpoint with no sheet on the window\'s bottom edge to stand above');
        else if (gap < SHEET_LINE_GAP_PX[0] - 0.5 || gap > SHEET_LINE_GAP_PX[1] + 0.5) say('bottom line\'s bottom edge is ' + (Math.round(gap * 10) / 10) + ' px above the sheet\'s resting top; ' + SHEET_LINE_GAP_PX.join(' to ') + ' px is ruled (provisional, the lead\'s numbers)');
        atBottom = true;
      }
      // The bottom line, for the edges compared across screens: chrome that stands as a bottom line and is no part of the top line.
      if (atBottom && !atTop && !e.ancestors.some(a => top.some(t => t.i === a))) bottomLine.push(e);
      if (atTop === atBottom) {
        // Not a line. The one other shape: a small mark with no text and no control that the pointer passes through.
        const mark = !holds.has(e.i) && e.pointerEvents === 'none' && Math.max(e.rect[2], e.rect[3]) <= CHROME_MARK_MAX_PX;
        if (mark) unverified.push({element: e.desc, i: e.i, role: 'chrome', why: 'a small mark claimed as chrome; the size ceiling of ' + CHROME_MARK_MAX_PX + ' px is proposed, not ruled'});
        else say('chrome is neither one line at the top or bottom nor a small textless mark the pointer passes through');
      }
      if (centre && b[0] <= centre[0] && centre[0] <= b[0] + b[2] && b[1] <= centre[1] && centre[1] <= b[1] + b[3]) say('chrome covers the centre of the heart stage');
    }
    if (e.role === 'chip') {
      if (!flat(e)) say('chip is turned or tilted');
      if (topBottom === null) say('chip without a top line to sit under');
      else if (b[1] < topBottom - 1) say('chip is not under the top line');
      if (b[0] < vw / 2) say('chip is not under the right end of the top line');
    }
    // The "Demo data" notice. Lead's ruling (4 December 2026, 7:02 PM MT): "'Demo data' is not a chip at any size ... Its rule:
    // whole in the first view on every screen at four sizes, never turned, never covered, inside the top line from 1024 px."
    if (e.role === 'notice') {
      if (!flat(e)) say('notice is turned or tilted');
      const r = e.rect, whole = Math.abs(b[0] - r[0]) <= 0.5 && Math.abs(b[1] - r[1]) <= 0.5 && Math.abs(b[2] - r[2]) <= 0.5 && Math.abs(b[3] - r[3]) <= 0.5;
      if (!whole) say('notice is not whole in the first view: ' + b.map(n => Math.round(n * 10) / 10).join(',') + ' in view of its box ' + r.map(n => Math.round(n * 10) / 10).join(','));
      const covered = (e.reachedAt ?? []).filter(x => !x.reached);
      if (!e.reachedAt) say('notice was not probed for cover'); else if (covered.length) say('notice is covered at ' + covered.length + ' of ' + e.reachedAt.length + ' points, first by ' + covered[0].by);
      if (tuple.band !== 'sheets') {
        const line = top.length ? [Math.min(...top.map(t => t.visible[0])), Math.min(...top.map(t => t.visible[1])), Math.max(...top.map(t => t.visible[0] + t.visible[2])), Math.max(...top.map(t => t.visible[1] + t.visible[3]))] : null;
        if (!line) say('notice without a top line to stand in');
        else if (r[0] < line[0] - 1 || r[1] < line[1] - 1 || r[0] + r[2] > line[2] + 1 || r[1] + r[3] > line[3] + 1) say('notice is not inside the top line (' + line.map(n => Math.round(n * 10) / 10).join(',') + ' left, top, right, bottom)');
      }
    }
    if (PANEL.includes(e.role)) {
      if (tuple.band === 'sheets') {
        if (!flat(e)) say('panel below the medium breakpoint is not flat');
        if (Math.abs(b[1] + b[3] - vh) > 1) say('panel below the medium breakpoint does not rise from the bottom edge');
      } else if (e.role === 'sheet') say('sheet at or above the medium breakpoint');
      else if (tuple.band === 'wide' && centre && !(b[0] + b[2] <= centre[0] || b[0] >= centre[0])) say('panel is not wholly in the left or the right wing');
    }
    if (e.role === 'popover') {
      if (!flat(e)) say('popover is turned or tilted');
      if (overCentre()) say('popover covers the centre of the heart stage');
      unverified.push({element: e.desc, i: e.i, role: 'popover', why: 'a popover is open on arrival; the judge has not seen it opened from a chip or the top line and closed again (event visit, slice 2)'});
    }
    if (e.role === 'hairline') {
      const h = e.hairline ?? {}, own = Object.entries(e.paint).filter(x => x[1]).map(x => x[0]);
      if (!['line', 'dot', 'label'].includes(h.part)) say('unknown hairline part ' + h.part);
      if (!h.inLayer) say('hairline part outside the hairline layer');
      if (h.alsoLayoutRole !== null && h.alsoLayoutRole !== undefined) say('hairline part also claims layout role ' + h.alsoLayoutRole);
      if (!h.id) say('hairline part without a hairline id');
      // A label is words on nothing: a fill, picture, blur, border or shadow of its own makes it a surface, which must be a panel, card, chip or popover.
      if (h.part === 'label' && own.length) say('hairline label measures as a surface (' + own.join(', ') + ')');
      if (h.part !== 'label' && holds.has(e.i)) say('hairline ' + h.part + ' holds text or a control');
    }
    if (e.role === 'card') { const c = cardOf(census, e, config);
      for (const why of c.faults) say(why);
      if (c.waits !== null) unverified.push({element: e.desc, i: e.i, role: 'card', why: c.waits});
      if (c.card) cards.push(c.card); }
  }
  // One notice on every screen at every size, in view. A notice that is marked and lies wholly out of view is not among the marks above.
  const notices = census.elements.filter(e => e.role === 'notice');
  if (notices.length !== 1) roleFaults.push({element: notices.length ? notices[1].desc : 'no element', i: notices.length ? notices[1].i : -1, role: 'notice', kind: 'line', box: null,
    why: notices.length ? notices.length + ' elements are marked notice; one is ruled' : 'is marked notice: the "Demo data" notice is not marked on this screen (lead\'s ruling of 4 December 2026, 7:02 PM MT: whole in the first view on every screen at four sizes)'});
  else if (!notices[0].visible) roleFaults.push({element: notices[0].desc, i: notices[0].i, role: 'notice', kind: 'line', box: null, why: 'notice has no part in view on arrival'});
  // Containment on arrival: every measured surface and every marked element whole inside the window.
  // "Cut by the window" is read from what the element's clipping ancestors let through of its own box, so a surface that lies
  // out of view inside a scrolling box is not called cut by the window; "cut by a clipping box" from what is left of it in view.
  // The window-edge ruling (lead, 5 December 2026, 1:16 AM MT): "Where a scrolling box's edge lies on the window's edge (within half a
  // pixel), the scrolling box is the cutter; what it holds is judged at the stops; a row out of view inside it is not cut by the
  // window. A box that cannot scroll, and anything cut by the window outside every scrolling box, fail as before." The census lists
  // such a box among the element's clipping boxes (census.mjs, clip), so pastWindow reads nothing past the window for what it holds.
  // (Until then a sheet's own scrolling body that ended on the window's bottom edge was not listed, because it took nothing off what
  // the window had already taken, and every row below the fold inside it was printed as cut by the window.)
  // (Until 4 December 2026, 6:50 PM MT the window was read against the element's own box: TW-4 at 1280 x 800 on 5f8f38c was
  // then printed as "cut by the window by 124.4 px" for a figure that lay wholly inside a scrolling box, out of view.)
  // Only the outermost cut element of a nest is listed. The page's own ground (90 percent of the window or more) is not a surface.
  const painted = e => Object.values(e.paint).some(Boolean);
  // The stage is the room, not a surface: the window and a clipping box above it may cut its box (lead, 5 December 2026, 2:57 AM MT, provisional).
  const candidates = census.elements.filter(e => !['canvas', 'main'].includes(e.tag) && e.role !== 'stage' && !e.target && !e.inTarget && area(e.rect) < 0.9 * vw * vh &&
    (e.role !== null || (painted(e) && (holds.has(e.i) || (!e.visible && area(e.rect) >= 44 * 44)))));
  const cutOf = e => {
    const r = e.rect, win = pastWindow(r, e.clippedBy, vw, vh);
    if (win.some(x => x > 0.5)) return {by: 'window', px: win};
    // A clipping box that can scroll may bring the surface into view; one that cannot, never will.
    const can = !!e.clippedBy?.length && e.clippedBy.every(c => c.scrolls), by = can ? 'scrolling box' : 'fixed clipping box';
    const v = e.visible; if (!v) return {by, px: [r[2], r[3], r[2], r[3]], boxes: e.clippedBy ?? []};
    const clip = [v[0] - r[0], v[1] - r[1], r[0] + r[2] - v[0] - v[2], r[1] + r[3] - v[1] - v[3]];
    return clip.some(x => x > 0.5) ? {by, px: clip, boxes: e.clippedBy ?? []} : null;
  };
  const cutAll = new Map(candidates.map(e => [e.i, cutOf(e)]).filter(x => x[1]));
  const cut = candidates.filter(e => cutAll.has(e.i) && !e.ancestors.some(a => cutAll.has(a))).map(e => ({element: e.desc, i: e.i, role: e.role, box: e.rect, by: cutAll.get(e.i).by,
    cutPxLeftTopRightBottom: cutAll.get(e.i).px.map(x => Math.round(x * 10) / 10), whollyOutside: !e.visible,
    ...(cutAll.get(e.i).boxes ? {clippingBoxes: cutAll.get(e.i).boxes.map(c => c.desc + (c.scrolls ? ' (scrolls)' : ' (cannot scroll)'))} : {})}));
  // Lead's ruling (4 December 2026, 7:02 PM MT): "A figure, picture, chart or control must be seen whole: taller or wider
  // than its scrolling box is FAILED, worded 'cannot be seen whole in its box'. Running text and lists of rows pass when
  // every part can be reached by scrolling." The judge reads the kind from the element: figure, img, picture, svg, canvas
  // or video, or a control (a touch target). The scrolling box is taken at its outer edges, which is the generous reading:
  // an element larger than that can be whole in no position. Only the outermost such element of a nest is listed.
  // Both are taken as laid out where the page gives that, so a turned panel, whose boxes on screen are stretched by the turn, is read true.
  const tooBigIn = e => { for (const c of e.clippedBy ?? []) { if (!c.scrolls || !c.box) continue;
    const both = e.laid && c.laid, mine = both ? e.laid : [e.rect[2], e.rect[3]], its = both ? c.laid : [c.box[2] - c.box[0], c.box[3] - c.box[1]], over = [c.clips[0] ? mine[0] - its[0] : 0, c.clips[1] ? mine[1] - its[1] : 0];
    if (over[0] > 0.5 || over[1] > 0.5) return {box: c.desc, size: mine.map(n => Math.round(n * 10) / 10), boxSize: its.map(n => Math.round(n * 10) / 10), overPx: over.map(n => Math.round(Math.max(0, n) * 10) / 10), measured: both ? 'as laid out' : 'as on screen'}; } return null; };
  const tooBigAll = new Map(census.elements.filter(e => e.tag !== 'main' && wholeKind(e)).map(e => [e.i, tooBigIn(e)]).filter(x => x[1]));
  const tooBig = census.elements.filter(e => tooBigAll.has(e.i) && !e.ancestors.some(a => tooBigAll.has(a))).map(e => ({element: e.desc, i: e.i, kind: e.target ? 'control' : e.tag, ...tooBigAll.get(e.i)}));
  const containment = {window: [vw, vh], document: census.document, scroll: census.scroll, cannotBeSeenWhole: tooBig, pageLongerThanWindowPx: [Math.max(0, census.document[0] - vw), Math.max(0, census.document[1] - vh)],
    surfacesChecked: candidates.length, cutByWindow: cut.filter(c => c.by === 'window'), cutByFixedBox: cut.filter(c => c.by === 'fixed clipping box'), cutByScrollingBox: cut.filter(c => c.by === 'scrolling box'),
    boxes: candidates.filter(e => !e.ancestors.some(a => candidates.some(c => c.i === a))).slice(0, 24).map(e => ({element: e.desc, role: e.role, box: e.rect.map(n => Math.round(n * 10) / 10)}))};
  // The content edges of the top and the bottom line: the leftmost and the rightmost edge of the words, controls and marked
  // elements that stand inside the line's chrome element(s). The line's own box is not content.
  const edgesOf = line => { if (!line.length) return null; const ids = new Set(line.map(e => e.i)), inside = x => x.ancestors.some(a => ids.has(a));
    const boxes = [...census.elements.filter(e => (e.target || e.role !== null) && e.visible && inside(e)).map(e => [e.rect, e.desc]), ...census.runs.filter(r => inside(r)).map(r => [r.rect, '"' + r.text.slice(0, 30) + '"'])].filter(x => x[0] && x[0][2] > 0 && x[0][3] > 0);
    if (!boxes.length) return null; const l = boxes.reduce((p, q) => q[0][0] < p[0][0] ? q : p), r = boxes.reduce((p, q) => q[0][0] + q[0][2] > p[0][0] + p[0][2] ? q : p);
    const words = census.runs.filter(r => inside(r) && r.rect && r.rect[2] > 0).map(r => r.rect), r1 = n => Math.round(n * 10) / 10;
    return {left: r1(l[0][0]), right: r1(r[0][0] + r[0][2]), leftmost: l[1], rightmost: r[1], of: boxes.length,
      lettersLeft: words.length ? r1(Math.min(...words.map(w => w[0]))) : null, lettersRight: words.length ? r1(Math.max(...words.map(w => w[0] + w[2]))) : null}; };
  const lineEdges = {top: edgesOf(top), bottom: edgesOf(bottomLine)};
  // Lead's ruling 6 (i) (4 December 2026, 7:05 PM MT): "K1 as measured by the visitor (1672 wide): the top line's ink starts at 40 px
  // (.0239 W); it ends at 1644 px (.9833 W) with the Demo data pill's rim, 1628 px (.9737 W) for letters alone. The left panel's outer
  // rim starts at 73 px (.0437 W); the right panel's ends at 1615 px (.9659 W) ... Build (i) as a printed comparison at wide and medium,
  // built against these fractions, report only. I set pass and fail after one reading." So this is printed and judges nothing.
  const k1 = (() => {
    if (tuple.band === 'sheets' || !lineEdges.top) return null;
    const ps = marks.filter(e => PANEL.includes(e.role)), f = n => n === null ? null : Math.round(n / vw * 10000) / 10000, r1 = n => n === null ? null : Math.round(n * 10) / 10;
    const got = {topLineLeft: lineEdges.top.left, topLineRight: lineEdges.top.right, topLineLettersRight: lineEdges.top.lettersRight,
      leftPanelOuterRim: ps.length ? Math.min(...ps.map(e => e.rect[0])) : null, rightPanelOuterRim: ps.length ? Math.max(...ps.map(e => e.rect[0] + e.rect[2])) : null};
    const rows = {}; for (const [k, v] of Object.entries(got)) rows[k] = {measuredPx: r1(v), measuredShareOfWidth: f(v), k1ShareOfWidth: K1_SHARES[k], k1AtThisWidthPx: r1(K1_SHARES[k] * vw), differencePx: v === null ? null : r1(v - K1_SHARES[k] * vw)};
    return {reportOnly: true, judges: 'nothing; the lead sets pass and fail after one reading', source: 'the lead, 4 December 2026, 7:05 PM MT: K1 as measured by the visitor, 1672 px wide (STATED, not measured by the judge)', rows};
  })();
  const role = r => marks.filter(e => e.role === r);
  const complete = !unmarkedSurfaces.length && !unmarkedText.length;
  return {vw, vh, byIndex, surfaces, marks, role, containment, unmarkedSurfaces, unmarkedText, roleFaults, unverified, cards, complete, centre, topBottom, lineEdges, k1, room,
    panels: marks.filter(e => PANEL.includes(e.role)),
    glassRuns: census.runs.filter(r => r.markedBy >= 0 && PANEL.includes(byIndex.get(r.markedBy)?.role)),
    brief: {surfaces: surfaces.length, marked: marks.length, unmarkedSurfaces: unmarkedSurfaces.slice(0, 12).map(e => ({element: e.desc, box: e.visible})),
      unmarkedSurfaceCount: unmarkedSurfaces.length, unmarkedTextCount: unmarkedText.length, unmarkedText: unmarkedText.slice(0, 6).map(r => r.text.slice(0, 40)),
      ...(room.length ? {roomPaint: room.map(roomRow), roomPaintCount: room.length} : {}), roleFaults: roleFaults.slice(0, 12), roleFaultCount: roleFaults.length, unverified: unverified.length, ...(role('card').length ? {cards: {measuredAsCards: cards, notRead: CARD_NOT_READ}} : {}),
      counts: Object.fromEntries(ROLES.map(r => [r, role(r).length]))}};
}

// One sentence for a screen: how many elements were let off as following time, each by name. Zero is said as zero.
// The edge ruling: "the judge prints both numbers". How far the character boxes stood over a scrolling box's edge, and how far the
// font's box exceeds its line; then how clear the ink lay. Nothing is said where no row stood so.
export function overEdgeSentence(rows) {
  if (!rows.length) return '';
  const most = key => Math.max(...rows.map(r => r[key]));
  return '; ' + rows.length + ' node(s) held whole though a character box stood over a scrolling box\'s edge: over by ' + most('boxOverEdgePx') + ' px or less, the font\'s box exceeding its line by ' + most('fontOverLinePx') + ' px or less (' + most('allowedPx') + ' px on a side), ink clear of the edge by ' + Math.min(...rows.map(r => r.inkClearPx)) + ' px or more';
}
export function followsTimeSentence(layout) {
  const f = layout?.followsTime; if (!f) return 'elements let off as following time: not read';
  const names = v => f.named.filter(n => n.value === v).map(n => n.element).join(', ');
  return 'elements let off as following time: ' + (f.place + f.words) + (f.place + f.words ? ' (' + [f.place ? f.place + ' marked place: ' + names('place') : '', f.words ? f.words + ' marked words: ' + names('words') : ''].filter(Boolean).join('; ') + ')' : '') +
    (f.broken.length ? '; marked but not let off: ' + f.broken.length + ' (' + f.broken.map(b => b.element + ', marked ' + b.value + ': ' + b.condition).join(' | ').slice(0, 600) + ')' : '') + (f.notRead ? '; ' + f.notRead : '');
}

// Words written in capitals pass only if the config itself writes them so.
// Every word capitalised: counted only from CASE_RULE.words words of CASE_RULE.letters letters or more. The two numbers have no kit
// source; the lead accepted them as provisional (4 December 2026, 8:18 PM MT) and a failure that rests on them says so.
export const CASE_RULE = {words: 3, letters: 4};
const EVERY_WORD = 'every word capitalised (provisional: counted from ' + CASE_RULE.words + ' words of ' + CASE_RULE.letters + ' letters or more)';
export function caseFaults(text, configText) {
  const out = [], words = text.match(/[A-Za-z][A-Za-z'’-]*/g) ?? [];
  for (const w of words) if (w.length >= 2 && w === w.toUpperCase() && !new RegExp('(^|[^A-Za-z])' + w.replace(/[-]/g, '\\$&') + '($|[^A-Za-z])').test(configText)) out.push(w);
  const long = words.filter(w => w.length >= CASE_RULE.letters);
  if (long.length >= CASE_RULE.words && long.every(w => w[0] !== w[0].toLowerCase()) && !configText.includes(text)) out.push(EVERY_WORD + ': ' + text.slice(0, 40));
  return out;
}
// The case part of a failed text clause: how many nodes, and how many of them fail only by the provisional numbers.
export function caseSentence(badCase) {
  const only = badCase.filter(b => String(b.why).startsWith(EVERY_WORD)).length;
  return badCase.length + ' not in sentence case' + (only ? ' (' + only + ' of them only by the rule "every word capitalised", whose numbers ' + CASE_RULE.words + ' words and ' + CASE_RULE.letters + ' letters are provisional)' : '');
}

// application-runs, from what was found on arrival and the two beating checks: what was found on arrival stands first; a
// failed beat fails the clause, an unproven one leaves it unproven. Where a beating check failed by its visit's load fault the
// clause reads failed whichever speaks, and the observation is marked with that fault's words: a load fault needs no rest to
// be a fault, so a visit that holds no look of the rest reader does not turn it unproven (lead, 5 December 2026, 11:58 AM MT;
// tree.mjs, applyVoid).
export function runsWithBeats(arrival, beats, facts) {
  const worst = beats.find(b => b.result === 'failed') ?? beats.find(b => b.result === 'unproven') ?? null, fault = beats.find(b => b.byLoadFault);
  const o = arrival.result === 'failed' || !worst ? (worst || arrival.result !== 'satisfied' ? arrival : {...arrival, reason: arrival.reason + '; ' + beats.map(b => b.why).join('; ')})
    : worst.result === 'failed' ? obs('smallerScreens', 'application-runs', 'failed', worst.why, facts)
    : arrival.result === 'unproven' ? arrival
    : obs('smallerScreens', 'application-runs', 'unproven', 'on arrival nothing is cut; ' + worst.why, facts);
  return fault ? {...o, facts: {...o.facts, byLoadFault: fault.why}} : o;
}

// THE MARK FOUND DOWN UNDER THE READING. The visit reads its census only after the wait before the reading has ended with the
// mark standing (visit.mjs, beforeReading; the record keeps it as load.tree.quiet.markStands). A census that then finds the
// mark down was read on a page that changed under the reading: no load fault, and never a pass. The fall is a counted change
// after the reading began, so the view is void and every clause unproven (tree.mjs, voidOf); should a record ever show no void,
// every clause still reads unproven here, by this sentence. The judge does not look again, so a mark that never comes back
// reads the same as one that was down for a moment; the rule that would tell them apart is not built (README, the room's list).
export const MARK_FELL = 'the ready mark stood when the reading began and was found down when the page was read; whether it came back was not looked at';
const markDown = census => !census.host || census.host.data.heartReady !== 'true';
const markStood = visit => visit?.load?.tree?.quiet?.markStands === true;
export const markFell = (visit, census) => !!census && markDown(census) && markStood(visit);
// What every clause says on such a page (lead, 5 December 2026, 5:24 PM MT: "in the guard's case every clause is read as a void
// would read it, by the mark's sentence ...: nothing satisfied, nothing failed except by a load fault of another kind"): unproven
// by the sentence, whatever the census of that moment made of it. As under a void (tree.mjs, applyVoid), a cell that is not
// applicable stays so, and a clause that failed by a load fault of another kind (a page error, a bad response) stays failed.
// A clause already turned is not turned again: disk.mjs asks once more after the registered readings have spoken (lastWord).
export const underAFall = observations => observations.map(o => o.result === 'not-applicable' || o.facts?.markFell || (o.result === 'failed' && o.facts?.byLoadFault) ? o
  : {...o, result: 'unproven', reason: MARK_FELL + '. Read from the page as it was then, the clause said ' + o.result + ': ' + o.reason, facts: {...(o.facts ?? {}), markFell: {said: o.result}}});
const loadFaults = (visit, tuple, census) => {
  const l = visit.load, f = [...visit.faults];
  if (l.http !== 200) f.push('HTTP status ' + l.http);
  if (l.finalPath !== null && l.finalPath !== (l.askedPath ?? tuple.path)) f.push('address changed to ' + l.finalPath);
  if (l.pageErrors.length) f.push(l.pageErrors.length + ' page error(s): ' + l.pageErrors[0]);
  if (l.consoleErrors.length) f.push(l.consoleErrors.length + ' console error(s): ' + l.consoleErrors[0]);
  if (l.failedRequests.length) f.push('failed request: ' + l.failedRequests[0]);
  if (l.badResponses.length) f.push('response ' + l.badResponses[0].join(' '));
  if (l.outsideRequests.length) f.push('request to an outside address: ' + l.outsideRequests[0]);
  if (census) {
    const mains = census.elements.filter(e => e.tag === 'main' && e.screen !== null && e.screen !== undefined);
    if (mains.length !== 1 || mains[0].screen !== tuple.screen) f.push('the page does not show exactly one screen ' + tuple.screen);
    if (census.viewport[0] !== tuple.width || census.viewport[1] !== tuple.height) f.push('viewport is ' + census.viewport.join('x'));
    if (census.devicePixelRatio !== 1) f.push('device pixel ratio ' + census.devicePixelRatio);
    // The ready mark at the census (lead, 5 December 2026, 4:28 and 4:40 PM MT: "the same page gets the same word whenever the
    // census lands ... A mark that was seen up and is later found down is the changed-page case"). A mark found down is a load
    // fault only where the record does not say that it stood when the reading began; where it does, see markFell.
    if (markDown(census) && !markStood(visit)) f.push('heart not ready');
    const canvas = census.host && census.elements.find(e => e.tag === 'canvas' && e.ancestors.includes(census.host.i));
    if (!canvas || !(canvas.canvas.backing[0] > 0 && canvas.canvas.backing[1] > 0) || !canvas.visible) f.push('no visible heart canvas');
  }
  return f;
};

// Lead (4 December 2026, about 4:45 PM MT), (b): a cut by a clipping box is allowed "only if that box is its own panel's or
// sheet's scrolling box ... On arrival the panel's heading and its first row must be whole." Read from the still page, where the
// judge scrolls: every scrolling box that cuts or hides a surface or a text node on arrival; whose it is; and whether that
// panel's heading (its first text inside h1 to h6 or role heading) and the box's first text that is no heading are whole.
function scrollOwners(still, byIndex, cutSurfaces) {
  const out = {rows: [], faults: [], open: []}, census = still?.census, ink = still?.ink;
  if (!census?.scrollers) return out;
  const el = new Map(census.elements.map(e => [e.i, e])), used = new Set();
  for (const x of cutSurfaces) for (const b of byIndex.get(x.i)?.clippedBy ?? []) if (b.scrolls) used.add(b.i);
  for (const r of census.runs) for (const b of r.clippedBy ?? []) if (b.scrolls) used.add(b.i);
  for (const o of census.outOfView) if (o.by === 'scrolling box') { const b = census.scrollers.find(s => o.ancestors?.includes(s.i)); if (b) used.add(b.i); }
  // The edge ruling (see ink.mjs): a row whose character boxes stand over its scrolling box's edge by no more than the font's box
  // exceeds its line, with the ink whole inside, is whole. Read from the judge's own stop that stands where the box stood on arrival.
  const stops = still?.scrolled && !still.scrolled.error ? still.scrolled.boxes : [];
  const atEdge = r => { const b = stops.find(b => r.ancestors?.includes(b.i)), st = b?.arrival?.get(r.order) ?? ''; return st.length && st.length === (r.chars?.length ?? -1) ? (/^[ik]+$/.test(st) ? 'whole' : /^[ikuw]+$/.test(st) ? 'not read' : 'cut') : 'cut'; };
  const texts = [...census.runs.map((r, n) => { const plain = !!ink && !!ink[n] && ink[n].cut === 0 && ink[n].clipped === 0, edge = plain || !ink ? null : atEdge(r);
    return {...r, whole: plain || edge === 'whole', byInkAtEdge: edge === 'whole', notRead: edge === 'not read', said: '"' + r.text.slice(0, 40) + '"'}; }), ...census.outOfView.map(o => ({...o, whole: false, said: '"' + o.text.slice(0, 40) + '" (no part in view)'}))]
    .filter(t => Number.isInteger(t.order)).sort((a, b) => a.order - b.order);
  for (const s of census.scrollers.filter(s => used.has(s.i))) {
    const owner = el.get(s.markedBy) ?? null, ownPanel = !!owner && (PANEL.includes(owner.role) || owner.role === 'popover');
    const heading = owner ? texts.find(t => t.heading && t.ancestors?.includes(owner.i)) ?? null : null, first = texts.find(t => !t.heading && t.ancestors?.includes(s.i)) ?? null;
    const row = {box: s.desc, owner: owner ? owner.desc + ' (' + owner.role + ')' : null, itsOwnPanels: ownPanel, heading: heading ? {text: heading.said, whole: heading.whole, ...(heading.byInkAtEdge ? {by: 'its ink, whole inside the box\'s edge'} : {})} : null, firstRow: first ? {text: first.said, whole: first.whole, ...(first.byInkAtEdge ? {by: 'its ink, whole inside the box\'s edge'} : {})} : null};
    out.rows.push(row);
    if (!ownPanel) out.faults.push('the scrolling box ' + s.desc + ' cuts what it holds and is not a panel\'s or sheet\'s own (' + (owner ? 'it stands in ' + row.owner : 'it stands in no marked element') + ')');
    else {
      if (!ink) out.open.push('the ink of the still page was not read, so the heading and first row of ' + row.owner + ' are not judged');
      else { const notRead = ' stands over the edge of its scrolling box and the judge could not read its ink there (a character that is not a plain letter, digit or sign, or a page that changes without the text)';
        if (heading && !heading.whole) heading.notRead ? out.open.push('on arrival the heading ' + heading.said + ' of ' + row.owner + notRead) : out.faults.push('on arrival the heading ' + heading.said + ' of ' + row.owner + ' is not whole');
        if (first && !first.whole) first.notRead ? out.open.push('on arrival the first row ' + first.said + ' of the scrolling box ' + s.desc + notRead) : out.faults.push('on arrival the first row ' + first.said + ' of the scrolling box ' + s.desc + ' is not whole');
        if (!heading) out.open.push('the panel ' + row.owner + ' scrolls and no heading (h1 to h6 or role heading) was found in it to be whole on arrival'); }
    }
  }
  return out;
}

// stage/visible-heart-height-share (lead's order, 5 December 2026, 4:50 PM MT). kit/02-SUBJECT.md line 119: "Heart size: on Findings and
// Plan screens at wide size the heart's height on screen stays within `checks.heartFill.tolerance` of the share measured from `K1` at
// Phase 0 and written to `checks.heartFill.share`"; the config's own word of how the share was made: "Measure the heart's height in K1
// as a share of the picture's height." Both figures are the config's; none is made here. Where it is asked is the inventory's own rule
// (inventory.mjs: the wide band, group FI or PL), and the judge's own pages at the wide size, so that a browser holds it to pages.
// What is read: the height of the largest joined body of changed pixels in the still pictures (canvases shown, then hidden), as a
// share of the window's height. That body is the heart only where the page's readout gives the heart's box, says the frame is
// frozen, did not change between the pictures, and the body is that box within READOUT_PX (provisional); the readout is a claim
// and the pictures are what is measured. Anything short of that is unproven and says which. With no readout the heart and its
// reflection are split by brightness alone, which proves no split, so the heart's own height is not read.
// A marked stage does not hold this clause: the ruling that holds the centre clause (STAGE_NOT_BUILT) names the stage's
// conditions and the centre rules, and this share is of the window, not of the stage.
// THE WHOLE HEART (lead, 5 December 2026, 7:08 PM and 7:13 PM MT). The centre and the height read the heart from the two still
// pictures with every marked element hidden (still.whole; disk.mjs), not from the two with the marks shown, in which a panel over
// the heart cuts the drawn body short: "Then a disagreement means what it says." A record with no such pictures reads both clauses
// unproven: "NO FALLBACK ... One clause name, one way of reading it."
const NO_D_AND_E = 'this record holds no pictures d and e, so the whole heart is not read', WHOLE_READ = '; the body is read with every marked element but the stage hidden';
const noWhole = still => still?.error ? 'no picture of the still page with its canvases hidden: ' + still.error : NO_D_AND_E;
export const asksHeartHeight = ({screen, band}) => band === 'wide' && (/^(FI|PL)-/.test(screen) || screen === 'FX-1');
export function heartHeight({tuple, config, still}) {
  const clause = 'visible-heart-height-share', o = still?.whole ?? null, H = tuple.height, fill = config?.checks?.heartFill, facts = {address: still?.record?.load?.address ?? null, outline: o};
  const say = (result, reason, more = {}) => obs('stage', clause, result, reason, {...facts, ...more});
  const bad = !fill || typeof fill !== 'object' ? 'checks.heartFill' : !Number.isFinite(fill.share) ? 'checks.heartFill.share' : !Number.isFinite(fill.tolerance) ? 'checks.heartFill.tolerance'
    : !(fill.share > fill.tolerance && fill.tolerance >= 0 && fill.share + fill.tolerance <= 1) ? 'checks.heartFill' : null;
  if (bad) return say('unproven', 'the config gives no usable figure at ' + bad + ' (' + JSON.stringify(fill ?? null) + '), and no figure is invented');
  const {share, tolerance} = fill, lowest = share - tolerance, highest = share + tolerance;
  facts.heartFill = {share, tolerance, lowest, highest};
  if (!o) return say('unproven', noWhole(still));
  const big = o.drawn?.largest ?? null, said = still?.readout ?? null, q = said?.before ?? null, same = JSON.stringify(said?.before ?? null) === JSON.stringify(said?.after ?? null);
  if (!big) return say('failed', 'no pixel changed inside any canvas when the canvases were hidden, so no heart is drawn and its height on screen is 0.0000 of the window\'s ' + H + ' px, under the least allowed ' + lowest.toFixed(4) + ' (checks.heartFill.share ' + share + ' less checks.heartFill.tolerance ' + tolerance + ')', {heightPx: 0, heightShare: 0});
  if (!q) return say('unproven', 'no scene readout on this page, so the heart and its reflection are split by brightness alone, which proves no split, and the heart\'s own height is not read; the largest drawn body is ' + (big.box[3] - big.box[1]) + ' px high', {readout: null, largestDrawnBodyPx: big.box});
  const cross = q.error ? null : againstReadout({drawn: o.drawn, box: q.heart?.outline ?? null, width: tuple.width, height: H, tolerance: READOUT_PX});
  Object.assign(facts, {readout: said, readoutSameBeforeAndAfterThePictures: same, readoutAgainstPixels: cross, largestDrawnBodyPx: big.box});
  if (q.error) return say('unproven', 'the scene readout threw: ' + q.error);
  if (!same) return say('unproven', 'the scene readout changed between the first and the last still picture, so the pictures and the readout are not of one frame');
  if (q.frame?.frozen !== true) return say('unproven', 'the scene readout does not say the frame is frozen at the still address (frame.frozen is ' + JSON.stringify(q.frame?.frozen) + ')');
  if (!cross.agrees) return say('unproven', 'the scene readout and the pictures disagree by more than ' + readoutSays + ', so which drawn body is the heart is not shown and its height is not read: ' + cross.why);
  const px = big.box[3] - big.box[1], got = px / H, by = q.heart.outline[3] - q.heart.outline[1];
  const read = 'the heart\'s drawn body is ' + px + ' px high in the still picture, ' + got.toFixed(4) + ' of the window\'s ' + H + ' px', how = '; the body is the readout\'s heart box within ' + readoutSays + ' (the readout says ' + by.toFixed(1) + ' px high)' + WHOLE_READ;
  const more = {heightPx: px, heightShare: got, heartBoxPx: big.box, readoutHeightPx: by};
  return got < lowest ? say('failed', read + ', under the least allowed ' + lowest.toFixed(4) + ' (checks.heartFill.share ' + share + ' less checks.heartFill.tolerance ' + tolerance + ')' + how, more)
    : got > highest ? say('failed', read + ', over the most allowed ' + highest.toFixed(4) + ' (checks.heartFill.share ' + share + ' and checks.heartFill.tolerance ' + tolerance + ')' + how, more)
    : say('satisfied', read + ', within ' + lowest.toFixed(4) + ' to ' + highest.toFixed(4) + ' (checks.heartFill.share ' + share + ', checks.heartFill.tolerance ' + tolerance + ')' + how, more);
}

// PANELS OUTSIDE THE HEART'S OUTLINE (lead's order, 5 December 2026, 4:50 PM and 5:34 PM MT; panelZones/panels-outside-heart-outline).
// The limit: "Panels stand in two wings outside the heart's outline." The kit's framing check (kit/02-SUBJECT.md): "Nothing covers the
// heart: no panel, chip or line of text overlaps the heart's outline." The lead, 5:34 PM: "The sentence names that the shape is read
// from the picture because the page states the outline only as a box."
// Who is asked: every element in view that is marked main, supporting, sheet or popover (the judge's own panel kind less the card,
// which is ruled "one press and no panel"). Chips, cards, lines of text and hairlines are the next clause's and are not read here.
// What is read: the heart's shape and each panel's paint, both from the judge's own pictures (outline.mjs, coverOf; visit.mjs,
// hideMarked). The shape is the heart's only where the page's readout gives the heart's box, says the frame is frozen, did not change
// between the pictures, and the largest drawn body with the marks hidden is that box within READOUT_PX (provisional): the readout is
// a claim and the pictures are what is measured, as for the heart's height. Anything short of that is unproven and says which.
// One painted pixel on the shape is an overlap: the kit gives no figure for how much may overlap, and none is made here. The 8 levels
// are the stage's own figure for a changed pixel (outline.mjs, STAGE.differ); it has no kit source and is printed each time.
// A panel that holds the heart's host, or is it, is not hidden by the style and is not read: unproven, by name.
// The cover of the marks stands as for every clause of the panel kind (held, below): a role fault of the panel kind fails where the
// pictures show no overlap, and a surface outside every mark leaves it unproven. A marked stage does not hold this clause.
export const PANELS_READ = ['main', 'supporting', 'sheet', 'popover'];
// The heart's shape as the pictures give it, witnessed by the readout: {k, shape} with the words that say how it was read, or
// {unproven, more} with the reason it was not. clear and nothing: what the clause holds clear of the heart, in its own words.
// NO STAGE HEART (lead, 5 December 2026, 7:08 PM and 7:13 PM MT): "where the kit says no stage heart AND the run measures no drawn body
// in any canvas, it is not applicable, with both named in the words (the kit basis and what was measured) ... Where a body is drawn
// there, it is read as on any other view." Both conditions together, for both clauses that read the heart's shape; the kit's
// sentence is found in the kit at run time (basis). Neither alone does it: no picture is unproven on these views as on any other.
const NO_BODY = 'no pixel changed inside any canvas when the canvases were hidden with every marked element hidden as well';
function heartShape({tuple, still, facts, clear, nothing, basis = null}) {
  const k = still?.cover ?? null, none = noStageHeart[tuple.screen];
  if (!k) return {unproven: 'no picture of the still page with its marked elements hidden' + (still?.error ? ': ' + still.error : '')};
  if (!k.heart && none && basis) { const b = basis(none.file, none.sentence), kit = 'no stage heart on ' + tuple.screen + ' (' + b.file + ' line ' + b.line + ': "' + b.quote + '")';
    return none.approved ? {notApplicable: kit + '; measured in this run: ' + NO_BODY + ', so there is no heart\'s shape to hold ' + clear + ' clear of', basis: b, kit}
      : {unproven: 'would be not applicable (' + kit + '; measured in this run: ' + NO_BODY + '), but this rule is not approved yet', more: {proposedBasis: b}}; }
  if (!k.heart) return {unproven: NO_BODY + ', so no heart\'s shape is in the pictures to hold ' + clear + ' clear of'};
  const said = still?.readout ?? null, q = said?.before ?? null, same = JSON.stringify(said?.before ?? null) === JSON.stringify(said?.after ?? null);
  if (!q) return {unproven: 'no scene readout on this page, so which drawn body is the heart is not shown and ' + nothing + ' is held to it; the largest drawn body with the marked elements hidden is at ' + k.heart.box.join(',') + ' (left, top, right, bottom)', more: {readout: null}};
  const cross = q.error ? null : againstReadout({drawn: k.drawn, box: q.heart?.outline ?? null, width: tuple.width, height: tuple.height, tolerance: READOUT_PX});
  Object.assign(facts, {readout: said, readoutSameBeforeAndAfterThePictures: same, readoutAgainstPixels: cross});
  if (q.error) return {unproven: 'the scene readout threw: ' + q.error};
  if (!same) return {unproven: 'the scene readout changed between the first and the last still picture, so the pictures and the readout are not of one frame'};
  if (q.frame?.frozen !== true) return {unproven: 'the scene readout does not say the frame is frozen at the still address (frame.frozen is ' + JSON.stringify(q.frame?.frozen) + ')'};
  if (!cross.agrees) return {unproven: 'the scene readout and the pictures disagree by more than ' + readoutSays + ', so which drawn body is the heart is not shown and ' + nothing + ' is held to it: ' + cross.why};
  return {k, shape: 'the shape is read from the judge\'s pictures because the page states the heart\'s outline only as a box: a pixel is the heart\'s where the picture changed by ' + k.differ + ' levels of 255 or more when the canvases were hidden, every marked element but the stage hidden as well, and it is joined to the largest such body (' + k.heart.pixels + ' px, box ' + k.heart.box.join(',') +
    '), which is the readout\'s heart box within ' + readoutSays};
}
// What stands, of the pictures' reading and the cover of the marks (held): a failure of the pictures first, then a role fault, then
// what the pictures left unproven, then a surface outside every mark, then the pictures' satisfied.
// A failure by a role fault says so, names the fault and says what the pictures show (lead, 5 December 2026, 7:08 PM MT: "the
// sentence must say that it failed by the role fault, name the fault, and say the pictures show no overlap, so no reader takes it
// for paint on the heart"). what: the things the clause holds clear of the heart, in its own words.
// Where the clause would be not applicable (no stage heart), the cover of the marks stands first, as it does before every other
// not-applicable of the panel kind (the angles below the medium breakpoint): a role fault fails, a surface outside every mark
// leaves it unproven, and each says after its own words that there is no heart on this view.
const underTheMarks = (got, held, what) => { if (got.result === 'failed' || !held) return got;
  const facts = {...held.facts, ...got.facts, pictures: {result: got.result, reason: got.reason}};
  if (got.result === 'not-applicable') return {...held, facts, reason: (held.result === 'failed' ? 'failed by a role fault, not by paint on the heart: ' : '') + held.reason + '; there is no heart on this view to paint on: ' + got.reason};
  if (held.result === 'failed') return {...held, facts, reason: 'failed by a role fault, not by paint on the heart: ' + held.reason
    + (got.result === 'satisfied' ? '; the pictures show no ' + what + ' painting on the heart\'s shape' : '; whether a ' + what + ' paints on the heart\'s shape the pictures do not show: ' + got.reason)};
  return got.result === 'satisfied' ? {...held, facts} : got; };
export function panelsOutside({tuple, still, held = null, basis = null}) {
  const clause = 'panels-outside-heart-outline', facts = {address: still?.record?.load?.address ?? null, cover: still?.cover ?? null};
  const say = (result, reason, more = {}) => obs('panelZones', clause, result, reason, {...facts, ...more});
  const read = () => {
    const h = heartShape({tuple, still, facts, clear: 'a panel', nothing: 'no panel', basis});
    if (h.notApplicable) return obs('panelZones', clause, 'not-applicable', h.notApplicable, facts, h.basis);
    if (h.unproven) return say('unproven', h.unproven, h.more);
    const all = h.k.panels, over = all.filter(p => p.onHeartPixels > 0), unread = all.filter(p => !p.hidden), name = p => p.element + ' (' + p.role + ')';
    const how = '; ' + h.shape + '; a pixel is a panel\'s where the picture changed as much inside that panel\'s box when the marked elements were hidden; cards, chips, lines of text and hairlines are not read here';
    if (over.length) return say('failed', over.length + ' of the ' + all.length + ' panel(s) on this view paint' + (over.length === 1 ? 's' : '') + ' on the heart\'s shape: ' + over.map(p => name(p) + ' on ' + p.onHeartPixels + ' px, inside ' + p.onHeartBox.join(',')).join('; ') + ' (left, top, right, bottom)' + how, {panelsOnTheHeart: over});
    if (unread.length) return say('unproven', unread.length + ' of the ' + all.length + ' panel(s) on this view could not be hidden by the judge\'s style, because it holds the heart\'s own host or is that host, so its paint is not read: ' + name(unread[0]), {panelsNotRead: unread});
    return say('satisfied', (all.length ? 'none of the ' + all.length + ' panel(s) on this view paints a pixel on the heart\'s shape' : 'no element marked ' + PANELS_READ.slice(0, -1).join(', ') + ' or ' + PANELS_READ.at(-1) + ' is in view on this view, so none paints on the heart\'s shape') + how, {panelsOnTheHeart: []});
  };
  return underTheMarks(read(), held, 'panel');
}
// NOTHING COVERS THE HEART (lead's order, 5 December 2026, 4:50 PM MT, ruled 5:34 PM, 7:08 PM and 7:13 PM MT; panelZones/only-permitted-occluders).
// kit/02-SUBJECT.md: "Nothing covers the heart: no panel, chip or line of text overlaps the heart's outline. The cutting plane and the
// before-and-after divider are the only exceptions." The lead, 7:13 PM: "any marked element's paint on the heart's shape fails clause
// 3, whatever its role (panel, chip, card, chrome, popover, notice), and any line of text; except the two things the kit names, and
// except a hairline's line and dot". And 5:34 PM: "Hairlines and their dots, controls with no text, the pointer's ring and anything
// drawn inside the canvas are not read, and the sentence says so each time. A hairline's label is a line of text and is read. A line
// of text that lies over the outline fails and is named with its element".
// Read from the same pictures as the panels (panelsOutside, above; outline.mjs, coverOf). A marked element is where it paints inside
// its own box, so what a marked element inside it paints there is counted as its own too, and each is named. The element marked stage
// holds the heart, is not hidden by the judge's style and is not read. A line of text is where its ink is: inside the boxes of its
// characters, as far as they are in view, where the first picture differs from the picture with the text hidden; every text node of
// the census is asked, marked or not. One painted pixel on the shape fails; the kit gives no figure for how much may overlap and none
// is made. A line over pixels of the heart that differ between the first and the last picture is not read there: unproven.
// THE TWO THE KIT LETS COVER THE HEART. Nothing in the page tells the judge the cutting plane or the before-and-after divider, and
// nothing is added to the product to tell them (lead, 5:34 PM). So on the views where the kit puts them (basis.mjs, heartExceptions)
// the clause is unproven wherever a thing read paints on the heart, or the pictures leave it unproven as they would on any view, and
// says what they read (lead, 7:13 PM: "if nothing in the page tells it, those views read unproven for this clause and you name the
// views"). Where nothing read paints on the heart and the cover of the marks holds it is satisfied (lead, 8:15 PM: "The sentence
// says that nothing read paints on the heart, so the kit's exception was not called on, and that the page tells no cutting plane
// or divider. ... a view with no painter has nothing to excuse"). A role fault of the panel kind fails it as on any view.
export const NOT_OCCLUDERS = 'not read here: hairlines and their dots, controls with no text, the pointer\'s ring, anything drawn inside a canvas, and the element marked stage, which holds the heart';
const marksToHide = (census, pick) => {
  if (!census?.elements) return [];
  const host = census.host?.i ?? null, own = host === null ? null : census.elements.find(e => e.i === host), inside = host === null || own ? null : census.elements.find(e => (e.ancestors ?? []).includes(host));
  const above = own ? own.ancestors ?? [] : inside ? inside.ancestors.slice(inside.ancestors.indexOf(host) + 1) : [];
  return census.elements.filter(e => e.role && pick(e.role, e) && e.visible).map(e => ({i: e.i, element: e.desc, role: e.role + (e.role === 'hairline' && e.hairline?.part ? ' ' + e.hairline.part : ''), box: e.visible, hidden: !(e.i === host || above.includes(e.i))}));
};
export const panelsToHide = census => marksToHide(census, r => PANELS_READ.includes(r));
// Every other marked element in view, whatever its role, but the stage and a hairline's line and dot (lead, 5 December 2026, 8:15 PM
// MT: "the line and the dot excused; the label read as a marked element by its box paint; its words read as text as now"). A
// hairline part that is neither, or a hairline row that names no part, is not known to be a line or a dot and is read. A label is
// named "hairline label". A LIMIT: one style hides every hairline part at once, so the pixels of a line or a dot inside its own
// label's box count as the label's; it reads too much there, never too little.
export const HAIRLINE_PARTS_EXCUSED = ['line', 'dot'];
export const marksRead = census => marksToHide(census, (r, e) => !PANELS_READ.includes(r) && r !== 'stage' && !(r === 'hairline' && HAIRLINE_PARTS_EXCUSED.includes(e.hairline?.part)));
export function textsToRead(census) {
  return (census?.runs ?? []).map((run, n) => { const v = run.visible;
    return {run: n, element: run.parentDesc, words: String(run.text ?? '').slice(0, 60), boxes: !v || !run.chars ? [] : run.chars.map(([, x, y, w, h]) => { const l = Math.max(x, v[0]), t = Math.max(y, v[1]);
      return [l, t, Math.min(x + w, v[0] + v[2]) - l, Math.min(y + h, v[1] + v[3]) - t]; }).filter(b => b[2] > 0 && b[3] > 0)}; });
}
export function occluders({tuple, still, held = null, basis = null}) {
  const clause = 'only-permitted-occluders', facts = {address: still?.record?.load?.address ?? null, cover: still?.cover ?? null};
  const say = (result, reason, more = {}) => obs('panelZones', clause, result, reason, {...facts, ...more});
  const read = () => {
    const h = heartShape({tuple, still, facts, clear: 'a marked element or a line of text', nothing: 'nothing', basis});
    if (h.notApplicable) return obs('panelZones', clause, 'not-applicable', h.notApplicable, facts, h.basis);
    if (h.unproven) return say('unproven', h.unproven, h.more);
    const panels = h.k.panels ?? [], others = h.k.marks ?? [], texts = h.k.texts ?? [], marks = [...panels, ...others], name = p => p.element + ' (' + p.role + ')', words = x => x.element + ' ' + JSON.stringify(x.words);
    const over = [...panels.filter(p => p.onHeartPixels > 0).map(p => ({kind: 'panel', ...p, named: name(p)})), ...others.filter(p => p.onHeartPixels > 0).map(p => ({kind: 'marked element', ...p, named: name(p)})),
      ...texts.filter(x => x.onHeartPixels > 0).map(x => ({kind: 'line of text', ...x, named: words(x) + ' (line of text)'}))];
    const counted = panels.length + ' panel(s), ' + others.length + ' other marked element(s) and ' + texts.length + ' line(s) of text on this view';
    const how = '; every marked element is read, whatever its role, and every line of text (kit/02-SUBJECT.md: "Nothing covers the heart: no panel, chip or line of text overlaps the heart\'s outline"); ' + h.shape +
      '; a pixel is a marked element\'s where the picture changed as much inside its box when the marked elements were hidden, and a line of text\'s where it changed as much inside one of its characters\' boxes when the text was hidden; ' + NOT_OCCLUDERS;
    if (over.length) return say('failed', over.length + ' of the ' + counted + ' paint' + (over.length === 1 ? 's' : '') + ' on the heart\'s shape: ' + over.map(x => x.named + ' on ' + x.onHeartPixels + ' px, inside ' + x.onHeartBox.join(',')).join('; ') + ' (left, top, right, bottom)' + how,
      {onTheHeart: over.map(({named, ...x}) => x)});
    if (!h.k.texts) return say('unproven', 'no picture of the still page as shown, first and last, so no line of text is read against the heart\'s shape');
    const unread = marks.filter(p => !p.hidden), moving = texts.filter(x => x.movingOnHeartPixels > 0);
    if (unread.length) return say('unproven', unread.length + ' of the ' + panels.length + ' panel(s) and ' + others.length + ' other marked element(s) on this view could not be hidden by the judge\'s style, because it holds the heart\'s own host or is that host, so its paint is not read: ' + name(unread[0]), {notRead: unread});
    if (moving.length) return say('unproven', moving.length + ' of the ' + texts.length + ' line(s) of text on this view lie' + (moving.length === 1 ? 's' : '') + ' over pixels of the heart\'s shape that differ between the first and the last still picture, so ' + (moving.length === 1 ? 'its' : 'their') + ' ink there is not read: '
      + moving.map(x => words(x) + ' over ' + x.movingOnHeartPixels + ' such px').join('; '), {movingOnTheHeart: moving});
    return say('satisfied', 'none of the ' + counted + ' paints a pixel on the heart\'s shape' + how, {onTheHeart: []});
  };
  const excepted = got => { const x = heartExceptions[tuple.screen]; if (!x) return got;
    const b = basis(x.file, x.sentence), kit = 'the kit lets ' + x.thing + ' cover the heart and puts it on ' + tuple.screen + ' (' + b.file + ' line ' + b.line + ': "' + b.quote + '")';
    const facts = {...got.facts, pictures: {result: got.result, reason: got.reason}, exception: {screen: tuple.screen, thing: x.thing, basis: b}};
    // A view with no painter has nothing to excuse (lead, 8:15 PM MT). Only this one word of the pictures passes; the cover of the
    // marks is asked after it, in underTheMarks, as on every view.
    if (got.result === 'satisfied') return {...got, facts, reason: 'nothing read paints on the heart\'s shape, so the kit\'s exception was not called on (' + kit + '; the page tells the judge no cutting plane and no divider): ' + got.reason};
    return {...got, result: 'unproven', reason: kit + ', and nothing in the page tells the judge which element that is, so nothing read on the heart here is held against the clause; the pictures read '
      + got.result + ': ' + got.reason, facts}; };
  return underTheMarks(excepted(read()), held, 'marked element or line of text');
}

export function judgeTuple({tuple, config, configText, visit, census, probe, picture, basis, still = null, beat = null}) {
  const out = [], faults = loadFaults(visit, tuple, census);
  if (!picture || picture.width !== tuple.width || picture.height !== tuple.height) faults.push('picture missing or not ' + tuple.width + 'x' + tuple.height);
  if (census && !probe) faults.push('digit probe missing');
  const runFacts = {address: visit.load.address, http: visit.load.http, files: visit.files.map(f => f.name)};
  if (!census || faults.length) {
    out.push(obs('smallerScreens', 'application-runs', 'failed', faults.join('; ') || 'no census was saved', {...runFacts, byLoadFault: faults[0] ?? 'no census was saved'})); // marked for tree.mjs, applyVoid
    return {observations: out, faults: faults.length ? faults : ['no census was saved'], brief: null};
  }
  const m = measure(census, tuple, config), L = config.layout, cover = m.complete && !m.roleFaults.length;
  // application-runs also carries containment on arrival: the window is the screen, and a surface the window cuts is not shown.
  {
    const k = m.containment, w = [...k.cutByWindow, ...k.cutByFixedBox], c = k.cutByScrollingBox, long = k.pageLongerThanWindowPx, rest = census.rest ?? null;
    const say = x => x.element + ' by ' + x.cutPxLeftTopRightBottom.join(',') + ' px (left, top, right, bottom)' + (x.by === 'window' ? '' : ' in a ' + x.by), facts = {...runFacts, containment: k, rest};
    // Surfaces cut by a scrolling box on arrival: what the judge's own scrolling of that box showed (scroll.mjs).
    const boxes = still?.scrolled && !still.scrolled.error && still.layout?.equal ? still.scrolled.boxes : null, sc = {whole: [], lost: [], open: []};
    for (const x of c) { const e = m.byIndex.get(x.i), r = boxes ? elementAfterScroll(boxes, x.i, e?.ancestors ?? [], !!e && wholeKind(e))
        : {reading: 'unproven', why: !still?.scrolled ? 'the scrolling boxes were not scrolled in this run' : still.scrolled.error ? 'the scrolling record could not be read: ' + still.scrolled.error : 'the still address does not lay out as the plain one'};
      (r.reading === 'whole' ? sc.whole : r.reading === 'unproven' ? sc.open : sc.lost).push({element: x.element, kind: e && wholeKind(e) ? 'must be seen whole' : 'every part must be reached', reading: r.reading, why: r.why}); }
    // The scrolling boxes that cut or hide a surface or text on arrival: each must be its own panel's or sheet's, and on
    // arrival that panel's heading and the box's first row must be whole.
    const own = scrollOwners(still, m.byIndex, c);
    Object.assign(k, {afterScrolling: {boxesFound: still?.scrolled?.found ?? null, boxesScrolled: still?.scrolled?.boxes?.map(b => ({box: b.desc, stops: b.stops, stopsWanted: b.stopsWanted, endToEnd: b.complete, putBack: b.putBack, textNodes: b.texts.size, neverInView: b.neverInView.length})) ?? null,
      surfacesWhole: sc.whole, surfacesNotReached: sc.lost, surfacesUnproven: sc.open, boxesOnArrival: own.rows}});
    const arrival = (long[0] > 0 || long[1] > 0 ? obs('smallerScreens', 'application-runs', 'failed', 'loaded with no error, but the page is longer than the window by ' + long[1] + ' px and wider by ' + long[0] + ' px' + (w.length ? '; ' + w.length + ' surface(s) cut or outside: ' + w.slice(0, 3).map(say).join('; ') : ''), facts)
      : w.length ? obs('smallerScreens', 'application-runs', 'failed', 'loaded with no error, but on arrival ' + w.length + ' surface(s) are cut by the window, lie outside it, or are cut by a box that cannot scroll: ' + w.slice(0, 3).map(say).join('; '), facts)
      : k.cannotBeSeenWhole.length ? obs('smallerScreens', 'application-runs', 'failed', 'loaded with no error, but ' + k.cannotBeSeenWhole.length + ' figure(s), picture(s), chart(s) or control(s) cannot be seen whole in its box: ' + k.cannotBeSeenWhole.slice(0, 3).map(x => x.element + ' (' + x.size.join(' x ') + ' px) in the scrolling box ' + x.box + ' (' + x.boxSize.join(' x ') + ' px), over by ' + x.overPx.join(', ') + ' px (wide, tall)').join('; '), facts)
      : rest && !rest.settled ? obs('smallerScreens', 'application-runs', 'unproven', 'the page did not come to rest within ' + rest.limitMs + ' ms: ' + rest.running.filter(a => !a.endless).length + ' animation(s) with an end were still running at the census', facts)
      : sc.lost.length ? obs('smallerScreens', 'application-runs', 'failed', 'loaded with no error, but ' + sc.lost.length + ' surface(s) cut by a scrolling box cannot be brought into view by scrolling it: ' + sc.lost.slice(0, 3).map(x => x.element + ' (' + x.kind + '): ' + x.why).join('; '), facts)
      : own.faults.length ? obs('smallerScreens', 'application-runs', 'failed', 'loaded with no error, but ' + own.faults.slice(0, 3).join('; '), facts)
      : sc.open.length ? obs('smallerScreens', 'application-runs', 'unproven', 'loaded with no error and nothing is cut by the window, but ' + sc.open.length + ' surface(s) are cut by a scrolling box and the judge\'s scrolling did not settle them: ' + sc.open[0].element + ': ' + sc.open[0].why, facts)
      : own.open.length ? obs('smallerScreens', 'application-runs', 'unproven', 'loaded with no error and nothing is cut by the window, but ' + own.open[0], facts)
      : obs('smallerScreens', 'application-runs', 'satisfied', 'loaded at the plain address with no error, one screen, heart ready, picture saved, the page no longer than the window, ' + (k.surfacesChecked - sc.whole.length) + ' surface(s) whole inside the window on arrival' + (sc.whole.length ? ', ' + sc.whole.length + ' more brought into view by scrolling their own panel\'s box' : ''), facts));
    // The same clause holds the beating check: on a page nobody has touched the heart beats, with reduced motion on as well.
    // What was found on arrival stands first; a failed beat fails the clause, an unproven one leaves it unproven.
    const beats = [beatVerdict(beat?.plain, 'untouched page'), beatVerdict(beat?.reduced, 'untouched page with reduced motion asked for')];
    const gaps = [beat?.plain, beat?.reduced].map(b => b?.probe?.end?.longestGap?.ms ?? null).filter(x => x !== null);
    Object.assign(facts, {beat: {boundMs: beat?.plain?.probe?.boundMs ?? null, boundSource: 'the lead, 4 December 2026, 7:02 PM MT: 10 s, provisional until a real graphics card', longestGapBetweenDrawnEventsMs: gaps.length ? Math.max(...gaps) : null, minChangedPx: BEAT_MIN_PX, stillAfterMs: BEAT_STILL_MS, thresholdsSource: 'provisional, no kit source',
      plain: {...beats[0], box: beat?.plain?.box ?? null, boxFrom: beat?.plain?.boxFrom ?? null, changed: beat?.plain?.changed ?? null, probe: beat?.plain?.probe ?? null},
      reducedMotion: {...beats[1], box: beat?.reduced?.box ?? null, boxFrom: beat?.reduced?.boxFrom ?? null, changed: beat?.reduced?.changed ?? null, probe: beat?.reduced?.probe ?? null}}});
    out.push(runsWithBeats(arrival, beats, facts));
  }
  // What an incomplete cover does to a clause: a marked element that does not measure as its role fails the clauses
  // of its own kind; a surface or text with no marker fails the count (it cannot be counted) and leaves the rest unproven.
  const faultsOf = (...kinds) => m.roleFaults.filter(f => kinds.includes(f.kind));
  const sayFaults = fs => fs.length + ' marked element(s) do not measure as their role: ' + fs[0].element + ' ' + fs[0].why;
  const missing = m.complete ? '' : m.unmarkedSurfaces.length + ' painted surface(s) and ' + m.unmarkedText.length + ' text node(s) lie outside every marked element';
  const gate = (limit, clause, kinds, facts) => {
    const fs = faultsOf(...kinds);
    return fs.length ? obs(limit, clause, 'failed', sayFaults(fs), facts) : missing ? obs(limit, clause, 'unproven', 'not every surface is accounted for: ' + missing, facts) : null;
  };
  const awaiting = (...roles) => m.unverified.filter(u => roles.includes(u.role));
  const na = (limit, clause, rule) => {
    const r = notApplicableRules[rule], b = basis(r.file, r.sentence);
    return r.approved ? obs(limit, clause, 'not-applicable', r.census, {rule}, b)
      : obs(limit, clause, 'unproven', 'would be not applicable (' + r.census + '), but this rule is not approved yet', {rule, proposedBasis: b});
  };

  // count: open main and supporting panels within the caps; cards and chips do not count.
  {
    // Ruled 4 December 2026, 5:46 PM MT (ruling 12): below the medium breakpoint the marker "sheet" is the main panel and counts as one.
    // At medium and wide a "sheet" marker is a role fault (above), so it never reaches the counting here.
    const sheets = m.role('sheet').length, main = m.role('main').length + (tuple.band === 'sheets' ? sheets : 0), supporting = m.role('supporting').length;
    const facts = {main, supporting, sheets, sheetsCountedAsMain: tuple.band === 'sheets', caps: L.panels, ...m.brief};
    const clause = 'open-main-and-supporting-caps-excluding-cards-and-chips';
    // The room's own paint is named in the clause's own sentence, whatever the clause reads (lead, 3:14 PM MT: "not dropped silently").
    const named = sayRoom(facts.roomPaint ?? []), n0 = out.length;
    // A marked element that does not measure as its role accounts for nothing inside it: surfaces it holds are uncounted panels.
    const holdsSurfaces = f => m.surfaces.some(s => s.i !== f.i && s.ancestors.includes(f.i));
    const fs = m.roleFaults.filter(f => ['panel', 'unknown', 'hairline'].includes(f.kind) || holdsSurfaces(f)), wait = awaiting('card', 'popover');
    if (missing) out.push(obs('count', clause, 'failed', missing, facts));
    else if (fs.length) out.push(obs('count', clause, 'failed', sayFaults(fs), facts));
    else if (main > L.panels.main || supporting > L.panels.supporting) out.push(obs('count', clause, 'failed', main + ' main and ' + supporting + ' supporting panels open' + (tuple.band === 'sheets' && sheets ? ' (' + sheets + ' marked "sheet", each counted as a main panel)' : ''), facts));
    else if (wait.length) out.push(obs('count', clause, 'unproven', wait.length + ' element(s) claim a role that does not count toward the caps (card or popover): ' + wait[0].element + ', ' + wait[0].why, facts));
    else out.push(obs('count', clause, 'satisfied', main + ' main and ' + supporting + ' supporting; every surface and text node is inside a marked element that measures as its role', facts));
    if (named) for (let k = n0; k < out.length; k++) out[k] = {...out[k], reason: out[k].reason + '; ' + named};
    // The cards that measure as cards are named in the clause's own sentence, whatever it reads, with what is not read of a card (said once).
    const carded = m.cards.length ? m.cards.length + ' element(s) marked card measure as cards (' + m.cards.map(c => c.element + ' for ' + c.case).join('; ') + ')' : '';
    if (carded) for (let k = n0; k < out.length; k++) out[k] = {...out[k], reason: out[k].reason + '; ' + carded + (out[k].reason.includes(CARD_NOT_READ) ? '' : '; ' + CARD_NOT_READ)};
  }
  // smallerScreens, by band.
  if (tuple.band === 'medium') {
    const n = m.panels.length, facts = {panels: n, ...m.brief};
    out.push(gate('smallerScreens', 'one-panel-at-a-time', ['panel', 'unknown'], facts) ?? (n > 1 ? obs('smallerScreens', 'one-panel-at-a-time', 'failed', n + ' panels open at once', facts)
      : awaiting('card', 'popover').length ? obs('smallerScreens', 'one-panel-at-a-time', 'unproven', 'cards or popovers are claimed and not yet verified', facts)
      : obs('smallerScreens', 'one-panel-at-a-time', 'satisfied', n + ' panel open', facts)));
  }
  if (tuple.band === 'wide') {
    const left = m.panels.filter(e => m.centre && e.visible[0] + e.visible[2] <= m.centre[0]).length, right = m.panels.filter(e => m.centre && e.visible[0] >= m.centre[0]).length;
    const facts = {left, right, stageCentre: m.centre, ...m.brief};
    out.push(gate('smallerScreens', 'wide-wings', ['panel', 'unknown'], facts) ?? (left && right ? obs('smallerScreens', 'wide-wings', 'unproven', 'both wings hold panels by their boxes; the turn of each wing is measured in slice 2', facts)
      : obs('smallerScreens', 'wide-wings', 'unproven', 'one wing is empty (' + left + ' left, ' + right + ' right); whether that meets "two wings" needs a ruling', facts)));
  }
  if (tuple.band === 'sheets') {
    const canvas = census.elements.find(e => e.tag === 'canvas' && e.ancestors.includes(census.host.i)), limit = L.phone.heartTopShare * m.vh;
    const bottom = canvas.visible[1] + canvas.visible[3], facts = {canvasBottom: bottom, topShareLimitPx: limit, panels: m.panels.length, ...m.brief};
    const clause = 'bottom-flat-sheets-and-top-heart-share';
    out.push(gate('smallerScreens', clause, ['panel', 'unknown'], facts) ?? (bottom <= limit + EPS ? obs('smallerScreens', clause, 'satisfied', 'every panel is a flat sheet on the bottom edge and the whole heart canvas ends at ' + bottom + ' px, inside the top ' + limit + ' px', facts)
      : !still?.outline?.heart ? obs('smallerScreens', clause, 'unproven', 'sheets measure flat on the bottom edge; the canvas ends at ' + bottom + ' px, below ' + limit + ' px, and no heart outline was measured in the pictures', facts)
      : still.outline.heart.box[3] <= limit + EPS ? obs('smallerScreens', clause, 'satisfied', 'every panel is a flat sheet on the bottom edge; the canvas ends at ' + bottom + ' px but the heart measured in the pictures ends at ' + still.outline.heart.box[3] + ' px, inside the top ' + limit + ' px', {...facts, heartBoxPx: still.outline.heart.box})
      : obs('smallerScreens', clause, 'failed', 'the heart measured in the pictures ends at ' + still.outline.heart.box[3] + ' px, below the top ' + limit + ' px', {...facts, heartBoxPx: still.outline.heart.box})));
    for (const c of notApplicableRules['angles-below-medium'].clauses)
      out.push(gate('angles', c, ['panel', 'unknown'], m.brief) ?? na('angles', c, 'angles-below-medium'));
  }
  // stage: where the heart stands, from the judge's own pictures of the still page (text and every marked element hidden, then the
  // canvases hidden as well: THE WHOLE HEART, above).
  // The focal plane is not in any picture; it is read from the scene readout and cross-checked (slice 3), so this
  // clause can fail here and cannot yet be satisfied here.
  {
    const clause = 'center-and-focal-plane', o = still?.whole ?? null, none = noStageHeart[tuple.screen], R = STAGE_RULE, W = tuple.width, H = tuple.height, before = out.length;
    const facts = {address: still?.record?.load?.address ?? null, rule: R, topShare: L.phone.heartTopShare, outline: o};
    if (!o) out.push(obs('stage', clause, 'unproven', noWhole(still), facts));
    else if (none) {
      const b = basis(none.file, none.sentence), big = o.drawn?.largest ?? o.heart, seen = big ? (o.drawn?.bodies ?? o.bodies) + ' drawn bodies, the largest ' + (big.box[2] - big.box[0]) + ' x ' + (big.box[3] - big.box[1]) + ' px at ' + big.box.slice(0, 2).join(',') : 'no pixel changed inside any canvas when the canvases were hidden';
      out.push(big ? obs('stage', clause, 'unproven', 'a canvas stands on ' + tuple.screen + ' with a drawn body in it (' + seen + '), so "no stage heart" is not shown by this run; the kit sentence is ' + b.file + ' line ' + b.line + ': "' + b.quote + '"', {...facts, proposedBasis: b})
        : none.approved ? obs('stage', clause, 'not-applicable', 'no stage heart on ' + tuple.screen + ' (' + b.file + ' line ' + b.line + ': "' + b.quote + '"); measured in this run: ' + seen, facts, b)
        : obs('stage', clause, 'unproven', 'would be not applicable (no stage heart), but this rule is not approved yet', {...facts, proposedBasis: b}));
    }
    else {
      // With a readout the heart is the largest joined body of changed pixels, of any brightness, and it must be the readout's box.
      // Without one the brightness rule stands alone.
      const said = still?.readout ?? null, q = said?.before ?? null, box = q?.heart?.outline ?? null, same = JSON.stringify(said?.before ?? null) === JSON.stringify(said?.after ?? null);
      const cross = q && !q.error ? againstReadout({drawn: o.drawn, box, width: W, height: H, tolerance: READOUT_PX}) : null;
      Object.assign(facts, {readout: said, readoutSameBeforeAndAfterThePictures: said ? same : null, readoutAgainstPixels: cross});
      const body = cross ? o.drawn.largest : o.heart;
      if (!body) out.push(obs('stage', clause, 'failed', cross ? 'no pixel changed inside any canvas when the canvases were hidden, so nothing is drawn there' : 'no drawn body in any canvas: no pixel both changed when the canvases were hidden and was brighter than ' + o.bodySum + ' (sum of three channels)', facts));
      else if (q?.error) out.push(obs('stage', clause, 'unproven', 'the scene readout threw: ' + q.error, facts));
      else if (cross && !same) out.push(obs('stage', clause, 'unproven', 'the scene readout changed between the first and the last still picture, so the pictures and the readout are not of one frame', facts));
      else if (cross && q.frame?.frozen !== true) out.push(obs('stage', clause, 'unproven', 'the scene readout does not say the frame is frozen at the still address (frame.frozen is ' + JSON.stringify(q.frame?.frozen) + ')', facts));
      else if (cross && !cross.agrees) out.push(obs('stage', clause, 'failed', 'the scene readout and the pictures disagree by more than ' + readoutSays + ': ' + cross.why, facts));
      else {
        const [l, t, r, b] = body.box, {cx, cy, bad, unruled} = centreFaults({screen: tuple.screen, band: tuple.band, box: body.box, W, H, topShare: L.phone.heartTopShare, rule: R});
        const cv = o.canvases ?? [];
        if (cross && !cv.some(c => box[0] >= c[0] - READOUT_PX && box[1] >= c[1] - READOUT_PX && box[2] <= c[0] + c[2] + READOUT_PX && box[3] <= c[1] + c[3] + READOUT_PX)) bad.push('the readout\'s heart box ' + box.map(v => v.toFixed(1)).join(',') + ' is not whole inside any canvas by more than ' + readoutSays + ', so the heart is cut by its canvas');
        Object.assign(facts, {heartBoxPx: body.box, centreShare: [cx, cy], bottomShare: b / H, heartFoundBy: cross ? 'largest joined body of changed pixels, equal to the readout\'s heart.outline within ' + READOUT_PX + ' px' : 'brightness rule alone (no readout on this page)'});
        const how = (cross ? ', and is the readout\'s heart box within ' + READOUT_PX + ' px (sides differ by ' + cross.sides.join(', ') + ' px)' : '; no readout on this page, so heart and reflection are split by brightness alone, which proves no split') + WHOLE_READ;
        if (unruled) Object.assign(facts, {noRuledCentre: true});
        out.push(bad.length ? obs('stage', clause, 'failed', 'the largest drawn body (' + (r - l) + ' x ' + (b - t) + ' px): ' + bad.join('; '), facts)
          : unruled ? obs('stage', clause, 'unproven', NO_RULED_CENTRE + '; measured: the largest drawn body (' + (r - l) + ' x ' + (b - t) + ' px) stands at ' + cx.toFixed(4) + ', ' + cy.toFixed(4) + ' of the window' + how, facts)
          : obs('stage', clause, 'unproven', 'the largest drawn body (' + (r - l) + ' x ' + (b - t) + ' px) stands at ' + cx.toFixed(4) + ', ' + cy.toFixed(4) + ' of the window, inside the range' + how + '; the focal plane is not yet cross-checked in pixels (slice 3)', facts));
      }
    }
    // A view with a marked stage: unproven with the sentence, never satisfied and never not applicable; an empty visible box fails. Both boxes are printed.
    for (let k = before; k < out.length; k++) out[k] = heldByStage(out[k], stageBoxes(census), stageBoxes(still?.census));
  }
  // stage: the heart's height as a share of the window's, where the inventory asks it (heartHeight, above).
  if (asksHeartHeight(tuple)) out.push(heartHeight({tuple, config, still}));
  // panelZones: no panel paints on the heart's shape, read from the judge's own pictures (panelsOutside, above).
  out.push(panelsOutside({tuple, still, basis, held: gate('panelZones', 'panels-outside-heart-outline', ['panel', 'unknown'], m.brief)}));
  // panelZones: nothing of the kit's list (panel, chip, line of text) paints on the heart's shape (occluders, above).
  out.push(occluders({tuple, still, basis, held: gate('panelZones', 'only-permitted-occluders', ['panel', 'unknown'], m.brief)}));
  // depthLayers: flat top and bottom line, chips under the right end of the top line, no more than the maximum.
  {
    const chips = m.role('chip').length, chrome = m.role('chrome'), clause = 'flat-chrome-chip-position-and-maximum';
    const hasTop = chrome.some(e => e.visible[1] <= 1), hasBottom = chrome.some(e => e.visible[1] > 1);
    // Lead's ruling 4 (4 December 2026, 5:46 PM MT): "the rule that counts is 'no chip pixel inside the measured outline'". The outline is
    // the heart's box as the judge measured it in the still pictures (the readout's box only where the pictures bear it out; see the stage clause).
    const so = still?.outline ?? null, sq = still?.readout?.before ?? null, heartBox = so ? ((sq && !sq.error ? so.drawn.largest : so.heart)?.box ?? null) : null;
    const over = heartBox ? m.role('chip').map(e => { const b = e.visible, w = Math.min(b[0] + b[2], heartBox[2]) - Math.max(b[0], heartBox[0]), h = Math.min(b[1] + b[3], heartBox[3]) - Math.max(b[1], heartBox[1]);
      return w > 0.5 && h > 0.5 ? {element: e.desc, box: b.map(n => Math.round(n * 10) / 10), overPx: [Math.round(w * 10) / 10, Math.round(h * 10) / 10]} : null; }).filter(Boolean) : [];
    const facts = {chips, max: L.chips.max, topLine: hasTop, bottomLine: hasBottom, measuredHeartBoxPx: heartBox, chipsOverTheHeart: over, lineEdges: m.lineEdges, k1Comparison: m.k1, ...m.brief};
    out.push(gate('depthLayers', clause, ['line', 'unknown'], facts) ?? (chips > L.chips.max ? obs('depthLayers', clause, 'failed', chips + ' chips', facts)
      : over.length ? obs('depthLayers', clause, 'failed', over.length + ' chip(s) stand over the heart\'s measured box (' + heartBox.join(',') + '): ' + over[0].element + ' by ' + over[0].overPx.join(' x ') + ' px', facts)
      : chips && !heartBox ? obs('depthLayers', clause, 'unproven', chips + ' chip(s), and no heart outline was measured in the still pictures to hold them clear of', facts)
      : !hasTop || !hasBottom ? obs('depthLayers', clause, 'unproven', 'no ' + (!hasTop ? 'top' : 'bottom') + ' line is in view at rest', facts)
      : awaiting('chrome').length ? obs('depthLayers', clause, 'unproven', awaiting('chrome').length + ' small mark(s) claimed as chrome: ' + awaiting('chrome')[0].why, facts)
      : obs('depthLayers', clause, 'satisfied', 'top and bottom line flat; ' + chips + ' chip(s), each flat under the right end of the top line', facts)));
  }
  // text on glass: weight, case, figures. One observation for the whole clause.
  {
    const clause = 'glass-weight-case-tabular-figures', want = L.text.weightOnGlass, runs = m.glassRuns, bad = {weight: [], case: [], figures: []};
    for (const r of runs) {
      if (r.style.fontWeight !== want) bad.weight.push({text: r.text.slice(0, 40), weight: r.style.fontWeight, in: r.parentDesc});
      const cf = r.style.textTransform !== 'none' ? ['text-transform ' + r.style.textTransform] : caseFaults(r.text, configText);
      if (cf.length) bad.case.push({text: r.text.slice(0, 40), why: cf[0], in: r.parentDesc});
      const w = Object.values(r.digits).flatMap(d => [d[0], d[1]]);
      // Widths read in place are screen widths; on a turned panel they are foreshortened, so there the style probe below carries the rule.
      if (!r.transforms && w.length && Math.max(...w) - Math.min(...w) > EPS) bad.figures.push({text: r.text.slice(0, 40), widths: r.digits, in: r.parentDesc});
    }
    const key = s => JSON.stringify([s.fontFamily, s.fontSize, s.fontWeight, s.fontStyle, s.fontVariantNumeric, s.fontFeatureSettings, s.letterSpacing]);
    const probes = new Map(probe.styles.map(p => [JSON.stringify(p.style), p])), fontsUnproven = [];
    for (const k of new Set(runs.map(r => key(r.style)))) {
      const p = probes.get(k);
      if (!p || !p.widths || !p.sameFont) fontsUnproven.push(k);
      else if (Math.max(...p.widths) - Math.min(...p.widths) > EPS) bad.figures.push({style: JSON.parse(k), tenDigitWidths: p.widths});
    }
    const facts = {textNodesOnGlass: runs.length, weightWanted: want, wrongWeight: bad.weight.length, wrongCase: bad.case.length, unequalFigures: bad.figures.length,
      examples: {weight: bad.weight.slice(0, 5), case: bad.case.slice(0, 5), figures: bad.figures.slice(0, 5)}, fontUsed: probe.fonts, holdsFor: 'the font this machine used, named in fontUsed'};
    const n = bad.weight.length + bad.case.length + bad.figures.length;
    out.push(n ? obs('text', clause, 'failed', bad.weight.length + ' node(s) not weight ' + want + ', ' + caseSentence(bad.case) + ', ' + bad.figures.length + ' with unequal figures', facts)
      : !cover ? obs('text', clause, 'unproven', 'no fault in the ' + runs.length + ' node(s) found on marked panels, but ' + (missing || sayFaults(m.roleFaults)), facts)
      : fontsUnproven.length ? obs('text', clause, 'unproven', 'the ten-digit probe could not be read in the same font for ' + fontsUnproven.length + ' style(s)', facts)
      : !runs.length ? na('text', clause, 'no-text-on-glass')
      : obs('text', clause, 'satisfied', runs.length + ' text node(s) on glass: weight ' + want + ', sentence case, equal figures in every style', facts));
  }
  // text: no capital smaller than the share of the screen's height. Two heights, either one under the limit fails:
  // the font's own capital height (the browser's cap unit), and the ink really painted, read from pictures by difference.
  {
    const clause = 'painted-cap-height', limit = L.text.minCapShare * tuple.height;
    const key = s => JSON.stringify([s.fontFamily, s.fontSize, s.fontWeight, s.fontStyle, s.fontVariantNumeric, s.fontFeatureSettings, s.letterSpacing]);
    const caps = new Map(probe.styles.map(p => [JSON.stringify(p.style), p]));
    if (!still) out.push(obs('text', clause, 'unproven', 'no still visit was made', {limitPx: limit}));
    else {
      const sl = still.record.load, sf = [...still.record.faults];
      if (sl.http !== 200) sf.push('HTTP status ' + sl.http);
      if (sl.finalPath !== null && sl.finalPath !== still.record.path) sf.push('address changed to ' + sl.finalPath);
      if (sl.pageErrors.length) sf.push('page error: ' + sl.pageErrors[0]);
      if (sl.consoleErrors.length) sf.push('console error: ' + sl.consoleErrors[0]);
      if (still.error) sf.push(still.error);
      if (!still.ink) sf.push('ink could not be read from the still pictures');
      const rows = still.ink ?? [], bad = {metric: [], noInk: [], painted: []}, open = {moving: 0, colour: 0, metric: 0, scrollCut: 0}, cutExamples = [], movingExamples = [];
      bad.cut = []; let fontCapOnly = 0, smallestX = Infinity;
      const stillRuns = still.census?.runs ?? [], animated = new Set((still.census?.rest?.running ?? []).map(a => a.target).filter(i => i >= 0));
      // Text cut by a scrolling box or scrolled out of view in one: what the judge's own scrolling of that box showed. Whole and
      // inked there, it is judged like any other text; never reached, it fails; where the scrolling settled nothing, unproven.
      const scrollBoxes = still.scrolled && !still.scrolled.error && still.layout?.equal ? still.scrolled.boxes : null; let scrolledWhole = 0; const overEdge = [];
      const afterScroll = (t, row, style) => {
        const r = scrollBoxes && Number.isInteger(t?.order) ? textAfterScroll(scrollBoxes, t.order, t.ancestors ?? []) : {reading: 'unproven', why: !still.scrolled ? 'the scrolling boxes were not scrolled in this run' : still.scrolled.error ?? 'the still address does not lay out as the plain one'};
        const seen = {...row, afterScrolling: r.why};
        if (r.reading === 'unproven') { open.scrollCut++; if (cutExamples.length < 5) cutExamples.push(seen); return; }
        if (r.reading === 'not reached') { bad.cut.push({...seen, lost: true, by: 'scrolling box, and scrolling it does not bring it into view'}); return; }
        // The edge ruling (see ink.mjs): ink at the box's edge, where no scrolling moves it, fails; the font's box alone does not.
        if (r.reading === 'ink at the edge') { bad.cut.push({...seen, lost: true, by: 'scrolling box: ink reaches the edge row; the picture cannot tell cut from touching', ...r.text.inkAtEdge}); return; }
        if (r.reading === 'no ink') { bad.noInk.push({text: row.text, in: row.in, fontSize: row.fontSize, charactersWithNoInk: r.text.noInk, of: r.text.characters, afterScrolling: r.why}); return; }
        scrolledWhole++; if (r.text.overEdge) overEdge.push({text: row.text, in: row.in, box: r.box, ...r.text.overEdge});
        if (r.text.paintedCapPx !== null && r.text.paintedCapPx < limit - 1e-9) bad.painted.push({text: row.text, in: row.in, fontSize: row.fontSize, paintedCapPx: r.text.paintedCapPx, afterScrolling: r.why});
        // Text with no part in view on arrival was not in the rows above: its font's capital height is judged here.
        if (style) { const p = caps.get(key(style)); if (!p || !(p.cap > 0) || !p.sameFont) open.metric++; else if (p.cap < limit - 1e-9) bad.metric.push({text: row.text, in: row.in, fontSize: row.fontSize, fontCapPx: p.cap}); }
      };
      for (const r of rows) {
        const p = caps.get(key(r.style)), where = {text: r.text.slice(0, 40), in: r.in, fontSize: r.style.fontSize};
        if (!p || !(p.cap > 0) || !p.sameFont) open.metric++;
        else if (p.cap < limit - 1e-9) bad.metric.push({...where, fontCapPx: p.cap});
        if (!r.colourRead) { open.colour++; continue; }
        if (animated.size && stillRuns[r.run]?.ancestors.some(a => animated.has(a))) { open.moving++; if (movingExamples.length < 5) movingExamples.push({...where, why: 'inside an element with a running animation'}); continue; }
        if (!r.moving && r.noInk) bad.noInk.push({...where, charactersWithNoInk: r.noInk, of: r.characters, examples: r.noInkExamples});
        if (!r.moving && r.witnesses && r.paintedCapPx < limit - 1e-9) bad.painted.push({...where, paintedCapPx: r.paintedCapPx, character: r.smallestWitness});
        if (r.cut || r.clipped) {
          // Cut by the window, or by a box that cannot scroll: failed. Cut by a scrolling box: to be measured after scrolling.
          const run = stillRuns[r.run], q = run?.rect, byWindow = !!q && pastWindow(q, run.clippedBy, tuple.width, tuple.height).some(x => x > 0.5);
          const fixed = !byWindow && !(run?.clippedBy?.length && run.clippedBy.every(c => c.scrolls)), row = {...where, charactersCut: r.cut + r.clipped, of: r.cut + r.clipped + r.characters, by: byWindow ? 'window' : fixed ? 'box that cannot scroll' : 'scrolling box'};
          if (byWindow || fixed) bad.cut.push(row); else afterScroll(run, row, null);
        }
        if (r.paintedXHeightPx !== null) smallestX = Math.min(smallestX, r.paintedXHeightPx);
        if (r.moving) { open.moving++; if (movingExamples.length < 5) movingExamples.push({...where, why: r.moving + ' pixel(s) in its character boxes changed between the still pictures taken with the text shown (first, 300 ms later, and last)'}); }
        if (!r.witnesses && r.characters) fontCapOnly++;
      }
      // Text with no part in view is not in the rows above; the census lists it with what hides it. It is judged by the same rule as cut text.
      const away = still.census?.outOfView ?? [], awayBy = {window: 0, 'box that cannot scroll': 0, 'scrolling box': 0};
      for (const o of away) {
        const row = {text: o.text.slice(0, 40), in: o.in, fontSize: o.fontSize, charactersCut: 'all', by: o.by === 'window' ? 'window (no part of it is inside)' : o.by + ' ' + (o.box ?? '')};
        awayBy[o.by]++;
        if (o.by === 'scrolling box') afterScroll(o, row, o.style ?? null); else bad.cut.push(row);
      }
      const lostByScroll = bad.cut.filter(x => x.lost), cutFixed = bad.cut.length - lostByScroll.length;
      const n = bad.metric.length + bad.noInk.length + bad.painted.length + bad.cut.length, hidden = still.census?.clippedToNothing ?? [];
      const facts = {address: sl.address, limitPx: limit, share: L.text.minCapShare, stillnessProvenFor: 'the three still pictures taken with the text shown, no more: text that flips between two looks can fall on the same look in all three', textNodes: rows.length, fontCapUnderLimit: bad.metric.length, nodesWithUninkedCharacters: bad.noInk.length,
        paintedCapUnderLimit: bad.painted.length, smallestPaintedCapPx: rows.reduce((m, r) => r.paintedCapPx === null ? m : Math.min(m, r.paintedCapPx), Infinity),
        cutByWindowOrFixedBox: cutFixed, notBroughtWholeIntoViewByScrolling: lostByScroll.length, broughtWholeIntoViewByScrolling: scrolledWhole, wholeWithCharacterBoxOverScrollingEdge: {nodes: overEdge.length, rule: 'whole when the character box stands over the scrolling box\'s edge by no more than the font\'s box exceeds its line, and the ink lies whole inside', examples: overEdge.slice(0, 10)}, judgedByFontCapitalOnly: fontCapOnly, smallestPaintedXHeightPx: Number.isFinite(smallestX) ? smallestX : null, xHeightNote: 'recorded, not judged',
        textNodesWithNoPartInView: {count: away.length, by: awayBy}, clippedToNothing: {count: hidden.length, nodes: hidden.slice(0, 40)}, rest: still.census?.rest ?? null,
        examples: {fontCap: bad.metric.slice(0, 5), noInk: bad.noInk.slice(0, 5), painted: bad.painted.slice(0, 5), cut: bad.cut.slice(0, 5), cutByScrollingBox: cutExamples, moving: movingExamples}, notSettled: open, layoutAsPlain: still.layout,
        fontUsed: probe.fonts, holdsFor: 'the font this machine used, named in fontUsed', method: 'ink = picture as shown against picture with text fill transparent, inside each character box'};
      if (!Number.isFinite(facts.smallestPaintedCapPx)) facts.smallestPaintedCapPx = null;
      out.push(n ? obs('text', clause, 'failed', bad.metric.length + ' node(s) whose font capital height is under ' + limit.toFixed(2) + ' px, ' + bad.noInk.length + ' with character(s) that paint no ink, ' + bad.painted.length + ' whose painted capital is under the limit, ' + cutFixed + ' cut by the window or by a box that cannot scroll (' + (awayBy.window + awayBy['box that cannot scroll']) + ' of them with no part in view)' + (lostByScroll.length ? ', ' + lostByScroll.length + ' in a scrolling box whose scrolling does not bring them whole into view (the first, "' + lostByScroll[0].text + '": ' + lostByScroll[0].afterScrolling + ')' : '') + overEdgeSentence(overEdge), facts)
        : sf.length ? obs('text', clause, 'unproven', 'still visit: ' + sf.join('; '), facts)
        : !still.layout?.equal ? obs('text', clause, 'unproven', 'the still address does not lay out as the plain one: ' + (still.layout?.why ?? 'not compared'), facts)
        : open.metric || open.colour || open.moving ? obs('text', clause, 'unproven', open.metric + ' node(s) with no font capital height read, ' + open.colour + ' with a colour not read, ' + open.moving + ' moving (over pixels that changed between the still pictures taken with the text shown, or inside a running animation)', facts)
        : open.scrollCut ? obs('text', clause, 'unproven', open.scrollCut + ' of ' + (rows.length + away.length) + ' node(s) are cut by a scrolling box or scrolled out of view in one, and the judge\'s scrolling of that box did not settle them: ' + (cutExamples[0]?.afterScrolling ?? 'not scrolled'), facts)
        : !rows.length ? obs('text', clause, 'unproven', 'no text found', facts)
        : obs('text', clause, 'satisfied', (rows.length + away.length) + ' text node(s)' + (scrolledWhole ? ' (' + scrolledWhole + ' of them brought whole into view by scrolling their box)' : '') + ': every character paints ink, font capital height and painted capital both at least ' + limit.toFixed(2) + ' px; ' + fontCapOnly + ' node(s) with no capital or digit judged by the font capital height and ink alone' + overEdgeSentence(overEdge), facts));
      // Lead, 4 December 2026, 8:45 PM MT: the elements let off as following time are counted and named for every screen; a screen
      // with none says zero. An element that carries the mark and breaks its own condition is named with the condition.
      const said = out[out.length - 1]; said.reason += '; ' + followsTimeSentence(still.layout); said.facts.followsTime = still.layout?.followsTime ?? null;
    }
  }
  // hairlines, the part the page's own boxes can show: every part measures as a hairline part, and no more lines than the maximum.
  // Width, crossings, dots and rerouting are read from pixels and events in slice 2; until then this clause cannot be satisfied.
  {
    const parts = m.role('hairline'), lines = new Set(parts.filter(e => e.hairline?.part === 'line').map(e => e.hairline.id)), fs = faultsOf('hairline');
    const facts = {parts: parts.length, lines: lines.size, max: L.hairlines.max, faults: fs.slice(0, 8)}, clause = 'inventory-width-count-and-crossings';
    if (fs.length) out.push(obs('hairlines', clause, 'failed', sayFaults(fs), facts));
    else if (lines.size > L.hairlines.max) out.push(obs('hairlines', clause, 'failed', lines.size + ' hairlines in view, the maximum is ' + L.hairlines.max, facts));
    else if (parts.length) out.push(obs('hairlines', clause, 'unproven', lines.size + ' hairline(s) claimed, each part measures as a part; painted width, count from pixels and crossings are slice 2', facts));
  }
  // touch targets: every control a visitor can reach, at its full box.
  {
    const min = L.minTouchPx, targets = census.elements.filter(e => e.target && e.visible && !e.target.disabled && e.target.pointerEvents !== 'none');
    const small = targets.filter(e => e.rect[2] < min - EPS || e.rect[3] < min - EPS);
    const facts = {controls: targets.length, minPx: min, tooSmall: small.length, examples: small.slice(0, 8).map(e => ({name: e.target.name, element: e.desc, box: e.rect, inlineInText: e.target.inline}))};
    out.push(small.length ? obs('smallerScreens', 'minimum-touch-targets', 'failed', small.length + ' of ' + targets.length + ' controls are smaller than ' + min + ' px', facts)
      : obs('smallerScreens', 'minimum-touch-targets', 'unproven', 'all ' + targets.length + ' controls in the resting view are at least ' + min + ' px; controls that appear only after an action are judged with the event clauses (slice 2)', facts));
  }
  if (markFell(visit, census)) return {observations: underAFall(out), faults, brief: m.brief};
  return {observations: out, faults, brief: m.brief};
}
