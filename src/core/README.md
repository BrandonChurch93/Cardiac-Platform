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
