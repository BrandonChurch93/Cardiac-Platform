// What a pass wrote, by name. Pure: no file is read here.
//
// Every file the judge writes is named in audit.json with its bytes and SHA-256, so that a reader can hold each one against
// the audit. The files of the product's screens always were (tuples[].files, .still.files, .reduced.files). The files of the
// judge's own fixture pages were listed for the plain visit only; their still and reduced visits wrote files that were counted
// and not named. A fixture row now lists all three, in the same shape as a tuple's.

const visitFiles = v => v ? {address: v.load?.address ?? null, files: v.files ?? []} : {address: null, files: [], notMade: true};

// The visits that registered readings made of their own (readings.mjs), by the reading's name. With none registered a row has no
// such key, so the audit keeps the shape it had.
export const readingFiles = record => record.readings && Object.keys(record.readings).length
  ? {readings: Object.fromEntries(Object.entries(record.readings).map(([name, v]) => [name, visitFiles(v)]))} : {};

// One row of the self-test: the fixture, what it must be judged as, whether it was, and every file its three visits wrote.
export function fixtureRow(f, record, wrong, asked) {
  return {fixture: f.name, size: f.size, ...(f.window ? {window: f.window} : {}), expected: f.expect, ...(f.refuses ? {refuses: f.refuses} : {}), ...(f.tokens ? {fixtureTokens: f.tokens} : {}), ...(asked ? {readingsAsked: asked.map(r => r.name)} : {}), ok: !wrong.length, wrong, files: record.files, still: visitFiles(record.still), reduced: visitFiles(record.reduced), ...readingFiles(record)};
}

// The names the audit lists, held against the names in the output folder (the audit file itself left out by the caller).
export function listing(report, namesInFolder) {
  const seen = new Map(); let bytes = 0;
  const take = files => { for (const f of files ?? []) { seen.set(f.name, (seen.get(f.name) ?? 0) + 1); if (seen.get(f.name) === 1) bytes += f.bytes ?? 0; } };
  for (const row of [...(report.selfTest ?? []), ...(report.tuples ?? [])]) { take(row.files); take(row.still?.files); take(row.reduced?.files); for (const v of Object.values(row.readings ?? {})) take(v?.files); }
  const folder = new Set(namesInFolder);
  return {filesListed: seen.size, bytesListed: bytes, inTheFolderAndNotListed: [...folder].filter(n => !seen.has(n)).sort(),
    listedAndNotInTheFolder: [...seen.keys()].filter(n => !folder.has(n)).sort(), listedTwice: [...seen].filter(([, n]) => n > 1).map(([name]) => name).sort()};
}

// The word of a pass. Pure, so that it is tested with no browser.
// Lead (4 December 2026, 10:41 PM MT): "A mismatch between the folder and the list makes the pass INCOMPLETE, never a verdict. Any
// of the three kinds: in the folder and not listed, listed and not in the folder, listed twice. Reason: a verdict stands on its
// evidence, and there the evidence is not what the audit says it is. The cells' counts are still printed in full."
// A listing that was not made, or that lacks one of its three lists, is not a listing that agrees.
// behaviours: what was read of the subject's behaviours (inventory.mjs, behavioursOf), which stand beside the limits and in no cell.
// One failed or unproven on a view visited keeps the pass from reading complete, as a cell does: ruled (lead, 5 December 2026, 6:37 AM MT).
// unstated, readingsUnstated: views, and readings on a view, whose label layer had no word before a reading (tree.mjs, unstatedOf
// and readingUnstated): the pass is incomplete, as with a void (lead, 5 December 2026, 9:16 and 9:51 AM MT).
export function verdictOf({partial, bound, loadFaults, counts, listed, voided = 0, readingsVoided = 0, unstated = 0, readingsUnstated = 0, behaviours = {failed: 0, unproven: 0}}) {
  const asListed = ['inTheFolderAndNotListed', 'listedAndNotInTheFolder', 'listedTwice'].every(k => Array.isArray(listed?.[k]) && listed[k].length === 0);
  const complete = !partial && bound && asListed && !loadFaults && !voided && !readingsVoided && !unstated && !readingsUnstated && !behaviours.failed && !behaviours.unproven && counts.unproven === 0 && counts.failed === 0; // voided: views whose reading was void (tree.mjs); readingsVoided: readings whose own visit was void on a view (tree.mjs, readingVoid)
  return {complete, verdict: partial ? 'PARTIAL RUN, NOT A VERDICT' : complete ? 'complete' : 'INCOMPLETE', asListed};
}
