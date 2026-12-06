// The reading "sharp": performance/retain-text-sharpness-under-load. config/showcase.json, limit `performance`: "Never give up
// the sharpness of text." kit/02-SUBJECT.md, Performance: a lower level "never changes the heart's shape or color, the data, or
// any text". The judge makes no load: it waits for the page to lower its own pixel ratio, sees that from outside (the scene's
// canvas, its buffer against its box), and compares the text read then with the text of the same view held at its level.
// Every ruling stands in ACTS.md, rulings 53 to 60; every figure below is provisional until the look sample and prints so.
//
// THE VISIT, in this order, and nothing else (ACTS.md, ruling 53). Nothing is pressed or moved by this reading. One listener
// that only counts the scene's own drawn events is added on the held load; it changes nothing in the page and is taken away
// after the second read.
//   1. THE FREE VISIT, the first load: the scene's canvas is looked at every SHARP.everyMs from the first look that finds it with
//      a buffer and a box. The looking ends at the lowest pixel ratio of the basis, or when a wait runs out (SHARP.firstStepMs to
//      the first step; after a step seen, twice the basis's own figure). There, E ms after that first look, the text is read ONCE:
//      the judge owner's census and, in the same call, the strings the census does not give. The canvas is looked at once more;
//      where its ratio moved during the read, the text is read once again.
//      The first load is a FREE FIRST LOAD, declared to the kit: its address names no level, and nothing the kit's watch counts
//      there voids; what it counted is given back by the kit's second load and printed (ACTS.md, ruling 59).
//   2. THE HELD VISIT, the kit's own second load in the same page, whose address names the level (reading-kit.mjs, load): its
//      first look gives the view's top ratio. The text is read E ms after that look and once more SHARP.heldAgainMs later. Where
//      the free visit showed no step against that top ratio, nothing is waited for and nothing read. The scene's own drawn events
//      are counted from before the first read; the count is read after the first read and before the second (ruling 57).
// THE JUDGING: a step is seen where the ratio the free visit's text was read at stands on a rung of the basis below the held
// ratio. The free visit's one read is compared with the held visit's read at E; what differs between the held visit's own two
// reads moves on the held page and is not compared (ACTS.md, ruling 57). An item that reads the same in both counts as still
// only where the page drew at least one picture between them: where none was counted, or no count was kept, the clause is
// unproven before any difference is read, never passed and never failed, and the count is printed in every reason.
//
// WHAT IS NOT READ, named in every reason that passes: the rungs passed on the way are seen as ratios and not as text; the
// reflection rungs of the basis change nothing outside the canvas; text the scene itself paints inside its canvas; and the
// held visit is a second load in the page of the first, so what a page keeps between loads is carried into it.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {ACTS, cite} from './acts.mjs';
import {census} from './census.mjs';
import {sharpFixtures} from './fixtures/sharp.mjs';
import {opened} from './reading-kit.mjs';
import {LEVEL} from './readout.mjs';

const NAME = 'sharp', CLAUSE = 'performance/retain-text-sharpness-under-load', HOST = 'priorbeat-heart', DRAWN = 'priorbeat:drawn';
export const SHARP = {
  everyMs: ACTS.settle.everyMs, // ruling 58: the interval acts.mjs already uses for its waiting looks
  firstStepMs: 20000,           // ruling 58: the wait to the first step, from the first look that finds the canvas with a buffer and a box
  afterStepTimes: 2,            // ruling 58: after a step seen, twice the basis's figure (confirmWindows x probeFrames / minFps), worked and not typed
  heldAgainMs: 1000,            // ruling 58: the held visit's second read, long enough for a clock that shows seconds to show its next one
  rungPx: 1,                    // ruling 55: a rung is reached where each side of the buffer is within 1 px of its box times the rung: arithmetic on whole pixels, no allowance
  named: 3,                     // how many names a reason lists before it gives the count alone (the builder's own; no verdict rests on it)
  reading: ACTS.reading,        // ruling 58: the whole bound of one cell's reading, both visits together: the figure ruling 40 gives acts, the same number and not a second one
  tieRule: 'The two lists are walked from their heads together. Two heads of the same words are partners. Otherwise the head of the first list is passed where the longest pairing of what follows loses nothing by it, and the head of the second list where it would.'
};
const prov = (...n) => 'provisional until the look sample; ' + cite(...n);
const BOUND_PROVISIONAL = 'provisional until a full pass on the product has given the largest reading of one page; ' + cite(40, 58);

// THE BASIS (config/showcase.json, perf): the rungs, and the figure the wait after a step is worked from. Nothing is typed here.
export function basisOf(config) {
  const p = config?.perf, f = p?.fallback, num = v => typeof v === 'number' && Number.isFinite(v) && v > 0;
  if (!f || !Array.isArray(f.pixelRatios) || !f.pixelRatios.length || !f.pixelRatios.every(num) || !Array.isArray(f.reflectionPx) || ![f.confirmWindows, p.probeFrames, p.minFps].every(num))
    throw Error('the config gives no basis for the frame-rate fallback (perf.fallback.pixelRatios, reflectionPx, confirmWindows; perf.probeFrames, minFps)');
  const stepMs = f.confirmWindows * p.probeFrames / p.minFps * 1000;
  return {pixelRatios: [...f.pixelRatios].sort((a, b) => b - a), reflectionPx: [...f.reflectionPx], confirmWindows: f.confirmWindows, probeFrames: p.probeFrames, minFps: p.minFps,
    stepMs, afterStepMs: SHARP.afterStepTimes * stepMs, lowest: Math.min(...f.pixelRatios)};
}

// THE RUNGS (ACTS.md, ruling 55). c: a canvas as a look gives it, {buffer: [w, h], box: [w, h]}.
export const ratioOf = c => [c.buffer[0] / c.box[0], c.buffer[1] / c.box[1]];
const standsAt = (c, q, px = SHARP.rungPx) => Math.abs(c.buffer[0] - c.box[0] * q[0]) <= px && Math.abs(c.buffer[1] - c.box[1] * q[1]) <= px;
export const standsOn = (c, rung, px = SHARP.rungPx) => standsAt(c, [rung, rung], px);
// The rungs of the basis below the held ratio, highest first: m of "n of m rungs".
export const rungsBelow = (top, rungs) => rungs.filter(r => !standsOn(top, r) && r < Math.min(...ratioOf(top))).sort((a, b) => b - a);
// Where a canvas stands against the held visit's: at the top ratio, on a rung of the basis below it (the nearest where two are
// within the pixel, the higher where both are as near), lower and on no rung, or higher.
export function placeOf(c, top, rungs, px = SHARP.rungPx) {
  const q = ratioOf(top); if (standsAt(c, q, px)) return {at: 'top'};
  const off = r => Math.abs(c.buffer[0] - c.box[0] * r) + Math.abs(c.buffer[1] - c.box[1] * r), on = rungsBelow(top, rungs).filter(r => standsOn(c, r, px)).sort((a, b) => off(a) - off(b) || b - a);
  if (on.length) return {at: 'rung', rung: on[0]};
  const lower = c.buffer[0] < c.box[0] * q[0] - px || c.buffer[1] < c.box[1] * q[1] - px, higher = c.buffer[0] > c.box[0] * q[0] + px || c.buffer[1] > c.box[1] * q[1] + px;
  return {at: lower && !higher ? 'lower, on no rung' : 'higher'};
}
const lowerThan = (a, b) => a.buffer[0] * b.box[0] < b.buffer[0] * a.box[0] || a.buffer[1] * b.box[1] < b.buffer[1] * a.box[1];
const movedFrom = (a, b) => !a || !b || a.buffer[0] !== b.buffer[0] || a.buffer[1] !== b.buffer[1] || a.box[0] !== b.box[0] || a.box[1] !== b.box[1];

// THE PAIRING OF TWO READS (ACTS.md, ruling 57): partners by the longest run of equal words in the census's own order, so a
// node that comes or goes shifts no other item's partner. The tie rule is SHARP.tieRule, held by a test.
export function pairWords(a, b) {
  const n = a.length, m = b.length, L = Array.from({length: n + 1}, () => new Uint32Array(m + 1)), pairs = [];
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  for (let i = 0, j = 0; i < n && j < m;) { if (a[i] === b[j]) pairs.push([i++, j++]); else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  return pairs;
}
// What is compared of an item (ruling 57): the eleven strings of its own element, the transform, the filter and the opacity of
// that element and each ancestor (nearest first), and its box as the census rounds it.
export const PROPS = ['fontSize', 'fontWeight', 'fontFamily', 'fontStyle', 'letterSpacing', 'lineHeight', 'textTransform', 'color', 'opacity', 'visibility', 'textShadow', 'transforms', 'filters', 'opacities', 'box'];
// The items of one read: the census's painted text items (census.mjs, runs: the ones the text limit reads), in the census's own
// order, each with the strings read beside the census in the same call. Text the census lists as clipped to nothing or out of
// view, and inked text it does not list at all (not rendered), is counted and not compared.
export function itemsOf(read) {
  const c = read.census, x = read.extra, runs = [...c.runs].sort((a, b) => a.order - b.order);
  return {items: runs.map(r => ({order: r.order, text: r.text, in: r.parentDesc, rect: r.rect, props: x.styles[x.of[r.order]] ?? null})),
    notCompared: {clippedToNothing: c.clippedToNothing.length, outOfView: c.outOfView.length, notRendered: Math.max(0, x.inked - runs.length - c.clippedToNothing.length - c.outOfView.length)}};
}
const nameOf = x => JSON.stringify(x.text.slice(0, 60)) + ' in ' + x.in, valueOf = (x, p) => p === 'box' ? x.rect.join(',') : x.props[p] ?? null;
// THE COMPARISON (ruling 57). held: the held visit's read at E. again: its second read. free: the free visit's one read.
//   still       an item of `held` with a partner in `again`. Each must be found in `free` with the same words, else a fault.
//   compared    the still items found. Each property and the box is compared, except those that differ between the item's own
//               two held reads (movingProps).
//   gone, come  items of `held` with no partner in `again`, and of `again` with none in `held`.
//   freeMoving  an item of `free` with no partner, standing between two still neighbours between which the held visit's own
//               two reads differ: not compared. Where the held page stands still there it is a fault: text the held page
//               does not show.
export function compareReads({held, again, free}) {
  const words = l => l.map(x => x.text), p12 = pairWords(words(held), words(again)), to2 = new Map(p12), from2 = new Set(p12.map(p => p[1]));
  const stillAt = held.map((_, i) => i).filter(i => to2.has(i)), still = stillAt.map(i => held[i]), pf = pairWords(words(still), words(free)), toFree = new Map(pf), found = pf.map(p => p[0]);
  const faults = [], movingProps = []; let compared = 0, unread = 0;
  still.forEach((s, k) => { const f = toFree.get(k);
    if (f === undefined) { faults.push({kind: 'words', item: nameOf(s), held: s.text, free: null}); return; }
    const h2 = again[to2.get(stillAt[k])], x = free[f];
    if (!s.props || !h2.props || !x.props) { unread++; return; }
    compared++;
    for (const p of PROPS) { const a = valueOf(s, p), b = valueOf(h2, p), c = valueOf(x, p);
      if (a !== b) movingProps.push({item: nameOf(s), property: p, first: a, second: b});
      else if (a !== c) faults.push({kind: p === 'box' ? 'box' : 'property', item: nameOf(s), property: p, held: a, free: c}); } });
  // An item of the free read with no partner: the stretch it stands in, between the still items found before and after it.
  const freeMoving = [], paired = new Set(pf.map(p => p[1]));
  for (let f = 0, k = -1; f < free.length; f++) {
    if (paired.has(f)) { k++; continue; }
    const before = k >= 0 ? stillAt[found[k]] : -1, after = k + 1 < found.length ? stillAt[found[k + 1]] : held.length;
    const from = before >= 0 ? to2.get(before) : -1, till = after < held.length ? to2.get(after) : again.length;
    let moves = false; for (let i = before + 1; i < after; i++) if (!to2.has(i)) moves = true; for (let j = from + 1; j < till; j++) if (!from2.has(j)) moves = true;
    if (moves) freeMoving.push(nameOf(free[f])); else faults.push({kind: 'added', item: nameOf(free[f]), held: null, free: free[f].text});
  }
  return {items: {held: held.length, again: again.length, free: free.length}, still: still.length, compared, unread, movingProps, movingItems: new Set(movingProps.map(x => x.item)).size,
    gone: held.filter((_, i) => !to2.has(i)).map(nameOf), come: again.filter((_, j) => !from2.has(j)).map(nameOf), freeMoving, faults};
}

// INSIDE THE PAGE. One look: the page's own clock and address, and the scene's canvas as the judge tells it (judge.mjs: a
// canvas inside the element with the id priorbeat-heart), with its buffer and its box. It changes nothing.
export function lookIn(hostId, word) {
  const h = document.getElementById(hostId), inHost = h ? [...h.querySelectorAll('canvas')] : [], r1 = v => Math.round(v * 1000) / 1000;
  let canvas = null; for (const c of inHost) { const b = c.getBoundingClientRect(); if (c.width > 0 && c.height > 0 && b.width > 0 && b.height > 0) { canvas = {buffer: [c.width, c.height], box: [r1(b.width), r1(b.height)]}; break; } }
  return {now: r1(performance.now()), origin: performance.timeOrigin, address: location.pathname + location.search, named: new URLSearchParams(location.search).has(word), host: !!h, inHost: inHost.length, onPage: document.querySelectorAll('canvas').length, canvas};
}
// The strings the census does not give (ruling 57), by the census's own walk and its own count of the text nodes (`order`), so
// that each row of the census finds its strings: of the text's own element, eleven computed strings; of that element and each
// ancestor, nearest first, the transform (with rotate, scale and translate where they are set), the filter and the opacity.
export function extraIn() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), seen = new Map(), styles = [], of = {}; let order = -1, inked = 0;
  const some = v => v && v !== 'none';
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement; order++;
    if (!parent || !node.data.trim() || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'].includes(parent.tagName)) continue;
    inked++;
    let at = seen.get(parent);
    if (at === undefined) { const s = getComputedStyle(parent), t = [], f = [], o = [];
      for (let n = parent; n && n.nodeType === 1; n = n.parentElement) { const q = n === parent ? s : getComputedStyle(n);
        t.push([q.transform, some(q.rotate) ? 'rotate ' + q.rotate : '', some(q.scale) ? 'scale ' + q.scale : '', some(q.translate) ? 'translate ' + q.translate : ''].filter(Boolean).join(' ')); f.push(q.filter); o.push(q.opacity); }
      at = styles.push({fontSize: s.fontSize, fontWeight: s.fontWeight, fontFamily: s.fontFamily, fontStyle: s.fontStyle, letterSpacing: s.letterSpacing, lineHeight: s.lineHeight, textTransform: s.textTransform, color: s.color,
        opacity: s.opacity, visibility: s.visibility, textShadow: s.textShadow, transforms: t.join(' | '), filters: f.join(' | '), opacities: o.join(' | ')}) - 1; seen.set(parent, at); }
    of[order] = at;
  }
  return {inked, styles, of};
}
// THE COUNT OF THE PICTURES ON THE HELD LOAD (ACTS.md, rulings 53 and 57). The scene says each picture it drew in one event on the
// heart's element. countDrawnIn adds one listener on the document, in the capture phase, which does nothing but add one to a
// number; the number and the listener stand in an object the page has no name for, held by a handle of the judge's.
// takeAwayIn takes that same listener away and gives the number as it stood. Neither writes anything into the page.
export function countDrawnIn(event) { const h = {n: 0, event}; h.heard = () => { h.n++; }; document.addEventListener(event, h.heard, {capture: true}); return h; }
export function takeAwayIn(h) { document.removeEventListener(h.event, h.heard, {capture: true}); return h.n; }
// ONE function for the page, made of the judge owner's census (census.mjs, untouched: nothing is awaited in it) and the strings
// above: the page is asked once and answers both from the same moment (as acts.mjs, censusWithClaims; ACTS.md, ruling 49).
export const readIn = new Function('opts', 'return {census: (' + census + ')(opts), extra: (' + extraIn + ')()};');

// THE FREE VISIT (rulings 53, 56 and 58), against whatever gives looks: io.look() => a look, io.sleep(ms), io.read(suffix).
const r1 = v => Math.round(v * 10) / 10;
export async function freeVisit(io, F, B) {
  const first = await io.look(), out = {address: first.address, named: first.named, originMs: first.origin, firstLookMs: first.now, inHost: first.inHost, onPage: first.onPage};
  if (!first.host) return {...out, end: 'no host'};
  if (first.inHost === 0) return {...out, end: 'no canvas'};
  if (first.named) return {...out, end: 'the level is named'};
  let cur = first, looks = 1;
  while (!cur.canvas) { if (cur.now - first.now >= F.firstStepMs) return {...out, end: 'no buffer or box', lookedMs: r1(cur.now - first.now), looks}; await io.sleep(F.everyMs); cur = await io.look(); looks++; }
  const t0 = cur.now, row = c => ({ms: r1(c.now - t0), buffer: c.canvas.buffer, box: c.canvas.box}), seen = [row(cur)], drops = [], waits = [];
  let from = t0, wait = F.firstStepMs, kind = 'to the first step', end, last = cur;
  for (;;) {
    if (standsOn(cur.canvas, B.lowest)) { end = 'the lowest pixel ratio of the basis'; break; }
    if (cur.now - from >= wait) { end = 'a wait ran out'; waits.push({kind, ms: wait, ranOut: true}); break; }
    await io.sleep(F.everyMs); cur = await io.look(); looks++;
    if (!cur.canvas) return {...out, firstCanvasMs: t0, end: 'the canvas was lost', lostMs: r1(cur.now - t0), looks, seen, drops, waits};
    if (movedFrom(cur.canvas, last.canvas)) seen.push(row(cur));
    if (lowerThan(cur.canvas, last.canvas)) { drops.push({ms: r1(cur.now - t0), from: last.canvas.buffer, to: cur.canvas.buffer, box: cur.canvas.box}); waits.push({kind, ms: wait, ranOut: false, waitedMs: r1(cur.now - from)}); from = cur.now; wait = B.afterStepMs; kind = 'after a step seen'; }
    last = cur;
  }
  // The one read, at the end; the look after it; where the ratio moved during the read, one read more, and the look after that.
  const E = r1(cur.now - t0); await io.read('free'); let after = await io.look(), readAgain = false, movedTwice = false; looks++;
  if (movedFrom(after.canvas, cur.canvas)) { if (after.canvas) seen.push(row(after)); readAgain = true; await io.read('free-again'); const then = await io.look(); looks++; movedTwice = movedFrom(then.canvas, after.canvas); if (movedTwice && then.canvas) seen.push(row(then)); after = then; }
  return {...out, firstCanvasMs: t0, end, E, looks, seen, drops, waits, readAgain, movedTwice, readAt: after.canvas ? {buffer: after.canvas.buffer, box: after.canvas.box} : null};
}
// THE HELD VISIT (ruling 53): the top ratio at its first look; the text at E ms after that look and once more F.heldAgainMs
// later; the ratio the same at every look, else the word was not taken. wanted(top): false where the free visit showed no step
// against this top ratio, and then nothing is waited for and nothing read.
export async function heldVisit(io, F, E, wanted = () => true) {
  const first = await io.look(), out = {address: first.address, named: first.named, originMs: first.origin, firstLookMs: first.now, inHost: first.inHost};
  if (!first.host || first.inHost === 0) return {...out, end: 'no canvas'};
  if (!first.named) return {...out, end: 'the level is not named'};
  let cur = first, looks = 1, moved = null;
  while (!cur.canvas) { if (cur.now - first.now >= F.firstStepMs) return {...out, end: 'no buffer or box', lookedMs: r1(cur.now - first.now), looks}; await io.sleep(F.everyMs); cur = await io.look(); looks++; }
  const t0 = cur.now, top = {buffer: cur.canvas.buffer, box: cur.canvas.box}, q = ratioOf(top);
  if (!wanted(top)) return {...out, firstCanvasMs: t0, top, looks, moved, end: 'not read'};
  const look = async () => { cur = await io.look(); looks++; if (!moved && (!cur.canvas || movedFrom({buffer: cur.canvas.buffer, box: top.box}, top) || !standsAt(cur.canvas, q))) moved = {ms: r1(cur.now - t0), buffer: cur.canvas?.buffer ?? null, box: cur.canvas?.box ?? null}; };
  // The count of the scene's drawn events (rulings 53 and 57): the one listener is added here, on the held load, before the
  // waits and the reads; the count is read after the first read and before the second; the listener is taken away after the
  // second read. A count that was not kept (no way to count was given, or the page did not answer) is null, never 0.
  const C = io.drawn ?? null, whole = n => Number.isInteger(n) && n >= 0 ? n : null; let h = null;
  if (C) try { h = await C.begin(); } catch { h = null; }
  const counted = async () => { if (!h) return null; try { return whole(await C.count(h)); } catch { return null; } };
  let afterFirstRead = null, beforeSecondRead = null, atTakingAway = null, ended = false; const reads = [];
  try {
    while (cur.now - t0 < E) { await io.sleep(Math.min(F.everyMs, E - (cur.now - t0))); await look(); }
    reads.push({suffix: 'held', atMs: r1(cur.now - t0)}); await io.read('held'); afterFirstRead = await counted(); await look();
    const due = reads[0].atMs + F.heldAgainMs;
    while (cur.now - t0 < due) { await io.sleep(Math.min(F.everyMs, due - (cur.now - t0))); await look(); }
    beforeSecondRead = await counted(); reads.push({suffix: 'held-again', atMs: r1(cur.now - t0)}); await io.read('held-again');
    if (h) { ended = true; try { atTakingAway = whole(await C.end(h)); } catch { atTakingAway = null; } }
  } finally { if (h && !ended) try { await C.end(h); } catch { /* the page did not answer: the visit's own fault says why */ } } // a visit that breaks off leaves no listener behind
  await look();
  const drawn = h ? {afterFirstRead, beforeSecondRead, between: afterFirstRead !== null && beforeSecondRead !== null ? beforeSecondRead - afterFirstRead : null, atTakingAway, takenAway: atTakingAway !== null} : null;
  return {...out, firstCanvasMs: t0, top, looks, moved, reads, drawn, end: 'read'};
}

// THE VERDICT, from the record and the three reads (rulings 53 to 60). basis: 'config' (the limit's own sentence) where the
// text was compared, else null. kitSpeaks: what the kit's own record says of a scene on this view, or null.
const size = v => v[0] + 'x' + v[1], num = v => String(Math.round(v * 1000) / 1000), ratioSays = c => { const [w, h] = ratioOf(c); return num(Math.min(w, h)) + ' (' + size(c.buffer) + ' in ' + size(c.box) + ')'; };
const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many), upTo = (l, n = SHARP.named) => l.slice(0, n).join(', ') + (l.length > n ? ' and ' + (l.length - n) + ' more' : '');
const LIMITS = 'Limits of this reading (' + cite(53, 55, 57) + '): the text is read once, at the lowest ratio seen, so the rungs passed on the way are seen as ratios and not as text; the reflection rungs of the basis change nothing outside the canvas and are not read; '
  + 'text the scene itself paints inside its canvas is not read by this reading; the held visit is a second load in the page of the first, so what a page keeps between loads is carried into it.';
export function verdictOf(rec, reads, config, kitSpeaks = null) {
  const B = basisOf(config), F = SHARP, free = rec?.free, held = rec?.held, out = (result, reason, facts = {}, basis = null) => ({result, reason, facts: {reading: NAME, jobs: rec?.jobs ?? null, pagesOpen: rec?.pagesOpen ?? null, free, held, basis: B, ...facts}, basis});
  if (!free) return out('unproven', 'the visit of the reading sharp saved no record. Pictures counted between the held visit\'s two reads: none, for no visit was recorded (' + cite(53, 57) + ').');
  const figures = 'Figures: looks ' + F.everyMs + ' ms apart; ' + F.firstStepMs + ' ms waited for the first step, counted from the first look that found the scene\'s canvas with a buffer and a box; ' + B.afterStepMs + ' ms waited after a step seen (twice the basis\'s figure, '
    + F.afterStepTimes + ' x confirmWindows ' + B.confirmWindows + ' x probeFrames ' + B.probeFrames + ' / minFps ' + B.minFps + ', worked from config/showcase.json); the held visit read again ' + F.heldAgainMs + ' ms after its first read; '
    + F.reading.boundMs + ' ms for both visits together: each ' + prov(58) + '.';
  const jobs = (rec.jobs === null || rec.jobs === undefined ? 'The jobs figure is not handed to a reading' : 'Jobs ' + rec.jobs) + '; ' + plural(rec.pagesOpen ?? 0, 'page') + ' stood open in the judge\'s browser when this visit began; no word of this reading turns on either (' + cite(59) + ').';
  const moments = free.firstCanvasMs === undefined ? 'The free visit\'s page began to load at ' + new Date(free.originMs).toISOString() + ' and was first looked at ' + r1(free.firstLookMs) + ' ms after that.'
    : 'The free visit\'s page began to load at ' + new Date(free.originMs).toISOString() + '; the first look that found the scene\'s canvas with a buffer and a box stood ' + r1(free.firstCanvasMs) + ' ms after that, and every wait counts from that look, not from the navigation (' + cite(58) + ').';
  // What the kit's watch counted on the free first load, as its second load gives it back: printed, and void of nothing there (ruling 59).
  // The kit's figure is what its watch counted since it last closed its books on that document: the quiet before the reading, or
  // the quiet after the last act. This reading makes no act, so the figure is read as the count from that first quiet to the leaving.
  const L = rec.left, watched = L ? 'On the free first load, from the kit\'s quiet before the reading to the leaving of that load (this reading makes no act, so that is the whole of its stay), the kit\'s watch counted ' + plural(L.changes ?? 0, 'change') + ' and ' + plural(L.words ?? 0, 'change') + ' of the label layer\'s word, and the document was ' + (L.replaced ? '' : 'not ') + 'replaced; '
      + 'by this reading\'s declaration of a free first load a counted change voids nothing there, and on the held load everything voids as ever (' + cite(59) + ').'
    : 'The free first load was not left for a second load, so what the kit\'s watch counted on it stands in the kit\'s record alone (' + cite(59) + ').';
  // THE PICTURES COUNTED ON THE HELD LOAD, printed in every reason (rulings 53 and 57).
  const D = held?.end === 'read' ? held.drawn ?? null : null, kept = !!D && Number.isInteger(D.between) && D.between >= 0;
  const counter = 'the scene\'s own ' + DRAWN + ' events, counted by one listener added on the held load, which changes nothing in the page' + (D ? D.takenAway ? ' and was taken away after the second read' : '; its taking away after the second read did not answer' : '');
  const pictures = held?.end !== 'read' ? 'Pictures counted between the held visit\'s two reads: none, for the held visit made no two reads (' + cite(53, 57) + ').'
    : kept ? 'Pictures counted between the held visit\'s two reads: ' + D.between + ' (' + counter + '; ' + D.afterFirstRead + ' counted by the end of the first read and ' + D.beforeSecondRead + ' by the start of the second; ' + cite(53, 57) + ').'
    : 'Pictures counted between the held visit\'s two reads: no count was kept (' + counter + '; ' + cite(53, 57) + ').';
  const tail = ' ' + pictures + ' ' + watched + ' ' + jobs + ' ' + moments + ' ' + figures;
  const NOLOAD = 'The judge made no load: it waited for the page to lower its own pixel ratio (' + cite(53) + ').';
  if (free.end === 'no host') return out('unproven', 'the page holds no element with the id ' + HOST + ' at the free visit\'s first look, so the scene\'s canvas cannot be told from another (' + cite(54) + ').' + tail);
  if (free.end === 'no canvas') {
    // A reading taken from the page never says that the clause does not apply (ruling 60): nothing was read, and it says what was looked for and not found.
    const found = free.onPage ? plural(free.onPage, 'canvas', 'canvases') + ' elsewhere on the page, which ' + (free.onPage === 1 ? 'is' : 'are') + ' not the scene\'s' : 'the page holds no canvas at all';
    return out('unproven', 'nothing was read: there is no canvas of the scene on this view. Looked for: a canvas inside the element with the id ' + HOST + ', which is the scene\'s canvas as judge.mjs tells it, at the free visit\'s first look. Not found: that element holds no canvas (' + found + '). '
      + (kitSpeaks ? 'The kit\'s own record speaks of a scene here: ' + kitSpeaks + '; the two words do not agree. ' : 'The kit\'s own record of the view says nothing of a scene\'s canvas here. ')
      + 'With no canvas there is no ratio to see a step by, so nothing is said of the text; a reading taken from the page never says not applicable (' + cite(54, 60) + ').' + tail);
  }
  if (free.end === 'the level is named') return out('unproven', 'the free visit was not free: its address ' + free.address + ' names the level, so the page holds its level and takes no step of its own. Nothing was waited for and nothing read (' + cite(53, 59) + ').' + tail);
  if (free.end === 'no buffer or box') return out('unproven', 'the scene\'s host holds ' + plural(free.inHost, 'canvas', 'canvases') + ', but none with a buffer and a box: looked for at ' + plural(free.looks, 'look') + ' over ' + free.lookedMs + ' ms. That is not "no canvas", and there is no buffer or no box to tell a step by (' + cite(54) + ').' + tail);
  const seen = 'the free visit\'s ratios: ' + free.seen.map(s => 'ratio ' + ratioSays(s) + ' at ' + s.ms + ' ms').join(', ') + '; its waits: ' + (free.waits.map(w => w.kind + ' ' + w.ms + ' ms' + (w.ranOut ? ', which ran out' : ', a step seen after ' + w.waitedMs + ' ms')).join('; ') || 'none') + '; ' + plural(free.looks, 'look');
  if (free.end === 'the canvas was lost') return out('unproven', 'the scene\'s canvas had a buffer and a box and then lost one, ' + free.lostMs + ' ms after the first look that found it. Seen: ' + seen + ' (' + cite(56) + ').' + tail);
  if (!held) return out('unproven', 'the held visit was not made. Seen: ' + seen + ' (' + cite(56) + ').' + tail);
  if (held.end === 'the level is not named') return out('unproven', 'the held visit was not held: its address ' + held.address + ' does not name the level (' + cite(53) + '). Seen: ' + seen + '.' + tail);
  if (held.end === 'no canvas' || held.end === 'no buffer or box') return out('unproven', 'the held visit found no canvas of the scene with a buffer and a box, where the free visit found one. Seen: ' + seen + ' (' + cite(56) + ').' + tail);
  const topSays = 'the held visit stood at ratio ' + ratioSays(held.top), below = rungsBelow(held.top, B.pixelRatios), rungs = 'the basis\'s pixel ratios are ' + B.pixelRatios.join(', ');
  const all = 'Seen: ' + seen + '; ' + topSays + ' at its first look; ' + rungs + ' (' + cite(56) + ').';
  if (!free.readAt || free.movedTwice) return out('unproven', 'the canvas\'s ratio moved during the free visit\'s read and during the one read more, so the text was read at no known ratio. ' + all + tail);
  const place = placeOf(free.readAt, held.top, B.pixelRatios), lowest = free.seen.some(s => lowerThan(s, free.readAt));
  if (place.at === 'higher') return out('unproven', 'the free visit\'s text was read at ratio ' + ratioSays(free.readAt) + ', which stands higher than the held visit\'s, so the held ratio is not the view\'s top ratio and no step can be told against it. ' + all + tail);
  if (place.at === 'top') return out('unproven', 'no step inside the bound: the page did not lower its pixel ratio while the judge waited. ' + NOLOAD + ' ' + all + tail);
  if (place.at !== 'rung') return out('unproven', 'the free visit\'s ratio ' + ratioSays(free.readAt) + ' stands lower than the held visit\'s and on no rung of the basis: a rung is reached where each side of the buffer is within ' + F.rungPx + ' px of its box times the rung (arithmetic on whole pixels, not an allowance). ' + all + tail);
  if (lowest) return out('unproven', 'the page\'s ratio stood lower before the text was read than at the read (' + ratioSays(free.readAt) + '), so the text was not read at the lowest ratio seen. ' + all + tail);
  if (held.end !== 'read') return out('unproven', 'the held visit was not read though the free visit shows a step against it. ' + all + tail);
  if (held.moved) return out('unproven', 'the word was not taken: the held visit\'s address names the level and its ratio moved, to ' + (held.moved.buffer ? size(held.moved.buffer) + ' in ' + size(held.moved.box) : 'no canvas') + ' at ' + held.moved.ms + ' ms after its first look. ' + all + tail);
  const freeRead = reads?.free, heldRead = reads?.held, againRead = reads?.again;
  if (!freeRead || !heldRead || !againRead) return out('unproven', 'a read of the text was not saved (' + [['the free visit\'s', freeRead], ['the held visit\'s first', heldRead], ['the held visit\'s second', againRead]].filter(x => !x[1]).map(x => x[0]).join(', ') + '). ' + all + tail);
  // STILL ONLY WHERE THE PAGE DREW (ruling 57): before any difference is read. An item that reads the same in the held visit's
  // two reads may be one that changes only with a picture; where the page drew none between them, or no count was kept, nothing
  // shows it still, so nothing is compared: unproven, never passed and never failed.
  if (!kept) return out('unproven', 'no count was kept of the pictures the page drew between the held visit\'s two reads, so nothing shows that what reads the same in both stood still while the page drew. Nothing was compared: the clause is not passed and not failed (' + cite(57) + '). ' + NOLOAD + ' ' + all + tail);
  if (D.between < 1) return out('unproven', 'no picture was counted between the held visit\'s two reads, so nothing shows that what reads the same in both stood still: an item that changes only with a picture reads the same twice where the page draws none. Nothing was compared: the clause is not passed and not failed (' + cite(57) + '). ' + NOLOAD + ' ' + all + tail);
  const a = itemsOf(heldRead), b = itemsOf(againRead), c = itemsOf(freeRead), cmp = compareReads({held: a.items, again: b.items, free: c.items});
  const seenRungs = below.filter(r => r >= place.rung), reached = r => free.seen.find(s => s.ms > 0 && (standsOn(s, r) || lowerThan(s, {buffer: [s.box[0] * r - F.rungPx, s.box[1] * r - F.rungPx], box: s.box}))) ?? free.seen.find(s => standsOn(s, r) || lowerThan(s, {buffer: [s.box[0] * r - F.rungPx, s.box[1] * r - F.rungPx], box: s.box}));
  const steps = seenRungs.length + ' of ' + plural(below.length, 'rung') + ' seen from outside; ' + plural(B.reflectionPx.length, 'reflection rung') + ' not seen from outside'
    + ' (ms after the first look: ' + seenRungs.map(r => 'ratio ' + r + ' by ' + (reached(r)?.ms ?? 'the first look, 0') + ' ms').join(', ') + (free.drops.length ? '; drops of the buffer seen at ' + free.drops.map(d => d.ms + ' ms').join(', ') : '; the first look already stood lower than the held ratio') + ')';
  const read = 'The text was read at ratio ' + ratioSays(free.readAt) + ', ' + free.E + ' ms after the first look' + (free.readAgain ? ', and once again because the ratio moved during the read: the later read is the one compared' : '') + '; a rung is reached where each side of the buffer is within ' + F.rungPx
    + ' px of its box times the rung (arithmetic on whole pixels, not an allowance; ' + prov(55) + '). ' + topSays[0].toUpperCase() + topSays.slice(1) + ' at every one of its ' + plural(held.looks, 'look') + ' and was read at ' + held.reads[0].atMs + ' ms and at ' + held.reads[1].atMs + ' ms after its first look.';
  const counts = plural(D.between, 'picture') + ' counted between the held visit\'s two reads, so what reads the same in both stood while the page drew. ' + plural(cmp.compared, 'still text item') + ' compared (' + cmp.still + ' still of ' + cmp.items.held + ' on the held page; ' + cmp.items.free + ' in the free visit\'s read). Moving on the held page and not compared: ' + plural(cmp.movingProps.length, 'property', 'properties') + ' of ' + plural(cmp.movingItems, 'item')
    + (cmp.movingProps.length ? ' (' + upTo(cmp.movingProps.map(m => m.property + ' of ' + m.item)) + ')' : '') + '; items come or gone between its two reads: ' + cmp.come.length + ' come, ' + cmp.gone.length + ' gone' + (cmp.come.length + cmp.gone.length ? ' (' + upTo([...cmp.gone, ...cmp.come]) + ')' : '')
    + '; items of the free read that stand where the held page moves: ' + cmp.freeMoving.length + (cmp.freeMoving.length ? ' (' + upTo(cmp.freeMoving) + ')' : '') + '. Not compared, by the census\'s own listing: ' + c.notCompared.clippedToNothing + ' clipped to nothing, ' + c.notCompared.outOfView + ' out of view, ' + c.notCompared.notRendered
    + ' not rendered (the free read; the held read: ' + a.notCompared.clippedToNothing + ', ' + a.notCompared.outOfView + ', ' + a.notCompared.notRendered + ').';
  const how = 'Compared exactly, as strings: ' + PROPS.filter(p => p !== 'box').join(', ') + ' (the last three on the item\'s element and each ancestor), and the box as the census rounds it, to 0.001 px, with no allowance (' + cite(57) + ').';
  const rest = ' Steps: ' + steps + '. ' + read + ' ' + counts + ' ' + how + tail + ' ' + LIMITS, facts = {comparison: {...cmp, faults: cmp.faults.slice(0, 20), faultCount: cmp.faults.length}, rungsSeen: seenRungs, rungsBelow: below, readAt: free.readAt, top: held.top, notCompared: {free: c.notCompared, held: a.notCompared}};
  const fault = f => f.kind === 'words' ? 'the still item ' + f.item + ' of the held page is not found in the free visit\'s read with the same words'
    : f.kind === 'added' ? 'the item ' + f.item + ' of the free visit\'s read has no partner on the held page, which stands still there: text the held page does not show'
    : f.kind === 'box' ? 'the item ' + f.item + ' stands at ' + f.held + ' (left, top, width, height) on the held page and at ' + f.free + ' in the free visit\'s read'
    : 'the item ' + f.item + ' has ' + f.property + ' ' + JSON.stringify(f.held) + ' on the held page and ' + JSON.stringify(f.free) + ' in the free visit\'s read';
  if (cmp.faults.length) return out('failed', 'The page lowered its own pixel ratio and the text did not stand the same: ' + plural(cmp.faults.length, 'difference') + '. ' + cmp.faults.slice(0, F.named).map(fault).join('; ') + (cmp.faults.length > F.named ? '; and ' + (cmp.faults.length - F.named) + ' more' : '') + '. ' + NOLOAD + rest, facts, 'config');
  if (cmp.unread) return out('unproven', 'the strings of ' + plural(cmp.unread, 'text item') + ' were not read beside the census, so they are not compared and not taken as the same. ' + NOLOAD + rest, facts);
  if (!cmp.compared) return out('unproven', 'nothing was compared: no text item of the held page stood still between its two reads and was found in the free visit\'s read. ' + NOLOAD + rest, facts);
  return out('satisfied', 'The page lowered its own pixel ratio and the text stood the same. ' + NOLOAD + rest, facts, 'config');
}

// What the kit's own record says of a scene on this view (ruling 54): its look at the level when the reading began
// (tree.mjs, levelSeen), which holds whether the scene's readout was there and the canvas.pixelRatio it gave. Null where the
// record says nothing of a scene's canvas.
export function kitSpeaksOf(visit) {
  const a = visit?.load?.tree?.fallback?.atStart; if (!a || a.readout !== 'said' || typeof a.pixelRatio !== 'number') return null;
  return 'its look at the level when the reading began holds the scene\'s readout with canvas.pixelRatio ' + a.pixelRatio;
}
const SENTENCE = 'Never give up the sharpness of text.';
export async function judge({config, basis, read, visit}) {
  const raw = read('.record.json'), obs = v => [{limit: CLAUSE.split('/')[0], clause: CLAUSE.split('/')[1], result: v.result, reason: v.reason, facts: v.facts,
    ...(v.basis === 'config' ? {basis: basis('config/showcase.json', SENTENCE)} : {})}];
  if (!raw) return obs(verdictOf(null, null, config));
  const rec = JSON.parse(raw), get = s => { const b = read(s); return b ? JSON.parse(b) : null; };
  return obs(verdictOf(rec, {free: get(rec.free?.readAgain ? '.free-again.json' : '.free.json'), held: get('.held.json'), again: get('.held-again.json')}, config, kitSpeaksOf(visit)));
}

// THE VISIT. The whole reading of one cell, both visits together, has the bound ruling 40 gives acts (ruling 58): where it is
// reached the record carries a fault, the seam says unproven of the clause in those words, the page is closed and the pass goes on.
const configAsBuilt = () => JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8'));
const wait = ms => new Promise(r => setTimeout(r, ms)), LATE = Symbol('late');
export function visit(browser, where) { return visitWithin(browser, where, SHARP.reading); }
export async function visitWithin(browser, where, {boundMs, closeMs}, {open = opened, act = work} = {}) {
  const started = new Date().toISOString(), state = {page: null, during: null, kept: [], late: false};
  // A FREE FIRST LOAD, declared to the kit (reading-kit.mjs): the first address is the path as it came, with no level named.
  const run = open(browser, where, NAME, (page, save, kit) => {
    if (state.late) throw Error('the reading sharp was void before its page was handed over: nothing was done on it');
    state.page = page; return act(page, save, where, configAsBuilt(), kit, state, browser); }, {freeFirstLoad: true});
  let timer; const first = await Promise.race([run, new Promise(r => { timer = setTimeout(() => r(LATE), boundMs); })]).finally(() => clearTimeout(timer));
  if (first !== LATE) return first;
  state.late = true; run.catch(() => {});
  const why = 'the page did not answer inside the reading\'s bound of ' + boundMs + ' ms, both visits together (' + BOUND_PROVISIONAL + '), while ' + (state.page ? state.during ?? 'the reading began' : 'the page was being opened') + '; '
    + (state.page ? 'its page was closed' : 'it had no page to close') + ', nothing of it is judged, and the pass goes on';
  if (state.page) Promise.resolve().then(() => state.page.close()).catch(() => {});
  const ended = await Promise.race([run.then(r => r, () => null), wait(closeMs).then(() => null)]);
  if (ended && Array.isArray(ended.faults)) return {...ended, faults: [why, ...ended.faults]};
  return {id: where.id, code: where.code, path: where.path, viewport: where.viewport, reading: NAME, started, ended: new Date().toISOString(), load: {address: where.origin + where.path}, files: state.kept,
    faults: [why, 'the visit did not end inside ' + closeMs + ' ms of ' + (state.page ? 'its page being closed' : 'the bound') + ' (' + BOUND_PROVISIONAL + '): the files listed are those the reading had kept']};
}
// What the two visits are given on a real page: the look, the wait between looks, and the read, kept as <tuple>.sharp.<suffix>.json.
export const ioOf = (page, keep) => ({look: () => page.evaluate(LOOK), sleep: wait, read: async suffix => { keep('.' + suffix + '.json', await page.evaluate(readIn, {})); },
  // The count of the scene's drawn events: begin adds the one listener and gives the judge's handle to it; count reads the number;
  // end takes the listener away, gives the number as it stood, and lets the handle go.
  drawn: {begin: () => page.evaluateHandle(countDrawnIn, DRAWN), count: h => h.evaluate(x => x.n), end: async h => { const n = await h.evaluate(takeAwayIn); await h.dispose(); return n; }}});
const LOOK = '(' + lookIn + ')(' + JSON.stringify(HOST) + ', ' + JSON.stringify(LEVEL.word) + ')';
// The work on the kit's page: nothing is pressed or moved, so no act of the kit's is asked; the one second load is the kit's.
async function work(page, save, where, config, {load}, state = {kept: []}, browser = null) {
  const keep = (suffix, what) => { const bytes = Buffer.from(JSON.stringify(what)), file = save(suffix, bytes); state.kept.push({name: file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')}); return file; };
  keep('.record.json', await recordOf({io: ioOf(page, keep), where, config, load, state, pagesOpen: browser?.contexts?.().reduce((n, c) => n + c.pages().length, 0) ?? null}));
}
// The record of one cell: the free visit on the first load, then, where it has something to compare, the kit's second load
// (which names the level) and the held visit on it. left: what the kit's watch counted on the first load, as its load gives it
// back ({changes, words, replaced}); jobs: the figure the pass handed to the visit, or null.
export async function recordOf({io, where, config, load, pagesOpen = null, state = {}}) {
  const B = basisOf(config), F = SHARP;
  const rec = {schema: 'cardiac-layout-sharp/1', viewport: [where.viewport.width, where.viewport.height], jobs: where.jobs ?? null, pagesOpen,
    used: {everyMs: F.everyMs, firstStepMs: F.firstStepMs, afterStepMs: B.afterStepMs, heldAgainMs: F.heldAgainMs, rungPx: F.rungPx, boundMs: F.reading.boundMs, basis: B}, free: null, left: null, held: null};
  state.during = 'the free visit looked for the page\'s own step';
  rec.free = await freeVisit(io, F, B);
  if (rec.free.end === 'the lowest pixel ratio of the basis' || rec.free.end === 'a wait ran out') {
    state.during = 'the held visit was loaded'; const back = await load(where.path, {code: where.code}); rec.left = back?.left ?? null;
    state.during = 'the held visit was read';
    rec.held = await heldVisit(io, F, rec.free.E, top => !!rec.free.readAt && !rec.free.movedTwice && placeOf(rec.free.readAt, top, B.pixelRatios).at === 'rung');
  }
  return rec;
}

export const reading = {name: NAME, clauses: [CLAUSE], fixtures: sharpFixtures, visit, judge};
