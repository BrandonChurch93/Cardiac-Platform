import {Matrix4,Vector3,type BufferGeometry,type Mesh,type Object3D,type PerspectiveCamera} from 'three';
import type {FallbackKind} from './rate-fallback';
import {beatTimes,type NdcBox} from './heart-envelope';
import {anchorsOf,anchorsUnknown,caseSites,sitesSeen,type AnchorSite,type ReadoutAnchor} from './anchor-sites';
import type {LayerReason} from './tissue-reasons';
import {pxPerMm,viewDepth} from './view-scale';
import config from '../../config/showcase.json';

/** The read-only scene readout, contract version 2 (lead, 3:37 AM MT, 5 December 2026).
 *
 * `document.getElementById('priorbeat-heart').priorbeatReadout()` returns a
 * fresh plain object describing the frame that was drawn last. It reads the
 * live camera, meshes and canvas that drew it, and the scene's own variables.
 * It draws nothing, writes nothing and starts no timer; nothing in the
 * product reads it.
 *
 * THE LAW. The readout is a claim the scene makes about itself. Nothing in
 * it is computed from the page's marks: no attribute of the heart's element,
 * or of any element, is read to make it (the element is not among
 * `ReadoutSources`). A part that does not exist is null, never left out.
 *
 * THE ARGUMENT. `priorbeatReadout({visible:true})`: one object, its keys a
 * closed list (`READOUT_ARGUMENT_KEYS`: `visible`). A key that is not on
 * the list throws a TypeError, as does an argument that is not an object.
 * No argument, or `visible` not true: the ordinary read.
 *
 * VERSION 2 keeps every key of version 1 with its meaning, and adds:
 * - frame.settled (boolean, never null): true only while the page owes its
 *   picture nothing more, on a moving page and a held one alike: the first
 *   picture is drawn; the cards' picture is not owed; a picture drawn by the
 *   scene's own step carries the surface's full detail (a heart made whole:
 *   from its first picture; a heart made light: once the caller's detail
 *   has been put on and drawn by that step; detail that fails, or never
 *   comes, leaves it false for good); the layers in the tissue are where
 *   they are going and tissue.reason is null or of the ABSENT class (a
 *   WAITING reason makes it false until it passes, a FAULT for as long as
 *   the layer is asked); and the envelope of the present view is worked out
 *   and a drawn event has carried it. It does not wait on the visitor's hand.
 * - frame.atRest (boolean): false while a thrown heart coasts, while the
 *   heart travels back to the front (the reset control), or while the zoom
 *   eases back; true otherwise: also with the heart held in the hand, and
 *   after a key, which turns and resets at once.
 * - heart.depthNear, heart.depthFar: mm in front of the camera along its
 *   view axis to the nearest and the farthest drawn vertex of the heart at
 *   frame.timeMs. heart.sizeMm [x, y, z]: the size of the box of the drawn
 *   heart's vertices at rest, in the heart's own axes, mm. All three are
 *   null where heart.depth is null.
 * - camera.depthOfField: null. The scene has no pass that blurs by depth.
 * - scene.pxPerMmAtHeart: CSS px to one mm across the view at heart.depth;
 *   null where heart.depth or canvas.cssBox is null.
 * - scene.drawn: a whole number, the pictures the scene's own step has drawn
 *   since the scene began. It only rises and is never set back while the
 *   scene lives. The cards' picture, and the draw that puts the stage back
 *   after it, are not the page's pictures and are not counted.
 * - floor.screenBox [l,t,r,b]: the floor's plane as the eye sees it, CSS px
 *   of the page: the box of the plane's own square outline, cut to the view
 *   (the canvas, and the nearest and farthest the camera draws). What stands
 *   in front of the floor is not taken off, and the fading of the floor's
 *   light toward its edges is not measured. Null where the floor's pass did
 *   not draw, or none of the square is in the view.
 * - anchors[].visible: null on an ordinary read. On a read that asks
 *   (`{visible:true}`): true when the site faces the camera (`facing`) and no
 *   drawn tissue of the heart is nearer than it on the straight line from
 *   the camera to it, the tissue moved with the beat at frame.timeMs
 *   (anchor-sites.ts, `sitesSeen`; tissue within SEEN_SLACK_MM of the site
 *   does not hide it). Every drawn triangle is moved and tried, so this read
 *   costs more than the ordinary one. Null with no heart, camera or frame.
 * - light: the pointer's light as it is applied now (pointer-light-run.ts,
 *   `read`): active (a mouse or pen is on the page), screen (its place, CSS
 *   px), onTissue, nearestPanel (the id of the lit panel, or null),
 *   othersDim (the strongest dimming of another panel, 0 to 1). Null on a
 *   page with no pointer light. The lit panel's box is not carried.
 *   light.ring: the scene's ring (pointer-ring.ts): null when the last
 *   picture carried none, else {at:[x,y], on:'tissue'|'canvas'}: where its
 *   middle is, CSS px of the page, and what it lies on.
 * - tissue.layers: the names of the layers the last picture carried, lower
 *   case, in the kit's order; empty when it carried none. tissue.reason:
 *   null when a layer is drawn, else why none is: one code of the closed
 *   list in tissue-reasons.ts. On a moving page and a held one alike.
 * - grab: null until a hand has taken hold of the heart on this page; then,
 *   for the LAST taking of hold, `radiusPx` (the radius that served that
 *   drag, CSS px: the heart turns the hand's px over it, the face going with
 *   the hand), `by` (where that radius was read from, a closed list of
 *   five: `tissue`, the tissue the hand met; else the stand-in, half the
 *   width of a box about the heart as drawn, also where the tissue was met
 *   but the stand-in is the larger and serves as the bound: `envelope`, the
 *   box the scene held for the present view (heart.envelope's); `envelope-
 *   kept`, the last box it held, of the same layers, where the present view
 *   had none yet; `outline`, one measure of the heart's outline made at the
 *   press, where the scene held neither; `canvas`, half the canvas, with no
 *   heart to measure; lead, 8:54 AM MT, 5 December 2026: "`envelope` where
 *   the present view's box served, `envelope-kept` where the last held one
 *   did, `outline` only for the one measure") and `count` (which grab of
 *   this page it was, counted from 1,
 *   so a reader can tell that its own gesture made the grab it reads). The
 *   pair is the one heart-drag.ts `grabRadius` returned for that grab,
 *   unaltered. Two more (lead, 1:44 PM and 2:38 PM MT, 5 December 2026:
 *   "two new `grab` keys allowed"; "`fromDeg` and `straight` stand"), from
 *   heart-drag.ts `takeHold`, which keeps the point under the hand under it
 *   as the heart turns: `fromDeg`, how far round from face-on the hand took
 *   hold, degrees, to the eye's right the greater (the met tissue's own
 *   angle about the turn's line where `by` is `tissue`; otherwise the place
 *   on the stand-in's circle that stood under the hand); and `straight`,
 *   true where the hand, at the drag's last move, or at the taking of hold
 *   if it has not moved, stood past the limit (ARC_LIMIT_DEG): the turn
 *   there is straight in the hand's px and the point no longer keeps under
 *   the hand. The radius is the point's level distance from the turn's
 *   line, in px at its depth. Written as the hand takes hold: a mouse or a
 *   pen that comes down on the canvas, the first finger where the heart is the finger's,
 *   and a pressed spot's drag as it begins to turn. It stays the last
 *   grab's after the let-go and after a reset; the arrow keys, the reset
 *   and two fingers' zoom write nothing to it. No part of frame.settled or
 *   frame.atRest. On a moving page and a held one alike. Added on the
 *   lead's word of 8:36 AM MT, 5 December 2026 ("Top level `grab`, last
 *   key ... null until a hand has taken hold, then the pair `grabRadius`
 *   returned for that grab, unaltered. ONE ADDITION: a count beside the
 *   pair").
 * - grab.pointPx [x, y] or null (lead, 9:08 PM MT, 5 December 2026: "NAME:
 *   `grab.pointPx`, [x, y] or null. Its frame is the one heart.outline and
 *   anchors[].screen use"; "The key is the point as it stood when the hand
 *   took hold, put through the live camera's own matrices and the canvas's
 *   box"): the point of the tissue the hand met at the LAST taking of hold,
 *   kept in the room as it stood there when the hand took hold, and drawn
 *   at each read by the camera's own two matrices as the last picture left
 *   them, onto canvas.cssBox. Frame: viewport (CSS px, the frame of
 *   heart.outline and anchors[].screen; a page that scrolls moves the three
 *   alike). The turn rule (heart-drag.ts, `takeHold`) has no part in it: it
 *   is the camera's, so the rule can be held against it.
 *   NULL where `by` is not `tissue`: no tissue was met, or it was met and
 *   the stand-in served as the bound ("Null where no tissue was met (`by`
 *   is not `tissue`)"; the stand-in's circle is the rule's arithmetic, and
 *   no point is made from it). Null too behind the eye, and where
 *   canvas.cssBox is null.
 *   WHAT IT IS NOT. It is not the drawn tissue while the heart beats: the
 *   point is the one that stood under the hand at the hold, and the tissue
 *   as drawn stands off from it by the beat's travel since the hold, which
 *   this key does not state. It does not say whether a hand holds the
 *   heart: the readout says that nowhere, and a script knows it from its
 *   own pointer. It does not say whether the point faces the eye, is hidden
 *   behind other tissue, or lies inside the canvas. Should the heart itself
 *   be moved in the room after the hold, the point does not go with it.
 *   LIVE. After the let-go, through a coast and after a reset it goes on
 *   stating where that point stands under the camera: never frozen, never
 *   set to null. It is the camera of the last picture drawn. The scene
 *   draws a picture at each move of the holding hand, so the key has the
 *   move as soon as the move is heard; a coast and a reset's way back show
 *   in it picture by picture (scene.drawn rises). Nothing writes the point
 *   but the taking of hold; the arrow keys, the reset and two fingers'
 *   zoom move the camera and so move the key, and write nothing.
 * - route.screen, route.section, route.heartState: what the scene was
 *   asked, as it took it at its start and at each `priorbeat:scene` event
 *   since (from the event's detail where it carries the word, else from the
 *   element at that event). An attribute written with no event changes
 *   nothing here. route.renderedState: the scene's own constant.
 * - quality.log and depthOrder.room are as they were.
 * The drawn event's payload (`DrawnDetail`) stays version 1.
 *
 * Units. Positions: CSS px in viewport coordinates. Depths: mm from the camera
 * along the view axis. Buffer sizes: device px. Angles: degrees.
 * - heart.envelope [l,t,r,b]: the box that holds heart.outline at every frame
 *   of one beat, for the view and the window as they are now. It depends on
 *   the view and the window only, not on the beat: it does not move with the
 *   beat. It is made from the same vertices by the same beat formula as
 *   heart.outline, at the time of every frame of one beat (25 frames: 30
 *   frames a second, 72 beats a minute), so it is never smaller than the
 *   outline at any frame, and it exceeds the union of the outlines of those
 *   frames by no more than 0.01 CSS px (rounding in the arithmetic only). It
 *   is null until it has been worked out for the present view: on a moving
 *   page that work is done in slices between animation callbacks, in tasks
 *   of its own, from the first callback on, never inside a callback, and
 *   starts again when the view, the window or the drawn meshes change; under
 *   ?studyFrame=N it is done whole before the frame is reported.
 *   A moving page draws the heart at the time of each picture, so between
 *   whole frames too, and there heart.outline can pass this box. Stated
 *   margin for that case: 0.25 CSS px on any side. Measured, not proved: a
 *   sweep of one beat on FI-4, front view, every 2 ms at 1920x1080 gave at
 *   most 0.093 CSS px and every 1 ms at 390x844 at most 0.025 CSS px, both on
 *   the left side only and both 0.00016 of the box's width. Turned views
 *   were not swept. Where frame.timeMs is a whole frame's time, as it always
 *   is under ?studyFrame=N, the outline is never outside the box (margin 0).
 * - camera.azimuth: 0 is the front view; positive moves the camera to the
 *   viewer's right (+x). camera.elevation: positive is above the heart.
 *   camera.focusDepth: depth of the point the camera is aimed at.
 * - frame.beatPhase: fraction of the beat cycle at the drawn frame's time.
 * - frame.timeMs: the scene time the drawn frame was computed for, in ms.
 *   frame.index is the whole frame at or before it
 *   (floor(timeMs * fps / 1000)), where fps is `film.fps` in
 *   config/showcase.json (30). Under ?studyFrame=N timeMs is N * 1000 / fps
 *   and does not change. A moving page draws at most `perf.targetFps`
 *   pictures a second (60; kit/02-SUBJECT.md line 90, lead's order of
 *   6:42 PM MT, 4 December 2026), each at its own time, so there timeMs is
 *   a whole frame's time only by chance. Until the visitor's first play,
 *   pause, scrub or speed choice on the page's time controls timeMs is the
 *   heart's own clock: the sum of the times between its drawn pictures, none
 *   counted as more than 200 ms. From that first choice on (lead's ruling of
 *   5:44 PM MT, 4 December 2026) it is the controls' time, worked from real
 *   time since the last control event. heart.outline, frame.beatPhase and
 *   frame.beatScale are worked at timeMs in every case.
 * - frame.beatScale: RECOMPUTED BY THE PRODUCT FROM ITS BEAT FORMULA. It is
 *   not a read of the drawn frame. It is recomputed on the CPU from a copy of
 *   the beat formula; the copy and the shader text are compared by test; what
 *   the GPU computes is not checked here. The value is the heart's length
 *   along its own long axis divided by that length at rest (1 at rest, under
 *   1 in contraction). The copy is `deformPoint`, the shader text is
 *   `heartDeform` (both in src/world/heart/beat.ts), the test is
 *   beat-mirror.test.ts. The copy is applied to the drawn meshes' vertices at
 *   the drawn frame's time. The same holds for heart.outline: the camera, the
 *   canvas box and the meshes are the live ones; the beat is the copy.
 * - frame.frozen: true while the scene's clock does not advance: a fixed
 *   study frame (?studyFrame=N). It is false under reduced motion, where the
 *   beat and the wave run on the same clock as in moving mode. It is also
 *   false while the visitor's own Pause or scrub holds the heart still: that
 *   is the visitor's hand on the time controls, not a study frame.
 * - heart.outline [l,t,r,b]: the box around every drawn heart vertex at ONE
 *   time, that of the frame last drawn to the canvas. It is not clipped to
 *   the canvas or the viewport. It is null when that frame was blended from
 *   more than one shutter sample (quality.samples > 1), which no visitor tier
 *   in use does. heart.centre: the centre of that box. heart.depth: depth of
 *   the centre of the drawn heart's bounding box in the room.
 * - canvas.pixelRatio: the ratio the scene applied when it sized the buffer.
 * - quality.log: the frame-rate fallback's steps, in the order taken; array
 *   order is the only order. from and to are a pixel ratio, or the long side
 *   of the reflection's buffer in device px. atFrame is the index of the
 *   first frame drawn with the step applied. quality.fallbackStep is the
 *   log's length. On a page whose clock does not advance the log is empty.
 * - quality.minFps is `perf.minFps`. quality.stepBelowFps is the rate in
 *   force under which a step is taken: 1000 / (1000 / minFps +
 *   `perf.fallback.toleranceMs`). The rate compared with it is the mean
 *   interval of one window of animation callbacks. A window is
 *   `perf.probeFrames` (90) intervals, or 3000 ms with at least 5 intervals,
 *   whichever comes first; a new window starts after every step and whenever
 *   the scene is hidden, off screen, resized or still. A step is taken only
 *   after `perf.fallback.confirmWindows` (2) windows in a row were under the
 *   rate; a new start of the window for any of those reasons starts that
 *   count again. Both keys were added on the lead's condition of 3:53 PM MT,
 *   4 December 2026.
 * - quality.callbacksLeftOut: a whole number, 0 or more. The count, since
 *   the scene was mounted, of animation callbacks in which the scene was
 *   animating (clock running, on screen, page visible, sized) and work on
 *   heart.envelope ran since the callback before, or was still to be done,
 *   or the sort of the heart's triangles for the pointer's rays was made
 *   since the callback before (its ms are taken off that interval too).
 *   They are to be left out of any quoted frame rate: a
 *   frame rate may be quoted only over a stretch of time in which this count
 *   did not rise: read it before and after, and refuse the stretch if it
 *   rose. The fallback's own window does count them. A slice that ended
 *   before the next callback was due takes nothing off; the ms of a slice
 *   worked although none fitted are taken off the interval it fell in; of the
 *   tasks worked while a callback that was due did not come, the last one's
 *   ms are. Only the
 *   work's own time is taken off: on a screen with a fixed refresh the work
 *   can also push a callback past a refresh, so in one interval the scene can
 *   look to the fallback faster than it is by up to the work's ms, or slower
 *   by up to one refresh. It is 0 on a page whose clock does not advance. It
 *   only ever rises. Added on the lead's condition of 5:44 PM MT, 4 December
 *   2026; the fallback's use of these callbacks on the lead's order of 6:42
 *   PM MT.
 * - quality.tier is the level from `perf.tiers` the scene runs at. The
 *   fallback does not change it.
 * - quality.held: true where the page's address named the level the scene
 *   runs (`?tier=` and that level's name, quality.tier), false otherwise:
 *   with no such word, with any other value, and where the scene says
 *   nothing of it. Where it is true the level is the address's and the
 *   frame-rate fallback takes no step on that page: quality.log stays empty,
 *   quality.fallbackStep stays 0 and canvas.pixelRatio is not lowered, however
 *   slow the page; the page moves as ever, and quality.callbacksLeftOut
 *   counts as on any page. It does not change while the page lives. Added
 *   on the lead's word of 8:06 AM MT, 5 December 2026 ("YES to ONE new key
 *   under quality, `held`, true where the address named the level, false
 *   otherwise").
 * - floor.enabled: the floor's mirror pass ran for the frame last drawn, and
 *   its plane was drawn with that frame. floor.drawn: every object that pass
 *   drew onto the reflection's target, read from the renderer's own list for
 *   that draw; an object with no name is its type and scene id ("Mesh#41").
 *   floor.targetSize: the reflection target's size in device px.
 *   floor.planeDepthAtHeart: floor depth is taken along the view ray through
 *   the lowest drawn point of the heart; it is farther than the heart only if
 *   the heart stands above the floor as seen from the camera. That point is
 *   the drawn heart vertex lowest on screen (the bottom of heart.outline);
 *   the value is the depth of the point where the ray from the camera through
 *   it meets the floor's plane, and null when that ray does not meet the
 *   plane in front of the camera. When the pass did not run: enabled false,
 *   depth and size null, drawn empty.
 * - depthOrder.floor is floor.planeDepthAtHeart. depthOrder.heart is the
 *   depth of that same lowest drawn point of the heart, so floor and heart
 *   are compared on one view ray: the heart covers its reflection there when
 *   floor is greater than heart. It is not heart.depth, which is the depth of
 *   the centre; the tip of a heart that leans toward the camera is nearer
 *   than its centre. (One line to change if the lead rules otherwise.)
 * - depthOrder.room: null means the scene holds no room object. If one is
 *   ever added, the value is its view depth in the unit of heart.depth.
 *   depthOrder.floor is null on a frame where the floor pass did not run.
 * - anchors: one entry for each anchor site named in config; an empty list
 *   while config names none. scenePoint is the site in heart mm at rest.
 *   screen is where it is drawn in the frame last drawn (null behind the
 *   camera); rest is where it would be drawn with the heart at rest, same
 *   view; travel is the greatest distance in CSS px between screen and rest
 *   over the frames of one beat, same view.
 *   depth is mm in front of the camera along its view axis, as heart.depth.
 *   facing is the tissue's normal at the site, moved with the beat, toward
 *   the camera. A site that faces the camera behind other tissue still says
 *   facing; whether it is hidden is `visible`, above.
 *   visibleThroughBeat is true only if the site is facing now and at every
 *   frame of the beat, for this picture's camera. It says nothing of tissue
 *   in front.
 * A part that does not exist is null, or false, or empty. Nothing is invented
 * for a scene that is broken. */

export interface ReadoutLogEntry {step:number;kind:FallbackKind;from:number;to:number;atFrame:number}
// What is said of an anchor site is written where it is worked out (anchor-sites.ts), so that file takes nothing from this one:
// only the file that installs the readout imports this module.
export type {ReadoutAnchor};
/** The version the drawn event says. Raise it by THE VERSION'S RULE in the event's header below, and only by it. */
export const DRAWN_VERSION=1;
/** The drawn-frame event: what the scene says after each drawn frame, for the label layer.
 *
 * Event `priorbeat:drawn` on the heart's element (`#priorbeat-heart`); it bubbles and cannot be cancelled. It is sent
 * in the same call that drew the frame, straight after the draw and before the scene marks itself ready
 * (`data-heart-ready`, `data-frame`), so a listener has the frame's payload before anything reports the frame as drawn.
 * `detail` is this object, fresh each time. frame.index, frame.frozen and frame.timeMs are the readout's; envelope is
 * the readout's heart.envelope; anchors are the readout's without scenePoint. The same functions fill both, so for the
 * same frame they are equal (drawn-event.test.ts). While the envelope is not ready the event is still sent, with
 * envelope null.
 *
 * Two times, each read once for the picture and the same for every reader of the event (lead, 8:28 PM MT, 4 December 2026):
 * - frame.timeMs, the wave's time: the time the heart and the wave were drawn with. It stands still while the visitor's Pause or
 *   scrub holds the page, and under a study frame.
 * - pictureMs, the picture's own time on the page's clock, in ms: the time the browser gave the animation callback the picture was
 *   drawn in (the argument of requestAnimationFrame's callback), or performance.now() for a picture drawn outside one (a turn by
 *   hand, a scrub, a resize); never earlier than the picture before. It goes on while the wave is held. Motion of a layer on the page
 *   runs on this one. Under a study frame (?studyFrame=N) the page's clock is not read: pictureMs is the held frame's time, equal
 *   to frame.timeMs. It is not in the readout. null only where no picture has been drawn.
 * A study frame drawn again sends the same payload again, byte for byte. A frame held by the visitor's Pause, drawn again, sends
 * the same but for pictureMs.
 *
 * atHome (boolean, never left out; lead, 4:09 AM MT, 5 December 2026). HOME is the screen's own resting view: the view the screen
 * shows a visitor who has touched nothing. The key speaks only of the visitor's turn and size: it is true when the heart is
 * turned as that view has it (the front; the same view after whole rounds counts, the angle is taken the short way) and is as
 * large as that view draws it (the farthest zoom); false otherwise. It says nothing of the screen, the case, the layers or the
 * beat. It is of the picture the event reports: false on every picture of a coast and of a way back, true on the picture that
 * arrives. Whatever turns or sizes the heart draws a picture, so the last event heard is the heart as it stands. It is not in
 * the readout.
 * The guide's aim (src/app/guideAim.ts) turns nothing: it is a word said on a frame of the interface before a scroll, and the scene
 * does not listen for it. Under a guide the key reads the same as without one, and a reset (the control, or the key) returns to
 * the same home (heart-turn-run.test.ts).
 *
 * THE VERSION'S RULE (lead, 4:09 AM MT, 5 December 2026): the version rises when a key is taken away, renamed, or changes its
 * type, its meaning or its moment; a key added that changes no other key leaves it. atHome was added so: the version STAYS 1.
 * anchors[].visibleThroughBeat was added so (lead, 11:05 AM MT, 5 December 2026): the version STAYS 1.
 * scene-readout.test.ts pins the list of version 1's keys and their kinds, so a removal or a rename fails until the number
 * rises. */
export interface DrawnDetail {
  version:typeof DRAWN_VERSION;
  frame:{index:number|null;frozen:boolean;timeMs:number|null};
  pictureMs:number|null;
  envelope:[number,number,number,number]|null;
  anchors:Omit<ReadoutAnchor,'scenePoint'>[];
  atHome:boolean;
}
/** The last taking of hold as the readout says it: the radius that served, where it was read from, and which grab of the page it was.
 * `pointPx`: where the point the hand met stands, viewport px, by the camera as the last picture left it; the point as it stood
 * when the hand took hold. It is NOT the drawn tissue while the heart beats (that stands off from it by the beat's travel since
 * the hold, which is not stated), and it does not say whether a hand holds the heart. Null where `by` is not `tissue`. */
export interface ReadoutGrab {radiusPx:number;by:'tissue'|'envelope'|'envelope-kept'|'outline'|'canvas';count:number;fromDeg:number;straight:boolean;pointPx:[number,number]|null}
/** The words a grab's radius can be read from (heart-drag.ts, `GrabRadius`). */
const GRAB_WORDS:readonly string[]=['tissue','envelope','envelope-kept','outline','canvas'];
/** The pointer's light as the readout says it (pointer-light-run.ts, `read`; its panel's box is not carried), and the scene's ring. */
export interface ReadoutLight {active:boolean;screen:[number,number]|null;onTissue:boolean;nearestPanel:string|null;othersDim:number;ring:ReadoutRing|null}
/** The scene's ring in the last picture: where its middle is, CSS px of the page, and what it lies on. */
export interface ReadoutRing {at:[number,number];on:'tissue'|'canvas'}
/** A site as version 2 says it: version 1's entry, and whether it is seen (null unless the read asks for it). */
export type ReadoutAnchorV2=ReadoutAnchor&{visible:boolean|null};
/** THE READ'S ARGUMENT: one object, every key optional. The keys are a closed list; a key that is not on it throws. */
export const READOUT_ARGUMENT_KEYS=['visible'] as const;
export interface ReadoutOptions {
  /** true: anchors[].visible is worked out for this read (every drawn triangle of the heart is moved and tried). */
  visible:boolean;
}
/** The argument as the read takes it. Nothing given, or null: every key off. Anything but a plain object, or a key that is not
 * on the list, throws; a key's value counts only when it is `true`. */
export function readoutOptions(argument:unknown):ReadoutOptions{
  if(argument===undefined||argument===null)return {visible:false};
  if(typeof argument!=='object'||Array.isArray(argument))throw new TypeError('priorbeatReadout: the argument is an object with the keys: '+READOUT_ARGUMENT_KEYS.join(', '));
  for(const key of Object.keys(argument))
    if(!(READOUT_ARGUMENT_KEYS as readonly string[]).includes(key))throw new TypeError('priorbeatReadout: "'+key+'" is not a key of the argument. Its keys: '+READOUT_ARGUMENT_KEYS.join(', '));
  return {visible:(argument as {visible?:unknown}).visible===true};
}
export interface ReadoutV2 {
  version:2;
  frame:{index:number|null;beatPhase:number|null;beatScale:number|null;frozen:boolean;timeMs:number|null;settled:boolean;atRest:boolean};
  canvas:{backing:[number,number]|null;cssBox:[number,number,number,number]|null;pixelRatio:number|null};
  quality:{tier:string|null;samples:number|null;fallbackStep:number;log:ReadoutLogEntry[];minFps:number|null;stepBelowFps:number|null;callbacksLeftOut:number;held:boolean};
  heart:{outline:[number,number,number,number]|null;centre:[number,number]|null;depth:number|null;envelope:[number,number,number,number]|null;
    depthNear:number|null;depthFar:number|null;sizeMm:[number,number,number]|null};
  camera:{fovDeg:number|null;azimuth:number|null;elevation:number|null;focusDepth:number|null;depthOfField:null};
  floor:{enabled:boolean;planeDepthAtHeart:number|null;targetSize:[number,number]|null;drawn:string[];screenBox:[number,number,number,number]|null};
  depthOrder:{room:null;floor:number|null;heart:number|null};
  light:ReadoutLight|null;
  anchors:ReadoutAnchorV2[];
  route:{screen:string|null;section:string|null;heartState:string|null;renderedState:string|null};
  scene:{pxPerMmAtHeart:number|null;drawn:number};
  tissue:{layers:string[];reason:LayerReason|null};
  grab:ReadoutGrab|null;
}
/** What the scene was asked: the screen, the section, the heart's state and the case, as it took them at its start and at each
 * scene event since. */
export interface Asked {screen:string|undefined;section:string|undefined;heartState:string|undefined;caseId:string|undefined}

type Deform=(p:Vector3,seconds:number,out:Vector3)=>Vector3;
/** The view's two measures of length live in view-scale.ts; the readout gives them on under the names it always had. */
export {pxPerMm,viewDepth};
export interface HeartSource {organ:Object3D;pointAtTime:Deform;describe():{restBpm?:number}}
export interface FloorSource {describe():{enabled:boolean;visible:boolean;planeY:number;target:number[];drawn:string[];planeCenter?:number[];widthMm?:number}}
export interface CoreSource {
  camera?:PerspectiveCamera;lastFrame?:number;lastWithin?:number;
  info?():{samples?:number;visitorTier?:string;fps?:number};
  setView?():{center:number[]};
}
/** Everything the readout is made from: the scene's own objects and its own variables. The heart's element is not among them:
 * no mark on the page can reach the readout. A source that is not given reads as nothing (null, false, empty, 0). */
export interface ReadoutSources {
  canvas:{width:number;height:number;getBoundingClientRect():{left:number;top:number;width:number;height:number}};
  core:CoreSource;
  heart():HeartSource|undefined;
  floor():FloorSource|undefined;
  quality():{pixelRatio:number|null;log:readonly ReadoutLogEntry[];minFps:number|null;stepBelowFps:number|null;callbacksLeftOut?:number;held?:boolean};
  frozen():boolean;
  fps:number;
  /** The envelope already worked out for the present view, or null. A read; it works nothing out. */
  envelope?():NdcBox|null;
  /** The anchor sites to report, when they are not to be read from config for the case the scene was asked. */
  sites?():readonly AnchorSite[];
  /** What the scene was asked (`Asked`). Never the element at the time of the read. */
  asked?():Asked;
  /** The scene's own word for what it draws. */
  renderedState?:string;
  /** frame.settled and frame.atRest, from the scene's own variables. */
  settled?():boolean;
  atRest?():boolean;
  /** The drawn event's atHome, from the scene's own turn and zoom. The readout does not carry it. */
  atHome?():boolean;
  /** Pictures drawn since the scene began. */
  drawn?():number;
  /** The layers the last picture carried (names in the kit's order, one space between; '' for none), and why none is drawn. */
  tissue?():{layers:string;reason:LayerReason|null};
  /** The pointer's light as it is applied now; null where the page has none. */
  light?():(Omit<ReadoutLight,'ring'>&{ring?:ReadoutRing|null})|null;
  /** The last taking of hold: the pair heart-drag.ts `grabRadius` returned for it, and which grab of the page it was (from 1); null for none.
   * `at`: the point of the tissue the hand met, mm of the room, as it stood when the hand took hold; null or left out where none was met. */
  grab?():{px:number;by:ReadoutGrab['by'];count:number;fromDeg:number;straight:boolean;at?:readonly number[]|null}|null;
}

const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
const deg=(r:number)=>r*180/Math.PI;
const shown=(o:Object3D|null)=>{for(;o;o=o.parent)if(!o.visible)return false;return true;};
/** The same test the floor's mirror pass uses to tell heart tissue from anything else parented to it. */
export const isHeartMesh=(o:Object3D):o is Mesh<BufferGeometry>=>(o as Mesh).isMesh===true&&
  o.userData.restSpace==='heart-local millimetres'&&typeof o.userData.layer==='string';

export function drawnHeartMeshes(organ:Object3D){
  const out:Mesh<BufferGeometry>[]=[];
  organ.traverse(o=>{if(isHeartMesh(o)&&shown(o)&&o.geometry?.getAttribute('position'))out.push(o);});
  return out;
}

export interface HeartMeasure {
  /** Normalised device coordinates, x right and y up. */
  ndc:{minX:number;minY:number;maxX:number;maxY:number}|null;
  /** Centre of the drawn heart's bounding box in the room, mm. */
  centre:Vector3|null;
  depth:number|null;
  /** The drawn vertex lowest on screen, in the room, mm. */
  lowest:Vector3|null;
  /** Deformed over rest length along the heart's own long axis. */
  scale:number|null;
  vertices:number;
  /** mm in front of the eye along its view axis: the nearest and the farthest drawn vertex, moved with the beat. */
  near:number|null;far:number|null;
  /** The box of the drawn vertices at rest, in the heart's own axes: its size along x, y and z, mm. */
  sizeMm:[number,number,number]|null;
}
/** Reads matrices as the last render left them. Updates none. */
export function measureHeart(meshes:readonly Mesh<BufferGeometry>[],deform:Deform,seconds:number,camera:PerspectiveCamera):HeartMeasure{
  const v=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;
  const rest=new Vector3(),moved=new Vector3(),world=new Vector3(),lowest=new Vector3();
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,vertices=0;
  const lo=new Vector3(Infinity,Infinity,Infinity),hi=new Vector3(-Infinity,-Infinity,-Infinity);
  let restLo=Infinity,restHi=-Infinity,movedLo=Infinity,movedHi=-Infinity,near=Infinity,far=-Infinity;
  const restMin=new Vector3(Infinity,Infinity,Infinity),restMax=new Vector3(-Infinity,-Infinity,-Infinity),e=camera.matrixWorldInverse.elements;
  for(const mesh of meshes){
    const position=mesh.geometry.getAttribute('position');
    for(let i=0;i<position.count;i++){
      rest.fromBufferAttribute(position,i);deform(rest,seconds,moved);
      restLo=Math.min(restLo,rest.y);restHi=Math.max(restHi,rest.y);movedLo=Math.min(movedLo,moved.y);movedHi=Math.max(movedHi,moved.y);
      restMin.min(rest);restMax.max(rest);
      world.copy(moved).applyMatrix4(mesh.matrixWorld);lo.min(world);hi.max(world);vertices++;
      const ahead=-(e[2]*world.x+e[6]*world.y+e[10]*world.z+e[14]);near=Math.min(near,ahead);far=Math.max(far,ahead);
      // Behind the eye a projection means nothing, and such a vertex is never drawn.
      const w=v[3]*world.x+v[7]*world.y+v[11]*world.z+v[15];
      if(!(w>0))continue;
      const x=(v[0]*world.x+v[4]*world.y+v[8]*world.z+v[12])/w,y=(v[1]*world.x+v[5]*world.y+v[9]*world.z+v[13])/w;
      minX=Math.min(minX,x);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);if(y<minY){minY=y;lowest.copy(world);}
    }
  }
  if(!vertices)return {ndc:null,centre:null,depth:null,lowest:null,scale:null,vertices:0,near:null,far:null,sizeMm:null};
  const centre=lo.clone().add(hi).multiplyScalar(.5),depth=viewDepth(centre,camera);
  return {ndc:[minX,maxX,minY,maxY].every(finite)?{minX,minY,maxX,maxY}:null,centre:[centre.x,centre.y,centre.z].every(finite)?centre:null,
    depth:finite(depth)?depth:null,lowest:finite(minY)&&[lowest.x,lowest.y,lowest.z].every(finite)?lowest:null,scale:restHi>restLo&&finite(movedHi-movedLo)?(movedHi-movedLo)/(restHi-restLo):null,vertices,
    near:finite(near)?near:null,far:finite(far)?far:null,
    sizeMm:[restMax.x-restMin.x,restMax.y-restMin.y,restMax.z-restMin.z].every(finite)?[restMax.x-restMin.x,restMax.y-restMin.y,restMax.z-restMin.z]:null};
}
/** Depth of the point where the ray from the camera through `through` meets the level plane at height `planeY`;
 * null when the ray runs level, or meets the plane behind the camera. */
export function planeDepthAlongRay(camera:PerspectiveCamera,through:Vector3,planeY:number){
  const e=camera.matrixWorld.elements,eye=new Vector3(e[12],e[13],e[14]),ray=through.clone().sub(eye),along=(planeY-eye.y)/ray.y;
  if(!finite(along)||!(along>0))return null;
  const depth=viewDepth(eye.addScaledVector(ray,along),camera);
  return finite(depth)&&depth>0?depth:null;
}
/** The six sides of the view, as tests of a point in clip space [x, y, z, w]: inside when the answer is 0 or more. */
const VIEW_SIDES:readonly ((c:readonly number[])=>number)[]=[c=>c[3]+c[2],c=>c[3]-c[2],c=>c[3]+c[0],c=>c[3]-c[0],c=>c[3]+c[1],c=>c[3]-c[1]];
/** The box, in CSS px of the page, of a level square of the room as the eye sees it: its outline cut to the view (the canvas, and
 * the nearest and farthest the eye draws), [left, top, right, bottom]. Null when none of it is in the view. What stands in front
 * of the square is not taken off. Reads matrices as the last render left them. */
export function levelSquareBox(camera:PerspectiveCamera,centre:readonly number[],widthMm:number,[l,top,w,h]:readonly [number,number,number,number]):[number,number,number,number]|null{
  if(centre.length!==3||!centre.every(finite)||!(widthMm>0))return null;
  const m=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements,half=widthMm/2;
  let shape:number[][]=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([sx,sz])=>{
    const x=centre[0]+sx*half,y=centre[1],z=centre[2]+sz*half;
    return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14],m[3]*x+m[7]*y+m[11]*z+m[15]];
  });
  for(const side of VIEW_SIDES){
    const cut:number[][]=[];
    for(let i=0;i<shape.length;i++){
      const a=shape[i],b=shape[(i+1)%shape.length],da=side(a),db=side(b);
      if(da>=0)cut.push(a);
      if((da>=0)!==(db>=0)){const t=da/(da-db);cut.push(a.map((v,k)=>v+(b[k]-v)*t));}
    }
    shape=cut;if(!shape.length)return null;
  }
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const c of shape){if(!(c[3]>0))continue;const x=c[0]/c[3],y=c[1]/c[3];minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
  const out:[number,number,number,number]=[l+(minX+1)/2*w,top+(1-maxY)/2*h,l+(maxX+1)/2*w,top+(1-minY)/2*h];
  return out.every(finite)?out:null;
}
export function cameraAngles(camera:PerspectiveCamera){
  const e=camera.matrixWorld.elements,fx=-e[8],fy=-e[9],fz=-e[10];
  return {azimuth:deg(Math.atan2(-fx,-fz)),elevation:deg(Math.asin(Math.max(-1,Math.min(1,-fy)))),forward:new Vector3(fx,fy,fz),
    position:new Vector3(e[12],e[13],e[14])};
}
const text=(value:string|undefined)=>typeof value==='string'?value:null;
type CssBox=[number,number,number,number];
function cssBox(canvas:ReadoutSources['canvas']):CssBox|null{
  const rect=canvas.getBoundingClientRect();
  return [rect.left,rect.top,rect.width,rect.height].every(finite)?[rect.left,rect.top,rect.width,rect.height]:null;
}
const toCss=(n:NdcBox,[l,top,w,h]:CssBox):[number,number,number,number]=>[l+(n.minX+1)/2*w,top+(1-n.maxY)/2*h,l+(n.maxX+1)/2*w,top+(1-n.minY)/2*h];

/** The three parts the drawn-frame event and the readout share. Each is one function, used by both. */
export function frameFacts(source:ReadoutSources){
  const index=finite(source.core.lastFrame)?source.core.lastFrame:null,within=finite(source.core.lastWithin)?source.core.lastWithin:0;
  return {index,frozen:source.frozen(),timeMs:index!==null&&source.fps>0?(index+within)*1000/source.fps:null};
}
export function envelopeFact(source:ReadoutSources,box?:CssBox|null){
  const ndc=source.envelope?.()??null;
  if(!ndc)return null;
  box??=cssBox(source.canvas);
  return box?toCss(ndc,box):null;
}
/** One entry for each site the case the scene was asked names in config (anchor-sites.ts; lead, 10:55 PM MT, 4 December 2026).
 * An empty list while config names none for it (lead, 3:58 PM MT: "report anchors as an empty list; do not invent points").
 * `cases` is config's `cases`; a test gives its own. */
export function anchorFacts(source:ReadoutSources,cases:unknown=config.cases,box?:CssBox|null):ReadoutAnchor[]{
  const sites=source.sites?.()??caseSites(cases,source.asked?.().caseId);
  if(!sites.length)return [];
  const heart=source.heart(),camera=source.core.camera,timeMs=frameFacts(source).timeMs;
  if(!heart||!camera||timeMs===null)return anchorsUnknown(sites);
  if(box===undefined)box=cssBox(source.canvas);
  return anchorsOf(sites,{organ:heart.organ,deform:heart.pointAtTime,camera,box,seconds:timeMs/1000,times:beatTimes(source.fps,heart.describe().restBpm??0).times});
}
/** Cheap: it reads no vertex. With sites, a few points of each are moved through one beat. */
export function drawnDetail(source:ReadoutSources,pictureMs:number|null=null):DrawnDetail{
  return {version:DRAWN_VERSION,frame:frameFacts(source),pictureMs:finite(pictureMs)?pictureMs:null,envelope:envelopeFact(source),
    anchors:anchorFacts(source).map(({id,screen,depth,facing,rest,travel,visibleThroughBeat})=>({id,screen,depth,facing,rest,travel,visibleThroughBeat})),atHome:source.atHome?.()===true};
}

/** The sites as version 2 says them. `visible` is null unless the read asks for it; then it is true for a site that faces the eye
 * with no drawn tissue of the heart nearer on the eye's line to it, at the time of the frame last drawn. */
function anchorsV2(source:ReadoutSources,box:CssBox|null,visible:boolean):ReadoutAnchorV2[]{
  const anchors=anchorFacts(source,undefined,box);
  if(!visible||!anchors.length)return anchors.map(anchor=>({...anchor,visible:null}));
  const heart=source.heart(),camera=source.core.camera,timeMs=frameFacts(source).timeMs;
  if(!heart||!camera||timeMs===null)return anchors.map(anchor=>({...anchor,visible:null}));
  const seen=sitesSeen(anchors,{organ:heart.organ,deform:heart.pointAtTime,camera,seconds:timeMs/1000},drawnHeartMeshes(heart.organ));
  return anchors.map((anchor,i)=>({...anchor,visible:seen[i]}));
}
/** Where a point of the room is drawn, viewport px, by the camera's two matrices as the last render left them (it updates none):
 * null for what is no point of three finite numbers, behind the eye, and with no camera or no canvas box. */
function pointDrawn(at:unknown,camera:PerspectiveCamera|undefined,box:CssBox|null):[number,number]|null{
  if(!camera||!box||!Array.isArray(at)||at.length!==3||!at.every(finite))return null;
  const m=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements,[x,y,z]=at as number[];
  const w=m[3]*x+m[7]*y+m[11]*z+m[15];
  if(!(w>0))return null;
  const out:[number,number]=[box[0]+((m[0]*x+m[4]*y+m[8]*z+m[12])/w+1)/2*box[2],box[1]+(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w)/2*box[3]];
  return finite(out[0])&&finite(out[1])?out:null;
}
/** The scene's last grab as a plain object of the readout's own; null for none, and for a pair that is no pair. `pointPx` is made
 * here, at the read, from the point the scene kept at the hold: only where the radius was the met tissue's own. */
function grabFact(source:ReadoutSources,box:CssBox|null):ReadoutGrab|null{
  const said=source.grab?.();
  if(!said||!finite(said.px)||!(said.px>0)||!GRAB_WORDS.includes(said.by)||!Number.isInteger(said.count)||said.count<1||!finite(said.fromDeg)||typeof said.straight!=='boolean')return null;
  return {radiusPx:said.px,by:said.by,count:said.count,fromDeg:said.fromDeg,straight:said.straight,pointPx:said.by==='tissue'?pointDrawn(said.at,source.core.camera,box):null};
}
export function readScene(source:ReadoutSources,options:ReadoutOptions={visible:false}):ReadoutV2{
  const {core,canvas}=source,camera=core.camera,info=core.info?.(),facts=frameFacts(source),index=facts.index;
  const box=cssBox(canvas);
  const quality=source.quality(),log=quality.log.map(entry=>({...entry}));
  const heart=source.heart(),asked=source.asked?.(),tissue=source.tissue?.(),light=source.light?.()??null,drawn=source.drawn?.()??0;
  const out:ReadoutV2={version:2,
    frame:{index,beatPhase:null,beatScale:null,frozen:facts.frozen,timeMs:facts.timeMs,settled:source.settled?.()===true,atRest:source.atRest?.()===true},
    canvas:{backing:finite(canvas.width)&&finite(canvas.height)?[canvas.width,canvas.height]:null,cssBox:box,pixelRatio:quality.pixelRatio},
    quality:{tier:info?.visitorTier??null,samples:info?.samples??null,fallbackStep:log.length,log,minFps:quality.minFps,stepBelowFps:quality.stepBelowFps,callbacksLeftOut:quality.callbacksLeftOut??0,held:quality.held===true},
    heart:{outline:null,centre:null,depth:null,envelope:envelopeFact(source,box),depthNear:null,depthFar:null,sizeMm:null},
    camera:{fovDeg:null,azimuth:null,elevation:null,focusDepth:null,depthOfField:null},
    floor:{enabled:false,planeDepthAtHeart:null,targetSize:null,drawn:[],screenBox:null},depthOrder:{room:null,floor:null,heart:null},
    light:light?{active:light.active,screen:light.screen?[light.screen[0],light.screen[1]]:null,onTissue:light.onTissue,nearestPanel:light.nearestPanel,othersDim:light.othersDim,
      ring:light.ring?{at:[light.ring.at[0],light.ring.at[1]],on:light.ring.on}:null}:null,
    anchors:anchorsV2(source,box,options.visible),
    route:{screen:text(asked?.screen),section:text(asked?.section),heartState:text(asked?.heartState),renderedState:text(source.renderedState)},
    scene:{pxPerMmAtHeart:null,drawn:Number.isInteger(drawn)&&drawn>0?drawn:0},
    tissue:{layers:tissue?.layers?tissue.layers.split(' '):[],reason:tissue?tissue.reason:null},
    grab:grabFact(source,box)};
  let lowest:Vector3|null=null;
  if(index!==null&&heart){
    const bpm=heart.describe().restBpm,count=info?.samples??1,t=(facts.timeMs??0)/1000;
    if(finite(bpm)){const cycles=t*bpm/60;out.frame.beatPhase=cycles-Math.floor(cycles);}
    if(camera&&count===1){
      const measured=measureHeart(drawnHeartMeshes(heart.organ),heart.pointAtTime,t,camera);lowest=measured.lowest;
      out.frame.beatScale=measured.scale;out.heart.depth=measured.depth;
      // Where heart.depth is null these three are null: one measure makes them all.
      if(measured.depth!==null){
        out.heart.depthNear=measured.near;out.heart.depthFar=measured.far;out.heart.sizeMm=measured.sizeMm;
        if(box)out.scene.pxPerMmAtHeart=pxPerMm(camera,measured.depth,box[3]);
      }
      if(measured.ndc&&box){
        out.heart.outline=toCss(measured.ndc,box);
        out.heart.centre=[(out.heart.outline[0]+out.heart.outline[2])/2,(out.heart.outline[1]+out.heart.outline[3])/2];
      }
    }
  }
  if(camera){
    const a=cameraAngles(camera),aim=core.setView?.().center;
    out.camera={fovDeg:camera.fov,azimuth:a.azimuth,elevation:a.elevation,
      focusDepth:aim&&aim.length===3&&aim.every(finite)?viewDepth(new Vector3(aim[0],aim[1],aim[2]),camera):null,depthOfField:null};
  }
  // The floor: only what its pass did for the last drawn frame. A pass that did not run reports nothing drawn.
  const floor=source.floor()?.describe();
  if(floor?.enabled&&floor.visible){
    const size=floor.target,under=camera&&lowest&&finite(floor.planeY)?planeDepthAlongRay(camera,lowest,floor.planeY):null;
    out.floor={enabled:true,planeDepthAtHeart:under,
      targetSize:size.length===2&&size.every(finite)?[size[0],size[1]]:null,drawn:[...floor.drawn],
      screenBox:camera&&box&&floor.planeCenter&&finite(floor.widthMm)?levelSquareBox(camera,floor.planeCenter,floor.widthMm,box):null};
    out.depthOrder.floor=out.floor.planeDepthAtHeart;
  }
  out.depthOrder.heart=camera&&lowest?viewDepth(lowest,camera):null;
  return out;
}
