import {Vector3,type Object3D,type PerspectiveCamera} from 'three';
import {pxPerMm,viewDepth} from './view-scale';

/** How far a hand's drag turns the heart.
 *
 * kit/02-SUBJECT.md line 50: "A dragged heart follows the hand one to one and keeps its speed when let go, then coasts and
 * settles." kit/02B-SITE-AND-MOTION.md line 85: "Dragged things follow the hand one to one and keep their speed when let go."
 *
 * THE RULE (lead, 6:20 AM MT, 5 December 2026: "turn = hand px over the radius found at the grab, the face going WITH the
 * hand"; "the rule is one exported pure function (radius in px in; radians a px out, signed with the hand)"): `dragTurnPerPx`.
 * The radius is found once, as the hand takes hold, and kept for that drag (`grabRadius`).
 *
 * WHAT IS PROVISIONAL (the same ruling): the turn is straight in the hand's px, and a point on a turning face moves across by
 * the sine of its turn, so on a long drag the point that was met falls behind the hand. Not mended here.
 *
 * No element, no listener and no clock here; no number of the look. The scene's runtime (visitor-runtime.ts) feeds it. */

/** Radians the near face turns for one CSS px of hand, signed with the hand (a hand going right turns the face right):
 * 1 over the radius, in CSS px. A radius that is no length (nought, less, or no number) turns nothing. */
export function dragTurnPerPx(radiusPx:number):number{
  return radiusPx>0&&Number.isFinite(radiusPx)?1/radiusPx:0;
}

/** The same turn as the scene keeps it. SceneCore turns the eye, not the heart: its `azimuth` is the eye's way round the heart,
 * so the near face goes right as that angle falls. Radians of `azimuth` for one CSS px of hand. */
export function eyeTurnPerPx(radiusPx:number):number{
  return 0-dragTurnPerPx(radiusPx);
}

/** The radius of one grab in CSS px, and where it was read from: the `tissue` that was met; else the stand-in, which is the box
 * the scene holds for the present view (`envelope`), else the last box it held of the same layers (`envelope-kept`), else one
 * measure of the heart's outline (`outline`) or, with no heart to measure, the `canvas`. The stand-in's word is given too where
 * the tissue was met but the stand-in is the larger and serves as the bound. The list is closed. */
export interface GrabRadius {px:number;by:'tissue'|'envelope'|'envelope-kept'|'outline'|'canvas'}

/** A box's reach across the view: -1 at the canvas's left edge, 1 at its right. */
export interface Across {minX:number;maxX:number}

export interface Grab {
  /** The eye as the last picture left it. */
  camera:PerspectiveCamera;
  /** The point the eye looks at and turns about: the turn's line stands upright through it. */
  center:readonly number[];
  /** Where the tissue was met, in the scene's own mm, by the ray from the eye that crosses the turn's line at the hand's
   * height; null where that ray met none. */
  met:Vector3|null;
  /** The canvas's box on the page, CSS px. */
  canvas:{width:number;height:number};
  /** The box the scene already holds for the present view (the heart through its whole beat); null where it holds none. A
   * read: nothing is worked out for it. Asked once at each grab. */
  envelope():Across|null;
  /** The last box the scene held, where the layers drawn are the same; null where there is none. A read too. Asked only where
   * `envelope` gave none. */
  kept():Across|null;
  /** The heart's outline across the view as drawn, measured now; null with no heart. The one that costs: asked only where
   * the scene holds no box that serves, and then once. */
  outline():Across|null;
}

/** The radius found at the grab.
 *
 * The eye turns about the upright line through `center`, so a point of the heart goes round that line on a level circle. The
 * point met straight in front of the line, at the hand's height, is the one that crosses the view fastest at that height: it
 * moves across by (how far in front of the line it lies) for each radian. That distance, in px of the page at the point's
 * depth, is the radius.
 *
 * THE STAND-IN (the ruling: "wherever the stand-in was used (the ray met no tissue) the reading says so"): where no tissue
 * was met, or what was met lies on the line or behind it (it would run against the hand), the radius is half the width of a
 * box about the heart as drawn; `by` says which. Lead, 8:54 AM MT, 5 December 2026: "What serves at the press: the present
 * view's box; else the last box the scene held, if the layers are the same; else one measure, as today."; "`envelope` where the
 * present view's box served, `envelope-kept` where the last held one did, `outline` only for the one measure." The first two
 * are read from what the scene has already worked out and cost the press nothing; the one measure walks every vertex of the
 * heart. With no box of any kind, half the canvas's width.
 *
 * THE BOUND (lead, 7:41 AM MT, 5 December 2026: "The radius is never less than the stand-in (half the outline's drawn width;
 * with no outline, half the canvas)"; "when the bound serves, the function's answer says so with the stand-in's own word"; and
 * 8:54 AM MT: "The bound's figure moves with it: PROVISIONAL, as the bound is."):
 * where the tissue met stands close to the turn's line (a great vessel at the top, the tip at the bottom), its own radius is
 * small and a small move of the hand would swing the whole heart: the heart outrunning the hand, not following it. There the
 * stand-in is the radius, and `by` is the stand-in's word. `by` is `tissue` only where the tissue's own radius is the one
 * given. PROVISIONAL until the look sample on a real device. */
export function grabRadius(grab:Grab):GrabRadius{
  const {camera,center,met,canvas}=grab,e=camera.matrixWorld.elements,least=standIn(grab);
  const x=e[12]-center[0],z=e[14]-center[2],level=Math.hypot(x,z);
  if(met&&level>0){
    const ahead=((met.x-center[0])*x+(met.z-center[2])*z)/level,per=pxPerMm(camera,viewDepth(met,camera),canvas.height);
    if(ahead>0&&per!==null&&Number.isFinite(ahead*per)&&ahead*per>least.px)return {px:ahead*per,by:'tissue'};
  }
  return least;
}
/** The stand-in: half the width of the first of these the scene can give: the present view's box, the last box held of the
 * same layers, one measure of the outline; with none, half the canvas's width. A box of no width, or of no number, is no box. */
function standIn({canvas,envelope,kept,outline}:Grab):GrabRadius{
  // A box runs from -1 to 1 across the canvas: half the canvas's width for each 1, and half of that for a radius.
  const half=(box:Across|null)=>{const px=box?(box.maxX-box.minX)/2*canvas.width/2:0;return px>0&&Number.isFinite(px)?px:null;};
  let px=half(envelope());
  if(px!==null)return {px,by:'envelope'};
  px=half(kept());
  if(px!==null)return {px,by:'envelope-kept'};
  px=half(outline());
  if(px!==null)return {px,by:'outline'};
  return {px:canvas.width/2,by:'canvas'};
}

/** A point of the heart at rest (the heart's own mm), where it stands in the scene's mm at `seconds` of the beat; null for none. */
export function inScene(rest:readonly number[]|null,heart:{organ:Object3D;pointAtTime(p:Vector3,seconds:number,out:Vector3):Vector3},seconds:number):Vector3|null{
  if(!rest)return null;
  const point=new Vector3(rest[0],rest[1],rest[2]);
  heart.pointAtTime(point,seconds,point);
  return heart.organ.localToWorld(point);
}
