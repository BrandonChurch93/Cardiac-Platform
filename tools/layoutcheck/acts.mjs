// The reading "acts": the judge acts on the page and reads what the page does. One visit of its own, at the still address
// (?studyFrame=0, so that nothing moves but what the judge moves), with the real pointer and the real keys of the browser.
// It owns four whole clauses:
//   angles/hover-panel-facing                         a panel under the pointer turns to face the visitor, and turns back
//   light/other-panels-dim                            panels dim when another has the pointer
//   light/pointer-light-on-tissue-and-nearest-glass   the pointer carries a soft light across the tissue and the nearest edge of glass
//   count/oldest-fold-on-overflow                     a further panel folds the oldest into a chip, and the chip opens it again
//
// THE VISIT, in this order, and nothing else:
//   1. The pointer is parked on a point that is on no panel, chip, control or canvas. The census and a picture are taken at rest.
//   2. Every panel that stands turned at rest (1024 px and wider) is given the pointer, at a point inside it that reaches it. Its
//      four corners as drawn (the browser's own box model, with every transform) are read after the dwell and the turn, until the
//      panel is settled (ruling 52); then the pointer is parked again and the corners are read the same way. Where two panels or
//      more are open, the others are pictured with their text and without it, at rest and while the first one has the pointer.
//   3. The pointer rests on the tissue at two points, and a picture is taken at each. Then the heart is dragged by one eighth of
//      the window's width in eight steps and pictured while held.
//      Released, the key the config names for the reset is pressed and the heart pictured again; where pixels of the
//      turn remain, the page is loaded again before anything is pressed.
//   4. DEPTH 1: every control of the resting view that is enabled, reached, not a link and not a canvas is pressed once. After each
//      press the census is taken; Escape is pressed; where the page is not as it was at rest, or the address changed, it is loaded
//      again. Downloads are refused for the whole visit; a press that asks for one is recorded.
//   5. THE CHAIN, only where a press at depth 1 opened a panel: from a fresh load, that control is pressed until a panel opens
//      beyond the caps (five openings at most); then the chip of the folded panel is pressed, twice at most. Where the resting view
//      held fewer than two panels and the chain holds two, the dimming is read there once.
//
// WHAT IS NOT LOOKED FOR (ACTS.md, rulings 1 to 3): a control first shown by a press is not
// pressed, so an overflow reached only through a control inside an opened panel is not looked for; a panel first shown by a press
// is not given the pointer for the facing; a link is not followed (its address is another tuple of the judge's). Text sharp while
// a panel turns (kit/03-METHOD.md) is owned by no clause and is not read here.
//
// Every number below that is not a key of the config is a ruling of the lead's and is provisional until the look sample; every
// reason that uses one says so and cites the ruling by its number in ACTS.md, where the words stand in the tree ("ACTS.md, ruling N").
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {census} from './census.mjs';
import {actsFixtures} from './fixtures/acts.mjs';
import {decode} from './ink.mjs';
import {BEAT_MIN_PX, flatTransform, measure} from './judge.mjs';
import {STAGE} from './outline.mjs';
import {opened} from './reading-kit.mjs';
import {inPage, takeActs} from './readout.mjs';
import {atRest, hideText, REST_MS} from './visit.mjs';

const NAME = 'acts', PANEL = ['main', 'supporting', 'sheet'];
const CLAUSES = ['angles/hover-panel-facing', 'light/other-panels-dim', 'light/pointer-light-on-tissue-and-nearest-glass', 'count/oldest-fold-on-overflow'];
export const cite = (...n) => n.map(k => 'ACTS.md, ruling ' + k).join(' and ');
export const ACTS = {
  depth: 1,                                                   // R1: controls of the resting view only
  settle: {everyMs: 100, withinPx: 0.5, boundMs: 2000, frames: 2}, // R6: two readings that agree within 0.5 px; the bound is 2,000 ms. Ruling 52: no running animation with an end, and 2 of the page's own frames between the readings
  dimWithin: 0.05,                                            // R4: the ink stands at 1 - othersDim of rest, plus or minus 0.05 of rest
  light: {levels: 8, acrossPx: 16, bandPx: 4, ringPx: 24, cornerPx: 1}, // R8 and R9; cornerPx is the builder's own figure, printed provisional (ruling 25)
  turn: {share: 1 / 8, steps: 8, againMs: 600},               // R11: one eighth of the width, in 8 steps; ruling 29: the outline is asked again 600 ms after the reset key
  chain: {openings: 5, chipPresses: 2},                       // R1: the chain as bound
  pointerRestMs: 300, afterActMs: 100, inkFloor: 2000,        // the builder's own waits, and the least ink (summed levels) a panel must show to be read
  glass: {unmovedLeastMs: 1000, clipPx: 24},                  // ruling 33: the unmoved pair stands no less than 1,000 ms apart; clipPx: how far round a panel its pictures reach (no verdict rests on it)
  reading: {boundMs: 180000, closeMs: 5000}                   // ruling 40: the reading of one page is void when it outlasts 180,000 ms; its page is then given 5,000 ms to close. Both provisional
};
const prov = (...n) => 'provisional until the look sample; ' + cite(...n);
const BOUND_PROVISIONAL = 'provisional until a full pass on the product has given the largest reading of one page; ' + cite(40);

// ---- settled (ACTS.md, ruling 52): the one rule by which this reading says a panel has come to rest by its corners ----
// ONE PAIR OF READINGS. A panel is settled when (1) no running animation with an end is on the panel, above it or inside it,
// looked for before the first reading and again after the second; and (2) two readings of its corners, everyMs or more apart
// and with `frames` or more of the page's own animation frames between them, agree within withinPx. The rule before this
// ruling was the last of these alone (two readings everyMs apart within withinPx): every pair this calls settled, that rule
// called settled. It asks more and lets nothing through that was held before.
export function settledPair({first, second, gapMs, frames, before, after}, S = ACTS.settle) {
  const off = Math.max(...second.map((v, i) => Math.abs(v - first[i]))), why = before.length || after.length ? 'animation' : frames < S.frames ? 'frames' : gapMs < S.everyMs ? 'early' : off > S.withinPx ? 'moved' : null;
  return {settled: why === null, why, offPx: Math.round(off * 1000) / 1000};
}
// THE READINGS, against whatever is handed in as io: now() the clock in ms; quad() the corners; running() the running animations
// with an end on the panel, above it or inside it (runningOn, asked in the page); ran({least, leastMs, capMs}) the page's own
// animation frames (framesRun, asked in the page). A look, a reading, the wait, a reading, a look. A pair that is not settled is
// followed by a new pair, until the bound; a pair that ends past the bound and is not settled ends the readings, and says why.
// frames: every reading's time and edge ratio, and with each second reading the frames the page ran since the first (ran) and the
// animations seen in its two looks (running).
export async function settleBy(io, S = ACTS.settle) {
  const from = io.now(), frames = [], ratio = q => Math.round(edgeRatio(q) * 1000) / 1000;
  for (;;) { const before = await io.running(), first = await io.quad(), read = io.now() - from; frames.push({ms: read, ratio: ratio(first)});
    const ran = await io.ran({least: S.frames, leastMs: S.everyMs, capMs: Math.max(S.everyMs, S.boundMs - read)}), second = await io.quad(), at = io.now() - from, after = await io.running();
    const pair = settledPair({first, second, gapMs: at - read, frames: ran.frames, before, after}, S); frames.push({ms: at, ratio: ratio(second), ran: ran.frames, running: before.length + after.length});
    if (pair.settled) return {settled: true, quad: second, frames};
    if (at >= S.boundMs) return {settled: false, quad: second, frames, why: pair.why, running: (after.length ? after : before).slice(0, 4), ran: ran.frames, offPx: pair.offPx}; }
}
// ASKED IN THE PAGE, of the very element whose corners are read (`this`): the running animations that have an end and stand on it,
// above it or inside it: a CSS transition, a CSS animation, an animation a script made. One that is not running, or has no end
// (it repeats for ever), is not waited for. Style that a script writes frame by frame is no animation and is not seen here.
export function runningOn(doc = document) {
  const el = this, out = [];
  for (const a of doc.getAnimations()) { let timing, target; try { timing = a.effect.getComputedTiming(); target = a.effect.target; } catch { continue; }
    if (a.playState !== 'running' || !target || !Number.isFinite(timing.endTime)) continue;
    const where = target === el ? 'on' : target.contains(el) ? 'above' : el.contains(target) ? 'inside' : null; if (!where) continue;
    out.push({where, what: a.transitionProperty ? 'transition of ' + a.transitionProperty : a.animationName ? 'animation ' + a.animationName : 'a script\'s animation', endMs: Math.round(timing.endTime)}); }
  return out;
}
// ASKED IN THE PAGE: the page's own animation frames. It answers on the first frame by which `least` frames have run and leastMs
// have passed, with the count of frames the page ran, or after capMs with the count so far. A frame the page ran is counted (a
// callback of its requestAnimationFrame), not a picture shown on a screen.
export const framesRun = ({least, leastMs, capMs}, w = globalThis) => new Promise(done => { const t0 = w.performance.now(); let n = 0, over = false, timer = null;
  const end = () => { if (over) return; over = true; w.clearTimeout?.(timer); done({frames: n, ms: Math.round(w.performance.now() - t0)}); };
  const tick = () => { if (over) return; n++; if (n >= least && w.performance.now() - t0 >= leastMs) end(); else w.requestAnimationFrame(tick); };
  w.requestAnimationFrame(tick); timer = w.setTimeout(end, capMs); });
// The look, bound to the browser's own node (not to a place in a list, which a page that changes would shift).
const lookOf = async (session, nodeId) => { const {object} = await session.send('DOM.resolveNode', {nodeId});
  return async () => { const r = await session.send('Runtime.callFunctionOn', {objectId: object.objectId, functionDeclaration: String(runningOn), returnByValue: true});
    if (r.exceptionDetails) throw Error('the look for running animations failed in the page: ' + String(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text).slice(0, 200));
    return r.result.value; }; };
// THE WORDS. The rule in its own terms, with its two limits in plain words; what a panel that was not settled is said with; and
// the same rule as the pictures of the glass are held to it.
const SETTLED_LIMITS = 'a frame the page ran is counted, not a picture shown on a screen, and style that a script writes each frame is not an animation the look can see';
export const settledSays = (S = ACTS.settle) => 'settled is no running animation with an end on the panel, above it or inside it, looked for before the first reading and again after the second, and two readings of its corners, ' + S.everyMs + ' ms or more apart and with ' + S.frames
  + ' or more of the page\'s own animation frames between them, that agree within ' + S.withinPx + ' px, for ' + S.boundMs + ' ms at most (' + prov(6, 52) + '); ' + SETTLED_LIMITS;
export const steadySays = (S = ACTS.settle) => 'A picture is steady where no running animation with an end is on the panel, above it or inside it, looked for before the first reading of its corners and again after the second, and the corners read before the picture and after it, ' + S.everyMs
  + ' ms or more apart and with ' + S.frames + ' or more of the page\'s own animation frames between them (asked once the picture is taken), agree within ' + S.withinPx + ' px; it is taken again every ' + S.everyMs + ' ms, for ' + S.boundMs + ' ms at most (' + prov(6, 52) + '). ' + SETTLED_LIMITS[0].toUpperCase() + SETTLED_LIMITS.slice(1) + '.';
export function unsettledSays(x, S = ACTS.settle) {
  const f = x.frames, a = x.running ?? [], place = {on: 'on it', above: 'above it', inside: 'inside it'}, head = f.length + ' readings, the last at ' + f.at(-1).ms + ' ms with the shorter edge at ' + f.at(-1).ratio + ' of the longer';
  return head + (x.why === 'animation' && a.length ? '; ' + (a.length === 1 ? 'a running animation with an end stood ' + place[a[0].where] + ' at the last look: ' : a.length + ' running animations with an end stood on it, above it or inside it at the last look, the first ' + place[a[0].where] + ': ') + a[0].what + ', ' + a[0].endMs + ' ms long'
    : x.why === 'frames' ? '; the page ran ' + x.ran + ' animation frame' + (x.ran === 1 ? '' : 's') + ' of its own between the last two, and ' + S.frames + ' are asked'
    : x.why === 'moved' ? '; the last two stood ' + x.offPx + ' px apart' : x.why === 'early' ? '; the last two were read less than ' + S.everyMs + ' ms apart' : '');
}
export const FINGER = 'a mouse at a finger size; the kit names no hover for a finger'; // R12
const FINGER_CITED = FINGER + ' (' + cite(12) + ')';

// ---- geometry: a quad is the eight numbers of a border box as drawn, top left, top right, bottom right, bottom left ----
const pts = q => [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]], [q[6], q[7]]];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const r3 = n => Math.round(n * 1000) / 1000;
// The shorter of two facing edges over the longer, for the upright pair and for the level pair; the smaller of the two.
// A panel that faces the visitor has both at 1.
export function edgeRatio(q) {
  const p = pts(q), pair = (a, b) => Math.max(a, b) > 0 ? Math.min(a, b) / Math.max(a, b) : 0;
  return Math.min(pair(dist(p[0], p[3]), dist(p[1], p[2])), pair(dist(p[0], p[1]), dist(p[3], p[2])));
}
export const quadOff = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const boxOf = q => { const p = pts(q), xs = p.map(v => v[0]), ys = p.map(v => v[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
const insidePoints = q => { const p = pts(q), c = [(p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4]; return [c, ...p.map(v => [(v[0] + c[0]) / 2, (v[1] + c[1]) / 2])].map(v => v.map(Math.round)); };
const toSegment = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0; return {d: Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy), along: t * Math.sqrt(l2)}; };
const withinQuad = (p, q, slack = 0.5) => { const v = pts(q); let area = 0; for (let k = 0; k < 4; k++) area += v[k][0] * v[(k + 1) % 4][1] - v[(k + 1) % 4][0] * v[k][1];
  const turn = area >= 0 ? 1 : -1; for (let k = 0; k < 4; k++) { const a = v[k], b = v[(k + 1) % 4], l = dist(a, b); if (l && turn * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / l < -slack) return false; } return true; };

// ---- the state of the page, from the judge's own census: open panels, chips and controls ----
const flat = e => e.transforms.every(t => flatTransform(t.transform) && (!t.rotate || t.rotate === 'none'));
// The words a panel is spoken of by in the three clauses that read one moment (the facing, the dimming, the light): its first
// run of text. They are NOT the page's statement of which panel it is and decide no sameness across a press (ruling 49).
const nameOf = (c, e) => (c.runs.find(r => r.markedBy === e.i)?.text ?? e.desc).slice(0, 60);
// WHICH PANEL A PANEL IS, ACROSS A PRESS (ruling 49): the one the page still STATES to be that panel. At wide and medium the
// statement is the element's own id (the product writes id="panel-<id>" on an open place) and a chip names the place it folds by
// its aria-controls; below medium it is the element's own aria-label (the product's sheet), and a chip is told from another chip
// by its own words, as the census copies a control's name. Each is a claim, as the two marks are, and is taken whole, as it
// stands: no ending is cut and no two strings are matched in part. An empty string, or none, is no statement (says: null).
// The claims are the reading's own: read inside the page in the same call as the census they stand beside (claimsIn, below),
// since the owner's census copies an element's id only inside a description and copies neither of the other two.
const stated = v => typeof v === 'string' && v !== '' ? v : null;
export function stateOf(c, band = null, claims = null) {
  const seen = c.elements.filter(e => e.visible), by = new Map((claims ?? []).map(x => [x.i, x])), sheets = band === 'sheets';
  const panels = seen.filter(e => PANEL.includes(e.role)).map(e => ({i: e.i, role: e.role, name: nameOf(c, e), says: stated(sheets ? by.get(e.i)?.label : by.get(e.i)?.id), desc: e.desc, box: e.visible, flat: flat(e)}));
  const controls = seen.filter(e => e.target).map(e => ({i: e.i, tag: e.tag, name: e.target.name, disabled: e.target.disabled, reached: e.target.reached, box: e.visible, rect: e.rect}));
  // A control the census lists in a chip with no part in view is dropped by the filter above, and the chip then reads as one on
  // which the census lists no control with a part in view. What was dropped is kept beside it (unseen: what it is, its name, its
  // box), so that the reason can say so (ACTS.md, ruling 50, the third of the named limit). It decides nothing.
  const dropped = e => c.elements.filter(y => y.target && !y.visible && (y.ancestors ?? []).includes(e.i)).map(y => ({element: y.desc, name: y.target.name ?? '', rect: y.rect}));
  const chips = seen.filter(e => e.role === 'chip').map(e => { const t = controls.find(x => x.i === e.i) ?? controls.find(x => c.elements.find(y => y.i === x.i).ancestors.includes(e.i)), unseen = t ? [] : dropped(e);
    return {...(unseen.length ? {unseen} : {}), i: e.i, name: nameOf(c, e), says: stated(sheets ? t?.name : by.get(e.i)?.controls), desc: e.desc, control: t ? {i: t.i, name: t.name, box: t.box, disabled: t.disabled, pressable: !t.disabled && t.reached, desc: c.elements.find(y => y.i === t.i).desc, off: by.get(e.i)?.holds?.find(h => h.i === t.i) ?? null} : null}; });
  return {panels, chips, controls};
}
// Whether a press changed the page, which decides only whether the page is put back (by Escape, or by a load) and never which
// panel is which: what it compared before ruling 49, and the statements with it.
const sig = s => JSON.stringify([s.panels.map(p => [p.role, p.name, p.says]), s.chips.map(p => [p.name, p.says]), s.controls.map(x => [x.tag, x.name, x.box.map(Math.round)])]);
// A step of the chain: every open panel and every chip by its statement (name: null where it states nothing, with the element).
const lite = s => ({panels: s.panels.map(p => ({role: p.role, name: p.says, ...(p.says === null ? {element: p.desc} : {})})), chips: s.chips.map(p => ({name: p.says, ...(p.says === null ? {element: p.desc} : {}), ...(!p.control ? {control: 'none'} : stated(p.control.name) === null ? {control: 'unnamed', controlElement: p.control.desc} : {}), ...(p.unseen?.length ? {unseen: p.unseen} : {})}))});
// The panels of a state that state nothing, in words (ruling 49): never passed and never failed, so the fold clause is unproven.
export const UNSTATED = {wide: 'states no id', medium: 'states no id', sheets: 'states no aria-label'};
export const unstatedOf = (s, band, when) => s.panels.filter(p => p.says === null).map(p => ({element: p.desc, role: p.role, when, why: UNSTATED[band]}));
const centre = b => [Math.round(b[0] + b[2] / 2), Math.round(b[1] + b[3] / 2)];
// A CHIP NOBODY CAN PRESS (ruling 50). Three are read, each at rest, in the look the act already waits for: a chip in which the
// census lists no control with a part in view, a chip whose control the browser itself reports disabled, and a chip whose
// control states aria-disabled "true". No press is made on any of the three. The reason says which of the three was read, that no press was made, and
// carries the kit's line.
//   At wide and medium the page states which chip stands for the panel (its aria-controls), and the clause FAILS: the first
//   two cannot be pressed, and the third is the page's own statement against the kit's sentence.
//   Below medium nothing the page states ties a chip to a panel. The clause FAILS on one ground only: with the one press a
//   panel left and exactly ONE chip came, and that chip cannot be pressed. Either it stands for the panel (then "Pressing the
//   chip opens it again." fails) or it does not (then the panel that left shrank to no chip). Where two or more chips came
//   with the press that ground does not reach, and the clause is UNPROVEN: a chip stands for a panel only by the press.
// kind: which of the three, as the visit read it ('disabled': the census read the control disabled and the claims hold neither
// word for it, which the one call inside the page should never give).
export const KIT_CHIP = 'Pressing the chip opens it again.';
// The first of the three says what was read and no more (the lead, December 5, 2026, 6:43 PM MT): what the judge owner's census
// lists as a control, by its own test (census.mjs, targetSel, the two lines named), and that it lists none with a part in view
// on the chip or in it. It does not say bare that the chip holds no control, nor that nothing in it can be pressed: a chip that
// hears a press itself, and an element in it that hears one and is none of what the census lists, read the same, and no press
// is tried on the chip's own box (ACTS.md, ruling 50, named limit). The reading's own test holds the two lines as they stand.
const UNSEEN = 'is not seen to hold a control: the judge owner\'s census lists as a control a link with an href, a button, a form field, a summary, and an element with a pressable role, a tabindex other than -1 or contenteditable (tools/layoutcheck/census.mjs, lines 97 and 98), and at rest it lists none with a part in view on the chip or in it';
// The third of the named limit (the lead, December 5, 2026, 6:59 PM MT; ordered 8:15 PM MT): where the census does list a control
// in the chip, with no part in view, the reason says so after the words above: how many, what each is and its box, that no
// part of it is in view, and that the dropping is this reading's own filter. The result is as built.
const listedAt = x => x.element + (x.name ? ' "' + x.name + '"' : ' (no name)') + (Array.isArray(x.rect) ? ' at left ' + x.rect[0] + ', top ' + x.rect[1] + ', ' + x.rect[2] + ' wide and ' + x.rect[3] + ' high' : ' with no box given');
const DROPPED = 'this reading drops what has no part in view by its own filter (tools/layoutcheck/acts.mjs, stateOf, its first line)';
const unseenSays = list => UNSEEN + (list?.length ? '; it does list ' + list.length + ' there with no part in view, and ' + DROPPED + ', so no press is tried on it or on the chip\'s box: ' + list.map(listedAt).join('; ')
  + ' (px, ' + (list.length === 1 ? 'its box as the census gives it' : 'their boxes as the census gives them') + ')' : '');
export const noPressKind = control => !control ? 'no-control' : control.off?.browser ? 'browser-disabled' : control.off?.aria === 'true' ? 'aria-disabled' : 'disabled';
// What stopped the chain where no press was made on a chip, in the record's own words (the lead, December 5, 2026, 6:59 PM MT):
// "cannot be pressed" is said only where the page itself says it, the two disabled kinds. Where the census lists no control
// with a part in view on the chip or in it, that is said and no more. The fourth word is a guard no page reaches (ACTS.md, ruling 50).
export const stoppedSays = (chip, element, control, unseen = []) => { const who = 'the chip ' + (chip === null ? '(' + (element ?? 'a chip') + ')' : '"' + chip + '"'), kind = noPressKind(control);
  return kind === 'no-control' ? 'the census lists no control with a part in view on ' + who + ' or in it' + (unseen?.length ? ' (it lists ' + unseen.length + ' there with no part in view, dropped by this reading\'s own filter: ' + unseen.map(listedAt).join('; ') + ')' : '') + ', so no press was made'
    : kind === 'browser-disabled' ? who + ' holds a control that cannot be pressed: the browser reports it disabled (:disabled)'
    : kind === 'aria-disabled' ? who + ' holds a control that the page says is not to be pressed: it states aria-disabled "true"'
    : who + ' holds a control that the census reads disabled at rest, so no press was made'; };
export function noPressSays(n, band, config) {
  const row = config.motion.interactions.find(x => typeof x.moves === 'string' && x.moves.includes(KIT_CHIP)), c = n.control, sheets = band === 'sheets', P = '"' + n.panel + '"';
  const folds = row ? row.moves.replace(KIT_CHIP, '').trim() : '', el = n.element ?? 'a chip';
  const which = n.kind === 'no-control' ? unseenSays(n.unseen)
    : n.kind === 'browser-disabled' ? 'holds a control (' + c.element + ') that the browser itself reports disabled at rest (:disabled)' + (c.aria === 'true' ? ' and that states aria-disabled "true"' : '') + ': the browser gives it no press'
    : n.kind === 'aria-disabled' ? 'holds a control (' + c.element + ') that states aria-disabled "true" at rest: the page itself says it is not to be pressed'
    : 'holds a control (' + c.element + ') that the census reads disabled at rest';
  const kit = 'The kit: "' + KIT_CHIP + '" (config/showcase.json, ' + (row ? 'motion.interactions n ' + row.n + ', "' + row.name + '"' : 'motion.interactions') + '; ' + cite(50) + ').';
  if (!sheets) return {result: 'failed', words: 'The oldest panel ' + P + ' folded into a chip after press ' + n.afterPress + ', and the chip that names its place (' + el + ', aria-controls "' + n.chip + '") ' + which + '. No press was made. ' + kit};
  const words = n.chip === null ? '' : ', words "' + n.chip + '"';
  if (n.came === 1) return {result: 'failed', words: 'After press ' + n.afterPress + ' the panel ' + P + ' left the view and exactly one chip came with that press (' + el + words + '). It ' + which + '. No press was made. '
    + 'Either that chip stands for ' + P + ', and then ' + (n.kind === 'no-control' ? 'the census lists no control ' + (n.unseen?.length ? 'with a part in view ' : '') + 'to press it by and open it again' : 'it cannot be pressed to open it again') + '; or it does not, and then the panel that left folded into no chip' + (folds ? ' (the same row: "' + folds + '")' : '') + ': the kit\'s line fails both ways. ' + kit};
  return {result: 'unproven', words: 'After press ' + n.afterPress + ' the panel ' + P + ' left the view and ' + (n.came ?? 'an unknown number of') + ' chips came with that press. The one the judge would press (' + el + words + ') ' + which + '. No press was made. '
    + 'Below medium a chip stands for a panel only by the press (' + cite(49) + '): with more than one chip come, the judge cannot say that the one it cannot press is the one that stands for ' + P + ', so the clause is neither passed nor failed (' + cite(50) + ').'};
}

// ---- the caps and the chain ----
// The caps are the judge's own: layout.panels (main, supporting; below the medium breakpoint a "sheet" is the main panel), and
// at medium one panel in all (smallerScreens/one-panel-at-a-time). The band is the tuple's, the judge owner's (inventory.mjs,
// bandOf: wide only at the wide width and layout.breakpoints.wideMinHeight together); the reading makes none of its own.
const group = role => role === 'supporting' ? 'supporting' : 'main';
export function capsOf(config, band) {
  const cap = {main: config.layout.panels.main, supporting: config.layout.panels.supporting}, all = band === 'medium' ? 1 : null;
  const count = s => ({main: s.panels.filter(p => group(p.role) === 'main').length, supporting: s.panels.filter(p => p.role === 'supporting').length, all: s.panels.length});
  return {cap, all, count,
    full: (s, role) => all !== null ? count(s).all >= all : count(s)[group(role)] >= cap[group(role)],
    over: s => { const n = count(s); return n.main > cap.main || n.supporting > cap.supporting || (all !== null && n.all > all); },
    counted: (s, role) => all !== null ? s.panels : s.panels.filter(p => group(p.role) === group(role)),
    words: 'caps: ' + cap.main + ' main and ' + cap.supporting + ' supporting' + (all !== null ? ', and in the medium band (the judge\'s, from the window) ' + all + ' panel in all' : '') + '; ' + cite(23),
    say: s => { const n = count(s); return n.main + ' main and ' + n.supporting + ' supporting open'; }};
}
// steps: the resting view first, then one for each press of the chain: {kind: 'rest' | 'open' | 'chip', panels: [{role, name}],
// chips: [{name}], reopens?}. Age is what the judge saw: every panel of the resting view is older than any it saw open; among the
// panels of the resting view the judge saw no order, so any of them may be "the oldest" there (ties: true says this happened).
export function chainVerdict(steps, band, config) {
  const caps = capsOf(config, band), age = new Map(steps[0].panels.map(p => [p.name, 0])), out = {reached: false, faults: [], unclear: [], folds: 0, reopened: 0, ties: false, pending: null, came: null, events: []};
  const names = s => s.panels.map(p => p.name), sheets = band === 'sheets';
  // A panel that states nothing cannot be told across a press: nothing is said of the chain (ruling 49).
  for (const [k, s] of steps.entries()) for (const p of s.panels) if (p.name === null || p.name === undefined) out.unclear.push('the panel ' + (p.element ?? 'of role ' + p.role) + ' ' + UNSTATED[band] + (k ? ' after press ' + k : ' at rest') + ', so the judge cannot tell which panel it is across a press (' + cite(49) + ')');
  if (out.unclear.length) return out;
  // The chips that came with this press: a chip that states something, by its statement; chips that state nothing, by their count.
  const mute = s => s.chips.filter(c => c.name === null || c.name === undefined);
  const freshOf = (prev, cur) => [...cur.chips.filter(c => c.name !== null && c.name !== undefined && !prev.chips.some(x => x.name === c.name)), ...mute(cur).slice(mute(prev).length)];
  for (const [k, s] of steps.entries()) if (new Set(names(s)).size !== s.panels.length) out.unclear.push('two open panels carry one name after press ' + k + ' (' + names(s).join(', ') + '); the judge cannot tell which is the oldest');
  if (out.unclear.length) return out;
  // Two chips of one view that state the same thing (below medium the same words; at wide and medium the same place by
  // their aria-controls): the reading does not choose between them, and says nothing of the chain (ruling 49).
  for (const [k, s] of steps.entries()) { const said = s.chips.map(c => c.name).filter(n => n !== null && n !== undefined), twice = said.find((n, j) => said.indexOf(n) !== j);
    if (twice !== undefined) out.unclear.push('two chips ' + (sheets ? 'carry the same words' : 'name the same place by their aria-controls') + ' "' + twice + '" ' + (k ? 'after press ' + k : 'at rest') + ': the judge does not choose between them (' + cite(49) + ')'); }
  if (out.unclear.length) return out;
  // The oldest of those that count toward the cap that was full, as the judge saw them open.
  const check = (prev, cur, k, role, what) => {
    const gone = names(prev).filter(n => !names(cur).includes(n)), fresh = freshOf(prev, cur);
    if (caps.over(cur) || !gone.length) { out.faults.push(what + ' and nothing folded: ' + caps.say(cur) + ' (' + caps.words + ')'); return; }
    const counted = caps.counted(prev, role).map(p => p.name), least = Math.min(...counted.map(n => age.get(n))), oldest = counted.filter(n => age.get(n) === least);
    if (gone.length !== 1 || !oldest.includes(gone[0])) { out.faults.push(what + ' and ' + gone.map(n => '"' + n + '"').join(' and ') + ' left the view, not the oldest (' + oldest.map(n => '"' + n + '"').join(' or ') + ')'); return; }
    if (oldest.length > 1) out.ties = true;
    for (const n of gone) age.delete(n);
    // Below medium a chip is told from another chip by its words alone. A chip that stands after the press with the very words
    // a chip carried before it may have stayed, or may have come as that one left: the judge cannot tell the two apart, so it
    // has not seen that no chip stands for the panel. Unproven, never failed (ruling 51).
    const stood = sheets && !fresh.length ? cur.chips.find(c => c.name !== null && c.name !== undefined && prev.chips.some(x => x.name === c.name)) : null;
    if (stood) { out.unclear.push(what + ' and "' + gone[0] + '" left the view; no chip with words of its own came, and a chip stands there after the press with the very words "' + stood.name + '" that a chip carried before it: the judge cannot tell a chip that came from one that stayed, so it has not seen that no chip stands for "' + gone[0] + '" (' + cite(51) + ')'); return; }
    if (!fresh.length) { out.faults.push(what + ' and "' + gone[0] + '" left the view, but no chip stands for it'); return; }
    // Which chip stands for it (ruling 49). At wide and medium the page states it: the chip whose aria-controls is the place's
    // id, word for word. Below medium nothing states it: the chip that came with the fold is pressed next, and stands for the
    // panel only if that press brings up a sheet whose own aria-label is, word for word, the one that left.
    let chip = fresh[0];
    if (!sheets) { chip = fresh.find(c => c.name === gone[0]);
      if (!chip && fresh.some(c => c.name === null || c.name === undefined)) { out.unclear.push(what + ' and "' + gone[0] + '" left the view; a chip came (' + (fresh.find(c => c.name === null || c.name === undefined).element ?? 'a chip') + ') that names no place (it has no aria-controls), so the page does not state that it stands for "' + gone[0] + '" (' + cite(49) + ')'); return; }
      if (!chip) { out.faults.push(what + ' and "' + gone[0] + '" left the view, but no chip stands for it: the chip that came names ' + fresh.map(c => '"' + c.name + '"').join(' and ') + ' by its aria-controls (' + cite(49) + ')'); return; } }
    // A chip that came below medium and carries no words. Where the census lists no control with a part in view on it or in
    // it, the visit says so and which of the three it read, and no more (ruling 50). Where it holds a control that only
    // lacks a name, a visitor can press it and this judge, which tells a chip by the name of its control, does not: unproven.
    const wordless = sheets && (chip.name === null || chip.name === undefined);
    if (wordless && chip.control !== 'none') { out.unclear.push(what + ' and "' + gone[0] + '" left the view; a chip came (' + (chip.element ?? 'a chip') + ') that holds no control with a name, so it cannot be pressed to show which panel it stands for (' + cite(49) + ')'
      + (chip.control === 'unnamed' ? '; a control without a name was found in it (' + chip.controlElement + '): a visitor can press it, and this judge, which tells a chip below medium by the name of its control, does not (' + cite(50) + ')' : '')); return; }
    // How many chips came with this press is kept beside the chip to be pressed (came): below medium the three of ruling 50 fail
    // only where it is one.
    out.folds++; out.pending = {panel: gone[0], chip: wordless ? null : chip.name, ...(wordless ? {element: chip.element ?? null} : {}), ...(chip.unseen?.length ? {unseen: chip.unseen} : {})}; out.came = fresh.length; out.events.push('press ' + k + ': ' + what + ', "' + gone[0] + '" folded into a chip');
  };
  for (let k = 1; k < steps.length; k++) {
    const prev = steps[k - 1], cur = steps[k], added = cur.panels.filter(p => !names(prev).includes(p.name)), freshChips = freshOf(prev, cur);
    if (cur.kind === 'open') {
      if (!added.length && !freshChips.length) { out.events.push('press ' + k + ': nothing opened'); continue; }
      if (!added.length) { out.reached = true; out.faults.push('press ' + k + ' asked for a further panel; none opened and a chip ' + (freshChips[0].name === null || freshChips[0].name === undefined ? '(' + (freshChips[0].element ?? 'one that names no place') + ')' : '"' + freshChips[0].name + '"') + ' appeared: what was folded is the panel asked for, not the oldest'); break; }
      const role = added[0].role, wasFull = caps.full(prev, role);
      for (const p of added) age.set(p.name, k);
      if (!wasFull && !caps.over(cur)) { out.events.push('press ' + k + ': "' + added[0].name + '" opened within the caps'); continue; }
      out.reached = true; check(prev, cur, k, role, 'a further panel "' + added[0].name + '" opened');
    } else {
      out.pending = null; out.came = null;
      const back = cur.panels.find(p => p.name === cur.reopens);
      // Failed only where the press is shown to have landed on that chip (the page's own hit test at the point pressed named
      // it, step.landed) and the view was read after the kit's wait for rest (ruling 49). A step that says the press did not land is never failed.
      if (cur.landed === false) { out.unclear.push('press ' + k + ': the press on the chip of "' + cur.reopens + '" is not shown to have landed on it (' + cite(49) + ')'); break; }
      if (!back) { out.faults.push('press ' + k + ': the chip of "' + cur.reopens + '" was pressed' + (cur.landed && cur.at ? ' at ' + cur.at.join(',') + ', where the page\'s own hit test named it,' : '') + ' and did not open it again' + (cur.landed ? ' (' + cite(49) + ')' : '')); break; }
      age.set(back.name, k); out.reopened++;
      const others = {...prev, panels: prev.panels};
      if (caps.full(others, back.role)) check(prev, cur, k, back.role, 'the chip opened "' + back.name + '" again');
      else out.events.push('press ' + k + ': the chip opened "' + back.name + '" again');
    }
    if (out.faults.length) break;
  }
  return out;
}

// ---- pictures: {data, width, height} of three channels, with x and y the window's point at which the picture begins ----
const sum3 = (p, i) => p.data[i] + p.data[i + 1] + p.data[i + 2];
const at = (p, x, y) => x < p.x || y < p.y || x >= p.x + p.width || y >= p.y + p.height ? -1 : ((y - p.y) * p.width + (x - p.x)) * 3;
// The ink of a box: how far the picture with its text differs from the picture without it, summed over the box.
export function inkIn(shown, hidden, box) {
  let s = 0;
  for (let y = Math.floor(box[1]); y < Math.ceil(box[3]); y++) for (let x = Math.floor(box[0]); x < Math.ceil(box[2]); x++) {
    const a = at(shown, x, y), b = at(hidden, x, y); if (a < 0 || b < 0) continue;
    s += Math.abs(shown.data[a] - hidden.data[b]) + Math.abs(shown.data[a + 1] - hidden.data[b + 1]) + Math.abs(shown.data[a + 2] - hidden.data[b + 2]);
  }
  return s;
}
// The heart's box is the scene's own word: heart.outline of its readout, left, top, right, bottom in px of the window (ruling 27).
// It is never guessed from pixels: with no readout, or an outline that is not four finite numbers, there is no box, and `why` says which.
export function heartBox(readout) {
  if (!readout) return {box: null, why: 'the scene gave no readout'};
  if (readout.error) return {box: null, why: 'the scene\'s readout threw (' + String(readout.error).slice(0, 120) + ')'};
  const o = readout.heart?.outline ?? readout.outline;
  if (!Array.isArray(o) || o.length !== 4 || !o.every(v => typeof v === 'number' && Number.isFinite(v))) return {box: null, why: 'the readout\'s heart.outline is not four finite numbers (' + JSON.stringify(o ?? null).slice(0, 80) + ')'};
  return {box: [...o], why: null};
}
// The part of the canvas (x, y, width, height) that lies inside the heart's box (left, top, right, bottom): x, y, width, height, or null.
export function areaOf(canvas, box) {
  const l = Math.max(canvas[0], box[0]), t = Math.max(canvas[1], box[1]), r = Math.min(canvas[0] + canvas[2], box[2]), b = Math.min(canvas[1] + canvas[3], box[3]);
  return r > l && b > t ? [l, t, r - l, b - t] : null;
}
const boxSays = b => b ? b.map(v => Math.round(v * 10) / 10).join(',') : 'none';
// Tissue: a pixel whose three channels add up to more than the judge's own bodySum (outline.mjs) in the picture at rest, inside
// the area given: the heart's canvas inside the heart's box (areaOf). The pixel test finds no box of its own; it only picks the two
// points for the pointer, on the middle line of the tissue found there, a quarter and three quarters along its longer side.
export function tissueOf(pic, canvas) {
  const l = Math.max(pic.x, Math.ceil(canvas[0])), t = Math.max(pic.y, Math.ceil(canvas[1])), r = Math.min(pic.x + pic.width, Math.floor(canvas[0] + canvas[2])), b = Math.min(pic.y + pic.height, Math.floor(canvas[1] + canvas[3]));
  const is = (x, y) => x >= l && x < r && y >= t && y < b && sum3(pic, at(pic, x, y)) > STAGE.bodySum;
  let x0 = r, y0 = b, x1 = -1, y1 = -1, n = 0;
  for (let y = t; y < b; y++) for (let x = l; x < r; x++) if (is(x, y)) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (!n) return null;
  const w = x1 - x0 + 1, h = y1 - y0 + 1, level = w >= h, mid = level ? Math.round((y0 + y1) / 2) : Math.round((x0 + x1) / 2);
  const pick = f => { const want = Math.round(level ? x0 + w * f : y0 + h * f);
    for (let d = 0; d < Math.max(w, h); d++) for (const s of [want - d, want + d]) { const p = level ? [s, mid] : [mid, s]; if (is(p[0], p[1])) return p; } return null; };
  const p1 = pick(0.25), p2 = pick(0.75);
  return {box: [x0, y0, x1 + 1, y1 + 1], pixels: n, points: p1 && p2 ? [p1, p2] : null, bounds: [l, t, r, b], is};
}
// The light on the tissue with the pointer at one point: pixels of tissue that rose by `levels` or more in any channel against the
// picture at rest, farther than `ringPx` from the pointer. The largest joined body of them must be `acrossPx` wide or tall; their
// middle must lie nearer this point than the other one.
// `canvas` here is the area tissue is looked for in: the heart's canvas inside the heart's box.
export function lightAt({parked, shot, canvas, pointer, other, rule = ACTS.light}) {
  const tis = tissueOf(parked, canvas); if (!tis) return null;
  const [l, t, r, b] = tis.bounds, W = r - l, H = b - t, lit = new Uint8Array(W * H); let n = 0, sx = 0, sy = 0, ring = 0;
  for (let y = t; y < b; y++) for (let x = l; x < r; x++) {
    if (!tis.is(x, y)) continue;
    const i = at(parked, x, y), j = at(shot, x, y); if (j < 0) continue;
    if (Math.max(shot.data[j] - parked.data[i], shot.data[j + 1] - parked.data[i + 1], shot.data[j + 2] - parked.data[i + 2]) < rule.levels) continue;
    if (Math.hypot(x + 0.5 - pointer[0], y + 0.5 - pointer[1]) <= rule.ringPx) { ring++; continue; }
    lit[(y - t) * W + (x - l)] = 1; n++; sx += x + 0.5; sy += y + 0.5;
  }
  let across = 0; const stack = new Int32Array(W * H);
  for (let i = 0; i < W * H; i++) { if (lit[i] !== 1) continue;
    let top = 0, x0 = W, y0 = H, x1 = -1, y1 = -1; stack[top++] = i; lit[i] = 2;
    while (top) { const k = stack[--top], x = k % W, y = (k - x) / W; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if ((dx || dy) && X >= 0 && Y >= 0 && X < W && Y < H && lit[Y * W + X] === 1) { lit[Y * W + X] = 2; stack[top++] = Y * W + X; } } }
    across = Math.max(across, x1 - x0 + 1, y1 - y0 + 1); }
  const mid = n ? [sx / n, sy / n] : null;
  return {litPx: n, litInsideRingPx: ring, acrossPx: across, middle: mid ? mid.map(v => Math.round(v * 10) / 10) : null, nearerItsOwnPoint: !!mid && dist(mid, pointer) < dist(mid, other)};
}
// The light on the nearest edge of glass: of the open panels the one whose drawn outline is nearest the pointer, and its edge
// nearest the pointer. Where the nearest point is a corner two edges are equally near (within `cornerPx`, 1 px, provisional), and
// the better lit of the two is read. Inside the panel, within `bandPx` of the edge, the pixels that rose by `levels` or more are laid along the edge;
// `acrossPx` places of it must be lit.
export function glassAt({parked, shot, panels, pointer, rule = ACTS.light}) {
  let near = null; const sides = ['top', 'right', 'bottom', 'left'], m = rule.bandPx + 1;
  for (const p of panels) { const v = pts(p.quad); for (let k = 0; k < 4; k++) { const d = toSegment(pointer, v[k], v[(k + 1) % 4]).d; if (!near || d < near.d) near = {d, p}; } }
  if (!near) return null;
  const v = pts(near.p.quad); let best = null;
  for (let k = 0; k < 4; k++) {
    const a = v[k], b = v[(k + 1) % 4]; if (toSegment(pointer, a, b).d > near.d + rule.cornerPx) continue;
    const along = new Set();
    for (let y = Math.floor(Math.min(a[1], b[1]) - m); y <= Math.ceil(Math.max(a[1], b[1]) + m); y++) for (let x = Math.floor(Math.min(a[0], b[0]) - m); x <= Math.ceil(Math.max(a[0], b[0]) + m); x++) {
      const i = at(parked, x, y), j = at(shot, x, y); if (i < 0 || j < 0) continue;
      const c = [x + 0.5, y + 0.5], s = toSegment(c, a, b); if (s.d > rule.bandPx || !withinQuad(c, near.p.quad)) continue;
      if (Math.max(shot.data[j] - parked.data[i], shot.data[j + 1] - parked.data[i + 1], shot.data[j + 2] - parked.data[i + 2]) >= rule.levels) along.add(Math.round(s.along));
    }
    if (!best || along.size > best.litAlongPx) best = {panel: near.p.name, edge: sides[k], edgePx: Math.round(dist(a, b)), fromPointerPx: Math.round(near.d), litAlongPx: along.size};
  }
  return best;
}
// The same ink at the core of the strokes: of the pixels of a box that show any ink, the ink of the one that stands at the 99th
// part of a hundred. THE CORE DECIDES the dimming (ACTS.md, ruling 24, provisional until the look
// sample); the sum above is printed beside it and decides nothing. The cause, measured on this reading's own pages: the sum moves
// when the browser changes how it smooths letters. A flat panel that takes an opacity loses the coloured edges of its letters
// (4,082 such pixels at rest, 0 while dimmed), and a panel dimmed to exactly 0.8 then reads 0.756 by the sum and 0.801 at the
// core. The limit did not move: 0.05 either side of 1 - othersDim.
export function inkCore(shown, hidden, box) {
  const v = [];
  for (let y = Math.floor(box[1]); y < Math.ceil(box[3]); y++) for (let x = Math.floor(box[0]); x < Math.ceil(box[2]); x++) {
    const a = at(shown, x, y), b = at(hidden, x, y); if (a < 0 || b < 0) continue;
    const d = Math.abs(shown.data[a] - hidden.data[b]) + Math.abs(shown.data[a + 1] - hidden.data[b + 1]) + Math.abs(shown.data[a + 2] - hidden.data[b + 2]); if (d > 0) v.push(d);
  }
  v.sort((p, q) => p - q); return v.length ? v[Math.floor((v.length - 1) * 0.99)] : 0;
}
// How many pixels of a box differ by the judge's own `differ` levels or more between two pictures.
export function changedPx(a, b, box) {
  let n = 0;
  for (let y = Math.floor(box[1]); y < Math.ceil(box[3]); y++) for (let x = Math.floor(box[0]); x < Math.ceil(box[2]); x++) { const i = at(a, x, y), j = at(b, x, y); if (i < 0 || j < 0) continue;
    if (Math.abs(a.data[i] - b.data[j]) >= STAGE.differ || Math.abs(a.data[i + 1] - b.data[j + 1]) >= STAGE.differ || Math.abs(a.data[i + 2] - b.data[j + 2]) >= STAGE.differ) n++; }
  return n;
}

// ---- the glass half: the pointer resting in an open panel lights that panel's nearest edge (ACTS.md, rulings 30 to 33) ----
// Pure: pictures and corners in, figures and a verdict out. A picture here is {pic, quad}: the pixels, and the panel's corners as
// drawn, read beside that picture. The edges of a quad are numbered as its corners run: 0 top, 1 right, 2 bottom, 3 left.
const SIDES = ['top', 'right', 'bottom', 'left'];
const middle = v => [(v[0][0] + v[1][0] + v[2][0] + v[3][0]) / 4, (v[0][1] + v[1][1] + v[2][1] + v[3][1]) / 4];
export function nearestEdge(quad, point) {
  const v = pts(quad); let best = null;
  for (let k = 0; k < 4; k++) { const d = toSegment(point, v[k], v[(k + 1) % 4]).d; if (!best || d < best.d) best = {k, edge: SIDES[k], d}; }
  return best;
}
// The pointer's four places in a panel: from the middle of each edge toward the panel's middle, by a quarter of its shorter side.
export function edgePoints(quad) {
  const v = pts(quad), c = middle(v), len = k => dist(v[k], v[(k + 1) % 4]), inward = Math.min((len(0) + len(2)) / 2, (len(1) + len(3)) / 2) / 4;
  return [0, 1, 2, 3].map(k => { const m = [(v[k][0] + v[(k + 1) % 4][0]) / 2, (v[k][1] + v[(k + 1) % 4][1]) / 2], d = dist(c, m) || 1; return [Math.round(m[0] + (c[0] - m[0]) * inward / d), Math.round(m[1] + (c[1] - m[1]) * inward / d)]; });
}
// Along how many px of its edge k picture a is brighter than picture b, by `levels` or more in any channel, in the band of
// `bandPx` inside the edge. The band is laid in each picture from that picture's own corners: a place is so far along the edge
// (a share of it) and so many px inside it, and the same place is looked up in both. So a panel that stands elsewhere in the
// second picture, turned or moved, is compared edge to edge and not pixel of the window to pixel of the window. seenAlongPx:
// along how many px of the edge the whole band lay inside both pictures; a place outside a picture is not seen, and not dark.
export function edgeBrighter(a, b, k, rule = ACTS.light) {
  const place = (quad, t, d) => { const v = pts(quad), p = v[k], q = v[(k + 1) % 4], c = middle(v), l = dist(p, q) || 1; let n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
    if ((c[0] - p[0]) * n[0] + (c[1] - p[1]) * n[1] < 0) n = [-n[0], -n[1]]; return [Math.floor(p[0] + t * (q[0] - p[0]) + d * n[0]), Math.floor(p[1] + t * (q[1] - p[1]) + d * n[1])]; };
  const v = pts(a.quad), L = Math.round(dist(v[k], v[(k + 1) % 4])); let lit = 0, most = 0, seen = 0;
  for (let s = 0; s < L; s++) { let on = false, whole = true;
    for (let d = 0.5; d < rule.bandPx; d++) { const pa = place(a.quad, (s + 0.5) / L, d), pb = place(b.quad, (s + 0.5) / L, d), i = at(a.pic, pa[0], pa[1]), j = at(b.pic, pb[0], pb[1]); if (i < 0 || j < 0) { whole = false; continue; }
      const up = Math.max(a.pic.data[i] - b.pic.data[j], a.pic.data[i + 1] - b.pic.data[j + 1], a.pic.data[i + 2] - b.pic.data[j + 2]); if (up > most) most = up; if (up >= rule.levels) on = true; }
    if (whole) seen++; if (on) lit++; }
  return {litAlongPx: lit, edgePx: L, seenAlongPx: seen, mostLevels: most};
}
// The unmoved pair stands apart by the time that stood between the two pictures it sits beside, and by no less than 1,000 ms.
export const unmovedGapMs = betweenMs => Math.max(betweenMs, ACTS.glass.unmovedLeastMs);
// A POINT NOT ON TOP (ACTS.md, ruling 41). Three places are tried at ONE point each and no other: the point of an edge in the
// glass walk, the middle of the page's Pause, the middle of a depth-1 control of the resting view. Where something else stands
// on top at that point the place is "not reached": it is not pressed and not read. places: {place: 'edge' | 'pause' | 'control',
// what, at, cover}; cover is the element on top there, as the page names it (coverAt). The words carry the count first, then
// every place with its point and what covers it.
const UNNAMED = 'an element that was not named';
export function notReached(places) {
  for (const p of places) if (typeof p.cover !== 'string' || !p.cover) throw Error('a place not reached names what covers it: ' + JSON.stringify(p));
  return {count: places.length, places, words: 'points not on top: ' + places.length + (places.length ? ' (' + places.map(p => p.what + (p.at ? ' at ' + p.at.join(',') : '') + ' under ' + p.cover).join('; ')
    + '); each was tried at ONE place and no other, and is not reached: it is not pressed and not read, and a clause that bears on it is unproven on this view unless a place that was read failed (' + cite(41) + ')' : '')};
}
// A clause that bears on a place not reached: never satisfied and never let off; what was read and failed stays failed.
export const underNotReached = (result, count) => count > 0 && result !== 'failed' ? 'unproven' : result;
// The verdict of the glass half, from one row for every edge of every open panel (glassRows). An edge is READ where its point
// and the opposite point are on top, every picture of it came steady, it lay wholly in its pictures, and the unmoved pair is
// quiet on it. Every edge read
// brighter along `acrossPx` or more against the opposite place, and no edge unproven: satisfied. One edge read that is not:
// failed, whatever else is unproven (unproven hides no failure). Else unproven: one edge with a picture never steady or a point
// out of place, not wholly in its pictures, or changing by itself; or no pair of opposite points on top. An edge whose point or
// opposite point is not on top is NOT REACHED: it is counted apart (notOnTop), named with what stands on its point, and the half
// is unproven on that view though every edge that was read lit (ACTS.md, ruling 41, which overrules the last sentence of ruling
// 32). covered: one place for every point not on top, once (the opposite edge is not reached by the same point).
// No row: no panel is open. The reason prints the three counts and every edge with its own word and figures.
export function glassHalf(rows, rule = ACTS.light) {
  const S = ACTS.settle, how = ' Each edge is read against the picture with the pointer at the opposite point of the same panel, each picture in the band of ' + rule.bandPx + ' px inside its own edge as its own corners lay it, and never against the picture at rest: a panel that turns to the pointer differs from rest along its whole edge with no light at all (' + cite(32) + '; brighter by ' + rule.levels + ' levels along ' + rule.acrossPx + ' px: ' + prov(8) + '). Beside each figure stands the same measure between two pictures with the pointer unmoved, as far apart as the two pictures of the figure and no less than ' + ACTS.glass.unmovedLeastMs + ' ms (' + prov(33) + '). ' + steadySays(S);
  if (!rows.length) return {result: 'none', read: 0, unproven: 0, notOnTop: 0, why: 'no panel is open at rest, so the pointer has no glass to rest in and no edge to light; the kit asks the edge only over glass (' + cite(31) + ')', covered: []};
  // What each edge is: its point or the opposite one not on top; else unproven (not pictured, unsteady or out of place, not wholly seen, or changing by itself); else read.
  const state = r => !(r.onTop && r.oppositeOnTop) ? 'covered' : r.nearPx === null ? 'unpictured' : !r.steady || r.misplaced ? 'unsteady' : r.seenPx !== r.edgePx ? 'unseen' : r.unmovedPx >= rule.acrossPx ? 'self' : 'read';
  const is = name => rows.filter(r => state(r) === name), read = is('read'), dark = read.filter(r => r.nearPx < rule.acrossPx), covered = is('covered'), unproven = rows.length - read.length - covered.length, q = n => '"' + n + '"', names = list => list.map(r => r.edge + ' of ' + q(r.panel)).join(', ');
  const word = {covered: 'not reached', unpictured: 'UNPROVEN, not pictured', unsteady: 'UNPROVEN', unseen: 'UNPROVEN, it did not lie wholly in its pictures', self: 'UNPROVEN, the page changes by itself there', read: 'read'};
  const says = r => 'the ' + r.edge + ' edge of ' + q(r.panel) + ', ' + word[state(r)] + ': ' + (!r.onTop ? 'its point' + (r.at ? ' at ' + r.at.join(',') : '') + ' is not on top (' + (r.cover ?? UNNAMED) + ' stands on it)' : !r.oppositeOnTop ? 'the opposite point is not on top (' + (r.oppositeCover ?? UNNAMED) + ' stands on it)' : r.nearPx === null ? 'a picture of it was not kept'
    : (r.misplaced ? 'as the panel was drawn with the pointer in it, its point or the opposite one was not on top or lay nearer another edge; ' : '') + (!r.steady ? 'a picture never came steady in ' + S.boundMs + ' ms; ' : '') + (r.seenPx !== r.edgePx ? 'seen along ' + (r.seenPx ?? 'no known') + ' px of it only; ' : '') + 'brighter along ' + r.nearPx + ' px of ' + r.edgePx + ' (the two pictures ' + r.gapMs + ' ms apart; the far edge ' + r.farPx + ' px, which decides nothing; pointer unmoved, ' + r.unmovedMs + ' ms apart: ' + r.unmovedPx + ' px; corners ' + r.fromRestPx + ' px from rest, steady ' + (r.steadyMs ?? []).join(', ') + ' ms after the pointer came)');
  const places = rows.filter(r => !r.onTop).map(r => ({place: 'edge', what: 'the ' + r.edge + ' edge of ' + q(r.panel), at: r.at ?? null, cover: r.cover ?? UNNAMED})), cov = notReached(places);
  const all = ' Of ' + rows.length + ' edges: edges read ' + read.length + ', unproven ' + unproven + ', with a point not on top ' + covered.length + '. ' + rows.map(says).join('; ') + '.' + (cov.count ? ' By place, ' + cov.words + '.' : '') + how;
  const out = (result, head) => ({result, read: read.length, unproven, notOnTop: covered.length, why: head + '.' + all, covered: places});
  if (dark.length) return out('failed', 'the nearest edge of glass did not light (' + names(dark) + ')');
  if (is('self').length) return out('unproven', 'the page changes by itself: with the pointer unmoved, two pictures alone differ by the rule\'s ' + rule.levels + ' levels along ' + rule.acrossPx + ' px or more (' + names(is('self')) + '), so nothing is read of the pointer there');
  if (is('unsteady').length) return out('unproven', 'a picture of the glass never came steady in ' + S.boundMs + ' ms, or a point of it was not on top or lay nearer another edge as the panel was drawn (' + names(is('unsteady')) + '), so that edge was not read');
  if (is('unseen').length) return out('unproven', 'an edge did not lie wholly in its pictures (' + names(is('unseen')) + '), so it was not read: what was not seen is not called dark');
  if (is('unpictured').length) return out('unproven', 'a picture of an edge was not kept (' + names(is('unpictured')) + '), so it was not read');
  if (!read.length) return out('unproven', 'no pair of opposite points is on top in any open panel, so there is no glass reading; an open panel at rest with no glass reading is never satisfied (' + cite(31) + ')');
  if (covered.length) return out('unproven', plural(covered.length, 'edge') + (covered.length === 1 ? ' was' : ' were') + ' not reached (' + names(covered) + '), so the glass half is unproven on this view, though every edge that was read (' + read.length + ') was brighter along ' + rule.acrossPx + ' px or more than with the pointer at the opposite point (' + cite(41) + ')');
  return out('satisfied', 'with the pointer resting in the glass, every edge read (' + read.length + ') was brighter along ' + rule.acrossPx + ' px or more than with the pointer at the opposite point, and no edge is unproven');
}
// The tissue half, from one row for each of the pointer's two places on the tissue: lightAt's figures against the picture with
// the pointer parked, and unmovedAcrossPx, the same measure between two pictures with the pointer unmoved.
export function tissueHalf(points, rule = ACTS.light) {
  if (points.some(p => p.unmovedAcrossPx >= rule.acrossPx)) return {result: 'unproven', why: 'the page changes by itself: with the pointer unmoved on the tissue, two pictures alone differ by a body ' + Math.max(...points.map(p => p.unmovedAcrossPx)) + ' px across, and ' + rule.acrossPx + ' px is the rule, so nothing is read of the pointer there (' + prov(33) + ')'};
  if (!points.every(p => p.acrossPx >= rule.acrossPx)) return {result: 'failed', why: 'no light crossed the tissue'};
  if (!points.every(p => p.nearerItsOwnPoint)) return {result: 'failed', why: 'the light on the tissue did not follow the pointer'};
  return {result: 'satisfied', why: 'the pointer carried a light across the tissue, and it followed'};
}
// The clause from its two halves. held is the readout's frame.frozen, true or false, and nothing else: on a held frame the
// clause is unproven whatever the pixels read (ruling 34). Live, a half that failed fails it; else a half unproven leaves it
// unproven; glass 'none' (no panel open at rest) leaves it to the tissue half alone (ruling 31).
export function lightClause({held, tissue, glass}) {
  if (typeof held !== 'boolean') throw Error('held is the readout\'s frame.frozen, true or false; where the readout does not say, the clause is not judged by this table');
  if (held) return 'unproven';
  return [tissue, glass].includes('failed') ? 'failed' : [tissue, glass].includes('unproven') ? 'unproven' : 'satisfied';
}
// A point is taken only where it lies inside the box read before the picture and the box read after it (ruling 35).
const four = o => Array.isArray(o) && o.length === 4 && o.every(v => typeof v === 'number' && Number.isFinite(v));
export const inBoth = (point, before, after) => [before, after].every(b => four(b) && point[0] >= b[0] && point[0] < b[2] && point[1] >= b[1] && point[1] < b[3]);

// ---- the reset, which belongs to no clause until the judge owner's list names it (ACTS.md, rulings 36 and 37) ----
// By key. rest: heart.outline at rest on the held page; held: heart.outline while the drag was held; reads: what the readout
// said after the key, in order, {ms, atRest, outline}. The page's own word is waited for: frame.atRest true on two reads, one
// after the other. That word proves nothing by itself (it is true of a heart that stands turned and still); the outline then
// decides, and equal is equal: no number of the judge's stands between.
export function resetByKey({rest, held, reads}) {
  const S = ACTS.settle, same = (a, b) => four(a) && four(b) && a.every((v, i) => v === b[i]), show = o => JSON.stringify(o ?? null), U = why => ({result: 'unproven', atMs: null, why: why + ' (' + cite(36) + ')'});
  if (!four(rest)) return U('no outline at rest was read on the held page (' + show(rest) + '), so there is nothing to compare with');
  if (!four(held)) return U('no outline was read while the drag was held (' + show(held) + '), so it is not known that the heart left its place');
  if (same(held, rest)) return U('the drag did not move the heart\'s outline (' + show(held) + ' held and at rest), so there was nothing for the key to bring back and an outline equal to rest would rest on nothing');
  if (!reads.length) return U('the readout was not asked after the key');
  if (reads.some(r => typeof r.atRest !== 'boolean')) return U('no frame.atRest in the readout, so the page does not say when it is at rest');
  for (let k = 1; k < reads.length; k++) if (reads[k - 1].atRest && reads[k].atRest) { const r = reads[k], head = 'the page said it was at rest (frame.atRest on two reads, the second ' + r.ms + ' ms after the key) and its outline ' + show(r.outline);
    return same(r.outline, rest) ? {result: 'satisfied', atMs: r.ms, why: head + ' is equal to the outline at rest (' + cite(36) + ')'} : {result: 'failed', atMs: r.ms, why: head + ' is not the outline at rest ' + show(rest) + ' (' + cite(36) + ')'}; }
  return {result: 'unproven', atMs: null, why: 'the page was never at rest inside ' + S.boundMs + ' ms after the key by its own word (frame.atRest, ' + reads.length + ' reads, one every ' + S.everyMs + ' ms; ' + S.boundMs + ' ms is ' + prov(36) + ')'};
}
// By control (ACTS.md, ruling 45). The control is looked for by its accessible name, exactly, held in this one place. Until the
// control is joined this half reads unproven, in these words: found, it is named and not pressed for the reset by this reading yet.
export const RESET = 'Reset view';
export function resetByControl(names) {
  const found = names.includes(RESET);
  return {result: 'unproven', found, why: (found ? 'a control named "' + RESET + '" is on the page and this reading does not press it for the reset yet' : 'no control named "' + RESET + '" on the page; the reset control is looked for by that accessible name alone') + ' (' + cite(45) + ')'};
}
// The reset is ONE observation with both halves, by key and by control (ACTS.md, ruling 45). Until the reset control is joined
// and the lead names the subject id that holds it, the one observation reads unproven whatever the halves read; each half is
// printed inside as it read, a failed key half as failed. key: what resetByKey takes; names: the names of the page's controls.
export function resetObservation({key, names}) {
  const halves = {key: resetByKey(key), control: resetByControl(names)};
  return {result: 'unproven', halves, why: 'unproven until the reset control is joined and the lead names the subject id that holds it, whatever the halves read (' + cite(45) + '). By key, ' + halves.key.result + ': ' + halves.key.why + '. By control, ' + halves.control.result + ': ' + halves.control.why + '.'};
}

// ---- the drag (ACTS.md, ruling 44) ----
// As its own observation the drag reads unproven until the lead names the subject id that holds it; the amount dragged is a
// named limit, not a pass. turn: the visit's record of it ({byPx, steps, outlineAtRest, outlineHeld}), or null where none was made.
export const DRAG_UNJUDGED = 'the drag is not judged until the lead names the subject id that holds it; the amount dragged is a named limit, not a pass';
export function dragObservation(turn) {
  const show = o => JSON.stringify(o ?? null);
  return {result: 'unproven', why: 'unproven: ' + DRAG_UNJUDGED + ' (' + cite(44) + ')' + (turn ? '. The heart was dragged by ' + Math.round(Math.abs(turn.byPx)) + ' px in ' + turn.steps + ' steps; its outline was ' + show(turn.outlineAtRest) + ' at rest and ' + show(turn.outlineHeld) + ' while the drag was held (printed, deciding nothing)' : '. No drag was made on this view')};
}
// The word of the light clause at the still address. Inside it the drag's figure is used for one thing only, in `answers`: to
// say that the page answers a pointer (a panel turned under it, or the drag changed the heart's picture). That can make a
// failure. It can never make a pass: a pass is the light alone. finger: a finger size; wrong: a light was missing or did not
// follow; noGlass: no panel is open at rest; held: the readout says the frame is held.
export function stillLight({finger, wrong, noGlass, held, answers}) {
  if (finger) return 'unproven';
  if (!wrong) return noGlass ? 'unproven' : 'satisfied';
  if (held) return 'unproven';
  return answers ? 'failed' : 'unproven';
}

// ---- the visit ----
// What the heart says of itself, asked inside the page: the one call this file makes of the scene's readout, with no argument,
// its answer handed whole to the judge owner's taker for a reading that acts (readout.mjs, the entry acts: the version, whether
// the frame is held, whether the page is at rest, the heart's outline). null where the heart has no readout; {error} where it threw.
const ASK = inPage(take => { const h = document.getElementById('priorbeat-heart'); if (!h || typeof h.priorbeatReadout !== 'function') return null;
  try { return take(h.priorbeatReadout()); } catch (e) { return {error: String(e?.message ?? e).slice(0, 200)}; } }, takeActs);
// Inside the page: a point of the window that is on no panel, chip, control or canvas, for the pointer to rest on between acts.
function parkPoint() {
  const not = '[data-layout-role="main"],[data-layout-role="supporting"],[data-layout-role="sheet"],[data-layout-role="chip"],[data-layout-role="popover"],[data-layout-role="card"],canvas,a[href],button,input,select,textarea,summary,[role=button],[role=tab],[tabindex]';
  for (const [x, y] of [[1, 1], [innerWidth - 2, 1], [1, innerHeight - 2], [innerWidth - 2, innerHeight - 2], [Math.round(innerWidth / 2), 1], [1, Math.round(innerHeight / 2)], [innerWidth - 2, Math.round(innerHeight / 2)]]) {
    const e = document.elementFromPoint(x, y); if (e && !e.closest(not)) return [x, y]; }
  return null;
}
// Inside the page: the first of the points at which the element of that census index, or something it holds, is on top.
function reach({i, points}) { const e = document.body.querySelectorAll('*')[i]; if (!e) return null;
  for (const [x, y] of points) { const hit = document.elementFromPoint(x, y); if (hit && (hit === e || e.contains(hit))) return [x, y]; } return null; }
function onCanvas(points) { return points.map(([x, y]) => { const hit = document.elementFromPoint(x, y); return hit ? hit.tagName === 'CANVAS' ? true : (hit.tagName.toLowerCase() + (hit.className && typeof hit.className === 'string' ? '.' + hit.className.split(' ')[0] : '')) : 'nothing'; }); }
function marked() { const all = [...document.body.querySelectorAll('*')]; return [...document.querySelectorAll('[data-layout-role]')].map(e => all.indexOf(e)); }
// Inside the page: what each marked element states of itself (ruling 49): its id, its aria-label and its aria-controls, each as
// the attribute stands (null where it has none), by census index. Copied as claims; nothing is cut or changed.
// A chip also says what it holds that is not to be pressed (ruling 50): itself and every element inside it that the browser
// itself reports disabled (:disabled) or that carries an aria-disabled, each by census index, with both as they stand. The
// judge owner's census gives the two as one word (a control's "disabled"); the reason must say which was read.
export function claimsIn() { const all = [...document.body.querySelectorAll('*')];
  const held = e => [e, ...e.querySelectorAll('*')].filter(x => x.matches(':disabled') || x.hasAttribute('aria-disabled')).map(x => ({i: all.indexOf(x), browser: x.matches(':disabled'), aria: x.getAttribute('aria-disabled')}));
  return [...document.querySelectorAll('[data-layout-role]')].map(e => ({i: all.indexOf(e), role: e.getAttribute('data-layout-role'), id: e.getAttribute('id'), label: e.getAttribute('aria-label'), controls: e.getAttribute('aria-controls'), ...(e.getAttribute('data-layout-role') === 'chip' ? {holds: held(e)} : {})})); }
// ONE function for the page, made here of the judge owner's census (census.mjs, untouched: a function with nothing awaited in
// it) and the reading's claims: the page is asked once and answers both from the same moment, with nothing awaited between
// them (the lead's condition, ruling 49). The owner's census is called exactly as page.evaluate(census, {}) calls it.
export const censusWithClaims = new Function('opts', 'return {census: (' + census + ')(opts), claims: (' + claimsIn + ')()};');
// The claims of the panels and the chips alone, as the record keeps them beside the name of the census file they were read with.
const kept = claims => (claims ?? []).filter(x => [...PANEL, 'chip'].includes(x.role));
// Inside the page: what is on top at each point, as the page names it: its tag, its id, its first class, its role and its
// accessible name where it has them (ACTS.md, ruling 41: a place not reached says what covers the point).
function coverAt(points) { return points.map(([x, y]) => { const hit = document.elementFromPoint(x, y); if (!hit) return 'nothing of the page';
  const cls = typeof hit.className === 'string' && hit.className.trim() ? '.' + hit.className.trim().split(/\s+/)[0] : '', role = hit.getAttribute('role'), label = hit.getAttribute('aria-label');
  return hit.tagName.toLowerCase() + (hit.id ? '#' + hit.id : '') + cls + (role ? ' (' + role + ')' : '') + (label ? ' "' + label.trim().slice(0, 60) + '"' : ''); }); }

const configAsBuilt = () => JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
export function visit(browser, where) { return visitWithin(browser, where, ACTS.reading); }
// THE READING OF ONE PAGE HAS A BOUND OF ITS OWN (ACTS.md, ruling 40). The kit bounds what it waits for from a page that is
// loading; a question asked of a page that never answers, or a pointer moved over one, has no bound of the browser's. So the
// whole reading of one page, from the opening of its page to the kit's return, is raced against boundMs. Where the reading
// outlasts it, the reading is VOID: the visit's record carries the reason as a fault (the seam then says unproven of every
// clause of this reading on the view, with these words: never a pass, never a fail), the page is closed so that it stands in
// no later view's way, and the visit returns, so the pass goes on. The record is the kit's own where the kit ends once its page
// is closed (its files stay listed); where it does not end inside closeMs, the record is this file's: the files the reading
// had kept, with their digests, and a second fault that says so. A page the kit hands over only after the bound is not acted
// on: the kit is told so and closes it.
// The pass's figures are ACTS.reading, one constant, handed in by `visit` above; a test hands a short figure in here, through
// the same function. open and act are the kit's `opened` and this file's `work`; a test without a browser hands in others.
const wait = ms => new Promise(r => setTimeout(r, ms)), LATE = Symbol('late');
export async function visitWithin(browser, where, {boundMs, closeMs}, {open = opened, act = work} = {}) {
  const started = new Date().toISOString(), state = {page: null, during: null, kept: [], late: false};
  const run = open(browser, where, NAME, (page, save, kit) => {
    if (state.late) throw Error('the reading acts was void before its page was handed over: nothing was done on it'); // the kit records this and closes the page
    state.page = page; return act(page, save, where, configAsBuilt(), kit, state); }, {still: 0});
  let timer; const first = await Promise.race([run, new Promise(r => { timer = setTimeout(() => r(LATE), boundMs); })]).finally(() => clearTimeout(timer));
  if (first !== LATE) return first;
  state.late = true; run.catch(() => {}); // from here its end is waited for below, or not at all
  const why = 'VOID: the reading acts outlasted its bound of ' + boundMs + ' ms on this page (' + BOUND_PROVISIONAL + ') while ' + (state.page ? state.during ?? 'the reading began' : 'the page was being opened') + '; ' +
    (state.page ? 'its page was closed' : 'it had no page to close') + ', nothing of it is judged, and the pass goes on';
  if (state.page) Promise.resolve().then(() => state.page.close()).catch(() => {});
  const ended = await Promise.race([run.then(r => r, () => null), wait(closeMs).then(() => null)]);
  if (ended && Array.isArray(ended.faults)) return {...ended, faults: [why, ...ended.faults]};
  return {id: where.id, code: where.code, path: where.path, viewport: where.viewport, reading: NAME, started, ended: new Date().toISOString(), load: {address: where.origin + where.path}, files: state.kept,
    faults: [why, 'the visit did not end inside ' + closeMs + ' ms of ' + (state.page ? 'its page being closed' : 'the bound') + ' (' + BOUND_PROVISIONAL + '): the files listed are those the reading had kept']};
}
// EVERY INPUT IS THE KIT'S (reading-kit.mjs, opened; ACTS.md, ruling 43). The page is watched round this work: whatever is done
// to it, a move of the pointer, a press, a key, a drag, is done inside the kit's `act` (here `did`), one act for one gesture,
// and every load after the first is the kit's `load` (here `loadAgain`). Anything done to the page outside them voids this
// reading's clauses on the view. What is read at a time bound to a gesture (settled within the bound after the dwell; the
// picture after the reset key) is read inside that gesture's act, before the kit's waits, as it was read before the kit
// watched: the kit's quiet waits out a page that is slow, and a slow page must not pass by being waited for.
async function work(page, save, where, config, {act: did, load: loadAgain}, state = {kept: []}) {
  const t0 = Date.now(), vw = where.viewport.width, vh = where.viewport.height, band = where.viewport.band, ms = config.motion.interactions.find(x => x.n === 3).ms, S = ACTS.settle;
  if (!['wide', 'medium', 'sheets'].includes(band)) throw Error('the visit was given no band: the band is the judge\'s own, read from the tuple, and this reading makes none');
  const rec = {schema: 'cardiac-layout-acts/1', address: page.url(), viewport: [vw, vh], band, used: {dwellMs: ms.dwell, turnMs: ms.turn, backMs: ms.back, ...ACTS}, loads: 1, downloads: [], tookMs: {}};
  // What is kept is the kit's to write and to list; the reading holds its own list beside it, for the record of a visit the kit never ends (ruling 40).
  const keep = (suffix, what) => { const bytes = Buffer.isBuffer(what) ? what : Buffer.from(JSON.stringify(what)), file = save(suffix, bytes); state.kept.push({name: file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')}); return file; };
  // Downloads are refused for the whole visit (R2). The command goes to this page's own DevTools session; it is no launch flag.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Page.setDownloadBehavior', {behavior: 'deny'});
  let during = 'rest'; const asked = [], doing = (short, words) => { during = short; state.during = words; }; // during: the short word kept in a download's row; state.during: the words a void is told with
  state.during = 'the page was read at rest';
  page.on('download', d => { const row = {file: d.suggestedFilename(), during, ended: null}; rec.downloads.push(row); asked.push(d.failure().then(f => { row.ended = f ?? 'saved'; }, () => { row.ended = 'unknown'; })); });
  // The same still address again, in the same page, by the kit's load: it waits as the first load did.
  const stillAt = new URL(rec.address), load = async () => { await loadAgain(stillAt.pathname + stillAt.search, {code: where.code}); rec.loads++; };
  // After an act: a short wait, then the judge's own rest. An act that took the page to another address is waited out.
  const settled = async () => { await page.waitForTimeout(ACTS.afterActMs); try { await page.evaluate(atRest, REST_MS); } catch { await page.waitForLoadState('domcontentloaded'); await page.waitForTimeout(ACTS.afterActMs); } };
  // A look: the census and, from the same call inside the page, the claims that stand beside it (ruling 49).
  const claimed = new WeakMap(), look = async () => { const both = await page.evaluate(censusWithClaims, {}); claimed.set(both.census, both.claims); return both.census; };
  const seen = c => stateOf(c, band, claimed.get(c));
  rec.claims = {}; rec.unstated = [];
  const keepLook = (suffix, c) => { rec.claims[suffix] = kept(claimed.get(c)); return keep(suffix, c); };
  const shot = clip => page.screenshot({type: 'png', caret: 'initial', ...(clip ? {clip} : {})});
  const clipOf = boxes => { const l = Math.max(0, Math.floor(Math.min(...boxes.map(b => b[0])))), t = Math.max(0, Math.floor(Math.min(...boxes.map(b => b[1])))), r = Math.min(vw, Math.ceil(Math.max(...boxes.map(b => b[2])))), b = Math.min(vh, Math.ceil(Math.max(...boxes.map(b => b[3]))));
    return r - l >= 1 && b - t >= 1 ? {x: l, y: t, width: r - l, height: b - t} : null; };
  // The corners of every marked element as drawn, by census index. The browser's box model carries every transform.
  const quads = async () => { const idx = await page.evaluate(marked), {root} = await cdp.send('DOM.getDocument', {depth: 0}), {nodeIds} = await cdp.send('DOM.querySelectorAll', {nodeId: root.nodeId, selector: '[data-layout-role]'});
    if (nodeIds.length !== idx.length) throw Error('the page changed while its marked elements were being read');
    const out = new Map(); for (let k = 0; k < idx.length; k++) { let quad = null; try { quad = (await cdp.send('DOM.getBoxModel', {nodeId: nodeIds[k]})).model.border.map(r3); } catch { /* not drawn */ } out.set(idx[k], {nodeId: nodeIds[k], quad}); } return out; };
  const quadOf = async nodeId => (await cdp.send('DOM.getBoxModel', {nodeId})).model.border.map(r3);
  // The corners once the panel is settled by the one rule (settleBy; ACTS.md, ruling 52), for 2,000 ms at most. The two questions
  // it asks in the page (the running animations; the page's own frames) change nothing there.
  const settle = async nodeId => settleBy({now: Date.now, quad: () => quadOf(nodeId), running: await lookOf(cdp, nodeId), ran: a => page.evaluate(framesRun, a)}, S);
  // The others, pictured with their text and without it (the judge's own way of hiding text, visit.mjs).
  const pair = async (suffix, clip) => { keep(suffix + '.png', await shot(clip)); const style = await page.addStyleTag({content: hideText}); try { keep(suffix + '-hidden.png', await shot(clip)); } finally { await style.evaluate(e => e.remove()); } };
  const park = await page.evaluate(parkPoint);
  if (!park) throw Error('no point of the window is clear of every panel, chip, control and canvas: the pointer cannot be parked');
  rec.park = park; const toPark = () => page.mouse.move(park[0], park[1], {steps: 2});
  // One panel given the pointer. dim: {suffix, others} pictures the others at rest (before) and while this one has the pointer.
  const hover = async (p, node, dim) => {
    const h = {i: p.i, name: p.name, role: p.role, rest: node.quad, restRatio: r3(edgeRatio(node.quad))};
    const point = await page.evaluate(reach, {i: p.i, points: insidePoints(node.quad)});
    if (!point) { h.unreached = true; return h; }
    if (dim) await pair(dim.suffix + '-rest', dim.clip);
    h.at = point;
    await did('the pointer comes to rest on the panel "' + p.name + '" at ' + point.join(','), async () => {
      await page.mouse.move(point[0], point[1], {steps: 2}); await page.waitForTimeout(ms.dwell + ms.turn);
      h.on = await settle(node.nodeId);
      if (dim) await pair(dim.suffix + '-hover', dim.clip); });
    const back = dim || quadOff(h.on.quad, node.quad) > S.withinPx;
    await did('the pointer leaves the panel "' + p.name + '" for its park', async () => {
      await toPark();
      if (back) { await page.waitForTimeout(ms.back); h.off = await settle(node.nodeId); }
      else { await page.waitForTimeout(ACTS.afterActMs); h.off = await settle(node.nodeId); } }); // a panel that did not turn is read twice under the same rule (ruling 52)
    if (back) await page.evaluate(atRest, REST_MS);
    return h;
  };
  const dimOf = (s, q, first, suffix) => { const others = s.panels.filter(p => p !== first && q.get(p.i)?.quad).map(p => ({i: p.i, name: p.name, box: boxOf(q.get(p.i).quad)})), clip = others.length ? clipOf(others.map(o => o.box)) : null;
    return clip ? {suffix, clip, others, hovered: first.name} : null; };

  // 1. at rest
  await did('the pointer goes to its park at ' + park.join(','), async () => { await page.mouse.move(park[0], park[1]); await page.waitForTimeout(ACTS.afterActMs); });
  const c0 = await look(), s0 = seen(c0), restSig = sig(s0); keepLook('.rest.census.json', c0);
  rec.unstated.push(...unstatedOf(s0, band, 'at rest'));
  const parkedBytes = await shot(); keep('.parked.png', parkedBytes);
  const q0 = await quads();
  rec.panels = s0.panels.map(p => ({i: p.i, role: p.role, name: p.name, flat: p.flat, quad: q0.get(p.i)?.quad ?? null}));

  // 2. the pointer on the panels
  doing('hover', 'the pointer was on the panels'); let t = Date.now();
  const turned = band === 'sheets' ? [] : s0.panels.filter(p => !p.flat && q0.get(p.i)?.quad), first = turned[0] ?? s0.panels.find(p => q0.get(p.i)?.quad);
  rec.hovers = []; rec.dim = s0.panels.length >= 2 && first ? dimOf(s0, q0, first, '.dim') : null;
  for (const p of s0.panels.length >= 2 && first && !turned.length ? [first] : turned) rec.hovers.push(await hover(p, q0.get(p.i), p === first ? rec.dim : null));
  rec.tookMs.hover = Date.now() - t;

  // 3. the pointer on the tissue, and the turn
  doing('light', 'the pointer was on the tissue'); t = Date.now();
  const canvas = c0.elements.find(e => e.tag === 'canvas' && e.visible && c0.host && e.ancestors.includes(c0.host.i)) ?? c0.elements.find(e => e.tag === 'canvas' && e.visible);
  // The scene's own word of its frame and of the heart's box, asked of the page as the judge's still visit asks it (ruling 27).
  const readout = () => page.evaluate(ASK);
  const said = await readout(), heart = heartBox(said), area = canvas && heart.box ? areaOf(canvas.visible, heart.box) : null;
  rec.light = {canvas: canvas?.visible ?? null, readout: said, outline: heart.box, noBox: heart.why, area, tissue: null, points: null, reached: null}; let turnedHeart = false;
  if (canvas && area) {
    const parked = {...await decode(parkedBytes), x: 0, y: 0}, tis = tissueOf(parked, area);
    if (tis?.points) {
      rec.light.tissue = tis.box; rec.light.points = tis.points; rec.light.reached = await page.evaluate(onCanvas, tis.points);
      if (rec.light.reached.every(r => r === true)) {
        const [p1, p2] = tis.points;
        let second, heldBytes, outlineHeld;
        await did('the pointer comes to rest on the tissue at ' + p1.join(','), async () => { await page.mouse.move(p1[0], p1[1], {steps: 3}); await page.waitForTimeout(ACTS.pointerRestMs); keep('.light-1.png', await shot()); });
        await did('the pointer comes to rest on the tissue at ' + p2.join(','), async () => { await page.mouse.move(p2[0], p2[1], {steps: 3}); await page.waitForTimeout(ACTS.pointerRestMs); second = await shot(); keep('.light-2.png', second); });
        // The turn: pressed at the second point, moved by one eighth of the width in eight steps toward the roomier side, pictured while held.
        const by = vw * ACTS.turn.share * (p2[0] + vw * ACTS.turn.share < vw - 2 ? 1 : -1), clip = clipOf([[canvas.visible[0], canvas.visible[1], canvas.visible[0] + canvas.visible[2], canvas.visible[1] + canvas.visible[3]]]);
        doing('turn', 'the heart was turned and put back');
        await did('a drag on the tissue from ' + p2.join(',') + ' by ' + Math.round(by) + ' px, pictured while held, let go, then the pointer to its park', async () => {
          await page.mouse.down();
          for (let k = 1; k <= ACTS.turn.steps; k++) { await page.mouse.move(p2[0] + by * k / ACTS.turn.steps, p2[1]); await page.waitForTimeout(16); }
          await page.waitForTimeout(ACTS.afterActMs); heldBytes = await shot(clip); keep('.turn-held.png', heldBytes); outlineHeld = heartBox(await readout()).box;
          if (c0.elements.some(e => e.role === 'hairline')) keep('.turn-held.census.json', await look());
          await page.mouse.up(); await toPark(); await page.waitForTimeout(ACTS.afterActMs); });
        rec.turn = {from: p2, byPx: by, steps: ACTS.turn.steps, clip, outlineAtRest: heart.box, outlineHeld, reset: null};
        // The way back: the key the config names (motion.interactions[11].values.resetKey; "by key, instant"), pressed as a visitor
        // presses it, with no Shift. What is left of the turn is read on the canvas's own pixels against the picture at rest,
        // inside the box the tissue held at rest, which lies inside the heart's outline.
        const key = config.motion.interactions.find(x => x.n === 11)?.values?.resetKey ?? null, whole = [clip.x, clip.y, clip.x + clip.width, clip.y + clip.height];
        if (typeof key === 'string' && key) {
          // The heart's outline is asked at once after the key and again againMs after it (ruling 29); both are printed and decide nothing.
          await did('the key ' + key + ' (the config\'s reset key), pictured after it', async () => {
          await page.keyboard.press(/^[A-Za-z]$/.test(key) ? 'Key' + key.toUpperCase() : key); const pressed = Date.now(), outlineAtOnce = heartBox(await readout()).box, atOnceMs = Date.now() - pressed;
          await page.waitForTimeout(ACTS.afterActMs);
          const backBytes = await shot(clip); keep('.turn-reset.png', backBytes);
          const back = {...await decode(backBytes), x: clip.x, y: clip.y};
          await page.waitForTimeout(Math.max(0, ACTS.turn.againMs - (Date.now() - pressed))); const laterMs = Date.now() - pressed, outlineLater = heartBox(await readout()).box;
          rec.turn.reset = {key, remainderPx: changedPx(parked, back, tis.box), inTheWholeCanvasPx: changedPx(parked, back, whole), outlineAtOnce, atOnceMs, outlineLater, laterMs}; // the whole canvas may carry a focus ring once a key is pressed
          });
        }
        turnedHeart = rec.turn.reset ? rec.turn.reset.remainderPx > 0 : changedPx({...await decode(second), x: 0, y: 0}, {...await decode(heldBytes), x: clip.x, y: clip.y}, whole) > 0;
      }
    }
  }
  await did('the pointer goes to its park', () => toPark()); rec.tookMs.light = Date.now() - t;

  // 4. depth 1: every control of the resting view, once
  doing('press', 'the controls of the resting view were pressed'); t = Date.now();
  const why = x => x.tag === 'a' ? 'a link' : x.tag === 'canvas' ? 'a canvas' : x.disabled ? 'disabled' : !x.reached ? 'not reached' : null;
  const pressable = s0.controls.filter(x => !why(x));
  rec.controlsAtRest = s0.controls.length; rec.notPressed = s0.controls.filter(x => why(x)).map(x => ({name: x.name, tag: x.tag, why: why(x)})); rec.presses = [];
  // A control tried at ONE point, its middle, with something else on top there: not reached, not pressed, and named with what covers it (ruling 41).
  const unreached = s0.controls.filter(x => why(x) === 'not reached'), covers = unreached.length ? await page.evaluate(coverAt, unreached.map(x => centre(x.box))) : [];
  rec.notReached = unreached.map((x, k) => ({place: 'control', what: 'the control "' + x.name + '"', at: centre(x.box), cover: covers[k]}));
  if (pressable.length && turnedHeart) await load();
  for (const [k, x] of pressable.entries()) {
    doing('press ' + k, 'the control "' + x.name + '" was pressed (press ' + k + ')'); const p = {k, on: x.name, tag: x.tag, at: centre(x.box)}, before = page.url(), n0 = rec.downloads.length; rec.presses.push(p);
    await did('a press on the control "' + x.name + '" at ' + p.at.join(',') + ', then the pointer to its park', async () => { await page.mouse.click(p.at[0], p.at[1]); await toPark(); }); await settled();
    p.askedDownload = rec.downloads.length - n0;
    if (page.url() !== before) { p.addressChanged = true; p.wentTo = page.url().slice(where.origin.length); await load(); continue; }
    const c = await look(), s = seen(c);
    if (sig(s) === restSig) { p.changed = false; continue; }
    p.changed = true; p.file = '.press-' + k + '.census.json'; keepLook(p.file, c);
    // What the press opened: the panels the page now states that it did not state at rest (ruling 49). The first text of a
    // panel is not its statement: a panel whose words changed and whose statement holds is the same panel, and opened nothing.
    rec.unstated.push(...unstatedOf(s, band, 'after press ' + k + ' (the control "' + x.name + '")'));
    p.opened = s.panels.filter(n => n.says !== null && !s0.panels.some(o => o.says === n.says)).map(n => n.says);
    p.newControls = s.controls.filter(n => !s0.controls.some(o => o.tag === n.tag && o.name === n.name && o.box.every((v, i) => Math.abs(v - n.box[i]) < 0.5))).map(n => ({tag: n.tag, name: n.name, rect: n.rect, disabled: n.disabled}));
    await did('the key Escape', () => page.keyboard.press('Escape')); await settled();
    p.backByEscape = sig(seen(await look())) === restSig; if (!p.backByEscape) await load();
  }
  rec.tookMs.press = Date.now() - t;

  // 5. the chain
  doing('chain', 'the chain was pressed'); t = Date.now();
  // No chain where a panel states nothing: which panel opened, and which left, could not be told (ruling 49).
  const openers = rec.unstated.length ? [] : rec.presses.filter(p => p.opened?.length);
  if (openers.length) {
    await load();
    const steps = [{kind: 'rest', ...lite(s0)}], chain = rec.chain = {steps, openings: 0, chipPresses: 0, stopped: null, dim: null}; let cur = s0;
    // A press of the chain. On a chip (i: the census index of its control) the page's own hit test is asked at the very point,
    // inside the act and last before the press: where it names the chip's control, or something that control holds, the press
    // is made; where it names anything else no press is made, the chain ends and the clause is unproven (ruling 49).
    const act = async (kind, point, on, extra = {}, i = null) => { const n = steps.length; let landed = null, cover = null; doing('chain ' + n, 'the chain was pressed (step ' + n + ')');
      await did('a press on "' + on + '" at ' + point.join(',') + ' (' + (kind === 'chip' ? 'a chip' : 'an opening') + ' of the chain), then the pointer to its park', async () => {
        if (i !== null) { landed = !!(await page.evaluate(reach, {i, points: [point]})); if (!landed) { cover = (await page.evaluate(coverAt, [point]))[0]; return; } }
        await page.mouse.click(point[0], point[1]); await toPark(); });
      if (i !== null && !landed) { chain.notLanded = {chip: on, at: point, cover}; return false; }
      await settled();
      const c = await look(); cur = seen(c); keepLook('.chain-' + n + '.census.json', c); steps.push({kind, on, at: point, ...(i !== null ? {landed: true} : {}), file: '.chain-' + n + '.census.json', ...lite(cur), ...extra});
      if (!chain.dim && s0.panels.length < 2 && cur.panels.length >= 2) { const q = await quads(), one = cur.panels.find(p => q.get(p.i)?.quad), dim = one && dimOf(cur, q, one, '.chain-dim');
        if (dim) chain.dim = {...dim, afterPress: n, hover: await hover(one, q.get(one.i), dim)}; }
      return true; };
    for (;;) {
      const v = chainVerdict(steps, band, config);
      if (v.faults.length || v.unclear.length) break;
      if (v.pending) {
        if (chain.chipPresses >= ACTS.chain.chipPresses) break;
        const chip = v.pending.chip === null ? null : cur.chips.find(x => x.says === v.pending.chip);
        // What the filter dropped inside the chip the verdict would press comes with the verdict (pending.unseen): below medium a
        // chip without words is told by its place among such chips, which the verdict alone knows (ruling 50, the third of the limit).
        // No control, or a disabled one (the browser's own word, or aria-disabled "true"): no press is made. Which of the three
        // it is, and how many chips came with the press, is kept for the judge (noPress; ruling 50). A control that is there and
        // not disabled is tried at its middle, and whether the press lands is the page's own word at that point, asked inside the act.
        if (!chip?.control || chip.control.disabled) { const k = chip?.control ?? null, element = chip?.desc ?? v.pending.element ?? null;
          chain.noPress = {chip: v.pending.chip, element, panel: v.pending.panel, afterPress: steps.length - 1, came: v.came ?? null, kind: noPressKind(k), control: k ? {element: k.desc, name: k.name, browser: k.off?.browser ?? null, aria: k.off?.aria ?? null} : null, ...(!k && v.pending.unseen?.length ? {unseen: v.pending.unseen} : {})};
          chain.stopped = stoppedSays(v.pending.chip, element, k, k ? [] : v.pending.unseen); break; }
        if (!await act('chip', centre(chip.control.box), chip.control.name, {reopens: v.pending.panel}, chip.control.i)) break;
        chain.chipPresses++;
      } else {
        if (v.reached || chain.openings >= ACTS.chain.openings) break;
        const want = openers[chain.openings % openers.length], x = cur.controls.find(n => n.tag === want.tag && n.name === want.on && !n.disabled && n.reached);
        if (!x) { chain.stopped = 'the control "' + want.on + '" was no longer there to press'; break; }
        chain.openings++; await act('open', centre(x.box), x.name);
      }
    }
  }
  rec.tookMs.chain = Date.now() - t; rec.tookMs.all = Date.now() - t0;
  await Promise.race([Promise.all(asked), new Promise(r => setTimeout(r, 2000))]);
  keep('.record.json', rec);
}

// ---- the live address: the page's own Pause, then the glass (ACTS.md, rulings 30 to 33) ----
// Inside the page: the controls whose name (aria-label, else their text) is exactly this, each with its middle and whether it is on top there.
function controlNamed(name) { return [...document.querySelectorAll('button,[role="button"]')].filter(e => ((e.getAttribute('aria-label') ?? e.textContent) || '').trim() === name).map(e => { const r = e.getBoundingClientRect(), c = [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)], hit = document.elementFromPoint(c[0], c[1]);
  return {at: c, reached: !!hit && (hit === e || e.contains(hit))}; }); }
// Inside the page: for each point, whether the element of that census index, or something it holds, is on top there.
function onTopOf({i, points}) { const e = document.body.querySelectorAll('*')[i]; return points.map(([x, y]) => { const hit = document.elementFromPoint(x, y); return !!e && !!hit && (hit === e || e.contains(hit)); }); }
export const PAUSE = 'Pause wave';
// What the Pause says of the glass half where it was not pressed, or null where it was (then the edges speak, glassHalf).
// The control is looked for by its accessible name alone, exactly, held in the one place above (ACTS.md, ruling 42): renamed or
// not found, the half is unproven. Found and not on top at its middle, the ONE point tried, it is not reached and not pressed
// (ruling 41), and the half is unproven. pause: liveGlass's own record of it.
export function pauseHalf(pause) {
  if (pause.pressed) return null;
  const end = ', so the page could not be stopped by its own control and the light was not read (' + cite(30, 42) + ')';
  if (!pause.found) return {result: 'unproven', covered: [], why: 'no "' + PAUSE + '" control stands on the page at the live address; it was looked for by that name alone (its accessible name, exactly), and a control that was renamed is not found' + end};
  const cov = notReached(pause.notReached);
  return {result: 'unproven', covered: cov.places, why: 'the "' + PAUSE + '" control is not reached: ' + cov.words + end};
}
// The page is at the live address (no ?studyFrame). Its own "Pause wave" is pressed. With no such control on top nothing more is
// done, and `pause.why` says so. Then, for every open panel of the census taken there, the pointer rests at four places, a
// quarter of the panel's shorter side inside the middle of each edge, in pairs of opposite places (top and bottom, right and
// left), each pair only where both places are on top:
//   q   the pointer at the second place of the pair;
//   a   the pointer at the first place;       a2  the pointer unmoved there, as long after `a` as `a` came after `q`, and no less than 1,000 ms;
//   b   the pointer at the second place again; b2  the pointer unmoved there, as long after `b` as `b` came after `a2`, and no less than 1,000 ms.
// The first edge is read as `a` against `q`, the second as `b` against `a2`; each unmoved pair sits beside its own figure. The
// pointer is parked between places, and after it comes to a place the config's dwell and turn are waited out. A panel that
// turns to the pointer then lies otherwise than at rest: the place is laid again from the corners as they stand, and the pointer
// goes there inside the panel (so that "nearest edge" is said of the panel as drawn, not as it lay before the pointer came). Every picture is
// cut round the panel as it lies then, and the panel's corners are read just before it and just after it: where they differ by more than
// 0.5 px the picture is taken again, every 100 ms, for 2,000 ms at most; the last one is kept and says whether it was steady.
// The walk makes no input of its own (ACTS.md, ruling 39). The press on the page's Pause and every move of the pointer are
// functions handed in, each called and waited for in turn; the record counts them (made):
//   press(x, y)           one press there;
//   move(x, y, restMs)    the pointer comes there and rests restMs: ONE gesture, the coming together with its rest, so that
//                         whoever hands it in can hold both inside one act of the judge owner's kit. It may give back the
//                         clock time at which the pointer came; where it gives none the walk takes the time it asked.
// What the walk holds in place of the page (inputless) answers its questions and takes its pictures, and stops it at the first
// word that would move a pointer, press a key or go to another address.
const INPUTS = ['mouse', 'keyboard', 'touchscreen', 'click', 'dblclick', 'hover', 'tap', 'press', 'type', 'fill', 'focus', 'check', 'uncheck', 'selectOption', 'dragAndDrop', 'dispatchEvent', 'setInputFiles',
  'locator', 'frameLocator', 'getByRole', 'getByText', 'getByLabel', 'getByTitle', 'getByTestId', 'getByPlaceholder', 'getByAltText', 'goto', 'reload', 'goBack', 'goForward', 'setContent', 'setViewportSize', 'emulateMedia'];
export const inputless = page => new Proxy(page, {get(target, word) {
  if (INPUTS.includes(word)) throw Error('the measure reached for page.' + String(word) + ': it makes no input itself; a press or a move of the pointer is a function handed in');
  const value = target[word]; return typeof value === 'function' ? value.bind(target) : value; }});
export async function liveGlass(thePage, keep, {where, config, press: thePress, move: theMove, cdp = null}) {
  if (typeof thePress !== 'function') throw Error('liveGlass presses nothing itself: the press is handed in, press(x, y)');
  if (typeof theMove !== 'function') throw Error('liveGlass moves no pointer itself: the move is handed in, move(x, y, restMs)');
  const page = inputless(thePage), made = {presses: 0, moves: 0}, press = async (x, y) => { made.presses++; await thePress(x, y); };
  const move = async (x, y, restMs) => { made.moves++; const asked = Date.now(), came = await theMove(x, y, restMs); return typeof came === 'number' ? came : asked; };
  const vw = where.viewport.width, vh = where.viewport.height, ms = config.motion.interactions.find(x => x.n === 3).ms, S = ACTS.settle, t0 = Date.now();
  if (/[?&]studyFrame=/.test(page.url())) throw Error('the glass is read at the live address, and this page stands at a still one: ' + page.url());
  const live = {address: page.url(), pause: {control: PAUSE, found: 0, pressed: false, notReached: [], why: null}, park: null, glass: null, made, tookMs: null};
  const found = await page.evaluate(controlNamed, PAUSE), control = found.find(x => x.reached); live.pause.found = found.length;
  if (!control) { const covers = found.length ? await page.evaluate(coverAt, found.map(x => x.at)) : [];
    live.pause.notReached = found.map((x, k) => ({place: 'pause', what: 'the control "' + PAUSE + '"', at: x.at, cover: covers[k]}));
    live.pause.why = pauseHalf(live.pause).why; live.tookMs = Date.now() - t0; return live; }
  await press(control.at[0], control.at[1]); await page.waitForTimeout(ACTS.pointerRestMs);
  Object.assign(live.pause, {pressed: true, at: control.at, stillSoNamed: (await page.evaluate(controlNamed, PAUSE)).length});
  const park = live.park = await page.evaluate(parkPoint);
  if (!park) throw Error('no point of the window is clear of every panel, chip, control and canvas: the pointer cannot be parked');
  const toPark = () => move(park[0], park[1], ms.back);
  await toPark(); await page.waitForTimeout(ACTS.afterActMs);
  const c = await page.evaluate(census, {}), s = stateOf(c); keep('.live.census.json', Buffer.from(JSON.stringify(c)));
  const session = cdp ?? await page.context().newCDPSession(page), idx = await page.evaluate(marked), {root} = await session.send('DOM.getDocument', {depth: 0}), {nodeIds} = await session.send('DOM.querySelectorAll', {nodeId: root.nodeId, selector: '[data-layout-role]'});
  if (nodeIds.length !== idx.length) throw Error('the page changed while its marked elements were being read');
  const quadOf = async nodeId => (await session.send('DOM.getBoxModel', {nodeId})).model.border.map(r3), from = Date.now();
  const glass = live.glass = {used: {dwellMs: ms.dwell, turnMs: ms.turn, backMs: ms.back, settle: S, unmovedLeastMs: ACTS.glass.unmovedLeastMs}, panels: []};
  for (const [n, p] of s.panels.entries()) {
    const node = nodeIds[idx.indexOf(p.i)], row = {i: p.i, name: p.name, role: p.role, rest: null, clip: null, points: null, onTop: null, pairs: []}; glass.panels.push(row);
    try { row.rest = await quadOf(node); } catch { continue; } // not drawn
    const moving = await lookOf(session, node); // the running animations with an end on this panel, above it or inside it (ruling 52)
    // A picture is cut round the panel as it lay at rest and as it lies just before the picture, with clipPx to spare, inside the window.
    const round = quad => { const x = boxOf(quad), m = ACTS.glass.clipPx, l = Math.max(0, Math.floor(Math.min(x[0], box[0]) - m)), t = Math.max(0, Math.floor(Math.min(x[1], box[1]) - m)), r = Math.min(vw, Math.ceil(Math.max(x[2], box[2]) + m)), b = Math.min(vh, Math.ceil(Math.max(x[3], box[3]) + m));
      return r - l < 1 || b - t < 1 ? null : {x: l, y: t, width: r - l, height: b - t}; };
    const box = boxOf(row.rest); row.clip = round(row.rest); if (!row.clip) continue;
    row.points = edgePoints(row.rest); row.onTop = await page.evaluate(onTopOf, {i: p.i, points: row.points});
    if (row.onTop.includes(false)) row.cover = (await page.evaluate(coverAt, row.points)).map((c, k) => row.onTop[k] ? null : c); // what stands on a point that is not on top (ruling 41)
    // One picture. came: when the pointer came to its place. The picture stands between the two readings of one pair of the
    // rule (settledPair; ruling 52): a look, a reading, the picture, the page's frames, a reading, a look. The frames are asked
    // once the picture is taken, so that nothing asked of the page stands between the first reading and the picture, and what
    // the picture shows is as it was before this ruling; the second reading comes that much later than it did.
    const take = async (suffix, came) => { const began = Date.now();
      for (let tries = 1; ; tries++) { const first = Date.now(), lookA = await moving(), before = await quadOf(node), read = Date.now(), clip = round(before) ?? row.clip, bytes = await page.screenshot({type: 'png', caret: 'initial', clip}), at = Date.now(),
          ran = await page.evaluate(framesRun, {least: S.frames, leastMs: Math.max(0, S.everyMs - (at - read)), capMs: Math.max(S.everyMs, S.boundMs - (at - began))}), after = await quadOf(node), gapMs = Date.now() - read, lookB = await moving(),
          pair = settledPair({first: before, second: after, gapMs, frames: ran.frames, before: lookA, after: lookB}, S), steady = pair.settled;
        if (steady || at - began >= S.boundMs) { keep(suffix, bytes); return {file: suffix, clip, quad: after, steady, tries, steadyMs: first - came, at: at - from, ran: ran.frames, ...(steady ? {} : {unsteady: pair.why})}; }
        await page.waitForTimeout(S.everyMs); } };
    // The corners as they stand once the panel is settled by the one rule (settleBy; ruling 52), for 2,000 ms at most.
    const drawn = async () => { const r = await settleBy({now: Date.now, quad: () => quadOf(node), running: moving, ran: a => page.evaluate(framesRun, a)}, S); return {quad: r.quad, steady: r.settled}; };
    // The pointer comes to place k as the panel lay at rest; a panel that turns to the pointer then lies otherwise, so the place
    // is laid again from the corners as they stand with the pointer in it, and the pointer goes there without leaving the panel.
    const rest = async (k, suffix) => { const first = row.points[k], came = await move(first[0], first[1], ms.dwell + ms.turn);
      const now = await drawn(), want = edgePoints(now.quad)[k]; let point = first;
      if (now.steady && dist(want, first) >= 1 && withinQuad(want, now.quad)) { await move(want[0], want[1], ms.turn); point = want; }
      const [onTop] = await page.evaluate(onTopOf, {i: p.i, points: [point]});
      return {...await take(suffix, came), came: came - from, point, cameTo: first, onTop}; };
    const again = async (shot, sinceMs, suffix) => { await page.waitForTimeout(Math.max(0, shot.at + unmovedGapMs(sinceMs) - (Date.now() - from))); return {...await take(suffix, shot.came + from), came: shot.came, point: shot.point, cameTo: shot.cameTo, onTop: shot.onTop}; };
    for (const [a, b2] of [[0, 2], [1, 3]]) { if (!row.onTop[a] || !row.onTop[b2]) continue;
      const tag = '.glass-' + n + '-' + a + b2 + '-', pair = {edges: [a, b2]};
      pair.q = await rest(b2, tag + 'q.png'); await toPark();
      pair.a = await rest(a, tag + 'a.png'); pair.a2 = await again(pair.a, pair.a.at - pair.q.at, tag + 'a2.png'); await toPark();
      pair.b = await rest(b2, tag + 'b.png'); pair.b2 = await again(pair.b, pair.b.at - pair.a2.at, tag + 'b2.png'); await toPark();
      row.pairs.push(pair); }
  }
  live.tookMs = Date.now() - t0; return live;
}
// The figures of the glass, from what liveGlass kept: one row for every edge of every open panel. png(suffix, clip) gives the
// picture saved under that suffix, laid where it was cut, or null. An edge is read only where it lay wholly in its pictures.
export async function glassRows(glass, png, rule = ACTS.light) {
  const rows = [];
  for (const p of glass.panels) for (let k = 0; k < 4; k++) {
    const row = {panel: p.name, edge: SIDES[k], at: p.points?.[k] ?? null, onTop: !!p.onTop?.[k], oppositeOnTop: !!p.onTop?.[(k + 2) % 4], cover: p.cover?.[k] ?? null, oppositeCover: p.cover?.[(k + 2) % 4] ?? null, steady: false, misplaced: false, nearPx: null, edgePx: null, seenPx: null, mostLevels: null, farPx: null, unmovedPx: null, gapMs: null, unmovedMs: null, steadyMs: null, fromRestPx: null};
    rows.push(row); const pair = p.pairs.find(x => x.edges.includes(k)); if (!pair) continue;
    const first = pair.edges[0] === k, mine = first ? pair.a : pair.b, again = first ? pair.a2 : pair.b2, other = first ? pair.q : pair.a2;
    const [A, A2, O] = await Promise.all([mine, again, other].map(async x => ({pic: await png(x.file, x.clip), quad: x.quad}))); if (!A.pic || !A2.pic || !O.pic) continue;
    const near = edgeBrighter(A, O, k, rule), far = edgeBrighter(A, O, (k + 2) % 4, rule), later = edgeBrighter(A2, A, k, rule), earlier = edgeBrighter(A, A2, k, rule);
    Object.assign(row, {at: mine.point, steady: mine.steady && again.steady && other.steady, misplaced: !mine.onTop || !other.onTop || nearestEdge(mine.quad, mine.point).k !== k || nearestEdge(other.quad, other.point).k !== (k + 2) % 4, nearPx: near.litAlongPx, edgePx: near.edgePx, seenPx: Math.min(near.seenAlongPx, later.seenAlongPx, earlier.seenAlongPx), mostLevels: near.mostLevels, farPx: far.litAlongPx,
      unmovedPx: Math.max(later.litAlongPx, earlier.litAlongPx), unmovedMostLevels: Math.max(later.mostLevels, earlier.mostLevels), gapMs: mine.at - other.at, unmovedMs: again.at - mine.at, steadyMs: [other.steadyMs, mine.steadyMs, again.steadyMs], fromRestPx: r3(quadOff(mine.quad, p.rest))});
  }
  return rows;
}

// ---- the judge: from the visit's own files, each read back against its digest ----
const obs = (id, result, reason, facts = {}, basis) => ({limit: id.split('/')[0], clause: id.split('/')[1], result, reason, facts, ...(basis ? {basis} : {})});
const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);
export async function judge({tuple, config, basis, read, still}) {
  const [HOVER, DIM, LIGHT, FOLD] = CLAUSES, sheets = tuple.band === 'sheets', mine = sheets ? [DIM, LIGHT, FOLD] : CLAUSES; // below 1024 px judge.mjs speaks for the facing itself
  const raw = read('.record.json'), rest = read('.rest.census.json');
  if (!raw || !rest) return mine.map(c => obs(c, 'unproven', 'the visit of the reading acts saved no record', {}));
  const rec = JSON.parse(raw), c0 = JSON.parse(rest), m = measure(c0, tuple), s0 = stateOf(c0, tuple.band, rec.claims?.['.rest.census.json']), it = config.motion.interactions.find(x => x.n === 3), S = ACTS.settle, L = ACTS.light;
  const png = async (suffix, clip) => { const b = read(suffix); return b ? {...await decode(b), x: clip?.x ?? 0, y: clip?.y ?? 0} : null; };
  if (rec.used.dwellMs !== it.ms.dwell || rec.used.turnMs !== it.ms.turn || rec.used.backMs !== it.ms.back) return mine.map(c => obs(c, 'unproven', 'the visit waited by a config that is not the one being judged', {used: rec.used}));
  // The page's marks are claims. They are trusted for telling panels apart only where the judge's own measure accounts for every surface.
  const faults = m.roleFaults.filter(f => ['panel', 'unknown'].includes(f.kind));
  const unaccounted = !m.complete ? 'not every surface and text node of the resting view is inside a marked element (' + m.brief.unmarkedSurfaceCount + ' surfaces and ' + m.brief.unmarkedTextCount + ' text nodes are not), so the panels cannot be told from the page\'s marks'
    : faults.length ? 'a marked element of the resting view does not measure as its role (' + faults[0].element + ': ' + faults[0].why + '), so the panels cannot be told from the page\'s marks' : null;
  const presses = rec.presses ?? [], pressed = plural(presses.length, 'control'), q = n => '"' + n + '"';
  // The controls of the resting view that were not reached, each tried at ONE point (ruling 41). A record that names none says them from its own list of what was not pressed.
  const cov = notReached(rec.notReached ?? (rec.notPressed ?? []).filter(x => x.why === 'not reached').map(x => ({place: 'control', what: 'the control ' + q(x.name), at: null, cover: UNNAMED})));
  const covered = {count: cov.count, places: cov.places}, unreachedNames = cov.places.map(p => p.what).join(' and '), Unreached = unreachedNames ? unreachedNames[0].toUpperCase() + unreachedNames.slice(1) : '';
  const depth = 'at depth 1 the judge pressed ' + pressed + ' of the resting view (' + (rec.notPressed?.length ? 'not pressed: ' + plural(rec.notPressed.length, 'other') + ', links, canvases, disabled or not reached; ' : '') + cov.words + ') (depth 1 is ' + prov(1) + ')';
  const Depth = 'Read ' + depth.replace('at depth 1 the judge', 'at depth 1: the judge'); // the same words at the head of a sentence; "at depth 1" stays as ruled (R1)
  const SETTLED = settledSays(S); // the rule in its own terms and its two limits (ruling 52)
  const out = [];

  // angles/hover-panel-facing
  if (!sheets) {
    const least = it.values.facingFarEdgeRatioMin, facts = {panels: rec.panels, hovers: rec.hovers, leastRatio: least, settle: S, presses: presses.length, covered};
    const tail = ' Read on the panels of the resting view only: ' + depth + ' and gave the pointer to no panel first shown by a press.';
    const turnedNow = rec.panels.filter(p => !p.flat), flatNow = rec.panels.filter(p => p.flat);
    const flatSays = flatNow.length ? ' ' + flatNow.map(p => q(p.name)).join(' and ') + ' was flat at rest: nothing turned there, so nothing could face (' + cite(7) + ').' : '';
    const find = () => basis('config/showcase.json', 'a panel under the pointer turns to face the visitor');
    if (unaccounted) out.push(obs(HOVER, 'unproven', unaccounted + '.' + tail, facts));
    else if (!rec.panels.length) out.push(obs(HOVER, 'not-applicable', 'no panel stands in the resting view, by the census.' + tail, facts, find()));
    else if (!turnedNow.length) out.push(obs(HOVER, 'not-applicable', 'every panel was flat at rest, by the census (' + flatNow.map(p => q(p.name)).join(', ') + '): nothing turned, so nothing could face (' + cite(7) + ').' + tail, facts, find()));
    else {
      const bad = [], open = [], good = [];
      for (const p of turnedNow) { const h = rec.hovers.find(x => x.i === p.i);
        if (!h) open.push(q(p.name) + ' was not given the pointer');
        else if (h.unreached) open.push('the pointer could not rest on ' + q(p.name) + ': something stands above it at its middle and at four points toward its corners');
        else if (!h.on.settled) open.push(q(p.name) + ' was not settled under the pointer (' + unsettledSays(h.on, S) + ')');
        else if (edgeRatio(h.on.quad) < least) bad.push(q(p.name) + ' did not face the visitor: its shorter edge stood at ' + h.restRatio + ' of the longer at rest and at ' + r3(edgeRatio(h.on.quad)) + ' under the pointer; ' + least + ' is the least (config motion.interactions[3].values.facingFarEdgeRatioMin)');
        else if (!h.off.settled) open.push(q(p.name) + ' was not settled after the pointer left (' + unsettledSays(h.off, S) + ')');
        else if (quadOff(h.off.quad, h.rest) > S.withinPx) bad.push(q(p.name) + ' faced the visitor (' + r3(edgeRatio(h.on.quad)) + ') and did not go back when the pointer left: a corner stands ' + r3(quadOff(h.off.quad, h.rest)) + ' px from where it was at rest');
        else good.push(q(p.name) + ' ' + h.restRatio + ' at rest, ' + r3(edgeRatio(h.on.quad)) + ' under the pointer'); }
      const result = bad.length ? 'failed' : open.length ? 'unproven' : 'satisfied';
      out.push(obs(HOVER, result, (result === 'satisfied' ? plural(good.length, 'turned panel') + ' faced the visitor under the pointer and went back when it left (shorter edge over longer: ' + good.join('; ') + '; least ' + least + ').'
        : [...bad, ...open].join('; ') + '.') + flatSays + ' ' + SETTLED[0].toUpperCase() + SETTLED.slice(1) + '.' + tail, facts));
    }
  }

  // light/other-panels-dim
  {
    const want = 1 - it.values.othersDim, d = rec.dim ?? rec.chain?.dim ?? null, inChain = !rec.dim && !!rec.chain?.dim, h = inChain ? rec.chain.dim.hover : rec.hovers?.find(x => x.name === d?.hovered);
    const whereSays = inChain ? 'Read once where the chain first held two panels, after press ' + rec.chain.dim.afterPress + ': ' + depth + '.' : 'Read once, in the resting view: ' + depth + '.';
    const rows = [];
    if (d && h && !h.unreached) { const a = await png(d.suffix + '-rest.png', d.clip), b = await png(d.suffix + '-rest-hidden.png', d.clip), c = await png(d.suffix + '-hover.png', d.clip), e = await png(d.suffix + '-hover-hidden.png', d.clip);
      if (a && b && c && e) for (const o of d.others) { const inkRest = inkIn(a, b, o.box), inkHover = inkIn(c, e, o.box); const coreRest = inkCore(a, b, o.box), coreHover = inkCore(c, e, o.box);
        rows.push({name: o.name, inkRest, inkHover, share: inkRest > 0 ? r3(inkHover / inkRest) : null, coreRest, coreHover, coreShare: coreRest > 0 ? r3(coreHover / coreRest) : null}); } }
    const facts = {wanted: want, within: ACTS.dimWithin, decidedBy: 'the ink at the core of the strokes', hovered: d?.hovered ?? null, others: rows, inChain, presses: presses.length, covered};
    // A control not reached bears on this clause where the resting view held fewer than two panels: what a press of it would open
    // is not known, so the view may hold two panels at once where the judge did not look. Then the clause is never satisfied and
    // never let off; what was read and failed stays failed (ruling 41).
    const bears = s0.panels.length < 2 && cov.count > 0;
    const dimSays = (result, reason, find) => { const word = bears ? underNotReached(result, cov.count) : result;
      out.push(word === result ? obs(DIM, result, reason, facts, find) : obs(DIM, word, Unreached + (cov.count === 1 ? ' is' : ' are') + ' not reached, and what a press of ' + (cov.count === 1 ? 'it' : 'them') + ' would open is not known: this view may hold two panels at once where the judge did not look, so the clause is unproven here (' + cite(41) + '). What was read: ' + reason, facts)); };
    const figures = rows.length ? 'while ' + q(d.hovered) + ' had the pointer ' + rows.map(r => q(r.name) + ' kept ' + (r.coreShare === null ? 'no readable share' : r.coreShare + ' of its ink at the core of its strokes (' + r.coreShare.toFixed(1) + ' to one decimal place; ' + r.share + ' by the sum of its ink, which decides nothing)')).join(' and ') + '; ' + want + ' plus or minus ' + ACTS.dimWithin + ' is ruled (' + prov(4) + '), and the core decides (' + prov(24) + ')' : 'no dimming was read';
    if (sheets) out.push(obs(DIM, 'unproven', FINGER_CITED + ': ' + figures + '. ' + whereSays, facts));
    else if (unaccounted) out.push(obs(DIM, 'unproven', unaccounted + '. ' + whereSays, facts));
    else if (!d) dimSays('not-applicable', 'the view never held two panels at once in anything the judge opened (' + cite(5) + '): ' + plural(s0.panels.length, 'panel') + ' at rest, by the census; ' + depth
      + (rec.chain ? ', and the chain of ' + plural(rec.chain.steps.length - 1, 'press', 'presses') + ' never held two' : ' and none opened a further panel') + '.', basis('config/showcase.json', 'Panels dim when another has the pointer.'));
    else if (!h || h.unreached) out.push(obs(DIM, 'unproven', 'the pointer could not rest on ' + q(d.hovered) + ', so the others were not read. ' + whereSays, facts));
    else if (!h.on.settled) out.push(obs(DIM, 'unproven', q(d.hovered) + ' was not settled under the pointer (' + unsettledSays(h.on, S) + '; ' + SETTLED + '), so the others were not read. ' + whereSays, facts));
    else if (!rows.length) out.push(obs(DIM, 'unproven', 'the pictures of the other panels were not saved. ' + whereSays, facts));
    else if (rows.some(r => r.inkRest < ACTS.inkFloor)) out.push(obs(DIM, 'unproven', rows.filter(r => r.inkRest < ACTS.inkFloor).map(r => q(r.name)).join(' and ') + ' shows too little text at rest to read a dimming from (' + figures + '). ' + whereSays, facts));
    else if (rows.some(r => r.coreShare === null)) out.push(obs(DIM, 'unproven', rows.filter(r => r.coreShare === null).map(r => q(r.name)).join(' and ') + ' shows no stroke at rest to read a dimming from (' + figures + '). ' + whereSays, facts));
    else dimSays(rows.every(r => Math.abs(r.coreShare - want) <= ACTS.dimWithin + 1e-9) ? 'satisfied' : 'failed', figures[0].toUpperCase() + figures.slice(1) + '. ' + whereSays);
  }

  // light/pointer-light-on-tissue-and-nearest-glass
  {
    const li = rec.light ?? {}, eye = ' Light is counted farther than ' + L.ringPx + ' px from the pointer only, and an eye must tell light from the ring round a pointer or a focused control. (' + L.levels + ' levels, ' + L.acrossPx + ' px, a band of ' + L.bandPx + ' px, ' + L.ringPx + ' px: ' + prov(8, 9) + '. Where the nearest point of a panel is a corner, two edges meet there and neither is the nearer, so the better lit of the edges within ' + L.cornerPx + ' px of the nearest is read: ' + L.cornerPx + ' px, the builder\'s own figure, ' + prov(25) + '.)';
    // The heart's box: heart.outline of the readout in the file the judge's own still visit saved (.still.readout.json), at this
    // same address. The pointer's points, picked by this reading's visit, count only where they lie inside that box on tissue.
    const theirs = heartBox(still?.readout?.before ?? null), box = theirs.box, area = box && li.canvas ? areaOf(li.canvas, box) : null;
    const heldFrame = still?.readout?.before?.frame?.frozen === true || li.readout?.frozen === true;
    const boxWords = 'the heart\'s outline is ' + boxSays(box) + ' (left, top, right, bottom; heart.outline of the scene\'s readout, as the judge saved it at the still address; ' + cite(27) + ')';
    const HELD = 'the scene\'s readout says the frame is held (frame.frozen true), and a held study frame is never lit, by the subject\'s own source (src/core/visitor-runtime.ts lines 183 to 185 and 209 at 2adb95e: "A held study frame (?studyFrame=N) is never lit: its picture stays the same whatever the pointer does"), so the lack of a light here proves nothing and the light is proven by nobody (' + cite(28) + ')';
    const facts = {canvas: li.canvas, heartOutline: box, heldFrame, readoutOfTheVisit: li.readout ?? null, tissue: li.tissue, points: li.points, rule: L, covered};
    const said = (result, words) => out.push(obs(LIGHT, result, (sheets && !words.startsWith(FINGER) ? FINGER_CITED + ': ' : '') + words + eye, facts));
    const finger = sheets ? FINGER_CITED + ': ' : '';
    if (!li.canvas) said('unproven', 'no canvas is in view at the still address, so the pointer had no tissue to rest on.');
    else if (!box) said('unproven', theirs.why + ' in the file the judge saved at the still address, so the heart\'s box is not known and the pointer was given no place on it; the box is not guessed from pixels (' + cite(27) + ').');
    else if (!li.points || !area) said('unproven', 'no point of tissue inside the heart\'s outline was found for the pointer: ' + boxWords + ', the heart\'s canvas stands at ' + boxSays(li.canvas) + ' (x, y, width, height)' + (li.noBox ? ', and in this reading\'s own visit ' + li.noBox : ', and no pixel of the canvas inside the outline is brighter than the judge\'s body rule') + '. No point is guessed.');
    else if (!li.reached.every(r => r === true)) said('unproven', 'the pointer could not rest on the tissue at ' + li.points.map((p, k) => p.join(',') + (li.reached[k] === true ? '' : ' (' + li.reached[k] + ' stands above it)')).join(' and ') + '.');
    else {
      const parked = await png('.parked.png'), shots = [await png('.light-1.png'), await png('.light-2.png')], held = rec.turn ? await png('.turn-held.png', rec.turn.clip) : null;
      const glassOf = rec.panels.filter(p => p.quad).map(p => ({name: p.name, quad: p.quad}));
      const tis = tissueOf(parked, area), off = li.points.filter(p => !(tis && tis.is(p[0], p[1])));
      if (off.length) { said('unproven', 'no point of tissue inside the heart\'s outline was found for the pointer: ' + boxWords + ', and the pointer rested at ' + li.points.map(p => p.join(',')).join(' and ') + ', of which ' + off.map(p => p.join(',')).join(' and ') + ' is not tissue inside that outline in the picture at rest. No point is guessed.'); }
      else {
      const t = li.points.map((p, k) => lightAt({parked, shot: shots[k], canvas: area, pointer: p, other: li.points[1 - k]})), g = li.points.map((p, k) => glassAt({parked, shot: shots[k], panels: glassOf, pointer: p}));
      const turnPx = held ? changedPx(shots[1], held, [rec.turn.clip.x, rec.turn.clip.y, rec.turn.clip.x + rec.turn.clip.width, rec.turn.clip.y + rec.turn.clip.height]) : 0;
      const faced = (rec.hovers ?? []).filter(h => h.on && quadOff(h.on.quad, h.rest) > S.withinPx).length, answers = faced > 0 || turnPx >= BEAT_MIN_PX;
      Object.assign(facts, {tissueLight: t, glassLight: g, turnChangedPx: turnPx, panelsThatTurnedUnderThePointer: faced, answersThePointer: answers});
      const lit = t.every(x => x.acrossPx >= L.acrossPx), follows = t.every(x => x.nearerItsOwnPoint), glass = g.every(x => x === null || x.litAlongPx >= L.acrossPx), wrong = [];
      const tissueSays = boxWords + '; with the pointer resting on the tissue at ' + li.points.map((p, k) => p.join(',') + ' the largest lit body was ' + t[k].acrossPx + ' px across (' + t[k].litPx + ' px lit, ' + t[k].litInsideRingPx + ' more inside the ring)').join(' and at ');
      const noGlass = g.some(x => x === null); if (noGlass) facts.glassHalfNotRead = true;
      const glassSays = noGlass ? 'no panel is open, so there is no edge of glass to light, and the half of the clause that names the glass was not read (' + cite(26) + ')' : g.map((x, k) => 'at point ' + (k + 1) + ' the ' + x.edge + ' edge of ' + q(x.panel) + ', ' + x.fromPointerPx + ' px away, was lit along ' + x.litAlongPx + ' px').join(' and ');
      if (!lit) wrong.push('no light crossed the tissue');
      else if (!follows) wrong.push('the light on the tissue did not follow the pointer (its middle stood at ' + t.map(x => x.middle?.join(',')).join(' and ') + ')');
      if (!glass) wrong.push('the nearest edge of glass did not light');
      const back = rec.turn?.reset, backSays = !rec.turn ? '' : back ? '; after the key ' + back.key + ' (the config\'s reset key) ' + back.remainderPx + ' px of the tissue\'s box still differed from rest; the heart\'s outline was ' + boxSays(back.outlineAtOnce) + ' at once and ' + boxSays(back.outlineLater) + ' ' + back.laterMs + ' ms after the key (' + ACTS.turn.againMs + ' ms asked), against ' + boxSays(rec.turn.outlineAtRest) + ' at rest and ' + boxSays(rec.turn.outlineHeld) + ' while the drag was held (printed, deciding nothing; ' + cite(29) + ')' : '; the config names no reset key';
      // The drag is printed here in the ruled words and turns nothing in the clause (ACTS.md, ruling 44).
      const how = 'A drag of one eighth of the width changed ' + turnPx + ' px of the heart\'s picture (' + DRAG_UNJUDGED + '; its figure says only whether the page answers a pointer, which can make a failure and never a pass; ' + cite(44) + ') and ' + plural(faced, 'panel') + ' turned under the pointer' + backSays;
      facts.turn = rec.turn ?? null;
      // The word is stillLight's, and no branch below has another: the branches choose the sentence that goes with it.
      const word = stillLight({finger: sheets, wrong: wrong.length > 0, noGlass, held: heldFrame, answers});
      if (sheets) said(word, finger + tissueSays + '; ' + glassSays + (wrong.length ? '; ' + wrong.join(' and ') : '') + '. ' + how + '.');
      else if (!wrong.length && unaccounted && noGlass) said(word, 'the tissue lit and followed (' + tissueSays + '), but ' + unaccounted + ', so the nearest edge of glass could not be found.');
      else if (!wrong.length && noGlass) said(word, 'the tissue lit and followed (' + tissueSays + '), but ' + glassSays + '. ' + how + '.');
      else if (!wrong.length) said(word, 'the pointer carried a light across the tissue, and it followed: ' + tissueSays + '; ' + glassSays + '. ' + how + '.');
      else if (heldFrame) said(word, HELD + ': ' + wrong.join(' and ') + '; ' + tissueSays + '; ' + glassSays + '. ' + how + '.');
      else if (answers) said(word, wrong.join(' and ') + ': ' + tissueSays + '; ' + glassSays + '. The page answers the pointer at the still address: ' + how[0].toLowerCase() + how.slice(1) + '.');
      else said(word, 'the page does not answer the pointer at the still address (' + how[0].toLowerCase() + how.slice(1) + '), so the lack of a light proves nothing (' + cite(10) + '): ' + wrong.join(' and ') + '; ' + tissueSays + '; ' + glassSays + '.');
      }
    }
  }

  // count/oldest-fold-on-overflow
  {
    const caps = capsOf(config, tuple.band), dl = (rec.downloads ?? []), refused = dl.filter(d => d.ended === 'canceled').length, moved = presses.filter(p => p.addressChanged).length;
    const guards = (dl.length ? ' ' + plural(refused, 'press', 'presses') + ' asked for a download, which was refused' + (dl.length > refused ? '; ' + (dl.length - refused) + ' more asked and the browser did not report it refused' : '') + '.' : '')
      + (moved ? ' ' + plural(moved, 'press', 'presses') + ' changed the address and the page was loaded again.' : '') + ' The page was loaded ' + plural(rec.loads, 'time') + ' in this visit (' + cite(2) + ').';
    const v = rec.chain ? chainVerdict(rec.chain.steps, tuple.band, config) : null;
    // A panel that states nothing (ruling 49): never passed and never failed. A record with no claims at all (one made before
    // the ruling) says so of every panel of its resting view.
    const mute = rec.unstated ?? unstatedOf(s0, tuple.band, 'at rest'), muteThen = mute.filter(x => x.when === mute[0].when).length; // those of the same moment as the first named
    const facts = {covered, caps: caps.cap, onePanelInAll: caps.all !== null, statements: {form: sheets ? 'aria-label' : 'id', atRest: s0.panels.map(p => ({element: p.desc, role: p.role, says: p.says})), unstated: mute}, presses: presses.map(p => ({on: p.on, changed: !!p.changed, opened: p.opened ?? [], addressChanged: !!p.addressChanged, askedDownload: p.askedDownload})), notPressed: rec.notPressed, downloads: dl, loads: rec.loads,
      chain: rec.chain ? {steps: rec.chain.steps, openings: rec.chain.openings, chipPresses: rec.chain.chipPresses, stopped: rec.chain.stopped, notLanded: rec.chain.notLanded ?? null, noPress: rec.chain.noPress ?? null, verdict: v} : null};
    const find = () => basis('config/showcase.json', 'A further panel folds the oldest into a chip.');
    const limit = ' An overflow reached only through a control inside an opened panel is not looked for (' + cite(3) + ').';
    // Every control of the resting view that was not reached bears on this clause: what a press of it would open is not known,
    // so a panel may open beyond the caps where the judge did not press. Then the clause is never satisfied and never let off;
    // what was read and failed stays failed (ruling 41).
    const foldSays = (result, reason, find) => { const word = underNotReached(result, cov.count);
      out.push(word === result ? obs(FOLD, result, reason, facts, find) : obs(FOLD, word, Unreached + (cov.count === 1 ? ' is' : ' are') + ' not reached, and what a press of ' + (cov.count === 1 ? 'it' : 'them') + ' would open is not known: a panel may open beyond the caps where the judge did not press, so the clause is unproven here (' + cite(41) + '). What was read: ' + reason, facts)); };
    if (unaccounted) foldSays('unproven', unaccounted + '; ' + depth + '.' + guards);
    else if (mute.length) foldSays('unproven', 'the panel ' + mute[0].element + ' (marked ' + mute[0].role + ') ' + mute[0].why + ' ' + mute[0].when + (muteThen > 1 ? ', and ' + plural(muteThen - 1, 'other') + ' likewise' : '') + ': the page does not state which panel it is, so the judge cannot tell it across a press, and the clause is neither passed nor failed (' + cite(49) + '); ' + depth + '.' + guards);
    else if (dl.length > refused) foldSays('unproven', Depth + ', and a download was asked for that the browser did not report refused.' + guards);
    else if (!rec.chain) foldSays('not-applicable', Depth + ' and none opened a panel, so no panel opened beyond the caps (' + caps.say(s0) + ' at rest; ' + caps.words + ').' + guards + limit, find());
    else if (v.unclear.length) foldSays('unproven', v.unclear[0] + '; ' + depth + '.' + guards);
    else if (v.faults.length) foldSays('failed', v.faults[0][0].toUpperCase() + v.faults[0].slice(1) + '. In the chain of ' + plural(rec.chain.steps.length - 1, 'press', 'presses') + ', ' + depth + '.' + guards);
    else if (!v.reached) foldSays('not-applicable', Depth + '; in the chain of ' + plural(rec.chain.openings, 'opening') + (rec.chain.stopped ? ' (' + rec.chain.stopped + ')' : '') + ' no panel opened beyond the caps (' + caps.words + ').' + guards + limit, find());
    else if (rec.chain.notLanded) foldSays('unproven', 'the oldest panel folded into a chip, and the press on the chip ' + q(rec.chain.notLanded.chip) + ' is not shown to land on it: at ' + rec.chain.notLanded.at.join(',') + ', its middle and the one point the judge would press, the page\'s own hit test names ' + rec.chain.notLanded.cover + ' and not the chip, so no press was made there and the clause is neither passed nor failed (' + cite(49) + '); ' + depth + '.' + guards);
    else if (rec.chain.noPress) { const n = noPressSays(rec.chain.noPress, tuple.band, config); foldSays(n.result, n.words + ' ' + Depth + '.' + guards, n.result === 'failed' ? basis('config/showcase.json', KIT_CHIP) : undefined); }
    else if (rec.chain.stopped) foldSays('failed', 'The oldest panel folded into a chip, but ' + rec.chain.stopped + ': pressing the chip did not open it again. ' + Depth + '.' + guards); // a record made before ruling 50
    else if (!v.reopened) foldSays('unproven', 'the oldest panel folded into a chip and the chip was not pressed; ' + depth + '.' + guards);
    else foldSays('satisfied', v.events.filter(e => /folded|again/.test(e)).join('; ') + (v.ties ? ' (the judge saw no order among the panels of the resting view: any of them counts as the oldest there)' : '') + '. ' + caps.words[0].toUpperCase() + caps.words.slice(1) + '. ' + Depth + ', then the chain of ' + plural(rec.chain.steps.length - 1, 'press', 'presses') + '.' + guards + limit);
  }
  return out;
}

// What is registered is the reading's whole list, every page of it (fixtures/acts.mjs; ACTS.md, ruling 47).
export const reading = {name: NAME, clauses: CLAUSES, fixtures: actsFixtures, visit, judge};
