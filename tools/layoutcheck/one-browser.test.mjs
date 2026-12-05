// One browser at a time in the live tests (lead, 5 December 2026, 9:17 AM MT: "live.test stands two browsers at once after a
// timeout of its test 1... a test that times out closes its own browser before the next begins"). When a test of node's runner
// times out, the runner aborts the test's signal and begins the next test, and the timed-out test's own function goes on
// running (measured on node 20.20.2 with two small tests and no browser). No browser here: a browser is played by an object
// with a close. Runs under `npm test` (Vitest) and under `node --test`.
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {own} from './one-browser.mjs';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const played = (log, n, closeMs = 30) => async () => { log.push('open ' + n); return {n, close: async () => { await sleep(closeMs); log.push('closed ' + n); }}; };

test('a test that times out closes its own browser, and the next test opens none before that close has ended', async () => {
  const log = [], timeout = new AbortController();
  const first = await own(timeout.signal, played(log, 1));
  assert.equal(first.browser.n, 1);
  const second = own(new AbortController().signal, played(log, 2)); // the next test begins while the first browser stands
  await sleep(20); assert.deepEqual(log, ['open 1'], 'the second waits for the first');
  timeout.abort(); // the first test times out
  const next = await second;
  assert.deepEqual(log, ['open 1', 'closed 1', 'open 2']);
  // the timed-out test's own function goes on and closes again in its finally: once is enough, and nothing throws
  await first.close(); await first.close();
  await next.close();
  assert.deepEqual(log, ['open 1', 'closed 1', 'open 2', 'closed 2']);
});

test('a test that ends in time closes its browser itself, and the next opens after it', async () => {
  const log = [], a = await own(undefined, played(log, 1)), b = own(undefined, played(log, 2));
  await sleep(20); assert.deepEqual(log, ['open 1']);
  await a.close(); (await b).close(); await sleep(60);
  assert.deepEqual(log, ['open 1', 'closed 1', 'open 2', 'closed 2']);
});

test('a test ended while its browser opened has it closed at once, one ended before its turn opens none; a browser that does not open, and a close that throws, free the next', async () => {
  const log = [], gone = new AbortController();
  const late = await own(gone.signal, async () => { gone.abort(); return played(log, 1, 0)(); }); // ended while the browser was opening
  await late.close(); assert.deepEqual(log, ['open 1', 'closed 1']);
  // ended before its turn came: it opens none, and the next is free
  await assert.rejects(own(gone.signal, played(log, 9)), /the test was ended before its browser was opened/);
  await assert.rejects(own(undefined, async () => { throw Error('no browser at /nowhere'); }), /no browser at/);
  const bad = await own(undefined, async () => ({close: async () => { throw Error('already gone'); }}));
  await bad.close();
  const after = await own(undefined, played(log, 2, 0)); await after.close();
  assert.deepEqual(log, ['open 1', 'closed 1', 'open 2', 'closed 2']);
});

test('every browser of live.test.mjs is opened through it with the test\'s own signal, and closed through it', () => {
  const text = readFileSync(new URL('./live.test.mjs', import.meta.url), 'utf8');
  // The fixture test is written once for all its parts, after a `for` on the same line (readings.mjs, fixtureParts).
  const tests = text.split(/^(?:for \(const part of fixtureParts\(\)\) )?test\(/m).slice(1);
  assert.equal(tests.length >= 4, true); assert.equal(text.split(/\btest\('/).length - 1, tests.length, 'every test of the file is read here');
  for (const t of tests) { const name = t.slice(0, 60);
    assert.equal(/^'[^\n]*, async t => \{$/m.test(t.split('\n')[0]), true, 'the test takes its context: ' + name);
    assert.equal(t.split('await own(t.signal, launch)').length - 1, 1, 'one browser, opened through own: ' + name);
    assert.equal(t.includes('await close();'), true, 'closed through own: ' + name); }
  assert.equal(text.includes('await launch()'), false, 'no browser is opened beside it');
  assert.equal(text.includes('browser.close()'), false, 'and none is closed beside it');
});
