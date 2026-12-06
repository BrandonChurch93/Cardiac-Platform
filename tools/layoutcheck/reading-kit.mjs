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
//                      drag: one act for one gesture, however many inputs make it). The kit looks at the watch just
//                      before, runs the press, then takes the waits before a reading again (the mark, the wait for rest, the
//                      quiet with its animations, counted from the moment the press's function returned, the look at the
//                      level and the rest reader's look), and gives back
//                      {changes, replacedTheDocument, settled, quiet, atReading, rest}. What changed in between is the act's own.
// REST (lead, 5 December 2026, 9:16 AM MT; rest.mjs; tree.mjs, workWatch). Every wait the kit takes holds the rest reader's two
// looks: the one taken last before the reading reads on, and the same look taken first when it stops: just before each press,
// before a second load, and at the end of the work. Not at rest at the first when the bound ran out, or one of the three no
// longer true at the second, voids the reading's own clauses; a label layer with no word leaves them unproven, unstated.
//   load(path, {code}) a second load of a page of the same origin: closes what went before, opens the address in the same page
//                      and waits as the first load did. code: the screen's code where it is another screen's. Gives back
//                      {rest, quiet, left}. left: {changes, words, replaced}: counted changes, changes of the label layer's word, and whether the document was replaced,
//                      SINCE THE LAST CLOSING OF THE BOOKS on the document just left: since the quiet that brought it (the quiet before the reading, or a load's), or since the last act's quiet (lead, 5 December 2026, 10:25 PM MT).
//                      Where the reading made an act on that document, left is NOT its whole count: that is the sum of the document's rows in the record (tree.mjs, workWatch; free.test.mjs holds both).
// THE LEVEL (lead, 5 December 2026, 8:11 AM MT, amended 9:44 PM MT; readout.mjs, THE LEVEL). "The kit names the level in every
// live address it opens, except the first load of a reading that declares a free first load." The first, unless the reading
// asks for the still one or declares a free first load, and each second load whose path holds no studyFrame. A reading adds
// no word itself. Each document read on holds its two looks at the level (tree.mjs, workWatch): a step of the frame-rate
// fallback between them voids the reading, and a named address whose readout does not say quality.held true refuses the view.
// Any counted change outside those windows voids the reading's own clauses, as does a wait that runs out after an act or a
// load, and the document replaced outside them. Three limits, named in the README: a change the page makes by itself inside
// an act's window is taken as the act's; an effect of a press that lands after the quiet that follows it reads as not the
// press's own, and voids; a press not made through act voids.
// A FREE FIRST LOAD (lead, 5 December 2026, 9:44 PM MT). A reading that must see the page take its own steps declares it:
// opened(browser, at, name, work, {freeFirstLoad: true}). The first address is then the path as given, with no level named,
// and the record says so in words (load.level.freeFirstLoad true, load.level.says), beside the address as it was opened. On
// that first load, and on no other, nothing the watch counts voids, and a step between the level's two looks does not void:
// each is still counted, kept in the record and printed as not void by the reading's declaration (tree.mjs, readingVoid,
// freeFirstLoadOf, readingPart). Every load after it names the level as before, and there everything voids as before. Still
// void on a free first load: a wait before the reading that ran out, the rest reader's look when the load is left, a change
// of the label layer's word outside an act, and the document replaced outside an act or a load. The declaration is the word
// true; it is refused with the still address and with a path that names a level already.
// at.jobs: the jobs figure of the pass (cli.mjs), 1 on the judge's own pages. The kit does not read it; a reading may print it.
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {afterReading, atRest, beforeReading, levelAsk, REST_MS, stillPath, watchTree} from './visit.mjs';
import {restAsk} from './rest.mjs';
import {FREE_FIRST_LOAD_SAYS, LEVEL, levelPath} from './readout.mjs';
import {treeSeen, workWatch} from './tree.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
export const READING_NAME = /^[a-z][a-z0-9]*$/;
export {FREE_FIRST_LOAD_SAYS};
// The first address a reading's visit opens, and what its record says of the level there.
export function firstAddress(path, {still = null, freeFirstLoad = false} = {}) {
  if (freeFirstLoad !== true && freeFirstLoad !== false) throw Error('freeFirstLoad is true or false: ' + JSON.stringify(freeFirstLoad));
  if (!freeFirstLoad) { const address = still === null ? levelPath(path) : stillPath(path, still); return {address, level: {...LEVEL, inTheAddress: still === null}}; }
  if (still !== null) throw Error('a free first load is a live one: the still address is not opened with it');
  if (new RegExp('[?&]' + LEVEL.word + '=').test(path)) throw Error('a free first load names no level, and this path names one: ' + path);
  return {address: path, level: {...LEVEL, inTheAddress: false, freeFirstLoad: true, says: FREE_FIRST_LOAD_SAYS}};
}
export async function opened(browser, {origin, path, code, viewport, id, dir, readyMs = 150000}, reading, work, {still = null, reducedMotion = false, freeFirstLoad = false} = {}) {
  if (!READING_NAME.test(reading)) throw Error('a reading\'s name is lower-case letters and digits, a letter first: ' + reading);
  const started = new Date().toISOString(), name = id.replaceAll('/', '-') + '.' + reading, files = [], faults = [], {address, level} = firstAddress(path, {still, freeFirstLoad});
  const load = {address: origin + address, askedPath: address, level, http: null, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []};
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
    const watch = workWatch(load.tree, since => again(() => page.evaluate(treeSeen, since)), from => again(() => beforeReading(page, readyMs, from)), () => again(() => page.evaluate(levelAsk)), () => again(() => page.evaluate(restAsk)));
    load.tree.work = watch.work;
    const act = (name, press) => watch.act(name, () => press(page));
    const second = async (to, {code: screen = code} = {}) => {
      if (typeof to !== 'string' || !to.startsWith('/')) throw Error('a second load takes a path of the same origin, beginning with /: ' + to);
      const what = 'the load of ' + to; await watch.leave(); const left = (await watch.close(what)).outside;
      const asks = to.includes('studyFrame=') ? to : levelPath(to); // a live address names the level; a still one does not
      const next = await arrive(asks, screen); watch.reopen(next.tree, what, {address: origin + asks, http: next.http, restSettled: next.rest.settled});
      return {rest: next.rest, quiet: next.tree.quiet, left};
    };
    await work(page, save, {rest, quiet, act, load: second});
    await watch.leave(); await watch.close('the end of the reading');
    await afterReading(page, load.tree);
  } catch (e) { faults.push(String(e.message ?? e).split('\n')[0].slice(0, 300)); }
  finally { await page.close().catch(() => {}); }
  return {id, code, path, viewport, reading, started, ended: new Date().toISOString(), load, files, faults};
}
