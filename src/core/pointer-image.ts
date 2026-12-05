/** THE PAGE'S POINTER: two images and two rules (lead, 8:54 and 10:32 AM MT, 5 December 2026).
 *
 * kit/02-SUBJECT.md line 41, "The pointer": "A small bright dot in a thin ring. Never a mouse arrow, never a pen, never a hand".
 *
 * "THE DOT IS NOT THE SCENE'S. It is the page's own pointer: a cursor image set by stylesheet, a small bright dot with a hair of
 * dark rim, the same over glass, canvas and controls, for mouse and pen ... No `cursor:none`, no element that follows the
 * pointer, nothing of the dot in the scene." "WHERE THE SCENE DRAWS NO RING THE IMAGE CARRIES ONE. Two images: the dot in its thin
 * ring (the rule for the whole product), and the dot alone (one rule, on a mark the runtime sets on the heart's element while it
 * draws the ring)."
 *
 * WHERE THE RULES STAND, as text; pointer-image.test.ts reads each place and fails when one is not what `pointerRules` makes.
 * - The product's rule: in the shell's inline style (index.html), so that it is there at first paint; and in the style of the
 *   /credits/ page, which is written by tools/credits.mjs and loads nothing of the product.
 * - The mark's rule: in pointer-light.css, which comes with the runtime that sets the mark; before the runtime there is no mark.
 *   It cannot stand in the shell's style: tools/first-heart-once.test.ts lets no rule there name the canvas.
 * - OVER CONTROLS: "one rule on every element with `!important`". The cursor lines of other owners stay as they are.
 * - TYPED FIELDS "keep the text bar: the rule leaves them out" (a narrowing of the kit, the lead's). `:read-write` is a typed field
 *   that is written in. "a read-only typed field keeps the text bar, since it holds text a visitor may select. A disabled typed
 *   field takes the dot": so a field marked `readonly` is left out as well, and comes back when it is disabled. An element that is
 *   no typed field and yet carries `readonly` would keep the browser's own pointer; the product has none.
 * - FORCED COLOURS: both rules stand inside a query that is off there; the system's own pointer is kept, and the scene draws no ring.
 * - The product's list ends in `auto`; the canvas's ends in the hand it has (`grab`). The canvas's inline hands are left as they are.
 *
 * ALL OF IT PROVISIONAL until the look sample. The sizes and the two colours are named here, once, and tuned nowhere. */
export const POINTER_IMAGE={
  /** The side of each image, CSS px. Odd, so that one pixel is the middle. */
  sizePx:25,
  /** The hot spot, from the left and from the top: the middle pixel. */
  hotPx:12,
  /** The dot's radius. */
  dotRadiusPx:2.5,
  /** The dark rim about the dot. */
  rimPx:.75,
  /** The ring's radius, to the middle of its line. */
  ringRadiusPx:9.5,
  /** The ring's line. */
  ringPx:1,
  /** The pointer's light (pointer-light-scene.ts, TISSUE_LIGHT.color). */
  bright:'#fff8f2',
  /** The rim. */
  dark:'#0b0a09',
} as const;

/** The mark the runtime sets on the heart's element while the scene draws the ring. */
export const POINTER_RING_MARK='data-pointer-ring';

const {sizePx,hotPx,dotRadiusPx,rimPx,ringRadiusPx,ringPx,bright,dark}=POINTER_IMAGE;
const MIDDLE=sizePx/2;
const circle=(more:string)=>`<circle cx='${MIDDLE}' cy='${MIDDLE}' ${more}/>`;
const DOT=circle(`r='${dotRadiusPx+rimPx}' fill='${dark}'`)+circle(`r='${dotRadiusPx}' fill='${bright}'`);
const RING=circle(`r='${ringRadiusPx}' fill='none' stroke='${bright}' stroke-width='${ringPx}'`);
/** An image as a stylesheet can carry it between double quotes. */
const image=(drawn:string)=>'data:image/svg+xml,'+
  `<svg xmlns='http://www.w3.org/2000/svg' width='${sizePx}' height='${sizePx}'>${drawn}</svg>`.replace(/[<>#]/g,encodeURIComponent);

export const pointerImages={dotInRing:image(RING+DOT),dotAlone:image(DOT)} as const;

const HOT=`${hotPx} ${hotPx}`;
/** The query both rules stand in: off under forced colours. Written as the feature's own "none", not as "not active": the same
 * windows, and a form every reader of this repo's style sheets takes (src/ui/short-wide.test.ts reads each media condition under
 * src and does not read a `not` over this feature). */
const FORCED_COLOURS_OFF='@media (forced-colors:none)';
const within=(rule:string)=>`${FORCED_COLOURS_OFF}{${rule}}`;
/** What leaves a typed field out: the one that is written in, and the one marked read only. */
const NOT_A_TYPED_FIELD=':not(:read-write):not([readonly])';
/** What the product's rule is laid on: every element, less the typed field that is written in, less the one marked read only;
 * and the read-only one again once it is disabled. */
const TAKES_THE_DOT=`*${NOT_A_TYPED_FIELD},[readonly]:disabled`;
/** What the mark's rule is laid on: the canvas inside the marked element, WITH THE PRODUCT'S OWN EXCLUSIONS AFTER IT (lead, 12:44 PM
 * MT, 5 December 2026: "The mark's selector built in code from the product's own exclusions, so it outweighs by construction.").
 * Both rules say `!important` and both are on the canvas while the mark stands, so the heavier selector has it. The mark's is the
 * product's with a type in place of `*` and the mark before it: heavier by both, whatever the product's rule comes to leave out.
 * A canvas is no typed field, so the exclusions take nothing from it. pointer-image.test.ts weighs the two. */
const MARKED_CANVAS=`[${POINTER_RING_MARK}] canvas${NOT_A_TYPED_FIELD}`;
/** The two selectors as the rules below carry them, for the test that weighs one against the other. */
export const pointerSelectors={product:TAKES_THE_DOT,mark:MARKED_CANVAS} as const;
/** The rules, as text, each one line with no break in it, so that a page that keeps its whole style on one line can carry it.
 * `product`: a line of the shell's inline style, and the same text in the /credits/ page's style. `mark`: a line of pointer-light.css. */
export const pointerRules={
  product:within(`${TAKES_THE_DOT}{cursor:url("${pointerImages.dotInRing}") ${HOT},auto!important}`),
  mark:within(`${MARKED_CANVAS}{cursor:url("${pointerImages.dotAlone}") ${HOT},grab!important}`),
} as const;
