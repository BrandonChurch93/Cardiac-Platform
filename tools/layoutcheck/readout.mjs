// The scene's readout carries a version. The judge reads the keys of the versions listed here and of no other.
//
// Lead (5 December 2026, 3:48 AM MT): "The judge stops with "cannot judge" (your code for a refusal) on a readout version it
// does not know; 1 today". And at 4:09 AM MT: "exit 2, no verdict, no audit taken as one. A page with no readout is not
// refused; print "no readout" in that view's record." A version is added to this list only after the scene that says it is
// built, its measured id has come from the lead, and its keys have been read. Pure: no browser, no file.
export const READOUT_VERSIONS = [1, 2];
//
// VERSION 2 (lead, 5 December 2026, 4:42 AM MT: "the judge knows versions 1 and 2"; the scene's id 56343de, measured by the
// lead; its keys read in src/core/scene-readout.ts at that id). By that file "VERSION 2 keeps every key of version 1 with its
// meaning, and adds"; by the scene builder's reading (STATED, his) no key went and none was renamed, and what changed
// meaning is route.screen, route.section, route.heartState, route.renderedState and light. The judge takes none of those five:
// they are not on the list below, so they never leave the page. The read throws a TypeError for an argument that is not an
// object, or an object with any key but `visible`; the judge calls it with no argument (readout.test.mjs holds that).
//
// THE KEYS THE JUDGE TAKES, one list. Nothing else of the readout reaches a record, so nothing else can be judged on.
//   held    - the held visit copies these six whole, before the first still picture and after the last. The two copies are
//             kept in the audit and compared as text: a difference in any part of them reads "the scene readout changed
//             between the first and the last still picture". Under version 2 the copies hold the new keys inside these six
//             (frame.settled, frame.atRest, heart.depthNear, heart.depthFar, heart.sizeMm, camera.depthOfField,
//             floor.screenBox); they are compared with the rest and no clause reads one of them by name.
//   beat    - the beating check reads these beside each of its pictures (frame whole, as a kept fact).
//   decides - the only keys a clause reads by name: the guard here (version), the beating check and the stage clause
//             (frame.frozen, frame.timeMs, heart.outline).
//   settles - the wait on frame.settled before a reading asks these (tree.mjs, settledWait), and they are asked once more when
//             the reading begins. frame.atRest is printed beside frame.settled in the view's line and decides nothing (lead,
//             5 December 2026, 6:04 AM MT).
//   acts    - what a reading that acts on the page may ask inside its own visit, after a key or a press (lead, 5 December
//             2026, 6:06 AM MT: "READOUT_TAKES gets the entry "acts" naming exactly these keys: version, frame.frozen,
//             frame.atRest, heart.outline"). That reading's file (acts.mjs, the action author's) is the one caller of the
//             readout outside the judge's own files; it calls once, with no argument, and hands the answer whole to takeActs
//             below. Any other caller, and any key outside this entry, fails readout.test.mjs.
export const READOUT_TAKES = Object.freeze({
  held: Object.freeze(['version', 'frame', 'heart', 'camera', 'floor', 'canvas']),
  beat: Object.freeze(['version', 'frame', 'heart.outline']),
  decides: Object.freeze(['version', 'frame.frozen', 'frame.timeMs', 'heart.outline']),
  // The wait on frame.settled before a reading (tree.mjs, settledWait; lead, 5 December 2026, 4:38 AM MT). Version 2's words.
  settles: Object.freeze(['version', 'frame.settled', 'frame.atRest', 'tissue.reason']),
  acts: Object.freeze(['version', 'frame.frozen', 'frame.atRest', 'heart.outline']),
});

// The takers. Each runs inside the page (visit.mjs sends its text there), so each stands alone: no name from this file.
// A part the readout does not give is null, never left out.
export function takeHeld(q, keys) { const out = {}; for (const k of keys) out[k] = (q && q[k]) ?? null; return out; }
export function takeBeat(q) { return {version: (q && q.version) ?? null, frame: (q && q.frame) ?? null, outline: (q && q.heart && q.heart.outline) || null}; }
// settled and atRest: true or false as the readout says them; null where the readout has no such word (version 1, or a word that is neither).
export function takeSettled(q) { const f = q && q.frame, t = q && q.tissue, word = v => typeof v === 'boolean' ? v : null;
  return {version: (q && q.version) ?? null, settled: word(f && f.settled), atRest: word(f && f.atRest), reason: (t && t.reason) ?? null}; }
// For a reading that acts (READOUT_TAKES.acts). frozen and atRest: true or false as the readout says them, null where it has no
// such word (version 1 has no frame.atRest). outline: heart.outline as it came, or null.
export function takeActs(q) { const f = q && q.frame, word = v => typeof v === 'boolean' ? v : null;
  return {version: (q && q.version) ?? null, frozen: word(f && f.frozen), atRest: word(f && f.atRest), outline: (q && q.heart && q.heart.outline) || null}; }
// One expression for the browser: a page function called with takers (sent as their own text) and plain values.
export const inPage = (fn, ...args) => '(' + fn.toString() + ')(' + args.map(a => typeof a === 'function' ? a.toString() : JSON.stringify(a)).join(', ') + ')';

const word = v => v === null ? 'no version' : 'version ' + (typeof v === 'number' ? v : JSON.stringify(v));

// What one visit records of the readout, from every answer it had when it asked (visit.mjs): null where the heart's element
// had no readout, {error} where the readout threw, else what it returned. A readout that returns no version says "no version".
export function readoutSaid(answers) {
  const got = answers.filter(a => a && !a.error), versions = [];
  for (const a of got) { const v = a.version ?? null; if (!versions.some(x => x === v)) versions.push(v); }
  const readout = !answers.length ? 'not asked' : got.length ? versions.map(word).join(', ') : answers.some(a => a && a.error) ? 'the readout threw' : 'no readout';
  return {readout, readoutVersions: versions};
}

// The refusal for one view, or null. Every visit of the view is asked: the judge's three and each registered reading's own.
export function readoutRefusal(record, view) {
  const visits = [record, record.still, record.reduced, ...Object.values(record.readings ?? {})];
  for (const v of visits) for (const version of v?.load?.readoutVersions ?? [])
    if (!READOUT_VERSIONS.includes(version)) return "cannot judge: the scene's readout on " + view + ' says ' + word(version) + '; this judge knows ' + READOUT_VERSIONS.join(', ');
  return null;
}
