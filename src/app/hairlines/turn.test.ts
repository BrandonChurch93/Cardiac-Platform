// The turn of the heart by a hand, as the label layer knows it (turn.ts): when it begins, how long it lasts, when it ends.
// Pure: pictures in, a yes or no out. The layer's own behaviour through a turn is held in layer-turn.test.ts.

import {describe, expect, it} from 'vitest';
import {finePx, moved, noTurn, turnAt, type Seen} from './turn';

const sites = (dx = 0, dy = 0) => [{id: 'a', rest: [100 + dx, 200 + dy] as [number, number]}, {id: 'b', rest: [300 + dx, 250 + dy] as [number, number]}];
const seen = (change: Partial<Seen> = {}): Seen => ({rests: sites(), envelope: true, hand: false, frozen: false, ...change});
/** The turn after each of the pictures, in order. */
const through = (pictures: Seen[]) => { let turn = noTurn; return pictures.map(p => (turn = turnAt(turn, p)).away); };

describe('whether the view moved between two pictures', () => {
  it('says so when a site\'s resting point is more than a hundredth of a pixel from where it was, across or down', () => {
    expect(finePx).toBe(0.01);
    expect(moved(sites(), sites())).toBe(false);
    expect(moved(sites(), sites(0.009))).toBe(false);
    expect(moved(sites(), sites(0.011))).toBe(true);
    expect(moved(sites(), sites(0, -0.011))).toBe(true);
  });
  it('goes by the sites both pictures name, and says nothing moved where either names none', () => {
    expect(moved(sites(), [{id: 'b', rest: [300, 250]}, {id: 'c', rest: [9, 9]}])).toBe(false);
    expect(moved(sites(), [{id: 'b', rest: [301, 250]}])).toBe(true);
    expect(moved(null, sites(5))).toBe(false);
    expect(moved(sites(), null)).toBe(false);
    expect(moved([], sites(5))).toBe(false);
  });
});

describe('a turn by hand', () => {
  it('begins on the picture in which the view has moved while a hand is down on the heart', () => {
    expect(through([seen(), seen({hand: true}), seen({hand: true, rests: sites(4)})])).toEqual([false, false, true]);
  });
  it('does not begin for a press that moves nothing, however long it is held', () => {
    expect(through([seen(), seen({hand: true}), seen({hand: true}), seen({hand: true}), seen()])).toEqual([false, false, false, false, false]);
  });
  it('does not begin where the view moves with no hand down: a wheel, an arrow key, the way back of a reset', () => {
    expect(through([seen(), seen({rests: sites(4)}), seen({rests: sites(8)}), seen({rests: sites(8)})])).toEqual([false, false, false, false]);
  });
  it('begins on a picture that carries no envelope as on one that does', () => {
    expect(through([seen(), seen({hand: true, rests: sites(4), envelope: false})])).toEqual([false, true]);
  });
  it('lasts while the hand is down, though it is still', () => {
    expect(through([seen(), seen({hand: true, rests: sites(4)}), seen({hand: true, rests: sites(4)}), seen({hand: true, rests: sites(4)})])).toEqual([false, true, true, true]);
  });
  it('lasts through the coast: the hand is up and the view moved since the last picture', () => {
    expect(through([seen(), seen({hand: true, rests: sites(4)}), seen({rests: sites(9)}), seen({rests: sites(12)}), seen({rests: sites(13)})])).toEqual([false, true, true, true, true]);
  });
  it('ends on the first picture that has an envelope, with the hand up and the view unmoved, and on none before', () => {
    expect(through([seen(), seen({hand: true, rests: sites(4)}), seen({rests: sites(9)}),
      seen({rests: sites(9), envelope: false}), seen({rests: sites(9), envelope: false}), seen({rests: sites(9)}), seen({rests: sites(9)})])).toEqual([false, true, true, true, true, false, false]);
  });
  it('is taken up again by a hand that grabs before the labels have arrived', () => {
    expect(through([seen(), seen({hand: true, rests: sites(4)}), seen({rests: sites(4)}), seen({hand: true, rests: sites(4)}), seen({hand: true, rests: sites(6)})])).toEqual([false, true, false, false, true]);
  });
  it('is not kept on a page held for study: every picture there is laid out from itself', () => {
    expect(through([seen({frozen: true}), seen({frozen: true, hand: true, rests: sites(4)}), seen({frozen: true, hand: true, rests: sites(8)})])).toEqual([false, false, false]);
  });
  // The lead, 5:29:21 AM MT, 6 December 2026: "GO on the bound… hand up and view unmoved: ask only while a piece is leaving."
  it('is going while the hand is down or the view moved since the last picture; with the hand up and the view unmoved it only waits for a picture with an envelope', () => {
    let turn = noTurn;
    const at = (p: Seen) => { turn = turnAt(turn, p); return [turn.away, turn.going]; };
    expect(noTurn.going).toBe(false);
    expect(at(seen())).toEqual([false, false]);
    // The grab's first moved picture, and a hand that then holds still.
    expect(at(seen({hand: true, rests: sites(4), envelope: false}))).toEqual([true, true]);
    expect(at(seen({hand: true, rests: sites(4), envelope: false}))).toEqual([true, true]);
    // The coast: the hand is up, the view still moves.
    expect(at(seen({rests: sites(9), envelope: false}))).toEqual([true, true]);
    // Settled, and no envelope yet: the turn is on, and it is not going.
    expect(at(seen({rests: sites(9), envelope: false}))).toEqual([true, false]);
    expect(at(seen({rests: sites(9), envelope: false}))).toEqual([true, false]);
    // The picture that carries one ends it.
    expect(at(seen({rests: sites(9)}))).toEqual([false, false]);
    // No turn, no going: a press that moves nothing, a view that moves with no hand, a page held for study.
    expect(turnAt(noTurn, seen({hand: true})).going).toBe(false);
    expect(turnAt({...noTurn, rests: sites()}, seen({rests: sites(4)})).going).toBe(false);
    expect(turnAt({...noTurn, rests: sites()}, seen({frozen: true, hand: true, rests: sites(4)})).going).toBe(false);
  });
  it('where the scene gives no resting points nothing is known to have moved: no turn begins, and one that is on ends with the hand up', () => {
    expect(through([seen({rests: null}), seen({rests: null, hand: true}), seen({rests: null, hand: true})])).toEqual([false, false, false]);
    expect(through([seen(), seen({hand: true, rests: sites(4)}), seen({hand: true, rests: null}), seen({rests: null})])).toEqual([false, true, true, false]);
  });
});
