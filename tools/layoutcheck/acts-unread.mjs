// The views of a pass on which the reading "acts" could not read the glass half of
// light/pointer-light-on-tissue-and-nearest-glass: the tissue lit and followed the pointer, and no panel was open, so there was no
// edge of glass to light. Such a view reads unproven. The lead rules on "not applicable" only with this list before him
// (ACTS.md, ruling 26).
//
//   node tools/layoutcheck/acts-unread.mjs <the pass's audit.json>
//
// After that list it prints the views that hold a point not on top, by place (ACTS.md, ruling 41; below).
// It reads the audit and prints; it writes nothing. The pass itself prints its own lines (cli.mjs), which are not this reading's
// to change, so the list is one command on the audit the pass has just written.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

export const CLAUSE = 'pointer-light-on-tissue-and-nearest-glass';
// audit: the parsed audit.json of a pass (cells[]: {screen, size, width, height, limit, observations[]}).
export function glassHalfUnread(audit) {
  const out = [];
  for (const c of audit?.cells ?? []) { if (c.limit !== 'light') continue;
    for (const o of c.observations ?? []) if (o.clause === CLAUSE && o.facts?.reading === 'acts' && o.facts.glassHalfNotRead === true)
      out.push({view: c.screen + '/' + c.size, width: c.width ?? null, height: c.height ?? null, result: o.result, address: o.address ?? null}); }
  return out;
}
// How many views the reading spoke of for that clause at all, so that an empty list is not read as "none" where nothing was asked.
export const spokenOf = audit => (audit?.cells ?? []).filter(c => c.limit === 'light').flatMap(c => c.observations ?? []).filter(o => o.clause === CLAUSE && o.facts?.reading === 'acts').length;
export function lines(audit) {
  const rows = glassHalfUnread(audit), spoken = spokenOf(audit);
  return ['Glass half not read (no panel open): ' + rows.length + ' of the ' + spoken + ' views the reading acts spoke of for light/' + CLAUSE + '.',
    ...rows.map(r => '  ' + r.view + (r.width ? ' (' + r.width + ' x ' + r.height + ')' : '') + ' ' + r.result + (r.address ? ' ' + r.address : '')),
    ...(spoken ? [] : ['  The reading acts spoke of no view in this audit: the list says nothing.'])];
}

// THE POINTS NOT ON TOP (ACTS.md, ruling 41). The views on which the reading says of one place at least (a control of the
// resting view, the page's Pause, an edge of glass) that its point was not on top: not reached, never pressed, never read.
// Each place once for a view, whichever of the reading's clauses said it. The first line counts them by place, for the lead's
// ruling on whether another point is tried.
export function pointsNotOnTop(audit) {
  const by = new Map();
  for (const c of audit?.cells ?? []) for (const o of c.observations ?? []) { if (o.facts?.reading !== 'acts' || !(o.facts.covered?.count > 0)) continue;
    const view = c.screen + '/' + c.size, row = by.get(view) ?? {view, width: c.width ?? null, height: c.height ?? null, count: 0, places: []}; by.set(view, row);
    for (const p of o.facts.covered.places ?? []) if (!row.places.some(x => x.place === p.place && x.what === p.what && String(x.at) === String(p.at))) row.places.push(p);
    row.count = row.places.length; }
  return [...by.values()];
}
const viewsSpoken = audit => new Set((audit?.cells ?? []).filter(c => (c.observations ?? []).some(o => o.facts?.reading === 'acts')).map(c => c.screen + '/' + c.size)).size;
export function coveredLines(audit) {
  const rows = pointsNotOnTop(audit), spoken = viewsSpoken(audit), of = place => rows.reduce((n, r) => n + r.places.filter(p => p.place === place).length, 0);
  return ['Points not on top (not reached; ONE place tried at each and no other; ACTS.md, ruling 41): on ' + rows.length + ' of the ' + spoken + ' views the reading acts spoke of; by place: control ' + of('control') + ', pause ' + of('pause') + ', edge ' + of('edge') + '.',
    ...rows.map(r => '  ' + r.view + (r.width ? ' (' + r.width + ' x ' + r.height + ')' : '') + ' count ' + r.count + ': ' + r.places.map(p => p.what + (p.at ? ' at ' + p.at.join(',') : '') + ' under ' + p.cover).join('; ')),
    ...(spoken ? [] : ['  The reading acts spoke of no view in this audit: the list says nothing.'])];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) { console.error('usage: node tools/layoutcheck/acts-unread.mjs <audit.json>'); process.exit(2); }
  const audit = JSON.parse(readFileSync(file, 'utf8'));
  console.log([...lines(audit), ...coveredLines(audit)].join('\n'));
}
