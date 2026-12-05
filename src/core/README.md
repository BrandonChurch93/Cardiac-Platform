# The scene: what it says on the heart's element

The scene (`visitor-runtime.ts`) draws the heart into `#priorbeat-heart` and writes a few attributes on that element for
instruments. Nothing in the product's interface is meant to read them, and the scene never reads its own back: each is written
from the scene's own state.

## `data-heart-ready`

`"true"` while nothing that the page owes is still to come; not there otherwise. It is taken off in the same call in which the
scene receives an ask that puts something on the way (a new screen, a switch, a card's picture), and comes back when that has
arrived.

- On every page it waits for the heart's first picture and for the cards' picture (the small hearts in the case cards), where
  cards are on the page.
- On a held page (`?studyFrame=N`) it waits for the tissue's layers as well.
- On a moving page it does not wait for the layers. KNOWN LIMIT: an instrument on a moving page reads a heart whose layers may
  not be drawn yet (measured 2.6 to 3.9 s after the mark, software GL).
- It speaks for the publication of the cards' picture, not for the loading of the card's own `img`.
- KNOWN LIMIT: where a card is on the page before the heart, the first picture writes the mark and the cards' ask takes it off
  in a microtask of the same task. No task, animation callback, paint or reader from outside the page comes between; a
  MutationObserver inside the page can read `"true"` there.

## `data-heart-waits`

What the element waits for while `data-heart-ready` is off, so that a reader that times out can print the cause. It is there
only while the mark is off. Words of a closed list, one space between, in this order (`ready-waits.ts`):

1. `picture`: the heart's first picture is not drawn yet.
2. `cards`: the cards' picture is owed: it has been asked for and its answer has not been seen at an animation callback.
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

## The quality levels: what is not built

kit/02-SUBJECT.md line 90 names the quality levels of `perf.tiers`. Today's fallback is not the kit's levels. The scene sets one
level, `balanced`, once when it starts (`visitor-runtime.ts`, `core.setTier`), and never changes it. When the frame rate falls the
fallback (`rate-fallback.ts`) lowers the pixel ratio and then the size of the floor's reflection, step by step; it does not step
through the levels. The readout says so: `quality.tier` does not change, and `quality.log` lists the steps taken.
