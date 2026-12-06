// ONE BROWSER AT A TIME in the tests that open one (lead, 5 December 2026, 9:17 AM MT: "a test that times out closes its own
// browser before the next begins"). When a test of node's runner times out, the runner aborts the test's signal and begins the
// next test at once, and the timed-out test's own function goes on running: its finally comes only when its work ends, so its
// browser stood beside the next test's. Here:
//   - the browser is closed on the test's signal, and whatever the test's function still asks of it then fails;
//   - no browser is opened before the close of the one before it has ended, whichever test asked for it.
// own(signal, open): signal: the test's own (t.signal), or none. open: async () => a browser, anything with an async close.
// Gives {browser, close}; close may be called any number of times and never throws.
// One process, one line of browsers: the tests of one file. Two files run by one `node --test` are two processes and are not
// held to each other here.
let closed = Promise.resolve(); // ends when the browser opened last has closed, or did not open
export async function own(signal, open) {
  const before = closed; let free; closed = new Promise(done => { free = done; });
  await before;
  // a test that timed out while it waited for the browser before it opens none
  if (signal?.aborted) { free(); throw Error('the test was ended before its browser was opened'); }
  let browser;
  try { browser = await open(); } catch (e) { free(); throw e; }
  let closing = null;
  const close = () => closing ??= Promise.resolve().then(() => browser.close()).catch(() => {}).then(free);
  if (signal?.aborted) await close();
  else signal?.addEventListener('abort', close, {once: true});
  return {browser, close};
}
