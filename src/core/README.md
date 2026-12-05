# The scene: what it says on the heart's element

The scene (`visitor-runtime.ts`) draws the heart into `#priorbeat-heart` and writes a few attributes on that element for
instruments. Nothing in the product's interface is meant to read them, and the scene never reads its own back: each is written
from the scene's own state.

## `data-heart-ready`

`"true"` while nothing that the page owes is still to come; not there otherwise.

THE RULE (lead, 4:32 AM MT, 5 December 2026): the mark speaks for what is asked. It comes down only when what is asked changes
(the screen, the state, a switch, the case), by whoever's hand: the visitor's, a step of the guide's, the film's. While what is
asked stands, it goes up once. It is taken off in the same call in which the scene receives the ask, and comes back when what
that ask put on the way has arrived. On a first load it goes up once: it does not stand while the page owes a thing it can know
it will owe.

- On every page it waits for the heart's first picture.
- Where case cards are on the page it waits for what they are owed (`case-atlas-words.ts`): the cards' picture (the small heart
  in each card), published or given up; and then every card's word that its own `img` has loaded or failed. It waits for as
  many words as imgs are put in. A card that leaves takes its claim with it. It is written at the first animation callback at
  which nothing is owed, never in the call that brings the last word.
- An `img` that is complete already when it is put in has answered at once: loaded if it has a natural width, failed if not.
- Between the picture's handing out and the imgs' being put in, the mark does not go up: a card that watches and has been
  handed the picture owes its imgs' claims until the first one comes. KNOWN LIMIT: a watcher that is handed the picture and
  never puts an img in holds the mark off, with `data-heart-waits="cards"`, for as long as it watches. The rail as written
  cannot do so: a rail that watches has at least one card, and every card with a picture puts an img in
  (`src/app/CaseRail.tsx` lines 22, 23, 44 and 15).
- An `img` that fails is its card's word: the mark goes up, and the element says `data-cards-fault` (below).
- A card that stood on the page before the heart is owed from the heart's first picture: the mark is not written there and
  taken off again, as it was before.
- A visitor who comes back to the cards, the picture already made: the page builds the cards and then says the screen. An
  img that has not answered by then takes the mark off from that call until it has. In the built page every img is complete
  already at that call (measured at d91fe98, software GL, the four sizes: 8 of 8 complete, each with a natural width), so each
  has answered at its claim and the mark stands through the coming back. Coming back need not take the mark down when nothing
  is owed (lead, 5:23 AM MT).
- WHAT THE MARK DOES NOT SAY: that the scene has drawn a new picture since a change of screen. By source
  (`visitor-runtime.ts`, `sayReady`, lines 206 to 215): it waits for the picture only until the heart's first one (`pictured`,
  never set back), for the cards while they are owed, and for the layers on a held page alone. The call that hears an ask
  (`beat`, lines 431 to 439) places the heart and the floor for the new screen and asks the layers; on a moving page with no
  card owed it takes nothing off, and the mark stands over a picture drawn for the screen before. Measured at d91fe98: the mark
  stood through 36 comings back.
- ASSUMPTION, React's refs: the mark leans on React attaching all the refs of one commit in one synchronous run. Every card's
  `img` makes its claim in its ref (`src/app/CaseRail.tsx` line 15), and after the picture is handed out the words stop
  waiting for claims still to come at the first claim (`case-atlas-words.ts`, `toCome`). Were React to attach the refs of one
  commit over more than one task, an animation callback could fall between two cards' claims and the mark go up with a card's
  img not yet counted. Held by construction and STATED for React's half; no test of this repo shows it.
- On a held page (`?studyFrame=N`) it waits for the tissue's layers as well.
- On a moving page it does not wait for the layers. KNOWN LIMIT: an instrument on a moving page reads a heart whose layers may
  not be drawn yet (measured 2.6 to 3.9 s after the mark, software GL).
- A CARD THAT COMES AFTER THE MARK, WITH NOTHING ASKED ANEW. The paths of the product that put a card in with no new ask, by
  source at 56343de:
  1. The Upcoming and Finished buttons of the cases page (`src/app/Workspace.tsx` lines 61 and 62): Finished takes the rail
     with the pictures away, Upcoming builds it again. No `priorbeat:scene` is said.
  2. A window made narrower or wider across the phone's width: the cases are built again in the other room
     (`src/app/Workspace.tsx` lines 111 and 158). No `priorbeat:scene` is said.
  3. The first coming to the cases page from another screen, the picture not yet made: the ask is said first, in the root's
     layout effect (`src/app/entry.tsx` line 105), and the rail begins to watch after it, in React's own effect of
     `useSyncExternalStore`.

  What the mark does (lead, 5:53 AM MT, 5 December 2026: "the mark then comes down with no press and goes up when the imgs are
  complete: ruled so, that is the truth of the mark"). Each is held by a test that states it (`ready-cards-run.test.ts`).
  - THE PICTURE ALREADY MADE (paths 1 and 2). Every img that is put in makes its claim, and a claim that is owed its img's
    word tells the scene in its own call (`case-atlas-words.ts`, `whenCardClaims`): the mark comes down inside the page's
    commit and goes up at the animation callback after every word. An img that is complete at its claim owes nothing and
    tells nobody, and the mark is not touched.
    AS MEASURED in the built page at 0c9990c (Chromium, software GL, the four sizes, moving and held). On both paths every
    late img read complete with its natural width at its claim: the browser holds the picture already. The mark stood, and it
    was true. The img's load event still came 4.8 to 742 ms after the img was put in: that event is not the img's being
    complete, and the limit named here before (measured at d91fe98) took the one for the other. With an instrument handing
    the page an address that no img can load, the late imgs were not complete at their claims: the mark came down 1.6 to 3.0
    ms after the click on path 1, before the click's last listener had run, and 2.7 to 12.6 ms after the window's resize
    event on path 2; it went up once, after the imgs' words. No message went to the scene's controls, and the wave's time
    kept its lead on the page's clock to 0.00 ms.
    THE RESIDUE (lead, 6:20 AM MT: "named, not a stop"). A beat line that mounts while the mark is down says its place once
    more at the first picture after (`src/app/beat.ts` line 63, `src/app/Wave.tsx` line 57), and the scene's clock starts at
    the animation callback after a place is said: the beat stands at that place for one callback more. So a visitor who
    leaves the cases page while the mark is down for a late img sees one more callback at the same place on the next screen,
    as a visitor does who leaves while the first imgs load.
  - KNOWN LIMIT, THE PICTURE NOT YET MADE (path 3; paths 1 and 2 in the first seconds of the page). The store's ask for the
    picture takes the mark off, with no act of the visitor's, until the picture is published and every img has answered. As
    measured in the built page at d91fe98 on path 3: 3.8 to 5.8 ms after the call that says the screen had ended, inside one
    animation frame; the mark went up once after the imgs' loads.
  THE RULE FOR A READER: after a change of screen or a press, wait two animation frames before trusting the mark.

## `data-cards-fault`

`"image-failed"` while a card that stands on the page has an `img` that failed to load; not there otherwise. Written by the
scene at an animation callback, from the count in `case-atlas-words.ts`; it does not hold the mark, and nothing is said on the
screen. The name is provisional.

## `data-heart-waits`

What the element waits for while `data-heart-ready` is off, so that a reader that times out can print the cause. It is there
only while the mark is off. Words of a closed list, one space between, in this order (`ready-waits.ts`):

1. `picture`: the heart's first picture is not drawn yet.
2. `cards`: the cards are owed something: their picture, not yet published, or the word of an `img` that is put in and has
   neither loaded nor failed.
3. at most one code of the layers' list below, on a held page only: a WAITING code, which passes by itself, or a FAULT code,
   which stays for good.

## Why no layer is drawn: the closed list and its three classes

`tissue-reasons.ts`. Every code is of exactly one class.

| Class | Code | Meaning |
| --- | --- | --- |
| WAITING | `loading` | The map or the places are on their way. |
| WAITING | `not-drawn-yet` | A layer can be drawn and its picture is owed. |
| ABSENT | `not-asked` | The state on the screen asks no layer, or its switch is off. |
| ABSENT | `no-wall` | The engine holds no wall for the case the heart carries. Provisional (lead, 3:18 AM MT, 5 December 2026). |
| FAULT | `map-failed` | The map's download failed. |
| FAULT | `worker-failed` | The worker could not start, or failed. |
| FAULT | `no-mesh` | The heart has no mesh of the kind the registration takes. |
| FAULT | `no-registration` | The registration does not answer for this mesh. |
| FAULT | `no-term` | The term is not in the muscle's program. |
| FAULT | `no-heart` | A layer is asked and no heart has been made. |
| FAULT | `no-case` | The state asks a layer and the page gave the heart no case. |

On a held page WAITING holds the mark, ABSENT owes nothing and the mark comes, and a FAULT never says ready: the element carries
the code in `data-heart-waits`. A capture stops on a fault; it does not take a bare heart. On a moving page a fault does not hold
the mark.

## `data-tissue-fault`

The FAULT code, while a layer is asked and cannot be drawn; not there otherwise. On a moving page and a held one alike
(`data-heart-waits` is as it was). The name is provisional (lead, 3:37 AM MT, 5 December 2026). The readout says the same code in
`tissue.reason`.

KNOWN LIMIT: on a moving page a fault tells the visitor nothing. The heart is drawn plain, `data-heart-ready` stays `"true"`, and
the only word of the fault is this attribute and the readout; the words on the screen are the interface's and are not built.

## `data-tissue-layers`

The layers the last picture carried, written when that picture is drawn; empty when it carried none.

WHERE A LAYER IS DRAWN (lead, 4:54 AM MT, 5 December 2026; `tissue-place.ts`). A layer of the patch (scar, channels) is drawn
only where the tissue has a place. Its strength at a place is what the chart holds there, risen from the layer's own edge over
`edgeMm` by the curve its `edgeCurve` names (lead, 5:23 AM MT), times the patch's fade. The fade is nought at a cell with no place and full at `patchFadeMm` or more of straight
distance on the chart from the nearest cell with no place, whether that cell lies at the patch's edge or inside the patch;
beyond the chart no cell has a place. The curve between is the one config names (`look.layers.patchFadeCurve`). The names
known for each of the three curves are `"smoothstep"` and `"linear"`; with a name that is not known, or none, for any of them,
no layer is drawn and the reason is `no-term`. All three are PROVISIONAL until the look sample. The cells with no place
are one list for the scene and the surveyor's instrument: `src/core/placed-cells.json`, read in `tissue-cells.ts` alone.

KNOWN LIMIT of this way. The fade is worked at the mesh's points and read between them. Where the registration refuses a point
nothing is drawn at it, pockets inside the patch included, though the cells under it may have a place; on a face with a
refused corner the paint falls toward nought at that corner, over the face's own width and not over `patchFadeMm`. Not mended.

## `data-surface-detail`

How much of the surface's detail the picture carries; not there before the first picture. Three words, whose one source is
`surface-detail.ts`: `light`, `full`, `detail-unconfirmed`.

- The scene writes `full` at the first picture of a heart that was made whole, which is every page opened by its address, and
  takes the attribute off when it ends.
- On the site's opening the heart is made light and the opening (`first-heart.ts`) writes the three words itself; the scene
  writes nothing there.
- A held page is settled when this reads `full` and a drawn event has carried an envelope for the present view.

## The readout: `priorbeatReadout()`, version 2

`document.getElementById('priorbeat-heart').priorbeatReadout()` returns a fresh plain object that describes the picture drawn
last. The contract, key by key, is the header of `scene-readout.ts`. Nothing in the product reads it. Nothing in it is made from
a mark on the page: the heart's element is not among its sources, and an attribute written by hand changes nothing it says.

Its argument is one object whose keys are a closed list. A key that is not on the list throws a `TypeError`.

| Key | Value | What it asks |
| --- | --- | --- |
| `visible` | `true` | `anchors[].visible` is worked out for this read: every drawn triangle of the heart is moved with the beat and tried against the line from the eye to each site. Without it `visible` is `null`. |

Version 2 adds to version 1: `frame.settled`, `frame.atRest`, `heart.depthNear`, `heart.depthFar`, `heart.sizeMm`,
`camera.depthOfField` (null: the scene has no such pass), `scene.pxPerMmAtHeart`, `scene.drawn`, `floor.screenBox`,
`anchors[].visible`, `tissue.layers`, `tissue.reason`; `light` is filled where the page has a pointer light; `route` is the
scene's own record of what it was asked, taken at its start and at each `priorbeat:scene` event.
Added since without a change of version (a key added that changes no other): `quality.held` and `grab`.

WHAT `frame.settled` DOES NOT SAY (lead, 9:01 AM MT, 5 December 2026). `frame.settled` and `frame.atRest` say only the scene.
Neither says anything of the page's labels or of anything else outside the scene: what the page puts in on receiving the drawn
event that carried the envelope comes after `frame.settled` turns true. A page is at rest for a reader only when one reading
finds `frame.settled` true, `frame.atRest` true and the label layer's own word (`data-hairlines`, the label builder's) `held` or
`none`.

## The drawn event: `priorbeat:drawn`, version 1

Sent on the heart's element after every picture, in the call that drew it. The contract, key by key, is the header of
`DrawnDetail` in `scene-readout.ts`. Its keys: `version`, `frame` (`index`, `frozen`, `timeMs`), `pictureMs`, `envelope`,
`anchors`, `atHome`.

- `atHome` (true or false, never left out): home is the screen's own resting view, the view a visitor who has touched nothing
  is shown. The key speaks only of the visitor's turn and size: true when the heart is turned as that view has it (the front;
  whole rounds from it are the same view) and is as large as that view draws it; false otherwise. It is of the picture the
  event reports: false on every picture of a coast and of a way back, true on the picture that arrives. It is not in the
  readout.
- The guide's aim (`src/app/guideAim.ts`) turns nothing and the scene does not listen for it: under a guide the key reads the
  same, and a reset returns to the same home.
- THE VERSION'S RULE: the version rises when a key is taken away, renamed, or changes its type, its meaning or its moment. A
  key added that changes no other key leaves it. `atHome` was added so, and the version stays 1. `scene-readout.test.ts` pins
  the list of version 1's keys.

## The quality levels: what is not built

kit/02-SUBJECT.md line 90 names the quality levels of `perf.tiers`. Today's fallback is not the kit's levels. The scene sets one
level, `balanced`, once when it starts (`visitor-runtime.ts`, `core.setTier`), and never changes it. When the frame rate falls the
fallback (`rate-fallback.ts`) lowers the pixel ratio and then the size of the floor's reflection, step by step; it does not step
through the levels. The readout says so: `quality.tier` does not change, and `quality.log` lists the steps taken.

A STEP IS NOT A NEW VIEW (lead, 8:36 AM MT, 5 December 2026). The camera's proportion on a visitor's page is the proportion of
the host's box in CSS px, not that of the picture's px. The px are whole numbers, so after a step theirs is the box's only where
the box divides evenly. `SceneCore.size` takes the proportion as an optional fourth argument and `SceneCore.draw` keeps it
through its samples (three.js would set the px' own there); the visitor's sizing gives the box's, and gives it again when the
stage is put back after the cards' picture. So a step changes the picture's px and nothing of
the view: the envelope of the present view stays the one already worked out, `frame.settled` does not drop, and the drawn events
after the step carry that envelope. A box of whole px at device ratio 1 gets the same proportion as before, to the bit. A box
with a fraction of a px now gets its own proportion and no longer that of its rounded px. The film and the capture pages call
`SceneCore.size` without the argument and are as they were.

## The level by address: `?tier=`

Lead, 8:06 AM MT, 5 December 2026. kit/05-ARCHITECTURE.md line 85 lists "the level" in what the screen is a function of and
says "State enters by address". On a visitor's page the address's word for the level is `tier`, read once as the scene is made,
where `studyFrame` is read (`LEVEL_WORD` and `LEVEL` in `src/core/visitor-runtime.ts`). It is taken only where its value is the
name of the level the page runs, which is `balanced` today. Any other value is no word, and the page is as with none.

Where it is taken the level is the address's and the frame-rate fallback takes no step on that page: the canvas keeps its size
however slow the machine. The page moves as ever. The readout says it: `quality.held` is true, `quality.log` stays empty and
`quality.fallbackStep` stays 0. A page without the word is unchanged.

NAMED LIMIT. A visitor's page runs one level. The other names in `perf.tiers` (`low`, `high`, `ultra`) are not yet taken by
address there: `?tier=low` is no word, and the page runs `balanced` with its fallback.

## The hand's drag

kit/02-SUBJECT.md line 50: "A dragged heart follows the hand one to one and keeps its speed when let go, then coasts and
settles." The rule is `takeHold` in `src/core/heart-drag.ts` (THE LONG DRAG, below): the point under the hand stays under it. At
the turn's line it turns the near face 1 over a radius in CSS px for one CSS px of hand, signed with the hand, which is the pure
function `dragTurnPerPx`. The scene turns the eye and not the heart, so its angle goes the other way (`eyeTurnPerPx`).

The radius is found once, as the hand takes hold, and kept for that drag (`grabRadius`): the level distance from the turn's
upright line of the tissue under the hand's own place, in px of the page at that depth. The same holds for a turn that begins on
a label spot, which is found as the press becomes a turn, where the press left its slop, at the height the press began at.

THE STAND-IN. Where the hand meets no tissue, or meets it on the line or behind it, the radius is half the width of a
box about the heart as drawn. Which box (lead, 8:54 AM MT, 5 December 2026: "What serves at the press: the present view's box;
else the last box the scene held, if the layers are the same; else one measure, as today."):

- `envelope`: the box the scene holds for the present view, the one the readout states as `heart.envelope`. It holds the heart
  through its whole beat, so it is as wide as the outline at its widest moment and never narrower than the outline now.
- `envelope-kept`: where the present view has no box yet (a view just turned to or zoomed to, its box still being worked), the
  last box the scene held, if the meshes drawn are the same ones. It is the box of that other view: of another turn, another
  zoom or another beat.
- `outline`: where the scene holds neither (before a page's first envelope; after a change of the layers), one measure of the
  heart's outline, made at the press. It walks every vertex of the heart and is the only one of these that costs the press time.
- `canvas`: with no heart to measure, half the canvas's width.

The first two are reads of what the scene has already worked out. A box of no width, or of no number, is no box.

WHAT THE PAGE SAYS OF IT. The readout's `grab` (top level, last key; lead, 8:36 AM MT, 5 December 2026) is null until a hand has
taken hold on this page; then it states, for the last taking of hold, `radiusPx` (the radius that served, CSS px), `by` (where it
was read from: `tissue`, `envelope`, `envelope-kept`, `outline` or `canvas`; the list is closed) and `count` (which grab of this
page it was, counted from 1). The pair is the one `grabRadius` returned for that grab, unaltered. A reading takes the radius from
there and does not work it back from the turn it is judging; it reads `count` before and after its own gesture to know the grab
is its own. Two more keys (lead, 2:38 PM MT, 5 December 2026): `fromDeg`, how far round from face-on the hand took hold, in
degrees, to the eye's right the greater; and `straight`, true where the hand stood past the limit at the drag's last move (at the
taking of hold, if it has not moved). The arrow keys, the reset and two fingers' zoom write nothing to it.

THE BOUND. The radius is never less than the stand-in. Where the tissue met stands close to the turn's line (a great vessel at
the top, the tip at the bottom) its own radius is small, and a small move of the hand would swing the whole heart: the heart
outrunning the hand, not following it. There the stand-in is the radius, and `grabRadius` answers with the stand-in's own word
(`envelope`, `envelope-kept`, `outline` or `canvas`); it says `tissue` only where the tissue's own radius is the one given. The
bound's figure is the stand-in's, so it moved with the stand-in: half the envelope's width where it was half the outline's.
PROVISIONAL until the look sample on a real device, the bound and its figure alike.

THE LONG DRAG (lead, 1:44 PM MT, 5 December 2026: "Whole or not at all: the arc, the hand's own place and the eye's depth
together."). A point on a turning face moves across by the sine of its turn, so under a turn that is straight in the hand's px
the point that was met falls behind the hand. `takeHold` keeps it under the hand instead. The point goes round the turn's line
on a level circle; where it stands across the view, for its angle round from face-on, is the picture's own projection written
out along that circle (the lens, the eye's lift and distance, and the picture's middle wherever the view has put it), and that is
solved for the angle in one step for the hand's place. The circle is the met tissue's own where `by` is `tissue`; otherwise the
stand-in's, level with the centre, of the radius given, and the place on it that stands under the hand.

AT THE RIM. Near the rim of its circle a point crosses the view more and more slowly, and to keep it under the hand the heart
would have to turn without end. Within `ARC_LIMIT_DEG` (48 degrees) of face-on, either way, the point follows the hand; past it
the turn goes on straight at the rate it had at the limit, one unbroken line from far left to far right. A hand that takes hold
past the limit turns straight from the start. The number is PROVISIONAL until the look sample on a real device.

WHAT IS NOT IN IT. The hold is taken once: a zoom or a beat during the drag does not move the circle it was taken on. A finger
drawn down the heart still does nothing (no tilt).

The arrow keys on the heart are as they were: a fixed step, the right arrow turning the eye right.
