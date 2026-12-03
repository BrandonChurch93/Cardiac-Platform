# Cardiac Platform — All 38 screens: routes from Cases

On the private December 3 build, 34 screen types were reachable from Cases before a handoff receipt. After a successful fictional handoff, all 38 were reachable. Several screens serve more than one case: that makes 48 distinct application addresses, not 48 different screens.

## What counts as a route

Each row is a path replayed from a fresh Cases view using the application’s actual navigation controls on a non-rendering test host. The router and destination screen had to agree at every step. The test excluded the developer screen index, hidden side navigation, closed controls, guided jumps and typed addresses. This proves which links and actions exist, not whether they are visible, easy to tap or usable with a physical keyboard on a specific device.

The four receipt-dependent destinations are Notifications, Settings and team, Sign in, and Empty, loading, a failed run. Removing only the “Open notifications” link after a successful receipt made precisely those four disappear. The sign-in screen is optional; the application does not require credentials. The separate `/app/` alias resolves to Cases, but the tested controls did not emit that literal URL. It is not a 49th canonical page.

The paths shown are shortest in this measured app-only graph. Confirming both identifiers and submitting counts as one grouped action. The local-file step was intercepted in memory; no browser download, hospital transmission or medical result is claimed.

## The route ledger

### Entry and directory

| Screen | Canonical address | From Cases |
|---|---|---|
| IN-1 · Sign in | `/app/sign-in/` | Receipt required: Handoff → Browse workspace views → Sign this plan in this sitting → Export → Confirm both fictional identifiers and submit → Open notifications → Browse workspace views → Sign in |
| IN-2 · Cases | `/app/cases/` | Start here |
| IN-3 · Find a case | `/app/cases/find/` | Search cases |
| IN-4 · Notifications | `/app/notifications/` | Receipt required: Handoff → Browse workspace views → Sign this plan in this sitting → Export → Confirm both fictional identifiers and submit → Open notifications |

### Digital twin

| Screen | Canonical address | From Cases |
|---|---|---|
| TW-1 · New scan | `/app/case/c-0417/twin/scan/` | Twin |
| TW-1 · New scan | `/app/case/c-0421/twin/scan/` | Dara Whitquell (case card) |
| TW-2 · Patient brief | `/app/case/c-0417/twin/brief/` | Twin → Read case brief |
| TW-3 · Building the twin | `/app/case/c-0417/twin/build/` | Twin → Browse workspace views → Building the twin |
| TW-3 · Building the twin | `/app/case/c-0420/twin/build/` | Priya Lindeskarv (case card) |
| TW-3 · Building the twin | `/app/case/c-0418/twin/build/` | Odalys Brenner (case card) |
| TW-4 · Twin review | `/app/case/c-0417/twin/review/` | Findings → Twin review |

### Findings

| Screen | Canonical address | From Cases |
|---|---|---|
| FI-1 · Case home | `/app/case/c-0417/findings/` | Findings |
| FI-1 · Case home | `/app/case/c-0416/findings/` | Soren Achevrel (case card) |
| FI-2 · Rhythm: scar | `/app/case/c-0417/findings/rhythm/scar/` | Findings → Rhythm: scar |
| FI-3 · Rhythm: channels | `/app/case/c-0417/findings/rhythm/channels/` | Findings → Browse workspace views → Rhythm: channels |
| FI-4 · Rhythm: wave | `/app/case/c-0417/findings/rhythm/wave/` | Findings → Rhythm |
| FI-5 · Rhythm: wall | `/app/case/c-0417/findings/rhythm/wall/` | Findings → Browse workspace views → Rhythm: wall |
| FI-6 · Rhythm: recorded rhythm and device | `/app/case/c-0417/findings/rhythm/recorded/` | Findings → Browse workspace views → Rhythm: recorded rhythm and device |
| FI-7 · Flow: map | `/app/case/c-0417/findings/flow/map/` | Findings → Flow |
| FI-7 · Flow: map | `/app/case/c-0419/findings/flow/map/` | Henrik Osei (case card) |
| FI-8 · Flow: narrowing | `/app/case/c-0419/findings/flow/narrowing/` | Henrik Osei (case card) → Flow: narrowing |
| FI-9 · Structure: slice and peel | `/app/case/c-0417/findings/structure/slice/` | Findings → Structure |
| FI-10 · Structure: measure and notes | `/app/case/c-0417/findings/structure/measure/` | Plan → Structure: measure and notes |
| FI-11 · Rhythm: upper chamber | `/app/case/c-0412/findings/rhythm/upper/` | Ines Caldriven (case card) → Findings |

### Planning

| Screen | Canonical address | From Cases |
|---|---|---|
| PL-1 · Start the fault | `/app/case/c-0417/plan/start/` | Plan |
| PL-2 · Draw the treatment | `/app/case/c-0417/plan/draw/` | Plan → Draw the treatment |
| PL-3 · Run it | `/app/case/c-0417/plan/run/` | Plan → Browse workspace views → Run it |
| PL-4 · Before and after | `/app/case/c-0417/plan/result/` | Plan → Browse workspace views → Before and after |
| PL-5 · Safety check | `/app/case/c-0417/plan/safety/` | Handoff → Safety check |
| PL-6 · Flow: try a stent | `/app/case/c-0419/plan/stent/` | Henrik Osei (case card) → Plan |
| PL-7 · Upper chamber: treatment rings | `/app/case/c-0412/plan/rings/` | Ines Caldriven (case card) |

### Handoff

| Screen | Canonical address | From Cases |
|---|---|---|
| HO-1 · Team review | `/app/case/c-0417/handoff/review/` | Handoff |
| HO-2 · One-page plan | `/app/case/c-0417/handoff/plan/` | Handoff → One-page plan |
| HO-3 · Export | `/app/case/c-0417/handoff/export/` | Handoff → Browse workspace views → Export |
| HO-3 · Export | `/app/case/c-0415/handoff/export/` | Lucia Fenquell (case card) |
| HO-4 · Room checklist | `/app/case/c-0417/handoff/room/` | Handoff → Browse workspace views → Room checklist |
| HO-5 · For the patient | `/app/case/c-0417/handoff/patient/` | Handoff → Browse workspace views → For the patient |

### Room and follow-up

| Screen | Canonical address | From Cases |
|---|---|---|
| PO-1 · Room view | `/app/case/c-0417/room/` | Findings → Model limits → Room view |
| PO-2 · Procedure record | `/app/case/c-0188/record/` | Finished → Marta Ilves (case card) → Handoff |
| PO-2 · Procedure record | `/app/case/c-0339/record/` | Finished → Anselm Varga (case card) |
| PO-2 · Procedure record | `/app/case/c-0274/record/` | Finished → Cormac Idowu (case card) |
| PO-3 · Follow-up | `/app/case/c-0188/follow-up/` | Finished → Marta Ilves (case card) |
| PO-3 · Follow-up | `/app/case/c-0301/follow-up/` | Finished → Beatrix Nolan (case card) |
| PO-3 · Follow-up | `/app/case/c-0231/follow-up/` | Finished → Hedda Marsh (case card) |

### System

| Screen | Canonical address | From Cases |
|---|---|---|
| SY-1 · Model limits | `/app/case/c-0417/limits/` | Findings → Model limits |
| SY-2 · History | `/app/case/c-0417/history/` | Findings → Model limits → History |
| SY-3 · Settings and team | `/app/settings/` | Receipt required: Handoff → Browse workspace views → Sign this plan in this sitting → Export → Confirm both fictional identifiers and submit → Open notifications → Settings and team |
| SY-4 · Empty, loading, a failed run | `/app/states/` | Receipt required: Handoff → Browse workspace views → Sign this plan in this sitting → Export → Confirm both fictional identifiers and submit → Open notifications → Browse workspace views → Empty, loading, a failed run |

## Reproduction boundary

Source: private `6b086e8180d107d276e672012d7086480b27b923`. The lead independently reproduced the positive graph, single-link removal control and separate site detour; all three machine-readable results matched the originals byte for byte. The marketing site is not counted as an app shortcut in the table. No protected visual or hardware gate changed.
