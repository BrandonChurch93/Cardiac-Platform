# Cardiac Platform — Application sound measurements

December 3, 2026 · Updated 12:03 PM MT. Four of the 43 configured interactions have positive scheduling measurements on private source: local study start and result (`f93337e`), the workspace Demo data dialog opening (`8428b80`), and switches between the three named Findings views in Wren’s case (`1ce14ae`). Closing that dialog scheduled no additional note in the exercised paths. No row has a measured browser audio-output peak. This record does not represent an ordinary deployment, soundtrack, audio file, acoustic output or listening test.

## What was measured

The CPU harness called the real `createStudySounds` with an injected Web Audio scheduling double. It logged oscillator start/stop, waveform, frequency and gain automation and checked the connections oscillator → gain → destination. Times below are differences of requested context-clock timestamps, not elapsed wall time, samples or audible durations. The frozen clock deliberately requests completion immediately after start: the scheduler places the two voices end to start, with no scheduled overlap in that case.

| Cue | Scheduled span | Notes and timing, relative to cue start | Maximum requested gain | Margin to configured limit |
|---|---:|---|---:|---:|
| 1 · Workspace Demo data opens (only) | 128 ms | One 1046.5 Hz sine; gain reaches peak at 4 ms, falls to 24% at 32 ms, and reaches zero at 128 ms. | 0.03162277660 (−30 dB relative to unity) | 12 dB below −18 dBFS |
| 23 · Wren switches Findings views using the word links | 80 ms | One sine for the destination: Rhythm 330 Hz, Flow 440 Hz, Structure 550 Hz. Peak requested at 6 ms; zero at 80 ms. | 0.03162277660 (−30 dB relative to unity) | 12 dB below −18 dBFS |
| 26 · Simulation run | 100 ms | One sine voice, 220 Hz rising linearly to 330 Hz; gain rises from 0 to peak at 8 ms, falls to 0 at 100 ms. | 0.06309573445 (−24 dB relative to unity) | 6 dB below −18 dBFS |
| 27 · Simulation result | 150 ms | One sine oscillator, two note envelopes: 392 Hz at 0–55 ms; 30 ms at zero gain; 523.25 Hz at 85–150 ms. Peaks at 8 and 93 ms. | 0.06309573445 (−24 dB relative to unity) | 6 dB below −18 dBFS |

For a unit-peak sine, the requested gain bounds this isolated voice; the conversion uses \(20\log_{10}(\mathrm{gain})\). The level above is a scheduler-envelope measurement, not a measured browser sample peak or mix peak. No samples were synthesized or captured. Speaker volume, clipping farther downstream, latency and audibility remain unmeasured.

## Trigger and acceptance evidence

In the CPU controls the workspace began off and constructing the controller created no audio context. An untrusted enable request constructed none; enabling with a simulated trusted flag did not schedule a cue by itself. A separate component test used the real local worker module in a Node worker thread, called the actual Run handler with test events, and flushed the production commit effect explicitly. These are logic checks, not observations of a trusted browser event.

The opted-in, trusted-flag Run scheduled the rising cue only after successful submission. A reply alone did not schedule completion: the committed result object, route code and site had to match the pending result. The accepted test case completed at 26 sites and three loops before the second cue. A stale reply after selecting another version, cancellation, muting and re-enabling during a run, a failed submission, synthetic Run, Undo and Redo did not add a completion cue. Guided mode supplied no cue controller. These results neither certify every interaction nor establish silence at an output device.

For the Demo data chip, the test exercised the real workspace and shell handlers and explicitly committed the production dialog effect against simulated input, dialog and focus ports. The modal opened before its one oscillator started. Default off, an untrusted click, another target, a guided or programmatic opening and a refused modal created no opening voice. Repeated effects did not replay the note. Closing via the button or cancel handler added no new voice, disconnected the opening voice and returned focus to the same simulated invoker. This checks neither physical keyboard input nor other panels nor a silent audio buffer.

For the Findings words, the lead replayed all six directions between Rhythm, Flow and Structure on Wren’s record. Each accepted change produced one route visit and one oscillator for its destination. The scoped tests also check default-off, simulated untrusted input, same-view and wrong-origin navigation, history Back and duplicate delivery. Osei offers only Flow here; no Osei view-switch result is claimed. The orb, numeric shortcuts, Plan views, physical gestures and actual samples were not measured.

## All configured interactions

The recipe column reproduces `config/showcase.json → motion.interactions` in order. Rows 1 and 2 have evidence for this one dialog only; row 23 has evidence for the three Findings words only. The 38 rows without any direct scheduling evidence comprise 18 prescribed cues, 19 “None” rows and one “Unchanged” row. “None” is not a measured silent recording; “Unchanged” is a reduced-motion policy, not a sound. Another “Rising tone” is not covered by Run's evidence.

| No. | Interaction | Configured sound | Evidence status |
|---:|---|---|---|
| 1 | Panel opens | Soft glass chime | Workspace Demo data only: 1 scheduled note, 128 ms, −30 dB envelope. Other opens pending. |
| 2 | Panel closes | None | Workspace Demo data Close/cancel only: zero additional oscillator starts. No output-silence measurement; other closes pending. |
| 3 | Panel turns to pointer | None | Pending — silence not verified |
| 4 | Panel parallax | None | Pending — silence not verified |
| 5 | Control hover | None | Pending — silence not verified |
| 6 | Press | Soft tick | Pending — cue not measured |
| 7 | Panel drag and dock | Magnet click | Pending — cue not measured |
| 8 | Third panel | None | Pending — silence not verified |
| 9 | Heart hover | None | Pending — silence not verified |
| 10 | Heart grab | Low thud | Pending — cue not measured |
| 11 | Rotate with inertia | None | Pending — silence not verified |
| 12 | Zoom to region | Air swell | Pending — cue not measured |
| 13 | Slice plane drag | Tick at snaps | Pending — cue not measured |
| 14 | Layer peel | Airy shimmer | Pending — cue not measured |
| 15 | Layer object toggle | Click | Pending — cue not measured |
| 16 | Hairline label | None | Pending — silence not verified |
| 17 | Label pin | Pin tick | Pending — cue not measured |
| 18 | Scrubber drag | None | Pending — silence not verified |
| 19 | Heartbeat trace | Heartbeat, off by default | Pending — cue not measured |
| 20 | Play or pause | None | Pending — silence not verified |
| 21 | Case card hover | None | Pending — silence not verified |
| 22 | Case select, heart flies to stage | A whoosh that peaks just before the landing, then a low hit | Pending — cue not measured |
| 23 | View switch | One note per view | CPU schedule: six Wren Findings word-link directions, one 80 ms destination note, −30 dB envelope. All other entry methods and actual output pending. |
| 24 | Draw treatment line | Rate-limited ticks | Pending — cue not measured |
| 25 | Edit or erase point | None | Pending — silence not verified |
| 26 | Simulation run | Rising tone | CPU schedule — 100 ms; 1 note; −24 dB envelope |
| 27 | Simulation result | Two notes | CPU schedule — 150 ms; 2 notes; −24 dB envelope |
| 28 | Before and after | None | Pending — silence not verified |
| 29 | Scan stack pull-apart | Card riffle | Pending — cue not measured |
| 30 | Measure | Tick | Pending — cue not measured |
| 31 | Plan sheet unfolds | Soft unfold | Pending — cue not measured |
| 32 | Export hand-off | Rising tone | Pending — cue not measured |
| 33 | Notification | Clinical alerts only | Pending — cue not measured |
| 34 | Tooltip | None | Pending — silence not verified |
| 35 | First load | None | Pending — silence not verified |
| 36 | Panel data loading | None | Pending — silence not verified |
| 37 | Empty state | None | Pending — silence not verified |
| 38 | Error | Low double tick | Pending — cue not measured |
| 39 | Command bar and keys | None | Pending — silence not verified |
| 40 | Site first-section scroll | None | Pending — silence not verified |
| 41 | Site section change | None | Pending — silence not verified |
| 42 | Site to application | Low swell | Pending — cue not measured |
| 43 | Reduced motion | Unchanged | Pending — behavior with reduced motion not compared |

## Reproduction and limits

Run the candidate's `tools/app-cue-record.test.mjs` together with the private checkout's tracked `tools/study-sound.test.ts` and `tools/study-run-sound.test.tsx` on the source above. Set `APP_CUE_LEDGER` to an output path to retain the intercepted scheduling calls as JSON. For negative controls run the record test under `--config tools/app-cue-negative.config.mjs` with `APP_CUE_FAULT=level`, `envelope` or `signal`; run the worker/component test with `stale` or `trust`. Each intentional fault must make its targeted test fail. The controls change code in memory and do not produce audio.

The scheduling recipe is `src/app/studySounds.ts`; the opt-in switch and acceptance checks are in `src/app/StudySoundSettings.tsx` and `src/app/LocalStudy.tsx` on the named private source. The [measured instruction timings](study-cue-schedule.json) were independently reproduced byte-for-byte, SHA-256 `40d8d240869adffd9cf29bb8ff63c8f80d218f6b243aa8e9ce9f335459401892`. The lead reran all 11 focused tests and separately checked that raising the gain, shifting the attack, replacing the second pitch, accepting a stale result and removing the trust check each failed its intended test. The public product, soundtrack and film are outside this result; there is no listening, clinical, aesthetic or phase approval.

Separately, on `8428b80`, run `tools/demo-dialog-cue.test.tsx` under Vitest with `DEMO_DIALOG_CUE_LEDGER` set to a new path. The lead reproduced the [dialog scheduler trace](demo-dialog-cue-schedule.json) byte-for-byte, SHA-256 `a94035e23b813c150276476e066e2658347263aeba785c79ce995d3c1d29bf3a`. All three focused dialog tests and all 151 selected app/core/dialog/study tests passed; the app and film type checks passed. The six separate negative controls (`trust`, `target`, `replay`, `level`, `disposal`, `focus`) all failed at their intended assertions. No private implementation or browser measurement is implied by keeping these two JSON traces with this record.

For the Findings words use private `1ce14ae366ec6a63d3a0645a284996ad37df5cd6`, its tracked `tools/findings-word-cue.test.tsx`, and `FINDINGS_WORD_LEDGER` set to a fresh path. The [six-direction scheduler trace](findings-word-cue-schedule.json) matched byte-for-byte on the independent run (SHA-256 `481265cbe33aed5028577fcaad34d30255123e7cd6feed6e8143d14a2f41a168`); 42 selected tests and both application and film type checks passed. In nine separate runs an in-memory fault in trust, same-view filtering, pitch, level, duration, navigation cancellation, Back cancellation, origin or duplicate delivery failed the intended test. These are instructions sent to recording doubles, not sound heard or samples produced by a browser.
