// The layer's word: one attribute on the layer's own element, always there and never taken off, that says whether the
// labels stand. A reader that must not begin while the layer still puts parts in (the layout judge, the film's capture)
// waits for `held` or `none`. Ordered by the lead, 5 December 2026. No page in here: the layer hands in what it knows.
//
// `none`     this screen owes nothing at rest and nothing of the layer is in the page. Where there is no scene (no
//            heart on the page, or a heart that could not start) nothing is owed: no picture will come to draw it from.
// `pending`  something is owed and does not all stand: no picture with an envelope has been laid out for the screen now
//            shown (none has come yet, or the last picture came without one), or a part is drawing or returning (the
//            fade is a drawing), or a piece is kept and not yet in, or the dot that answers a press is still changing,
//            or a pointer rests on a spot and that rest will bring its label: a label yet to arrive is not at rest.
// `held`     a picture with an envelope has been laid out, every part that picture's layout gives is in the page, and
//            nothing of the layer is drawing or returning. It stays `held` while the dots' ends follow the tissue
//            on a playing page: following is not drawing.

import type {Phase} from './motion';

export const wordAttribute = 'data-hairlines';
export const words = ['none', 'pending', 'held'] as const;
export type Word = typeof words[number];

/** The word in the markup before the layer has read anything: it has not yet said, so no reader is let in. */
export const firstWord: Word = 'pending';

export type Standing = {
  /** There is a scene to draw from: the heart's element is in the page and has not said that it could not start. */
  scene: boolean,
  /** A picture that carries an envelope has been laid out for the screen now shown, and no picture without one has come since. */
  laidOut: boolean,
  /** Something is owed at rest: a label this screen shows at load, a selected label, or a panel row's line (medium and wider). */
  owed: boolean,
  /** The phase of every piece the layer keeps: its labels' lines and its rows' lines. */
  phases: readonly Phase[],
  /** A press is being answered and its dot will look different in the next picture. */
  answering: boolean,
  /** In the picture last laid out a pointer rested on a spot, its time not yet run out, and its label is not open by choice: the rest will bring it. */
  resting: boolean,
};

export function wordFor({scene, laidOut, owed, phases, answering, resting}: Standing): Word {
  // No scene: nothing is owed, and no press and no rest can come. Only parts a picture once laid out are judged, as they stand.
  if (!scene) { owed = false; answering = false; resting = false; if (!laidOut) return 'none'; }
  // With no picture laid out, whatever the layer still keeps belongs to a screen that was left and has yet to leave.
  if (!laidOut) return owed || answering || phases.length > 0 ? 'pending' : 'none';
  // A piece that is kept and out is wanted and held back: it is owed and not in.
  // A rest that will bring a label: it is on its way from the first picture of the rest (ruling of the lead, 5 December 2026).
  if (answering || resting || phases.some(phase => phase !== 'held')) return 'pending';
  return owed || phases.length > 0 ? 'held' : 'none';
}
