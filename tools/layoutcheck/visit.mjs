// atRest runs in the page: it waits until no animation with an end is running, or for limitMs,
// and says what is still running then. Element numbers are the census's own.
export function atRest(limitMs) {
  return new Promise(resolve => {
    const t0 = performance.now(), all = [...document.body.querySelectorAll('*')];
    const timing = a => { try { return a.effect.getComputedTiming(); } catch { return {}; } };
    const look = () => {
      const run = document.getAnimations().filter(a => a.playState === 'running'), finite = run.filter(a => Number.isFinite(timing(a).endTime));
      const waited = Math.round(performance.now() - t0);
      if (finite.length && waited < limitMs) return setTimeout(look, 50);
      resolve({waitedMs: waited, limitMs, settled: !finite.length, running: run.slice(0, 60).map(a => {
        let properties = []; try { properties = [...new Set(a.effect.getKeyframes().flatMap(k => Object.keys(k)))].filter(k => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)); } catch { /* no keyframes to read */ }
        return {target: all.indexOf(a.effect && a.effect.target), name: a.animationName || a.transitionProperty || a.id || '', endless: !Number.isFinite(timing(a).endTime), properties};
      })});
    };
    look();
  });
}
export const REST_MS = 5000;
// visit: one address at one size in a real browser. Writes what it saw
// (census, picture, digit probe) into the run's directory and returns the
// names and SHA-256 of those files. It judges nothing.
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {census, figureProbe} from './census.mjs';
import {decode} from './ink.mjs';
import {changedIn, seenTwice, stoodFrom, BEAT_MIN_PX, BEAT_STILL_MS} from './outline.mjs';
import {hadTheWord, levelSeen, listenForTree, settle, treeSeen, QUIET_MS, QUIET_BOUND_MS, OWN_MARK} from './tree.mjs';
import {readoutSaid, READOUT_TAKES, takeHeld, takeBeat, takeLevel, inPage, LEVEL, levelPath} from './readout.mjs';
import {readRest, restAsk} from './rest.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
// A picture must not change the page. By default the picture-taker adds a style to the page to hide the text caret and
// takes it away again; on 4 December 2026 that alone made a card's fill differ from one picture to the next.
const SHOT = {type: 'png', caret: 'initial'};
// The beating check (lead's ruling 14, 4 December 2026, 5:46 PM MT): "wait for two priorbeat:drawn events with different
// frame.timeMs, bounded at 5 s, then compare inside the outline; with reduced motion on as well. The judge visits before any
// control event." The bound was raised by the lead at 7:02 PM MT the same day: "10 s granted, provisional until a real
// graphics card; print the longest gap seen." The judge sends the page no pointer, key or scroll in these visits.
export const BEAT_BOUND_MS = 10000;
// Set before any script of the page runs: a listener on the document for the scene's own event. It keeps the frame facts of
// each event and when it came, in a list the page's own code has no name for. It changes nothing the page reads.
const listenForDrawn = () => {
  const log = []; Object.defineProperty(window, '__layoutcheckDrawn', {value: log, enumerable: false});
  document.addEventListener('priorbeat:drawn', e => { const f = (e.detail && e.detail.frame) || {};
    log.push({at: Math.round(performance.now() * 10) / 10, index: f.index ?? null, timeMs: f.timeMs ?? null, frozen: f.frozen ?? null}); }, true);
};
// take: readout.mjs's takeBeat, sent in with this function's text (readout.mjs, inPage).
const readBeatWith = take => { const h = document.getElementById('priorbeat-heart'), log = window.__layoutcheckDrawn || []; let q = null;
  try { q = h && typeof h.priorbeatReadout === 'function' ? h.priorbeatReadout() : null; } catch (e) { q = {error: String(e).slice(0, 200)}; }
  return {at: Math.round(performance.now() * 10) / 10, events: log.length, last: log.length ? log[log.length - 1] : null,
    readout: q ? (q.error ? {error: q.error} : take(q)) : null}; };
const readBeat = inPage(readBeatWith, takeBeat);
// Pictures of the untouched page, each cut to the heart's host (#priorbeat-heart) inside the window, or closer (see clip below).
// Picture a lies between two readings of the event list. Picture b1 is taken only after at least two more events have come
// and the last of them carries a later frame.timeMs than any seen up to picture a, so a and b1 cannot be of one frame.
// A heart can rest between beats, so one pair a moment apart may show no change on a heart that does beat; and one change
// alone can be something arriving on the page (lead, 5 December 2026, 3:37 AM MT: the change is to be seen twice). So further
// pictures are taken once the scene's time has gone on by BEAT_LATER_MS[0] and by BEAT_LATER_MS[1], and, where a change was seen
// once only, BEAT_STILL_MS after it (see `next` below); all inside the one bound. The count made here only decides how many
// pictures are taken. What changed, and where, is measured later from the saved files.
export const BEAT_LATER_MS = [600, 1500], BEAT_MAX_LATER = 6;
// BEAT_MIN_PX and BEAT_STILL_MS are the judge's own figures (outline.mjs); here they only decide how many pictures are saved, the
// judge decides from the pictures kept.
// Every answer the readout gave while the beating check asked it, for the version guard (readout.mjs).
const beatAnswers = probe => [probe.a, ...probe.later].flatMap(p => [p.before, p.after]).map(x => x.readout);
async function beatProbe(page, save, suffix, boundMs) {
  // Where the scene's readout gives the heart's box, the pictures are cut to that box and 24 px around it, inside the host: they are smaller,
  // and the judge compares inside the box only. With no readout they are the whole host.
  const clip = await page.evaluate(() => { const h = document.getElementById('priorbeat-heart'), r = h && h.getBoundingClientRect();
    if (!r) return null; let l = Math.max(0, Math.floor(r.left)), t = Math.max(0, Math.floor(r.top)), ri = Math.min(innerWidth, Math.ceil(r.right)), b = Math.min(innerHeight, Math.ceil(r.bottom));
    let o = null; try { o = typeof h.priorbeatReadout === 'function' ? h.priorbeatReadout()?.heart?.outline : null; } catch {}
    if (!(Array.isArray(o) && o.length === 4 && o.every(Number.isFinite) && o[2] > o[0] && o[3] > o[1])) o = null;
    try { if (o) { l = Math.max(l, Math.floor(o[0]) - 24); t = Math.max(t, Math.floor(o[1]) - 24); ri = Math.min(ri, Math.ceil(o[2]) + 24); b = Math.min(b, Math.ceil(o[3]) + 24); } } catch {}
    return ri - l >= 1 && b - t >= 1 ? {x: l, y: t, width: ri - l, height: b - t, ...(o ? {outline: o} : {})} : null; });
  const box = clip?.outline ? [clip.outline[0] - clip.x, clip.outline[1] - clip.y, clip.outline[2] - clip.x, clip.outline[3] - clip.y] : null;
  const shot = () => page.screenshot(clip ? {...SHOT, clip: {x: clip.x, y: clip.y, width: clip.width, height: clip.height}} : SHOT);
  const a = {before: await page.evaluate(readBeat)}, aBytes = await shot(); save(suffix + '.a.png', aBytes); a.after = await page.evaluate(readBeat);
  const started = Date.now(), t0 = a.after.last ? a.after.last.timeMs : null, n0 = a.after.events, later = [], pics = [], pairs = [];
  let timedOut = false, stopped = null, blind = false;
  // Which scene time the next picture waits for. First the three fixed ones. After them, while a change has not been seen twice,
  // one more picture BEAT_STILL_MS after the last picture a change was seen up to, so that the judge can say "it changed once
  // and then stood" from pictures and not leave it unproven. With no box from the readout the visit cannot see a change: it then
  // takes one such picture after the last fixed one. At most BEAT_MAX_LATER later pictures in all.
  const next = () => {
    if (later.length <= BEAT_LATER_MS.length) return [0, ...BEAT_LATER_MS][later.length];
    if (t0 === null) return null;
    const from = box ? stoodFrom(pairs, pics.length, BEAT_MIN_PX) : later.length, t = from ? later[from - 1].after.last?.timeMs ?? null : t0, seen = later[later.length - 1].before.last?.timeMs ?? null;
    if (t === null || seen === null || (!box && blind) || seen - t >= BEAT_STILL_MS) return null;
    blind = !box; return t + BEAT_STILL_MS - t0;
  };
  while (later.length < BEAT_MAX_LATER) {
    const add = next(), left = boundMs - (Date.now() - started);
    if (add === null) { stopped = box ? 'the scene\'s time ran ' + BEAT_STILL_MS + ' ms past the last picture a change was seen up to (or past the first picture, where none was seen)' : 'no box from the readout: every fixed picture and one ' + BEAT_STILL_MS + ' ms of scene time after the last were taken'; break; }
    if (left <= 0) { timedOut = true; break; }
    try { await page.waitForFunction(([n, t, add]) => { const l = window.__layoutcheckDrawn || [], x = l[l.length - 1]; return l.length >= n + 2 && x.timeMs !== null && (t === null || x.timeMs >= t + add) && (t === null || x.timeMs > t); },
      [n0, t0, add], {timeout: left, polling: 50}); } catch { timedOut = true; break; }
    const k = later.length, b = {before: await page.evaluate(readBeat)}, bytes = await shot(); save(suffix + '.b' + (k + 1) + '.png', bytes); b.after = await page.evaluate(readBeat);
    later.push({...b, file: suffix + '.b' + (k + 1) + '.png', sameBytesAsFirst: bytes.equals(aBytes), askedSceneMs: t0 === null ? null : t0 + add});
    // The later pictures are left out only when the pictures so far already show a change twice inside the heart's box. The visit
    // can say that only when the scene's readout gave the box; with no readout a change may lie beside the heart, so all are taken.
    if (box) {
      if (!pics.length) pics.push(await decode(aBytes));
      const pic = await decode(bytes); pics.forEach((q, i) => pairs.push({from: i, to: pics.length, pixels: changedIn({a: q, b: pic, box}).pixels})); pics.push(pic);
      if (seenTwice(pairs, BEAT_MIN_PX)) { stopped = 'a change was seen twice'; break; }
    }
  }
  if (stopped === null && !timedOut) stopped = BEAT_MAX_LATER + ' later pictures were taken';
  const waitedMs = Date.now() - started;
  const end = await page.evaluate(() => { const l = window.__layoutcheckDrawn || []; let gap = null; for (let k = 1; k < l.length; k++) { const d = Math.round((l[k].at - l[k - 1].at) * 10) / 10; if (gap === null || d > gap.ms) gap = {ms: d, afterEvent: k, atMs: l[k - 1].at}; }
    return {events: l.length, times: [...new Set(l.map(e => e.timeMs))].length, frozenSeen: l.some(e => e.frozen === true), firstEventAtMs: l.length ? l[0].at : null, longestGap: gap, first: l.slice(0, 12), last: l.slice(-12)}; });
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const out = {boundMs, laterMs: BEAT_LATER_MS, stillMs: BEAT_STILL_MS, clip, reducedMotion: reduced, a, later, waitedMs, timedOut, stopped, eventsSinceFirstPicture: end.events - n0, end};
  save(suffix + '.json', Buffer.from(JSON.stringify(out)));
  return out;
}
export const browserPath = () => process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome';
export const browserFlags = ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--no-first-run', '--disable-background-networking'];
// The watch on the tree (tree.mjs) is set before any script of the page runs, in every page the judge opens. It is told the
// exact text of the judge's own style tags so that it does not count them.
export const watchTree = page => page.addInitScript(listenForTree, {styles: ownStyles, mark: OWN_MARK});
// BEFORE A READING (lead, 5 December 2026, 3:48, 4:09 and 4:17 AM MT). The judge does not say that nothing more is coming: that
// is the product's own word, its ready mark. The judge's part is to take its reading on a still page. So it waits, bounded,
// until the mark stands, nothing counted has changed for QUIET_MS and every img of the page is complete (tree.mjs, settle).
// Where the wait ends with the mark taken down, it waits for the mark again under the bound the first wait for it had, and
// then for the quiet again: a reading begins only while the mark stands.
// THE ORDER (lead, 5 December 2026, 4:38 AM MT, and for rest 9:01, 9:16 and 9:51 AM MT): the mark, which the visit has waited for
// before it comes here; then the rest reader (rest.mjs, readRest): its bounded wait until one look finds the three true: the
// readout's two words (the page owes its picture nothing more; it is at rest) and the label layer's word held or none (at once
// for the readout's two where there is no readout or the readout has no such word; the layer's word is asked all the same); then the quiet; then the look at the level; then, as the
// LAST thing before the reading, the reader's one look in one call. A look that is not at rest goes back to the wait under
// what is left of the same bound, and the quiet and the level are taken again; with the bound used up the reading is begun
// and is void (tree.mjs, waitVoids). A mark that is down at the end of the wait or of the quiet sends the visit back to the
// mark, and all of it is taken again under a bound begun again.
// from: only after a press made through the kit (reading-kit.mjs, act): the moment the press's function returned, from which
// the quiet is counted at the earliest (tree.mjs, settle).
// THE LEVEL (lead, 5 December 2026, 8:11 AM MT; readout.mjs, THE LEVEL): when the quiet has been had, which is when the reading
// begins, the page is looked at once for whether its address names the level, quality.held, canvas.pixelRatio and the length
// of quality.log (tree.mjs, levelSeen); afterReading looks once more. The two looks go into the record as
// load.tree.fallback {atStart, atEnd}: a step between them voids the reading (tree.mjs, stepOf), and a named address whose
// readout does not say quality.held true at either refuses the view (readout.mjs, readoutRefusal).
export const levelAsk = inPage(levelSeen, takeLevel, LEVEL.word, LEVEL.value);
export async function beforeReading(page, readyMs, from = null) {
  const until = Date.now() + readyMs; let quiet, atStart, again = 0;
  const rest = await readRest(page, {quiet: async wait => {
    quiet = wait.markStands ? await page.evaluate(settle, [QUIET_MS, QUIET_BOUND_MS, from]) : null;
    if (quiet && quiet.markStands) { atStart = await page.evaluate(levelAsk); return true; }
    await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({state: 'attached', timeout: Math.max(1, until - Date.now())});
    again++; return false;
  }});
  // WHAT THE RECORD HOLDS. settled: the reader's wait, with the keys the wait on the readout's word had. atReading: the reader's
  // look, where the readout has that word (a page read with the quiet alone has none here, as before). rest: the look
  // itself, taken last before the reading, and the same look taken first after it (afterReading). The reading began when the
  // quiet ended; the look at the level and the reader's look fall inside it, and neither changes the page.
  return {settled: rest.wait, quiet: {...quiet, waitedForTheMarkAgain: again}, atReading: hadTheWord(rest.look) ? rest.look : null, rest: {atStart: rest.look, atEnd: null, boundMs: rest.wait.boundMs, backToTheWait: rest.backToTheWait},
    reading: {beganAtMs: quiet.endedAtMs, endedAtMs: null}, openAfterReadingMs: null, fallback: {atStart, atEnd: null}, end: null};
}
// AFTER IT, as the last thing done on the page: when the reading ended, and everything the watch saw, with what it saw after
// the reading began. A counted change after that moment voids the reading (tree.mjs, voidOf). The page is closed next, so a
// change that lands later is not seen by the judge.
export async function afterReading(page, tree) {
  // First of all, the rest reader's look once more (lead, 9:16 AM MT: "the same look once more as the first thing after the
  // reading"), unless the reading's kit has taken it already (tree.mjs, workWatch).
  if (tree.rest && tree.rest.atEnd === null) tree.rest.atEnd = await page.evaluate(restAsk);
  tree.reading.endedAtMs = await page.evaluate(() => Math.round(performance.now() * 10) / 10);
  // The second look at the level, unless the reading's kit has taken it already (tree.mjs, workWatch).
  if (tree.fallback && tree.fallback.atEnd === null) tree.fallback.atEnd = await page.evaluate(levelAsk);
  tree.end = await page.evaluate(treeSeen, tree.reading.beganAtMs);
  tree.openAfterReadingMs = tree.end.watching ? Math.round((tree.end.nowMs - tree.reading.endedAtMs) * 10) / 10 : null;
}
export const launch = () => chromium.launch({executablePath: browserPath(), headless: true, args: browserFlags});

export async function visit(browser, {origin, path, code, viewport, id, dir, readyMs = 150000, beatMs = BEAT_BOUND_MS}) {
  const started = new Date().toISOString(), name = id.replaceAll('/', '-'), files = [], faults = [];
  const asked = levelPath(path); // the screen's address with its level named (readout.mjs, THE LEVEL)
  const load = {address: origin + asked, askedPath: asked, level: {...LEVEL, inTheAddress: true}, http: null, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []};
  const save = (suffix, bytes) => { const file = name + suffix; writeFileSync(join(dir, file), bytes, {flag: 'wx'}); files.push({name: file, bytes: bytes.length, sha256: sha(bytes)}); return file; };
  const page = await browser.newPage({viewport: {width: viewport.width, height: viewport.height}, deviceScaleFactor: 1});
  let fonts = null;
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
    await page.addInitScript(listenForDrawn);
    await watchTree(page);
    const response = await page.goto(origin + asked, {waitUntil: 'domcontentloaded'});
    load.http = response ? response.status() : null;
    await page.locator('main[data-screen="' + code + '"]').first().waitFor({state: 'attached'});
    await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({state: 'attached'});
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForTimeout(400);
    const rest = await page.evaluate(atRest, REST_MS);
    load.tree = await beforeReading(page, readyMs);
    const u = new URL(page.url()); load.finalPath = u.pathname + u.search;
    const seen = await page.evaluate(census); seen.rest = rest;
    save('.census.json', Buffer.from(JSON.stringify(seen)));
    save('.png', await page.screenshot(SHOT));
    // The font the browser really used, for one text parent of each family, weight and style.
    try {
      const cdp = await page.context().newCDPSession(page), groups = new Map();
      for (const r of seen.runs) { const k = [r.style.fontFamily, r.style.fontWeight, r.style.fontStyle].join('|'); if (!groups.has(k)) groups.set(k, r.parent); }
      await cdp.send('DOM.enable'); await cdp.send('CSS.enable'); await cdp.send('DOM.getDocument', {depth: 0});
      fonts = [];
      for (const [key, i] of groups) {
        const {result} = await cdp.send('Runtime.evaluate', {expression: 'document.body.querySelectorAll("*")[' + i + ']'});
        const {nodeId} = await cdp.send('DOM.requestNode', {objectId: result.objectId});
        const {fonts: used} = await cdp.send('CSS.getPlatformFontsForNode', {nodeId});
        fonts.push({style: key, used: used.map(f => ({family: f.familyName, postScript: f.postScriptName, custom: f.isCustomFont, glyphs: f.glyphCount}))});
      }
      await cdp.detach();
    } catch (e) { fonts = {error: String(e.message).slice(0, 200)}; }
    // One parent for each text style; see figureProbe.
    const styles = new Map();
    // Text scrolled out of view has a style too: its capital height is wanted when the judge scrolls it into view.
    for (const r of [...seen.runs, ...seen.outOfView.filter(o => o.style && o.parent >= 0)]) { const k = JSON.stringify([r.style.fontFamily, r.style.fontSize, r.style.fontWeight, r.style.fontStyle, r.style.fontVariantNumeric, r.style.fontFeatureSettings, r.style.letterSpacing]); if (!styles.has(k)) styles.set(k, r.parent); }
    const probe = await page.evaluate(figureProbe, [...styles.values()]);
    save('.probe.json', Buffer.from(JSON.stringify({fonts, styles: [...styles.keys()].map((k, n) => ({style: JSON.parse(k), ...probe[n]}))})));
    // Last on this page: does the heart beat, untouched? Up to here the judge has read the page and, for the digit probe, put one
    // measuring span into each text style's parent and taken it out again. It has sent no pointer, key or scroll.
    Object.assign(load, readoutSaid(beatAnswers(await beatProbe(page, save, '.beat', beatMs))));
    await afterReading(page, load.tree);
  } catch (e) { faults.push(String(e.message ?? e).split('\n')[0].slice(0, 300)); }
  finally { await page.close().catch(() => {}); }
  return {id, code, path, viewport, started, ended: new Date().toISOString(), load, files, faults};
}

// reducedVisit: the plain address once more, in a page that asks for reduced motion. Only the beating check is made there.
export async function reducedVisit(browser, {origin, path, code, viewport, id, dir, readyMs = 150000, beatMs = BEAT_BOUND_MS}) {
  const started = new Date().toISOString(), name = id.replaceAll('/', '-'), files = [], faults = [];
  const asked = levelPath(path); // the screen's address with its level named (readout.mjs, THE LEVEL)
  const load = {address: origin + asked, askedPath: asked, level: {...LEVEL, inTheAddress: true}, http: null, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []};
  const save = (suffix, bytes) => { const file = name + suffix; writeFileSync(join(dir, file), bytes, {flag: 'wx'}); files.push({name: file, bytes: bytes.length, sha256: sha(bytes)}); return file; };
  const page = await browser.newPage({viewport: {width: viewport.width, height: viewport.height}, deviceScaleFactor: 1, reducedMotion: 'reduce'});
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
    await page.addInitScript(listenForDrawn);
    await watchTree(page);
    const response = await page.goto(origin + asked, {waitUntil: 'domcontentloaded'});
    load.http = response ? response.status() : null;
    await page.locator('main[data-screen="' + code + '"]').first().waitFor({state: 'attached'});
    await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({state: 'attached'});
    const u = new URL(page.url()); load.finalPath = u.pathname + u.search;
    load.tree = await beforeReading(page, readyMs);
    Object.assign(load, readoutSaid(beatAnswers(await beatProbe(page, save, '.reduced.beat', beatMs))));
    await afterReading(page, load.tree);
  } catch (e) { faults.push(String(e.message ?? e).split('\n')[0].slice(0, 300)); }
  finally { await page.close().catch(() => {}); }
  return {id, code, path, viewport, started, ended: new Date().toISOString(), load, files, faults};
}

// stillVisit: the same screen at its frozen address (?studyFrame=N), where nothing moves.
// It saves a census with the box of every character, two pictures a moment apart
// (to show stillness), and a third taken after a style of the judge's own has made
// the fill of all text transparent. The difference between the first and the third
// is the ink the text really painted. It judges nothing.
export const hideText = '*,*::before,*::after{-webkit-text-fill-color:transparent!important;-webkit-text-stroke-color:transparent!important;text-shadow:none!important;transition:none!important}';
// A fourth picture is taken after every canvas is hidden as well: where it differs from the third, a canvas painted.
export const hideCanvas = 'canvas{visibility:hidden!important}';
// Two more pictures are taken with every marked element hidden but the stage and whatever holds the heart's own host (lead, 5 December
// 2026, 5:34 PM MT, panelZones/panels-outside-heart-outline): first with the canvases hidden still, then with them shown. Where those
// two differ the heart is drawn, whole, whatever stood over it; where a picture changed when the marks were hidden, a mark painted.
// It hides by opacity alone. The tree watch calls a text node hidden by visibility and display (tree.mjs), and this touches neither,
// so what counts as a change on the page is as it was; opacity moves no box. It is put in and taken out while hideText is in, whose
// `transition:none` keeps the page's own fades from running on it.
export const hideMarked = '[data-layout-role]:not([data-layout-role="stage"]):not(#priorbeat-heart):not(:has(#priorbeat-heart)),[data-hairline-part]:not(#priorbeat-heart):not(:has(#priorbeat-heart)){opacity:0!important}';
// Every style tag the judge itself puts into a page, by its exact text: the tree watch does not see them (tree.mjs, listenForTree).
export const ownStyles = [hideText, hideCanvas, hideMarked];
export const stillPath = (path, frame = 0) => path + (path.includes('?') ? '&' : '?') + 'studyFrame=' + frame;
// Lead's rulings (4 December 2026, about 4:45 PM MT, (b) and (c)): a surface or text cut by a clipping box is allowed only where
// that box is its own panel's or sheet's scrolling box and the thing can be scrolled into view. "The judge proves it by scrolling
// the box and measuring there." So, after everything that only reads, each scrolling box the census found is set to stops half
// its own height (or width) apart, from its start to its end. At each stop the page is read again and two pictures are taken of
// the box, one as it is and one with the text hidden. Then the box is put back where it stood. The box is set by its scroll
// position; no pointer, key or wheel is sent.
export const SCROLL = {boxesMax: 8, stopsMax: 40};
async function scrollVisit(page, save, seen, {textStyle}) {
  const found = seen.scrollers ?? [], out = {found: found.length, boxesMax: SCROLL.boxesMax, stopsMax: SCROLL.stopsMax, boxes: []};
  const frames = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  for (const [n, s] of found.slice(0, SCROLL.boxesMax).entries()) {
    const maxX = Math.max(0, s.content[0] - s.client[0]), maxY = Math.max(0, s.content[1] - s.client[1]), goes = [['auto', 'scroll'].includes(s.overflow[0]) && maxX > 1, ['auto', 'scroll'].includes(s.overflow[1]) && maxY > 1];
    const line = (max, step) => { const v = []; for (let p = 0; p < max; p += Math.max(1, Math.floor(step / 2))) v.push(p); v.push(max); return v; };
    // Down first with the box at its left edge, then across with it at its top. A box that goes both ways is not read in its far corner.
    let stops = [...(goes[1] ? line(maxY, s.client[1]).map(y => [0, y]) : []), ...(goes[0] ? line(maxX, s.client[0]).filter(x => x > 0 || !goes[1]).map(x => [x, 0]) : [])];
    const wanted = stops.length; stops = stops.slice(0, SCROLL.stopsMax);
    const row = {n, i: s.i, desc: s.desc, role: s.role, markedBy: s.markedBy, started: s.at, client: s.client, content: s.content, goes, stopsWanted: wanted, stops: [], putBack: null, bothWays: goes[0] && goes[1]};
    out.boxes.push(row);
    for (const [k, [x, y]] of stops.entries()) {
      const at = await page.evaluate(([i, x, y]) => { const e = document.body.querySelectorAll('*')[i]; e.scrollTo({left: x, top: y, behavior: 'instant'}); return [e.scrollLeft, e.scrollTop]; }, [s.i, x, y]);
      await frames();
      const c = await page.evaluate(census, {chars: true}), me = c.scrollers.find(q => q.i === s.i) ?? null, b = me?.box ?? s.box;
      const clip = {x: Math.max(0, Math.floor(b[0])), y: Math.max(0, Math.floor(b[1]))}; clip.width = Math.min(c.viewport[0], Math.ceil(b[2])) - clip.x; clip.height = Math.min(c.viewport[1], Math.ceil(b[3])) - clip.y;
      const inside = q => q.ancestors?.includes(s.i), stop = {k, asked: [x, y], at, sameBoxAsBefore: !!me && me.desc === s.desc, clip: clip.width >= 1 && clip.height >= 1 ? clip : null, inner: me?.inner ?? null, elementCount: c.elementCount,
        elements: c.elements.filter(inside), runs: c.runs.filter(inside), outOfView: c.outOfView.filter(inside), shown: null, hidden: null, hiddenAgain: null};
      if (stop.clip) {
        const tag = '.scroll.' + n + '.' + k;
        stop.shown = save(tag + '.a.png', await page.screenshot({...SHOT, clip}));
        const style = await page.addStyleTag({content: textStyle}); await frames();
        stop.hidden = save(tag + '.b.png', await page.screenshot({...SHOT, clip}));
        // The text hidden, once more a moment later: where the two differ, the page changes without the text (the edge ruling, ink.mjs).
        await frames(); stop.hiddenAgain = save(tag + '.b2.png', await page.screenshot({...SHOT, clip}));
        await style.evaluate(e => e.remove()); await frames();
      }
      row.stops.push(stop);
    }
    row.putBack = await page.evaluate(([i, x, y]) => { const e = document.body.querySelectorAll('*')[i]; e.scrollTo({left: x, top: y, behavior: 'instant'}); return [e.scrollLeft, e.scrollTop]; }, [s.i, ...s.at]);
  }
  save('.still.scroll.json', Buffer.from(JSON.stringify(out)));
  return {found: out.found, boxes: out.boxes.map(b => ({n: b.n, desc: b.desc, stops: b.stops.length, stopsWanted: b.stopsWanted}))};
}

export async function stillVisit(browser, {origin, path, code, viewport, id, dir, frame = 0, readyMs = 150000}) {
  const started = new Date().toISOString(), name = id.replaceAll('/', '-'), files = [], faults = [], address = stillPath(path, frame);
  const load = {address: origin + address, askedPath: address, level: {...LEVEL, inTheAddress: false}, http: null, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []};
  const save = (suffix, bytes) => { const file = name + suffix; writeFileSync(join(dir, file), bytes, {flag: 'wx'}); files.push({name: file, bytes: bytes.length, sha256: sha(bytes)}); return file; };
  const page = await browser.newPage({viewport: {width: viewport.width, height: viewport.height}, deviceScaleFactor: 1});
  let scrolled = null;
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
    load.tree = await beforeReading(page, readyMs);
    const u = new URL(page.url()); load.finalPath = u.pathname + u.search;
    const seen = await page.evaluate(census, {chars: true}); seen.rest = rest;
    save('.still.census.json', Buffer.from(JSON.stringify(seen)));
    // What the scene says of itself, read before the first picture and again after the last. A claim: the judge checks it against its pictures.
    // The parts taken are readout.mjs's list (READOUT_TAKES.held) and no other.
    const readout = () => page.evaluate(inPage((take, keys) => { const h = document.getElementById('priorbeat-heart');
      if (!h || typeof h.priorbeatReadout !== 'function') return null;
      try { return take(h.priorbeatReadout(), keys); } catch (e) { return {error: String(e).slice(0, 200)}; } }, takeHeld, READOUT_TAKES.held));
    const said = {before: await readout(), after: null};
    save('.still.a1.png', await page.screenshot(SHOT));
    await page.waitForTimeout(300);
    save('.still.a2.png', await page.screenshot(SHOT));
    const textStyle = await page.addStyleTag({content: hideText});
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    save('.still.b.png', await page.screenshot(SHOT));
    const canvasStyle = await page.addStyleTag({content: hideCanvas});
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    save('.still.c.png', await page.screenshot(SHOT));
    // The marked elements hidden as well (e), then the canvases shown again (d): see hideMarked.
    const markedStyle = await page.addStyleTag({content: hideMarked});
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    save('.still.e.png', await page.screenshot(SHOT));
    await canvasStyle.evaluate(n => n.remove());
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    save('.still.d.png', await page.screenshot(SHOT));
    // Last, the styles of the judge's own are taken away again: the marks' first, while hideText still holds the page's fades, then
    // hideText. On a page that holds still this picture equals the first; where it does not, what was read there between the pictures
    // proves nothing.
    await markedStyle.evaluate(n => n.remove());
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await textStyle.evaluate(n => n.remove());
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    save('.still.a3.png', await page.screenshot(SHOT));
    said.after = await readout();
    save('.still.readout.json', Buffer.from(JSON.stringify(said)));
    Object.assign(load, readoutSaid([said.before, said.after]));
    // Last of all on this page, and the first thing the judge does to it: each scrolling box is scrolled through and read at each stop.
    scrolled = await scrollVisit(page, save, seen, {textStyle: hideText});
    await afterReading(page, load.tree);
  } catch (e) { faults.push(String(e.message ?? e).split('\n')[0].slice(0, 300)); }
  finally { await page.close().catch(() => {}); }
  return {id, code, path: address, frame, viewport, started, ended: new Date().toISOString(), load, files, faults, hideText, hideCanvas, hideMarked, scrolled};
}
