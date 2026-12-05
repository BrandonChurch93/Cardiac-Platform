// What the judge learned by scrolling each scrolling box itself (see scrollVisit in visit.mjs). Pure: it reads the record of
// the stops and the ink read at each stop, and says for each text node and each element inside a box what scrolling showed.
//
// Lead's rulings (4 December 2026): about 4:45 PM MT, (b) "a surface cut by a clipping box is allowed only if that box is its own
// panel's or sheet's scrolling box and it can be scrolled whole into view. The judge proves it by scrolling the box and measuring
// there. On arrival the panel's heading and its first row must be whole. A surface cut by a box that cannot scroll fails."
// (c) "Text the same." 7:02 PM MT, a: "A figure, picture, chart or control must be seen whole ... Running text and lists of rows
// pass when every part can be reached by scrolling."

// The best reading of a character over all stops. i whole in view and inked; k its box over the box's edge by no more than the
// font's box exceeds its line, ink whole inside; n whole in view, no ink; m over moving pixels; u at the edge and not read;
// w at the edge, where the page changes without the text; x at the edge with ink in the edge row; c cut; o out of view.
// (See the edge ruling in ink.mjs.)
const rank = {i: 8, k: 7, n: 6, m: 5, u: 4, w: 3, x: 2, c: 1, o: 0};
// One box: every text node seen at any stop, with the best reading of each character over all stops; and every element.
export function mergeStops(box) {
  const texts = new Map(), elements = new Map(), away = new Map();
  // The stop that stands where the box stood on arrival: the reading of each character there, by text node. Read by the rule of
  // the heading and first row ("on arrival ... must be whole").
  const arrival = new Map(), home = box.stops.find(s => s.at && box.started && Math.abs(s.at[0] - box.started[0]) <= 1 && Math.abs(s.at[1] - box.started[1]) <= 1);
  for (const [n, run] of (home?.runs ?? []).entries()) if (home.ink?.[n]?.colourRead && typeof home.ink[n].states === 'string') arrival.set(run.order, home.ink[n].states);
  for (const stop of box.stops) {
    for (const [n, run] of (stop.runs ?? []).entries()) {
      const ink = stop.ink?.[n] ?? null, count = run.chars?.length ?? 0;
      let t = texts.get(run.order);
      if (!t) texts.set(run.order, t = {order: run.order, text: run.text, in: run.parentDesc, parent: run.parent, style: run.style, heading: !!run.heading, characters: count, states: Array(count).fill('o'), edge: Array(count).fill(null), cutPx: Array(count).fill(Infinity), paintedCapPx: null, colourRead: true, changed: false, stops: 0});
      if (t.text !== run.text || t.characters !== count) { t.changed = true; continue; }
      t.stops++;
      // How far each character's box stood outside what the box lets through, at the stop where that was least.
      const v = run.visible; if (v && run.chars) for (const [k, [, x, y, w, h]] of run.chars.entries()) {
        if (x + w <= v[0] || x >= v[0] + v[2] || y + h <= v[1] || y >= v[1] + v[3]) continue;
        t.cutPx[k] = Math.min(t.cutPx[k], Math.max(0, v[0] - x, v[1] - y, x + w - v[0] - v[2], y + h - v[1] - v[3])); }
      if (!ink) { t.colourRead = false; continue; }
      if (!ink.colourRead) t.colourRead = false;
      const s = ink.states ?? '';
      const edges = new Map(ink.edges ?? []);
      for (let k = 0; k < count; k++) if ((rank[s[k]] ?? 0) > rank[t.states[k]]) { t.states[k] = s[k]; t.edge[k] = edges.get(k) ?? null; }
      for (const [, h] of ink.caps ?? []) if (t.paintedCapPx === null || h < t.paintedCapPx) t.paintedCapPx = h;
    }
    for (const o of stop.outOfView ?? []) if (!away.has(o.order)) away.set(o.order, {order: o.order, text: o.text, in: o.in, style: o.style ?? null});
    for (const e of stop.elements ?? []) {
      let x = elements.get(e.i);
      if (!x) elements.set(e.i, x = {i: e.i, desc: e.desc, tag: e.tag, wholeAtStop: null, across: [], down: []});
      const r = e.rect, v = e.visible; if (!v || !(r[2] > 0) || !(r[3] > 0)) continue;
      if (x.wholeAtStop === null && v[0] - r[0] <= 0.5 && v[1] - r[1] <= 0.5 && r[0] + r[2] - v[0] - v[2] <= 0.5 && r[1] + r[3] - v[1] - v[3] <= 0.5) x.wholeAtStop = stop.k;
      x.across.push([(v[0] - r[0]) / r[2], (v[0] + v[2] - r[0]) / r[2], 0.5 / r[2]]); x.down.push([(v[1] - r[1]) / r[3], (v[1] + v[3] - r[1]) / r[3], 0.5 / r[3]]);
    }
  }
  // Do the parts seen at the stops, laid end to end, cover the whole element? Each part is a share of the element's own box.
  const covers = parts => { let at = 0; for (const [a, b, slack] of [...parts].sort((p, q) => p[0] - q[0])) { if (a > at + slack) return false; at = Math.max(at, b); } return parts.length > 0 && at >= 1 - Math.max(...parts.map(p => p[2])); };
  for (const x of elements.values()) { x.everyPartReached = covers(x.across) && covers(x.down); delete x.across; delete x.down; }
  for (const t of texts.values()) { const s = t.states.join(''); t.reading = t.changed ? 'changed' : !t.colourRead ? 'colour not read' : /[oc]/.test(s) ? 'not reached' : s.includes('x') ? 'ink at the edge' : s.includes('w') ? 'page changes' : s.includes('u') ? 'ink not read' : s.includes('m') ? 'moving' : s.includes('n') ? 'no ink' : 'whole';
    t.notReached = (s.match(/[oc]/g) ?? []).length;
    const least = t.states.map((c, k) => c === 'o' || c === 'c' ? t.cutPx[k] : -1).filter(x => x >= 0); t.leastCutPx = least.length && least.every(Number.isFinite) ? Math.round(Math.max(...least) * 1000) / 1000 : null; delete t.cutPx; t.noInk = (s.match(/n/g) ?? []).length;
    // Characters whose box stood over the box's edge at their best stop: how many, how far over, what the font allows, how clear the ink.
    const at = letter => t.edge.filter((e, k) => e && t.states[k] === letter), most = (rows, key) => Math.max(...rows.map(e => e[key]));
    const whole = at('k'), touching = at('x'); t.notRead = at('u').length; t.pageChanges = at('w').length;
    if (whole.length) t.overEdge = {characters: whole.length, boxOverEdgePx: most(whole, 'boxOverEdgePx'), fontOverLinePx: most(whole, 'fontOverLinePx'), allowedPx: most(whole, 'allowedPx'), inkClearPx: Math.min(...whole.map(e => e.inkClearPx))};
    if (touching.length) t.inkAtEdge = {characters: touching.length, boxOverEdgePx: most(touching, 'boxOverEdgePx'), fontOverLinePx: most(touching, 'fontOverLinePx'), allowedPx: most(touching, 'allowedPx')};
    delete t.edge; delete t.states; }
  const never = [...away.values()].filter(o => !texts.has(o.order));
  const complete = box.stops.length === box.stopsWanted && !box.bothWays && box.stops.every(s => s.sameBoxAsBefore && s.shown && s.hidden) && box.stops.length > 0;
  return {n: box.n, i: box.i, desc: box.desc, role: box.role, markedBy: box.markedBy, stops: box.stops.length, stopsWanted: box.stopsWanted, bothWays: !!box.bothWays, complete,
    putBack: !!box.putBack && Math.abs(box.putBack[0] - box.started[0]) <= 1 && Math.abs(box.putBack[1] - box.started[1]) <= 1, texts, elements, neverInView: never, arrival};
}

// The reading of one text node (by its place among the page's text nodes) from the boxes it stands in.
// 'whole': every character was in view and painted ink at some stop. 'unproven' where the judge's scrolling could not settle it.
export function textAfterScroll(boxes, order, ancestors) {
  const mine = boxes.filter(b => ancestors.includes(b.i));
  if (!mine.length) return {reading: 'unproven', why: 'its scrolling box was not scrolled by the judge'};
  if (mine.length > 1) return {reading: 'unproven', why: 'it stands inside ' + mine.length + ' scrolling boxes, one inside the other; the judge scrolls one at a time'};
  const b = mine[0], t = b.texts.get(order);
  if (!b.complete) return {reading: 'unproven', why: 'the box ' + b.desc + ' was not scrolled from end to end (' + b.stops + ' of ' + b.stopsWanted + ' stops' + (b.bothWays ? ', and it scrolls both ways' : '') + ')', box: b.desc};
  if (!t) return {reading: 'not reached', why: 'no part of it came into view at any of ' + b.stops + ' stops of ' + b.desc, box: b.desc};
  if (t.reading === 'changed' || t.reading === 'colour not read' || t.reading === 'moving') return {reading: 'unproven', why: 'in ' + b.desc + ': ' + t.reading, box: b.desc, text: t};
  if (t.reading === 'ink not read') return {reading: 'unproven', why: t.notRead + ' character(s) stand over the edge of ' + b.desc + ' at every stop and are not plain letters, digits or signs: a mark of theirs could lie wholly beyond the edge, where the judge cannot see it', box: b.desc, text: t};
  if (t.reading === 'page changes') return {reading: 'unproven', why: 'the page changes without the text: at the edge of ' + b.desc + ', where ' + t.pageChanges + ' character(s) stand over it at every stop, the two pictures taken with the text hidden differ in the edge row', box: b.desc, text: t};
  if (t.reading === 'ink at the edge') return {reading: 'ink at the edge', why: 'ink reaches the edge row; the picture cannot tell cut from touching: ' + t.inkAtEdge.characters + ' of ' + t.characters + ' character(s) at the edge of ' + b.desc + ' at their best stop of ' + b.stops + ' (the character box stood over the edge by ' + t.inkAtEdge.boxOverEdgePx + ' px or less; the font\'s box exceeds its line by ' + t.inkAtEdge.fontOverLinePx + ' px, ' + t.inkAtEdge.allowedPx + ' px on a side)', box: b.desc, text: t};
  return {reading: t.reading, why: t.reading === 'whole' ? 'every character came into view and painted ink within ' + b.stops + ' stops of ' + b.desc
      + (t.overEdge ? '; ' + t.overEdge.characters + ' character box(es) stood over the edge of ' + b.desc + ' by ' + t.overEdge.boxOverEdgePx + ' px or less, no more than the font\'s box exceeds its line (' + t.overEdge.fontOverLinePx + ' px, ' + t.overEdge.allowedPx + ' px on a side), with their ink whole inside, clear of the edge by ' + t.overEdge.inkClearPx + ' px or more' : '')
    : t.reading === 'no ink' ? t.noInk + ' of ' + t.characters + ' character(s) came whole into view in ' + b.desc + ' and painted no ink'
    : t.notReached + ' of ' + t.characters + ' character(s) never came whole into view at any of ' + b.stops + ' stops of ' + b.desc + (t.leastCutPx !== null ? ' (the box of each, which is the font\'s own height, was cut by ' + t.leastCutPx + ' px or less at its best stop)' : ''), box: b.desc, text: t};
}

// The reading of one element cut by a scrolling box. `whole` asks for one stop with all of it in view (figures, pictures,
// charts, controls); without it every part must have been reached.
export function elementAfterScroll(boxes, i, ancestors, whole) {
  const mine = boxes.filter(b => ancestors.includes(b.i));
  if (!mine.length) return {reading: 'unproven', why: 'its scrolling box was not scrolled by the judge'};
  if (mine.length > 1) return {reading: 'unproven', why: 'it stands inside ' + mine.length + ' scrolling boxes, one inside the other; the judge scrolls one at a time'};
  const b = mine[0], e = b.elements.get(i);
  if (!b.complete) return {reading: 'unproven', why: 'the box ' + b.desc + ' was not scrolled from end to end (' + b.stops + ' of ' + b.stopsWanted + ' stops' + (b.bothWays ? ', and it scrolls both ways' : '') + ')', box: b.desc};
  if (!e) return {reading: 'not reached', why: 'it was not found at any of ' + b.stops + ' stops of ' + b.desc, box: b.desc};
  if (e.wholeAtStop !== null) return {reading: 'whole', why: 'whole in view at stop ' + e.wholeAtStop + ' of ' + b.desc, box: b.desc};
  if (!whole && e.everyPartReached) return {reading: 'whole', why: 'every part of it came into view within ' + b.stops + ' stops of ' + b.desc, box: b.desc};
  return {reading: 'not reached', why: (whole ? 'at no stop of ' : 'not every part of it came into view at the ' + b.stops + ' stops of ') + b.desc + (whole ? ' was it whole in view' : ''), box: b.desc};
}
