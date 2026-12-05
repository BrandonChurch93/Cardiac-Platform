// What a reading of its own file may build on. A reading imports from here, from visit.mjs, census.mjs, ink.mjs and outline.mjs,
// and never from readings.mjs (the list imports the reading; the reading must not import the list).
//
// opened: one page of the judge's, opened as the judge's own visits open theirs, and handed to the reading's work. The same
// guards: a request to an outside address is refused and recorded; page errors, console errors, failed requests and bad
// responses are recorded; the page is waited for as the plain visit waits (the screen's main, the heart ready, the fonts, 400 ms,
// then rest). Every file is written once, never over another, and named <tuple>.<reading><suffix> with its bytes and SHA-256,
// so the audit lists it and the judge reads it back against that digest. The record has the shape of every other visit's.
//
// THE WATCH ROUND THE WORK (lead, 5 December 2026, 6:34 AM MT; tree.mjs, workWatch and readingVoid). The work is handed
// {rest, quiet, act, load}. A reading that does anything to the page does it through these two, and through nothing else:
//   act(name, press)   name: what is done, in words. press: async page => the one thing done to the page (a click, a key, a
//                      drag). The kit looks at the watch just before, runs the press, then takes the waits before a reading
//                      again (the mark, frame.settled, the quiet with its animations), and gives back {changes,
//                      replacedTheDocument, settled, quiet, atReading}. What changed in between is the act's own.
//   load(path, {code}) a second load of a page of the same origin: closes what went before, opens the address in the same page
//                      and waits as the first load did. code: the screen's code where it is another screen's. Gives back
//                      {rest, quiet}.
// Any counted change outside those windows voids the reading's own clauses, as does a wait that runs out after an act or a
// load, and the document replaced outside them. Three limits, named in the README: a change the page makes by itself inside
// an act's window is taken as the act's; an effect of a press that lands after the quiet that follows it reads as not the
// press's own, and voids; a press not made through act voids.
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterReading, atRest, beforeReading, REST_MS, stillPath, watchTree} from './visit.mjs';
import {treeSeen, workWatch} from './tree.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
export const READING_NAME = /^[a-z][a-z0-9]*$/;
export async function opened(browser, {origin, path, code, viewport, id, dir, readyMs = 150000}, reading, work, {still = null, reducedMotion = false} = {}) {
  if (!READING_NAME.test(reading)) throw Error('a reading\'s name is lower-case letters and digits, a letter first: ' + reading);
  const started = new Date().toISOString(), name = id.replaceAll('/', '-') + '.' + reading, files = [], faults = [], address = still === null ? path : stillPath(path, still);
  const load = {address: origin + address, http: null, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []};
  const save = (suffix, bytes) => {
    if (typeof suffix !== 'string' || !/^\.[a-z0-9][a-z0-9.-]*$/.test(suffix)) throw Error('a saved file\'s suffix starts with a dot and holds lower-case letters, digits, dots and hyphens: ' + suffix);
    const file = name + suffix; writeFileSync(join(dir, file), bytes, {flag: 'wx'}); files.push({name: file, bytes: bytes.length, sha256: sha(bytes)}); return file; };
  const page = await browser.newPage({viewport: {width: viewport.width, height: viewport.height}, deviceScaleFactor: 1, ...(reducedMotion ? {reducedMotion: 'reduce'} : {})});
  try {
    page.on('pageerror', e => load.pageErrors.push(String(e).slice(0, 300)));
    page.on('console', m => { if (m.type() === 'error') load.consoleErrors.push(m.text().slice(0, 300)); });
    page.on('requestfailed', r => { if (r.url().startsWith(origin + '/')) load.failedRequests.push(new URL(r.url()).pathname); });
    page.on('response', r => { if (r.status() >= 400) load.badResponses.push([r.status(), new URL(r.url()).pathname]); });
    await page.route('**/*', r => {
      const u = r.request().url();
      if (u.startsWith(origin + '/') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
      load.outsideRequests.push(u.slice(0, 200)); return r.abort();
    });
    page.setDefaultTimeout(readyMs);
    await watchTree(page);
    // One load, as the plain visit waits for it: the screen's main, the heart ready, the fonts, 400 ms, rest, then the waits
    // before a reading. A press may put another document in the page's place while a wait is asked: the wait is asked again.
    const arrive = async (to, screen) => {
      const response = await page.goto(origin + to, {waitUntil: 'domcontentloaded'});
      await page.locator('main[data-screen="' + screen + '"]').first().waitFor({state: 'attached'});
      await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({state: 'attached'});
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await page.waitForTimeout(400);
      return {http: response ? response.status() : null, rest: await page.evaluate(atRest, REST_MS), tree: await beforeReading(page, readyMs)};
    };
    const gone = e => /Execution context was destroyed|Cannot find context|navigat/i.test(String(e?.message ?? e));
    const again = async what => { for (let tries = 0; ; tries++) { try { return await what(); } catch (e) { if (!gone(e) || tries >= 5) throw e;
      await page.waitForLoadState('domcontentloaded'); await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({state: 'attached'}); } } };
    const first = await arrive(address, code), rest = first.rest;
    load.http = first.http;
    // The same short quiet as the judge's own visits, and the same watch: the reading is handed what the wait found, and what
    // the tree did while the reading worked is held to the reading's own acts (tree.mjs, workWatch).
    load.tree = first.tree; const quiet = load.tree.quiet;
    const u = new URL(page.url()); load.finalPath = u.pathname + u.search;
    const watch = workWatch(load.tree, since => again(() => page.evaluate(treeSeen, since)), from => again(() => beforeReading(page, readyMs, from)));
    load.tree.work = watch.work;
    const act = (name, press) => watch.act(name, () => press(page));
    const second = async (to, {code: screen = code} = {}) => {
      if (typeof to !== 'string' || !to.startsWith('/')) throw Error('a second load takes a path of the same origin, beginning with /: ' + to);
      const what = 'the load of ' + to; await watch.close(what);
      const next = await arrive(to, screen); watch.reopen(next.tree, what, {address: origin + to, http: next.http, restSettled: next.rest.settled});
      return {rest: next.rest, quiet: next.tree.quiet};
    };
    await work(page, save, {rest, quiet, act, load: second});
    await watch.close('the end of the reading');
    await afterReading(page, load.tree);
  } catch (e) { faults.push(String(e.message ?? e).split('\n')[0].slice(0, 300)); }
  finally { await page.close().catch(() => {}); }
  return {id, code, path, viewport, reading, started, ended: new Date().toISOString(), load, files, faults};
}
