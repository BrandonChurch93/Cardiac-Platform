// The watch on a page's tree: what was put into the document or taken out of it, and when, from before the page's first script.
// It changes nothing the page reads. README: "The watch on the tree".
//
// WHAT COUNTS AS A CHANGE (lead, 5 December 2026, 4:09 and 4:17 AM MT):
//   - an element put into the document or taken out of it;
//   - a text node with ink in it (any character that is not white space) put in or taken out, unless it stands under an
//     ancestor whose computed style is visibility hidden or display none when the record is read;
//   - an img's load or error;
//   - a canvas's width or height attribute given another value ("it changes the picture and names no part of the product");
//   - the ready mark taken down, by name, with its time and what data-heart-waits says then.
// WHAT IS SEEN AND NOT COUNTED, kept as totals from the ready mark on, for the record: every other changed attribute, changed characters of a text
// node that stays, and the hidden text nodes above. Measured on the built product of 3d97994, 5 December 2026: a beating page
// changes five attributes about every 350 ms for as long as it is open (the name, type, value and aria-valuetext of a range
// input and the style of the beat's marker: 162 changes in 8.0 s on IN-1 and TW-1, 258 on PL-1), and the characters of one text
// node as often on IN-2 at phone size and on FI-4; it put in and took out no element and no text node in 8 s on IN-1, TW-1 and
// PL-1. Counting attributes or characters would make every beating page restless.
// Not seen at all: the judge's own nodes. Its style tags are known by their exact text, its measuring spans by OWN_MARK.

// Provisional, no kit source (lead, 5 December 2026, 3:48 AM MT: "The quiet count before the reading stays short; propose the
// number from your figures"; 4:09 AM MT: "200 ms and 5 s: yes, provisional, printed with the word"). Every burst measured on
// the built product was whole inside 1 ms and its imgs loaded 2 to 11 ms later.
import {REST_BOUND_MS, REST_EVERY_MS, restOf, restLost, notAtRestSentence, lookAfterSentence, unstatedSentence, layerWord, readByItsWords} from './rest.mjs';

export const QUIET_MS = 200, QUIET_BOUND_MS = 5000, OWN_MARK = 'data-layoutcheck';
export const quietSays = 'provisional: quiet ' + QUIET_MS + ' ms, bound ' + QUIET_BOUND_MS + ' ms';
// THE WAIT ON frame.settled (lead, 5 December 2026, 4:38 AM MT: "the judge waits for the mark, then for frame.settled true, then
// for the quiet. The bound for settled is yours to set from your own measure on a build of the scene's id, and it is printed").
// Provisional, no kit source. The measure (README): on a build of the scene of 56343de, twelve visits, the readout said
// frame.settled true at most 6,053 ms after the ready mark (FI-4 at 1920 by 1080, moving); the bound is about two and a half
// times that. One asking cost 18 to 45 ms there, so the judge asks four times a second and not more.
// Since 5 December 2026, 9:51 AM MT the wait is the rest reader's (rest.mjs), which asks for frame.settled, frame.atRest and the
// label layer's word together under this same bound: the two figures are the reader's, and are not lengthened.
export const SETTLED_BOUND_MS = REST_BOUND_MS, SETTLED_EVERY_MS = REST_EVERY_MS;
export const settledSays = 'provisional: frame.settled waited for at most ' + SETTLED_BOUND_MS + ' ms, asked every ' + SETTLED_EVERY_MS + ' ms';

// Set before any script of the page runs. styles: the exact text of each style tag the judge itself puts in.
export function listenForTree({styles, mark}) {
  // layer: every change of the label layer's word (data-hairlines), in a list of its own (lead, 5 December 2026, 11:05 AM MT: "A
  // change of data-hairlines after a reading began voids that reading; before it began it stays not counted, as ruled 9:16").
  // It is not a counted change: the quiet is not touched by it, and it stays among the attributes seen and not counted.
  const log = {ready: null, atReady: null, up: false, n: 0, last: null, rows: [], dropped: 0, mark: [], notCounted: {attributes: 0, characters: 0, hiddenText: 0}, layer: {n: 0, last: null, rows: [], dropped: 0}};
  Object.defineProperty(window, '__layoutcheckTree', {value: log, enumerable: false});
  const KEEP = 400, KEEP_WORD = 40, HOST = 'priorbeat-heart', READY = 'data-heart-ready', WAITS = 'data-heart-waits', WORD = 'data-hairlines';
  const say = n => n.nodeType === 1 ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + (typeof n.className === 'string' && n.className.trim() ? '.' + n.className.trim().split(/\s+/)[0] : '')
    : n.nodeType === 3 ? 'text "' + (n.nodeValue || '').trim().slice(0, 24) + '"' : 'node of type ' + n.nodeType;
  const mine = n => n.nodeType === 1 && (n.hasAttribute(mark) || (n.tagName === 'STYLE' && styles.includes(n.textContent)));
  const inMine = n => n.nodeType === 1 && !!n.closest('[' + mark + ']'), ours = new WeakSet();
  // Under an ancestor that is visibility hidden or display none, as the styles stand when the record is read.
  const hidden = el => { if (!el || el.nodeType !== 1 || !el.isConnected) return false;
    if (getComputedStyle(el).visibility === 'hidden') return true;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) if (getComputedStyle(e).display === 'none') return true;
    return false; };
  // What is seen and not counted is totalled from the ready mark on: before it the page is still being made.
  const pass = (at, key) => { if (log.ready !== null && at > log.ready) log.notCounted[key]++; };
  const put = (at, kind, what, where) => { log.n++; log.last = at; if (log.rows.length < KEEP) log.rows.push({at, kind, what, ...(where ? {where} : {})}); else log.dropped++; };
  const host = () => document.getElementById(HOST), isUp = () => { const h = host(); return !!h && h.getAttribute(READY) === 'true'; };
  const waits = () => { const h = host(); return h ? h.getAttribute(WAITS) : null; };
  // Every rise and fall of the ready mark. The first rise is the mark the visits wait for; a fall is a counted change.
  const turn = (at, up) => { if (up === log.up) return; log.up = up;
    const w = waits(); log.mark.push({at, to: up ? 'up' : 'down', waits: w});
    if (up) { if (log.ready === null) { log.ready = at; log.atReady = log.n; } } else put(at, 'ready mark withdrawn', 'data-heart-waits: ' + (w === null ? 'not there' : '"' + w + '"')); };
  new MutationObserver(list => {
    const at = performance.now(), marks = [];
    for (let i = 0; i < list.length; i++) { const m = list[i];
      if (m.type === 'childList') {
        // What the judge's own measuring span holds is the judge's as well. The span is gone again by the time this is told, so
        // its text nodes are remembered here: a change of their characters is the judge's, not the page's.
        if (inMine(m.target)) { for (const n of m.addedNodes) if (n.nodeType === 3) ours.add(n); continue; }
        const under = hidden(m.target);
        for (const n of m.removedNodes) { if (n.nodeType === 1) { if (!mine(n)) put(at, 'element taken out', say(n), say(m.target)); }
          else if (n.nodeType === 3 && /\S/.test(n.nodeValue || '')) { if (under) pass(at, 'hiddenText'); else put(at, 'text taken out', say(n), say(m.target)); } }
        for (const n of m.addedNodes) { if (n.nodeType === 1) { if (!mine(n)) put(at, 'element put in', say(n), say(m.target)); }
          else if (n.nodeType === 3 && /\S/.test(n.nodeValue || '')) { if (under) pass(at, 'hiddenText'); else put(at, 'text put in', say(n), say(m.target)); } }
      } else if (m.type === 'characterData') { if (!ours.has(m.target) && !(m.target.parentElement && inMine(m.target.parentElement))) pass(at, 'characters'); }
      else if (m.type === 'attributes') {
        const t = m.target, name = m.attributeName;
        if (mine(t) || inMine(t)) continue;
        if (t.id === HOST && name === READY) { marks.push(m.oldValue === 'true'); continue; }
        const now = t.getAttribute(name);
        // The word a change went to: what the next record of the same element's word says it was before, where this delivery
        // holds one (a word that left and came back before the watch was told is two changes), else the word as it stands.
        if (name === WORD) { let to = now; for (let k = i + 1; k < list.length; k++) if (list[k].type === 'attributes' && list[k].target === t && list[k].attributeName === WORD) { to = list[k].oldValue; break; }
          if (m.oldValue !== to) { const w = log.layer; w.n++; w.last = at; if (w.rows.length < KEEP_WORD) w.rows.push({at, on: say(t), from: m.oldValue, to}); else w.dropped++; } }
        if (t.tagName === 'CANVAS' && (name === 'width' || name === 'height') && m.oldValue !== now) put(at, 'canvas ' + name + ' changed', say(t) + ' from ' + m.oldValue + ' to ' + now);
        else pass(at, 'attributes');
      }
    }
    // The mark's values in this delivery, in order: what it was before each record, then what it is now.
    for (const [k, was] of marks.entries()) { turn(at, was); if (k === marks.length - 1) turn(at, isUp()); }
    if (!marks.length) turn(at, isUp()); // the heart's element put in or taken out with the mark on it
  }).observe(document, {subtree: true, childList: true, attributes: true, attributeOldValue: true, characterData: true});
  const img = kind => e => { const i = e.target; if (i && i.tagName === 'IMG' && !mine(i)) put(performance.now(), kind, String(i.currentSrc || i.src || '(no address)').slice(0, 200)); };
  document.addEventListener('load', img('img loaded'), true);
  document.addEventListener('error', img('img failed'), true);
}

// Runs in the page, before a reading: waits until the mark stands, nothing counted has changed for quietMs, every img in the
// document is complete and no animation with an end is running, or for boundMs, and says which. It proves nothing about what
// is still to come (README).
// ANIMATIONS WITH AN END (lead, 5 December 2026, 6:34 AM MT: "The product pass is not made on a judge that can begin a reading
// while an animation that started after the rest wait still runs... A bound that runs out voids the view and prints the count
// and the names of what ran... The bound is not lengthened and no animation is excepted without my word"). The page is asked
// for its running animations (CSS animations, CSS transitions and those a script makes with Element.animate) at every look;
// one whose timing has an end holds the wait. An endless one does not: it never ends, and the older rest wait (visit.mjs,
// atRest) records it. Motion a script draws frame by frame is not an animation the page can be asked for, and is not seen here.
// THE END AND THE TELLING (lead, 5 December 2026, 1:37 PM MT: "at the first look that sees a running animation with an end, listen
// on that animation for its finish and cancel; the wait is held while any animation it saw says finished and has not been
// heard. The 5,000 ms bound stays; run out on an ended animation never heard of, it is a new count with names and one new
// void sentence"). An animation says 'finished' once the timeline's time is past its end; the page is told (the finished
// promise, then the finish event) when the browser next services its animations, and what the page does at the telling is
// the end-work of the animation. A look can fall between the two. The listeners here hear the finish event itself, which
// comes after the promise's reactions; the look that ends the wait is a later timer task. An animation seen running again
// must be heard of again. The listeners are taken off when the wait ends.
// AFTER A PRESS (the watch round a reading's work, below): `from` is {atMs, origin}, the moment the function that made the
// press returned, on the clock of the document the page then showed (lead, 5 December 2026, 8:36 AM MT; before that ruling it
// was the moment just before the press, and a gesture longer than the quiet had no quiet after it). The quiet is counted
// from that moment at the earliest, so a press whose effect comes a little after its last input (a frame later, a timer, an
// answer from the server) is waited for as long as a change would be. A moment of another document than the one the wait
// runs on means nothing and is not used.
export function settle([quietMs, boundMs, from = null]) {
  return new Promise(done => {
    const t = window.__layoutcheckTree || null, began = performance.now(), r = v => v === null || v === undefined ? null : Math.round(v * 10) / 10;
    const address = i => String(i.currentSrc || i.src || '(no address)').slice(0, 200);
    const timing = a => { try { return a.effect.getComputedTiming(); } catch { return {}; } };
    const nameOf = a => { const on = a.effect && a.effect.target;
      return String(a.animationName || a.transitionProperty || a.id || 'unnamed').slice(0, 60) + ' on ' + (on ? on.tagName.toLowerCase() + (on.id ? '#' + on.id : '') + (a.effect.pseudoElement || '') : 'no element'); };
    const press = from && from.origin === performance.timeOrigin && typeof from.atMs === 'number' ? from.atMs : -Infinity;
    const seen = new Map(); // each animation with an end seen running at a look of this wait, and its name
    const heard = new Set(), ears = []; // those whose finish or cancel was heard since they last ran; the listeners, to take off
    const hear = a => { const told = () => heard.add(a); for (const kind of ['finish', 'cancel']) { a.addEventListener(kind, told); ears.push([a, kind, told]); } };
    const look = () => {
      const now = performance.now(), imgs = [...document.images], open = imgs.filter(i => !i.complete), since = now - Math.max(t && t.last !== null ? t.last : -Infinity, press);
      const h = document.getElementById('priorbeat-heart'), up = !!h && h.getAttribute('data-heart-ready') === 'true';
      const run = document.getAnimations().filter(a => a.playState === 'running' && Number.isFinite(timing(a).endTime));
      for (const a of run) { if (!seen.has(a)) { seen.set(a, nameOf(a)); hear(a); } heard.delete(a); }
      const untold = [...seen.keys()].filter(a => a.playState === 'finished' && !heard.has(a));
      if (!((since >= quietMs && !open.length && up && !run.length && !untold.length) || now - began >= boundMs)) return setTimeout(look, 20);
      for (const [a, kind, told] of ears) a.removeEventListener(kind, told);
      // changes: the watch's own count of counted changes when the wait ended; origin: this document's own start on the machine's
      // clock, by which a later look tells whether it is still the same document (the watch round a reading's work, below).
      done({animations: {withAnEnd: {waitedFor: seen.size, names: [...seen.values()].slice(0, 20), stillRunning: run.length, stillRunningNames: run.slice(0, 20).map(nameOf),
        endedUntold: {count: untold.length, names: untold.slice(0, 20).map(a => seen.get(a))}}},
        changes: t ? t.n : null, layerChanges: t && t.layer ? t.layer.n : null, origin: performance.timeOrigin, countedFromMs: press === -Infinity ? null : r(press), watching: !!t, quietMs, boundMs, waitedMs: r(now - began), quiet: since >= quietMs, markStands: up, sinceLastChangeMs: since === Infinity ? null : r(since),
        beganAtMs: r(began), endedAtMs: r(now), beganAfterReadyMs: t && t.ready !== null ? r(began - t.ready) : null,
        imgs: {inTheDocument: imgs.length, notComplete: open.map(address), completeWithNoNaturalSize: imgs.filter(i => i.complete && !(i.naturalWidth > 0)).map(address)}});
    };
    look();
  });
}

// THE WAIT BEFORE THE QUIET is the rest reader's (rest.mjs, restWait): the three asked together under one bound, where this file
// had a wait on frame.settled alone until 5 December 2026, 9:51 AM MT. What it returns stands in a visit's record under `settled`,
// with the keys that wait had and the reader's own beside them.

// Runs in the page, when a reading begins and when it ends: the level and the frame-rate fallback as the readout says them then
// (lead, 5 December 2026, 8:11 AM MT: "It saves canvas.pixelRatio and the length of quality.log at the start and end of every
// reading"). take: readout.mjs's takeLevel, sent in with this function's text. named: whether the page's own address names
// the level (word=value) at this look. readout: 'said', 'no readout' or 'the readout threw'.
export function levelSeen(take, word, value) {
  const h = document.getElementById('priorbeat-heart'), atMs = Math.round(performance.now() * 10) / 10, named = new URLSearchParams(location.search).get(word) === value;
  const none = {pixelRatio: null, logLength: null, held: null}, path = location.pathname + location.search; // the address the page stood at, for the refusal's line
  if (!h || typeof h.priorbeatReadout !== 'function') return {atMs, path, named, readout: 'no readout', ...none};
  try { return {atMs, path, named, readout: 'said', ...take(h.priorbeatReadout())}; } catch (e) { return {atMs, path, named, readout: 'the readout threw', error: String(e).slice(0, 200), ...none}; }
}

// Runs in the page, as the last thing a visit does: all the watch has seen, and what it saw after `sinceMs` of the page's own
// clock (the moment the reading began; null where the visit took no quiet wait).
export function treeSeen(sinceMs) {
  const t = window.__layoutcheckTree || null, r = v => v === null || v === undefined ? null : Math.round(v * 10) / 10;
  if (!t) return {watching: false, origin: performance.timeOrigin};
  const after = t.ready === null ? [] : t.rows.filter(x => x.at > t.ready), since = sinceMs === null ? [] : t.rows.filter(x => x.at > sinceMs);
  const row = x => ({atMs: r(x.at), afterReadyMs: t.ready === null ? null : r(x.at - t.ready), kind: x.kind, what: x.what, ...(x.where ? {where: x.where} : {})});
  // After the mark, by the watch's own count (atReady: the count as it stood when the mark first rose): the rows it keeps are
  // bounded, and a change that came after they were full is in the count and not among them. The first is told only from a row.
  const counted = t.ready === null ? 0 : Math.max(after.length, typeof t.atReady === 'number' ? t.n - t.atReady : 0), lastAfter = counted && t.last !== null && t.last > t.ready ? r(t.last - t.ready) : null;
  // The label layer's word: its changes in all, and since `sinceMs`. Counted by the last change's time where the rows were full.
  const w = t.layer || null, wordSince = !w || sinceMs === null ? [] : w.rows.filter(x => x.at > sinceMs);
  const layerWord = !w ? null : {changes: w.n, changesSince: sinceMs === null ? 0 : Math.max(wordSince.length, w.last !== null && w.last > sinceMs ? 1 : 0),
    since: wordSince.slice(0, 6).map(x => ({atMs: r(x.at), afterReadyMs: t.ready === null ? null : r(x.at - t.ready), on: x.on, from: x.from, to: x.to})), lastAtMs: r(w.last), rowsKept: w.rows.length, rowsDropped: w.dropped};
  return {watching: true, origin: performance.timeOrigin, nowMs: r(performance.now()), readyAtMs: r(t.ready), markStands: t.up, ...(layerWord ? {layerWord} : {}),
    mark: t.mark.map(m => ({atMs: r(m.at), to: m.to, waits: m.waits})),
    changes: t.n, changesAfterReady: counted, firstChangeAfterReadyMs: after.length ? r(after[0].at - t.ready) : null, lastChangeAfterReadyMs: lastAfter,
    afterReady: after.slice(0, 6).map(row), sinceMs, changesSince: since.length, since: since.slice(0, 12).map(row),
    notCounted: {...t.notCounted}, rowsKept: t.rows.length, rowsDropped: t.dropped};
}

// ---- Outside the page. Pure: no browser, no file. ----

const VISITS = [['plain', r => r], ['held', r => r.still], ['reduced', r => r.reduced]];
export const treesOf = record => VISITS.map(([visit, of]) => ({visit, tree: of(record)?.load?.tree ?? null}));
const ms = v => v === null || v === undefined ? 'unknown' : Math.round(v) + ' ms';
const change = c => c.kind + ' (' + c.what + (c.where ? ' in ' + c.where : '') + ') ' + ms(c.afterReadyMs) + ' after the ready mark';

// A reading is void when a counted change was seen after it began: while it was taken, or after it ended and before the page
// was closed (lead, 5 December 2026, 4:09 AM MT, Q2: "it voids the reading. Until a read-again exists, a voided reading is
// unproven with "the page changed after the reading ended" and what changed and when, and the view is listed"). The first
// visit of the three that is void speaks; the others are in the facts. A reading begun when the quiet was not reached inside
// its bound is void the same way (Q1: "its clauses read unproven with the sentence, the pass goes on, the view is listed").
// What the waits before a reading came to, where one of them ran out: the sentences, in the order the waits are taken.
// where: whose visit it was, in words. Used for the judge's own visits here and for a reading's own visit (readingVoid).
// rest: the visit's two looks of the rest reader (rest.mjs), where the record holds them: the look taken as the last thing
// before the reading decides, and a record made before the reader existed is decided by its wait, as it was.
function waitVoids(where, s, q, rest = null) {
  const out = [], at = rest?.atStart ?? s;
  // The readout did not say frame.settled true inside the bound (lead, 4:38 AM MT: "A view whose bound runs out is UNPROVEN
  // with the readout's tissue.reason in the sentence, and listed"): the reading was begun on a page that still owed its picture.
  if (readByItsWords(at) && at.settled === false) out.push('the scene\'s readout did not say frame.settled true inside the ' + (rest?.boundMs ?? s.boundMs)
    + ' ms the judge waits for it after the ready mark (provisional figure; ' + where + '): its tissue.reason was ' + (at.reason === null ? 'null' : '"' + at.reason + '"'));
  // The other two of the three (lead, 9:16 AM MT: "the bound running out voids and names which of the three was missing"):
  // frame.atRest not true, or the label layer's word still pending, at the look before the reading.
  const notAtRest = rest?.atStart ? notAtRestSentence(where, rest.atStart, rest.boundMs, ['frame.settled']) : null; if (notAtRest) out.push(notAtRest);
  // The quiet not reached inside its bound (Q1): the reading was begun on a page that had not stopped changing.
  if (q?.watching && q.quiet === false) out.push('the page was not quiet for ' + q.quietMs + ' ms inside the ' + q.boundMs
    + ' ms the judge waits before a reading (provisional figures; ' + where + '): its last counted change came ' + ms(q.sinceLastChangeMs) + ' before the wait ended');
  // An animation with an end still running when the quiet's bound ran out (lead, 6:34 AM MT: "A bound that runs out voids the
  // view and prints the count and the names of what ran"): the reading was begun on a page that was still moving. Asked of the
  // page itself, so it holds with no watch on the tree too.
  const an = q?.animations?.withAnEnd;
  if (an && an.stillRunning > 0) out.push(an.stillRunning + ' animation(s) with an end still ran when the ' + q.boundMs
    + ' ms the judge waits before a reading ran out (provisional figure; ' + where + '): ' + an.stillRunningNames.join(', '));
  // One that had ended, with the page not yet told of it, when the bound ran out (lead, 1:37 PM MT): what the page does at
  // the telling was still to come. A record made before this was asked holds no such count and reads as it did.
  if (an?.endedUntold?.count > 0) out.push(an.endedUntold.count + ' animation(s) with an end had ended, and no finish or cancel of theirs had been heard, when the ' + q.boundMs
    + ' ms the judge waits before a reading ran out (provisional figure; ' + where + '): ' + an.endedUntold.names.join(', '));
  return out;
}
// A STEP OF THE FRAME-RATE FALLBACK INSIDE A READING (lead, 5 December 2026, 8:11 AM MT: "a reading with a step inside it is void
// and named so (with the hold it should never happen; if it does, that is a fault of the product to bring to me)"). From the
// two looks at the level (levelSeen: one when the reading began, one when it ended): quality.log longer at the second, or
// canvas.pixelRatio another number. where: whose visit, in words. Null where a look is missing or the readout gave neither.
// A step before the first look is not inside the reading: it voids nothing, and the view's line shows the log's length.
const num = v => typeof v === 'number';
export function stepOf(where, fallback) {
  const a = fallback?.atStart, b = fallback?.atEnd; if (!a || !b) return null;
  const log = num(a.logLength) && num(b.logLength) && a.logLength !== b.logLength, ratio = num(a.pixelRatio) && num(b.pixelRatio) && a.pixelRatio !== b.pixelRatio;
  if (log) return 'the scene\'s frame-rate fallback took a step during the reading (' + where + '): quality.log ' + (b.logLength > a.logLength ? 'grew' : 'went') + ' from ' + a.logLength + ' to ' + b.logLength
    + ' entries, canvas.pixelRatio ' + (ratio ? 'went from ' + a.pixelRatio + ' to ' + b.pixelRatio : num(b.pixelRatio) ? 'stayed ' + b.pixelRatio : 'unknown');
  if (ratio) return 'canvas.pixelRatio went from ' + a.pixelRatio + ' to ' + b.pixelRatio + ' during the reading (' + where + ') and quality.log did not grow ('
    + (num(b.logLength) ? b.logLength + ' entries' : 'its length unknown') + '): not a step the frame-rate fallback logged';
  return null;
}
// Beside a canvas's change that fell between the two looks: whether quality.log grew between them. Nothing where the readout
// gave no length, or the change fell outside the looks.
const stepBeside = (fallback, first) => { const a = fallback?.atStart, b = fallback?.atEnd;
  if (!first || !first.kind.startsWith('canvas ') || !a || !b || !num(a.logLength) || !num(b.logLength) || !(first.atMs > a.atMs && first.atMs <= b.atMs)) return '';
  return b.logLength > a.logLength ? '; quality.log grew in this reading: a step of the frame-rate fallback' : '; quality.log did not grow in this reading (' + b.logLength + ' entries): not a step of the frame-rate fallback'; };
// What the two looks at the level came to on one visit, in words, for the view's line.
export function levelWord(fallback) {
  const a = fallback?.atStart, b = fallback?.atEnd; if (!a) return 'level not looked at';
  const named = 'level ' + (a.named ? 'named' : 'not named'), v = x => x === null || x === undefined ? 'unknown' : String(x);
  const pair = (x, y) => x === null && (y === null || y === undefined) ? 'unknown' : v(x) + ' to ' + v(y);
  if (a.readout !== 'said') return named + ', ' + a.readout;
  return named + ', ' + (a.held === null ? 'the readout has no quality.held' : 'quality.held ' + a.held) + '; quality.log ' + pair(a.logLength, b?.logLength) + ', canvas.pixelRatio ' + pair(a.pixelRatio, b?.pixelRatio);
}

export function voidOf(record) {
  const voids = [];
  for (const {visit, tree} of treesOf(record)) {
    const q = tree?.quiet, s = tree?.settled;
    // A step of the fallback inside the reading speaks before anything else this visit shows.
    const step = stepOf(visit + ' visit', tree?.fallback); if (step) voids.push({visit, changes: null, first: null, sentence: step});
    for (const sentence of waitVoids(visit + ' visit', s, q, tree?.rest)) voids.push({visit, changes: null, first: null, sentence});
    voids.push(...changedOf(visit, tree));
    // Then the look after the reading, judged on its own (lead, 9:16 AM MT: "If any of the three is no longer true there, the
    // reading is void and says which"; 11:05 AM MT: "any of the three stated and not at rest there voids"; "no look after voids
    // the view"; 11:17 AM MT: "the record with no rest key too"). A visit that broke off before its waits holds no tree, and
    // one that was not made holds nothing: neither holds a look, and each is void by that.
    const lost = lookAfterSentence(visit + ' visit', tree?.rest); if (lost) voids.push({visit, changes: null, first: null, sentence: lost});
    // Last: the label layer's word changed after the reading began, whatever the two looks say (11:05 AM MT).
    voids.push(...wordChangedOf(visit, tree));
  }
  return voids.length ? {sentence: voids[0].sentence, voids} : null;
}
// The counted changes of one visit after its reading began, or the document replaced: at most one void.
function changedOf(visit, tree) {
  const end = tree?.end, began = tree?.reading?.beganAtMs, ended = tree?.reading?.endedAtMs, q = tree?.quiet;
  if (!end?.watching || began === null || began === undefined) return [];
  // The document the watch speaks of at the end is not the one the reading began on: the page went elsewhere meanwhile.
  const known = typeof q?.origin === 'number' && typeof end.origin === 'number';
  if (known && end.origin !== q.origin) return [{visit, changes: null, first: null, sentence: 'the document was replaced after the reading began (' + visit + ' visit): the watch at the end is another document\'s'}];
  // Counted by the watch's own count where the record holds it: the rows it keeps are bounded, and a change that came after
  // they were full is in the count and not among them.
  const byCount = known && typeof q.changes === 'number' ? end.changes - q.changes : 0, n = Math.max(end.changesSince ?? 0, byCount);
  if (!(n > 0)) return [];
  const first = end.since[0] ?? null;
  if (!first) return [{visit, changes: n, first: null, sentence: 'the page changed after the reading began (' + visit + ' visit): ' + n + ' counted change(s), none of them among the ' + end.rowsKept + ' rows the watch kept (' + end.rowsDropped + ' not kept)'}];
  const after = ended !== null && ended !== undefined && first.atMs > ended;
  return [{visit, changes: n, first, sentence: 'the page changed ' + (after ? 'after the reading ended' : 'during the reading') + ' (' + visit + ' visit): '
    + change(first) + (n > 1 ? ', and ' + (n - 1) + ' more change(s), the last ' + ms(end.lastChangeAfterReadyMs) + ' after it' : '') + stepBeside(tree.fallback, first)}];
}

// The changes of the label layer's word that one visit's watch saw after its reading began: at most one void. Counted by the
// watch's own count where the record holds it at the quiet's end, as the counted changes are. A document that was replaced is
// changedOf's to say: the watch at the end is another document's.
const wordWords = (n, first) => n + ' change(s) of data-hairlines' + (first ? ', the first from ' + JSON.stringify(first.from) + ' to ' + JSON.stringify(first.to) + ' on ' + first.on + ' ' + ms(first.afterReadyMs) + ' after the ready mark' : ', none of them among the rows the watch kept');
function wordChangedOf(visit, tree) {
  const end = tree?.end, w = end?.layerWord, began = tree?.reading?.beganAtMs, q = tree?.quiet;
  if (!end?.watching || !w || began === null || began === undefined) return [];
  const known = typeof q?.origin === 'number' && typeof end.origin === 'number'; if (known && end.origin !== q.origin) return [];
  const byCount = known && typeof q.layerChanges === 'number' ? w.changes - q.layerChanges : 0, n = Math.max(w.changesSince ?? 0, byCount);
  if (!(n > 0)) return [];
  return [{visit, changes: n, first: null, word: true, sentence: 'the label layer\'s word changed after the reading began (' + visit + ' visit): ' + wordWords(n, w.since[0] ?? null)}];
}

// UNSTATED (lead, 5 December 2026, 9:16 AM MT: "the view's line says it, the view is listed, every clause on that view is unproven
// with that sentence, the pass is incomplete and exits 1, not refused"). The label layer had no word at the look before a
// reading: no element with data-hairlines, more than one, or a word that is none of none, pending, held (rest.mjs, restOf).
// And since 11:05 and 11:17 AM MT the readout's word: a readout that is not one the judge reads (it threw; it says no version,
// or one that is neither 1 nor 2; it is of version 2 and says neither true nor false for frame.settled) is unstated the same way.
// It is not a void: the reading was not taken on a page seen to move. It is not a pass either: rest is not known there.
// The first visit of the three that is unstated speaks; the others are beside it.
export function unstatedOf(record) {
  const unstated = treesOf(record).map(({visit, tree}) => ({visit, sentence: unstatedSentence(visit + ' visit', tree?.rest?.atStart ?? null)})).filter(x => x.sentence);
  return unstated.length ? {sentence: unstated[0].sentence, unstated} : null;
}
// What it does to a view's observations: every clause read from the page is unproven with the sentence, and what the reading
// said is kept beside it. A clause a void has spoken for keeps the void's sentence, and holds this in its facts.
export function applyUnstated(observations, u) {
  if (!u) return observations;
  const by = u.unstated.map(x => x.sentence);
  return observations.map(o => o.result === 'not-applicable' ? o : failedByLoadFault(o) ? keptFailed(o, u.sentence, by) // a load fault needs no rest to be a fault (applyVoid)
    : o.facts?.voided ? {...o, facts: {...o.facts, unstated: {by, said: o.facts.voided.said}}}
    : {...o, result: 'unproven', reason: u.sentence + '. A reading begins only at rest, and rest is not known ' + unstatedWhere(by) + ', so the clause is unproven. The reading said ' + o.result + ': ' + o.reason, facts: {...(o.facts ?? {}), unstated: {by, said: o.result}}});
}
// Where rest is not known, for the sentence a clause is unproven with: by what the unstated sentences say (rest.mjs, unstatedSentence).
export function unstatedWhere(by) {
  const layer = by.some(s => s.includes('the label layer\'s word is unstated')), readout = by.some(s => s.includes('the readout\'s word is unstated'));
  return layer && readout ? 'where the layer does not say its word and the readout is not one the judge reads' : readout ? 'where the readout is not one the judge reads' : 'where the layer does not say its word';
}

// THE WATCH ROUND A READING'S OWN WORK (lead, 5 December 2026, 6:34 AM MT: "each press through the kit's act, each second load
// through the kit's load; what changes between a press and the quiet after it is the press's; anything outside those windows
// voids the reading's own clauses"). A reading that acts on the page changes it itself, so the rule of the judge's own visits
// (any counted change after the reading began voids) cannot hold it. This keeps the books instead: from the quiet before the
// reading on, every counted change is either inside an act's window (from just before the press to the end of the waits taken
// again after it) or it is outside all of them, and then it voids. The waits after a press are the ones before a reading: the
// mark, frame.settled, the quiet with its animations. Changes are counted by the watch's own count, never by the rows it kept.
//   first    what the waits before the reading returned (visit.mjs, beforeReading)
//   see      async sinceMs => what the watch has seen (treeSeen in the page)
//   wait     async from => the waits, taken again (beforeReading on the page), the quiet counted from the press's end at the earliest
// Returns act, close and reopen, and `work`, which goes into the visit's record as load.tree.work: steps, in the order they
// were taken: {kind: 'act' | 'load' | 'stray' | 'replaced', ...}.
// THREE LIMITS (README). A change the page makes by itself inside an act's window is taken as the act's. An effect of a press
// that lands after the quiet that follows it reads as not the press's own, and voids. A press that is not made through act voids.
// THE LEVEL, DOCUMENT BY DOCUMENT (lead, 5 December 2026, 8:11 AM MT). Each document the reading reads on holds its own two
// looks, `fallback: {atStart, atEnd}`: the first load's in load.tree.fallback, a second load's on its {kind: 'load'} step, and
// that of a document a press brought on that act's step. level: async () => one look (levelSeen in the page). The end is
// looked at when the document is left: before a second load, at the end of the work, and just before every press, since a
// press may take the document away (a later look at a document that stayed takes the earlier one's place).
// REST, WAIT BY WAIT (lead, 5 December 2026, 9:16 AM MT; rest.mjs). Each wait the reading takes holds the reader's two looks,
// `rest: {atStart, atEnd}`: the first load's in load.tree.rest, and each act's and each second load's on its step. rest: async
// () => one look (restLook in the page). The look after is the first thing asked where the level's second look is asked:
// just before every press, before a second load, and at the end of the work. What the reading read between a wait and the
// next press, or the end, was read at rest only if both looks say so (readingVoid).
export function workWatch(first, see, wait, level = null, rest = null) {
  const work = {steps: []}, edgeOf = (q, what) => ({atMs: q.endedAtMs, changes: q.changes, word: q.layerChanges ?? null, origin: q.origin, what});
  let edge = edgeOf(first.quiet, 'the quiet before the reading'), doc = first, cur = first, left = false;
  const look = async () => { if (rest && cur?.rest) cur.rest.atEnd = await rest(); if (level && doc?.fallback) doc.fallback.atEnd = await level(); };
  const leave = async () => { if (left) return; await look(); left = true; };
  // What the page did since the last edge, outside every act: counted changes, or another document in its place.
  const close = async before => {
    const now = await see(edge.atMs);
    if (!now.watching) throw Error('the page is not watched, so the reading\'s work cannot be held to its acts');
    if (now.origin !== edge.origin) work.steps.push({kind: 'replaced', after: edge.what, before});
    else if (now.changes - edge.changes > 0) work.steps.push({kind: 'stray', after: edge.what, before, changes: now.changes - edge.changes, first: now.since.slice(0, 3), canvas: now.since.filter(c => c.kind.startsWith('canvas '))});
    // The label layer's word changed since the last edge, outside every act (lead, 11:05 AM MT): by the watch's own count of
    // the word's changes, which the quiet's record holds as it stood when the quiet ended. Inside an act's window it is the act's.
    const words = now.origin === edge.origin && typeof edge.word === 'number' && typeof now.layerWord?.changes === 'number' ? now.layerWord.changes - edge.word : 0;
    if (words > 0) work.steps.push({kind: 'word', after: edge.what, before, changes: words, first: (now.layerWord.since ?? []).slice(0, 3), heard: now.layerWord.since ?? []});
    // outside: the same three figures, handed back to the kit (reading-kit.mjs hands them to the reading after a second load).
    return {...now, outside: {changes: now.origin === edge.origin ? now.changes - edge.changes : 0, words, replaced: now.origin !== edge.origin}};
  };
  const act = async (name, press) => {
    if (typeof name !== 'string' || !name.trim()) throw Error('an act needs a name in words');
    if (typeof press !== 'function') throw Error('an act needs a press: a function that does the one thing to the page');
    if (!left) await look();
    const before = await close('the act ' + name);
    await press();
    // THE QUIET AFTER IT is counted from the moment the press's function returned, as the page's own clock has it at the look
    // taken here (lead, 5 December 2026, 8:36 AM MT): a gesture may be longer than the quiet, and what its last input does may
    // begin after it. The act's window still begins just before the press.
    const after = await see(null);
    const tree = await wait({atMs: after.nowMs, origin: after.origin}), replaced = tree.quiet.origin !== before.origin, rows = (await see(replaced ? null : before.nowMs)).since ?? [];
    const step = {kind: 'act', name, beganAtMs: before.nowMs, endedAtMs: tree.quiet.endedAtMs, changes: replaced ? tree.quiet.changes : tree.quiet.changes - before.changes,
      first: rows.slice(0, 3), replacedTheDocument: replaced, settled: tree.settled, quiet: tree.quiet, atReading: tree.atReading, ...(tree.rest ? {rest: tree.rest} : {})};
    if (replaced) { step.fallback = tree.fallback ?? null; doc = step; }
    cur = step; left = false;
    work.steps.push(step); edge = edgeOf(tree.quiet, 'the act ' + name);
    return {changes: step.changes, replacedTheDocument: replaced, settled: tree.settled, quiet: tree.quiet, atReading: tree.atReading, ...(tree.rest ? {rest: tree.rest} : {})};
  };
  // After a second load made through the kit (which closed what went before): the books begin again on the new document.
  const reopen = (tree, what, facts = {}) => { const step = {kind: 'load', what, ...facts, settled: tree.settled, quiet: tree.quiet, atReading: tree.atReading, ...(tree.rest ? {rest: tree.rest} : {}), fallback: tree.fallback ?? null};
    work.steps.push(step); edge = edgeOf(tree.quiet, what); doc = step; cur = step; left = false; };
  return {work, act, close, reopen, leave};
}

// Whether a reading's own visit is void, from its record (reading-kit.mjs, opened): a wait that ran out, before the reading or
// after an act or a load; a counted change outside every act; the document replaced outside every act and load. The first in
// the order of the visit speaks. A void here touches that reading's own clauses and no other (readings.mjs, judgeReadings).
// Each document a reading's own visit read on, with its two looks at the level: the first load, each second load, and each
// document a press brought.
const documentsOf = x => [['the first load', x?.load?.tree?.fallback ?? null], ...(x?.load?.tree?.work?.steps ?? []).filter(s => s.fallback).map(s => [s.kind === 'load' ? s.what : 'the document after the act ' + s.name, s.fallback])];
// A FREE FIRST LOAD (lead, 5 December 2026, 9:44 PM MT; reading-kit.mjs). Declared by the record's own word, load.level.freeFirstLoad
// true and nothing else. "for the free first load of a reading that declares it: nothing the watch counts voids that load. Each
// counted change is still counted and is printed in the audit as not void by the reading's declaration"; "On the HELD second
// load everything voids as today: the step in both places, and a node in or out." The two places a step voids: the level's two
// looks (stepOf), and the watch's count of a canvas's width or height given another value (a 'stray' row). The first load's
// rows are those before the first second load, the first press that brought another document, and the first replacement of
// the document outside them. NOT SPARED (lead, 9:50 PM MT: "each voids the free load as today, and the cell reads unproven, never
// failed"): a wait that ran out, the rest reader's look after a wait, the label layer's word changed outside an act (a 'word'
// row; not a counted change), the document replaced.
const declaredFree = x => x?.load?.level?.freeFirstLoad === true;
const firstLoadEnd = x => { const steps = x?.load?.tree?.work?.steps ?? [], end = steps.findIndex(s => s.kind === 'load' || s.kind === 'replaced' || (s.kind === 'act' && s.replacedTheDocument)); return end < 0 ? steps.length : end; };
const firstLoadRows = x => (x?.load?.tree?.work?.steps ?? []).slice(0, firstLoadEnd(x)).filter(s => s.kind === 'stray');
// WHAT STILL VOIDS A FREE FIRST LOAD IS NAMED BY ITS ROW (lead, 9:50 PM MT: "the audit says which row voided; for the word, its
// values in the order heard with their times against the steps seen; for the look after, which of the three was untrue at the
// leaving"). Added to the sentence of a void on a declared free first load, and to no other sentence.
const freeRow = (row, more = '') => '; on the free first load, where no counted change voids, the row that voided is ' + row + more;
// The look after one wait of the first load. last: it is the look taken when the load was left; else it was taken just before a press.
const lookNote = (r, last) => !r?.atStart ? ': the record holds no look of the reader' : !r.atEnd ? ': no look was taken there'
  : ': of the three (frame.settled, frame.atRest, data-hairlines), untrue ' + (last ? 'at the leaving' : 'just before the next press') + ': ' + (restLost(r.atStart, r.atEnd).join(', ') || 'none');
// The word's changes as the watch handed them, among the canvas's changes it kept outside the acts of that load, by the page's clock.
const heardNote = (x, s) => { const heard = s.heard ?? s.first ?? [], canvas = firstLoadRows(x).flatMap(r => r.canvas ?? r.first.filter(c => c.kind.startsWith('canvas ')));
  const rows = [...canvas.map(c => [c, c.kind + ' (' + c.what + (c.where ? ' in ' + c.where : '') + ')']), ...heard.map(h => [h, 'the word from ' + JSON.stringify(h.from) + ' to ' + JSON.stringify(h.to)])]
    .sort((a, b) => (a[0].atMs ?? a[0].afterReadyMs ?? 0) - (b[0].atMs ?? b[0].afterReadyMs ?? 0));
  return ': in the order heard, among the canvas\'s changes the watch kept on this load, each at its time after the ready mark: ' + (rows.map(([r, words]) => ms(r.afterReadyMs) + ' ' + words).join('; ') || 'no row was kept')
    + ' (' + heard.length + ' of ' + s.changes + ' change(s) of the word handed by the watch, ' + canvas.length + ' change(s) of the canvas kept)'; };
// What a declared free first load held that would void any other load: null where none is declared; else the counted changes
// outside every act (by the watch's own count), the first of them the watch kept, and the sentence of the level's two looks.
export function freeFirstLoadOf(x) {
  if (!declaredFree(x)) return null;
  const rows = firstLoadRows(x);
  return {changes: rows.reduce((n, s) => n + s.changes, 0), first: rows.find(s => s.first[0])?.first[0] ?? null, step: stepOf('the visit of the reading ' + x.reading + ', the first load', x.load.tree?.fallback)};
}
export function readingVoid(x) {
  const tree = x?.load?.tree; if (!tree?.quiet) return null;
  const who = 'the visit of the reading ' + x.reading, voids = [], free = declaredFree(x), spared = free ? firstLoadRows(x) : [];
  // A step of the fallback inside the reading, on any document it read on, speaks first (stepOf). Not on a declared free first load.
  for (const [what, fallback] of documentsOf(x)) { if (free && what === 'the first load') continue; const sentence = stepOf(who + ', ' + what, fallback); if (sentence) voids.push({step: what, sentence}); }
  // The look after each wait, judged on its own; a wait with no look after it, or with no look of the reader at all, voids (D).
  const steps = tree.work?.steps ?? [], end = free ? firstLoadEnd(x) : 0, lastWait = steps.slice(0, end).findLastIndex(s => s.kind === 'act'); // the free first load's rows: those before `end`
  const add = (step, sentence, row = null, more = '') => voids.push(row ? {step, row, sentence: sentence + freeRow(row, more)} : {step, sentence});
  const lost = (step, where, r, last = null) => { const sentence = lookAfterSentence(who + ', ' + where, r); if (sentence) add(step, sentence, last === null ? null : 'the rest reader\'s look after a wait', lookNote(r, last)); };
  for (const sentence of waitVoids(who + ', before the reading', tree.settled, tree.quiet, tree.rest)) add('before the reading', sentence, free ? 'a wait before the reading that ran out' : null);
  lost('before the reading', 'the first load', tree.rest, free ? lastWait < 0 : null);
  steps.forEach((s, i) => { const onFree = i < end;
    if (s.kind === 'act' || s.kind === 'load') { const when = s.kind === 'act' ? 'the act ' + s.name : s.what;
      for (const sentence of waitVoids(who + ', after ' + when, s.settled, s.quiet, s.rest)) add(when, sentence, onFree ? 'a wait after an act that ran out' : null);
      lost(when, 'after ' + when, s.rest, onFree ? i === lastWait : null); }
    else if (s.kind === 'stray') { if (!spared.includes(s)) voids.push({step: s.before, changes: s.changes, first: s.first[0] ?? null, sentence: 'the page changed outside the acts of the reading ' + x.reading + ': ' + s.changes + ' counted change(s) after ' + s.after + ' and before ' + s.before
      + (s.first[0] ? ', the first ' + change(s.first[0]) : ', none of them among the rows the watch kept')}); }
    else if (s.kind === 'word') voids.push({step: s.before, changes: s.changes, ...(onFree ? {row: 'the label layer\'s word changed outside an act'} : {}), sentence: 'the label layer\'s word changed outside the acts of the reading ' + x.reading + ': ' + s.changes + ' change(s) of data-hairlines after ' + s.after + ' and before ' + s.before
      + (s.first[0] ? ', the first from ' + JSON.stringify(s.first[0].from) + ' to ' + JSON.stringify(s.first[0].to) + ' on ' + s.first[0].on + ' ' + ms(s.first[0].afterReadyMs) + ' after the ready mark' : ', none of them among the rows the watch kept')
      + (onFree ? freeRow('the label layer\'s word changed outside an act', heardNote(x, s)) : '')});
    else if (s.kind === 'replaced') add(s.before, 'the document was replaced outside the acts and loads of the reading ' + x.reading + ', after ' + s.after + ' and before ' + s.before, free && i === end ? 'the document replaced outside an act or a load' : null);
  });
  return voids.length ? {sentence: voids[0].sentence, voids} : null;
}
// Whether the label layer had no word, or the readout was not one the judge reads, at a look before the reading read: before
// the reading, or after one of its acts or loads (rest.mjs, restOf). Not a void: the reading's own clauses are unproven with the sentence (readings.mjs).
export function readingUnstated(x) {
  const tree = x?.load?.tree; if (!tree?.quiet) return null;
  const who = 'the visit of the reading ' + x.reading, looks = [['before the reading', tree.rest?.atStart ?? null], ...(tree.work?.steps ?? []).filter(s => s.kind === 'act' || s.kind === 'load').map(s => ['after ' + (s.kind === 'act' ? 'the act ' + s.name : s.what), s.rest?.atStart ?? null])];
  const unstated = looks.map(([step, look]) => ({step, sentence: unstatedSentence(who + ', ' + step, look)})).filter(u => u.sentence);
  return unstated.length ? {sentence: unstated[0].sentence, unstated} : null;
}
// One part of a view's line for a reading's own visit: its acts with what each changed, and what changed outside them.
export function readingPart(name, x) {
  const steps = x?.load?.tree?.work?.steps; if (!steps) return 'reading ' + name + ': not watched';
  const acts = steps.filter(s => s.kind === 'act'), loads = steps.filter(s => s.kind === 'load'), v = readingVoid(x), u = readingUnstated(x), f = freeFirstLoadOf(x);
  // A declared free first load: what it held that voids elsewhere, said as not void by the reading's declaration, after the words its record carries.
  const counted = f && f.changes > 0 ? f.changes + ' counted change(s) outside every act, ' + (f.first ? 'the first ' + change(f.first) : 'none of them among the rows the watch kept') : null;
  const free = !f ? '' : '; the free first load (' + x.load.level.says + '): ' + (counted && f.step ? counted + ', and a change between the level\'s two looks, none of them void by the reading\'s declaration'
    : counted ? counted + ', not void by the reading\'s declaration, and no change between the level\'s two looks'
    : f.step ? 'no counted change outside every act, and a change between the level\'s two looks, not void by the reading\'s declaration'
    : 'no counted change outside every act and no change between the level\'s two looks');
  return 'reading ' + name + ': ' + (acts.length ? acts.length + ' act(s) (' + acts.map(a => a.name + ': ' + (a.replacedTheDocument ? 'another document, ' : '') + a.changes + ' counted change(s)').join('; ') + ')' : 'no act')
    + (loads.length ? ', ' + loads.length + ' more load(s)' : '') + '; ' + (v ? 'VOID: ' + v.sentence : 'no counted change outside them' + (counted ? ' but on the free first load' : '')) + (u ? '; UNSTATED: ' + u.sentence : '')
    + documentsOf(x).filter(([, fallback]) => fallback).map(([what, fallback]) => '; ' + what + ': ' + levelWord(fallback)).join('') + free;
}

// What a void does to a view's observations: every clause the reading spoke for reads unproven with the sentence, and what the
// voided reading said is kept beside it. A clause that is not applicable by the config's own words was never read from the page.
// A LOAD FAULT NEEDS NO REST TO BE A FAULT (lead, 5 December 2026, 11:58 AM MT: "A view whose record holds a load fault reads
// FAILED, as it did before this round; D's sentence is added to the reason ... the rest rules guard a judgement of layout; a
// load fault needs no rest to be a fault"; 12:30 PM MT: "A load fault is a fault whatever else the record lacks. Beside a void
// of another kind (the page changed, not at rest) and beside an unstated word, application-runs reads failed with the fault's
// words, and the sentence says what was not known ... What was read and failed stays failed; nothing unread becomes failed by
// it"). A clause that failed by a load fault (judge.mjs marks it with the fault's words, facts.byLoadFault) stays failed
// under a void and under an unstated word, with the sentence added to its reason and every sentence in facts.besideLoadFault.
// Every other clause is unproven as it was, a clause that carries the mark and did not fail among them. The view stays in
// the pass's lists of voided and of unstated views.
const STAYS = '; the clause stays failed, since a load fault needs no rest to be a fault';
const failedByLoadFault = o => o.result === 'failed' && !!o.facts?.byLoadFault;
function keptFailed(o, first, sentences) {
  const had = o.facts.besideLoadFault?.by ?? [], reason = had.length ? o.reason.slice(0, o.reason.length - STAYS.length) : o.reason;
  return {...o, reason: reason + '. ' + first + STAYS, facts: {...o.facts, besideLoadFault: {by: [...had, ...sentences], said: o.result}}};
}
export function applyVoid(observations, v) {
  if (!v) return observations;
  return observations.map(o => o.result === 'not-applicable' ? o : failedByLoadFault(o) ? keptFailed(o, v.sentence, v.voids.map(x => x.sentence))
    : {...o, result: 'unproven', reason: v.sentence + '. No reading is taken again yet, so the clause is unproven. The voided reading said ' + o.result + ': ' + o.reason, facts: {...(o.facts ?? {}), voided: {by: v.voids.map(x => x.sentence), said: o.result}}});
}

// What the wait on frame.settled came to on one visit, in words.
// The quiet alone is for no readout and for a readout of version 1, whatever it carries, and for nothing else (lead, 11:05
// and 11:17 AM MT); a readout the judge does not read is unstated, and says why (rest.mjs, restOf).
export function settledWord(s) {
  const is = restOf(s);
  if (s.readout === 'no readout') return 'no readout, the quiet alone';
  if (is.quietAlone) return s.readout === 'no frame.settled' ? 'the readout (version 1) has no such key, the quiet alone' : 'the readout (version 1) is not asked for it, the quiet alone';
  if (is.readoutUnstated) return 'unstated (' + is.readoutUnstated + ')';
  const asked = 'asked ' + s.asked + ' time(s)';
  // The reader's wait asks for the three together: frame.settled was true and the bound ran out on another of them.
  if (s.settled && s.missing?.length) return 'true, and the page not at rest in ' + s.boundMs + ' ms (' + asked + '; missing ' + s.missing.join(', ') + ')';
  return s.settled ? 'true after ' + ms(s.waitedMs) + ' of waiting, ' + ms(s.endedAfterReadyMs) + ' after the mark (' + asked + ')'
    : 'not true in ' + s.boundMs + ' ms (' + asked + '; tissue.reason ' + (s.reason === null ? 'null' : '"' + s.reason + '"') + ')';
}

// The wait had the readout's own word, true or false, in a readout the judge reads by its words (version 2): the page is one
// the readout is asked on again when the reading begins.
export const hadTheWord = s => readByItsWords(s);
// What the one asking at the reading came to, in words: frame.settled and frame.atRest as the readout gave them then.
export function atReadingWord(a) {
  if (a.readout === 'the readout threw') return 'the readout threw (' + a.error + ')';
  if (!readByItsWords(a)) return a.readout === 'frame.settled' ? 'a readout of version ' + JSON.stringify(a.version ?? null) + ', not read' : a.readout;
  const word = v => v === null || v === undefined ? 'not given' : String(v);
  return 'frame.settled ' + word(a.settled) + (a.settled === false ? ' (tissue.reason ' + (a.reason === null ? 'null' : '"' + a.reason + '"') + ')' : '') + ', frame.atRest ' + word(a.atRest);
}

// One line of the end-of-pass list for a view: per visit, the mark's rises and falls, the last counted change after the mark,
// what was seen and not counted, and how long the page stayed open after the reading ended.
export function treeLine(id, record) {
  const parts = treesOf(record).map(({visit, tree}) => {
    const end = tree?.end;
    if (!end?.watching) return visit + ': not watched';
    const mark = end.mark.length ? end.mark.map(m => m.to + ' ' + Math.round(m.atMs) + (m.to === 'down' ? ' (data-heart-waits: ' + (m.waits === null ? 'not there' : '"' + m.waits + '"') + ')' : '')).join(', ') : 'never up';
    const n = end.notCounted, restless = tree.quiet && tree.quiet.quiet === false ? 'quiet not reached in ' + tree.quiet.boundMs + ' ms; ' : '';
    const again = tree.quiet?.waitedForTheMarkAgain ? 'waited for the mark again ' + tree.quiet.waitedForTheMarkAgain + ' time(s); ' : '';
    // What the quiet waited for of the page's animations with an end, or what still ran when its bound ran out (and voids the view).
    const an = tree.quiet?.animations?.withAnEnd, moved = !an ? '' : an.stillRunning > 0 ? an.stillRunning + ' animation(s) with an end still ran at the quiet\'s bound of ' + tree.quiet.boundMs + ' ms (' + an.stillRunningNames.join(', ') + '); '
      : an.waitedFor > 0 ? 'the quiet waited for ' + an.waitedFor + ' animation(s) with an end (' + an.names.join(', ') + '); ' : '';
    return visit + ': ' + moved + restless + again + 'mark ' + mark + '; ' + (end.changesAfterReady ? end.changesAfterReady + ' counted change(s) after the mark, the last ' + ms(end.lastChangeAfterReadyMs) + ' after it' : 'no counted change after the mark')
      + '; not counted after the mark: ' + n.attributes + ' attribute(s), ' + n.characters + ' character change(s), ' + n.hiddenText + ' hidden text node(s)'
      + '; open ' + ms(tree.openAfterReadingMs) + ' after the reading' + (tree.settled ? '; frame.settled: ' + settledWord(tree.settled) : '')
      + (tree.atReading ? '; at the reading: ' + atReadingWord(tree.atReading) : '')
      // The label layer's word at the reader's two looks, and what its wait took (rest.mjs). Before the level's words, which stay last.
      + (tree.rest ? '; label layer: ' + layerWord(tree.rest.atStart) + ' to ' + layerWord(tree.rest.atEnd) + (tree.settled ? ' (rest asked ' + tree.settled.asked + ' time(s) in ' + ms(tree.settled.waitedMs) + ')' : '')
        + wordChangedOf(visit, tree).map(x => ', its word changed ' + x.changes + ' time(s) after the reading began').join('') : '')
      + (tree.fallback ? '; ' + levelWord(tree.fallback) : '');
  });
  // Each reading's own visit after the judge's three (the watch round a reading's work).
  for (const [name, x] of Object.entries(record.readings ?? {})) parts.push(readingPart(name, x));
  return id + ' | ' + parts.join(' | ');
}

// The end-of-pass lists: views whose tree changed after their own ready mark, views whose mark did anything but rise once,
// views with a void reading, and imgs that were not complete with a natural size when a reading began.
export function treeLists(rows) { // rows: [{id, record}]
  const changed = [], marks = [], voided = [], imgs = [], unsettled = [], quietAlone = [], settledNotAtRest = [], notSettledAtReading = [], animationsOutlastedTheQuiet = [], readingsVoided = [], notAtRest = [], lostRest = [], unstated = [], readingsUnstated = [], noLookAfter = [], wordChanged = [];
  for (const {id, record} of rows) {
    // A reading's own visit that is void: that reading's own clauses are unproven on the view, and the view's others stand.
    for (const [reading, x] of Object.entries(record.readings ?? {})) { const v = readingVoid(x); if (v) readingsVoided.push({id, reading, sentence: v.sentence});
      const u = readingUnstated(x); if (u) readingsUnstated.push({id, reading, sentence: u.sentence}); }
    // The rest reader (rest.mjs). Each visit whose look before the reading was not at rest, with what was missing; each whose
    // look after the reading, judged on its own, was not at rest or no longer said one of the three; each with no look after
    // the reading, or no look of the reader at all; each whose layer's word changed after its reading began: all voided
    // below. The views whose label layer had no word, or whose readout is not one the judge reads: unproven, not void.
    for (const {visit, tree} of treesOf(record)) { const r = tree?.rest;
      if (!r?.atStart || !r.atEnd) noLookAfter.push({id, visit, holds: r?.atStart ? 'the look before' : 'no look'});
      for (const x of wordChangedOf(visit, tree)) wordChanged.push({id, visit, changes: x.changes});
      if (!r?.atStart) continue;
      const missing = restOf(r.atStart).missing; if (missing.length) notAtRest.push({id, visit, missing});
      const lost = restLost(r.atStart, r.atEnd); if (lost.length) lostRest.push({id, visit, lost}); }
    const u = unstatedOf(record); if (u) unstated.push({id, sentence: u.sentence});
    const trees = treesOf(record).filter(x => x.tree?.end?.watching);
    if (trees.some(x => x.tree.end.changesAfterReady > 0)) changed.push(id);
    if (trees.some(x => x.tree.end.mark.length !== 1 || x.tree.end.mark[0].to !== 'up')) marks.push(id);
    const v = voidOf(record); if (v) voided.push({id, sentence: v.sentence});
    // Each visit whose quiet ran out with an animation with an end still running: voided above, and named here with the count and the names.
    for (const {visit, tree} of treesOf(record)) { const an = tree?.quiet?.animations?.withAnEnd; if (an && an.stillRunning > 0) animationsOutlastedTheQuiet.push({id, visit, count: an.stillRunning, names: an.stillRunningNames}); }
    const waits = treesOf(record).filter(x => x.tree?.settled);
    for (const {visit, tree} of waits) { const at = tree.rest?.atStart ?? tree.settled; if (readByItsWords(at) && at.settled === false) unsettled.push({id, visit, reason: at.reason}); }
    if (waits.some(x => restOf(x.tree.rest?.atStart ?? x.tree.settled).quietAlone)) quietAlone.push(id);
    // The asking at the reading: since the rest reader it is the reader's look before the reading (rest.mjs), and it decides.
    // A view listed in either list is voided above where its record holds that look (lead, 9:51 AM MT: "the 6:04 ruling on
    // that page is superseded"); a record made before the reader existed is listed and no more, as it was.
    for (const {visit, tree} of treesOf(record)) { const a = tree?.atReading; if (!readByItsWords(a)) continue;
      if (a.settled === true && a.atRest === false) settledNotAtRest.push({id, visit});
      if (a.settled === false && tree.settled?.settled === true) notSettledAtReading.push({id, visit, reason: a.reason}); }
    for (const {visit, tree} of trees) { const q = tree.quiet?.imgs; if (!q) continue;
      for (const a of q.notComplete) imgs.push({id, visit, address: a, state: 'not loaded when the wait ended'});
      for (const a of q.completeWithNoNaturalSize) imgs.push({id, visit, address: a, state: 'complete with no natural size'}); }
  }
  return {changedAfterReady: changed, markNotOnceUp: marks, voided, imgs, unsettled, quietAlone, settledNotAtRest, notSettledAtReading, animationsOutlastedTheQuiet, readingsVoided, notAtRest, lostRest, unstated, readingsUnstated, noLookAfter, wordChanged};
}

// A fixture page may name words (or patterns) that its own line and lists must hold: `listed`. What is missing comes back.
export function unlisted(f, record) {
  const text = treeLine(f.name, record) + '\n' + JSON.stringify(treeLists([{id: f.name, record}]));
  return (f.listed ?? []).filter(w => typeof w === 'string' ? !text.includes(w) : !w.test(text)).map(w => ({want: String(w), got: text}));
}
