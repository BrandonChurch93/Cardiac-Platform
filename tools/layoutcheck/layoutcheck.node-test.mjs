import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync, mkdtempSync, rmSync, symlinkSync, mkdirSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inventory, settle} from './inventory.mjs';
import {assertTuple, canvasBound} from './readers.mjs';

const cli = fileURLToPath(new URL('./records.mjs',import.meta.url));
const config = JSON.parse(readFileSync(new URL('../../config/showcase.json',import.meta.url)));
const source = '3a82540702d48a56da9f19ab3f376d6b2c341589';
const starterSource = '5a4eab95d929e62b11229e75678a2994f954ee40';
function run(args, input) {
  const p = spawnSync(process.execPath,[cli,'--json',...args],{input,encoding:'utf8',maxBuffer:8*1024*1024});
  assert.ifError(p.error);
  return {status:p.status, report:JSON.parse(p.stdout)};
}
const cell = (id, cfg=config) => inventory(cfg).find(c => c.id === id);

test('all configured IDs, routes, CSS sizes and limits are enumerated once', () => {
  const cells = inventory(config);
  assert.equal(cells.length,1672);
  assert.equal(new Set(cells.map(c => c.id)).size,1672);
  for (const s of config.screens) for (const [size,vp] of Object.entries(config.layout.sizes)) {
    const row = cells.filter(c => c.screen === s.code && c.size === size);
    assert.deepEqual(row.map(c => c.limit), config.layout.limits.map(l => l.id));
    assert.ok(row.every(c => c.path === config.routes.app+s.address && c.width === vp.width && c.height === vp.height));
  }
});
test('unknown/duplicate inventories cannot shrink the floor', () => {
  for (const change of [c => c.screens.pop(), c => c.screens[0] = c.screens[1],
    c => c.layout.limits[0] = c.layout.limits[1], c => delete c.layout.sizes.tablet]) {
    const cfg = structuredClone(config); change(cfg); assert.throws(() => inventory(cfg));
  }
});
test('exclusions apply to clauses, not whole screens or empty conditional inventories', () => {
  const all = inventory(config);
  assert.equal(all.filter(c => c.clauses.some(x => x.id === 'visible-heart-height-share' && x.when === 'required')).length,18);
  for (const size of ['tablet','phone']) {
    const c = settle(cell('IN-1/'+size+'/smallerScreens'));
    assert.equal(c.band,'sheets'); assert.equal(c.status,'unproven');
    assert.equal(c.clauses.find(x => x.id === 'wide-wings').status,'notApplicable');
    assert.equal(c.clauses.find(x => x.id === 'bottom-flat-sheets-and-top-heart-share').status,'unproven');
  }
  assert.ok(settle(cell('FI-4/wide/hairlines')).clauses.every(x => x.status === 'unproven'));
});
test('numeric breakpoint governs the clause, not the size label', () => {
  const cfg = structuredClone(config); cfg.layout.sizes.medium.width = cfg.layout.breakpoints.wide;
  // Lead, 5 December 2026, 3:13 AM MT: the wide band is the width and layout.breakpoints.wideMinHeight together. Lead, 6 December 2026,
  // 3:40 AM MT: "A window at least 1440 wide and at least 800 high is wide. A window 1440 wide and under 800 high is medium. This is a
  // smaller promise than every laptop: below 1440 wide or 800 high the room stays medium." The size named medium, made 1440 wide and
  // left 800 high, is therefore wide.
  assert.ok(cfg.layout.sizes.medium.height >= cfg.layout.breakpoints.wideMinHeight);
  assert.equal(cell('FI-4/medium/stage',cfg).clauses.at(-1).when,'required');
  cfg.layout.sizes.medium.height = cfg.layout.breakpoints.wideMinHeight - 1;
  assert.equal(cell('FI-4/medium/stage',cfg).clauses.at(-1).when,'excluded: not a wide Findings/Plan view');
  cfg.layout.sizes.medium.height = cfg.layout.breakpoints.wideMinHeight;
  assert.equal(cell('FI-4/medium/stage',cfg).clauses.at(-1).when,'required');
  // and the label wide does not make a narrow window wide
  const narrow = structuredClone(config); narrow.layout.sizes.wide.width = narrow.layout.breakpoints.wide - 1;
  assert.equal(cell('FI-4/wide/stage',narrow).clauses.at(-1).when,'excluded: not a wide Findings/Plan view');
});
test('a replay of a source whose config holds no least height for the wide band says it kept the width alone', () => {
  // Lead, 5 December 2026, 3:37 AM MT: "where the records command keeps the width alone, it PRINTS that it did, on that replay."
  const before = JSON.parse(spawnSync('git',['show',source+':config/showcase.json'],{encoding:'utf8',maxBuffer:8*1024*1024}).stdout);
  assert.equal(before.layout.breakpoints.wideMinHeight, undefined);
  const said = 'Wide band read by the width alone on this replay: config/showcase.json of source ' + source + ' holds no layout.breakpoints.wideMinHeight.';
  const old = spawnSync(process.execPath,[cli,'--source',source],{encoding:'utf8',maxBuffer:8*1024*1024});
  assert.ok(old.stdout.split('\n').includes(said), old.stdout);
  assert.deepEqual(run(['--source',source]).report.band, {readBy:'the width alone', wideMinHeight:null, widthAlone:true});
  const now = spawnSync(process.execPath,[cli],{encoding:'utf8',maxBuffer:8*1024*1024});
  assert.ok(!/width alone/.test(now.stdout), now.stdout);
  assert.deepEqual(run([]).report.band, {readBy:'the width and layout.breakpoints.wideMinHeight together', wideMinHeight:config.layout.breakpoints.wideMinHeight, widthAlone:false});
});
test('upper bound can disprove the share, never prove silhouette or other clauses', () => {
  for (const [height,outcome] of [[565.75,'failed'],[716.953125,'unproven'],[1080,'unproven']]) {
    const c = cell('FI-4/wide/stage'); canvasBound(c,height,config); assert.equal(settle(c).status,outcome);
    assert.equal(c.observations.length,1);
  }
  const c = cell('FI-4/medium/stage'); canvasBound(c,100,config); assert.equal(c.observations.length,0);
  assert.throws(() => canvasBound(c,NaN,config));
});
test('conditional N/A needs an explicit basis; a measured failure wins over partials and positives', () => {
  const c = cell('FI-4/wide/light'), [first,second] = c.clauses.map(x => x.id);
  c.observations.push({clause:first,result:'not-applicable'}); assert.equal(settle(c).status,'unproven');
  c.observations[0].basis = 'unit test only';
  c.observations.push({clause:second,result:'satisfied'}); assert.equal(settle(c).status,'passed');
  c.observations.push({clause:second,result:'failed'}); assert.equal(settle(c).status,'failed');
  const required = cell('FI-4/wide/text'); required.observations.push({clause:'painted-cap-height',result:'not-applicable',basis:'test'});
  assert.equal(settle(required).clauses[0].status,'unproven');
});
test('a correct screen name cannot compensate for the wrong address or viewport', () => {
  const c = cell('FI-4/phone/stage');
  assertTuple(c,c.screen,c.path,390,844);
  assert.throws(() => assertTuple(c,'FI-5',c.path,390,844),/screen mismatch/);
  assert.throws(() => assertTuple(c,c.screen,'/app/',390,844),/route/);
  assert.throws(() => assertTuple(c,c.screen,c.path,375,667),/viewport/);
});
test('default and caller-declared green fixture fail closed with the full inventory', () => {
  const empty = run([]); assert.equal(empty.status,1);
  assert.equal(empty.report.counts.unproven,1672); assert.equal(empty.report.complete,false);
  const fake = run(['--receipt','-'],JSON.stringify({passed:true,source,cells:[]}));
  assert.equal(fake.status,2); assert.match(fake.report.inputError,/unregistered/);
  assert.equal(fake.report.counts.withoutObservations,1672);
});

// Optional integration tests do not collect, build or regenerate anything.
const {LAYOUT_ROUTE_RECEIPT:receipt, LAYOUT_ROUTE_DIST:dist, LAYOUT_STARTER_DIST:studyDist} = process.env;
test('archived originals on true source, stale source, wrong build, missing/corrupt pictures', {skip:!(receipt && dist)}, t => {
  const dir = mkdtempSync(join(tmpdir(),'layoutcheck-negative-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const args = ['--source',source,'--receipt',receipt,'--dist',dist], actual = run(args);
  assert.equal(actual.status,1); assert.equal(actual.report.evidence.acceptedTuples,152);
  assert.equal(actual.report.evidence.excludedTuples,32);
  assert.deepEqual(actual.report.counts,{total:1672,passed:0,failed:17,unproven:1655,notApplicable:0,
    withObservations:170,withoutObservations:1502,partiallyObservedUnproven:153});
  assert.ok(actual.report.cells.filter(c => c.status === 'failed').every(c =>
    c.band === 'wide' && c.limit === 'stage' && c.screen !== 'FI-4' && /^(FI|PL)-/.test(c.screen)));
  for (const [index,replacement,error] of [[1,starterSource,/source mismatch/],[5,dir,/static build/]]) {
    const negative = run(args.with(index,replacement)); assert.equal(negative.status,2);
    assert.match(negative.report.inputError,error); assert.equal(negative.report.counts.unproven,1672);
  }
  // Link the original JSON in an empty private temporary folder, with none
  // of its adjacent original PNGs. Merely having the receipt is not enough.
  const lone = join(dir,'audit.json'); symlinkSync(resolve(receipt),lone);
  const absent = run(args.with(3,lone)); assert.equal(absent.status,2);
  assert.equal(absent.report.evidence.rejectedTuples.length,152);
  assert.equal(absent.report.counts.withoutObservations,1672);
  mkdirSync(join(dir,'wide'));
  writeFileSync(join(dir,'wide','FI-1.png'),'deliberately invalid non-image');
  const corrupt = run(args.with(3,lone));
  assert.equal(corrupt.status,2);
  assert.deepEqual(corrupt.report.evidence.rejectedTuples.find(r => r.tuple === 'FI-1/wide'),
    {tuple:'FI-1/wide',reason:'original PNG digest mismatch'});
  assert.equal(corrupt.report.counts.failed,0);
});
test('original starter uses sourceHead, not its storage commit; unconfigured short excluded', {skip:!studyDist}, () => {
  const raw = spawnSync('git',['show','4fc37ae41022a9e71f69aaf73d551a95e22275a2:src/ui/layout/starter-traces.json'],
    {env:{...process.env,GIT_NO_LAZY_FETCH:'1'}}); assert.equal(raw.status,0);
  const result = run(['--source',starterSource,'--receipt','-','--dist',studyDist],raw.stdout);
  assert.equal(result.status,1); assert.equal(result.report.evidence.acceptedTuples,6);
  assert.equal(result.report.evidence.excludedTuples,2);
  assert.deepEqual(result.report.cells.filter(c => c.status === 'failed').map(c => c.id),['FI-4/medium/smallerScreens']);
  assert.equal(result.report.counts.partiallyObservedUnproven,6);
});
