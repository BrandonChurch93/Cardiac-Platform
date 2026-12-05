import {POINTER_IMAGE} from './pointer-image';
import {fadeLevel,fadeTo,noFade,type Fade} from './pointer-light';

/** THE RING: the scene's own, over the canvas (lead, 8:54, 10:32 and 10:56 AM MT, 5 December 2026). The decisions, with no DOM, no
 * renderer and no scene in them; pointer-ring-scene.ts draws what these return, the visitor's runtime feeds them.
 *
 * kit/02-SUBJECT.md line 41, "The pointer": "A small bright dot in a thin ring. Never a mouse arrow, never a pen, never a hand" and
 * "Over tissue the ring lies on the surface and lights it softly. Over glass it lights the nearest edge".
 *
 * "THE RING IS THE SCENE'S, over the canvas, at each picture: off the tissue it faces the eye, round, about the pointer; on the
 * tissue it lies in the surface's plane; it turns from the one to the other, and comes and goes at the canvas's edge, in the
 * config's Heart hover times. It will trail the dot by a picture or more: accepted; no ease is ordered."
 * "flat, with the beat, centred on the point met, drawn whole, a hair toward the eye, sized in CSS px"; "the plane comes from the
 * surface's smoothed normal at the point met, not from the one triangle ...; and the short axis never falls under a named least
 * share". Under reduced motion "the ring does not turn between eye and surface; it takes its new lie at once. The fades stay".
 *
 * ALL OF IT PROVISIONAL until the look sample. Every number is named here, once, and tuned nowhere. */
export const POINTER_RING={
  /** The ring's radius to the middle of its line, and its line, CSS px: the ring of the page's own pointer image. */
  radiusPx:POINTER_IMAGE.ringRadiusPx,
  linePx:POINTER_IMAGE.ringPx,
  /** The least share of the ring's long axis that its short axis may have on the screen: a ring on tissue seen edge-on is still a ring. */
  leastShortShare:.4,
  /** "A hair toward the eye": how far the ring stands off the point met, mm of the scene. */
  towardEyeMm:.5,
  /** The colour: the bright of the pointer's image. */
  bright:POINTER_IMAGE.bright,
  /** How many straight pieces draw the round. */
  pieces:64,
} as const;

/** THE RATE (lead, Q2): "gaps between the scene's pictures against 1000/perf.minFps from config, smoothed over a few pictures and
 * with a band between off and on, so that a page running at the config's own rate with a millisecond of jitter changes hands at
 * most once ... Under the rate: mark off, the image carries the ring, the scene draws none".
 * `pictures`: how many gaps are smoothed (their mean). `band`: the scene takes the ring when the smoothed gap is at or under the
 * limit, and gives it back to the image only when it is over the limit by more than this share of it. */
export const RING_RATE={pictures:6,band:.1} as const;

export interface RingRate {
  /** The last gaps, newest last; never more than RING_RATE.pictures. */
  gaps:readonly number[];
  /** The scene draws the ring. */
  on:boolean;
}
/** Nothing measured: the image carries the ring. Also what a hidden page, a lost context and a page off the screen go back to. */
export const noRingRate=():RingRate=>({gaps:[],on:false});
/** One more gap between two pictures (or, on a stopped page, from the move to its picture), ms. A gap that is no time at all (not
 * finite, or under 0) starts the measure again. */
export function ringRate(state:RingRate,gapMs:number,limitMs:number):RingRate{
  if(!Number.isFinite(gapMs)||gapMs<0||!(limitMs>0))return noRingRate();
  const gaps=[...state.gaps,gapMs].slice(-RING_RATE.pictures);
  if(gaps.length<RING_RATE.pictures)return {gaps,on:state.on};
  const smoothed=gaps.reduce((sum,g)=>sum+g,0)/gaps.length;
  const on=state.on?!(smoothed>limitMs*(1+RING_RATE.band)):smoothed<=limitMs;
  return {gaps,on};
}

export type Vec=readonly [number,number,number];
const dot=(a:Vec,b:Vec)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=(a:Vec):[number,number,number]|null=>{const l=Math.hypot(a[0],a[1],a[2]);return l>0&&Number.isFinite(l)?[a[0]/l,a[1]/l,a[2]/l]:null;};
const mix=(a:Vec,ka:number,b:Vec,kb:number):[number,number,number]=>[a[0]*ka+b[0]*kb,a[1]*ka+b[1]*kb,a[2]*ka+b[2]*kb];

/** The ring's short axis as a share of its long one, as the eye sees a ring whose plane has the unit normal `normal`. */
export const shortShare=(normal:Vec,toEye:Vec)=>Math.abs(dot(normal,toEye));

/** Part of the way from unit vector `a` to unit vector `b`, along the arc between them: `a` itself at 0, `b` itself at 1. */
export function alongArc(a:Vec,b:Vec,part:number):[number,number,number]{
  const cos=Math.min(1,Math.max(-1,dot(a,b))),angle=Math.acos(cos),sin=Math.sin(angle);
  if(!(part>0)||!(sin>1e-9))return [a[0],a[1],a[2]];
  if(part>=1)return [b[0],b[1],b[2]];
  return unit(mix(a,Math.sin((1-part)*angle)/sin,b,Math.sin(part*angle)/sin))??[a[0],a[1],a[2]];
}

/** The normal of the ring's plane, a unit vector on the eye's side.
 * `surface`: the surface's smoothed normal at the point met, any length, either side; null off the tissue.
 * `toEye`: from the ring toward the eye, any length. `turn`: 0 the ring faces the eye, 1 it lies in the surface's plane.
 * The lie on the surface is never flatter to the eye than POINTER_RING.leastShortShare: a normal farther from the eye than that
 * is brought back, in the plane of the two, to where the share is the least one. */
export function ringNormal(surface:Vec|null,toEye:Vec,turn:number):[number,number,number]{
  const eye=unit(toEye)??[0,0,1],n=surface?unit(surface):null;
  if(!n||!(turn>0))return eye;
  const facing=dot(n,eye)<0?mix(n,-1,eye,0):n,cos=dot(facing,eye),least=POINTER_RING.leastShortShare;
  let lie:[number,number,number]=[facing[0],facing[1],facing[2]];
  if(cos<least){
    // The part of the normal across the eye's line; where there is none to speak of, the ring faces the eye.
    const across=unit(mix(facing,1,eye,-cos));
    lie=across?mix(eye,least,across,Math.sqrt(1-least*least)):eye;
  }
  return turn>=1?lie:alongArc(eye,lie,turn);
}

/** The length in the scene, mm, that one CSS px covers at `depthMm` in front of an eye whose picture is `heightPx` CSS px high and
 * `fovDegrees` high. */
export const mmPerPx=(depthMm:number,fovDegrees:number,heightPx:number)=>
  heightPx>0?2*depthMm*Math.tan(fovDegrees*Math.PI/360)/heightPx:0;

/** The smoothed normal at a point of a triangle: the corners' own normals, each weighed by the point's share of the triangle
 * opposite it (lead: "the mesh's own normals blended at the point met will do"). Corners and normals: nine numbers each. Two
 * triangles that share an edge and its corners' normals give one normal along that edge, and at a corner the corner's own: no
 * jump across an edge or at a vertex. Null when the triangle has no area or the blend has no length. */
export function blendedNormal(corners:ArrayLike<number>,normals:ArrayLike<number>,point:Vec):[number,number,number]|null{
  const a:Vec=[corners[0]!,corners[1]!,corners[2]!],e1:Vec=[corners[3]!-a[0],corners[4]!-a[1],corners[5]!-a[2]],e2:Vec=[corners[6]!-a[0],corners[7]!-a[1],corners[8]!-a[2]];
  const p:Vec=[point[0]-a[0],point[1]-a[1],point[2]-a[2]];
  const d11=dot(e1,e1),d12=dot(e1,e2),d22=dot(e2,e2),p1=dot(p,e1),p2=dot(p,e2),det=d11*d22-d12*d12;
  if(!(Math.abs(det)>0)||!Number.isFinite(det))return null;
  // The point's shares of the three corners, kept inside the triangle: a point a hair outside by rounding takes the edge's blend.
  let v=(d22*p1-d12*p2)/det,w=(d11*p2-d12*p1)/det;
  v=Math.min(1,Math.max(0,v));w=Math.min(1-v,Math.max(0,w));
  const u=1-v-w;
  return unit([normals[0]!*u+normals[3]!*v+normals[6]!*w,normals[1]!*u+normals[4]!*v+normals[7]!*w,normals[2]!*u+normals[5]!*v+normals[8]!*w]);
}

/** What the runtime knows at a callback. */
export interface RingAsk {
  /** The page's clock, ms. */
  now:number;
  /** The scene may draw the ring at all: the rate holds, and nothing rules it out (a held study frame, forced colours, a hidden
   * page, a lost context). */
  allowed:boolean;
  /** A mouse or a pen is over the canvas and not over glass. */
  overCanvas:boolean;
  /** The pointer's ray meets the tissue. */
  onTissue:boolean;
  /** Reduced motion: the ring takes its new lie at once. */
  reduced:boolean;
}
export interface RingShown {
  /** 0..1: how much of the ring is there. 0: not drawn. */
  level:number;
  /** 0 the ring faces the eye, 1 it lies in the surface's plane. */
  turn:number;
}
export interface RingTimes {inMs:number;outMs:number;ease:(t:number)=>number}

/** What is remembered between pictures: two timed levels, both in the config's Heart hover times. The ring comes and goes
 * (`level`), and turns between the eye and the surface (`turn`). It starts no timer. */
export function pointerRingRun(times:RingTimes){
  let level:Fade=noFade(),turn:Fade=noFade(),shown:RingShown={level:0,turn:0};
  const to=(fade:Fade,target:number,now:number)=>fadeTo(fade,target,now,times.inMs,times.outMs,times.ease);
  return {
    /** The ring as it is to be drawn at `now`. */
    frame(ask:RingAsk):RingShown{
      const there=ask.allowed&&ask.overCanvas;
      level=to(level,there?1:0,ask.now);
      const l=fadeLevel(level,ask.now,times.ease);
      // A ring that is not there has no lie to keep: the next one comes as it is asked, not turning from an old one.
      if(!(shown.level>0)||ask.reduced)turn={from:ask.onTissue?1:0,to:ask.onTissue?1:0,start:ask.now,ms:0};
      else if(there)turn=to(turn,ask.onTissue?1:0,ask.now);
      shown={level:l,turn:fadeLevel(turn,ask.now,times.ease)};
      return shown;
    },
    /** True while a picture is still owed to a fade or a turn that has not ended. */
    moving:(now:number)=>fadeLevel(level,now,times.ease)!==level.to||fadeLevel(turn,now,times.ease)!==turn.to,
    /** Gone at once: a held page, a lost context, the scene taken down. */
    drop(){level=noFade();turn=noFade();shown={level:0,turn:0};},
    shown:()=>shown,
  };
}
