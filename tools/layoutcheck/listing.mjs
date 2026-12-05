// What a pass wrote, by name. Pure: no file is read here.
//
// Every file the judge writes is named in audit.json with its bytes and SHA-256, so that a reader can hold each one against
// the audit. The files of the product's screens always were (tuples[].files, .still.files, .reduced.files). The files of the
// judge's own fixture pages were listed for the plain visit only; their still and reduced visits wrote files that were counted
// and not named. A fixture row now lists all three, in the same shape as a tuple's.

const visitFiles = v => v ? {address: v.load?.address ?? null, files: v.files ?? []} : {address: null, files: [], notMade: true};

// One row of the self-test: the fixture, what it must be judged as, whether it was, and every file its three visits wrote.
export function fixtureRow(f, record, wrong) {
  return {fixture: f.name, size: f.size, expected: f.expect, ok: !wrong.length, wrong, files: record.files, still: visitFiles(record.still), reduced: visitFiles(record.reduced)};
}

// The names the audit lists, held against the names in the output folder (the audit file itself left out by the caller).
export function listing(report, namesInFolder) {
  const seen = new Map(); let bytes = 0;
  const take = files => { for (const f of files ?? []) { seen.set(f.name, (seen.get(f.name) ?? 0) + 1); if (seen.get(f.name) === 1) bytes += f.bytes ?? 0; } };
  for (const row of [...(report.selfTest ?? []), ...(report.tuples ?? [])]) { take(row.files); take(row.still?.files); take(row.reduced?.files); }
  const folder = new Set(namesInFolder);
  return {filesListed: seen.size, bytesListed: bytes, inTheFolderAndNotListed: [...folder].filter(n => !seen.has(n)).sort(),
    listedAndNotInTheFolder: [...seen.keys()].filter(n => !folder.has(n)).sort(), listedTwice: [...seen].filter(([, n]) => n > 1).map(([name]) => name).sort()};
}
