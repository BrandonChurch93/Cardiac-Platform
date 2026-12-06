// Reads back what the visits wrote, checks each file against the digest taken
// when it was written, and judges from those bytes only.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {decode, inkOf, sameLayout} from './ink.mjs';
import {outlineOf, coverOf, changedIn} from './outline.mjs';
import {judgeTuple, markFell, underAFall, panelsToHide, marksRead, textsToRead} from './judge.mjs';
import {foldParts, holdAsked, holdTokens, judgeReadings} from './readings.mjs';
import {mergeStops} from './scroll.mjs';
import {applyUnstated, applyVoid, unstatedOf, voidOf} from './tree.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
export async function judgeFromDisk({dir, record, tuple, config, configText, basis, fixtureTokens, asked}) {
  // A fixture's own tokens bind to a fixture view: offered for any other view they stop the run here, before a file is opened.
  holdTokens(tuple, fixtureTokens); holdAsked(tuple, asked); // and the self-test's narrowed list of readings binds to a fixture view too
  const reader = rec => suffix => {
    const f = rec.files.find(x => x.name.endsWith(suffix)); if (!f) return null;
    const bytes = readFileSync(join(dir, f.name));
    if (sha(bytes) !== f.sha256) throw Error('file changed after it was written: ' + f.name);
    return bytes;
  };
  const read = reader(record), c = read('.census.json'), p = read('.probe.json'), png = read('.png');
  const picture = png && png.length >= 33 && png.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) && png.toString('ascii', 12, 16) === 'IHDR'
    ? {width: png.readUInt32BE(16), height: png.readUInt32BE(20)} : null;
  const census = c && JSON.parse(c);
  let still = null;
  if (record.still) {
    const r = reader(record.still), sc = r('.still.census.json'), a1 = r('.still.a1.png'), a2 = r('.still.a2.png'), b = r('.still.b.png'), c = r('.still.c.png'), a3 = r('.still.a3.png'), said = r('.still.readout.json'), d = r('.still.d.png'), e = r('.still.e.png');
    still = {record: record.still, census: sc && JSON.parse(sc), readout: said ? JSON.parse(said) : null, ink: null, layout: null, outline: null, whole: null, cover: null, scrolled: null, error: null};
    try {
      const B = b && await decode(b);
      const A1 = a1 && await decode(a1), A3 = a3 && await decode(a3);
      if (still.census && A1 && a2 && A3 && B) still.ink = inkOf({a1: A1, a2: await decode(a2), a3: A3, b: B, census: still.census});
      const C = c && await decode(c), canvases = still.census ? still.census.elements.filter(e => e.tag === 'canvas' && e.rect && e.rect[2] > 0 && e.rect[3] > 0).map(e => e.rect) : null;
      if (B && C && still.census) still.outline = outlineOf({b: B, c: C, canvases});
      // The whole heart, for the centre and the height: read as the outline is, from the two pictures with every marked element
      // hidden (d: canvases shown; e: canvases hidden), so a panel over the heart does not cut it short. A record with no d and e
      // has none, and no other picture is read in their place (lead, 5 December 2026, 7:13 PM MT: "NO FALLBACK").
      const D = d && await decode(d), E = e && await decode(e);
      if (D && E && still.census) still.whole = outlineOf({b: D, c: E, canvases});
      // The heart with every marked element hidden, and what each panel, each chip and each line of text paints on it (outline.mjs,
      // coverOf; visit.mjs, hideMarked).
      if (B && C && D && E && still.census) still.cover = coverOf({b: B, c: C, d: D, e: E, a1: A1, a3: A3, canvases, panels: panelsToHide(still.census), marks: marksRead(still.census),
        texts: textsToRead(still.census)});
      if (still.census && census) still.layout = sameLayout(census, still.census);
    } catch (e) { still.error = String(e.message ?? e).slice(0, 200); }
    // What the judge's own scrolling of each scrolling box showed: at each stop, the ink of each character inside the box,
    // read from that stop's two pictures (the box as it is, and with the text hidden). The pictures are cut to the box.
    const sj = r('.still.scroll.json');
    if (sj) {
      still.scrolled = {found: 0, boxes: [], error: null};
      try {
        const rec = JSON.parse(sj); still.scrolled.found = rec.found; still.scrolled.boxesMax = rec.boxesMax; still.scrolled.stopsMax = rec.stopsMax;
        for (const box of rec.boxes) {
          for (const stop of box.stops) {
            const sa = stop.shown && r(stop.shown), sb = stop.hidden && r(stop.hidden); if (!sa || !sb || !stop.clip) { stop.shown = stop.hidden = null; continue; }
            const A = await decode(sa), [dx, dy] = [stop.clip.x, stop.clip.y];
            const moved = {runs: stop.runs.map(run => ({...run, visible: [run.visible[0] - dx, run.visible[1] - dy, run.visible[2], run.visible[3]], chars: run.chars?.map(([ch, x, y, w, h]) => [ch, x - dx, y - dy, w, h])}))};
            // The box's own top and bottom edge, in the picture's pixels: read for the edge ruling (see ink.mjs).
            const again = stop.hiddenAgain && r(stop.hiddenAgain);
            stop.ink = inkOf({a1: A, a2: A, a3: A, b: await decode(sb), b2: again ? await decode(again) : null, census: moved, perChar: true, edge: Array.isArray(stop.inner) ? [stop.inner[0] - dy, stop.inner[1] - dy] : null});
          }
          still.scrolled.boxes.push(mergeStops(box));
        }
      } catch (e) { still.scrolled.error = String(e.message ?? e).slice(0, 200); }
    }
  }
  // The beating check: two pictures of the untouched plain page and what the scene's own events said between them, once
  // as the page comes and once in a page that asks for reduced motion. The box to compare inside is the scene's own heart
  // box where it gave one, else the heart measured in the still pictures.
  const beatOf = async (rec, suffix) => {
    if (!rec) return null;
    const r = reader(rec), j = r(suffix + '.json'), a = r(suffix + '.a.png');
    const l = rec.load, loadFaults = suffix === '.beat' ? [] : [...(rec.faults ?? []), ...(l.http !== 200 ? ['HTTP status ' + l.http] : []), ...(l.finalPath !== null && l.finalPath !== (l.askedPath ?? tuple.path) ? ['address changed to ' + l.finalPath] : []),
      ...l.pageErrors.map(e => 'page error: ' + e), ...l.consoleErrors.map(e => 'console error: ' + e), ...l.failedRequests.map(e => 'failed request: ' + e), ...l.badResponses.map(e => 'response ' + e.join(' ')), ...l.outsideRequests.map(e => 'request to an outside address: ' + e)];
    if (!j) return {probe: null, faults: rec.faults ?? [], loadFaults};
    const probe = JSON.parse(j), reads = [probe.a.before, probe.a.after, ...probe.later.flatMap(b => [b.before, b.after])];
    const boxes = reads.map(x => x?.readout?.outline).filter(o => Array.isArray(o) && o.length === 4 && o.every(Number.isFinite));
    const measured = still?.outline?.heart?.box ?? null; // with no readout, the heart is the largest bright body in the still pictures
    const box = boxes.length ? [Math.min(...boxes.map(o => o[0])), Math.min(...boxes.map(o => o[1])), Math.max(...boxes.map(o => o[2])), Math.max(...boxes.map(o => o[3]))] : measured;
    const out = {probe, box, boxFrom: boxes.length ? 'the scene readout\'s heart.outline at the pictures' : measured ? 'the heart measured in the still pictures' : null, changed: [], pairs: null, error: null, loadFaults};
    try {
      if (!a) throw Error('the first picture is missing');
      if (a && box) { const [dx, dy] = probe.clip ? [probe.clip.x, probe.clip.y] : [0, 0], inside = [box[0] - dx, box[1] - dy, box[2] - dx, box[3] - dy], pics = [await decode(a)];
        for (const b of probe.later) { const bytes = r(b.file); if (!bytes) throw Error('picture ' + b.file + ' is missing'); pics.push(await decode(bytes)); }
        // Every picture against every later one, inside the heart's box: `changed` is each later picture against the first (as it
        // always was), `pairs` is all of them by their place in the order taken (0 is the first picture).
        const pairs = [];
        for (let i = 0; i < pics.length; i++) for (let j = i + 1; j < pics.length; j++) pairs.push({from: i, to: j, ...changedIn({a: pics[i], b: pics[j], box: inside})});
        out.changed = probe.later.map((b, k) => { const q = pairs.find(q => q.from === 0 && q.to === k + 1); return {file: b.file, sceneMs: b.before?.last?.timeMs ?? null, pixels: q.pixels, box: q.box, area: q.area}; });
        out.pairs = pairs.map(q => ({from: q.from, to: q.to, pixels: q.pixels})); }
    } catch (e) { out.error = String(e.message ?? e).slice(0, 200); }
    return out;
  };
  const beat = {plain: await beatOf(record, '.beat'), reduced: await beatOf(record.reduced, '.reduced.beat')};
  const judged = judgeTuple({tuple, config, configText, visit: record, census, probe: p && JSON.parse(p), picture, basis, still, beat});
  // The readings registered in readings.mjs speak after judge.mjs, each for the clauses it owns and no other.
  const more = await judgeReadings({dir, record, tuple, config, configText, basis, census, still, judged: judged.observations, fixtureTokens}, asked);
  const whole = more.length ? {...judged, observations: foldParts(judged.observations, more)} : judged;
  // Last of all: a reading taken on a page that changed under it, or after it and before the page was closed, is void (tree.mjs).
  // Every clause of the view then reads unproven with what changed and when; nothing is read again yet.
  // And a view whose label layer had no word at the look before a reading is unstated (tree.mjs, unstatedOf): not void, and
  // every clause read from the page unproven with that sentence.
  return lastWord(whole, record, census);
}
// The last word of a view, after judge.mjs and every registered reading have spoken. First the guard of the ready mark
// (judge.mjs, markFell: the mark stood when the reading began and the census found it down): every clause of the view unproven
// by the mark's sentence, the readings' clauses too, which judge.mjs never sees. Then the void and the unstated word, as before.
export function lastWord(whole, record, census) {
  const observations = markFell(record, census) ? underAFall(whole.observations) : whole.observations;
  const v = voidOf(record), u = unstatedOf(record);
  return v || u || observations !== whole.observations ? {...whole, observations: applyUnstated(applyVoid(observations, v), u), ...(v ? {voided: v} : {}), ...(u ? {unstated: u} : {})} : whole;
}
