# The heart's hairline labels

One flat layer over the heart's stage: at most `layout.hairlines.max` labels, each a dot on the tissue, a hairline
`layout.hairlines.widthPx` wide and its words. `solver.ts` places them; `index.tsx` draws them from the scene's own
drawn event. Every number is read from `config/showcase.json` by name.

## Spots

A label that shows only when asked for has a spot: a round target `layout.minTouchPx` wide on its dot. A click, a tap,
Enter or Space selects it. A press opens nothing; the label opens at the release, after a press the scene says ended
"lifted".

### Crowded spots

Where two spots stand nearer than a fingertip is wide, a press or a pointer goes to the spot whose centre is nearest
(`target.ts`). Each target is cut to the share nearer its own centre than any other spot's. No spot is left to the
keyboard alone, and the order in config decides nothing, with one exception:

- On the line exactly midway between two centres the point is in both targets, and the later spot in the page (the
  later in config) takes the press. `target.test.ts` holds this.

### The keyboard's outline

The outline of a focused spot is the room's own rule for every button (`src/ui/room.module.css`); this folder's
stylesheet gives a spot none. A cut target cuts its outline with it, so a cut spot focused by key draws its outline
whole on a piece of its own, which copies the spot's computed outline and takes no pointer.

### Walls

No label, line or spot stands under a wall, and a pointer over a wall rests on no spot; a modal dialog (`MODAL`) is a wall for the pointer alone. Which marked elements
(`data-layout-role`) are walls is in `surfaces.ts`, in two lists: the walls (the glass roles, read from
`src/core/pointer-light.ts`, and chrome, chip, card and notice) and the not-walls (the stage, where the labels stand).
No role is a wall or a hole by default: `surfaces.test.ts` fails when a role the layout marks is in neither list or in
both. `smoke-surface.mjs` runs the layer in a page with the marked stage present.

### Words and lines around a spot

Rulings of the lead, 5 December 2026. The solver (`solver.ts`) holds them; `audit` in the same file names each one
that an answer breaks, and the tests judge the search by the audit.

- (i) A spot's own words stand no nearer to it than half the least touch size: the reach of a finger whose middle is
  on the spot. The spot's whole travel through the beat counts (the nearest of its places). The size is config's
  `layout.minTouchPx`; `frame.ts` gives the solver half of it by name and the solver holds no number of its own.
- (ii) Every label's words and line keep the same distance from every OTHER spot, asked for or not. A line starts on
  its own dot, so where two spots stand nearer to each other than that distance the line keeps as far from the other
  spot as its own dot is: it leaves its dot away from the other spot. PROVISIONAL; `smoke-sites.mjs` prints every such
  pair by screen and size with its distance.
- (iii) At a touch size no words stand below the heart while a slot on another rail is free: below is the rail of last
  resort. A touch size is a coarse first pointer, or a window narrower than `layout.breakpoints.medium`; either one
  (`touchSize` in `frame.ts`). The layer asks the browser both: the pointer, and the window by the layout's own
  question for that breakpoint (`mediumQuery`), never by its own width, which a scrollbar makes narrower than the window.
- A label shown from the load has no spot, so (i) asks nothing of it; (ii) and (iii) hold for it as for any label.
- A panel row's line to its source is not a label's line and these rules do not move it.
  Whether row lines are drawn at all (none below the medium breakpoint) is asked by the same `mediumQuery`, not by the
  layer's width (`sourceLines`, `Scene.mediumOrWider`).

## Sites that are seen

A label, a row's line and a spot go to a site only while the site is seen (`seen` in `frame.ts`), asked of each frame
alone. The scene's word for it is `visibleThroughBeat` on each anchor of the drawn event: true only if the site faces
the eye now and at every frame of the beat, for the picture's eye; false when not. It says nothing of tissue in front.
The layer reads the word when it is true or false; where it is null or absent, `facing` stands in.

A label on a site that is not seen leaves with one reason (`HiddenReason` in `solver.ts`): `turned-away`. It means: the
site does not face the eye at every frame of the beat. The site may face at the moment and be turned away at another
frame of the same beat; that is `turned-away` too (lead, 5 December 2026: the layer is told nothing of tissue, so it
names none). A selected label keeps its selection and comes back when its site is seen again. No reason is shown or
spoken to a visitor: the reasons are read by the layer's own code and by its smokes.

A named limit: the solver keeps a line clear of other labels' dots, of surfaces and of rows' lines, not of bare sites.
A site with no label and no row's line paints nothing of this layer's, so a line may pass over its place.

## The layer's word

The layer's own element (`data-hairline-layer`) carries `data-hairlines`, always, with one of three words (`word.ts`;
ordered by the lead, 5 December 2026). It is never taken off, and no other element carries it. A reader that must not
begin while parts are still put in (the layout judge, the film's capture) waits for `held` or `none`.

How it is read (the lead, 9:10 AM MT, 5 December 2026): a reader begins only when the scene's `frame.settled` and
`frame.atRest` are true and the word is `held` or `none`, and looks again when its reading ends; if the word has gone
to `pending` in between, that reading is void.

- `none`: this screen owes nothing at rest and nothing of the layer is in the page. Where there is no scene, nothing
  is owed, whatever the screen would show: the heart's element is not in the page, or it has said that it could not
  start (WebGL refused).
- `pending`: something is owed and does not all stand. No picture with an envelope has been laid out for the screen now
  shown (none has come yet, or the last picture came without one); or a part is drawing or returning, the fade
  included; or the dot that answers a press is still changing; or a pointer rests on a spot and that rest will bring
  its label (lead, 5 December 2026: a label yet to arrive is not at rest).
- `held`: a picture with an envelope has been laid out, every part that picture's layout gives is in the page, and
  nothing of the layer is drawing or returning. It stays `held` while the dots' ends follow the tissue on a playing
  page: following is not drawing.

Owed at rest: a label the screen shows at load, a selected label, and, at medium and wider, a panel row's line. A label
opened by a press or a rest makes the word `pending` from the press, or from the pointer's coming to the spot, and
`held` when it stands; let go, `pending` while it draws back. A rest on the spot of a label that is open by choice
brings nothing and is not counted; on a page held for study a rest counts at once, in the picture that finds it.

The markup says `pending` before the layer has read anything, and React writes the word once only. The layer writes it
as the last thing it does with each picture, at a change of screen, at a press and its end, and at a click that opens
or lets go. It says `pending` at once, before the picture it asks for, when a pointer comes to a spot or leaves one,
when the pointer goes out of the page, and at Escape, wherever there is a scene to ask: on a page held for study too
(lead, 5 December 2026: one rule). The scene draws no picture for the asking on a page held for study, so there the
word stays `pending` until a picture comes for another reason.

On a page held for study a label whose place changes (the window is resized) is at its new place on the picture that
names it and the word stays `held` (lead, 5 December 2026): no picture follows by itself there, and a label that left
first would wait for one. Everywhere else a label leaves its old place before it arrives at the new one.

A pane that scrolls moves a row and brings no picture on a page whose wave is held, so the layer asks for one at a
scroll, where a row names a site and the band draws rows' lines: one asking until that picture has come, however many
scroll events come before it (lead, 5 December 2026). The word is `pending` from that asking until the picture has
come, and then the picture's layout says it; a scroll that asks for nothing does not change the word. A NAMED LIMIT: on
a page held for study the scene draws no picture for the asking, so there a row's line does not follow a scroll, and
the word stays `pending` after it, until a picture comes for another reason.

The page has no word of its own for a scene that could not start. `failed` of `src/bootstrap.ts` makes the heart's
element a status (`role="status"`) with the words that say so; the layer reads that role and watches it, and
`index.test.tsx` fails if that file stops writing it. PROVISIONAL (lead, 5 December 2026): the reading of `role="status"`
stands only until the heart's element carries a named mark for a scene that could not start; that mark is owed by the
lead, is not this folder's to add, and the layer reads it instead from the day it exists.

What the word does NOT say:

- That nothing moves. On a moving page the dot's end of every line, and every dot, follows the tissue on each picture
  while the word is `held`. Only a page held for study is still.
- That every label owed is shown. A label whose site is not seen, or that the solver gives no place, is not in the
  page, and the word is `held`: nothing more will come by itself.
- That it will last. A later picture without an envelope takes every part out and the word goes back to `pending`.
- That a pointer is nowhere near. A pointer that stands on no spot, or on the spot of a label open by choice, changes
  nothing and the word stays.
- Anything of the scene. The scene's own mark (the heart ready, `frame.settled`) does not wait for the word: it comes
  with the first picture that carries the view's envelope, and the layer puts its parts in after that.

## Smokes

`node src/app/hairlines/<smoke>.mjs <new folder outside the repo>`. Each says at its head what it reads and what in it
is FIXTURE or SURVEY COPY. None is the judge (`tools/layoutcheck`), and none is product evidence where it says so.

A smoke that builds for itself builds through the one helper every smoke under `src` uses, `buildInto` of
`src/app/smoke-build.mjs`: the build's real steps, read by name from the `build` line of `package.json`, into its run
folder. A step the helper does not know, or a step that fails, stops the smoke before a page is opened; past the build
the smoke prints the build line with exit 0. `src/app/smoke-build.test.ts` holds every smoke under `src` to that.
`smoke.mjs`, `smoke-real.mjs` and `smoke-box.mjs` read the `dist` that `npm run build` wrote.

`smoke-mark.mjs` reads, on a held page and on a moving one, how long after the judge's mark (the heart ready) the first label is placed.
The layer places nothing before a drawn event carries an envelope, so a page read at the mark may hold no label: a
reader waits for the layer's word, `held` or `none`, not for the mark. Its
places are stand-ins; only its times are a reading.

`smoke-word.mjs` reads the layer's word in the built page (after `npm run build`) at the four sizes, on a screen with
labels at rest and one with none, moving and held, plain and with less motion: after every picture the word against the
envelope and the parts' states, and between pictures every part put in, taken out or changed while the word said
`held` or `none`. It also opens the screen with labels in a browser that refuses WebGL, where the word must be `none`, and counts the
elements that carry the word after every picture: one. It makes nothing up. It does not open a label by a press: the
product has no spot of its own yet.
No smoke removes anything.
