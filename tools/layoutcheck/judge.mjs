// The judge. Pure: it takes what a visit saved and returns observations. It
// opens no browser and reads no file. Every "satisfied" means the whole
// clause was shown on this tuple in this run; anything less is "unproven"
// with the reason, or "failed" with the measured facts.
//
// Markers on the page are claims. Three things are measured against them:
// (i) every painted surface and every text node must lie inside a marked
// element; (ii) each role must measure as that role; (iii) the open order is
// checked in a visit where the judge opens the panels itself (slice 2).
import {noStageHeart, notApplicableRules} from './basis.mjs';
import {againstReadout} from './outline.mjs';

export const EPS = 0.02;           // CSS px. Chrome lays out in 1/64 px; values are saved to 0.001.
const PANEL = ['main', 'supporting', 'sheet'], ROLES = [...PANEL, 'card', 'chip', 'chrome', 'popover', 'hairline'];
// Proposed, not ruled: the largest side of a small mark that may be called chrome without being a line (the guide's pointer).
export const CHROME_MARK_MAX_PX = 64;
// Where the heart stands, as shares of the window. Ruled by the lead (3:36 PM and 4:45 PM MT, 4 December 2026); the medium range is provisional.
export const STAGE_RULE = {middleX: 0.5, toleranceX: 0.05, wideY: 0.411, toleranceY: 0.05, mediumY: [0.361, 0.55]};
// Provisional, no kit source: how far the scene's readout and the judge's pictures may differ, in CSS px.
export const READOUT_PX = 2;
const area = b => b ? b[2] * b[3] : 0;
const obs = (limit, clause, result, reason, facts = {}, basis) => ({limit, clause, result, reason, facts, ...(basis ? {basis} : {})});

// A transform that neither turns nor tilts: none, or a plain 2D scale and shift.
export function flatTransform(t) {
  if (!t || t === 'none') return true;
  let m = /^matrix\(([^)]+)\)$/.exec(t);
  if (m) { const v = m[1].split(',').map(Number); return Math.abs(v[1]) < 1e-6 && Math.abs(v[2]) < 1e-6; }
  m = /^matrix3d\(([^)]+)\)$/.exec(t);
  if (!m) return false;
  const v = m[1].split(',').map(Number), zero = i => Math.abs(v[i]) < 1e-6;
  return [1, 2, 3, 4, 6, 7, 8, 9, 11].every(zero) && Math.abs(v[10] - 1) < 1e-6 && Math.abs(v[15] - 1) < 1e-6;
}
const flat = e => e.transforms.every(t => flatTransform(t.transform) && (!t.rotate || t.rotate === 'none'));

// Facts every clause shares, measured once per tuple.
export function measure(census, tuple) {
  const [vw, vh] = census.viewport, byIndex = new Map(census.elements.map(e => [e.i, e]));
  const visible = census.elements.filter(e => e.visible);
  const holds = new Set(); // every element index that holds painted text or a control
  for (const r of census.runs) for (const a of r.ancestors) holds.add(a);
  for (const e of visible) if (e.target) { holds.add(e.i); for (const a of e.ancestors) holds.add(a); }
  // A measured surface: an element that paints something of its own (fill, picture, blur, border or shadow),
  // holds text or a control, is not itself a control or part of one, and is not the page's own ground.
  const surfaces = visible.filter(e => Object.values(e.paint).some(Boolean) && holds.has(e.i) && !e.target && !e.inTarget &&
    !['canvas', 'main'].includes(e.tag) && area(e.visible) < 0.9 * vw * vh);
  const marks = visible.filter(e => e.role !== null);
  const unmarkedSurfaces = surfaces.filter(e => e.markedBy < 0), unmarkedText = census.runs.filter(r => r.markedBy < 0);
  const host = census.host, centre = host ? [host.rect[0] + host.rect[2] / 2, host.rect[1] + host.rect[3] / 2] : null;
  const top = marks.filter(e => e.role === 'chrome' && e.visible[1] <= 1), topBottom = top.length ? Math.max(...top.map(e => e.visible[1] + e.visible[3])) : null;
  const roleFaults = [], unverified = [];
  for (const e of marks) {
    // Each fault names the kind of clause it belongs to: panel, line (chrome and chips), hairline, or unknown.
    const kind = PANEL.includes(e.role) || e.role === 'popover' || e.role === 'card' ? 'panel' : e.role === 'chrome' || e.role === 'chip' ? 'line' : e.role === 'hairline' ? 'hairline' : 'unknown';
    const b = e.visible, say = why => roleFaults.push({element: e.desc, i: e.i, role: e.role, kind, why, box: b});
    const overCentre = () => centre && b[0] <= centre[0] && centre[0] <= b[0] + b[2] && b[1] <= centre[1] && centre[1] <= b[1] + b[3];
    if (!ROLES.includes(e.role)) { say('unknown role'); continue; }
    if (e.role === 'chrome') {
      if (!flat(e)) say('chrome is turned or tilted');
      const atTop = b[1] <= 1, atBottom = b[1] + b[3] >= vh - 1 || e.rect[1] + e.rect[3] + census.scroll[1] >= census.document[1] - 1;
      if (atTop === atBottom) {
        // Not a line. The one other shape: a small mark with no text and no control that the pointer passes through.
        const mark = !holds.has(e.i) && e.pointerEvents === 'none' && Math.max(e.rect[2], e.rect[3]) <= CHROME_MARK_MAX_PX;
        if (mark) unverified.push({element: e.desc, i: e.i, role: 'chrome', why: 'a small mark claimed as chrome; the size ceiling of ' + CHROME_MARK_MAX_PX + ' px is proposed, not ruled'});
        else say('chrome is neither one line at the top or bottom nor a small textless mark the pointer passes through');
      }
      if (centre && b[0] <= centre[0] && centre[0] <= b[0] + b[2] && b[1] <= centre[1] && centre[1] <= b[1] + b[3]) say('chrome covers the centre of the heart stage');
    }
    if (e.role === 'chip') {
      if (!flat(e)) say('chip is turned or tilted');
      if (topBottom === null) say('chip without a top line to sit under');
      else if (b[1] < topBottom - 1) say('chip is not under the top line');
      if (b[0] < vw / 2) say('chip is not under the right end of the top line');
    }
    if (PANEL.includes(e.role)) {
      if (tuple.band === 'sheets') {
        if (!flat(e)) say('panel below the medium breakpoint is not flat');
        if (Math.abs(b[1] + b[3] - vh) > 1) say('panel below the medium breakpoint does not rise from the bottom edge');
      } else if (e.role === 'sheet') say('sheet at or above the medium breakpoint');
      else if (tuple.band === 'wide' && centre && !(b[0] + b[2] <= centre[0] || b[0] >= centre[0])) say('panel is not wholly in the left or the right wing');
    }
    if (e.role === 'popover') {
      if (!flat(e)) say('popover is turned or tilted');
      if (overCentre()) say('popover covers the centre of the heart stage');
      unverified.push({element: e.desc, i: e.i, role: 'popover', why: 'a popover is open on arrival; the judge has not seen it opened from a chip or the top line and closed again (event visit, slice 2)'});
    }
    if (e.role === 'hairline') {
      const h = e.hairline ?? {}, own = Object.entries(e.paint).filter(x => x[1]).map(x => x[0]);
      if (!['line', 'dot', 'label'].includes(h.part)) say('unknown hairline part ' + h.part);
      if (!h.inLayer) say('hairline part outside the hairline layer');
      if (h.alsoLayoutRole !== null && h.alsoLayoutRole !== undefined) say('hairline part also claims layout role ' + h.alsoLayoutRole);
      if (!h.id) say('hairline part without a hairline id');
      // A label is words on nothing: a fill, picture, blur, border or shadow of its own makes it a surface, which must be a panel, card, chip or popover.
      if (h.part === 'label' && own.length) say('hairline label measures as a surface (' + own.join(', ') + ')');
      if (h.part !== 'label' && holds.has(e.i)) say('hairline ' + h.part + ' holds text or a control');
    }
    if (e.role === 'card') unverified.push({element: e.desc, i: e.i, role: 'card', why: 'no measurable definition of a card is approved yet'});
  }
  // Containment on arrival: every measured surface and every marked element whole inside the window.
  // "Cut by the window" is read from the element's own box; "cut by a clipping box" from what its ancestors let through.
  // Only the outermost cut element of a nest is listed. The page's own ground (90 percent of the window or more) is not a surface.
  const painted = e => Object.values(e.paint).some(Boolean);
  const candidates = census.elements.filter(e => !['canvas', 'main'].includes(e.tag) && !e.target && !e.inTarget && area(e.rect) < 0.9 * vw * vh &&
    (e.role !== null || (painted(e) && (holds.has(e.i) || (!e.visible && area(e.rect) >= 44 * 44)))));
  const cutOf = e => {
    const r = e.rect, win = [Math.max(0, -r[0]), Math.max(0, -r[1]), Math.max(0, r[0] + r[2] - vw), Math.max(0, r[1] + r[3] - vh)];
    if (win.some(x => x > 0.5)) return {by: 'window', px: win};
    // A clipping box that can scroll may bring the surface into view; one that cannot, never will.
    const can = !!e.clippedBy?.length && e.clippedBy.every(c => c.scrolls), by = can ? 'scrolling box' : 'fixed clipping box';
    const v = e.visible; if (!v) return {by, px: [r[2], r[3], r[2], r[3]], boxes: e.clippedBy ?? []};
    const clip = [v[0] - r[0], v[1] - r[1], r[0] + r[2] - v[0] - v[2], r[1] + r[3] - v[1] - v[3]];
    return clip.some(x => x > 0.5) ? {by, px: clip, boxes: e.clippedBy ?? []} : null;
  };
  const cutAll = new Map(candidates.map(e => [e.i, cutOf(e)]).filter(x => x[1]));
  const cut = candidates.filter(e => cutAll.has(e.i) && !e.ancestors.some(a => cutAll.has(a))).map(e => ({element: e.desc, i: e.i, role: e.role, box: e.rect, by: cutAll.get(e.i).by,
    cutPxLeftTopRightBottom: cutAll.get(e.i).px.map(x => Math.round(x * 10) / 10), whollyOutside: !e.visible,
    ...(cutAll.get(e.i).boxes ? {clippingBoxes: cutAll.get(e.i).boxes.map(c => c.desc + (c.scrolls ? ' (scrolls)' : ' (cannot scroll)'))} : {})}));
  const containment = {window: [vw, vh], document: census.document, scroll: census.scroll, pageLongerThanWindowPx: [Math.max(0, census.document[0] - vw), Math.max(0, census.document[1] - vh)],
    surfacesChecked: candidates.length, cutByWindow: cut.filter(c => c.by === 'window'), cutByFixedBox: cut.filter(c => c.by === 'fixed clipping box'), cutByScrollingBox: cut.filter(c => c.by === 'scrolling box'),
    boxes: candidates.filter(e => !e.ancestors.some(a => candidates.some(c => c.i === a))).slice(0, 24).map(e => ({element: e.desc, role: e.role, box: e.rect.map(n => Math.round(n * 10) / 10)}))};
  const role = r => marks.filter(e => e.role === r);
  const complete = !unmarkedSurfaces.length && !unmarkedText.length;
  return {vw, vh, byIndex, surfaces, marks, role, containment, unmarkedSurfaces, unmarkedText, roleFaults, unverified, complete, centre, topBottom,
    panels: marks.filter(e => PANEL.includes(e.role)),
    glassRuns: census.runs.filter(r => r.markedBy >= 0 && PANEL.includes(byIndex.get(r.markedBy)?.role)),
    brief: {surfaces: surfaces.length, marked: marks.length, unmarkedSurfaces: unmarkedSurfaces.slice(0, 12).map(e => ({element: e.desc, box: e.visible})),
      unmarkedSurfaceCount: unmarkedSurfaces.length, unmarkedTextCount: unmarkedText.length, unmarkedText: unmarkedText.slice(0, 6).map(r => r.text.slice(0, 40)),
      roleFaults: roleFaults.slice(0, 12), roleFaultCount: roleFaults.length, unverified: unverified.length,
      counts: Object.fromEntries(ROLES.map(r => [r, role(r).length]))}};
}

// Words written in capitals pass only if the config itself writes them so.
export function caseFaults(text, configText) {
  const out = [], words = text.match(/[A-Za-z][A-Za-z'’-]*/g) ?? [];
  for (const w of words) if (w.length >= 2 && w === w.toUpperCase() && !new RegExp('(^|[^A-Za-z])' + w.replace(/[-]/g, '\\$&') + '($|[^A-Za-z])').test(configText)) out.push(w);
  const long = words.filter(w => w.length >= 4);
  if (long.length >= 3 && long.every(w => w[0] !== w[0].toLowerCase()) && !configText.includes(text)) out.push('every word capitalised: ' + text.slice(0, 40));
  return out;
}

const loadFaults = (visit, tuple, census) => {
  const l = visit.load, f = [...visit.faults];
  if (l.http !== 200) f.push('HTTP status ' + l.http);
  if (l.finalPath !== null && l.finalPath !== tuple.path) f.push('address changed to ' + l.finalPath);
  if (l.pageErrors.length) f.push(l.pageErrors.length + ' page error(s): ' + l.pageErrors[0]);
  if (l.consoleErrors.length) f.push(l.consoleErrors.length + ' console error(s): ' + l.consoleErrors[0]);
  if (l.failedRequests.length) f.push('failed request: ' + l.failedRequests[0]);
  if (l.badResponses.length) f.push('response ' + l.badResponses[0].join(' '));
  if (l.outsideRequests.length) f.push('request to an outside address: ' + l.outsideRequests[0]);
  if (census) {
    const mains = census.elements.filter(e => e.tag === 'main' && e.screen !== null && e.screen !== undefined);
    if (mains.length !== 1 || mains[0].screen !== tuple.screen) f.push('the page does not show exactly one screen ' + tuple.screen);
    if (census.viewport[0] !== tuple.width || census.viewport[1] !== tuple.height) f.push('viewport is ' + census.viewport.join('x'));
    if (census.devicePixelRatio !== 1) f.push('device pixel ratio ' + census.devicePixelRatio);
    if (!census.host || census.host.data.heartReady !== 'true') f.push('heart not ready');
    const canvas = census.host && census.elements.find(e => e.tag === 'canvas' && e.ancestors.includes(census.host.i));
    if (!canvas || !(canvas.canvas.backing[0] > 0 && canvas.canvas.backing[1] > 0) || !canvas.visible) f.push('no visible heart canvas');
  }
  return f;
};

export function judgeTuple({tuple, config, configText, visit, census, probe, picture, basis, still = null}) {
  const out = [], faults = loadFaults(visit, tuple, census);
  if (!picture || picture.width !== tuple.width || picture.height !== tuple.height) faults.push('picture missing or not ' + tuple.width + 'x' + tuple.height);
  if (census && !probe) faults.push('digit probe missing');
  const runFacts = {address: visit.load.address, http: visit.load.http, files: visit.files.map(f => f.name)};
  if (!census || faults.length) {
    out.push(obs('smallerScreens', 'application-runs', 'failed', faults.join('; ') || 'no census was saved', runFacts));
    return {observations: out, faults: faults.length ? faults : ['no census was saved'], brief: null};
  }
  const m = measure(census, tuple), L = config.layout, cover = m.complete && !m.roleFaults.length;
  // application-runs also carries containment on arrival: the window is the screen, and a surface the window cuts is not shown.
  {
    const k = m.containment, w = [...k.cutByWindow, ...k.cutByFixedBox], c = k.cutByScrollingBox, long = k.pageLongerThanWindowPx, rest = census.rest ?? null;
    const say = x => x.element + ' by ' + x.cutPxLeftTopRightBottom.join(',') + ' px (left, top, right, bottom)' + (x.by === 'window' ? '' : ' in a ' + x.by), facts = {...runFacts, containment: k, rest};
    out.push(long[0] > 0 || long[1] > 0 ? obs('smallerScreens', 'application-runs', 'failed', 'loaded with no error, but the page is longer than the window by ' + long[1] + ' px and wider by ' + long[0] + ' px' + (w.length ? '; ' + w.length + ' surface(s) cut or outside: ' + w.slice(0, 3).map(say).join('; ') : ''), facts)
      : w.length ? obs('smallerScreens', 'application-runs', 'failed', 'loaded with no error, but on arrival ' + w.length + ' surface(s) are cut by the window, lie outside it, or are cut by a box that cannot scroll: ' + w.slice(0, 3).map(say).join('; '), facts)
      : rest && !rest.settled ? obs('smallerScreens', 'application-runs', 'unproven', 'the page did not come to rest within ' + rest.limitMs + ' ms: ' + rest.running.filter(a => !a.endless).length + ' animation(s) with an end were still running at the census', facts)
      : c.length ? obs('smallerScreens', 'application-runs', 'unproven', 'loaded with no error and nothing is cut by the window, but ' + c.length + ' surface(s) are cut by a scrolling box: ' + say(c[0]) + '; they are to be measured after scrolling that box (slice 2)', facts)
      : obs('smallerScreens', 'application-runs', 'satisfied', 'loaded at the plain address with no error, one screen, heart ready, picture saved, the page no longer than the window, ' + k.surfacesChecked + ' surface(s) whole inside the window on arrival', facts));
  }
  // What an incomplete cover does to a clause: a marked element that does not measure as its role fails the clauses
  // of its own kind; a surface or text with no marker fails the count (it cannot be counted) and leaves the rest unproven.
  const faultsOf = (...kinds) => m.roleFaults.filter(f => kinds.includes(f.kind));
  const sayFaults = fs => fs.length + ' marked element(s) do not measure as their role: ' + fs[0].element + ' ' + fs[0].why;
  const missing = m.complete ? '' : m.unmarkedSurfaces.length + ' painted surface(s) and ' + m.unmarkedText.length + ' text node(s) lie outside every marked element';
  const gate = (limit, clause, kinds, facts) => {
    const fs = faultsOf(...kinds);
    return fs.length ? obs(limit, clause, 'failed', sayFaults(fs), facts) : missing ? obs(limit, clause, 'unproven', 'not every surface is accounted for: ' + missing, facts) : null;
  };
  const awaiting = (...roles) => m.unverified.filter(u => roles.includes(u.role));
  const na = (limit, clause, rule) => {
    const r = notApplicableRules[rule], b = basis(r.file, r.sentence);
    return r.approved ? obs(limit, clause, 'not-applicable', r.census, {rule}, b)
      : obs(limit, clause, 'unproven', 'would be not applicable (' + r.census + '), but this rule is not approved yet', {rule, proposedBasis: b});
  };

  // count: open main and supporting panels within the caps; cards and chips do not count.
  {
    const main = m.role('main').length, supporting = m.role('supporting').length, sheets = m.role('sheet').length;
    const facts = {main, supporting, sheets, caps: L.panels, ...m.brief};
    const clause = 'open-main-and-supporting-caps-excluding-cards-and-chips';
    // A marked element that does not measure as its role accounts for nothing inside it: surfaces it holds are uncounted panels.
    const holdsSurfaces = f => m.surfaces.some(s => s.i !== f.i && s.ancestors.includes(f.i));
    const fs = m.roleFaults.filter(f => ['panel', 'unknown', 'hairline'].includes(f.kind) || holdsSurfaces(f)), wait = awaiting('card', 'popover');
    if (missing) out.push(obs('count', clause, 'failed', missing, facts));
    else if (fs.length) out.push(obs('count', clause, 'failed', sayFaults(fs), facts));
    else if (main > L.panels.main || supporting > L.panels.supporting) out.push(obs('count', clause, 'failed', main + ' main and ' + supporting + ' supporting panels open', facts));
    else if (sheets) out.push(obs('count', clause, 'unproven', 'role "sheet" does not say main or supporting, so the caps cannot be counted', facts));
    else if (wait.length) out.push(obs('count', clause, 'unproven', wait.length + ' element(s) claim a role that does not count toward the caps (card or popover): ' + wait[0].element + ', ' + wait[0].why, facts));
    else out.push(obs('count', clause, 'satisfied', main + ' main and ' + supporting + ' supporting; every surface and text node is inside a marked element that measures as its role', facts));
  }
  // smallerScreens, by band.
  if (tuple.band === 'medium') {
    const n = m.panels.length, facts = {panels: n, ...m.brief};
    out.push(gate('smallerScreens', 'one-panel-at-a-time', ['panel', 'unknown'], facts) ?? (n > 1 ? obs('smallerScreens', 'one-panel-at-a-time', 'failed', n + ' panels open at once', facts)
      : awaiting('card', 'popover').length ? obs('smallerScreens', 'one-panel-at-a-time', 'unproven', 'cards or popovers are claimed and not yet verified', facts)
      : obs('smallerScreens', 'one-panel-at-a-time', 'satisfied', n + ' panel open', facts)));
  }
  if (tuple.band === 'wide') {
    const left = m.panels.filter(e => m.centre && e.visible[0] + e.visible[2] <= m.centre[0]).length, right = m.panels.filter(e => m.centre && e.visible[0] >= m.centre[0]).length;
    const facts = {left, right, stageCentre: m.centre, ...m.brief};
    out.push(gate('smallerScreens', 'wide-wings', ['panel', 'unknown'], facts) ?? (left && right ? obs('smallerScreens', 'wide-wings', 'unproven', 'both wings hold panels by their boxes; the turn of each wing is measured in slice 2', facts)
      : obs('smallerScreens', 'wide-wings', 'unproven', 'one wing is empty (' + left + ' left, ' + right + ' right); whether that meets "two wings" needs a ruling', facts)));
  }
  if (tuple.band === 'sheets') {
    const canvas = census.elements.find(e => e.tag === 'canvas' && e.ancestors.includes(census.host.i)), limit = L.phone.heartTopShare * m.vh;
    const bottom = canvas.visible[1] + canvas.visible[3], facts = {canvasBottom: bottom, topShareLimitPx: limit, panels: m.panels.length, ...m.brief};
    const clause = 'bottom-flat-sheets-and-top-heart-share';
    out.push(gate('smallerScreens', clause, ['panel', 'unknown'], facts) ?? (bottom <= limit + EPS ? obs('smallerScreens', clause, 'satisfied', 'every panel is a flat sheet on the bottom edge and the whole heart canvas ends at ' + bottom + ' px, inside the top ' + limit + ' px', facts)
      : !still?.outline?.heart ? obs('smallerScreens', clause, 'unproven', 'sheets measure flat on the bottom edge; the canvas ends at ' + bottom + ' px, below ' + limit + ' px, and no heart outline was measured in the pictures', facts)
      : still.outline.heart.box[3] <= limit + EPS ? obs('smallerScreens', clause, 'satisfied', 'every panel is a flat sheet on the bottom edge; the canvas ends at ' + bottom + ' px but the heart measured in the pictures ends at ' + still.outline.heart.box[3] + ' px, inside the top ' + limit + ' px', {...facts, heartBoxPx: still.outline.heart.box})
      : obs('smallerScreens', clause, 'failed', 'the heart measured in the pictures ends at ' + still.outline.heart.box[3] + ' px, below the top ' + limit + ' px', {...facts, heartBoxPx: still.outline.heart.box})));
    for (const c of notApplicableRules['angles-below-medium'].clauses)
      out.push(gate('angles', c, ['panel', 'unknown'], m.brief) ?? na('angles', c, 'angles-below-medium'));
  }
  // stage: where the heart stands, from the judge's own pictures of the still page (text hidden, then canvases hidden).
  // The focal plane is not in any picture; it is read from the scene readout and cross-checked (slice 3), so this
  // clause can fail here and cannot yet be satisfied here.
  {
    const clause = 'center-and-focal-plane', o = still?.outline ?? null, none = noStageHeart[tuple.screen], R = STAGE_RULE, W = tuple.width, H = tuple.height;
    const facts = {address: still?.record?.load?.address ?? null, rule: R, topShare: L.phone.heartTopShare, outline: o};
    if (!o) out.push(obs('stage', clause, 'unproven', 'no picture of the still page with its canvases hidden' + (still?.error ? ': ' + still.error : ''), facts));
    else if (none) {
      const b = basis(none.file, none.sentence), big = o.drawn?.largest ?? o.heart, seen = big ? (o.drawn?.bodies ?? o.bodies) + ' drawn bodies, the largest ' + (big.box[2] - big.box[0]) + ' x ' + (big.box[3] - big.box[1]) + ' px at ' + big.box.slice(0, 2).join(',') : 'no pixel changed inside any canvas when the canvases were hidden';
      out.push(big ? obs('stage', clause, 'unproven', 'a canvas stands on ' + tuple.screen + ' with a drawn body in it (' + seen + '), so "no stage heart" is not shown by this run; the kit sentence is ' + b.file + ' line ' + b.line + ': "' + b.quote + '"', {...facts, proposedBasis: b})
        : none.approved ? obs('stage', clause, 'not-applicable', 'no stage heart on ' + tuple.screen + ' (' + b.file + ' line ' + b.line + ': "' + b.quote + '"); measured in this run: ' + seen, facts, b)
        : obs('stage', clause, 'unproven', 'would be not applicable (no stage heart), but this rule is not approved yet', {...facts, proposedBasis: b}));
    }
    else {
      // With a readout the heart is the largest joined body of changed pixels, of any brightness, and it must be the readout's box.
      // Without one the brightness rule stands alone.
      const said = still?.readout ?? null, q = said?.before ?? null, box = q?.heart?.outline ?? null, same = JSON.stringify(said?.before ?? null) === JSON.stringify(said?.after ?? null);
      const cross = q && !q.error ? againstReadout({drawn: o.drawn, box, width: W, height: H, tolerance: READOUT_PX}) : null;
      Object.assign(facts, {readout: said, readoutSameBeforeAndAfterThePictures: said ? same : null, readoutAgainstPixels: cross});
      const body = cross ? o.drawn.largest : o.heart;
      if (!body) out.push(obs('stage', clause, 'failed', cross ? 'no pixel changed inside any canvas when the canvases were hidden, so nothing is drawn there' : 'no drawn body in any canvas: no pixel both changed when the canvases were hidden and was brighter than ' + o.bodySum + ' (sum of three channels)', facts));
      else if (q?.error) out.push(obs('stage', clause, 'unproven', 'the scene readout threw: ' + q.error, facts));
      else if (cross && !same) out.push(obs('stage', clause, 'unproven', 'the scene readout changed between the first and the last still picture, so the pictures and the readout are not of one frame', facts));
      else if (cross && q.frame?.frozen !== true) out.push(obs('stage', clause, 'unproven', 'the scene readout does not say the frame is frozen at the still address (frame.frozen is ' + JSON.stringify(q.frame?.frozen) + ')', facts));
      else if (cross && !cross.agrees) out.push(obs('stage', clause, 'failed', 'the scene readout and the pictures disagree by more than ' + READOUT_PX + ' px: ' + cross.why, facts));
      else {
        const [l, t, r, b] = body.box, cx = (l + r) / 2 / W, cy = (t + b) / 2 / H, bad = [];
        if (Math.abs(cx - R.middleX) > R.toleranceX + 1e-9) bad.push('its centre is at ' + cx.toFixed(4) + ' of the width, outside ' + R.middleX + ' +/- ' + R.toleranceX);
        if (tuple.band === 'wide' && Math.abs(cy - R.wideY) > R.toleranceY + 1e-9) bad.push('its centre is at ' + cy.toFixed(4) + ' of the height, outside ' + R.wideY + ' +/- ' + R.toleranceY);
        if (tuple.band === 'medium' && (cy < R.mediumY[0] - 1e-9 || cy > R.mediumY[1] + 1e-9)) bad.push('its centre is at ' + cy.toFixed(4) + ' of the height, outside ' + R.mediumY.join(' to '));
        if (tuple.band === 'sheets' && b / H > L.phone.heartTopShare + 1e-9) bad.push('it ends at ' + (b / H).toFixed(4) + ' of the height, below the top ' + L.phone.heartTopShare);
        if (l <= 0 || t <= 0 || r >= W || b >= H) bad.push('it touches the edge of the window, so it is cut or larger than the window');
        const cv = o.canvases ?? [];
        if (cross && !cv.some(c => box[0] >= c[0] - READOUT_PX && box[1] >= c[1] - READOUT_PX && box[2] <= c[0] + c[2] + READOUT_PX && box[3] <= c[1] + c[3] + READOUT_PX)) bad.push('the readout\'s heart box ' + box.map(v => v.toFixed(1)).join(',') + ' is not whole inside any canvas, so the heart is cut by its canvas');
        Object.assign(facts, {heartBoxPx: body.box, centreShare: [cx, cy], bottomShare: b / H, heartFoundBy: cross ? 'largest joined body of changed pixels, equal to the readout\'s heart.outline within ' + READOUT_PX + ' px' : 'brightness rule alone (no readout on this page)'});
        const how = cross ? ', and is the readout\'s heart box within ' + READOUT_PX + ' px (sides differ by ' + cross.sides.join(', ') + ' px)' : '; no readout on this page, so heart and reflection are split by brightness alone, which proves no split';
        out.push(bad.length ? obs('stage', clause, 'failed', 'the largest drawn body (' + (r - l) + ' x ' + (b - t) + ' px): ' + bad.join('; '), facts)
          : obs('stage', clause, 'unproven', 'the largest drawn body (' + (r - l) + ' x ' + (b - t) + ' px) stands at ' + cx.toFixed(4) + ', ' + cy.toFixed(4) + ' of the window, inside the range' + how + '; the focal plane is not yet cross-checked in pixels (slice 3)', facts));
      }
    }
  }
  // depthLayers: flat top and bottom line, chips under the right end of the top line, no more than the maximum.
  {
    const chips = m.role('chip').length, chrome = m.role('chrome'), clause = 'flat-chrome-chip-position-and-maximum';
    const hasTop = chrome.some(e => e.visible[1] <= 1), hasBottom = chrome.some(e => e.visible[1] > 1);
    const facts = {chips, max: L.chips.max, topLine: hasTop, bottomLine: hasBottom, ...m.brief};
    out.push(gate('depthLayers', clause, ['line', 'unknown'], facts) ?? (chips > L.chips.max ? obs('depthLayers', clause, 'failed', chips + ' chips', facts)
      : !hasTop || !hasBottom ? obs('depthLayers', clause, 'unproven', 'no ' + (!hasTop ? 'top' : 'bottom') + ' line is in view at rest', facts)
      : awaiting('chrome').length ? obs('depthLayers', clause, 'unproven', awaiting('chrome').length + ' small mark(s) claimed as chrome: ' + awaiting('chrome')[0].why, facts)
      : obs('depthLayers', clause, 'satisfied', 'top and bottom line flat; ' + chips + ' chip(s), each flat under the right end of the top line', facts)));
  }
  // text on glass: weight, case, figures. One observation for the whole clause.
  {
    const clause = 'glass-weight-case-tabular-figures', want = L.text.weightOnGlass, runs = m.glassRuns, bad = {weight: [], case: [], figures: []};
    for (const r of runs) {
      if (r.style.fontWeight !== want) bad.weight.push({text: r.text.slice(0, 40), weight: r.style.fontWeight, in: r.parentDesc});
      const cf = r.style.textTransform !== 'none' ? ['text-transform ' + r.style.textTransform] : caseFaults(r.text, configText);
      if (cf.length) bad.case.push({text: r.text.slice(0, 40), why: cf[0], in: r.parentDesc});
      const w = Object.values(r.digits).flatMap(d => [d[0], d[1]]);
      // Widths read in place are screen widths; on a turned panel they are foreshortened, so there the style probe below carries the rule.
      if (!r.transforms && w.length && Math.max(...w) - Math.min(...w) > EPS) bad.figures.push({text: r.text.slice(0, 40), widths: r.digits, in: r.parentDesc});
    }
    const key = s => JSON.stringify([s.fontFamily, s.fontSize, s.fontWeight, s.fontStyle, s.fontVariantNumeric, s.fontFeatureSettings, s.letterSpacing]);
    const probes = new Map(probe.styles.map(p => [JSON.stringify(p.style), p])), fontsUnproven = [];
    for (const k of new Set(runs.map(r => key(r.style)))) {
      const p = probes.get(k);
      if (!p || !p.widths || !p.sameFont) fontsUnproven.push(k);
      else if (Math.max(...p.widths) - Math.min(...p.widths) > EPS) bad.figures.push({style: JSON.parse(k), tenDigitWidths: p.widths});
    }
    const facts = {textNodesOnGlass: runs.length, weightWanted: want, wrongWeight: bad.weight.length, wrongCase: bad.case.length, unequalFigures: bad.figures.length,
      examples: {weight: bad.weight.slice(0, 5), case: bad.case.slice(0, 5), figures: bad.figures.slice(0, 5)}, fontUsed: probe.fonts, holdsFor: 'the font this machine used, named in fontUsed'};
    const n = bad.weight.length + bad.case.length + bad.figures.length;
    out.push(n ? obs('text', clause, 'failed', bad.weight.length + ' node(s) not weight ' + want + ', ' + bad.case.length + ' not in sentence case, ' + bad.figures.length + ' with unequal figures', facts)
      : !cover ? obs('text', clause, 'unproven', 'no fault in the ' + runs.length + ' node(s) found on marked panels, but ' + (missing || sayFaults(m.roleFaults)), facts)
      : fontsUnproven.length ? obs('text', clause, 'unproven', 'the ten-digit probe could not be read in the same font for ' + fontsUnproven.length + ' style(s)', facts)
      : !runs.length ? na('text', clause, 'no-text-on-glass')
      : obs('text', clause, 'satisfied', runs.length + ' text node(s) on glass: weight ' + want + ', sentence case, equal figures in every style', facts));
  }
  // text: no capital smaller than the share of the screen's height. Two heights, either one under the limit fails:
  // the font's own capital height (the browser's cap unit), and the ink really painted, read from pictures by difference.
  {
    const clause = 'painted-cap-height', limit = L.text.minCapShare * tuple.height;
    const key = s => JSON.stringify([s.fontFamily, s.fontSize, s.fontWeight, s.fontStyle, s.fontVariantNumeric, s.fontFeatureSettings, s.letterSpacing]);
    const caps = new Map(probe.styles.map(p => [JSON.stringify(p.style), p]));
    if (!still) out.push(obs('text', clause, 'unproven', 'no still visit was made', {limitPx: limit}));
    else {
      const sl = still.record.load, sf = [...still.record.faults];
      if (sl.http !== 200) sf.push('HTTP status ' + sl.http);
      if (sl.finalPath !== null && sl.finalPath !== still.record.path) sf.push('address changed to ' + sl.finalPath);
      if (sl.pageErrors.length) sf.push('page error: ' + sl.pageErrors[0]);
      if (sl.consoleErrors.length) sf.push('console error: ' + sl.consoleErrors[0]);
      if (still.error) sf.push(still.error);
      if (!still.ink) sf.push('ink could not be read from the still pictures');
      const rows = still.ink ?? [], bad = {metric: [], noInk: [], painted: []}, open = {moving: 0, colour: 0, metric: 0, scrollCut: 0}, cutExamples = [], movingExamples = [];
      bad.cut = []; let fontCapOnly = 0, smallestX = Infinity;
      const stillRuns = still.census?.runs ?? [], animated = new Set((still.census?.rest?.running ?? []).map(a => a.target).filter(i => i >= 0));
      for (const r of rows) {
        const p = caps.get(key(r.style)), where = {text: r.text.slice(0, 40), in: r.in, fontSize: r.style.fontSize};
        if (!p || !(p.cap > 0) || !p.sameFont) open.metric++;
        else if (p.cap < limit - 1e-9) bad.metric.push({...where, fontCapPx: p.cap});
        if (!r.colourRead) { open.colour++; continue; }
        if (animated.size && stillRuns[r.run]?.ancestors.some(a => animated.has(a))) { open.moving++; if (movingExamples.length < 5) movingExamples.push({...where, why: 'inside an element with a running animation'}); continue; }
        if (!r.moving && r.noInk) bad.noInk.push({...where, charactersWithNoInk: r.noInk, of: r.characters, examples: r.noInkExamples});
        if (!r.moving && r.witnesses && r.paintedCapPx < limit - 1e-9) bad.painted.push({...where, paintedCapPx: r.paintedCapPx, character: r.smallestWitness});
        if (r.cut || r.clipped) {
          // Cut by the window, or by a box that cannot scroll: failed. Cut by a scrolling box: to be measured after scrolling.
          const run = stillRuns[r.run], q = run?.rect, byWindow = !!q && (q[0] < -0.5 || q[1] < -0.5 || q[0] + q[2] > tuple.width + 0.5 || q[1] + q[3] > tuple.height + 0.5);
          const fixed = !byWindow && !(run?.clippedBy?.length && run.clippedBy.every(c => c.scrolls)), row = {...where, charactersCut: r.cut + r.clipped, of: r.cut + r.clipped + r.characters, by: byWindow ? 'window' : fixed ? 'box that cannot scroll' : 'scrolling box'};
          if (byWindow || fixed) bad.cut.push(row); else { open.scrollCut++; if (cutExamples.length < 5) cutExamples.push(row); }
        }
        if (r.paintedXHeightPx !== null) smallestX = Math.min(smallestX, r.paintedXHeightPx);
        if (r.moving) { open.moving++; if (movingExamples.length < 5) movingExamples.push({...where, why: r.moving + ' pixel(s) in its character boxes changed between the still pictures taken with the text shown (first, 300 ms later, and last)'}); }
        if (!r.witnesses && r.characters) fontCapOnly++;
      }
      // Text with no part in view is not in the rows above; the census lists it with what hides it. It is judged by the same rule as cut text.
      const away = still.census?.outOfView ?? [], awayBy = {window: 0, 'box that cannot scroll': 0, 'scrolling box': 0};
      for (const o of away) {
        const row = {text: o.text.slice(0, 40), in: o.in, fontSize: o.fontSize, charactersCut: 'all', by: o.by === 'window' ? 'window (no part of it is inside)' : o.by + ' ' + (o.box ?? '')};
        awayBy[o.by]++;
        if (o.by === 'scrolling box') { open.scrollCut++; if (cutExamples.length < 5) cutExamples.push(row); } else bad.cut.push(row);
      }
      const n = bad.metric.length + bad.noInk.length + bad.painted.length + bad.cut.length, hidden = still.census?.clippedToNothing ?? [];
      const facts = {address: sl.address, limitPx: limit, share: L.text.minCapShare, textNodes: rows.length, fontCapUnderLimit: bad.metric.length, nodesWithUninkedCharacters: bad.noInk.length,
        paintedCapUnderLimit: bad.painted.length, smallestPaintedCapPx: rows.reduce((m, r) => r.paintedCapPx === null ? m : Math.min(m, r.paintedCapPx), Infinity),
        cutByWindowOrFixedBox: bad.cut.length, judgedByFontCapitalOnly: fontCapOnly, smallestPaintedXHeightPx: Number.isFinite(smallestX) ? smallestX : null, xHeightNote: 'recorded, not judged',
        textNodesWithNoPartInView: {count: away.length, by: awayBy}, clippedToNothing: {count: hidden.length, nodes: hidden.slice(0, 40)}, rest: still.census?.rest ?? null,
        examples: {fontCap: bad.metric.slice(0, 5), noInk: bad.noInk.slice(0, 5), painted: bad.painted.slice(0, 5), cut: bad.cut.slice(0, 5), cutByScrollingBox: cutExamples, moving: movingExamples}, notSettled: open, layoutAsPlain: still.layout,
        fontUsed: probe.fonts, holdsFor: 'the font this machine used, named in fontUsed', method: 'ink = picture as shown against picture with text fill transparent, inside each character box'};
      if (!Number.isFinite(facts.smallestPaintedCapPx)) facts.smallestPaintedCapPx = null;
      out.push(n ? obs('text', clause, 'failed', bad.metric.length + ' node(s) whose font capital height is under ' + limit.toFixed(2) + ' px, ' + bad.noInk.length + ' with character(s) that paint no ink, ' + bad.painted.length + ' whose painted capital is under the limit, ' + bad.cut.length + ' cut by the window or by a box that cannot scroll (' + (awayBy.window + awayBy['box that cannot scroll']) + ' of them with no part in view)', facts)
        : sf.length ? obs('text', clause, 'unproven', 'still visit: ' + sf.join('; '), facts)
        : !still.layout?.equal ? obs('text', clause, 'unproven', 'the still address does not lay out as the plain one: ' + (still.layout?.why ?? 'not compared'), facts)
        : open.metric || open.colour || open.moving ? obs('text', clause, 'unproven', open.metric + ' node(s) with no font capital height read, ' + open.colour + ' with a colour not read, ' + open.moving + ' moving (over pixels that changed between the still pictures taken with the text shown, or inside a running animation)', facts)
        : open.scrollCut ? obs('text', clause, 'unproven', open.scrollCut + ' of ' + (rows.length + away.length) + ' node(s) are cut by a scrolling box or scrolled out of view in one; they are to be measured after scrolling that box (slice 2)', facts)
        : !rows.length ? obs('text', clause, 'unproven', 'no text found', facts)
        : obs('text', clause, 'satisfied', rows.length + ' text node(s): every character paints ink, font capital height and painted capital both at least ' + limit.toFixed(2) + ' px; ' + fontCapOnly + ' node(s) with no capital or digit judged by the font capital height and ink alone', facts));
    }
  }
  // hairlines, the part the page's own boxes can show: every part measures as a hairline part, and no more lines than the maximum.
  // Width, crossings, dots and rerouting are read from pixels and events in slice 2; until then this clause cannot be satisfied.
  {
    const parts = m.role('hairline'), lines = new Set(parts.filter(e => e.hairline?.part === 'line').map(e => e.hairline.id)), fs = faultsOf('hairline');
    const facts = {parts: parts.length, lines: lines.size, max: L.hairlines.max, faults: fs.slice(0, 8)}, clause = 'inventory-width-count-and-crossings';
    if (fs.length) out.push(obs('hairlines', clause, 'failed', sayFaults(fs), facts));
    else if (lines.size > L.hairlines.max) out.push(obs('hairlines', clause, 'failed', lines.size + ' hairlines in view, the maximum is ' + L.hairlines.max, facts));
    else if (parts.length) out.push(obs('hairlines', clause, 'unproven', lines.size + ' hairline(s) claimed, each part measures as a part; painted width, count from pixels and crossings are slice 2', facts));
  }
  // touch targets: every control a visitor can reach, at its full box.
  {
    const min = L.minTouchPx, targets = census.elements.filter(e => e.target && e.visible && !e.target.disabled && e.target.pointerEvents !== 'none');
    const small = targets.filter(e => e.rect[2] < min - EPS || e.rect[3] < min - EPS);
    const facts = {controls: targets.length, minPx: min, tooSmall: small.length, examples: small.slice(0, 8).map(e => ({name: e.target.name, element: e.desc, box: e.rect, inlineInText: e.target.inline}))};
    out.push(small.length ? obs('smallerScreens', 'minimum-touch-targets', 'failed', small.length + ' of ' + targets.length + ' controls are smaller than ' + min + ' px', facts)
      : obs('smallerScreens', 'minimum-touch-targets', 'unproven', 'all ' + targets.length + ' controls in the resting view are at least ' + min + ' px; controls that appear only after an action are judged with the event clauses (slice 2)', facts));
  }
  return {observations: out, faults, brief: m.brief};
}
