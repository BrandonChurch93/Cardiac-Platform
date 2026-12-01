# Cardiac Platform - Concept - Draft 1

December 1, 2026, 3:35 PM MT. Planning draft for Brandon. Nothing here has been built or tested.

Update, December 1, 2026, 3:43 PM MT: Brandon read this draft and replied "OK looks good. I like your plan. I'd like to see the reference photos too." He named the project Cardiac Platform, so the name "Heart Twin" below is not used. The heart look test still needs his go when its turn comes. The build plan is not written yet, at his request.

Labels used below: MEASURED means it was run or opened. STATED means someone's claim or something read in a source. UNKNOWN means nobody has checked. Nothing in this draft is MEASURED.

## The idea in short

A hyper-realistic beating human heart, real tissue and not a symbol, is the star of everything: the marketing hero, the software and the film. The software is a planning tool where a heart doctor opens a 3D copy of one patient's heart, sees what is wrong, tries a treatment on the copy, and sees the result before the real procedure.

All patients and data are invented, and the site says so. It makes no claim of medical accuracy or approval.

## One change from my first pitch

I first pitched a monitoring dashboard. I now recommend a planning tool instead. On a dashboard the 3D heart is decoration. In a planning tool the 3D heart is the work itself, which is what "actually useful to doctors" needs.

Real products already do this, so it will make sense to clinicians (all STATED):

- inHEART builds interactive 3D heart models from a patient's CT or MRI scans so doctors can plan an ablation, a treatment for irregular heartbeat, and it is cleared by the FDA ([inHEART](https://www.inheartmedical.com/news/inheart-receives-fda-clearance-for-advanced-ai-driven-software-module)).
- HeartFlow gives doctors a color-coded 3D model of the heart's arteries that shows how much each blockage limits blood flow ([HeartFlow](https://www.heartflow.com/patients-cad/patients-heartflow/)).
- FEops HEARTguide builds a 3D model from a scan and places a replacement valve in it on the computer to predict leaks before the procedure ([European Heart Journal - Digital Health](https://academic.oup.com/ehjdh/article/7/2/ztaf129/8316943)).
- CARTO 3 shows moving color maps of the heart's electrical activity on a 3D heart during procedures ([FDA summary](https://www.accessdata.fda.gov/cdrh_docs/pdf9/K090017.pdf)).

Those products show plain colored models. Ours shows the same information on a heart that looks real. That gap is the showcase.

## The application

Who uses it: heart doctors and their procedure teams, before a procedure.

Screens:

- Case list. Today's patients, each with a status: scan received, twin ready, plan in review, procedure booked. This plays the role the robot queue played in the warehouse build.
- Heart workspace. The patient's beating heart fills the screen. Layers on the left, findings and measurements on the right, a heartbeat trace and a time scrubber along the bottom.
- Plan. Try a treatment on the twin and compare before and after.
- Report. A one-page plan summary for the procedure team.

Three views of the same heart:

| View | What the doctor sees | What they do | What visibly changes |
|---|---|---|---|
| Rhythm | An electrical wave sweeping through the muscle, with scarred areas where it stalls or loops | Draw treatment lines across the faulty path | The looping wave stops, the beat turns regular, the trace steadies |
| Flow | The arteries on the heart's surface, colored by how well blood gets through | Place a stent at a narrowing | Color downstream recovers and the predicted flow number rises |
| Structure | The heart sliced open: chambers, walls and valves moving | Measure, slice, peel back layers | The cut follows the pointer in real time |

Tools in every view: rotate, slice, peel layers, measure, slow the beat down, change the heart rate.

Every control shows its effect on the heart itself, the same rule the warehouse build used.

Scope recommendation: make Rhythm the deep, fully working view. Make Flow the second. Keep Structure as the slice and peel tools, with valve replacement left out of the first version. Thin moving valve flaps are the hardest part to make look real, and a project's score is its lowest part.

## The marketing site: one long page

The heart never leaves the screen. Scrolling moves the camera and changes what the heart shows.

| Section | What the heart does | What the page says |
|---|---|---|
| 1. Hero | Fills the screen, beating, slow turn, dark studio. The light follows the pointer | Name, one line, one button |
| 2. From scan to twin | Grey scan slices sweep through and the heart assembles from them | Every heart is different |
| 3. Look inside | A cut opens the heart; chambers and valves move | See the whole organ |
| 4. See the rhythm | The electrical wave runs through the muscle, in time with a trace drawn across the page | Find the fault |
| 5. See the flow | The camera drops to the surface arteries and finds a narrowing | Find the blockage |
| 6. Plan it first | The real application, live on the page, with one treatment the visitor can try | Try it yourself |
| 7. Facts | Heart recedes | Invented figures, labeled as invented |
| 8. Close | Heart returns, calm, at rest pace | Open the platform |

No stock photos and no decorative gradients, as with the warehouse site. The scan slices would be cut from our own 3D heart, so they always match it and no real patient images are needed.

## The heart itself

Look target: an isolated heart lit like a premium studio product shot, on a dark background. Real, wet tissue, but clean: no blood, no open chest, no surgical scene. It should stop people because it is beautiful, not because it is gory.

What makes tissue read as real:

- Yellow fat over much of the surface, running along the arteries. Fat covers about 80% of a real heart's surface ([Obesity Reviews](https://onlinelibrary.wiley.com/doi/full/10.1111/j.1467-789x.2006.00293.x)). In my view, hearts drawn as plain red muscle are the ones that look fake.
- A thin, wet, glistening outer skin with sharp highlights.
- Light soaking into the muscle and glowing at thin edges.
- Fine fibers, small branching vessels, uneven color. Nothing uniform.

What makes the beat read as real (STATED):

- The heart wrings like a towel. Seen from the tip, the tip turns counterclockwise and the top turns clockwise on each beat ([Journal of Cardiovascular Ultrasound](https://pmc.ncbi.nlm.nih.gov/articles/PMC3079077/)).
- The top of the heart pulls down toward the tip, while the tip stays almost still ([American Journal of Physiology](https://journals.physiology.org/doi/full/10.1152/ajpheart.01148.2006)).
- The upper chambers squeeze just before the lower ones. Basic physiology; no source pulled yet.

A heart that only swells and shrinks looks like a toy. This motion is what sells it.

How it would be made:

- Shape: start from an open anatomical model based on real bodies, then add fine detail in Blender. BodyParts3D is listed under an attribution-only licence and Z-Anatomy under a share-alike licence ([licence notes](https://www.decodemed.app/legal)). STATED; the licences need checking before use.
- Motion: an open model of heart motion built from real scans exists and could drive the beat ([FAU Conrad cardiac model](https://www5.cs.fau.de/conrad/data/heart-model/)). STATED.
- Surface: real-time methods for light passing through skin and wax exist for the browser ([example](https://github.com/m2-md/subsurface-scattering-wax-skin)). STATED. Whether they reach your bar on a heart is UNKNOWN.

Two ways to show the hero:

| | Live 3D in the browser | Pre-rendered frames tied to scroll |
|---|---|---|
| Realism | Lower ceiling | Highest |
| Interaction | Visitor turns it, slices it, changes the heart rate | Scroll only |
| Risk | May fall short of hyper-real | May be mistaken for stock footage |
| Phones | Heavy | Light |

My recommendation: do not choose on paper. Build one heart, show it both ways, and let your eye decide. A heart that responds to the visitor's hand is the strongest proof that it was made, not filmed, so I would lean to live 3D if it clears your bar.

## What makes it a 9, and what would sink it

A 9:

- In a still frame, a stranger cannot tell the heart from a photograph.
- In motion, a doctor says the beat looks right.
- The same heart, at the same quality, appears on the site, in the application and in the film.
- Data sits in the tissue. The electrical wave travels through the muscle; it is not a sticker on top.

What would sink it:

- Tissue that looks like wax, rubber or plastic.
- A heart that just pulses in and out.
- A beautiful site hero and a much weaker heart inside the application.
- An application that is a nice viewer but does no real job.

## The plain risk

STATED, from your project notes: your two closest attempts at this kind of realism came in under your minimum. The Metal Cabin near-photoreal test was scored 6 out of 10 by its lead agent, and the Character Creator's human faces read as waxy. Soft, wet, living tissue is harder than either.

STATED, from your rendering study: the cloud machines have no graphics card, so live 3D can be recorded there frame by frame but can only be judged at full speed on your own screen, at a live address.

UNKNOWN: whether a live browser heart can reach a 7. This is the one question that decides the project, so I would answer it first with a small test and not find out halfway through a build.

## Decisions for you

1. Planning tool, not monitoring dashboard. I recommend yes.
2. Depth: Rhythm as the deep view, Flow second, valve replacement left out of version one. I recommend yes.
3. A small "heart look test" before any kit is written: one beating heart, shown live and pre-rendered, judged by your eye. I recommend yes, with a 10-hour limit like Metal Cabin. It spends no ElevenLabs credits.
4. Project name. I recommend "Heart Twin" for the chat title, with (Planning). The product's brand name on the site can be picked during the reference round; early options are Atria, Septa and Myra. UNKNOWN whether real companies already use them.

Saying "go with your picks" accepts all four.

## What happens next

1. On your word, a reference picture round for three things: the heart's look, the site and the application screens. Pictures only, nothing built.
2. The heart look test, built toward the picture you lock.
3. If the test clears a 7, the kit: products, quality clock (12, 24 or 36 hours), hosting and any sound budget. Partner checks it, and the build starts on your word.

Left for the kit stage, not needed now: showcase film and loop, a phone version, heartbeat sound.
