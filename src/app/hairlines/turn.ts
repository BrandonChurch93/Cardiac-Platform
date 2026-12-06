// The turn of the heart by a hand, as the label layer knows it: when it begins, how long it lasts, when it ends.
//
// While the heart is turned by hand the labels are away (order N5-TURN of the lead, 6 December 2026): they let go as the
// grab's first moved picture comes, stay away through the turn and the coast, and arrive once the heart has settled.
// This module is the yes or no of that, as a pure function of the pictures: it holds no page, no clock and no time.
//
// - A turn BEGINS on the picture in which the view has moved while a hand is down on the heart. A press that moves
//   nothing lets nothing go.
// - It LASTS while the hand is down (a still hand too) or the view moved since the last picture (the coast).
// - It ENDS on the first picture that has an envelope, with the hand up and the view unmoved.
// - It is GOING while the hand is down or the view moved since the last picture. With the hand up and the view unmoved
//   it is on and no longer going: it only waits for a picture with an envelope, which the scene sends by itself. The
//   layer asks for pictures while it is going, and after that only for what is left of a piece's leaving (index.tsx).
//
// "The view moved" is read from the scene's own word in each picture: the resting points of its sites (`rest`, which the
// beat does not move). A view that moves with no hand down (a wheel, an arrow key, the way back of a reset) begins
// nothing. On a page held for study there is no turn: every picture there is laid out from itself.

type Pt = readonly [number, number];
export type Rest = {id: string, rest: Pt};

/** How far a resting point may stand from where it was and count as unmoved, in CSS px: the layer's own fineness (frame.ts, lives.ts). */
export const finePx = 0.01;

/** Whether any site that both pictures name rests more than the fineness from where it rested. Where either names none, nothing is known to have moved. */
export function moved(before: readonly Rest[] | null, after: readonly Rest[] | null): boolean {
  if (!before || !after) return false;
  return after.some(a => { const b = before.find(x => x.id === a.id); return !!b && (Math.abs(a.rest[0] - b.rest[0]) > finePx || Math.abs(a.rest[1] - b.rest[1]) > finePx); });
}

/** What one picture says: its sites' resting points (null where the scene gave none), whether it carries an envelope, whether a hand is down on the heart, whether the page is held for study. */
export type Seen = {rests: readonly Rest[] | null, envelope: boolean, hand: boolean, frozen: boolean};
/** `away`: the labels are away for a turn. `going`: the turn is on and the hand is down or the view moved in this picture. `rests`: the resting points of the picture before. */
export type Turn = {away: boolean, going: boolean, rests: readonly Rest[] | null};
export const noTurn: Turn = {away: false, going: false, rests: null};

/** The turn after this picture. */
export function turnAt(turn: Turn, seen: Seen): Turn {
  if (seen.frozen) return {away: false, going: false, rests: seen.rests};
  const turned = moved(turn.rests, seen.rests);
  const away = turn.away ? seen.hand || turned || !seen.envelope : seen.hand && turned;
  return {away, going: away && (seen.hand || turned), rests: seen.rests};
}
