// THE REST READER. One reader of when a page is at rest, for every reader of the page: the judge's visits, a reading's own
// visit (so the acts), and, written to be used the same way, the survey and the film's capture.
//
// Lead (5 December 2026, 9:01 AM MT): "The label layer says its own word on its own element, always there: `data-hairlines` =
// `none` | `pending` | `held`. A page is AT REST for a reader when one reading finds frame.settled true, frame.atRest true, and
// the layer's word `held` or `none`. A reading begins only then. No fixed wait. The watch after the start is not loosened."
// And at 9:16 AM MT: a page with no readout, or a readout of version 1, is read by the quiet alone, listed, not void, and "the
// layer's word asked all the same: `pending` waits under the bound, `held` or `none` begins, no word is `unstated`"; the asking
// is bounded, and "the bound running out voids and names which of the three was missing"; the quiet after it; "then one look
// in one call as the last thing before the reading"; "the same look once more as the first thing after the reading. If any of
// the three is no longer true there, the reading is void and says which"; the first element with the attribute, and "More
// than one element with it in the page: `unstated`, with the count said". At 9:51 AM MT: a word that is none of the three is
// `unstated`, with the word it said. At 10:30 AM MT: "an absent element waits under the same bound and is `unstated` only when
// the bound ends with none; two elements or a foreign word are `unstated` at once" (a page read before its screen is made has
// no word yet).
// At 11:05 and 11:17 AM MT, after the second reader's reading: "the quiet alone is for no readout at all and for version 1 ...
// and nothing else"; "the judge reads a readout only at a version it knows (1 by the quiet alone, 2 by its words). No version,
// or any other version, is unstated at once, whatever it carries"; a version 2 with no true or false frame.settled, and a
// readout that threw at the look, are unstated at once. "The look after is judged on its own; any of the three stated and not
// at rest there voids." "No look after voids the view", "the record with no rest key too".
//
// WHAT IT SAYS, in one word: `at rest`, `not at rest` (with which of the three), or `unstated`. Only `at rest` is a pass.
// WHAT IT DOES NOT SAY. That the page will stay at rest: the look after the reading and the caller's own watch say what it did.
// That the layer's word is true: the word is the layer's own claim of its own state (STATED by the page), and nothing here
// looks at a line. That the three were true at one instant of the page: one look is one call of the page, in which the page's
// script does not run between the three, and no more than that. Pure but for the page it is handed: no file, no browser of its own.
import {inPage, takeSettled} from './readout.mjs';

export const LAYER_WORD = 'data-hairlines', LAYER_SAYS = Object.freeze(['none', 'pending', 'held']);
// The bound of the wait and how often it asks. Provisional: the figures the wait on frame.settled had, not lengthened.
export const REST_BOUND_MS = 15000, REST_EVERY_MS = 250;
export const restSays = 'a reading begins only at rest: one look finds frame.settled true, frame.atRest true and the label layer\'s word ' + LAYER_WORD
  + ' held or none; rest is waited for at most ' + REST_BOUND_MS + ' ms after the ready mark, asked every ' + REST_EVERY_MS + ' ms (provisional figures); a page with no readout, or a readout of version 1, '
  + 'is read by the quiet alone and its layer\'s word is asked all the same; a readout of version 2 is read by its words; a readout of no version or of any other, one of version 2 that says neither true nor false '
  + 'for frame.settled, and one that threw, read unstated at once; a page with no element that carries the word is waited for under the same bound; '
  + 'a layer with no word when the bound ends, with the word on more than one element, or with a word that is none of the three, reads unstated and is not a pass; '
  + 'the same look is taken as the first thing after the reading and is judged on its own, and a reading with no look after it is void; '
  + 'a change of the layer\'s word after the reading began voids it, whatever the two looks say';

// IN THE PAGE. One look, in one call: the mark, the layer's word and how many elements carry one, and the readout's two words
// through the wait's taker (readout.mjs, takeSettled, sent in as text). It stands alone: no name from this file.
export function restLook(take) {
  const atMs = Math.round(performance.now() * 10) / 10, h = document.getElementById('priorbeat-heart'), markStands = !!h && h.getAttribute('data-heart-ready') === 'true';
  const layers = document.querySelectorAll('[data-hairlines]'), layer = {word: layers.length ? layers[0].getAttribute('data-hairlines') : null, elements: layers.length};
  const none = {version: null, settled: null, atRest: null, reason: null};
  if (!h || typeof h.priorbeatReadout !== 'function') return {atMs, markStands, layer, readout: 'no readout', ...none};
  let got; try { got = take(h.priorbeatReadout()); } catch (e) { return {atMs, markStands, layer, readout: 'the readout threw', ...none, error: String(e).slice(0, 200)}; }
  return {atMs, markStands, layer, readout: got.settled === null ? 'no frame.settled' : 'frame.settled', ...got};
}

// What one look comes to. Pure, and it stands alone: the wait runs it inside the page.
//   atRest      true only where nothing is missing, the layer's word is stated and the readout's is not unstated
//   missing     which of the three is stated and not true: 'frame.settled', 'frame.atRest', 'data-hairlines' (the word is pending)
//   layer       'none' | 'pending' | 'held' | 'unstated'
//   unstated    why the layer's word is unstated, in words, or null
//   readoutUnstated  why the readout's words are unstated, in words, or null: it threw at the look; it says no version, or one
//               that is neither 1 nor 2, whatever it carries; it is of version 2 and says neither true nor false for frame.settled
//   quietAlone  the page has no readout, or one of version 1 (whatever it carries): its two words are not asked for
//   absent      no element of the page carries the word: it may yet come, so the wait goes on for it as for one of the three
//               (lead, 10:30 AM MT); it is not `missing`, and where the bound ends with none the word is unstated, not void
export function restOf(look) {
  const layer = look && look.layer, n = layer ? layer.elements : 0, w = layer ? layer.word : null, stated = n === 1 && (w === 'none' || w === 'pending' || w === 'held');
  const unstated = stated ? null : n === 0 ? 'the page has no data-hairlines' : n > 1 ? n + ' elements of the page have data-hairlines' : 'data-hairlines says ' + JSON.stringify(w) + ', which is none of none, pending, held';
  const quietAlone = !look || look.readout === 'no readout' || (look.readout !== 'the readout threw' && look.version === 1), missing = [];
  const readoutUnstated = quietAlone ? null : look.readout === 'the readout threw' ? 'the readout threw (' + look.error + ')'
    : look.version !== 2 ? 'the readout says ' + (look.version === null || look.version === undefined ? 'no version' : 'version ' + JSON.stringify(look.version)) + ', and the judge reads a readout at version 1 and version 2 only'
    : look.readout !== 'frame.settled' ? 'the readout (version 2) says neither true nor false for frame.settled' : null;
  const byItsWords = !quietAlone && !readoutUnstated;
  if (byItsWords && look.settled !== true) missing.push('frame.settled');
  if (byItsWords && look.atRest !== true) missing.push('frame.atRest');
  if (stated && w === 'pending') missing.push('data-hairlines');
  return {atRest: missing.length === 0 && stated && !readoutUnstated, missing, layer: stated ? w : 'unstated', unstated, readoutUnstated, quietAlone, absent: n === 0};
}

// IN THE PAGE. The bounded wait: the same look every everyMs until nothing is missing and the layer's element is there, for boundMs at most. It ends at once
// where the ready mark is down, since a reading begins only while the mark stands, and at once where the readout's words are
// unstated: nothing that is waited for would make that readout one the judge reads. With a bound of 0 it asks once.
// look, take, of: restLook, the taker and restOf, sent in as text. What comes back is the last look with the wait's own facts.
export function restWait(look, take, of, boundMs, everyMs) {
  return new Promise(done => {
    const t = window.__layoutcheckTree || null, began = performance.now(), r = v => Math.round(v * 10) / 10; let asked = 0;
    const ask = () => { const seen = look(take), is = of(seen), now = performance.now(); asked++;
      if (is.readoutUnstated || (!is.missing.length && !is.absent) || !seen.markStands || now - began >= boundMs) return done({...seen, asked, boundMs, everyMs, waitedMs: r(now - began), beganAtMs: r(began), endedAtMs: r(now),
        endedAfterReadyMs: t && t.ready !== null && t.ready !== undefined ? r(now - t.ready) : null, missing: is.missing, absent: is.absent});
      setTimeout(ask, everyMs); };
    ask();
  });
}
// The two expressions for a page: `await page.evaluate(restAsk)` is one look; `await page.evaluate(restWaitAsk(...))` the wait.
export const restAsk = inPage(restLook, takeSettled);
export const restWaitAsk = (boundMs = REST_BOUND_MS, everyMs = REST_EVERY_MS) => inPage(restWait, restLook, takeSettled, restOf, boundMs, everyMs);

// THE READER. page: anything with `evaluate(text)` that runs the text in the page (Playwright's page). The order is the
// ruled one: the bounded wait; then the caller's own stillness (`quiet`: the judge's is its quiet on the tree and its look at
// the level; a caller with none passes nothing); then ONE LOOK as the last thing before the reading. A look that is not at
// rest, or that finds no element with the layer's word, goes back to the wait under what is left of the same bound; with the
// bound used up the reader ends and says so. A look whose readout is unstated ends it at once.
// `quiet` may return false: the page must be waited for from the start (the judge: the mark went down and has been waited for
// again), and the bound begins again. What comes back:
//   word            'at rest' | 'not at rest' | 'unstated'   (only 'at rest' is a pass; unstated: the layer's word, the readout's, or both)
//   is              restOf(look)
//   look            the one look, to keep: the same look is owed once more as the first thing after the reading (restAsk)
//   wait            the last wait's record, with the askings and the waiting of every wait since the bound began
export async function readRest(page, {boundMs = REST_BOUND_MS, everyMs = REST_EVERY_MS, quiet = null, now = Date.now} = {}) {
  let until = now() + boundMs, wait, look, asked = 0, waitedMs = 0, beganAtMs = null, backToTheWait = 0, startedAgain = 0;
  for (;;) {
    wait = await page.evaluate(restWaitAsk(Math.max(0, until - now()), everyMs));
    asked += wait.asked; waitedMs += wait.waitedMs; beganAtMs ??= wait.beganAtMs;
    if (quiet && (await quiet(wait)) === false) { until = now() + boundMs; asked = 0; waitedMs = 0; beganAtMs = null; backToTheWait = 0; startedAgain++; continue; }
    look = await page.evaluate(restAsk);
    const seen = restOf(look);
    if (seen.readoutUnstated || (!seen.missing.length && !seen.absent) || now() >= until) break;
    backToTheWait++;
  }
  const is = restOf(look);
  return {word: is.readoutUnstated ? 'unstated' : is.missing.length ? 'not at rest' : is.unstated ? 'unstated' : 'at rest', is, look, wait: {...wait, asked, waitedMs: Math.round(waitedMs * 10) / 10, boundMs, beganAtMs}, backToTheWait, startedAgain};
}

// ---- Words. Pure. ----

// What each named one of the three said at a look.
const notRead = x => { const is = restOf(x); return is.readoutUnstated ?? (is.quietAlone ? x.readout === 'no readout' ? 'no readout' : 'a readout of version 1' : null); };
const SAID = {
  'frame.settled': x => notRead(x) ? 'frame.settled was not given (' + notRead(x) + ')' : 'frame.settled was ' + x.settled,
  'frame.atRest': x => notRead(x) ? 'frame.atRest was not given (' + notRead(x) + ')' : x.atRest === null || x.atRest === undefined ? 'frame.atRest was not given' : 'frame.atRest was ' + x.atRest,
  'data-hairlines': x => x.layer.elements === 0 ? 'data-hairlines was not there' : x.layer.elements > 1 ? 'data-hairlines was on ' + x.layer.elements + ' elements' : 'data-hairlines was ' + JSON.stringify(x.layer.word),
};
export const saidOf = (look, names) => names.map(n => SAID[n](look)).join(', ');
// The layer's word at a look, for a view's line.
export const layerWord = look => { if (!look) return 'not looked at'; const is = restOf(look); return is.unstated ? 'unstated (' + is.unstated + ')' : is.layer; };
// THE LOOK AFTER THE READING, judged on its own (lead, 11:05 AM MT): which of the three are stated and not at rest there,
// whatever the look before said; and which were true at the look before and are no longer said true (a word gone, on two
// elements, foreign; a readout that is no longer one the judge reads by its words).
export const readByItsWords = x => { if (!x) return false; const is = restOf(x); return !is.quietAlone && !is.readoutUnstated; };
const byItsWords = readByItsWords;
const TRUE = {
  'frame.settled': x => byItsWords(x) && x.settled === true,
  'frame.atRest': x => byItsWords(x) && x.atRest === true,
  'data-hairlines': x => x.layer.elements === 1 && (x.layer.word === 'held' || x.layer.word === 'none'),
};
export const restLost = (atStart, atEnd) => { if (!atEnd) return []; const missing = restOf(atEnd).missing;
  return Object.keys(TRUE).filter(n => missing.includes(n) || (!!atStart && TRUE[n](atStart) && !TRUE[n](atEnd))); };
// The look before the reading was not at rest: the bound ran out. leaveOut: names another sentence has spoken for.
export function notAtRestSentence(where, look, boundMs, leaveOut = []) {
  // A look whose readout is unstated ended the wait at once: the bound did not run out on it, and the view is unstated.
  const is = look ? restOf(look) : null, names = is && !is.readoutUnstated ? is.missing.filter(n => !leaveOut.includes(n)) : [];
  return names.length ? 'the page was not at rest inside the ' + boundMs + ' ms it is waited for after the ready mark (provisional figure; ' + where + '): ' + saidOf(look, names) : null;
}
// The look after the reading: what is not at rest there, and what was true before it and is no longer. Where the look before
// was not at rest itself, the sentence does not say that it was.
export function lostRestSentence(where, atStart, atEnd) {
  const names = restLost(atStart, atEnd); if (!names.length) return null;
  return (atStart && restOf(atStart).atRest ? 'the page was at rest when the reading began and not when it ended (' : 'the page was not at rest when the reading ended (') + where + '): ' + saidOf(atEnd, names);
}
// The two looks of one wait, as a record holds them (`rest: {atStart, atEnd}`): the sentence that voids, or null. No look
// after the reading voids (lead, 11:05 AM MT: "no look after voids the view"), and so does a record that holds no look of the
// reader at all (11:17 AM MT: "the record with no rest key too"): what is not looked at is not known to have been at rest.
export function lookAfterSentence(where, rest) {
  if (!rest || !rest.atStart) return 'the record holds no look of the rest reader (' + where + '): whether the page was at rest when the reading began and when it ended is not known';
  if (!rest.atEnd) return 'the page was not looked at after the reading (' + where + '): whether it was at rest when the reading ended is not known';
  return lostRestSentence(where, rest.atStart, rest.atEnd);
}
// Unstated at the look before the reading: the layer had no word, or the readout is not one the judge reads by its words.
export function unstatedSentence(where, look) {
  const is = look ? restOf(look) : null, out = [];
  if (is?.unstated) out.push('the label layer\'s word is unstated (' + where + '): ' + is.unstated);
  if (is?.readoutUnstated) out.push('the readout\'s word is unstated (' + where + '): ' + is.readoutUnstated);
  return out.length ? out.join('; ') : null;
}
