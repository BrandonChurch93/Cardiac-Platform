/** `data-surface-detail` ON THE HEART'S ELEMENT: how much of the surface's detail the picture on the page carries (lead, 3:06 AM MT,
 * 5 December 2026: "YES, failing test first; one source for the value").
 *
 * The values are a closed list and this file is their one source:
 * - "light": the heart was made light and its first picture is drawn; the full detail is on its way.
 * - "full": the picture carries the surface's full detail.
 * - "detail-unconfirmed": the full detail was asked for and its arrival could not be confirmed; the light picture stands.
 * The attribute is not there before the first picture.
 *
 * WHO WRITES IT.
 * - The scene (visitor-runtime.ts), through `saySurfaceDetail`: "full" at the first picture of a heart that was made whole, which
 *   is every page opened by its address (visitor.ts gives the scene no caller to come after the picture). It takes the attribute
 *   off when it ends. Before this that page never said it, and the scene's own header calls a held page settled by this word.
 * - The site's opening (first-heart.ts lines 33 to 36, not the scene's file) still writes the three words by hand for a heart
 *   that is made light: a second writer of the same attribute, never on the same heart, since the scene writes nothing where a
 *   caller comes after the picture. Its three lines are proposed to the lead to go through this file.
 * WHO READS IT. Nothing in the product. Instruments only: tools/check-opening-room-transfer.py line 36, tools/opening-room.test.ts
 * line 15 and tools/first-heart-independence.test.ts lines 21 to 26.
 * This file imports nothing. */
export const SURFACE_DETAIL={light:'light',full:'full',unconfirmed:'detail-unconfirmed'} as const;
export type SurfaceDetail=typeof SURFACE_DETAIL[keyof typeof SURFACE_DETAIL];
type Marked={dataset:{surfaceDetail?:string}};
export const saySurfaceDetail=(host:Marked,value:SurfaceDetail)=>{host.dataset.surfaceDetail=value;};
export const unsaySurfaceDetail=(host:Marked)=>{delete host.dataset.surfaceDetail;};
