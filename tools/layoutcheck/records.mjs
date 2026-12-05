// Records command: reads the older stored receipts and the pinned native stage
// audit. It is NOT the layout verdict and nothing it prints can change a cell of
// `npm run layoutcheck` (cli.mjs), which measures live and imports none of this.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {bandRule, inventory, settle, summarize} from './inventory.mjs';
import {consume, sha} from './readers.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const git = (...args) => execFileSync('git', args, {cwd:root, stdio:['ignore','pipe','pipe'],
  env:{...process.env,GIT_NO_LAZY_FETCH:'1',GIT_NO_REPLACE_OBJECTS:'1'}});
const usage = 'node tools/layoutcheck/records.mjs [--source FULL_COMMIT] [(--receipt ORIGINAL_JSON | --native-stage ORIGINAL_AUDIT) --dist STATIC_DIR] [--json]';

async function main() {
  const {values:v, tokens} = parseArgs({tokens:true, options:{
    source:{type:'string'}, receipt:{type:'string'}, 'native-stage':{type:'string'}, dist:{type:'string'}, json:{type:'boolean'}, help:{type:'boolean'}
  }});
  const names = tokens.map(t => t.name);
  if (new Set(names).size !== names.length) throw Error('repeated option');
  if (v.help) { console.log(usage); return 0; }
  const rev = ref => git('rev-parse','--verify',ref).toString().trim();
  const checkout = rev('HEAD'), source = v.source ?? checkout;
  if (!/^[0-9a-f]{40}$/.test(source) || git('cat-file','-t',source).toString().trim() !== 'commit')
    throw Error('source must be a locally available full commit ID');
  const tree = rev(source+'^{tree}'), configBlob = rev(source+':config/showcase.json');
  const readerCheckout = {source:checkout, tree:rev(checkout+'^{tree}')};
  const configBytes = git('show', source + ':config/showcase.json'), config = JSON.parse(configBytes);
  const band = bandRule(config, {replay: true}), cells = inventory(config);
  let evidence = null, inputError = null;
  try {
    if (Object.hasOwn(v,'native-stage')) {
      if (Object.hasOwn(v,'receipt')) throw Error('choose exactly one evidence reader');
      const {consumeNativeStage} = await import('./native-stage.mjs');
      evidence = await consumeNativeStage({audit:v['native-stage'],dist:v.dist,source,tree,configBlob,configBytes,config,cells});
    } else {
      if (v.dist && !v.receipt) throw Error('static tree alone is not a native observation');
      if (v.receipt) evidence = consume({receipt:v.receipt,dist:v.dist,source,configBytes,config,cells});
    }
  } catch (e) { inputError = e.code === 'ENOENT' ? 'required input not found' : e.message; }
  cells.forEach(settle);
  const counts = summarize(cells);
  const complete = !inputError && !evidence?.rejectedTuples.length && counts.unproven === 0 && counts.failed === 0;
  const report = {scope:'reader of stored records only; not a verdict and not read by npm run layoutcheck, which measures live',
    source, tree, configBlob, readerCheckout, historicalSubject:source !== checkout,
    configSha256:sha(configBytes), complete, inputError, evidence, counts,
    limits:config.layout.limits, sizes:config.layout.sizes, breakpoints:config.layout.breakpoints, band,
    heartFill:config.checks.heartFill, minTouchPx:config.layout.minTouchPx, cells};
  if (v.json) console.log(JSON.stringify(report));
  else {
    console.log('Stored layout records, NOT A VERDICT (the verdict is npm run layoutcheck, which measures live): ' + (complete ? 'complete' : 'INCOMPLETE') + ' | source ' + source);
    if (source !== checkout) console.log('Historical subject tree ' + tree + '; not evidence for reader checkout ' + checkout + '.');
    if (band.widthAlone) console.log('Wide band read by the width alone on this replay: config/showcase.json of source ' + source + ' holds no layout.breakpoints.wideMinHeight.');
    console.log(config.screens.length + ' screens × ' + Object.keys(config.layout.sizes).length +
      ' sizes × ' + config.layout.limits.length + ' limits = ' + counts.total + ' cells');
    console.log(counts.passed + ' passed; ' + counts.failed + ' failed; ' + counts.unproven + ' unproven; ' +
      counts.notApplicable + ' whole-cell N/A. ' + counts.partiallyObservedUnproven + ' unproven with partial observations; ' +
      counts.withoutObservations + ' without observations.');
    if (evidence) {
      console.log(evidence.reader + ': ' + evidence.acceptedTuples + ' accepted screen/size tuples; ' +
        evidence.excludedTuples + ' outside configured inventory; ' + evidence.rejectedTuples.length + ' rejected.');
      for (const r of evidence.rejectedTuples) console.log('Rejected ' + r.tuple + ': ' + r.reason);
    } else console.log(inputError ? 'Rejected input: ' + inputError : 'No native receipt supplied on this source.');
    const failed = cells.filter(c => c.status === 'failed').map(c => c.id);
    if (failed.length) console.log('Failed cells: ' + failed.join(', '));
    console.log('Use --json for every cell, applicability, measurement and remaining obligations.');
  }
  return inputError || evidence?.rejectedTuples.length ? 2 : complete ? 0 : 1;
}

try { process.exitCode = await main(); }
catch (e) { console.error('layoutcheck records: ' + e.message + '\n' + usage); process.exitCode = 2; }
