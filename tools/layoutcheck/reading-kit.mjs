// What a reading of its own file may build on. A reading imports from here, from visit.mjs, census.mjs, ink.mjs and outline.mjs,
// and never from readings.mjs (the list imports the reading; the reading must not import the list).
//
// opened: one page of the judge's, opened as the judge's own visits open theirs, and handed to the reading's work. The same
// guards: a request to an outside address is refused and recorded; page errors, console errors, failed requests and bad
// responses are recorded; the page is waited for as the plain visit waits (the screen's main, the heart ready, the fonts, 400 ms,
// then rest). Every file is written once, never over another, and named <tuple>.<reading><suffix> with its bytes and SHA-256,
// so the audit lists it and the judge reads it back against that digest. The record has the shape of every other visit's.
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterReading, atRest, beforeReading, REST_MS, stillPath, watchTree} from './visit.mjs';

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
    const response = await page.goto(origin + address, {waitUntil: 'domcontentloaded'});
    load.http = response ? response.status() : null;
    await page.locator('main[data-screen="' + code + '"]').first().waitFor({state: 'attached'});
    await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({state: 'attached'});
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForTimeout(400);
    const rest = await page.evaluate(atRest, REST_MS);
    // The same short quiet as the judge's own visits, and the same watch: the reading is handed what the wait found, and what
    // the tree did while the reading worked is kept in the record (a reading that acts on the page changes it itself).
    load.tree = await beforeReading(page, readyMs); const quiet = load.tree.quiet;
    const u = new URL(page.url()); load.finalPath = u.pathname + u.search;
    await work(page, save, {rest, quiet});
    await afterReading(page, load.tree);
  } catch (e) { faults.push(String(e.message ?? e).split('\n')[0].slice(0, 300)); }
  finally { await page.close().catch(() => {}); }
  return {id, code, path, viewport, reading, started, ended: new Date().toISOString(), load, files, faults};
}
