import type {LayerReason} from './tissue-reasons';

/** WHAT THE HEART'S ELEMENT WAITS FOR while it does not say `data-heart-ready="true"` (lead, 3:06 AM MT, 5 December 2026: "while
 * the mark is off the host says what it waits for ... so that a reader that times out prints the cause").
 *
 * `data-heart-waits` on the heart's element: words of a closed list, one space between, in this order; the attribute is there
 * only while the mark is off.
 * - "picture": the heart's first picture is not drawn yet.
 * - "cards": the cards' picture is owed: the store has asked for it and its answer has not been seen at an animation callback.
 * - then at most one code of the layers' closed list (tissue-reasons.ts), on a held page only: a WAITING code, which passes, or
 *   a FAULT code, which stays for good.
 * Nothing in the product reads it. This file imports nothing but a type. */
export const WAITS_PICTURE='picture',WAITS_CARDS='cards';
export const WAITS=[WAITS_PICTURE,WAITS_CARDS] as const;
export type Wait=typeof WAITS[number];
/** The attribute's value; empty when nothing is waited for. */
export const waitsFor=(picture:typeof WAITS_PICTURE|null,cards:typeof WAITS_CARDS|null,layer:LayerReason|null):string=>
  [picture,cards,layer].filter(word=>word!==null).join(' ');
