// The scene's readout carries a version. The judge reads the keys of the versions listed here and of no other.
//
// Lead (5 December 2026, 3:48 AM MT): "The judge stops with "cannot judge" (your code for a refusal) on a readout version it
// does not know; 1 today". And at 4:09 AM MT: "exit 2, no verdict, no audit taken as one. A page with no readout is not
// refused; print "no readout" in that view's record." A version is added to this list only after the scene that says it is
// built, its measured id has come from the lead, and its keys have been read. Pure: no browser, no file.
export const READOUT_VERSIONS = [1];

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
