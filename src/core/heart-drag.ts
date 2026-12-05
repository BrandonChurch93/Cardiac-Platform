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

/** The radius of one grab in CSS px, and where it was read from: the `tissue` that was met; else the stand-in, the heart's
 * `outline` or, with no heart to measure, the `canvas`. The stand-in's word is given too where the tissue was met but the
 * stand-in is the larger and serves as the bound. */
export interface GrabRadius {px:number;by:'tissue'|'outline'|'canvas'}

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
  /** The heart's outline across the view as drawn (-1 at the canvas's left edge, 1 at its right); null with no heart. Asked
   * once at each grab. */
  outline():{minX:number;maxX:number}|null;
}

/** The radius found at the grab.
 *
 * The eye turns about the upright line through `center`, so a point of the heart goes round that line on a level circle. The
 * point met straight in front of the line, at the hand's height, is the one that crosses the view fastest at that height: it
 * moves across by (how far in front of the line it lies) for each radian. That distance, in px of the page at the point's
 * depth, is the radius.
 *
 * THE STAND-IN (the ruling: "wherever the stand-in was used (the ray met no tissue) the reading says so"): where no tissue
 * was met, or what was met lies on the line or behind it (it would run against the hand), the radius is half the width of the
 * heart's outline as drawn; `by` says so. With no outline either, half the canvas's width.
 *
 * THE BOUND (lead, 7:41 AM MT, 5 December 2026: "The radius is never less than the stand-in (half the outline's drawn width;
 * with no outline, half the canvas)"; "when the bound serves, the function's answer says so with the stand-in's own word"):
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
/** The stand-in: half the width of the heart's outline as drawn; with no outline, half the canvas's width. */
function standIn({canvas,outline}:Grab):GrabRadius{
  const drawn=outline();
  if(drawn){
    // The outline runs from -1 to 1 across the canvas: half the canvas's width for each 1, and half of that for a radius.
    const px=(drawn.maxX-drawn.minX)/2*canvas.width/2;
    if(px>0&&Number.isFinite(px))return {px,by:'outline'};
  }
  return {px:canvas.width/2,by:'canvas'};
}

/** A point of the heart at rest (the heart's own mm), where it stands in the scene's mm at `seconds` of the beat; null for none. */
export function inScene(rest:readonly number[]|null,heart:{organ:Object3D;pointAtTime(p:Vector3,seconds:number,out:Vector3):Vector3},seconds:number):Vector3|null{
  if(!rest)return null;
  const point=new Vector3(rest[0],rest[1],rest[2]);
  heart.pointAtTime(point,seconds,point);
  return heart.organ.localToWorld(point);
}
