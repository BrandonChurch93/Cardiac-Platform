// The one place where a reading that is not written inside judge.mjs is registered (lead, 5 December 2026, 1:33 AM MT: "Your
// seam is taken as you state it"). A reading is a file of its own beside this one. It owns whole clauses of the inventory,
// may make one visit of its own kind, judges from what that visit and the judge's three visits saved, and brings its own
// fixture pages. cli.mjs, disk.mjs and the live test call this file; they name no reading.
//
// A reading's file exports `reading`:
//   name      lower-case letters and digits; its files are <tuple>.<name>.<suffix>
//   clauses   the clauses it owns, each 'limit/clause' as inventory.mjs names them. A clause has one owner: judge.mjs or one
//             reading. On a tuple where judge.mjs speaks for a clause, a reading that speaks for it too stops the run.
//   bands     optional: the bands it judges ('wide', 'medium', 'sheets'); all three when left out
//   visit     optional: async (browser, at) => a visit's record (reading-kit.mjs, opened). It runs after the judge's three.
//   judge     ({tuple, config, configText, basis, census, still, saved, visit, read}) => observations, each
//             {limit, clause, result, reason, facts, basis?}. census and still are what the judge itself read back from disk
//             (still.census, still.ink, still.outline, still.cover, still.readout, still.scrolled, as disk.mjs builds them).
//             saved(which, suffix) gives the bytes of a file the judge's own visits wrote for this tuple, checked against its
//             digest, or null when there is none: which is 'plain', 'still' or 'reduced', and suffix is the whole of the name
//             after the tuple's (plain '.census.json', '.png', '.probe.json'; still '.still.census.json', '.still.a1.png',
//             '.still.a2.png', '.still.a3.png', '.still.b.png' (text hidden), '.still.c.png' (text and canvases hidden),
//             '.still.e.png' (text, canvases and marked elements hidden), '.still.d.png' (text and marked elements hidden),
//             '.still.readout.json'). decode in ink.mjs turns a picture's bytes into pixels.
//             visit is this reading's own record and read(suffix) gives its saved bytes, checked the same way.
//             'satisfied' and 'not-applicable' speak for the WHOLE clause (inventory.mjs); a part of a clause can only fail it
//             or leave it unproven. 'not-applicable' needs a basis found by basis.mjs.
//   fixtures  its pages, as fixtures/index.mjs writes them ({name, size, path, expect, says?}), served from fixtures/. For every
//             clause it owns: one page that must be judged satisfied or not applicable, and one that must be judged failed.
//
// A PART OF A CLAUSE. Where judge.mjs speaks for a clause and a reading holds one part of it (what a control measures after it
// is opened, say), the reading names the part instead of the clause:
//   parts     optional: [{clause: 'limit/clause', part: 'name'}], the name lower-case letters, digits and hyphens. A clause
//             named in any reading's parts is in no reading's clauses. Two readings may hold different parts of one clause; no
//             two hold the same part. A reading may have parts and no whole clause.
//   judge     also receives judged: what judge.mjs said of this tuple, a copy, to read. For a part it returns one observation
//             {limit, clause, part, result, reason, facts}: 'satisfied' (its part, whole), 'failed' or 'unproven', never
//             'not-applicable'. It may return none on a tuple where its part has nothing to say.
//   The seam writes no second observation of the clause. It folds the parts into judge.mjs's one (foldParts, below): failed
//   when judge.mjs or any part says failed, with every party's reason. Satisfied only when judge.mjs's own observation is
//   unproven and carries facts.open, a list of exactly the parts still open, which judge.mjs writes only when everything else
//   of the clause is proven, and every part listed came back satisfied. Unproven otherwise. Where judge.mjs is silent on the
//   clause a part can fail it and cannot pass it.
//   fixtures  for every part: one page on which the whole clause must be judged satisfied, and one on which it must be judged
//             failed with words held by `says` (the words of that part's own failure).
//
// A FIXTURE'S OWN TOKENS (lead, 5 December 2026, 2:11 and 2:29 AM MT). Where the real config holds no value for a thing a
// clause is measured against (a colour token that is null), a reading's fixture page may carry its own:
//   tokens    on a fixture entry of the reading's: {name: value}, values strings or finite numbers, fixed in the reading's own
//             file and named as the fixture's. They are never read from config/showcase.json and never written to it: the
//             config the reading is given is the real one, unchanged, and the tokens come beside it as fixtureTokens.
//   judge     receives fixtureTokens (a frozen copy) on that fixture page, and undefined everywhere else.
//   They bind to a fixture view only: tokens offered for any other view stop the run (exit 2) with the reason printed.
//   A fixture's result stands in the audit's selfTest rows, which name the tokens it carried; it never enters the product's
//   table or its counts. A clause that a page with tokens must pass needs a page of the same reading without tokens, under
//   the real config, that must read unproven: the fixture's token proves the reading, never the product.
//
// THE LIST. To register a reading, add one line here and nothing else in this file.
export const readings = (await Promise.all([
  import('./acts.mjs'),
  import('./sharp.mjs'),
])).map(m => m.reading);

import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fixtures} from './fixtures/index.mjs';
import {READING_NAME} from './reading-kit.mjs';
import {reducedVisit, stillVisit, visit} from './visit.mjs';
import {readingUnstated, readingVoid, unstatedWhere} from './tree.mjs';

const RESULTS = ['satisfied', 'failed', 'unproven', 'not-applicable'], PART_RESULTS = ['satisfied', 'failed', 'unproven'], PART_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/, BANDS = ['wide', 'medium', 'sheets'], sha = b => createHash('sha256').update(b).digest('hex');
const refuse = why => { throw Error('reading refused: ' + why); };
const tokensOk = t => !!t && typeof t === 'object' && !Array.isArray(t) && Object.keys(t).length > 0 && Object.values(t).every(v => typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v)));
// A fixture view is one the self-test made of a fixture page: its id begins 'fixture/' and its screen is the fixtures' own.
export function holdTokens(tuple, fixtureTokens) {
  if (fixtureTokens === undefined) return;
  if (!isFixtureView(tuple)) refuse('a fixture\'s own tokens (' + Object.keys(fixtureTokens ?? {}).join(', ') + ') were offered for ' + tuple?.id + ', which is not a fixture view: they bind to a fixture page only');
  if (!tokensOk(fixtureTokens)) refuse('the tokens offered for ' + tuple.id + ' are not {name: value} with string or number values');
}
export const isFixtureView = tuple => typeof tuple?.id === 'string' && tuple.id.startsWith('fixture/') && tuple.screen === 'FX-1';

// Held before a pass starts and by test. known: every 'limit/clause' of the inventory.
export function checkReadings(list, known, own = fixtures) {
  const names = new Set(), owned = new Map(), parted = new Map(), pages = new Set(own.map(f => f.name));
  for (const f of own) if (f.tokens !== undefined) refuse('the judge\'s own fixture ' + f.name + ' carries tokens: judge.mjs is given the config and nothing beside it');
  for (const r of list) {
    if (!r || typeof r.name !== 'string' || !READING_NAME.test(r.name)) refuse('a name of lower-case letters and digits is needed, got ' + JSON.stringify(r?.name));
    if (names.has(r.name)) refuse('two readings are named ' + r.name); names.add(r.name);
    if (typeof r.judge !== 'function') refuse(r.name + ' has no judge');
    if (r.visit !== undefined && typeof r.visit !== 'function') refuse(r.name + ': visit is not a function');
    if (r.parts !== undefined && !(Array.isArray(r.parts) && r.parts.length)) refuse(r.name + ': parts is a list of {clause, part} with one entry at least');
    if (!Array.isArray(r.clauses) || (!r.clauses.length && !r.parts)) refuse(r.name + ' owns no clause');
    if (r.bands !== undefined && !(Array.isArray(r.bands) && r.bands.length && r.bands.every(b => BANDS.includes(b)))) refuse(r.name + ': bands are ' + BANDS.join(', '));
    for (const c of r.clauses) {
      if (!known.has(c)) refuse(r.name + ' names a clause the inventory does not hold: ' + c);
      if (owned.has(c)) refuse(c + ' is owned by ' + owned.get(c) + ' and by ' + r.name); owned.set(c, r.name);
    }
    for (const x of r.parts ?? []) {
      if (!x || typeof x.clause !== 'string' || typeof x.part !== 'string' || !PART_NAME.test(x.part)) refuse(r.name + ': a part is {clause, part}, the part\'s name lower-case letters, digits and hyphens, got ' + JSON.stringify(x));
      if (!known.has(x.clause)) refuse(r.name + ' names a part of a clause the inventory does not hold: ' + x.clause);
      const key = x.clause + ' part ' + x.part;
      if (parted.has(key)) refuse(key + ' is held by ' + parted.get(key) + ' and by ' + r.name); parted.set(key, r.name);
    }
    const fx = r.fixtures;
    if (!Array.isArray(fx) || !fx.length) refuse(r.name + ' brings no fixture page');
    for (const f of fx) {
      if (!f || typeof f.name !== 'string' || typeof f.path !== 'string' || !f.path.startsWith('/') || !f.expect || typeof f.expect !== 'object') refuse(r.name + ': a fixture needs name, size, path and expect');
      if (pages.has(f.name)) refuse('two fixture pages are named ' + f.name); pages.add(f.name);
      if (f.tokens !== undefined && !tokensOk(f.tokens)) refuse(r.name + ': the tokens of the fixture ' + f.name + ' are {name: value}, one at least, each value a string or a finite number');
    }
    // A fixture's own token proves the reading, never the product: what passes with it must read unproven without it.
    for (const f of fx.filter(f => f.tokens)) for (const [id, want] of Object.entries(f.expect)) {
      if (want !== 'satisfied' && want !== 'not-applicable') continue;
      if (!fx.some(g => !g.tokens && g.expect[id] === 'unproven')) refuse(r.name + ': ' + id + ' must be judged ' + want + ' on ' + f.name + ' with the fixture\'s own tokens, and no page of its own without tokens must be judged unproven for it');
    }
    // A reading that cannot fail proves nothing, and one that cannot pass is no reading: each clause is bitten both ways.
    for (const c of r.clauses) { const id = c.split('/')[1], wants = fx.map(f => f.expect[id]);
      if (!wants.some(w => w === 'satisfied' || w === 'not-applicable')) refuse(r.name + ': no fixture page must be judged satisfied or not applicable for ' + c);
      if (!wants.includes('failed')) refuse(r.name + ': no fixture page must be judged failed for ' + c); }
    // A part is bitten both ways too: the whole clause passed on one page, and failed on another with words the page holds it to.
    for (const x of r.parts ?? []) { const id = x.clause.split('/')[1];
      if (!fx.some(f => f.expect[id] === 'satisfied')) refuse(r.name + ': no fixture page must be judged satisfied for ' + x.clause + ', of which it holds the part ' + x.part);
      if (!fx.some(f => f.expect[id] === 'failed' && typeof f.says?.[id] === 'string' && f.says[id].trim())) refuse(r.name + ': no fixture page must be judged failed for ' + x.clause + ' with words held by says, for its part ' + x.part); }
  }
  // A clause is whole in one reading's hands or in parts beside judge.mjs, never both.
  for (const key of parted.keys()) { const c = key.split(' part ')[0]; if (owned.has(c)) refuse(c + ' is owned whole by ' + owned.get(c) + ' and held in part by ' + parted.get(key)); }
  return true;
}

// Every fixture page of a pass: the judge's own, then each reading's.
export const allFixtures = (list = readings) => [...fixtures, ...list.flatMap(r => r.fixtures)];
// THE PARTS OF THE LIVE FIXTURE TEST (lead, 5 December 2026, 9:36 AM MT: "SPLIT it; the limit is not raised ... The seam is one
// the table already has ... The parts take their pages from the table, never from a list typed a second time"). The file of the live tests
// judges every fixture page in a real browser, one test for each part, each under the one limit the single test had. The seams
// are the table's own: its `size` key (the judge's pages at the wide size, and at every other size: a filter and its
// complement, so a page of the judge's is in one of the two whatever its size is), and the seam allFixtures has had from the
// start, between the judge's pages and each registered reading's (a part for each reading, which is that reading's own list).
// Pages a reading registers so arrive here through the list of readings and nowhere else. The parts tests hold, without a
// browser, that the parts together are exactly allFixtures(): none missing, none twice, each the table's own row.
// A pass's self-test (cli.mjs) is not split: it walks allFixtures() in one browser and has no such limit.
const atWide = f => f.size === 'wide';
export const fixtureParts = (list = readings) => [
  {name: 'the judge\'s own pages at the wide size', pages: fixtures.filter(atWide)},
  {name: 'the judge\'s own pages at every other size', pages: fixtures.filter(f => !atWide(f))},
  ...list.map(r => ({name: 'the pages of the registered reading ' + r.name, pages: r.fixtures}))];
// WHICH READINGS A FIXTURE PAGE NAMES (lead, 5 December 2026, 2:29 AM MT). In the self-test a reading is asked (its visit made
// and its judge called) only on the fixture pages that name it: its own pages, and any page whose `expect` or `says` names a
// clause it owns or holds a part of. Every other fixture page goes by without it, and the clauses it owns have no observation
// there. On the product's screens nothing changes: every registered reading is asked on every view, and a narrowed list offered
// for a view that is not a fixture view stops the run.
export const readingsFor = (f, list = readings) => list.filter(r => r.fixtures.some(g => g === f || g.name === f.name) ||
  [...Object.keys(f.expect ?? {}), ...Object.keys(f.says ?? {})].some(id => [...r.clauses, ...(r.parts ?? []).map(x => x.clause)].some(c => c.split('/')[1] === id)));
export function holdAsked(tuple, asked) {
  if (asked === undefined) return;
  if (!isFixtureView(tuple)) refuse('the readings asked were narrowed for ' + tuple?.id + ', which is not a fixture view: on a screen every registered reading is asked');
  if (!Array.isArray(asked) || asked.some(r => !readings.includes(r))) refuse('the readings asked on ' + tuple.id + ' are not all of the registered list');
}

// What a reading's visit is handed on a screen of the product: the judge's own {origin, path, code, viewport, id, dir}, and the
// jobs figure of the pass (lead, 5 December 2026, 9:44 PM MT: "the jobs figure is not in it. Hand it in"), which a reading
// whose result depends on how many views were open at once prints in its reason. On the judge's own pages cli.mjs hands 1.
export function viewHanded({origin, tuple, dir, jobs}) {
  if (!Number.isInteger(jobs) || jobs < 1) refuse('the jobs figure handed to a reading is a whole number, 1 or more: ' + JSON.stringify(jobs ?? null));
  return {origin, path: tuple.path, code: tuple.screen, viewport: tuple, id: tuple.id, dir, jobs};
}
// The visits of one tuple: the judge's three, as before, then each reading's own. A reading's visit that throws is a visit with a fault.
export async function visitAll(browser, at, list = readings) {
  const record = await visit(browser, at); record.still = await stillVisit(browser, at); record.reduced = await reducedVisit(browser, at);
  for (const r of list) { if (!r.visit) continue;
    const started = new Date().toISOString(); let x;
    try { x = await r.visit(browser, at); } catch (e) { x = {started, ended: new Date().toISOString(), load: {address: at.origin + at.path}, files: [], faults: ['the visit threw: ' + String(e.message ?? e).split('\n')[0].slice(0, 300)]}; }
    if (!x || !Array.isArray(x.files) || !Array.isArray(x.faults) || !x.load) refuse(r.name + ': its visit did not return a record with load, files and faults');
    const prefix = at.id.replaceAll('/', '-') + '.' + r.name + '.';
    for (const f of x.files) if (typeof f?.name !== 'string' || !f.name.startsWith(prefix) || typeof f.sha256 !== 'string' || !Number.isInteger(f.bytes)) refuse(r.name + ': a file of its visit is not named ' + prefix + '..., or lacks its bytes or digest: ' + JSON.stringify(f?.name));
    (record.readings ??= {})[r.name] = x;
  }
  return record;
}

// What the readings say of one tuple, after judge.mjs has spoken (judged: its observations). Returns their observations only:
// those of whole clauses as they stand, and those of parts (each with `part`), which foldParts then folds into judge.mjs's.
export async function judgeReadings({dir, record, tuple, config, configText, basis, census, still, judged, fixtureTokens}, list = readings) {
  // A fixture's own tokens bind to a fixture view. Offered for any other view they stop the run, whether or not a reading is registered.
  holdTokens(tuple, fixtureTokens);
  const out = [], spoken = new Set(judged.map(o => o.limit + '/' + o.clause)), theirWord = JSON.stringify(judged);
  for (const r of list) {
    if (r.bands && !r.bands.includes(tuple.band)) continue;
    const own = record.readings?.[r.name] ?? null, mine = new Set(r.clauses), myParts = new Set((r.parts ?? []).map(x => x.clause + ' part ' + x.part));
    const read = suffix => { const hits = own?.files.filter(x => x.name.endsWith(suffix)) ?? [], f = hits[0]; if (!f) return null;
      if (hits.length > 1) refuse(r.name + ': ' + hits.length + ' files of its visit end with ' + suffix + ' (' + hits.map(x => x.name).join(', ') + '): ask by an ending one file has');
      const bytes = readFileSync(join(dir, f.name)); if (sha(bytes) !== f.sha256) throw Error('file changed after it was written: ' + f.name); return bytes; };
    const theirs = {plain: record, still: record.still, reduced: record.reduced}, stem = (record.id ?? tuple.id).replaceAll('/', '-');
    const saved = (which, suffix) => { if (!Object.hasOwn(theirs, which)) refuse(r.name + ': saved(which, suffix) takes plain, still or reduced, got ' + JSON.stringify(which));
      const f = theirs[which]?.files?.find(x => x.name === stem + suffix); if (!f) return null;
      const bytes = readFileSync(join(dir, f.name)); if (sha(bytes) !== f.sha256) throw Error('file changed after it was written: ' + f.name); return bytes; };
    // The seam's own unproven speaks only where the reading is the one to speak: a clause judge.mjs (or an earlier reading) spoke for on this tuple is left to it.
    const unproven = why => [...r.clauses.filter(c => !spoken.has(c)).map(c => ({limit: c.split('/')[0], clause: c.split('/')[1], result: 'unproven', reason: why, facts: {reading: r.name}})),
      ...(r.parts ?? []).map(x => ({limit: x.clause.split('/')[0], clause: x.clause.split('/')[1], part: x.part, result: 'unproven', reason: why, facts: {reading: r.name}}))];
    let got, asked = false;
    if (!census) got = unproven('no census was saved, so the reading ' + r.name + ' was not made');
    else if (r.visit && !own) got = unproven('the visit of the reading ' + r.name + ' was not made');
    else if (own?.faults.length) got = unproven('the visit of the reading ' + r.name + ' had a fault: ' + own.faults.join('; '));
    else try { asked = true; got = await r.judge({tuple, config, configText, basis, census, still, saved, visit: own, read, judged: JSON.parse(theirWord), ...(fixtureTokens ? {fixtureTokens: Object.freeze({...fixtureTokens})} : {})}); }
      catch (e) { if (/^(file changed after it was written|reading refused): /.test(e?.message ?? '')) throw e; got = unproven('the reading ' + r.name + ' threw: ' + String(e?.message ?? e).split('\n')[0].slice(0, 200)); }
    if (!Array.isArray(got)) refuse(r.name + ': its judge did not return a list of observations');
    // THE WATCH ROUND ITS WORK (tree.mjs, readingVoid). Where this reading's own visit is void (a wait that ran out before the
    // reading or after one of its acts, a counted change outside every act, the document replaced outside them), every clause
    // and part it spoke for reads unproven with the sentence, and what it said is kept beside it. It touches no other reading
    // and nothing judge.mjs said. A void visit proves nothing (lead, 6 December 2026, 5:29 AM, 5:36 AM and 6:22 AM MT; ACTS.md,
    // ruling 61): what the reading said is unproven whatever it said, not applicable too, since a reading says that from what
    // its visit showed. The judge's own keep for its own visits (tree.mjs, applyVoid and applyUnstated) is not changed here.
    // UNSTATED (tree.mjs, readingUnstated; lead, 5 December 2026, 9:51 AM MT). Where the label layer had no word at a look before
    // this reading read, its clauses and parts read unproven with that sentence: not void, and not a pass. A void speaks first.
    const v = asked && own ? readingVoid(own) : null, u = asked && own ? readingUnstated(own) : null;
    const held = o => (!v && !u) ? o
      : v ? {...o, result: 'unproven', reason: v.sentence + '. No reading is taken again yet, so the clause is unproven. The voided reading said ' + o.result + ': ' + o.reason, facts: {...o.facts, voided: {by: v.voids.map(x => x.sentence), said: o.result}, ...(u ? {unstated: {by: u.unstated.map(x => x.sentence), said: o.result}} : {})}}
      : {...o, result: 'unproven', reason: u.sentence + '. A reading begins only at rest, and rest is not known ' + unstatedWhere(u.unstated.map(x => x.sentence)) + ', so the clause is unproven. The reading said ' + o.result + ': ' + o.reason, facts: {...o.facts, unstated: {by: u.unstated.map(x => x.sentence), said: o.result}}};
    for (const o of got) {
      const id = o?.limit + '/' + o?.clause;
      if (o?.part !== undefined) {
        if (!myParts.has(id + ' part ' + o.part)) refuse(r.name + ' spoke for a part it does not hold: ' + id + ' part ' + JSON.stringify(o.part));
        if (!PART_RESULTS.includes(o.result)) refuse(r.name + ': a part is ' + PART_RESULTS.join(', ') + ', got ' + JSON.stringify(o.result) + ' (' + id + ' part ' + o.part + ')');
        if (typeof o.reason !== 'string' || !o.reason.trim()) refuse(r.name + ': an observation needs a reason in words (' + id + ' part ' + o.part + ')');
        out.push(held({limit: o.limit, clause: o.clause, part: o.part, result: o.result, reason: o.reason, facts: {...(o.facts ?? {}), reading: r.name}}));
        continue;
      }
      if (!mine.has(id)) refuse(r.name + ' spoke for a clause it does not own: ' + id);
      if (spoken.has(id)) refuse(id + ' on ' + tuple.id + ' is spoken for by judge.mjs or by an earlier reading, and by ' + r.name + ': a clause has one owner');
      if (!RESULTS.includes(o.result)) refuse(r.name + ': a result is one of ' + RESULTS.join(', ') + ', got ' + JSON.stringify(o.result));
      if (typeof o.reason !== 'string' || !o.reason.trim()) refuse(r.name + ': an observation needs a reason in words (' + id + ')');
      if (o.result === 'not-applicable' && !o.basis) refuse(r.name + ': not applicable needs a basis found by basis.mjs (' + id + ')');
      out.push(held({limit: o.limit, clause: o.clause, result: o.result, reason: o.reason, facts: {...(o.facts ?? {}), reading: r.name}, ...(o.basis ? {basis: o.basis} : {})}));
    }
    // Two observations of one clause from one reading would let one 'satisfied' settle what the other left open.
    const said = got.filter(o => o.part === undefined).map(o => o.limit + '/' + o.clause), partsSaid = got.filter(o => o.part !== undefined).map(o => o.limit + '/' + o.clause + ' part ' + o.part);
    if (new Set(said).size !== said.length) refuse(r.name + ' spoke twice for one clause on ' + tuple.id);
    if (new Set(partsSaid).size !== partsSaid.length) refuse(r.name + ' spoke twice for one part on ' + tuple.id);
    for (const id of said) spoken.add(id);
  }
  return out;
}

// One observation a clause: the parts the readings returned (those of `more` with `part`) are folded into what judge.mjs said
// (`judged`), and the readings' whole clauses follow as they are. A clause no part touches is left exactly as it was.
//   failed      judge.mjs or any part says failed: every party's reason is given.
//   satisfied   judge.mjs said one thing of the clause, unproven, with facts.open a list of exactly the parts still open, and
//               every part listed came back satisfied, and no part came back that is not listed.
//   unproven    everything else: a part open or not returned, a part judge.mjs did not name, judge.mjs silent, or judge.mjs
//               saying satisfied or not applicable of a clause while a part of it came back (it cannot have seen that part).
export function foldParts(judged, more) {
  const parts = more.filter(o => o.part !== undefined), whole = more.filter(o => o.part === undefined);
  if (!parts.length) return [...judged, ...whole];
  const by = new Map(); for (const o of parts) { const id = o.limit + '/' + o.clause; by.set(id, [...(by.get(id) ?? []), o]); }
  const out = [], done = new Set();
  const fold = (id, theirs) => {
    const mine = by.get(id), [limit, clause] = id.split('/'), named = o => 'part ' + o.part + ' (reading ' + o.facts.reading + '): ' + o.reason;
    const facts = {parts: mine.map(o => ({part: o.part, reading: o.facts.reading, result: o.result, reason: o.reason, facts: o.facts})),
      judge: theirs.map(o => ({result: o.result, reason: o.reason, facts: o.facts, ...(o.basis ? {basis: o.basis} : {})}))};
    const failed = [...theirs.filter(o => o.result === 'failed').map(o => o.reason), ...mine.filter(o => o.result === 'failed').map(named)];
    if (failed.length) return {limit, clause, result: 'failed', reason: failed.join('; '), facts};
    const one = theirs.length === 1 ? theirs[0] : null, open = one?.result === 'unproven' && Array.isArray(one.facts?.open) ? one.facts.open : null;
    if (open && open.length && mine.length === open.length && open.every(p => mine.some(o => o.part === p && o.result === 'satisfied')))
      return {limit, clause, result: 'satisfied', reason: one.reason + '; ' + mine.map(named).join('; '), facts};
    const why = !theirs.length ? 'judge.mjs says nothing of this clause here, and a part cannot pass it'
      : !open ? (one ? 'judge.mjs says ' + one.result + ' of this clause and names no part open (' + one.reason + ')' : 'judge.mjs says ' + theirs.length + ' things of this clause')
      : [...open.filter(p => !mine.some(o => o.part === p)).map(p => 'part ' + p + ' was not returned'), ...mine.filter(o => !open.includes(o.part)).map(o => 'part ' + o.part + ' is not one judge.mjs names open'),
        ...(open.length ? [] : ['judge.mjs names no part open']), one.reason].join('; ');
    return {limit, clause, result: 'unproven', reason: why + '; ' + mine.map(named).join('; '), facts};
  };
  for (const o of judged) { const id = o.limit + '/' + o.clause;
    if (!by.has(id)) { out.push(o); continue; }
    if (done.has(id)) continue; done.add(id);
    out.push(fold(id, judged.filter(x => x.limit + '/' + x.clause === id))); }
  for (const id of by.keys()) if (!done.has(id)) out.push(fold(id, []));
  return [...out, ...whole];
}
