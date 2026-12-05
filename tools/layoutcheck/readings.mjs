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
//             (still.census, still.ink, still.outline, still.readout, still.scrolled, as disk.mjs builds them).
//             saved(which, suffix) gives the bytes of a file the judge's own visits wrote for this tuple, checked against its
//             digest, or null when there is none: which is 'plain', 'still' or 'reduced', and suffix is the whole of the name
//             after the tuple's (plain '.census.json', '.png', '.probe.json'; still '.still.census.json', '.still.a1.png',
//             '.still.a2.png', '.still.a3.png', '.still.b.png' (text hidden), '.still.c.png' (text and canvases hidden),
//             '.still.readout.json'). decode in ink.mjs turns a picture's bytes into pixels.
//             visit is this reading's own record and read(suffix) gives its saved bytes, checked the same way.
//             'satisfied' and 'not-applicable' speak for the WHOLE clause (inventory.mjs); a part of a clause can only fail it
//             or leave it unproven. 'not-applicable' needs a basis found by basis.mjs.
//   fixtures  its pages, as fixtures/index.mjs writes them ({name, size, path, expect, says?}), served from fixtures/. For every
//             clause it owns: one page that must be judged satisfied or not applicable, and one that must be judged failed.
//
// THE LIST. To register a reading, add one line here and nothing else in this file.
export const readings = (await Promise.all([
  import('./acts.mjs'),
])).map(m => m.reading);

import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {fixtures} from './fixtures/index.mjs';
import {READING_NAME} from './reading-kit.mjs';
import {reducedVisit, stillVisit, visit} from './visit.mjs';

const RESULTS = ['satisfied', 'failed', 'unproven', 'not-applicable'], BANDS = ['wide', 'medium', 'sheets'], sha = b => createHash('sha256').update(b).digest('hex');
const refuse = why => { throw Error('reading refused: ' + why); };

// Held before a pass starts and by test. known: every 'limit/clause' of the inventory.
export function checkReadings(list, known, own = fixtures) {
  const names = new Set(), owned = new Map(), pages = new Set(own.map(f => f.name));
  for (const r of list) {
    if (!r || typeof r.name !== 'string' || !READING_NAME.test(r.name)) refuse('a name of lower-case letters and digits is needed, got ' + JSON.stringify(r?.name));
    if (names.has(r.name)) refuse('two readings are named ' + r.name); names.add(r.name);
    if (typeof r.judge !== 'function') refuse(r.name + ' has no judge');
    if (r.visit !== undefined && typeof r.visit !== 'function') refuse(r.name + ': visit is not a function');
    if (!Array.isArray(r.clauses) || !r.clauses.length) refuse(r.name + ' owns no clause');
    if (r.bands !== undefined && !(Array.isArray(r.bands) && r.bands.length && r.bands.every(b => BANDS.includes(b)))) refuse(r.name + ': bands are ' + BANDS.join(', '));
    for (const c of r.clauses) {
      if (!known.has(c)) refuse(r.name + ' names a clause the inventory does not hold: ' + c);
      if (owned.has(c)) refuse(c + ' is owned by ' + owned.get(c) + ' and by ' + r.name); owned.set(c, r.name);
    }
    const fx = r.fixtures;
    if (!Array.isArray(fx) || !fx.length) refuse(r.name + ' brings no fixture page');
    for (const f of fx) {
      if (!f || typeof f.name !== 'string' || typeof f.path !== 'string' || !f.path.startsWith('/') || !f.expect || typeof f.expect !== 'object') refuse(r.name + ': a fixture needs name, size, path and expect');
      if (pages.has(f.name)) refuse('two fixture pages are named ' + f.name); pages.add(f.name);
    }
    // A reading that cannot fail proves nothing, and one that cannot pass is no reading: each clause is bitten both ways.
    for (const c of r.clauses) { const id = c.split('/')[1], wants = fx.map(f => f.expect[id]);
      if (!wants.some(w => w === 'satisfied' || w === 'not-applicable')) refuse(r.name + ': no fixture page must be judged satisfied or not applicable for ' + c);
      if (!wants.includes('failed')) refuse(r.name + ': no fixture page must be judged failed for ' + c); }
  }
  return true;
}

// Every fixture page of a pass: the judge's own, then each reading's.
export const allFixtures = (list = readings) => [...fixtures, ...list.flatMap(r => r.fixtures)];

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

// What the readings say of one tuple, after judge.mjs has spoken (judged: its observations). Returns their observations only.
export async function judgeReadings({dir, record, tuple, config, configText, basis, census, still, judged}, list = readings) {
  const out = [], spoken = new Set(judged.map(o => o.limit + '/' + o.clause));
  for (const r of list) {
    if (r.bands && !r.bands.includes(tuple.band)) continue;
    const own = record.readings?.[r.name] ?? null, mine = new Set(r.clauses);
    const read = suffix => { const f = own?.files.find(x => x.name.endsWith(suffix)); if (!f) return null;
      const bytes = readFileSync(join(dir, f.name)); if (sha(bytes) !== f.sha256) throw Error('file changed after it was written: ' + f.name); return bytes; };
    const theirs = {plain: record, still: record.still, reduced: record.reduced}, stem = (record.id ?? tuple.id).replaceAll('/', '-');
    const saved = (which, suffix) => { if (!Object.hasOwn(theirs, which)) refuse(r.name + ': saved(which, suffix) takes plain, still or reduced, got ' + JSON.stringify(which));
      const f = theirs[which]?.files?.find(x => x.name === stem + suffix); if (!f) return null;
      const bytes = readFileSync(join(dir, f.name)); if (sha(bytes) !== f.sha256) throw Error('file changed after it was written: ' + f.name); return bytes; };
    const unproven = why => r.clauses.map(c => ({limit: c.split('/')[0], clause: c.split('/')[1], result: 'unproven', reason: why, facts: {reading: r.name}}));
    let got;
    if (!census) got = unproven('no census was saved, so the reading ' + r.name + ' was not made');
    else if (r.visit && !own) got = unproven('the visit of the reading ' + r.name + ' was not made');
    else if (own?.faults.length) got = unproven('the visit of the reading ' + r.name + ' had a fault: ' + own.faults.join('; '));
    else try { got = await r.judge({tuple, config, configText, basis, census, still, saved, visit: own, read}); }
      catch (e) { if (/^(file changed after it was written|reading refused): /.test(e?.message ?? '')) throw e; got = unproven('the reading ' + r.name + ' threw: ' + String(e?.message ?? e).split('\n')[0].slice(0, 200)); }
    if (!Array.isArray(got)) refuse(r.name + ': its judge did not return a list of observations');
    for (const o of got) {
      const id = o?.limit + '/' + o?.clause;
      if (!mine.has(id)) refuse(r.name + ' spoke for a clause it does not own: ' + id);
      if (spoken.has(id)) refuse(id + ' on ' + tuple.id + ' is spoken for by judge.mjs or by an earlier reading, and by ' + r.name + ': a clause has one owner');
      if (!RESULTS.includes(o.result)) refuse(r.name + ': a result is one of ' + RESULTS.join(', ') + ', got ' + JSON.stringify(o.result));
      if (typeof o.reason !== 'string' || !o.reason.trim()) refuse(r.name + ': an observation needs a reason in words (' + id + ')');
      if (o.result === 'not-applicable' && !o.basis) refuse(r.name + ': not applicable needs a basis found by basis.mjs (' + id + ')');
      out.push({limit: o.limit, clause: o.clause, result: o.result, reason: o.reason, facts: {...(o.facts ?? {}), reading: r.name}, ...(o.basis ? {basis: o.basis} : {})});
    }
    // Two observations of one clause from one reading would let one 'satisfied' settle what the other left open.
    const said = got.map(o => o.limit + '/' + o.clause);
    if (new Set(said).size !== said.length) refuse(r.name + ' spoke twice for one clause on ' + tuple.id);
    for (const id of said) spoken.add(id);
  }
  return out;
}
