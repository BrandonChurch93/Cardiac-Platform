import config from '../../config/showcase.json';
import {decodeProbeCode, encodeProbeCode} from './code.js';
import {bufferSize, measureTier, probeTiers, type CreateProbeDriver, type TierResult} from './measure';
import './probe.css';
export type {CreateProbeDriver, ProbeDriver, ProbeTier, TierResult} from './measure';
export {decodeProbeCode, encodeProbeCode} from './code.js';

type Options = {fallbackStill?: string};
const title = (s: string) => s[0].toUpperCase() + s.slice(1);
function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}

/** Mount a local diagnostic. Nothing draws until the visitor starts the check.
 * The owner supplies the same SceneCore factory used by the live application.
 * The optional still must be a preloaded local/embedded image of that scene. */
export function mountProbe(container: HTMLElement, createDriver: CreateProbeDriver, options: Options = {}) {
  const tiers = probeTiers(), frames = config.perf.probeFrames;
  const root = element('section', '', 'cp-probe');
  root.setAttribute('aria-label', 'Device check');
  const mast = element('div', '', 'cp-probe-mast');
  mast.append(element('span', config.brand.name, 'cp-probe-brand'), element('span', 'Render lab'),
    element('span', 'Demo data', 'cp-probe-chip'));
  const intro = element('div', '', 'cp-probe-intro');
  intro.append(element('p', 'Device diagnostics', 'cp-probe-kicker'), element('h1', 'Heart rendering check'),
    element('p', 'Run the live heart at four rendering levels. Keep this tab visible and the window the same size until the check finishes.'));
  const actions = element('div', '', 'cp-probe-actions');
  const run = element('button', 'Run device check', 'cp-probe-primary');
  run.type = 'button'; run.dataset.probeRun = '';
  const state = element('p', 'Ready when you are.', 'cp-probe-status');
  state.setAttribute('role', 'status'); state.setAttribute('aria-atomic', 'true');
  actions.append(run, state); intro.append(actions);
  const columns = element('div', '', 'cp-probe-columns');
  const figure = element('figure');
  const stage = element('div', '', 'cp-probe-stage');
  const idle = element('span', 'Live view starts with the check.', 'cp-probe-idle');
  const poster = element('img');
  poster.alt = 'Still view of the demo heart';
  let hasPoster = false;
  if (options.fallbackStill) {
    const url = new URL(options.fallbackStill, document.baseURI);
    if (url.origin === location.origin || /^data:image\/(?:png|webp|jpeg);base64,/i.test(url.href)) {
      hasPoster = true;
      poster.onerror = () => { hasPoster = false; poster.hidden = true; idle.hidden = false; };
      poster.src = url.href;
    }
  }
  poster.hidden = !hasPoster; idle.hidden = hasPoster;
  stage.append(poster, idle);
  const figCap = element('figcaption', 'Live tissue study · fixed view');
  figure.append(stage, figCap);
  const results = element('section', '', 'cp-probe-results');
  results.setAttribute('aria-label', 'Results by rendering level');
  results.append(element('p', 'Measurement record', 'cp-probe-kicker'), element('h2', 'Rendering levels'));
  const table = element('table');
  const thead = table.createTHead().insertRow();
  for (const t of ['Level', 'Pixels', 'FPS']) {
    const th = element('th', t); th.scope = 'col'; thead.append(th);
  }
  table.setAttribute('aria-label', 'Warm frame rate and actual buffer size by level');
  const body = table.createTBody();
  const rows = tiers.map(t => {
    const row = body.insertRow(), th = element('th', title(t.id));
    th.scope = 'row'; row.append(th);
    return {row, size: row.insertCell(), fps: row.insertCell()};
  });
  const goal = element('p', 'Demo target: ' + config.perf.targetFps + ' fps. Floor: ' + config.perf.minFps + ' fps. These are design targets, not a graphics-card rating.', 'cp-probe-note');
  results.append(table, goal);
  columns.append(figure, results);

  const report = element('div', '', 'cp-probe-report');
  const label = element('label', 'Result code'), code = element('input');
  code.readOnly = true; code.dataset.probeCode = ''; code.spellcheck = false;
  label.append(code);
  const copy = element('button', 'Copy code'); copy.type = 'button';
  report.append(label, copy); report.hidden = true;
  const methods = element('details'), methodsSummary = element('summary', 'Measurement details');
  const details = element('ul');
  methods.append(methodsSummary, element('p', 'Each level starts with a new renderer. Setup includes its first completed frame; browser caches may already be warm. The next ' + frames +
    ' frames are timed on animation callbacks. A one-pixel read waits for each draw to finish. FPS includes refresh waits and readback overhead. The 95th-percentile interval shows slower frames.'), details);
  const decoder = element('details');
  const form = element('form'), pastedLabel = element('label', 'Paste a result code'), pasted = element('input');
  pasted.autocomplete = 'off'; pasted.spellcheck = false; pasted.maxLength = 48;
  pastedLabel.append(pasted);
  const decode = element('button', 'Read code'); decode.type = 'submit';
  const decoded = element('p'); decoded.setAttribute('role', 'status');
  form.append(pastedLabel, decode); decoder.append(element('summary', 'Read a code locally'), form, decoded);
  form.onsubmit = e => {
    e.preventDefault();
    try {const values = decodeProbeCode(pasted.value);
      decoded.textContent = tiers.map(t => title(t.id) + ': ' + values[t.id].toFixed(1) + ' fps').join(' · ');
    } catch {decoded.textContent = 'Code not recognized. Check all four values and the last two digits.';}
  };
  const privacy = element('p', 'Nothing is uploaded or saved. The code contains only the four frame rates and a typo check.', 'cp-probe-note');
  const disclaimer = element('p', config.brand.footLine, 'cp-probe-legal');
  const credits = element('details');
  credits.append(element('summary', 'Study credits'), element('p', 'BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. The demo adapts the polygon atlas: remeshing, added tissue materials, reconstructed surfaces and animated deformation. No endorsement is implied.'),
    element('p', 'Licence: https://creativecommons.org/licenses/by/4.0/'),
    element('p', 'Atlas: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html'));
  root.append(mast, intro, columns, report, methods, decoder, credits, privacy, disclaimer);
  container.replaceChildren(root);
  let active: AbortController | null = null, disposed = false;
  function reset() {
    code.value = ''; report.hidden = true; details.replaceChildren();
    for (const row of rows) {row.row.removeAttribute('data-current'); row.size.textContent = 'Pending'; row.fps.textContent = 'Pending';}
  }
  reset();
  let frozen: HTMLCanvasElement | null = null;
  function freeze(canvas: HTMLCanvasElement) {
    if (!frozen) {
      frozen = element('canvas'); frozen.setAttribute('role', 'img');
      frozen.setAttribute('aria-label', 'Last completed frame of the demo heart');
    }
    frozen.width = canvas.width; frozen.height = canvas.height;
    frozen.getContext('2d')?.drawImage(canvas, 0, 0);
  }
  async function start() {
    if (active) {active.abort(Error('Check stopped. No code generated.')); return;}
    if (document.hidden) {state.textContent = 'Open this tab before running the check.'; return;}
    reset(); frozen = null; const controller = new AbortController(); active = controller;
    const {signal} = controller;
    run.textContent = 'Stop check';
    const initial = stage.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const resize = () => {
      const box = stage.getBoundingClientRect();
      if (Math.abs(box.width - initial.width) > 1 || Math.abs(box.height - initial.height) > 1 ||
          (window.devicePixelRatio || 1) !== dpr) controller.abort(Error('The view size changed. Run the check again.'));
    };
    const hidden = () => {if (document.hidden) controller.abort(Error('The tab was hidden. Run the check again.'));};
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('resize', resize);
    const done: TierResult[] = [];
    try {
      for (const [i,t] of tiers.entries()) {
        signal.throwIfAborted(); resize(); signal.throwIfAborted();
        const row = rows[i], size = bufferSize(initial.width, initial.height, dpr, t.pixelRatioMax);
        const canvas = element('canvas');
        canvas.width = size.width; canvas.height = size.height;
        canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Live heart at ' + t.id + ' level');
        stage.replaceChildren(canvas);
        state.textContent = 'Checking ' + t.id + ' (' + (i+1) + ' of ' + tiers.length + ').';
        figCap.textContent = title(t.id) + ' · preparing renderer';
        row.row.dataset.current = ''; row.size.textContent = size.width + ' × ' + size.height; row.fps.textContent = 'Running';
        const result = await measureTier(canvas, t.id, createDriver, signal, n => {
          figCap.textContent = title(t.id) + ' · ' + n + ' of ' + frames + ' measured frames';
          if (n === frames) freeze(canvas);
        });
        signal.throwIfAborted();
        done.push(result); row.row.removeAttribute('data-current'); row.fps.textContent = result.fps.toFixed(1);
        const workload = [];
        if (result.samples !== undefined) workload.push(result.samples + (result.samples === 1 ? ' sample/frame' : ' samples/frame'));
        if (result.meshTriangles !== undefined) workload.push(result.meshTriangles.toLocaleString() + ' specimen triangles');
        details.append(element('li', title(t.id) + ': setup + first frame ' + result.firstFrameMs.toFixed(0) + ' ms; ' +
          result.frames + ' warm frames in ' + (result.elapsedMs/1000).toFixed(2) + ' s; 95th percentile ' + result.p95Ms.toFixed(1) + ' ms' +
          (workload.length ? '; ' + workload.join(', ') : '') + '.'));
      }
      code.value = encodeProbeCode(done.map(r => r.fps)); report.hidden = false;
      state.textContent = 'Check complete. Your result code is ready.';
      figCap.textContent = 'Ultra · last completed frame';
    } catch {
      if (!disposed) {
        state.textContent = signal.aborted ? String(signal.reason?.message ?? 'Check stopped.') :
          'The live test could not run. Check WebGL 2 support and try again. No code was generated.';
        figCap.textContent = frozen ? 'Still · last completed level' : 'Live test not running';
        for (const row of rows) if (row.row.hasAttribute('data-current')) { row.row.removeAttribute('data-current'); row.fps.textContent = 'Incomplete'; }
      }
    } finally {
      window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', hidden);
      if (!disposed) {
        if (frozen) stage.replaceChildren(frozen);
        else { idle.textContent = 'Live view unavailable.'; idle.hidden = hasPoster; stage.replaceChildren(poster, idle); }
        run.textContent = 'Run again';
      }
      active = null;
    }
  }
  run.onclick = () => {void start();};
  copy.onclick = async () => {
    try {
      if (!navigator.clipboard) throw Error();
      await navigator.clipboard.writeText(code.value); state.textContent = 'Result code copied.';
    } catch {code.focus(); code.select(); state.textContent = 'Code selected. Use your device’s Copy command.';}
  };
  return () => {disposed = true; active?.abort(Error('Page closed.')); root.remove();};
}
