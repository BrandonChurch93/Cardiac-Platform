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
// object, or an object with any key but `visible`; the judge calls it with no argument (the readout tests hold that).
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
//   settles - the rest reader asks these (rest.mjs): in its wait before a reading, in its one look when the reading begins and
//             in the same look when it has ended. frame.settled and frame.atRest both decide there (lead, 5 December 2026,
//             9:51 AM MT, which supersedes the 6:04 AM word that frame.atRest decides nothing).
//   acts    - what a reading that acts on the page may ask inside its own visit, after a key or a press (lead, 5 December
//             2026, 6:06 AM MT: "READOUT_TAKES gets the entry "acts" naming exactly these keys: version, frame.frozen,
//             frame.atRest, heart.outline"). That reading's file (acts.mjs, the action author's) is the one caller of the
//             readout outside the judge's own files; it calls once, with no argument, and hands the answer whole to takeActs
//             below. Any other caller, and any key outside this entry, fails the readout tests.
export const READOUT_TAKES = Object.freeze({
  held: Object.freeze(['version', 'frame', 'heart', 'camera', 'floor', 'canvas']),
  beat: Object.freeze(['version', 'frame', 'heart.outline']),
  decides: Object.freeze(['version', 'frame.frozen', 'frame.timeMs', 'heart.outline']),
  // The wait before a reading (rest.mjs, restWait; lead, 5 December 2026, 4:38 and 9:51 AM MT). Version 2's words.
  settles: Object.freeze(['version', 'frame.settled', 'frame.atRest', 'tissue.reason']),
  acts: Object.freeze(['version', 'frame.frozen', 'frame.atRest', 'heart.outline']),
  // The level and the frame-rate fallback (below, THE LEVEL): of quality.log its length alone leaves the page.
  level: Object.freeze(['canvas.pixelRatio', 'quality.log', 'quality.held']),
});

// THE LEVEL (lead, 5 December 2026, 8:11 AM MT: "the address the judge opens is the screen's address with its level named, and
// the audit says so in words. The word: `tier`, taken only where its value is the name of the level the page runs (today
// 'balanced'). On such a page the fallback takes no step. The readout: one new key, quality.held, true where the address named
// the level"; and "The plain and reduced addresses carry tier=balanced. The judge refuses a visit whose readout does not state
// quality.held true, as the version guard refuses. It saves canvas.pixelRatio and the length of quality.log at the start and
// end of every reading; a reading with a step inside it is void and named so"). The word and the key are the scene builder's
// (STATED, his, 8:14 AM MT). The held visit's address names no level: it is the still address, as it was.
export const LEVEL = Object.freeze({word: 'tier', value: 'balanced'});
export const levelSays = 'the plain and reduced visits open the screen\'s address with its level named, ' + LEVEL.word + '=' + LEVEL.value
  + '; the held visit names none; a visit that names it is refused unless the readout says quality.held true';
// The address with the level named. An address that already holds the word, with any value, is left as it is.
// A FREE FIRST LOAD (lead, 5 December 2026, 9:44 PM MT; reading-kit.mjs, firstAddress). The first load of a reading that declares
// one names no level, and its record says so in these words, which the audit prints beside the address as it was opened.
export const FREE_FIRST_LOAD_SAYS = 'no level was named in this address, by the reading\'s declaration of a free first load';
export const levelPath = path => new RegExp('[?&]' + LEVEL.word + '=').test(path) ? path : path + (path.includes('?') ? '&' : '?') + LEVEL.word + '=' + LEVEL.value;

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
// For the level (READOUT_TAKES.level): canvas.pixelRatio where it is a number, how many entries quality.log has where it is a
// list, quality.held where it is true or false; null for each that is not of its kind. The log's entries stay in the page.
export function takeLevel(q) { const c = q && q.canvas, y = q && q.quality;
  return {pixelRatio: c && typeof c.pixelRatio === 'number' ? c.pixelRatio : null, logLength: y && Array.isArray(y.log) ? y.log.length : null, held: y && typeof y.held === 'boolean' ? y.held : null}; }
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

// What one look at the level says against the guard, or null: asked only where the page's own address named the level when
// it was looked at, and not of a page with no readout (such a page is not refused, as ever).
// The words begin with the address the page stood at when it was looked at (lead, 5 December 2026, 8:36 AM MT: "The refusal's
// line names the key and the address it visited").
const LOOKS = [['atStart', 'when the reading began'], ['atEnd', 'when the reading ended']];
function notHeld(fallback) {
  for (const [key, when] of LOOKS) { const a = fallback?.[key];
    if (!a || !a.named || a.readout === 'no readout' || a.held === true) continue;
    return (typeof a.path === 'string' ? ' at ' + a.path : '') + ', ' + when + ': ' + (a.readout === 'the readout threw' ? 'the readout threw' : a.held === false ? 'it says false' : 'it has no such word'); }
  return null;
}

// The refusal for one view, or null. Every visit of the view is asked: the judge's three and each registered reading's own.
// The version first; then the level (above): each document a visit read on, at both of its looks.
export function readoutRefusal(record, view) {
  const visits = [record, record.still, record.reduced, ...Object.values(record.readings ?? {})];
  for (const v of visits) for (const version of v?.load?.readoutVersions ?? [])
    if (!READOUT_VERSIONS.includes(version)) return "cannot judge: the scene's readout on " + view + ' says ' + word(version) + '; this judge knows ' + READOUT_VERSIONS.join(', ');
  const documents = [['plain visit', record], ['held visit', record.still], ['reduced visit', record.reduced]].map(([who, v]) => [who, v?.load?.tree?.fallback]);
  for (const [name, x] of Object.entries(record.readings ?? {})) { const who = 'the visit of the reading ' + name;
    documents.push([who + ', the first load', x?.load?.tree?.fallback]);
    for (const s of x?.load?.tree?.work?.steps ?? []) if (s.fallback) documents.push([who + ', ' + (s.kind === 'load' ? s.what : 'the document after the act ' + s.name), s.fallback]); }
  for (const [who, fallback] of documents) { const said = notHeld(fallback);
    if (said) return "cannot judge: the scene's readout on " + view + ' does not say quality.held true at an address that names the level (' + LEVEL.word + '=' + LEVEL.value + '), ' + who + said; }
  return null;
}
