import {Matrix4,Vector3,type Object3D,type PerspectiveCamera} from 'three';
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
 * THE LONG DRAG (lead, 1:44 PM MT, 5 December 2026: "Whole or not at all: the arc, the hand's own place and the eye's depth
 * together."; "At the rim: (b). The number PROVISIONAL at 48 degrees"): a point on a turning face moves across by the sine of
 * its turn, so a turn that is straight in the hand's px lets the point that was met fall behind the hand. `takeHold` keeps
 * that point under the hand instead, and past `ARC_LIMIT_DEG` goes on straight. `dragTurnPerPx` is still the rule at the
 * turn's line, and the rule where there is no eye to work the rest from.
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

/** How far round from face-on the point under the hand is followed along its own circle, in degrees; past it the turn goes on
 * straight at the rate it had there. Near the rim of its circle a point crosses the view more and more slowly, so to keep it
 * under the hand the heart would have to turn faster and faster, and at the rim without end. PROVISIONAL (lead, 1:44 PM MT,
 * 5 December 2026) until the look sample on a real device. */
export const ARC_LIMIT_DEG=48;
/** Degrees in half a turn: degrees to radians and back. */
const HALF_TURN_DEG=180;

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
  /** Where the tissue was met, in the scene's own mm, by the ray from the eye through the hand's own place; null where that
   * ray met none. */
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
 * radius is that circle's: the point's level distance from the line, in px of the page at the point's depth. Straight in
 * front of the line the point moves across by that much for each radian.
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
    const ahead=((met.x-center[0])*x+(met.z-center[2])*z)/level,round=Math.hypot(met.x-center[0],met.z-center[2]),per=pxPerMm(camera,viewDepth(met,camera),canvas.height);
    if(ahead>0&&per!==null&&Number.isFinite(round*per)&&round*per>least.px)return {px:round*per,by:'tissue'};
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

/** One taking of hold, kept for the whole drag: how far the heart has turned for the hand at any place across the view. */
export interface Hold {
  /** Radians the near face has turned with the hand (a hand going right turns it right; the eye's angle falls by as much), for
   * a hand at `across`: -1 at the canvas's left edge, 1 at its right, and on past both. Nought where the hand took hold. */
  turn(across:number):number;
  /** How far round from face-on the hand took hold, in degrees, to the eye's right the greater: the tissue's own angle where the
   * tissue's circle serves, the place on the stand-in's circle that stands under the hand where that one serves. */
  fromDeg:number;
  /** True where a hand at `across` stands past the limit, or there is no eye to work from: the turn there is straight. */
  straight(across:number):boolean;
}

/** The hand takes hold at `handAcross` (-1 at the canvas's left edge, 1 at its right); `radius` is what `grabRadius` gave for
 * the same grab.
 *
 * THE RULE. The point under the hand goes round the turn's upright line on a level circle. As the eye really sees it (its
 * lens, its lift, its distance, and the picture's middle wherever the view has put it), that point stands across the view at
 *     (a0 + a1 sin t + a2 cos t) / (b0 + b1 sin t + b2 cos t)
 * for its angle t round from face-on: the picture's own projection, written out along the circle. For the hand at any place
 * that is solved for t in one step, and the heart is turned so that the point stands there: under the hand. That is the arc,
 * the hand's own place and the eye's depth in one rule.
 *
 * THE CIRCLE. Where `radius.by` is `tissue`, the circle of the point that was met. Otherwise (no tissue under the hand, or the
 * bound serves) the stand-in's circle, level with the centre, of the radius given at the turn's line, and the place on it that
 * stands under the hand.
 *
 * AT THE RIM (b). Within `ARC_LIMIT_DEG` of face-on, either way, the point follows the hand. Past it the turn goes on straight,
 * at the radians a px it had at the limit: one unbroken, ever-rising line from far left of the canvas to far right. A hand that
 * takes hold past the limit turns straight from the start.
 *
 * With no eye to work from (it stands on the turn's line, or a number is no number) the rule is the straight one all the way:
 * hand px over the radius (`dragTurnPerPx`). */
export function takeHold(grab:Grab,radius:GrabRadius,handAcross:number):Hold{
  const {camera,center,met,canvas}=grab,e=camera.matrixWorld.elements,x=e[12]-center[0],z=e[14]-center[2],level=Math.hypot(x,z);
  // A px of the page for each 1 across: the canvas runs from -1 to 1.
  const pxAcross=canvas.width/2,flat=dragTurnPerPx(radius.px)*pxAcross;
  const plain:Hold={turn:across=>(across-handAcross)*flat,fromDeg:0,straight:()=>true};
  if(!(level>0)||!(radius.px>0)||!Number.isFinite(handAcross))return plain;
  // Toward the eye, level, and to the eye's right: a point at angle t stands at `ahead` cos t + `right` sin t from the line.
  const ahead={x:x/level,z:z/level},right={x:ahead.z,z:-ahead.x};
  let mm:number,high:number,own:number|null=null;
  if(radius.by==='tissue'&&met){
    mm=Math.hypot(met.x-center[0],met.z-center[2]);high=met.y-center[1];
    own=Math.atan2((met.x-center[0])*right.x+(met.z-center[2])*right.z,(met.x-center[0])*ahead.x+(met.z-center[2])*ahead.z);
  }else{
    // The stand-in's circle: the mm that stand `radius.px` wide at the depth of its own nearest point, level with the centre.
    // px = mm * perUnit / (depth of the centre - mm * lean), solved for mm.
    const middle=new Vector3(center[0],center[1],center[2]),depth=viewDepth(middle,camera),unit=pxPerMm(camera,1,canvas.height);
    // How much nearer the eye a mm toward it, level, stands: the eye's own axis points back at the eye.
    const lean=e[8]*ahead.x+e[10]*ahead.z;
    if(unit===null||!(depth>0))return plain;
    mm=radius.px*depth/(unit+radius.px*lean);high=0;
  }
  if(!(mm>0)||!Number.isFinite(mm))return plain;
  // The picture's projection: the row that gives a place across and the row that divides it.
  const m=new Matrix4().multiplyMatrices(camera.projectionMatrix,new Matrix4().copy(camera.matrixWorld).invert()).elements;
  const row=(i:number,px:number,py:number,pz:number,w:number)=>m[i]*px+m[i+4]*py+m[i+8]*pz+m[i+12]*w;
  const ACROSS=0,DIVIDE=3;
  const a0=row(ACROSS,center[0],center[1]+high,center[2],1),a1=mm*row(ACROSS,right.x,0,right.z,0),a2=mm*row(ACROSS,ahead.x,0,ahead.z,0);
  const b0=row(DIVIDE,center[0],center[1]+high,center[2],1),b1=mm*row(DIVIDE,right.x,0,right.z,0),b2=mm*row(DIVIDE,ahead.x,0,ahead.z,0);
  /** Where the point stands across the view at angle `t`, and how fast that changes with the angle. */
  const under=(t:number)=>b0+b1*Math.sin(t)+b2*Math.cos(t);
  const place=(t:number)=>(a0+a1*Math.sin(t)+a2*Math.cos(t))/under(t);
  const pace=(t:number)=>{const over=a0+a1*Math.sin(t)+a2*Math.cos(t),below=under(t);return ((a1*Math.cos(t)-a2*Math.sin(t))*below-over*(b1*Math.cos(t)-b2*Math.sin(t)))/(below*below);};
  const limit=ARC_LIMIT_DEG*Math.PI/HALF_TURN_DEG,edges=[place(-limit),place(limit)],paces=[pace(-limit),pace(limit)];
  // A circle that is in front of the eye from one limit to the other, and crosses the view left to right all that way; else none.
  if(![...edges,...paces].every(Number.isFinite)||![0-limit,0,limit].every(t=>under(t)>0)||!(edges[1]>edges[0])||!(paces[0]>0)||!(paces[1]>0))return plain;
  const past=(across:number)=>!(across>=edges[0]&&across<=edges[1]);
  /** The point's angle for a hand at `across`: on the arc within the limit, straight on past it. */
  const angle=(across:number)=>{
    if(across>edges[1])return limit+(across-edges[1])/paces[1];
    if(across<edges[0])return (across-edges[0])/paces[0]-limit;
    // (a1 - X b1) sin t + (a2 - X b2) cos t = X b0 - a0, for the place X: one sine of a shifted angle.
    const sine=a1-across*b1,cosine=a2-across*b2;
    return Math.asin(Math.max(-1,Math.min(1,(across*b0-a0)/Math.hypot(sine,cosine))))-Math.atan2(cosine,sine);
  };
  const from=angle(handAcross);
  if(!Number.isFinite(from))return plain;
  return {turn:across=>angle(across)-from,fromDeg:(own??from)*HALF_TURN_DEG/Math.PI,straight:past};
}

/** A point of the heart at rest (the heart's own mm), where it stands in the scene's mm at `seconds` of the beat; null for none. */
export function inScene(rest:readonly number[]|null,heart:{organ:Object3D;pointAtTime(p:Vector3,seconds:number,out:Vector3):Vector3},seconds:number):Vector3|null{
  if(!rest)return null;
  const point=new Vector3(rest[0],rest[1],rest[2]);
  heart.pointAtTime(point,seconds,point);
  return heart.organ.localToWorld(point);
}
