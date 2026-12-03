// CPU reproduction only. These are the frozen ordinary worker and the chart
// observations from 071; nothing here opens a browser or operates the UI.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {Worker} from 'node:worker_threads';
import {caseId, engine, fixturePaths} from '../src/engine/index.mjs';

const sha = data => createHash('sha256').update(data).digest('hex');
function pinned(path, digest) {
  const bytes = readFileSync(path);
  assert.equal(sha(bytes), digest, 'Not the pinned input: '+path);
  return bytes;
}
const [workerPath, chartPath] = process.argv.slice(2);
if (!workerPath || !chartPath) throw Error('Expected the 071 distribution worker and before-make.json');
const worker = pinned(workerPath, '6230e903f922dcdb13d2060413c8f1bffb00c71aa821af72d09b87fd61975dca');
const chart = JSON.parse(pinned(chartPath, 'b6e56e07b64f71421c27fe73a35795a837ed23a7ba1ecc68b3d2379af2f0d703'));
assert.deepEqual(chart.before.lines, chart.after.lines);
const paths = chart.before.lines.map(line => line.split(' ').map(point => point.split(',').map(Number)));
assert.deepEqual(paths, fixturePaths('v2'));

// Only the Node transport is adapted: the exact verified distribution bytes
// install their own handler and calculate every response on a separate thread.
const bridge = `
  const {parentPort, workerData} = require('node:worker_threads');
  globalThis.self = {postMessage: (event, transfers) => parentPort.postMessage(event, transfers)};
  import(workerData).then(() => parentPort.on('message', data => self.onmessage({data})));
`;
async function replay(label, lines) {
  const request = {type:'run', requestId:'case-run', caseId, paths:lines, options:{siteId:null}};
  const expected = [];
  const result = engine(caseId, lines, request.options, progress =>
    expected.push({type:'progress', requestId:request.requestId, ...progress}));
  expected.push({type:'result', requestId:request.requestId, result});
  const thread = new Worker(bridge, {eval:true, execArgv:[], workerData:
    'data:text/javascript;base64,'+worker.toString('base64')});
  const messages = [];
  let deadline;
  try {
    await new Promise((resolve, reject) => {
      deadline = setTimeout(() => reject(Error('CPU reproduction did not finish')), 10000);
      thread.once('error', reject);
      thread.once('exit', code => reject(Error('Worker exited before its result: '+code)));
      thread.on('message', row => {
        messages.push(row);
        if (row.type === 'result') resolve();
        if (row.type === 'error') reject(Error(row.message));
      });
      thread.postMessage(request);
    });
    assert.deepEqual(messages, expected);
    const r = messages.at(-1).result;
    return {label, lines:r.lines.length, lengthMm:r.totalLengthMm, points:r.pointCount,
      sites:r.tested.length, loops:r.loops.length, progress:messages.length-1, fullResultSHA256:sha(JSON.stringify(r))};
  } finally {clearTimeout(deadline); await thread.terminate();}
}
const rows = [];
for (const [label, input] of [['recorded lines in the copy', paths], ['control: second line removed', paths.slice(0,1)]]) {
  rows.push(await replay(label, input));
}
assert.deepEqual(rows.map(r => [r.lines, r.lengthMm, r.points, r.sites, r.loops, r.progress]),
  [[2,46,14,26,0,26], [1,28,8,26,1,26]]);
console.log(JSON.stringify({scope:'Frozen JavaScript on Node worker threads; no browser visit.', rows}, null, 2));
