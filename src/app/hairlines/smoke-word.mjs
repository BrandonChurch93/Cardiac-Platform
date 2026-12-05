// The layer's word, BUILT: the dist of the checkout, served by vite's preview. No site, frame, row or press is made up
// here, so nothing in it is FIXTURE. It reads whether `data-hairlines` on the layer's own element says what is so.
//
// At each of the four sizes, on FI-4 (labels at rest) and PL-2 (none), a page that moves from load and a page held for
// study (?studyFrame), plain and with less motion asked for, it reads:
//   (a) the first markup the server sends: where it holds the layer, the word is there, once, as `pending`; where it
//       holds no layer (the application's screens are made in the browser) that is printed, and the word is read from
//       the moment the layer is in the page;
//   (b) in the page, after every drawn picture (in a microtask of the picture's own event, so after the layer has
//       handled it): the word, whether the picture carried an envelope, and every part of the layer with its state;
//   (c) by a MutationObserver over the layer: every change of the word, every part put in or taken out, every part's
//       attribute or text whose value changed, each with the word that stood when the change was made.
// It then judges:
//   - the word is always one of the three and is never taken off, and exactly one element in the document carries it;
//   - `held` after a picture: that picture carried an envelope and every part reads data-hairline-state="held";
//   - `none` after a picture: no part is in the page; and on a screen with labels at rest it is a fault once an
//     envelope has come;
//   - a picture without an envelope on a screen that owes something: the word is not `held` and no part is in the page;
//   - while the word is `held` or `none` no part is put in or taken out, and no part's opacity, state, far end, size
//     or text changes. The dot's end of a line and a dot's place (x1, y1, cx, cy) are counted and NOT judged on a
//     moving page: they follow the tissue. On a held page they are judged too;
//   - the word comes to `held` (FI-4) or `none` (PL-2), and after it has, it leaves that word only at a picture
//     that carried no envelope, and is that word again at the end.
// A page is read until a picture with an envelope has come and the word is the one waited for (a fault if that takes
// more than 60 s), and then for HAIRLINE_SMOKE_READ_MS more (default 3000): the script waits for the word as a
// reader would, and for no time of its own.
// It prints, and does not judge, the times: first picture, first picture with an envelope, first part put in, first
// `held`, each in ms from the page's time origin.
//
// And once at each size, on the first screen with labels at rest, in a browser started with WebGL refused: the heart's
// element says it could not start, and the word must be `none` and on one element.
//
// NOT READ HERE: a label opened by a press or a rest (the product has no spot of its own yet); the tests beside
// word.ts hold that path against the labels' real lives (motion.ts).
//
// Run after `npm run build`, from the repo root:
//   node src/app/hairlines/smoke-word.mjs <new folder outside the repo>
// HAIRLINE_SMOKE_SIZES (wide,medium,tablet,phone), HAIRLINE_SMOKE_SCREENS (codes), HAIRLINE_SMOKE_PAGES (moving,held)
// and HAIRLINE_SMOKE_MOTION (plain,reduced) narrow it.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {execFileSync} from 'node:child_process';

const out = resolve(process.argv[2] ?? '');
if (!process.argv[2] || existsSync(out) || out.startsWith(resolve('.') + '/')) throw Error('Give a new folder outside the repo');
mkdirSync(out, {recursive: true});
const cfg = JSON.parse(readFileSync('config/showcase.json', 'utf8'));
const list = (name, all) => (process.env[name] ?? all).split(',').map(s => s.trim()).filter(Boolean);
const sizes = list('HAIRLINE_SMOKE_SIZES', 'wide,medium,tablet,phone'), codes = list('HAIRLINE_SMOKE_SCREENS', 'FI-4,PL-2');
const kinds = list('HAIRLINE_SMOKE_PAGES', 'moving,held'), motions = list('HAIRLINE_SMOKE_MOTION', 'plain,reduced');
const readMs = Number(process.env.HAIRLINE_SMOKE_READ_MS ?? 3000);
const r1 = n => n === null || n === undefined ? null : Math.round(n * 10) / 10, wait = ms => new Promise(r => setTimeout(r, ms));
const WORDS = ['none', 'pending', 'held'], ATTRIBUTE = 'data-hairlines';
// Which screens show a label at rest, by the layer's own list where config carries none (labels.ts).
const atRest = code => (cfg.layout.hairlines.labels?.[code] ?? {'FI-4': [{}], 'PL-5': [{}]}[code] ?? []).some(l => (l.show ?? 'load') === 'load');

const server = await preview({logLevel: 'error', preview: {host: '127.0.0.1', port: 0}}), base = 'http://127.0.0.1:' + server.httpServer.address().port;
const browser = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
const commit = execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim();
const report = {BUILT: commit, readMs, pages: [], faults: []};
const fault = (where, what) => { report.faults.push(where + ': ' + what); console.log('   FAULT', where + ':', what); };
console.log('BUILT, dist of', commit, '| the layer\'s word against the pictures and the parts | each page read until the word stands after an envelope, and', readMs, 'ms more');
const path = code => cfg.routes.app + cfg.screens.find(s => s.code === code).address;

try {
  // (a) The first markup, as the server sends it.
  for (const code of codes) {
    const html = await (await fetch(base + path(code))).text(), found = html.match(/data-hairlines="[^"]*"/g) ?? [], layers = (html.match(/data-hairline-layer/g) ?? []).length;
    console.log('first markup |', code, '|', layers ? layers + ' layer(s), the word: ' + JSON.stringify(found) : 'holds no layer: the screen is made in the browser, and the word is read from the moment the layer is in the page');
    report.pages.push({where: 'first markup | ' + code, layers, found});
    if (layers && (found.length !== 1 || found[0] !== ATTRIBUTE + '="pending"')) fault('first markup | ' + code, 'the layer is there and the word is not there once as pending: ' + JSON.stringify(found));
    if (!layers && found.length) fault('first markup | ' + code, 'the word is there and no layer: ' + JSON.stringify(found));
  }
  for (const [name, size] of Object.entries(cfg.layout.sizes)) {
    if (!sizes.includes(name)) continue;
    const [width, height] = Array.isArray(size) ? size : [size.width, size.height];
    for (const code of codes) for (const kind of kinds) for (const motion of motions) {
      const where = [name + ' ' + width + 'x' + height, code, kind, motion].join(' | '), owes = atRest(code);
      const context = await browser.newContext({viewport: {width, height}, deviceScaleFactor: 1, reducedMotion: motion === 'reduced' ? 'reduce' : 'no-preference'});
      await context.addInitScript(attribute => {
        const w = window.__word = {pictures: [], changes: [], word: undefined, n: 0, e: 0, watched: false};
        const layer = () => document.querySelector('[data-hairline-layer]');
        const parts = () => [...(layer()?.querySelectorAll('[data-hairline-part]') ?? [])].map(el => [el.getAttribute('data-hairline-id'), el.getAttribute('data-hairline-part'), el.getAttribute('data-hairline-kind'), el.getAttribute('data-hairline-state')].join('/'));
        const watch = () => {
          const el = layer();
          if (!el || w.watched) return;
          w.watched = true; w.word = el.getAttribute(attribute);
          w.changes.push({at: performance.now(), what: 'the layer is in the page', word: w.word, n: w.n});
          new MutationObserver(records => {
            // The word that stood when each change was made: the records come in the order the changes were made, and a
            // record of the word itself carries the word before it.
            const mine = records.filter(r => r.target === el && r.type === 'attributes' && r.attributeName === attribute);
            let k = 0;
            for (const r of records) {
              const at = performance.now();
              if (r.target === el && r.type === 'attributes') {
                if (r.attributeName !== attribute) continue;
                k++;
                const now = k < mine.length ? mine[k].oldValue : el.getAttribute(attribute);
                if (now !== r.oldValue) w.changes.push({at, what: 'word', from: r.oldValue, to: now, n: w.n});
                w.word = now;
              } else if (r.type === 'childList') {
                for (const node of r.addedNodes) if (node.nodeType === 1 && node.hasAttribute('data-hairline-part')) w.changes.push({at, what: 'put in', part: node.getAttribute('data-hairline-id') + '/' + node.getAttribute('data-hairline-part'), word: w.word, n: w.n});
                for (const node of r.removedNodes) if (node.nodeType === 1 && node.hasAttribute('data-hairline-part')) w.changes.push({at, what: 'taken out', part: node.getAttribute('data-hairline-id') + '/' + node.getAttribute('data-hairline-part'), word: w.word, n: w.n});
                // The number's text is put into its span as a text node.
                const within = r.target.nodeType === 1 ? r.target.closest('[data-hairline-part]') : null;
                if (within && [...r.addedNodes, ...r.removedNodes].some(node => node.nodeType === 3)) w.changes.push({at, what: 'text', part: within.getAttribute('data-hairline-id') + '/' + within.getAttribute('data-hairline-part'), word: w.word, n: w.n});
              } else if (r.type === 'characterData') {
                const within = r.target.parentElement?.closest('[data-hairline-part]');
                if (within && r.oldValue !== r.target.data) w.changes.push({at, what: 'text', part: within.getAttribute('data-hairline-id') + '/' + within.getAttribute('data-hairline-part'), word: w.word, n: w.n});
              } else if (r.type === 'attributes') {
                const within = r.target.closest?.('[data-hairline-part]');
                // Written again with the same value is no change. (Several writes of one attribute in one picture are judged by the last.)
                if (within && r.target.getAttribute(r.attributeName) !== r.oldValue) w.changes.push({at, what: 'attribute', name: r.attributeName, part: within.getAttribute('data-hairline-id') + '/' + within.getAttribute('data-hairline-part'), word: w.word, n: w.n});
              }
            }
          }).observe(el, {attributes: true, attributeOldValue: true, childList: true, subtree: true, characterData: true, characterDataOldValue: true});
        };
        new MutationObserver(watch).observe(document, {childList: true, subtree: true});
        document.addEventListener('priorbeat:drawn', e => {
          const has = Array.isArray(e.detail?.envelope), at = performance.now();
          w.n++; if (has) w.e++;
          const n = w.n;
          // After the layer has handled this picture.
          queueMicrotask(() => { watch(); w.pictures.push({n, at, envelope: has, frozen: !!e.detail?.frame?.frozen, word: layer()?.getAttribute(attribute) ?? null, carriers: document.querySelectorAll('[' + attribute + ']').length, parts: parts()}); });
        }, true);
      }, ATTRIBUTE);
      const page = await context.newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      try {
        await page.goto(base + path(code) + (kind === 'held' ? '?studyFrame=19' : ''));
        await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor({timeout: 60000});
        // As a reader would: until a picture with an envelope has come and the word is the one waited for.
        const stood = await page.waitForFunction(([attribute, word]) => window.__word.e > 0 && document.querySelector('[data-hairline-layer]')?.getAttribute(attribute) === word, [ATTRIBUTE, owes ? 'held' : 'none'], {timeout: 60000}).then(() => true, () => false);
        if (!stood) fault(where, 'in 60 s no picture carried an envelope with the word ' + (owes ? 'held' : 'none') + ' after it');
        await wait(readMs);
        const read = await page.evaluate(attribute => ({...window.__word, end: performance.now(), wordAtEnd: document.querySelector('[data-hairline-layer]')?.getAttribute(attribute) ?? null,
          layers: document.querySelectorAll('[data-hairline-layer]').length, carriers: document.querySelectorAll('[' + attribute + ']').length}), ATTRIBUTE);
        const {pictures, changes} = read, line = {where, owes, layers: read.layers, pictures: pictures.length, withEnvelope: pictures.filter(p => p.envelope).length, wordAtEnd: read.wordAtEnd};
        for (const e of errors) fault(where, 'page error: ' + e);
        if (read.layers !== 1) fault(where, read.layers + ' layers in the page');
        if (read.carriers !== 1) fault(where, read.carriers + ' elements carry the word at the end');
        const many = pictures.filter(p => p.carriers !== 1);
        if (many.length) fault(where, 'after ' + many.length + ' picture(s) the word was not on exactly one element, the first: picture ' + many[0].n + ', ' + many[0].carriers);
        line.elementsThatCarryTheWord = read.carriers;
        // The word is always one of the three.
        for (const c of changes) if ((c.what === 'word' && !WORDS.includes(c.to)) || (c.what === 'the layer is in the page' && !WORDS.includes(c.word))) fault(where, 'the word was ' + JSON.stringify(c.to ?? c.word) + ' at ' + r1(c.at) + ' ms');
        for (const p of pictures) if (!WORDS.includes(p.word)) fault(where, 'after picture ' + p.n + ' the word was ' + JSON.stringify(p.word));
        // After each picture.
        let seenEnvelope = false;
        for (const p of pictures) {
          seenEnvelope ||= p.envelope;
          const notHeld = p.parts.filter(part => !part.endsWith('/held'));
          if (p.word === 'held' && !p.envelope) fault(where, 'held after picture ' + p.n + ', which carried no envelope');
          if (p.word === 'held' && notHeld.length) fault(where, 'held after picture ' + p.n + ' with parts not held: ' + notHeld.join(' '));
          if (p.word === 'none' && p.parts.length) fault(where, 'none after picture ' + p.n + ' with parts in the page: ' + p.parts.join(' '));
          if (p.word === 'none' && owes && seenEnvelope) fault(where, 'none after picture ' + p.n + ' on a screen that shows labels at rest');
          if (!p.envelope && p.parts.length) fault(where, 'parts in the page after picture ' + p.n + ', which carried no envelope: ' + p.parts.join(' '));
          if (p.word !== 'pending' && p.parts.some(part => part.endsWith('/drawing') || part.endsWith('/returning'))) fault(where, p.word + ' after picture ' + p.n + ' with a part drawing or returning');
        }
        // Between and within pictures: what changed while the word said the labels stand.
        const follows = ['x1', 'y1', 'cx', 'cy'], standing = changes.filter(c => (c.word === 'held' || c.word === 'none') && c.what !== 'word' && c.what !== 'the layer is in the page');
        const judged = standing.filter(c => !(c.what === 'attribute' && follows.includes(c.name) && kind === 'moving'));
        line.changesWhileStanding = {judged: judged.length, dotEndsFollowingTheTissueNotJudged: standing.length - judged.length};
        if (judged.length) fault(where, judged.length + ' change(s) while the word was held or none, the first: ' + JSON.stringify(judged.slice(0, 4)));
        // It comes to rest and stays.
        const want = owes ? 'held' : 'none', wordChanges = changes.filter(c => c.what === 'word');
        const firstStand = wordChanges.find(c => c.to === want) ?? changes.find(c => c.what === 'the layer is in the page' && c.word === want);
        if (read.wordAtEnd !== want) fault(where, 'the word at the end is ' + JSON.stringify(read.wordAtEnd) + ', not ' + want);
        // Once it has stood, it leaves only at a picture that carried no envelope.
        const left = firstStand ? wordChanges.filter(c => c.at > firstStand.at && c.from === want && pictures.find(p => p.n === c.n)?.envelope !== false) : [];
        if (left.length) fault(where, 'the word left ' + want + ' at a picture that carried an envelope, or at none: ' + JSON.stringify(left.slice(0, 4)));
        line.readForMsAfterTheWordStood = r1(read.end - (firstStand?.at ?? NaN));
        if (!pictures.some(p => p.envelope)) fault(where, 'no picture carried an envelope: nothing was read');
        line.words = [changes.find(c => c.what === 'the layer is in the page'), ...wordChanges].filter(Boolean).map(c => (c.to ?? c.word) + '@' + r1(c.at) + (c.n ? ' (picture ' + c.n + ')' : ''));
        line.ms = {firstPicture: r1(pictures[0]?.at), firstEnvelope: r1(pictures.find(p => p.envelope)?.at), firstPartPutIn: r1(changes.find(c => c.what === 'put in')?.at), first: {[want]: r1(firstStand?.at)}};
        line.picturesWithoutEnvelopeAfterTheFirstWithOne = (() => { const i = pictures.findIndex(p => p.envelope); return i < 0 ? null : pictures.slice(i).filter(p => !p.envelope).length; })();
        line.putIn = changes.filter(c => c.what === 'put in').length; line.takenOut = changes.filter(c => c.what === 'taken out').length;
        line.partsAtEnd = pictures.at(-1)?.parts ?? [];
        report.pages.push({...line, changes: changes.slice(0, 60)});
        console.log(JSON.stringify(line));
      } catch (e) { fault(where, String(e?.message ?? e).split('\n')[0]); }
      finally { await context.close(); }
    }
  }
  // No scene: WebGL refused. Nothing is owed, so the word is none.
  const screen = codes.find(atRest);
  if (screen && motions.includes('plain')) {
    const bare = await chromium.launch({executablePath: process.env.CARDIAC_CHROME ?? '/opt/pplx-chromium/chrome', args: ['--disable-dev-shm-usage', '--no-sandbox', '--disable-webgl', '--disable-webgl2']});
    try {
      for (const [name, size] of Object.entries(cfg.layout.sizes)) {
        if (!sizes.includes(name)) continue;
        const [width, height] = Array.isArray(size) ? size : [size.width, size.height], where = [name + ' ' + width + 'x' + height, screen, 'WebGL refused'].join(' | ');
        const context = await bare.newContext({viewport: {width, height}, deviceScaleFactor: 1}), page = await context.newPage();
        try {
          await page.goto(base + path(screen));
          await page.locator('#priorbeat-heart[role="status"]').waitFor({timeout: 60000});
          await wait(500);
          const read = await page.evaluate(attribute => ({webgl2: !!document.createElement('canvas').getContext('webgl2'), heart: document.getElementById('priorbeat-heart')?.textContent ?? null,
            words: [...document.querySelectorAll('[' + attribute + ']')].map(el => el.getAttribute(attribute)), parts: document.querySelectorAll('[data-hairline-part]').length}), ATTRIBUTE);
          console.log(JSON.stringify({where, ...read}));
          report.pages.push({where, ...read});
          if (read.webgl2) fault(where, 'the browser gave a WebGL2 context: nothing was read');
          if (read.words.length !== 1 || read.words[0] !== 'none') fault(where, 'the word is not none on one element: ' + JSON.stringify(read.words));
          if (read.parts) fault(where, read.parts + ' part(s) in the page');
        } catch (e) { fault(where, String(e?.message ?? e).split('\n')[0]); }
        finally { await context.close(); }
      }
    } finally { await bare.close(); }
  }
} finally {
  await browser.close(); await server.close();
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1));
  console.log((report.faults.length ? report.faults.length + ' FAULT(S)' : 'no faults') + ' | output ' + out);
  process.exitCode = report.faults.length ? 1 : 0;
}
