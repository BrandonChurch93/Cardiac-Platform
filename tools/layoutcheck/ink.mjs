// Ink: what the text really painted, read from pictures by difference.
// a1 and a2 are two pictures of the still page a moment apart; b is the same page
// after the fill of all text was made transparent. Inside the box of a character,
// a pixel is ink when a1 differs from b there by at least `strength` of the
// difference between the text's declared colour and what is behind it (b), and by
// at least `floor` levels of 255. a3 is the page once more with the text shown,
// taken last. A pixel that differs between a1 and a2, or between a1 and a3, is moving
// and proves nothing: a node with any such pixel is neither passed nor failed on its ink. Every number is recomputed here from the saved pictures.
import sharp from 'sharp';

export const INK = {strength: 0.25, floor: 8, still: 2};
export async function decode(bytes) {
  const {data, info} = await sharp(bytes).removeAlpha().raw().toBuffer({resolveWithObject: true});
  if (info.channels !== 3) throw Error('picture is not three channels after decoding');
  return {data, width: info.width, height: info.height};
}
export function colour(text) { // computed colour to [r, g, b, alpha], or null when not in a form read here
  let m = /^rgba?\(([^)]+)\)$/.exec(text ?? '');
  if (m) { const v = m[1].split(/[\s,\/]+/).filter(Boolean).map(Number); return v.length >= 3 && v.every(Number.isFinite) ? [v[0], v[1], v[2], v[3] ?? 1] : null; }
  m = /^color\(srgb ([^)]+)\)$/.exec(text ?? '');
  if (m) { const v = m[1].split(/[\s\/]+/).filter(Boolean).map(Number); return v.length >= 3 && v.every(Number.isFinite) ? [v[0] * 255, v[1] * 255, v[2] * 255, v[3] ?? 1] : null; }
  return null;
}
// A character whose painted height stands for the capital height: capitals with no part below the line, and digits.
export const witness = ch => /[A-IK-PR-Z0-9]/.test(ch);
// Letters as tall as the x-height and no taller, with nothing below the line. Recorded, not judged.
export const xWitness = ch => /[acemnorsuvwxz]/.test(ch);

// With perChar, each row also carries `states`, one letter for each character in order: o out of view, c cut, i inked, n no ink,
// m over moving pixels; and `caps`, the painted height of each capital or digit that was whole in view, by its place in the row.
export function inkOf({a1, a2, a3 = a2, b, census, strength = INK.strength, floor = INK.floor, perChar = false}) {
  const W = a1.width, H = a1.height, same = p => p.width === W && p.height === H;
  if (!same(a2) || !same(a3) || !same(b)) throw Error('the pictures are not one size');
  const out = [];
  for (const [n, run] of census.runs.entries()) {
    const c = colour(run.style.color), row = {run: n, text: run.text.slice(0, 60), in: run.parentDesc, style: run.style, characters: 0, clipped: 0, cut: 0, noInk: 0, noInkExamples: [],
      moving: 0, witnesses: 0, paintedCapPx: null, smallestWitness: null, paintedXHeightPx: null, colourRead: !!c};
    out.push(row); const states = [], caps = []; if (perChar) { row.states = ''; row.caps = caps; }
    if (!c || !run.chars) continue;
    const alpha = c[3] * (run.opacity ?? 1), v = run.visible, vx1 = v[0] + v[2], vy1 = v[1] + v[3];
    for (const [k, [ch, x, y, w, h]] of run.chars.entries()) {
      if (x + w <= v[0] || x >= vx1 || y + h <= v[1] || y >= vy1) { row.clipped++; states[k] = 'o'; continue; }
      const x0 = Math.max(0, Math.floor(x)), x1 = Math.min(W, Math.ceil(x + w)), y0 = Math.max(0, Math.floor(y)), y1 = Math.min(H, Math.ceil(y + h));
      if (x1 <= x0 || y1 <= y0) { row.clipped++; states[k] = 'o'; continue; }
      // A character whose box is partly outside what its clipping boxes and the window let through is cut, not covered.
      if (x < v[0] - 0.5 || y < v[1] - 0.5 || x + w > vx1 + 0.5 || y + h > vy1 + 0.5) { row.cut++; states[k] = 'c'; continue; }
      row.characters++;
      let first = -1, last = -1, moving = 0;
      for (let py = y0; py < y1; py++) {
        let inkHere = false;
        for (let px = x0; px < x1; px++) {
          const i = (py * W + px) * 3; let d = 0, e = 0, s = 0;
          for (let k = 0; k < 3; k++) { d = Math.max(d, Math.abs(a1.data[i + k] - b.data[i + k])); e = Math.max(e, Math.abs(c[k] - b.data[i + k]) * alpha); s = Math.max(s, Math.abs(a1.data[i + k] - a2.data[i + k]), Math.abs(a1.data[i + k] - a3.data[i + k])); }
          if (s > INK.still) { moving++; continue; }
          if (d >= floor && d >= strength * e) inkHere = true;
        }
        if (inkHere) { if (first < 0) first = py; last = py; }
      }
      row.moving += moving;
      const height = first < 0 ? 0 : last - first + 1;
      if (!height) { row.noInk++; if (row.noInkExamples.length < 5) row.noInkExamples.push({character: ch, box: [x, y, w, h]}); }
      if (xWitness(ch) && height && (row.paintedXHeightPx === null || height < row.paintedXHeightPx)) row.paintedXHeightPx = height;
      states[k] = moving ? 'm' : height ? 'i' : 'n'; if (perChar && witness(ch) && height && !moving) caps.push([k, height]);
      if (witness(ch)) { row.witnesses++; if (row.paintedCapPx === null || height < row.paintedCapPx) { row.paintedCapPx = height; row.smallestWitness = ch; } }
    }
    if (perChar) row.states = states.join('');
  }
  return out;
}

// Does the still page lay out exactly as the plain one? Elements by tag, name and box; text by words and box.
//
// Elements that follow time (lead, 4 December 2026, 8:45 PM MT). data-follows-time="place": "no text in it or in any child, equal
// width and height at both addresses; its place may differ." data-follows-time="words": "its words may differ; its box (left, top,
// width, height) may not. An element carrying the mark that breaks its own condition is a finding that names the condition."
// The mark is a claim. Only the element that carries it is let off, and only while it keeps its condition at both addresses: for
// "place" its own left and top, for "words" the text nodes inside it. Everything else, and everything inside it, is compared as ever.
export const FOLLOWS_TIME = ['place', 'words'];
export function sameLayout(plain, still) {
  const follows = {place: 0, words: 0, named: [], broken: []}, pe = plain.elements, se = still.elements;
  const placeOff = new Set(), wordsPlain = new Set(), wordsStill = new Set();
  const under = (c, i) => c.runs.filter(r => (r.ancestors ?? []).includes(i)).map(r => r.text).join(' | ');
  // The marks can be read only where the two addresses hold the same elements in the same order.
  if (pe.length === se.length && pe.every((e, k) => e.desc === se[k].desc)) {
    for (const [k, a] of pe.entries()) {
      const b = se[k], va = a.followsTime ?? null, vb = b.followsTime ?? null;
      if (va === null && vb === null) continue;
      const size = r => r[2] + ' x ' + r[3], sameBox = a.rect.join() === b.rect.join();
      const fail = condition => follows.broken.push({element: a.desc, value: va ?? vb, condition, plain: a.rect, still: b.rect});
      if (va !== vb) fail('it carries the mark at one address only (plain ' + JSON.stringify(va) + ', still ' + JSON.stringify(vb) + ')');
      else if (!FOLLOWS_TIME.includes(va)) fail('the value ' + JSON.stringify(va) + ' is not one of "place" and "words"');
      else if (va === 'place') {
        if (a.holdsText || b.holdsText) fail('an element marked "place" holds no text, in it or in any child; this one holds text');
        else if (a.rect[2] !== b.rect[2] || a.rect[3] !== b.rect[3]) fail('an element marked "place" keeps its width and height; this one is ' + size(a.rect) + ' px at the plain address and ' + size(b.rect) + ' px at the still one');
        else { placeOff.add(k); follows.place++; follows.named.push({element: a.desc, value: va, placeDiffers: !sameBox, plain: a.rect, still: b.rect}); }
      } else if (!sameBox) fail('an element marked "words" keeps its box (left, top, width, height); this one is ' + a.rect.join(', ') + ' at the plain address and ' + b.rect.join(', ') + ' at the still one');
      else { wordsPlain.add(a.i); wordsStill.add(b.i); follows.words++; follows.named.push({element: a.desc, value: va, wordsDiffer: under(plain, a.i) !== under(still, b.i), plain: a.rect, still: b.rect}); }
    }
  } else if ([...pe, ...se].some(e => (e.followsTime ?? null) !== null)) follows.notRead = 'the two addresses do not hold the same elements in the same order, so no mark was read';
  const sig = (c, words) => [...c.elements.map((e, k) => e.desc + ' ' + (placeOff.has(k) ? 'size ' + e.rect[2] + ',' + e.rect[3] : e.rect.join(','))),
    ...c.runs.filter(r => !(r.ancestors ?? []).some(i => words.has(i))).map(r => 'text ' + r.text + ' ' + r.rect.join(','))];
  const p = sig(plain, wordsPlain), s = sig(still, wordsStill), f = follows.broken[0];
  const finding = f ? f.element + ' carries data-follows-time=' + JSON.stringify(f.value) + ' and breaks its own condition: ' + f.condition : null;
  if (p.length !== s.length) return {equal: false, why: (finding ? finding + '; ' : '') + p.length + ' items at the plain address, ' + s.length + ' at the still one', followsTime: follows};
  for (let i = 0; i < p.length; i++) if (p[i] !== s[i]) return {equal: false, why: (finding ? finding + '; ' : '') + 'plain: ' + p[i].slice(0, 120) + ' | still: ' + s[i].slice(0, 120), differing: p.filter((x, k) => x !== s[k]).length, followsTime: follows};
  if (finding) return {equal: false, why: finding, differing: 0, followsTime: follows};
  return {equal: true, items: p.length, followsTime: follows};
}
