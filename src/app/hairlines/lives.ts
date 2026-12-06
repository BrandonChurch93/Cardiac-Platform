// One frame of the labels' lives, with no page in it.
//
// The layer keeps one piece for every line it shows or is still putting away.
// On each drawn frame it asks where each line should be (frame.ts) and calls
// `advance`, which says how each piece looks on this frame. Nothing here reads
// a clock or keeps anything of its own: the same pieces, targets and frame
// time always give the same result, so any frame can be reached again by
// playing the frames from the first one.

import type {Drawn, DrawnLine} from './frame';
import type {Label} from './labels';
import {departureMs, gone, lookAt, step, unborn, type Life, type Look, type Manner} from './motion';

export type Piece = {
  id: string, kind: 'label' | 'source', label: Label | null, life: Life,
  /** The geometry this piece is drawn with. Its label end changes only while the piece is out, so a label never slides; on a frame held for study it changes in the one frame there is. */
  shown: DrawnLine | null,
  /** The manner of this piece's next move, when a change of view or a key decided it. */
  by: Manner | null,
};

export type Wish = {
  /** `draw` in the ordinary case; `reduced` for a visitor who asked for less motion; `instant` on a frame held for study. */
  calm: Manner,
  /** The last thing the visitor did was close with Esc: a panel's line leaves at once. */
  closedByKey?: boolean,
  /** The labels whose spots are pressed. One that must wait for a label that is leaving shows its dot meanwhile. */
  pressed?: readonly string[],
  /** The labels whose dot a press has already put there whole: one that arrives on this frame begins with the dot's time spent. */
  stands?: readonly string[],
  /** The step by which pieces that begin to be drawn out on one frame follow one another, in the order of their dots from left to right: the last begins on that frame, each before it a step further along. None when absent. */
  stepMs?: number,
  /** The pieces whose layer of the heart was switched on this frame. A row's line among them leaves and returns as a label does: no panel opens or closes. */
  switched?: readonly string[],
};

const sameSlot = (a: DrawnLine, b: DrawnLine) => !!a.box && !!b.box && a.rail === b.rail && a.box.every((v, i) => Math.abs(v - b.box![i]) < 0.01);

/**
 * The pieces after this frame, in the order they were first seen, each with its look. A piece that has finished leaving
 * is in `left` and no longer in `pieces`.
 */
export function advance(pieces: readonly Piece[], targets: readonly DrawnLine[], labels: readonly Label[], drawn: Pick<Drawn, 'anchors'>, now: number, wish: Wish): {pieces: Piece[], looks: Look[], left: string[]} {
  const asLabel = (id: string, kind: Piece['kind']): Manner | null => kind === 'source' && wish.switched?.includes(id) ? 'draw' : null;
  const all = pieces.map(p => asLabel(p.id, p.kind) ? {...p, by: 'draw' as Manner} : p);
  for (const target of targets) {
    if (!all.some(p => p.id === target.id)) all.push({id: target.id, kind: target.kind, label: labels.find(l => l.id === target.id) ?? null, life: unborn, shown: null, by: asLabel(target.id, target.kind)});
  }
  // What each piece is asked to do on this frame, before any of them moves.
  const plans = all.map(piece => {
    const target = targets.find(t => t.id === piece.id) ?? null;
    let shown = piece.shown;
    // A panel row's line follows its row. A label takes a new place only while it is out, and it is out from the frame
    // on which it has finished drawing back: it is wanted at the new place on that same frame, so its dot is not let go.
    // On a frame held for study nothing moves and no frame follows by itself: a label is at its new place on the frame
    // that names it (ruling of the lead, 5 December 2026). Left to leave first, it would wait for a frame that never comes.
    const drawnBack = piece.life.phase === 'returning' && now - piece.life.since >= departureMs(piece.life.manner);
    if (target && (piece.life.phase === 'out' || drawnBack || piece.life.waits || piece.kind === 'source' || !shown || wish.calm === 'instant')) shown = target;
    const same = !!target && !!shown && (piece.kind === 'source' || sameSlot(target, shown));
    // The dot end follows the tissue on every frame, whatever else the piece is doing.
    if (shown) {
      const dot = target?.line[0] ?? drawn.anchors.find(a => a.id === shown!.anchor)?.screen;
      if (dot) shown = {...shown, line: [dot, shown.line[1]]};
    }
    const manner: Manner = wish.calm !== 'draw' ? wish.calm : piece.by ?? (piece.kind !== 'source' ? 'draw' : !target && wish.closedByKey ? 'instant' : 'source');
    return {piece, target, shown, same, manner};
  });
  // Nothing new draws out while something is drawing back, or begins to on this very frame: one move at a time, so a
  // label that is leaving its old place is never met there by one that is arriving.
  const leaving = (phase: Life['phase']) => phase === 'drawing' || phase === 'held';
  const mayEnter = !plans.some(p => p.piece.life.phase === 'returning' || (leaving(p.piece.life.phase) && !p.same && p.manner !== 'instant'));
  const lives = plans.map(({piece, target, same, manner}) =>
    step(piece.life, now, {wanted: same, manner, mayEnter, keepDot: !!target && !same, dotFirst: !!wish.pressed?.includes(piece.id), dotStands: !!wish.stands?.includes(piece.id)}));
  // Those that begin to be drawn out on this very frame follow one another by the step, the leftmost dot first. The
  // last of them begins on this frame and stands when it would have stood alone; each one before it is a step further
  // along, with that much of its dot's time already spent, and stands a step earlier (ruling of the lead, 6 December
  // 2026: no label stands later for the step). Where they fade they come together.
  if (wish.stepMs) {
    const begun = plans.map((plan, i) => ({i, x: plan.shown?.line[0][0] ?? 0}))
      .filter(({i}) => plans[i].piece.life.phase === 'out' && lives[i].phase === 'drawing' && !lives[i].waits && lives[i].manner === 'draw' && lives[i].since === now && !!plans[i].shown)
      .sort((a, b) => a.x - b.x);
    begun.forEach(({i}, k) => { const ahead = begun.length - 1 - k; if (ahead) lives[i] = {...lives[i], since: now - ahead * wish.stepMs!}; });
  }
  const out: Piece[] = [], looks: Look[] = [], left: string[] = [];
  for (const [i, {piece, target, shown}] of plans.entries()) {
    const life = lives[i], look = lookAt(life, now);
    if (!target && life.phase === 'out' && gone(look)) { left.push(piece.id); continue; }
    out.push({...piece, label: labels.find(l => l.id === piece.id) ?? piece.label, life, shown, by: life.phase === 'held' ? null : piece.by});
    looks.push(look);
  }
  return {pieces: out, looks, left};
}
