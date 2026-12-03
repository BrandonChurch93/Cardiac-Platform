// Read-only build evidence. Arguments: official element crosswalk, worker's
// local basename/digest inventory, project's src/world/heart/atlas-members.json.
// No download, vertex, geometry generation, clinical inference or registration.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const [indexPath, cachePath, manifestPath] = process.argv.slice(2);
if (!manifestPath) throw Error('Usage: node atlas-source-inventory.mjs crosswalk.tsv local-cache.tsv atlas-members.json');
const index = readFileSync(indexPath), cacheFile = readFileSync(cachePath);
const manifest = JSON.parse(readFileSync(manifestPath));
const digest = value => createHash('sha256').update(value).digest('hex');
assert.equal(digest(index), manifest.crosswalkSHA256);
assert.equal(digest(index), '3f5f6df1028eb122b30de77c711597b6bb8e5541658e5985859fd228adbf88ea');
assert.equal(digest(cacheFile), 'daf60161d4798949278606b2167c97f5db425c8c467110c4618e6bd6d33d51f5');
const lines = file => file.toString('utf8').trimEnd().split(/\r?\n/);
const [indexHeader, ...data] = lines(index);
const [scope, cacheHeader, ...files] = lines(cacheFile);
assert.equal(indexHeader, 'concept id\tname\telement file id');
assert.match(scope, /NOT a complete source-archive inventory/);
assert.equal(cacheHeader, 'basename\tsha256');
const indexRows = data.map(line => line.split('\t'));
const cached = new Map(files.map(line => line.split('\t')));
assert.equal(files.length, cached.size);
for (const [file, hash] of cached) {
  assert.match(file, /^FJ\d+\.obj$/);
  assert.match(hash, /^[a-f0-9]{64}$/);
}
const groups = new Map();
for (const [id, name, part] of indexRows) {
  if (!/^(left|right) (superior|inferior) pulmonary vein$/.test(name)) continue;
  assert.match(part, /^FJ\d+$/);
  if (!groups.has(name)) groups.set(name, {id, parts: new Set()});
  const g = groups.get(name);
  assert.equal(g.id, id);
  g.parts.add(part + '.obj');
}
assert.equal(groups.size, 4);
const named = new Set([...groups.values()].flatMap(g => [...g.parts]));
const selected = new Map(manifest.members.map(m => [m.member.split('/').pop(), m.sha256]));
const intersection = set => [...named].filter(name => set.has(name)).sort();
assert.equal(manifest.members.length, selected.size);
for (const [f, hash] of selected) assert.equal(cached.get(f), hash);
const counts = Object.fromEntries([...groups].map(([name, v]) => [name, {concept: v.id, elements: v.parts.size}]));
assert.deepEqual([counts['left superior pulmonary vein'].elements, counts['left inferior pulmonary vein'].elements,
  counts['right superior pulmonary vein'].elements, counts['right inferior pulmonary vein'].elements], [26, 15, 27, 24]);
assert.deepEqual([named.size, cached.size, selected.size], [92, 86, 69]);
assert.deepEqual(intersection(cached), []);
assert.deepEqual(intersection(selected), []);
assert.ok(indexRows.some(([id,name,part]) => id === 'FMA8612' && name === 'pulmonary trunk' && part === 'FJ2966'));
assert.equal(selected.get('FJ2966.obj'), 'fd73ea03c13cb244c61e4a6c7554091ddc18d647e51d023047a3b4c9a21258c8');
assert.ok(!named.has('FJ2966.obj'));
const alteredNames = new Set(cached.keys());
alteredNames.add('FJ3040.obj');
assert.deepEqual(intersection(alteredNames), ['FJ3040.obj']);
console.log(JSON.stringify({counts, namedElements: named.size, filesListedOnWorker: cached.size,
  selectedDigestsMatched: selected.size, locallyListedVeinElements: intersection(cached),
  selectedVeinElements: intersection(selected), positiveControl: intersection(alteredNames),
  scope: 'Named source members only; neither an inspection of the full archive nor a registration of any vein or ring to a patient.'}, null, 2));
