// Runs inside the page. Reads rectangles and computed styles only; it changes
// nothing. The judge works from what this returns, saved as written.
// Markers (data-layout-role, data-layout-opened) are copied as claims. The
// measured facts beside them are what the judge checks the claims against.
export function census(opts) {
  const vw = innerWidth, vh = innerHeight, styles = new Map();
  const cs = e => { let s = styles.get(e); if (!s) styles.set(e, s = getComputedStyle(e)); return s; };
  const all = [...document.body.querySelectorAll('*')], index = new Map(all.map((e, i) => [e, i]));
  const box = r => [r.left, r.top, r.width, r.height].map(n => Math.round(n * 1000) / 1000);
  const alpha = c => { // alpha of a computed colour string
    if (!c || c === 'transparent') return 0;
    const m = /^rgba\(([^)]+)\)$/.exec(c); if (m) return Number(m[1].split(',')[3]);
    const s = c.split('/'); return s.length > 1 ? parseFloat(s[1]) : 1;
  };
  // Visible part of a rectangle: cut by the viewport and by every ancestor that clips.
  // What of box r the clipping boxes and the window let through. For text, `own` is true: the text's own parent clips it too.
  // An element clipped to nothing (clip-path inset of half or all on every side, or the old clip rect of zeros on a positioned box,
  // the way text is kept for screen readers only) lets nothing through: it and what it holds are not on the page.
  const nothing = s => /^inset\((?:(?:50|100)%\s*)+\)$/.test(s.clipPath) || (/^rect\(0px,? 0px,? 0px,? 0px\)$/.test(s.clip) && (s.position === 'absolute' || s.position === 'fixed'));
  // clippers: after each call, the clipping boxes that really took something off, each with whether it can scroll.
  let clippers = [];
  const scrolls = (n, s) => (['auto', 'scroll'].includes(s.overflowY) && n.scrollHeight > n.clientHeight + 1) || (['auto', 'scroll'].includes(s.overflowX) && n.scrollWidth > n.clientWidth + 1);
  const foldedBy = e => {
    for (let n = e; n && n !== document.documentElement; n = n.parentElement) {
      const s = cs(n);
      if (s.display === 'inline' || s.display === 'contents') continue; // overflow does not clip there, and such a box reports no size
      if ((s.overflowX !== 'visible' && n.clientWidth <= 0) || (s.overflowY !== 'visible' && n.clientHeight <= 0)) return desc(n);
    }
    return null;
  };
  // hiddenBy: for a box with no part in view, the nearest clipping ancestor that leaves nothing of it, or null when only the window does.
  const hiddenBy = (e, r) => {
    let l = r.left, t = r.top, rt = r.right, b = r.bottom;
    for (let n = e; n && n !== document.documentElement; n = n.parentElement) {
      const s = cs(n);
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
      const q = n.getBoundingClientRect();
      if (s.overflowX !== 'visible') { l = Math.max(l, q.left); rt = Math.min(rt, q.right); }
      if (s.overflowY !== 'visible') { t = Math.max(t, q.top); b = Math.min(b, q.bottom); }
      if (!(rt - l > 0 && b - t > 0)) return {desc: desc(n), scrolls: scrolls(n, s)};
    }
    return null;
  };
  const clippedOut = e => { for (let n = e; n && n !== document.documentElement; n = n.parentElement) if (nothing(cs(n))) return true; return false; };
  // The size an element is laid out at, before any turn or scale: its box on screen is larger or smaller than this under a transform.
  const laid = n => typeof n.offsetWidth === 'number' ? [n.offsetWidth, n.offsetHeight] : n.clientWidth > 0 && n.clientHeight > 0 ? [n.clientWidth, n.clientHeight] : null;
  // The window-edge ruling (lead, 5 December 2026, 1:16 AM MT): "Where a scrolling box's edge lies on the window's edge (within half a
  // pixel), the scrolling box is the cutter; what it holds is judged at the stops; a row out of view inside it is not cut by the window.
  // A box that cannot scroll, and anything cut by the window outside every scrolling box, fail as before." So a clipping ancestor is
  // listed as a cutter when it takes more than half a pixel off what the window and the boxes inside it left (as before), or when it
  // scrolls along that axis, its edge on that side lies within half a pixel of the window's, and it takes more than half a pixel off
  // what the boxes inside it left of the element's own box (the second running box, [xl, xt, xr, xb], which the window does not trim).
  const EDGE_PX = 0.5, scrollsX = (n, s) => ['auto', 'scroll'].includes(s.overflowX) && n.scrollWidth > n.clientWidth + 1, scrollsY = (n, s) => ['auto', 'scroll'].includes(s.overflowY) && n.scrollHeight > n.clientHeight + 1;
  const clip = (e, r, own = false) => {
    let l = Math.max(0, r.left), t = Math.max(0, r.top), rt = Math.min(vw, r.right), b = Math.min(vh, r.bottom), xl = r.left, xt = r.top, xr = r.right, xb = r.bottom;
    clippers = [];
    if (nothing(cs(e))) return null;
    for (let n = own ? e : e.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      const s = cs(n);
      if (nothing(s)) return null;
      if (s.overflowX !== 'visible' || s.overflowY !== 'visible') {
        const q = n.getBoundingClientRect(), was = [l, t, rt, b], near = (a, c) => Math.abs(a - c) <= EDGE_PX;
        const edge = (scrollsX(n, s) && ((near(q.left, 0) && q.left - xl > EDGE_PX) || (near(q.right, vw) && xr - q.right > EDGE_PX))) ||
          (scrollsY(n, s) && ((near(q.top, 0) && q.top - xt > EDGE_PX) || (near(q.bottom, vh) && xb - q.bottom > EDGE_PX)));
        if (s.overflowX !== 'visible') { l = Math.max(l, q.left); rt = Math.min(rt, q.right); xl = Math.max(xl, q.left); xr = Math.min(xr, q.right); }
        if (s.overflowY !== 'visible') { t = Math.max(t, q.top); b = Math.min(b, q.bottom); xt = Math.max(xt, q.top); xb = Math.min(xb, q.bottom); }
        if (edge || l - was[0] > 0.5 || t - was[1] > 0.5 || was[2] - rt > 0.5 || was[3] - b > 0.5) clippers.push({i: index.get(n), desc: desc(n), scrolls: scrolls(n, s), box: [q.left, q.top, q.right, q.bottom].map(v => Math.round(v * 1000) / 1000), clips: [s.overflowX !== 'visible', s.overflowY !== 'visible'], laid: laid(n), ...(edge ? {onWindowEdge: true} : {})});
      }
    }
    return rt - l > 0 && b - t > 0 ? [l, t, rt - l, b - t].map(n => Math.round(n * 1000) / 1000) : null;
  };
  const opacity = e => { let o = 1; for (let n = e; n && n.nodeType === 1; n = n.parentElement) o *= Number(cs(n).opacity); return o; };
  // rendered: takes a box, is not visibility:hidden, and is not inside a subtree the browser skips
  // (a closed <details>, content-visibility:hidden). Opacity is NOT part of it: text faded to nothing
  // still counts as text, so that the ink measurement can fail it.
  const rendered = e => e.getClientRects().length > 0 && cs(e).visibility === 'visible' && (typeof e.checkVisibility !== 'function' || e.checkVisibility());
  const shown = e => rendered(e) && opacity(e) > 0.01;
  const desc = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.split(/\s+/)[0] : '');
  const chain = e => { // every transform and perspective from the element up, nearest first
    const out = [];
    for (let n = e, d = 0; n && n.nodeType === 1; n = n.parentElement, d++) {
      const s = cs(n);
      if (s.transform !== 'none' || s.perspective !== 'none' || (s.rotate && s.rotate !== 'none') || (s.scale && s.scale !== 'none'))
        out.push({depth: d, transform: s.transform, perspective: s.perspective, rotate: s.rotate, scale: s.scale, origin: s.transformOrigin});
    }
    return out;
  };
  // The nearest mark at or above an element. The stage covers nothing (lead, 5 December 2026, 2:57 AM MT: "a surface or a text node whose
  // nearest mark is the stage counts as unmarked"): what stands in a stage with no nearer mark of its own is outside every mark. The
  // stage itself is no unmarked surface: it answers for itself and for nothing it holds. For a text node, `own` is false: its parent
  // is where the words are, so words directly in the stage are unmarked.
  const marked = (e, own = true) => { const m = e.closest('[data-layout-role],[data-hairline-part]');
    return !m || (m.getAttribute('data-layout-role') === 'stage' && !(own && m === e)) ? -1 : index.get(m); };
  // The stage an element stands in: the index of its nearest mark where that mark is a stage and not the element itself. An element with
  // a nearer mark of its own, or with no mark above it, has none. The judge reads it to know the room's own paint (judge.mjs, roomPaint).
  const stageOf = e => { const m = e.closest('[data-layout-role],[data-hairline-part]'); return m && m !== e && m.getAttribute('data-layout-role') === 'stage' ? index.get(m) : null; };
  const targetSel = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=link],[role=slider],' +
    '[role=checkbox],[role=switch],[role=radio],[role=menuitem],[role=option],[tabindex]:not([tabindex="-1"]),[contenteditable=""],[contenteditable=true]';
  const targets = new Set(document.body.querySelectorAll(targetSel));
  const paintOf = s => { const sides = ['Top', 'Right', 'Bottom', 'Left'];
    return {background: alpha(s.backgroundColor) > 0, image: s.backgroundImage !== 'none', backdrop: (s.backdropFilter || 'none') !== 'none',
      border: sides.some(k => parseFloat(s['border' + k + 'Width']) > 0 && s['border' + k + 'Style'] !== 'none' && alpha(s['border' + k + 'Color']) > 0),
      shadow: s.boxShadow !== 'none'}; };
  // An element's ::before and ::after layers are no nodes and have no box the page gives out. What they paint (fill, picture,
  // blur, border, shadow) is counted as their element's own paint, so a surface whose whole fill is such a layer is still a
  // surface here. The layer's own box is not read: it is taken to be its element's.
  const layers = e => { const out = {};
    for (const w of ['::before', '::after']) { const s = getComputedStyle(e, w);
      if (!s || s.content === 'none' || s.content === 'normal' || s.display === 'none' || s.visibility !== 'visible' || parseFloat(s.opacity) === 0) continue;
      const p = paintOf(s); if (Object.values(p).some(Boolean)) out[w] = Object.entries(p).filter(x => x[1]).map(x => x[0]); }
    return out; };
  // A layer's own box, where it can be read: the layer is laid out by `position: absolute` against its element (which is positioned),
  // its four insets and four margins come back in px, and nothing from the layer up is turned, scaled or moved by a transform. Then the
  // box is the element's padding box less the insets and margins. Anywhere else null: the box is not read, and the judge says so.
  const layerBoxes = (e, l) => { const out = {}, s = cs(e), r = e.getBoundingClientRect(), px = v => /^-?[\d.]+px$/.test(v) ? parseFloat(v) : null;
    const still = x => x.transform === 'none' && (!x.rotate || x.rotate === 'none') && (!x.scale || x.scale === 'none') && (!x.translate || x.translate === 'none');
    let flat = true; for (let n = e; n && n.nodeType === 1; n = n.parentElement) if (!still(cs(n))) flat = false;
    for (const w of Object.keys(l)) { const t = getComputedStyle(e, w), v = ['left', 'top', 'right', 'bottom', 'marginLeft', 'marginTop', 'marginRight', 'marginBottom'].map(k => px(t[k]));
      out[w] = flat && still(t) && t.position === 'absolute' && s.position !== 'static' && v.every(n => n !== null)
        ? [r.left + e.clientLeft + v[0] + v[4], r.top + e.clientTop + v[1] + v[5], e.clientWidth - v[0] - v[2] - v[4] - v[6], e.clientHeight - v[1] - v[3] - v[5] - v[7]].map(n => Math.round(n * 1000) / 1000) : null; }
    return out; };
  const paint = e => { const p = paintOf(cs(e)), l = layers(e), own = Object.values(p).some(Boolean); for (const kinds of Object.values(l)) for (const k of kinds) p[k] = true; return [p, l, own]; };
  const elements = [];
  for (const e of all) {
    if (!shown(e)) continue;
    // A hairline part is a claim like any other marker: the role is 'hairline' and the judge measures what it is.
    const part = e.getAttribute('data-hairline-part');
    const role = e.getAttribute('data-layout-role') ?? (part !== null ? 'hairline' : null), isTarget = targets.has(e), [p, layerPaint, paintsOfItsOwn] = paint(e), painted = Object.values(p).some(Boolean);
    // Figures, pictures and charts are listed whether or not they paint a fill of their own: each must be seen whole (see judge.mjs).
    // An element that claims to follow time is listed whatever it paints: the claim is measured at both addresses (ink.mjs, sameLayout).
    const followsTime = e.getAttribute('data-follows-time');
    if (role === null && followsTime === null && !isTarget && !painted && !['CANVAS', 'MAIN', 'FIGURE', 'IMG', 'PICTURE', 'SVG', 'VIDEO'].includes(e.tagName.toUpperCase())) continue;
    const s = cs(e); let r = e.getBoundingClientRect();
    // The box of a drawn SVG shape leaves out its stroke, so a level or upright line has a box of no height or width.
    // Its box here is widened by half the stroke on every side: the stroke's own box, taken with square ends.
    if (typeof SVGGeometryElement !== 'undefined' && e instanceof SVGGeometryElement && s.stroke !== 'none') {
      const h = (parseFloat(s.strokeWidth) || 0) / 2;
      r = {left: r.left - h, top: r.top - h, right: r.right + h, bottom: r.bottom + h, width: r.width + 2 * h, height: r.height + 2 * h};
    }
    const c = clip(e, r), by = clippers;
    const row = {i: index.get(e), desc: desc(e), tag: e.tagName.toLowerCase(), rect: box(r), laid: laid(e), visible: c, role, opened: e.getAttribute('data-layout-opened'),
      markedBy: marked(e), ...(stageOf(e) !== null ? {stage: stageOf(e)} : {}), parent: e.parentElement ? index.get(e.parentElement) ?? -1 : -1, paint: p,
      ...(Object.keys(layerPaint).length ? {paintFromLayers: layerPaint, paintsOfItsOwn, ...(stageOf(e) !== null ? {layerBoxes: layerBoxes(e, layerPaint)} : {})} : {}), transforms: chain(e), opacity: Math.round(opacity(e) * 1000) / 1000,
      pointerEvents: s.pointerEvents, ...(by.length ? {clippedBy: by} : {}), ...(part !== null ? {hairline: {part, kind: e.getAttribute('data-hairline-kind'), state: (e.closest('[data-hairline-state]') ?? e).getAttribute('data-hairline-state'),
        id: (e.closest('[data-hairline-id]') ?? e).getAttribute('data-hairline-id'), inLayer: !!e.closest('[data-hairline-layer]'), alsoLayoutRole: e.getAttribute('data-layout-role')}} : {}),
      position: s.position, inTarget: !!(e.parentElement && e.parentElement.closest(targetSel)), ancestors: [],
      // A card (judge.mjs, cardOf): its address as written, the path the browser resolves it to, and the headings inside it that are rendered.
      ...(role === 'card' ? {card: {href: e.getAttribute('href'), path: (() => { try { return e.tagName.toLowerCase() === 'a' && e.hasAttribute('href') ? new URL(e.getAttribute('href'), location.href).pathname : null; } catch { return null; } })(),
        headings: [...e.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')].filter(rendered).map(desc)}} : {}),
      ...(followsTime !== null ? {followsTime, holdsText: (e.textContent ?? '').trim() !== ''} : {})};
    for (let n = e.parentElement; n && n !== document.body; n = n.parentElement) row.ancestors.push(index.get(n));
    if (isTarget) {
      const cx = c ? c[0] + c[2] / 2 : -1, cy = c ? c[1] + c[3] / 2 : -1, hit = c ? document.elementFromPoint(cx, cy) : null;
      row.target = {disabled: e.matches(':disabled') || e.getAttribute('aria-disabled') === 'true', pointerEvents: s.pointerEvents,
        name: (e.getAttribute('aria-label') || e.textContent || e.getAttribute('title') || '').trim().replace(/\s+/g, ' ').slice(0, 60),
        // reached, in the narrow sense: the control, or something inside it, is on top at the point. A control that lies under an ancestor's own drawing there is not reached, and the ancestor is named in a fact of its own (lead, 5 December 2026, 12:37 PM MT).
        inline: s.display === 'inline', reached: !!hit && (hit === e || e.contains(hit)), ...(hit && hit !== e && hit.contains(e) ? {coveredByAncestor: desc(hit)} : {})};
    }
    // A notice must not be covered: what stands on top at its centre and at four points 2 px inside its corners.
    if (role === 'notice' && c) row.reachedAt = [[c[0] + c[2] / 2, c[1] + c[3] / 2], [c[0] + 2, c[1] + 2], [c[0] + c[2] - 2, c[1] + 2], [c[0] + 2, c[1] + c[3] - 2], [c[0] + c[2] - 2, c[1] + c[3] - 2]].map(([x, y]) => {
      const hit = document.elementFromPoint(x, y), reached = !!hit && (hit === e || e.contains(hit)); return {at: [Math.round(x * 10) / 10, Math.round(y * 10) / 10], reached, ...(reached ? {} : {by: hit ? desc(hit) : 'nothing'})}; });
    if (e.tagName === 'CANVAS') row.canvas = {backing: [e.width, e.height]};
    if (e.tagName === 'MAIN') row.screen = e.getAttribute('data-screen');
    elements.push(row);
  }
  // Text: one row per text node that paints inside the viewport.
  const runs = [], clippedToNothing = [], outOfView = [], walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), range = document.createRange();
  const up = parent => { const a = []; for (let n = parent; n && n !== document.body; n = n.parentElement) a.push(index.get(n)); return a; };
  const styleOf = s => ({fontFamily: s.fontFamily, fontSize: parseFloat(s.fontSize), fontWeight: Number(s.fontWeight), fontStyle: s.fontStyle, textTransform: s.textTransform,
    fontVariantNumeric: s.fontVariantNumeric, fontFeatureSettings: s.fontFeatureSettings, letterSpacing: s.letterSpacing, color: s.color});
  let order = -1;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const parent = node.parentElement, text = node.data;
    order++;
    if (!parent || !text.trim() || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'].includes(parent.tagName) || !rendered(parent)) continue;
    range.selectNodeContents(node);
    const r = range.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) continue;
    // Text clipped to nothing is not on the page, but it is listed by name so that real text cannot hide there unseen.
    if (clippedOut(parent)) { clippedToNothing.push({text: text.replace(/\s+/g, ' ').trim().slice(0, 80), in: desc(parent), ancestors: up(parent)}); continue; }
    // A clipping box with no width or no height of its own (layout size, so a turned panel does not hide it) shows nothing of what it holds.
    const folded = foldedBy(parent);
    if (folded) { clippedToNothing.push({text: text.replace(/\s+/g, ' ').trim().slice(0, 80), in: desc(parent), by: folded + ' (a clipping box with no width or no height)', ancestors: up(parent)}); continue; }
    const c = clip(parent, r, true), by = clippers;
    if (!c) {
      // No part of this text is in view. It is never dropped unseen: it is listed with what hides it.
      const name = text.replace(/\s+/g, ' ').trim().slice(0, 80), h = hiddenBy(parent, r);
      outOfView.push({text: name, in: desc(parent), rect: box(r), fontSize: parseFloat(cs(parent).fontSize), by: h ? (h.scrolls ? 'scrolling box' : 'box that cannot scroll') : 'window', ...(h ? {box: h.desc} : {}),
        style: styleOf(cs(parent)), order, parent: index.get(parent), ancestors: up(parent), heading: !!parent.closest('h1,h2,h3,h4,h5,h6,[role=heading]'), markedBy: marked(parent, false)});
      continue;
    }
    const s = cs(parent), digits = {};
    for (let k = 0; k < text.length; k++) {
      const ch = text[k]; if (ch < '0' || ch > '9') continue;
      range.setStart(node, k); range.setEnd(node, k + 1);
      const w = Math.round(range.getBoundingClientRect().width * 1000) / 1000, d = digits[ch] ??= [w, w, 0];
      d[0] = Math.min(d[0], w); d[1] = Math.max(d[1], w); d[2]++;
    }
    // With opts.chars: the box of every character that is not white space, for the ink measurement.
    let chars;
    if (opts && opts.chars) {
      chars = [];
      for (let k = 0; k < text.length; k++) {
        if (/[\s\u00a0\u00ad\u200b-\u200d\ufeff]/.test(text[k])) continue;
        range.setStart(node, k); range.setEnd(node, k + 1);
        const q = range.getBoundingClientRect(); if (!(q.width > 0 && q.height > 0)) continue;
        chars.push([text[k], ...[q.left, q.top, q.width, q.height].map(n => Math.round(n * 100) / 100)]);
      }
    }
    runs.push({text: text.replace(/\s+/g, ' ').trim(), rect: box(r), ...(by.length ? {clippedBy: by} : {}), ...(chars ? {chars, opacity: opacity(parent)} : {}), visible: c, parent: index.get(parent), parentDesc: desc(parent), markedBy: marked(parent, false),
      inTarget: !!parent.closest(targetSel), transforms: chain(parent).length,
      ancestors: up(parent), order, heading: !!parent.closest('h1,h2,h3,h4,h5,h6,[role=heading]'),
      style: styleOf(s),
      // The line height of the text's own element in px, or null where it is not a number of px ("normal"). Read for the edge ruling.
      lineHeightPx: /^[\d.]+px$/.test(s.lineHeight) ? Math.round(parseFloat(s.lineHeight) * 1000) / 1000 : null,
      digits});
  }
  // Every box that scrolls: where it stands, how far it can go and where it is now. The judge scrolls these itself, last of all.
  const scrollers = [];
  for (const n of all) { const s = cs(n); if (!rendered(n) || !scrolls(n, s)) continue; const q = n.getBoundingClientRect();
    scrollers.push({i: index.get(n), desc: desc(n), role: n.getAttribute('data-layout-role'), markedBy: marked(n), box: [q.left, q.top, q.right, q.bottom].map(v => Math.round(v * 1000) / 1000), laid: laid(n),
      // The top and bottom of what the box shows, inside its border and above any scroll bar of its own. Null for a box that is turned or scaled.
      inner: (() => { const bt = parseFloat(s.borderTopWidth) || 0, bb = parseFloat(s.borderBottomWidth) || 0, bar = Math.max(0, n.offsetHeight - n.clientHeight - Math.round(bt) - Math.round(bb));
        return Math.abs(q.width - n.offsetWidth) <= 0.5 && Math.abs(q.height - n.offsetHeight) <= 0.5 ? [q.top + bt, q.bottom - bb - bar].map(v => Math.round(v * 1000) / 1000) : null; })(),
      client: [n.clientWidth, n.clientHeight], content: [n.scrollWidth, n.scrollHeight], at: [n.scrollLeft, n.scrollTop], overflow: [s.overflowX, s.overflowY], ancestors: up(n.parentElement)}); }
  const host = document.getElementById('priorbeat-heart');
  return {schema: 'cardiac-layout-census/1', href: location.href, viewport: [vw, vh], devicePixelRatio, scroll: [scrollX, scrollY],
    document: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, pointerFine: matchMedia('(pointer: fine)').matches,
    host: host ? {i: index.get(host) ?? -1, data: {...host.dataset}, rect: box(host.getBoundingClientRect())} : null,
    readout: host && typeof host.priorbeatReadout === 'function', elementCount: all.length, elements, runs, clippedToNothing, outOfView, scrollers};
}

// Last step of a visit, after the census and the picture: a hidden line is
// put inside one text parent of each text style, measured and taken out again.
// It holds one digit repeated 200 times; its laid-out width (offsetWidth, which
// a turn or a scale of the panel does not change) divided by 200 is that
// digit's advance, to 0.0025 px. Ten digits, ten widths.
export function figureProbe(parents) {
  const all = [...document.body.querySelectorAll('*')], out = [], N = 200;
  const props = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontVariantNumeric', 'fontFeatureSettings', 'letterSpacing'];
  for (const i of parents) {
    const parent = all[i]; if (!parent) { out.push({parent: i, error: 'gone'}); continue; }
    const span = document.createElement('span');
    span.setAttribute('aria-hidden', 'true');
    span.setAttribute('data-layoutcheck', 'figure-probe'); // the judge's own node: the watch on the tree (tree.mjs, OWN_MARK) does not count it
    span.style.cssText = 'position:absolute;left:0;top:0;visibility:hidden;white-space:nowrap;pointer-events:none;text-transform:none';
    parent.appendChild(span);
    const a = getComputedStyle(parent), b = getComputedStyle(span), widths = [];
    // The probe must carry the parent's font even where a rule of the page restyles spans.
    for (const p of props) span.style.setProperty(p.replace(/[A-Z]/g, m => '-' + m.toLowerCase()), a[p], 'important');
    for (let k = 0; k < 10; k++) { span.textContent = String(k).repeat(N); widths.push(span.offsetWidth / N); }
    // The font's own capital height and x-height, as the browser reports them (CSS units cap and ex), to 0.01 px.
    span.textContent = ''; span.style.display = 'block'; span.style.width = '1px';
    span.style.height = '100cap'; const cap = span.offsetHeight / 100;
    span.style.height = '100ex'; const ex = span.offsetHeight / 100;
    out.push({parent: i, repeats: N, widths, cap, ex, sameFont: props.every(p => a[p] === b[p])});
    span.remove();
  }
  return out;
}
