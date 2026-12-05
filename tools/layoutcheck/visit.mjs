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

const sha = b => createHash('sha256').update(b).digest('hex');
// A picture must not change the page. By default the picture-taker adds a style to the page to hide the text caret and
// takes it away again; on 4 December 2026 that alone made a card's fill differ from one picture to the next.
const SHOT = {type: 'png', caret: 'initial'};
export const browserPath = () => process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome';
export const browserFlags = ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  '--no-first-run', '--disable-background-networking'];
export const launch = () => chromium.launch({executablePath: browserPath(), headless: true, args: browserFlags});

export async function visit(browser, {origin, path, code, viewport, id, dir, readyMs = 150000}) {
  const started = new Date().toISOString(), name = id.replaceAll('/', '-'), files = [], faults = [];
  const load = {address: origin + path, http: null, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []};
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
    const response = await page.goto(origin + path, {waitUntil: 'domcontentloaded'});
    load.http = response ? response.status() : null;
    await page.locator('main[data-screen="' + code + '"]').first().waitFor({state: 'attached'});
    await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({state: 'attached'});
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForTimeout(400);
    const rest = await page.evaluate(atRest, REST_MS);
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
    for (const r of seen.runs) { const k = JSON.stringify([r.style.fontFamily, r.style.fontSize, r.style.fontWeight, r.style.fontStyle, r.style.fontVariantNumeric, r.style.fontFeatureSettings, r.style.letterSpacing]); if (!styles.has(k)) styles.set(k, r.parent); }
    const probe = await page.evaluate(figureProbe, [...styles.values()]);
    save('.probe.json', Buffer.from(JSON.stringify({fonts, styles: [...styles.keys()].map((k, n) => ({style: JSON.parse(k), ...probe[n]}))})));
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
export const stillPath = (path, frame = 0) => path + (path.includes('?') ? '&' : '?') + 'studyFrame=' + frame;
export async function stillVisit(browser, {origin, path, code, viewport, id, dir, frame = 0, readyMs = 150000}) {
  const started = new Date().toISOString(), name = id.replaceAll('/', '-'), files = [], faults = [], address = stillPath(path, frame);
  const load = {address: origin + address, http: null, finalPath: null, pageErrors: [], consoleErrors: [], failedRequests: [], badResponses: [], outsideRequests: []};
  const save = (suffix, bytes) => { const file = name + suffix; writeFileSync(join(dir, file), bytes, {flag: 'wx'}); files.push({name: file, bytes: bytes.length, sha256: sha(bytes)}); return file; };
  const page = await browser.newPage({viewport: {width: viewport.width, height: viewport.height}, deviceScaleFactor: 1});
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
    const response = await page.goto(origin + address, {waitUntil: 'domcontentloaded'});
    load.http = response ? response.status() : null;
    await page.locator('main[data-screen="' + code + '"]').first().waitFor({state: 'attached'});
    await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({state: 'attached'});
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForTimeout(400);
    const rest = await page.evaluate(atRest, REST_MS);
    const u = new URL(page.url()); load.finalPath = u.pathname + u.search;
    const seen = await page.evaluate(census, {chars: true}); seen.rest = rest;
    save('.still.census.json', Buffer.from(JSON.stringify(seen)));
    // What the scene says of itself, read before the first picture and again after the last. A claim: the judge checks it against its pictures.
    const readout = () => page.evaluate(() => { const h = document.getElementById('priorbeat-heart');
      if (!h || typeof h.priorbeatReadout !== 'function') return null;
      try { const q = h.priorbeatReadout(); return {version: q.version ?? null, frame: q.frame ?? null, heart: q.heart ?? null, camera: q.camera ?? null, floor: q.floor ?? null, canvas: q.canvas ?? null}; } catch (e) { return {error: String(e).slice(0, 200)}; } });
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
    // Last, both styles of the judge's own are taken away again. On a page that holds still this picture equals the first;
    // where it does not, what was read there between the pictures proves nothing.
    await textStyle.evaluate(n => n.remove()); await canvasStyle.evaluate(n => n.remove());
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    save('.still.a3.png', await page.screenshot(SHOT));
    said.after = await readout();
    save('.still.readout.json', Buffer.from(JSON.stringify(said)));
  } catch (e) { faults.push(String(e.message ?? e).split('\n')[0].slice(0, 300)); }
  finally { await page.close().catch(() => {}); }
  return {id, code, path: address, frame, viewport, started, ended: new Date().toISOString(), load, files, faults, hideText, hideCanvas};
}
