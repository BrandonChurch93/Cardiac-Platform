import {createHash} from 'node:crypto';
import {lstatSync, readFileSync, readdirSync, realpathSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';
import {staticFingerprint} from '../static-fingerprint.mjs';

export const sha = b => createHash('sha256').update(b).digest('hex');
const configSha = 'd639340982e2dc94e14e180a532bb83331e4c3d7d5b0f3375f5969775e14bf94';
// A digest is a reference to reviewed original bytes, not an assertion made
// inside the input file. Register new collectors only after reviewing semantics.
const originals = new Map([
  ['7d00d7cd11c19709b5d35ec84851229938080453953d50d5c7ae3bdd1fbd77ec', {
    reader: 'route-standard', source: '3a82540702d48a56da9f19ab3f376d6b2c341589',
    dist: '3c6e23c19fb2016ef661e83d795d541688b228c4f0c13013d8465e32b25956f5', configSha}],
  ['2fab6b41b4a985c158086ff6534e44a767902840c61499ec1276ef014a9a772f', {
    reader: 'starter-dom', source: '5a4eab95d929e62b11229e75678a2994f954ee40',
    dist: 'bf9d0f588e63e5f2bccb99fa143a2dbe408090e0dfa86a8272e9331bda3d1996', configSha}]
]);
const demand = (ok, msg) => { if (!ok) throw Error(msg); };
const positive = n => Number.isFinite(n) && n > 0;

function checkTree(dir) {
  demand(lstatSync(dir).isDirectory(), 'static root is not a directory');
  for (const e of readdirSync(dir, {withFileTypes: true})) {
    if (e.isDirectory()) checkTree(join(dir, e.name));
    else demand(e.isFile(), 'static tree contains a symlink or non-regular entry');
  }
}
export function verifyStatic(dist, expected) {
  demand(dist, 'matching static tree required');
  checkTree(resolve(dist));
  demand(staticFingerprint(dist) === expected, 'static build fingerprint mismatch');
}
export function assertTuple(cell, code, path, width, height) {
  demand(cell && cell.screen === code && cell.path === path, 'route or screen mismatch');
  demand(width === cell.width && height === cell.height, 'viewport mismatch');
}
function originalPng(root, row, cell) {
  const name = [cell.size, cell.screen + '.png'].join('/');
  demand(row.png === name, 'unexpected original file name');
  const file = join(root, name);
  demand(relative(root, realpathSync(file)) === name && lstatSync(file).isFile(), 'original is not a regular in-tree file');
  const b = readFileSync(file);
  demand(sha(b) === row.sha256, 'original PNG digest mismatch');
  demand(b.length >= 33 && b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')) &&
    b.toString('ascii',12,16) === 'IHDR' && b.readUInt32BE(16) === cell.width &&
    b.readUInt32BE(20) === cell.height, 'original PNG dimensions or signature mismatch');
}
function observe(cell, clause, result, facts) {
  const rule = cell.clauses.find(c => c.id === clause);
  demand(rule && !rule.when.startsWith('excluded:'), 'observation outside applicable scope');
  cell.observations.push({clause, result, ...facts});
}
export function canvasBound(cell, height, config) {
  demand(positive(height) && height <= cell.height, 'invalid visible canvas bound');
  if (cell.clauses.find(c => c.id === 'visible-heart-height-share')?.when !== 'required') return;
  const {share,tolerance} = config.checks.heartFill;
  demand(share > tolerance && tolerance >= 0 && share + tolerance <= 1, 'invalid heart share configuration');
  const minimum = (share - tolerance) * cell.height;
  observe(cell, 'visible-heart-height-share', height < minimum ? 'failed' : 'inconclusive',
    {measure: 'visible canvas height upper bound, not a silhouette', upperBoundCssPx: height, minimumCssPx: minimum});
}
function routeRow(row, cells, config, root, raw) {
  const stage = cells.get([row.code,row.size,'stage'].join('/'));
  assertTuple(stage,row.geometry?.atlas?.screen,row.path,row.viewport?.width,row.viewport?.height);
  const {geometry: g} = row, screen = config.screens.find(s => s.code === row.code);
  demand(g.atlas.heartState === screen.heartState && g.atlas.case === (screen.case ?? '') &&
    g.atlas.heartReady === 'true' && g.atlas.fixture === 'phase-1-atlas-heart' &&
    positive(Number(g.atlas.triangles)) && row.atlasCrop?.tissueColored > 0,
  'expected native route paint not established');
  demand(row.faults?.length === 0 && raw.addresses[row.path]?.http === 200, 'route witness not clean');
  originalPng(root, row, stage);
  const b = g.canvasBox;
  demand(b && [b.left,b.right,b.top,b.bottom].every(Number.isFinite) && b.left >= 0 && b.top >= 0 &&
    b.right > b.left && b.bottom > b.top && b.right <= stage.width && b.bottom <= stage.height, 'invalid clipped canvas rect');
  const responsive = cells.get([row.code,row.size,'smallerScreens'].join('/'));
  const [w,h] = g.chipPx ?? [];
  canvasBound(stage,b.bottom-b.top,config);
  observe(responsive, 'application-runs', 'observed', {measure: 'native loaded route and painted stand-in; one initial state'});
  if (g.chip === true && positive(w) && positive(h)) {
    // This collector measures the clipped visible rect of one button. A rect
    // below the threshold alone would not rule out a larger effective hit area.
    observe(responsive,'minimum-touch-targets','partial', {measure: 'one visible Demo data button, not a target census',
      widthCssPx:w, heightCssPx:h, atLeastConfiguredSize: Math.min(w,h) >= config.layout.minTouchPx});
  }
}
function studyRow(row, cells) {
  const r = row.read, cell = cells.get([row.screen,row.name,'count'].join('/'));
  assertTuple(cell,r.screen,r.address,r.frame?.viewport?.w,r.frame?.viewport?.h);
  demand(r.heartReady === 'true' && r.rendered?.frame === '19' && !r.missing.length &&
    r.panels.length > 0 && r.panels.every(p => p.selector && positive(p.box?.w) && positive(p.box?.h)),
  'missing native DOM panel observations');
  observe(cell,'open-main-and-supporting-caps-excluding-cards-and-chips','partial',
    {measure:'visible DOM rectangles of named slots; not a census of open panels', visibleNamedSlots:r.panels.map(p => p.id)});
  const responsive = cells.get([row.screen,row.name,'smallerScreens'].join('/'));
  if (responsive.band === 'medium') {
    const safe = r.frame.safe;
    const inside = t => positive(t.w) && positive(t.h) && t.x >= safe.x && t.y >= safe.y &&
      t.x+t.w <= safe.x+safe.w && t.y+t.h <= safe.y+safe.h;
    // checkVisibility + in-viewport content on two separately identified panel
    // sections is a lower bound. It does not require a complete panel census.
    const named = r.panels.filter(p => ['main','supporting'].includes(p.role) && p.text.some(inside)).map(p => p.id);
    if (new Set(named).size > 1) observe(responsive,'one-panel-at-a-time','failed',
      {measure:'simultaneous visible named panel sections with in-safe text ranges', named});
  }
}

export function consume({receipt, dist, source, configBytes, config, cells}) {
  const bytes = readFileSync(receipt === '-' ? 0 : receipt), digest = sha(bytes), record = originals.get(digest);
  demand(record, 'unregistered original digest; modified, synthetic or unsupported input');
  demand(source === record.source, 'source mismatch; historical evidence is not transferable');
  demand(sha(configBytes) === record.configSha, 'config bytes mismatch');
  verifyStatic(dist, record.dist);
  const raw = JSON.parse(bytes);
  const standard = record.reader === 'route-standard';
  demand(!standard || receipt !== '-', 'route-standard requires a receipt file alongside its original PNG directories');
  demand((standard ? raw.rev : raw.sourceHead) === source && (standard ? raw.bundleSha256 : raw.dist) === record.dist,
    'receipt source or static metadata mismatch');
  const lookup = new Map(cells.map(c => [c.id,c])), root = standard ? realpathSync(dirname(resolve(receipt))) : null;
  const inScope = new Set(config.screens.map(s => s.code)), seen = new Set();
  const result = {reader:record.reader, digest, source, dist:record.dist, acceptedTuples:0, excludedTuples:0, rejectedTuples:[]};
  const rows = standard ? raw.rows : raw.runs;
  const accepted = [];
  for (const row of rows) {
    const code = standard ? row.code : row.screen, size = standard ? row.size : row.name;
    if (!inScope.has(code) || !Object.hasOwn(config.layout.sizes,size)) { result.excludedTuples++; continue; }
    const key = code + '/' + size;
    demand(!seen.has(key),'duplicate evidence tuple'); seen.add(key);
    // Validate a tuple in isolation: a late field error cannot leak an
    // earlier measurement from that tuple (or from a rejected receipt).
    const subset = new Map(config.layout.limits.map(l => {
      const id = key + '/' + l.id; return [id, structuredClone(lookup.get(id))];
    }));
    try {
      if (standard) routeRow(row,subset,config,root,raw);
      else {
        studyRow(row,subset);
        // Preserve real pose issues without upgrading a study-specific
        // safe-rectangle test or unavailable instrumentation into product QA.
        (result.studyDiagnostics ??= []).push({tuple:key, geometryIssues:row.verdict.issues,
          paintIssues:row.paint.issues, scope:'starter geometry/paint only; not whole-cell decisions'});
      }
      for (const [id,c] of subset) if (c.observations.length) accepted.push([id,c.observations]);
      result.acceptedTuples++;
    } catch (e) {
      result.rejectedTuples.push({tuple:key, reason:e.code === 'ENOENT' ? 'original file missing' : e.message});
    }
  }
  for (const [id,observations] of accepted) lookup.get(id).observations.push(...observations);
  return result;
}
