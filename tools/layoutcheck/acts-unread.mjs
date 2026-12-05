// The views of a pass on which the reading "acts" could not read the glass half of
// light/pointer-light-on-tissue-and-nearest-glass: the tissue lit and followed the pointer, and no panel was open, so there was no
// edge of glass to light. Such a view reads unproven. The lead rules on "not applicable" only with this list before him
// (the lead's later ruling of December 5, 2026 (the ink and the corner)).
//
//   node tools/layoutcheck/acts-unread.mjs <the pass's audit.json>
//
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) { console.error('usage: node tools/layoutcheck/acts-unread.mjs <audit.json>'); process.exit(2); }
  console.log(lines(JSON.parse(readFileSync(file, 'utf8'))).join('\n'));
}
