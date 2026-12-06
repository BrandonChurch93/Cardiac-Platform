import assert from 'node:assert/strict';
import {createHash,randomBytes} from 'node:crypto';
import {mkdirSync,mkdtempSync,realpathSync,statfsSync} from 'node:fs';
import {availableParallelism} from 'node:os';
import {resolve} from 'node:path';
import {types} from 'node:util';
import {committed,committedBytes,currentList,matchJudgedList} from './judged-list.mjs';
import {checkPrivateFilm,Unavailable} from './phase-two-blockout.mjs';
import {NotRun,browserVersion,callerVariables,checkoutEqualsHead,distFingerprint,fixedVariables,gitBytes,kit,npmFlags,prepareBuild,readBuild,
  prepareJudgeOutput,readJudgeOutput,prepareObservation,prepareReceipts,readObservation,readReceipts,receiptVariable,refuseLocalOverrides,scriptShell,startChild,systemPath,homeFolders,homeVariables} from './phase-two-witness.mjs';

const programs=Object.freeze({
  build:'node tools/validate.mjs && vite build && node tools/credits.mjs && node tools/route-files.mjs --emit',
  test:'vitest run',determinism:'node tools/capture.mjs determinism',
  enginecheck:'node --test src/engine/*.node-test.mjs && node src/engine/cli.mjs check',
  routes:'node tools/route-files.mjs',screens:'node src/scenes/route-audit/screens.mjs',
  layoutcheck:'node tools/layoutcheck/cli.mjs',guided:'node src/scenes/route-audit/guide-visitor.mjs'
});
// Time limit of each child, in minutes. One row per check so a single check can
// be given longer without touching the others. A timeout is a HOLD, never a pass.
// The layout figure is this one constant. 45 is twice the judge's measured full
// pass of 1,347.8 s (2,695.6 s), rounded up to a whole minute (the lead's word of
// December 4, 2026; work.overrunFactor in config/showcase.json is 2). The judge
// is not complete, so expect this number to change: change it here only.
export const layoutLimitMinutes=45;
// Free disk the layout judge needs before it is started: twice what one measured
// full pass wrote (391,558,637 bytes in 2,421 files, the same pass as the time
// above, reported by the layout scoper on December 4, 2026). With fewer bytes
// free the layoutcheck line is a HOLD that names both numbers, and the judge is
// not started. Provisional like the time; these two constants are the only
// place to change it.
export const layoutPassBytes=391558637;
export const layoutDiskBytes=2*layoutPassBytes;
// The gate's reading of free disk: bytes an ordinary user may still write on
// the file system that holds the run directory.
export function freeDiskBytes(dir){
  const s=statfsSync(dir,{bigint:true}),free=s.bavail*s.bsize;
  assert(free<=BigInt(Number.MAX_SAFE_INTEGER),'Free-disk reading out of range');return Number(free);
}
const floorDiskWords='the provisional floor: twice the '+layoutPassBytes+' bytes one measured full pass of an earlier layout judge wrote';
export function refuseShortDisk(free,where,needed=layoutDiskBytes,words=floorDiskWords){
  assert(Number.isSafeInteger(free)&&free>=0,'No reading of free disk under '+where);
  assert(Number.isSafeInteger(needed)&&needed>0,'No figure for the disk the layout judge needs');
  assert(free>=needed,free+' bytes free under '+where+', '+needed+' needed ('+words+'); short disk is a HOLD');
  return free;
}
// The record of finished full passes of the layout judge (the lead's rulings
// of December 4, 2026, 7:46 PM and 7:57 PM MT). The two figures above are
// floors and provisional: they come from an earlier judge. One line here per
// finished full pass; the last line is the one in force. A line holds:
//   judge        the judge's commit      head         the commit it judged
//   auditSha256, auditBytes              audit.json of that pass
//   fileBytes    the bytes of every file the pass wrote but audit.json
//                (written.bytesBeforeTheAudit; the gate sums the files itself)
//   windowSeconds  window.seconds of audit.json
//   wallSeconds  the seconds the whole command took
//   cores, platform, node                the machine that ran it
//   reason       who measured it and when
//   judgePin     the judge's own files at that pass: the SHA-256 of what
//                "git ls-tree -r <commit> -- tools/layoutcheck" prints without
//                the lines that end in ".test.mjs"
//   passed, failed, unproven, notApplicable   the four numbers of that pass
//   passPin      only where the pass ran on other judge files than judgePin
//                names: the value of those files. judgePin is then the value
//                HEAD must have, and the reason says in words why figures
//                measured on other files are let stand. The gate prints both
//                values on every run; it cannot check the reason.
// The four numbers are floors of another kind (the lead's ruling of 8:55 PM):
// passed, failed and unproven together are the least number of cells that must
// be judged, and notApplicable is the most that may be not applicable. Fewer
// judged or more not applicable is a HOLD, so a pass cannot be had by judging
// less. With no line here the layout line cannot be VERIFIED at all.
// With a line in force the gate asks, before the judge is started, for the
// larger of the floor and twice the record: twice (fileBytes + auditBytes) free
// and twice the longer of the two times, rounded up to a whole minute. When the
// record is from a machine with other cores or another platform the figures
// are the same but are printed provisional with the words "record from
// another machine". The gate keeps nothing between runs: after a full pass
// it prints what it measured, and that replaces the record only when it is
// entered here as a new line.
// NAMED LIMITS of the gate at the record below. 1 to 11 are in the lead's words
// (rulings of December 4, 2026, 9:51 PM to 11:20 PM MT; the new words of 1 and
// 7, and the striking in 3, by the lead's ruling of December 5, 1:38 AM MT on
// the reviewer's first return, the measure in 3 written by the gate's author);
// 12, 13 and 14 are in the gate author's words, taken by the lead on December
// 5, 2026, the last sentence of 13 being the lead's and the last sentence of
// 14 written by the lead's order of 12:42 AM MT and written again by the
// gate's author on the lead's ruling of 4:09 AM MT; 13 and 14 made exact on the
// ruling of 1:38 AM MT; 15 is in the gate author's words, on that ruling of
// 1:38 AM MT. No check
// enforces any of them at this commit; each is to be mended after G7. The gate
// prints neither these lines nor the reason of a record line.
// 16 was added on the lead's orders of December 5, 2026, 4:40 AM and 4:50 AM MT,
// in the gate author's words, after the reader's reading of e4b0331. The
// sentence above, that no check enforces any of them, does not speak of 16:
// what holds 16, and what does not, is named in it.
// A sentence in these comments that says "this commit" or "this head" speaks of
// the commit that last changed that line, which git blame names (the lead's
// order of December 5, 2026, 4:40 AM MT). On that order two ends were written
// again by the gate's author: in the last sentence of 13 the words on where
// 4d1483f stands, which read that way were not true; and the end of 14, where
// what was UNKNOWN of 3fe67e5 is now MEASURED and the last sentence is the lead's.
//  1. the judge's source guard is short of what the build takes in (a worker today, src/world/heart/light-unpack.worker.ts; any file taken in by address) and does not see five spellings of a read (found by the reviewer, MEASURED); tonight's safety is the reviewer's plain search of the real tree at a4beeab (December 5, 2026); the guard is made again after G7
//  2. under the gate both live tests are skipped, and nothing stands in for the second, 'a saved file that is altered after the visit is refused'
//  3. the judge's source test leaves small trees under the system temp folder. Struck on December 5, 2026: that it touches node_modules/.vite-temp. At a4beeab the folder's time does not move during the test (measured by the reviewer; and by the gate's author at 1:43 AM MT, who saw it move once, as the test runner started, which it does for any test file, and saw 68 more folders named layout-source- under the system temp folder after one run of the test file).
//  4. what a control reveals after arrival is not judged
//  5. the gate reads the load faults of the main visit only; a fault written on the still visit or the reduced visit, or a load record of HTTP 500 with an empty fault list, does not hold the line
//  6. no visit has to list any file; a pass whose visits list none still verifies if the counts agree
//  7. every pass loads 15 local files and 14 are under the pin; the one outside is tools/static-fingerprint.mjs, loaded at tools/layoutcheck/bind.mjs line 9 (by the reviewer's log of what a run loaded, and by the gate author's reading at a4beeab of the imports that start at tools/layoutcheck/cli.mjs). The gate's own dist value guards the value that file gives tonight, not the file: a changed file that still gives the right value loads into every pass, unseen by the pin.
//  8. Six of the seven tests of src/ui/sheet-band.test.tsx prove nothing about a layout: four read the declarations of style rules that no screen draws, one their selectors, and one a sum used only by a hook whose measuring step never runs on a drawn row. The test line counts them.
//     By reading, not seen in a browser: when a window is drawn across 1024 while a screen is open, the step can run once on the row the same update has just taken off the page.
//  9. The layout line visits four sizes only: 1920x1080, 1280x800, 834x1194, 390x844. No wide window shorter than 1080 px is read.
// 10. Touch size is read from a control's bounding box. On a turned surface the box is larger than the control's shortest side, which is not read.
// 11. Built site only. Every browser figure in this record was read on the built site, the dist folder of the named head; none on the development server (by reading the gate's and the judge's files; that the judge author's own pass ran on a build is STATED by its author). The development server is not evidence for this product, for two measured reasons. Its browser renderer died in 7 of 992 page loads, the crash signal seen once, against 0 of 3,840 on the built site (MEASURED by the anchor surveyor, Dec 4, software renderer; cause UNKNOWN). And it paints another page: index.html line 30 links src/ui/room.module.css, so on the development server that sheet is in the page twice, the second time after every other sheet, and its rules win wherever a rule of equal weight in another file meets them; the built site holds one sheet in import order (MEASURED by the phone builder, Dec 4, on FI-4 at 390x844; by its scratch run all 76 phone and tablet screen-sizes differ between the two, for instance 2 px on the phone sheet's heading and 6 px on its foot). At this head rules of equal weight are still decided by the order of the files in the built sheet; they are not yet made unequal.
// 12. The refusal's list (buildReads, 16 paths, named with the code below) was made from one build's module lists and by reading. Checked on every run: the build script in package.json, and that every local file vite.config.ts loads lies under the list. Not checked: a later import, by a file under src or by one of the seven tools files, of a file outside the list; and a key file that config would name outside references/approved.
// 13. The judge takes a screen's row (wide, medium or sheets) from the window's width alone (tools/layoutcheck/inventory.mjs line 38; tools/layoutcheck/cli.mjs line 55 does the same for the fixture pages) and visits only the four sizes of limit 9. A wide window shorter than 1080 px, K1's 1672 by 941 among them, is never judged. config's layout.breakpoints.wideMinHeight (940) is read by no file under src and by no file of the judge at this head: it is a number in config and no more. Such windows are read by hand smoke under this limit, not by a fifth size (the lead's ruling of December 4, 2026). The product at this head does not yet do what config's 'about' says of that key; the mend stands at 4d1483f, on another line of history: made at 12:03:23 AM MT on December 5, 2026, before a4beeab, and neither an ancestor nor a descendant of this head (MEASURED by git); it is not in this record.
// 14. The judge does not measure the turn of a wing. Its own words, tools/layoutcheck/judge.mjs line 471 at the pin of this record: 'both wings hold panels by their boxes; the turn of each wing is measured in slice 2'. No file of the judge names layout.panel.farEdgeRatio or layout.text.maxSlantDeg, the two keys of the limit 'angles' (far edge over near edge 0.85 to 0.92; text slant 6 degrees or less); the judge writes for that limit only below medium (line 483), and there it does not write 'not applicable': it writes unproven, in its words 'would be not applicable (...), but this rule is not approved yet' (lines 439 to 443; its rule angles-below-medium in tools/layoutcheck/basis.mjs is not approved). At the wide and medium sizes it writes nothing for the limit's three clauses. So at every size the three clauses stay unproven and are never passed (by reading the judge's files; the recorded pass has 0 cells not applicable, and the reviewer counted 228 such lines in it, which is 38 screens by 2 sizes by 3 clauses: his count, the gate's author does not hold the audit). The 'angles' figures are not read in this record. A reading by another author, the integrator, reported 'angles' figures outside the limit at 1920x1080 and 1672x941. All of it is STATED by him, by mail at 1:08 AM MT on December 5, 2026, and none of it is reproduced here: that he read at 12:37 AM MT that day, with a tool of his own that is not pushed and is not this record's, on a tree he built locally from commit 3fe67e5 with work not yet committed (the id as he named it; the tree he read has no id). Commit a4beeab was made at 1:05:48 AM MT that day (MEASURED, by git). How 3fe67e5 stands to the head of the line in force (MEASURED by the gate's author with git on December 5, 2026, the object fetched from origin at 4:52 AM MT): it is commit 3fe67e501c94409d9762696f855f94e0dffabd5e, made at 12:17:28 AM MT that day, before a4beeab; it is neither an ancestor nor a descendant of a4beeab; the two part at ba60f02f5c84a1d9f5939a71fd559939a5caf88b, and from there to 3fe67e5 git counts 4 commits, none of them in this branch (a91c871, 4d1483f, ed1d764 which merges those two, and 3fe67e5; 3 on the path of first parents); between a4beeab and 3fe67e5, 22 files under the 16 paths the build reads differ, 15 under src/app and 7 under src/ui. The tree the integrator read had work not committed, so this bounds it and no more.
// 15. A record made on another machine is told by its cores and its platform alone (layoutNeeds). Node's version, the memory and the speed of the disk are not compared, though the record line holds node's version: a machine with the same cores and the same platform prints the recorded limits as its own and not as provisional, however else it differs. Measured at a4beeab, with the line then in force (by the reviewer on his machine, and by the gate's author on December 5, 2026): 4 cores and linux print 123 minutes and 1,157,037,172 bytes, not provisional, and, by the gate's author, the same with another version of node given; 8 cores, or darwin, print 'provisional, record from another machine'. No code is changed for it at this commit.
// 16. No test holds code that asks where it runs. The gate's tests run under the test runner, and code in this file can ask whether the runner is there and give the tests one record and the gate another. The reader did it at e4b0331 (his, STATED): one line of code above the layout record gave Object.freeze another meaning when the runner was absent; the four gate test files passed, and plain node then loaded other figures for the line in force. The gate's author made the attack again in a form of his own (MEASURED, December 5, 2026; the figures are in the message of the commit that added this limit). Two things hold it, in this order. First: the code of this file outside whole-line comments and the two record blocks is pinned in tools/phase-two-gate.test.mjs, by its count of pieces and its SHA-256 under a rule written there in words; a commit that changes that code changes the pin in the same commit and says so in its message, and the reader reads every line of code that changed. Second: the gate prints in its own run, under plain node, one line for each record line it loaded, with the SHA-256 over that line's own keys, names and values, and a reader holds those lines against the table in the test (tools/PHASE-TWO-GATE.md says how). The gate also refuses a loaded line that is not plain data, prints the fault in the hash's place and does not start the check that the record belongs to. What the second does not hold: code in this same file can give the gate's own tools another meaning too (the hash, the print, the reading of keys), so the print and the refusal are a second hold and no more, and the pin with the reader's reading is the first. Neither held code outside this file that the gate loads, and the reader showed it (his attack 53, STATED: one line added to tools/judged-list.mjs changed the gate while every gate test passed and plain node printed the table's hashes). Since the commit after b870381 the same test block pins all five files the gate loads for Phase 2: this file by its code as above, the other four by every byte (the lead's ruling of December 5, 2026, 5:46 AM MT). The five are found there from tools/gate.mjs, and since the commit after 131bca9 that finding claims this and no more: loads written as an import statement, an export ... from statement, an import expression (the word import and a bracket) or a call of require are followed or refused; the words eval, Function, createRequire, getBuiltinModule, dlopen and Worker are refused; what a started program loads is not followed. What that pin does not cover is written with it.
export const layoutRecord=Object.freeze([
  Object.freeze({judge:'24dbdffd8884b6d2aaceddb62a6e4a3a826440b1',head:'bfc082adcd4e76f67b378ab036f76461e7aea675',
    auditSha256:'80bcf18383c34745a1fcf891de7a7839aff754d4b587929d26ae1fb967e9d535',auditBytes:4821753,fileBytes:508826768,
    windowSeconds:3304.225,wallSeconds:3304.825,cores:4,platform:'linux',node:'v20.20.2',
    judgePin:'f36dba79a920e62bfbc5ea110e358e1c10a34e208d3e375e6005820052d1e7a7',
    passPin:'2de787e93d181e01ffdd23cdb8c18d8d6d5e55d4e22eb60b5b9b78eed6de5838',
    passed:0,failed:452,unproven:1220,notApplicable:0,
    reason:'December 4, 2026, the lead\'s two rulings on the pin at R, the later at 9:43 PM MT. The figures of this line are STATED by the judge\'s author at 9:10 PM MT from one full pass (exit 1; "0 passed; 452 failed; 1220 unproven; 0 not applicable."; 128 fixture pages; 4961 files of 513,648,521 bytes, of which audit.json is 4,821,753; window 3304.225 s, command 3304.825 s) on its merge 6c4b15e125d1165cb400f03714ab810a54b3fc53 of judge 24dbdff with head bfc082a; the gate\'s author did not run that pass and has not read its audit.json. They are bounds learned on the judge of passPin and no more: the least cells judged 1672, the most not applicable 0, the time and the bytes. judgePin is the judge at b298e69cff47d78d15b00f61af093d69e8261d12, which this branch holds; between the two only tools/layoutcheck/source.mjs differs outside the test files (measured with git), a file no pass loads (stated by the judge\'s author, tried by the reviewer). That pass is not offered as a pass of the judge at commit e0a4ff37a0711fb0193668a0c9b5b39ee9de8d49, and no full pass of the judge of judgePin is recorded. Since the record line below (December 5, 2026) this line is no longer in force: its head bfc082a differs from 504efe973b82c5e501bb6b7fece2f16fca917ced in 73 files that the build reads (72 under src and config/showcase.json, by git between bfc082a and 504efe9), and the line below replaces it'}),
  Object.freeze({judge:'8896e311798a581adc7e0acc98c99d874828f925',head:'ba60f02f5c84a1d9f5939a71fd559939a5caf88b',
    auditSha256:'bed0100a41c7ae8f22126b0c61b1b8b4231b5aa69e3e62bb08e85f84c1af5a26',auditBytes:5296869,fileBytes:573221717,
    windowSeconds:3668.678,wallSeconds:3670,cores:4,platform:'linux',node:'v20.20.2',
    judgePin:'eab29dee487535db27c7dcd4ebd66ea3b59add29938174e1dfb48f47568af45f',
    passed:45,failed:191,unproven:1436,notApplicable:0,
    reason:'December 5, 2026, the lead\'s word of 12:58 AM MT. The figures of this line are from one full pass of judge 8896e31 on head ba60f02, which the judge\'s author ran; the gate\'s author did not run it, has not seen the commit it ran on and has not held its audit.json. READ BY THIS GATE\'S READER at 504efe9 from the pass\'s own folder, in a dry reading that the judge\'s author ran once at 12:52:31 AM MT (not a gate run and not a verdict; its lines came to the gate\'s author by mail): 8245 files of 578,518,586 bytes, of which audit.json is 5,296,869 with the SHA-256 of this line; a window of 3668.678 s; the word INCOMPLETE; and, by the reader\'s own recount of the 1672 cells, 45 passed, 191 failed, 1436 unproven and 0 not applicable. STATED BY THE JUDGE\'S AUTHOR and not read by the gate: that the pass began at 11:48:33 PM MT on December 4 and ran on his commit 77904b50cde9451bc6d10472f3dc58ca1c5e6207, local and never pushed, whose one parent is ba60f02 and which differs from it only in tools/layoutcheck, that of 8896e31; that it printed "Layout, measured live: INCOMPLETE | source 77904b50cde9451bc6d10472f3dc58ca1c5e6207", "45 passed; 191 failed; 1436 unproven; 0 not applicable." and "Judge self-test: 153 fixture pages judged as written."; that 152 of 152 views were visited, none with a load fault; the 4 cores, linux and node v20.20.2; and the command\'s 3670 s, from two readings of his clock, good to a second or two and not timed. THE EXIT CODE WAS NOT CAPTURED: 1 is read from the judge\'s code (tools/layoutcheck/cli.mjs line 132, "return complete ? 0 : 1;") beside the printed word INCOMPLETE, and was given to the dry reading as read and not measured. This line was first held by commit a4beeab0db20f9eca0554592e4052fbd911936f5. Head ba60f02 differs from the tree of a4beeab in nothing under the 16 paths that the build reads (buildReads), and outside them in 9 files under kit, 19 under tools/layoutcheck (the judge of 8896e31) and 10 of the gate\'s own files under tools (by git between ba60f02 and a4beeab). This line says nothing of any commit after a4beeab. The pass is INCOMPLETE and is not offered as a pass: its figures are bounds for the next run and no more, the least cells judged 1672, the most not applicable 0, the time and the bytes'}),
  Object.freeze({judge:'8896e311798a581adc7e0acc98c99d874828f925',head:'ba60f02f5c84a1d9f5939a71fd559939a5caf88b',
    auditSha256:'da7b0104f9da2320e153c8f93bc867e5993637254558cc933d7bd65daf24f5e6',auditBytes:5300202,fileBytes:574564075,
    windowSeconds:3589.785,wallSeconds:3590.693,cores:4,platform:'linux',node:'v20.20.2',
    judgePin:'eab29dee487535db27c7dcd4ebd66ea3b59add29938174e1dfb48f47568af45f',
    passed:45,failed:191,unproven:1436,notApplicable:0,
    reason:'December 5, 2026, the lead\'s order of 2:41 AM MT. The figures of this line are the gate\'s own, printed in the reader\'s run of the whole gate (G7, item 8; the reader is the reviewer named in the limits above): "node tools/gate.mjs --phase 2" in /var/tmp/g7run at a4beeab0db20f9eca0554592e4052fbd911936f5 on his machine, from 1:34:34 AM to 2:39:23 AM MT, exit 1, a HOLD as it should be (alone, and 3889 s, by the lead\'s word). They are his: STATED by the reader from his log (6566 bytes, SHA-256 e430cf12ffcf77a6631d3c865d8ef1db9519524ec128e0b337ff627039347362), the log itself not seen by the gate author, who holds its 22 printed lines as the reader sent them and checked every figure of this line against them. From its line 13: "HOLD: layoutcheck — npm run layoutcheck -- --out=out/work/gate-two-v3Ehkx/layoutcheck exit 1; 3590.693 s; 1 of 1 commands left their own exit-1 receipt in this run (1 node processes reported); 45 passed; 191 failed; 1436 unproven; 0 not applicable (the same four by the gate\'s own recount of the 1672 cells in this run\'s audit.json)" and "measured by the gate for the next record line: 8248 files, 579864277 bytes under /var/tmp/g7run/out/work/gate-two-v3Ehkx/layoutcheck with audit.json (5300202 bytes, SHA-256 da7b0104f9da2320e153c8f93bc867e5993637254558cc933d7bd65daf24f5e6); audit.json gives a window of 3589.785 s". By the reader\'s own scripts on that folder (his, STATED): 8247 files listed in audit.json, each on disk with the listed length and SHA-256, 574564075 bytes, which with audit.json is the gate\'s 579864277 in 8248 files; the same four counts by his own count of 1672 cells; the 32 judge files equal to HEAD and the pin of this line; and the machine, in his words, 4 cores, linux, v20.20.2. Unlike the pass of the line above, this one was started by the gate itself and its exit code was taken by the gate\'s own receipt. The head named here is the product judged, as in the line above, and it is not where the gate ran: the gate ran at a4beeab, which the reader names as the subject commit of this audit. Between ba60f02 and a4beeab 0 files differ under the 16 paths that the build reads (buildReads), and between 8896e31 and a4beeab 0 files of tools/layoutcheck differ (both MEASURED by the gate\'s author, by git diff); by the reader\'s reading the fingerprint of dist was the same value in both passes, f18db64604a1434d9df1543d0cc2f6427f07c7b50e9701e4c4ecea6f8fdb2e34 in line 7 of this log (his, STATED). This line was first held by commit 28d9c7257df5cb81b487a5bba538af95bef79ae7, which differs from a4beeab in tools/phase-two-check.mjs and tools/phase-two-gate.test.mjs and in no other file. This line says nothing of any commit after 28d9c72. Counts can move by a clause between two passes of one product: in the pass of the line above cell IN-2/medium/text had its clause painted-cap-height satisfied, and in this pass unproven, with the reason "the still address does not lay out as the plain one: 136 items at the plain address, 131 at the still one"; 471 clauses passed there and 470 here; the cell is unproven in both, so no count of cells moved (the reader\'s finding, STATED to the gate\'s author by the lead; the cause is UNKNOWN and the judge\'s owner is ordered to find it). The pass is a HOLD and is not offered as a pass: its figures are bounds for the next run and no more, the least cells judged 1672, the most not applicable 0, the time and the bytes'}),
  Object.freeze({judge:'8896e311798a581adc7e0acc98c99d874828f925',head:'a4beeab0db20f9eca0554592e4052fbd911936f5',
    auditSha256:'da7b0104f9da2320e153c8f93bc867e5993637254558cc933d7bd65daf24f5e6',auditBytes:5300202,fileBytes:574564075,
    windowSeconds:3589.785,wallSeconds:3590.693,cores:4,platform:'linux',node:'v20.20.2',
    judgePin:'eab29dee487535db27c7dcd4ebd66ea3b59add29938174e1dfb48f47568af45f',
    passed:45,failed:191,unproven:1436,notApplicable:0,
    reason:'December 5, 2026, the lead\'s order of 3:29 AM MT on the reader\'s finding: the pass of the line above ran at a4beeab0db20f9eca0554592e4052fbd911936f5 and that line names ba60f02 as its head, so the gate printed "on ba60f02" for a pass made at a4beeab. This line corrects the head named in the line above and nothing else. It is the same run of the whole gate by the reader (G7, item 8), the same audit.json and the same figures, field for field but for head; no second pass was made, and the sources and the labels of the figures are in the reason of the line above and are not repeated here. Why the two heads are one product: between ba60f02f5c84a1d9f5939a71fd559939a5caf88b and a4beeab 0 files differ under the 16 paths that the build reads (buildReads; MEASURED by the gate\'s author, by git diff), and by the reader\'s reading the fingerprint of dist was the same value, f18db64604a1434d9df1543d0cc2f6427f07c7b50e9701e4c4ecea6f8fdb2e34, in this pass and in the pass whose audit.json is bed0100a41c7ae8f22126b0c61b1b8b4231b5aa69e3e62bb08e85f84c1af5a26, made on ba60f02 (his, STATED). The judge is that of 8896e31: 0 files of tools/layoutcheck differ between 8896e311798a581adc7e0acc98c99d874828f925 and a4beeab (MEASURED by the gate\'s author, by git diff). This line was written on commit 28d9c7257df5cb81b487a5bba538af95bef79ae7, which differs from a4beeab in tools/phase-two-check.mjs and tools/phase-two-gate.test.mjs and in no other file; the commit that adds this line changes those two files against 28d9c72 and no other. This line says nothing of any later commit. The pass is a HOLD and is not offered as a pass: its figures are bounds for the next run and no more, the least cells judged 1672, the most not applicable 0, the time and the bytes'}),
]);
// The own keys of the parent of every plain object, as the language gives them (node v20.20.2). A key beside these
// would be read through any record line that does not hold it.
const plainParentKeys=Object.freeze(['constructor','__defineGetter__','__defineSetter__','hasOwnProperty','__lookupGetter__','__lookupSetter__','isPrototypeOf','propertyIsEnumerable','toString','valueOf','__proto__','toLocaleString']);
// The SHA-256 of one record line as it was loaded, over its own keys and not over JSON, which leaves out a key that is
// not enumerable. For every own key, in the line's own order: the name, the kind of its value and the value, each written
// after its count of characters, so that no two lines make the same input. A line has such a hash only if it is plain
// data: a plain object and not a Proxy, frozen, its parent the plain one and that parent holding no key but the language's,
// every own key a name, enumerable and a plain value, the value being words, a finite number, or one table of the same
// kind inside the line, frozen too. Anything else is a fault and is thrown. (Frozen: a line that is not could be given
// other figures after its hash is printed. The reader's first small thing on b870381.)
export function recordLineHash(line){
  const hash=createHash('sha256'),feed=text=>hash.update(text,'utf16le');
  const extra=Reflect.ownKeys(Object.prototype).filter(k=>!plainParentKeys.includes(k));
  assert(extra.length===0,'the parent of every plain object holds a key that is not the language\'s, '+String(extra[0])+', which a line would give when read');
  const put=(o,where,inner)=>{
    assert(o!==null&&typeof o==='object'&&!types.isProxy(o)&&Object.getPrototypeOf(o)===Object.prototype,where+' is not a plain object');assert(Object.isFrozen(o),where+' is not frozen');
    const names=Reflect.ownKeys(o);feed('{'+names.length+':');
    for(const name of names){
      assert(typeof name==='string',where+' holds a key that is not a name');
      const d=Object.getOwnPropertyDescriptor(o,name),at=where+(inner?' key ':', key ')+name+',';
      assert(d.enumerable===true,at+' is not enumerable');assert('value' in d,at+' is not a plain value');
      const v=d.value,kind=typeof v;feed(name.length+':'+name+'=');
      if(kind==='string')feed('words '+v.length+':'+v);
      else if(kind==='number'){assert(Number.isFinite(v),at+' is not a finite number');const text=Object.is(v,-0)?'-0':String(v);feed('number '+text.length+':'+text);}
      else{assert(kind==='object'&&!inner,at+' is neither words, a finite number nor one table');put(v,at,true);}
      feed(';');
    }
    feed('}');
  };
  put(line,'the line',false);return hash.digest('hex');
}
// What the gate prints of a record it loaded: one line for each record line, with that hash, for a reader to hold against
// the table in tools/phase-two-gate.test.mjs (tools/PHASE-TWO-GATE.md says how). A record that is not a plain list of
// plain data, the list frozen too, has no such hash: the fault is printed in the hash's place, the other lines still print theirs, and the
// first fault is returned for the gate to hold on.
export function recordLinesLoaded(name,record){
  const lines=[];let fault=null;
  try{
    assert(Array.isArray(record)&&!types.isProxy(record)&&Object.getPrototypeOf(record)===Array.prototype,'it is not a plain list');
    const names=Reflect.ownKeys(record),n=record.length;
    assert(names.length===n+1&&names.every((k,i)=>k===(i===n?'length':String(i))),'the list holds other keys than its lines');assert(Object.isFrozen(record),'the list is not frozen');
    if(n===0)lines.push('Record lines loaded: '+name+' holds no line');
    for(let i=0;i<n;i++){
      const at=name+' line '+(i+1)+' of '+n,d=Object.getOwnPropertyDescriptor(record,String(i));
      try{
        assert('value' in d,'the line is not a plain value of the list');
        lines.push('Record line loaded: '+at+', SHA-256 '+recordLineHash(d.value)+' over its own keys, names and values');
      }catch(e){fault??=at+' is not plain data: '+e.message;lines.push('Record line loaded: '+at+', no hash: '+e.message);}
    }
  }catch(e){fault=name+' was not read as a record: '+e.message;lines.push('Record lines loaded: none of '+name+': '+e.message);}
  return {lines,fault};
}
export function layoutNeeds(record=layoutRecord,machine){
  const where='tools/phase-two-check.mjs (layoutRecord)';
  assert(Array.isArray(record),'No layout record in '+where);
  const floor={minutes:layoutLimitMinutes,bytes:layoutDiskBytes};
  if(record.length===0){
    const none='; no finished full pass of the judge is recorded in '+where;
    return {...floor,timeWords:'the provisional floor'+none,diskWords:floorDiskWords+none,
      line:'Layout judge figures: a time limit of '+floor.minutes+' minutes and '+floor.bytes+' bytes of free disk are the provisional floors'+none};
  }
  const whole=n=>Number.isSafeInteger(n)&&n>0,seconds=n=>typeof n==='number'&&Number.isFinite(n)&&n>0&&n<=7*24*3600;
  record.forEach((l,i)=>{
    const at='Line '+(i+1)+' of '+where;
    assert(l&&typeof l==='object'&&!Array.isArray(l),at+' is not a record line');
    assert(typeof l.reason==='string'&&l.reason.trim().length>=20,at+' gives no reason; a figure without one is a HOLD');
    assert(typeof l.judge==='string'&&/^[a-f0-9]{7,40}$/.test(l.judge)&&typeof l.head==='string'&&/^[a-f0-9]{40}$/.test(l.head),at+' does not name the judge commit and the 40-character head it judged');
    assert(typeof l.auditSha256==='string'&&/^[a-f0-9]{64}$/.test(l.auditSha256)&&whole(l.auditBytes),at+' does not give the SHA-256 and the length of audit.json');
    assert(whole(l.fileBytes)&&whole(l.fileBytes+l.auditBytes)&&whole(2*(l.fileBytes+l.auditBytes)),at+' does not give the bytes of the files the pass wrote');
    assert(seconds(l.windowSeconds)&&seconds(l.wallSeconds),at+' does not give window.seconds and the seconds of the whole command');
    assert(whole(l.cores)&&typeof l.platform==='string'&&l.platform.length>0&&typeof l.node==='string'&&/^v\d+\.\d+\.\d+$/.test(l.node),at+' does not give the cores, platform and node of the machine that ran the pass');
    assert(typeof l.judgePin==='string'&&/^[a-f0-9]{64}$/.test(l.judgePin),at+' does not give the SHA-256 of the judge\'s own files at the recorded pass (tools/layoutcheck without its test files)');
    assert(l.passPin===undefined||(typeof l.passPin==='string'&&/^[a-f0-9]{64}$/.test(l.passPin)&&l.passPin!==l.judgePin),at+' gives a passPin that is not another SHA-256 than its judgePin; the field is only for a pass that ran on other judge files');
    assert([l.passed,l.failed,l.unproven,l.notApplicable].every(n=>Number.isSafeInteger(n)&&n>=0)&&l.passed+l.failed+l.unproven>0,at+' does not give the four numbers of the recorded pass (passed, failed, unproven, notApplicable)');
  });
  assert(machine&&whole(machine.cores)&&typeof machine.platform==='string'&&machine.platform.length>0,'No reading of this machine\'s cores and platform');
  const l=record[record.length-1],passBytes=l.fileBytes+l.auditBytes,passSeconds=Math.max(l.windowSeconds,l.wallSeconds);
  const minutes=Math.max(floor.minutes,Math.ceil(2*passSeconds/60)),bytes=Math.max(floor.bytes,2*passBytes);
  const pass='the full pass of judge '+l.judge.slice(0,7)+' on '+l.head.slice(0,7)+' recorded in '+where+' ('+passSeconds+' s, '+passBytes+' bytes, '+l.cores+' cores, '+l.platform+')';
  const other=l.cores!==machine.cores||l.platform!==machine.platform;
  const words=(used,isFloor)=>other?'provisional, record from another machine (this machine: '+machine.cores+' cores, '+machine.platform+'): the larger of the floor and twice '+pass
    :isFloor?'the provisional floor, which is larger than twice '+pass:'twice '+pass;
  const timeWords=words(minutes,minutes===floor.minutes&&Math.ceil(2*passSeconds/60)<floor.minutes),diskWords=words(bytes,2*passBytes<floor.bytes);
  const ranOn=l.passPin===undefined?'':'. By the record line in force the recorded pass ran on other judge files ('+l.passPin+') than those required at HEAD ('+l.judgePin+'); the record gives the reason in words, which the gate cannot check';
  return {minutes,bytes,timeWords,diskWords,line:'Layout judge figures: a time limit of '+minutes+' minutes ('+timeWords+') and '+bytes+' bytes of free disk ('+diskWords+')'+ranOn};
}
export const limitMinutes=Object.freeze({build:15,test:15,determinism:15,enginecheck:15,routes:15,screens:15,layoutcheck:layoutLimitMinutes,guided:15});
const partsMinutes=15;
const graphics=new Set(['determinism','screens','guided']);
const unchanged='tracked files equal HEAD before and after';
const required=[...Object.keys(programs),unchanged,'private whole-film blockout','every part registered','judged list written'];
const deployed='blockout plays from the deployed address';
const informational=['config-null judged values','whole-product fields not specified by kit'];
const git=(...args)=>gitBytes(args).toString('utf8').trim();
const digest=b=>createHash('sha256').update(b).digest('hex');
export function disposition(rows){
  const expected=[...required,deployed,...informational];
  if(rows.length!==expected.length||expected.some(n=>rows.filter(r=>r.name===n).length!==1))return false;
  return rows.every(r=>r.name===deployed?r.state==='WITHHELD':informational.includes(r.name)?r.state==='INFO':r.state==='VERIFIED');
}
// Addenda are never edited; a new answer arrives as a new file. The withheld
// line stands only while these exact blobs are the whole of kit/addenda at HEAD.
// When an addendum is added, read the exception again and update this list in a
// commit of its own that says why.
export const addendaPins=Object.freeze({
  '001-partner-check.md':'61eef8c5de9d9074bd8a96bbb4e60bca17fa79c1',
  '002-partner-check-clarifications.md':'eae95e10bd5988b58dc76cb33a42a3a0a6b6ebfc',
  'README.md':'209fe7e548e8677b1eeae8ed01b23de2487ede28'
});
export function publication(tree,policy,log){
  // A later ruling must be reviewed, not silently overridden by an old WITHHELD.
  const found=new Map(tree.map(e=>[e.name,e]));
  assert.equal(found.size,tree.length,'Duplicate addendum name');
  for(const name of Object.keys(addendaPins))assert(found.has(name),'Addendum missing; read the publication exception again: '+name);
  for(const e of tree){
    assert(Object.hasOwn(addendaPins,e.name),'New addendum; read the publication exception again: '+e.name);
    assert(e.type==='blob'&&e.id===addendaPins[e.name],'Addendum changed; read the publication exception again: '+e.name);
  }
  assert.match(policy,/18\. Until Brandon answers, do not publish a public address\./);
  assert.match(log,/Real Vercel deployment unmeasured; disconnected and no public address authorized\./);
  return 'Publication withheld under 002; actual deployment/playback NOT verified. Logged publication exception; not blocking after Phase 0. Addenda 001, 002 and README match their pinned blobs.';
}
// Every child is node by absolute path. For npm it runs the npm-cli.js found
// beside node, with flags that pin the script shell and switch off user and
// global config. The environment is built from the fixed list, not inherited.
let liveDir=null;
// The home of one child: a new directory with the empty config, cache and data
// folders, made by the gate. Fails if the name is already there.
export function makeChildHome(runDir,name){
  const home=resolve(runDir,'home',name);mkdirSync(home);for(const d of homeFolders)mkdirSync(resolve(home,d));
  return home;
}
// The gate cannot vouch for a process that was started with a preload or other
// Node settings of the caller's: they run inside the gate itself.
// Called with no argument by the gate. A test passes the two values in one
// object, so that "not set" can be said without this process's own being read.
export function refuseCallerNodeSettings(caller={nodeOptions:process.env.NODE_OPTIONS,execArgv:process.execArgv}){
  const {nodeOptions,execArgv}=caller,set=[];assert(Array.isArray(execArgv),'No node options list');
  if(nodeOptions!==undefined&&nodeOptions!=='')set.push('NODE_OPTIONS='+nodeOptions);
  if(execArgv.length)set.push('node was started with '+execArgv.join(' '));
  assert(set.length===0,'The caller\'s Node settings reach the gate\'s own process: '+set.join('; ')+'. Start the gate as "node tools/gate.mjs --phase 2" with NODE_OPTIONS unset');
}
const liveRunner=(cmd,args,{timeout,receipt,home})=>{
  assert(liveDir,'No run directory');assert(home,'No home directory for the child');const {programs:p,env}=kit();
  return startChild(p,env,cmd,args,{runDir:liveDir,timeout,receipt,home});
};
// The node processes a script must have run, one per command of the reviewed
// script text: the script path and its arguments as the process itself reports
// them. "node --test <glob>" is one process per test file of HEAD.
export function expectedProcesses(name,extra,engineTests){
  return programs[name].split(' && ').flatMap((command,i,all)=>{
    const words=command.split(' ').concat(i===all.length-1?extra:[]);
    if(words[0]!=='node')return ['node_modules/.bin/'+words.join(' ')];
    if(words[1]!=='--test')return [words.slice(1).join(' ')];
    assert(words[2]==='src/engine/*.node-test.mjs'&&words.length===3&&engineTests.length>0,'No engine test file at HEAD');
    return engineTests;
  });
}
// The child's output and its exit code. Any exit but 0 throws, unless the caller names it as one it reads (the layout judge's 1).
function ended(cmd,args,runner,minutes,receipt,home,limitWords='',readable=[]){
  assert(Number.isFinite(minutes)&&minutes>0,'No time limit for '+cmd+' '+args.join(' '));
  const command=cmd+' '+args.join(' '),r=runner(cmd,args,{timeout:minutes*60*1000,receipt,home});
  if(!r||!Number.isInteger(r.pid)||r.pid<=0)throw new NotRun(command+' — child did not start: '+(r?.error?.message??'no process'));
  const output=((r.stdout??'')+'\n'+(r.stderr??'')).replace(/\x1b\[[0-9;]*m/g,'');
  if(r.error?.code==='ETIMEDOUT')throw Error(command+' — timed out after '+minutes+' minutes; '+(typeof r.group==='string'&&r.group?r.group:'its process group was not ended by the gate')+'; a timeout is a HOLD, never a pass'+(limitWords?'. The limit used was '+limitWords:''));
  if(r.error)throw Error(command+' — '+r.error.message);
  if(r.signal||(r.status!==0&&!readable.includes(r.status))){
    const lines=output.split('\n').map(s=>s.trim()).filter(Boolean);
    const unavailable=lines.find(s=>/Error: Below minimum free disk|executable (doesn.t exist|was not found)|Executable doesn't exist|Failed to launch chromium because executable/i.test(s));
    if(unavailable)throw new NotRun(command+' — producer exit '+r.status+': '+unavailable);
    const first=lines.find(s=>/Error:|INCOMPLETE|^FAIL\s|^❯ .*failed|^not ok\s|^× |^layoutcheck: /.test(s));
    // A child that stopped on an unproven reading says so in capitals; the HOLD names those lines, as the child printed them.
    const unproven=lines.filter(s=>/\bUNPROVEN\b/.test(s)&&s!==first).map(s=>JSON.stringify(s.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g,' ').slice(0,300)));
    throw Error(command+' — '+(r.signal?'signal '+r.signal:'exit '+r.status)+': '+(first??lines.at(-1)??'no output')+
      (unproven.length?'; unproven, as the child printed it (a HOLD, never a pass): '+unproven.slice(0,3).join(' | ')+(unproven.length>3?' | and '+(unproven.length-3)+' more':''):''));
  }
  return {output,status:r.status};
}
const completed=(...a)=>ended(...a).output;
// One vitest summary line: "Tests  25 passed | 4 skipped (29)". Skipped and todo
// tests are counted and printed apart; they are never added to passed. The gate
// knows four words on that line: passed, failed, skipped, todo. Any other word
// is a HOLD by rule and is named, because the gate cannot say what it counts
// (vitest 4.1.12 prints "1 expected fail" for a test marked it.fails).
const summaryWords=Object.freeze(['failed','passed','skipped','todo']);
function summary(lines,label){
  const found=lines.map(s=>s.trim()).filter(s=>s.startsWith(label)&&/^\s/.test(s.slice(label.length)));
  assert.equal(found.length,1,'No single "'+label+'" summary line in command output');
  const m=/^\s+(.+?)\s+\((\d+)\)$/.exec(found[0].slice(label.length));
  assert(m,'The "'+label+'" summary line is not counts and a total: '+found[0]);
  const counts={failed:0,passed:0,skipped:0,todo:0},seen=new Set();
  for(const part of m[1].split(' | ')){
    const c=/^(\d+) (.+)$/.exec(part);
    assert(c,'The "'+label+'" summary line is not counts and a total: '+found[0]);
    assert(summaryWords.includes(c[2]),'the "'+label+'" summary line holds "'+c[2]+'"; the gate knows only passed, failed, skipped and todo there, and any other word is a HOLD: '+found[0]);
    assert(!seen.has(c[2]),'Repeated count in "'+label+'" summary');seen.add(c[2]);counts[c[2]]=Number(c[1]);
  }
  assert.equal(counts.failed+counts.passed+counts.skipped+counts.todo,Number(m[2]),'"'+label+'" counts do not add up');
  assert(counts.failed===0&&counts.passed>0,'No completed test workload in command output');
  return {counts,text:counts.passed+' passed, '+counts.skipped+' skipped, '+counts.todo+' todo ('+m[2]+')'};
}
// The record of the test suite. Four things are recorded together, here and
// nowhere else:
//   skipped  the most tests the suite may leave unrun (skipped plus todo). A
//            broken test put under it.skip, or a name filter, still exits 0 and
//            only raises that count; above the number the test line is a HOLD.
//   ran      the least tests that must run (passed plus failed). An exclude
//            line, a narrower include or a deleted test file exits 0 with fewer
//            tests and no more skipped; below the number the line is a HOLD.
//   script   the package's test script, as package.json at HEAD gives it.
//   config   the SHA-256 at HEAD of each file that chooses which tests run:
//            vitest.config.ts, vite.config.ts, which it merges in, and every
//            local file those two load, directly or through another local
//            file (importClosure above). The gate computes that list itself
//            at every run. A file of the list that is missing here, a file
//            here that is no longer in the list, a changed hash, or a changed
//            script is a HOLD before the suite is started, and names the file.
//   commit   the commit the two counts were measured on (the lead's ruling of
//            December 4, 2026, 8:18 PM MT: a count is not carried to another
//            commit). The record lives in a file of the commit the gate runs
//            on, so it cannot name that commit itself; the gate holds the test
//            line, unstarted, unless the commit named is HEAD or an ancestor of
//            HEAD. Once any line names a commit the line in force must name one.
// To change any of them, add a line below with the new values and the reason.
// The last line is the one in force and must hold all four; every line must
// carry a reason, and a line without one makes the test line a HOLD.
export const suiteFiles=Object.freeze(['vite.config.ts','vitest.config.ts']);
// Every local file the two configuration files load, directly or through
// another local file: the whole local import closure, computed here from the
// files themselves (the lead's ruling of December 4, 2026, 8:05 PM MT; the
// reviewer changed a file that vite.config.ts imports and the test line still
// read VERIFIED). "has" says whether a path is a file of HEAD and "read" gives
// its text. What is followed: import and export-from statements that begin a
// line, and calls of import or require with one quoted name, wherever the
// name starts with "./" or "../". Any other name is taken for an
// installed package or a part of Node and is not followed. Cannot tell is a
// HOLD: a call whose argument is not one quoted name, a name starting with "#",
// a name that leaves the repository, or one that is no file of HEAD or could
// be more than one. Returns the paths in order.
const scriptKind=/\.(?:[cm]?[jt]s|[jt]sx)$/,endings=['.ts','.mts','.cts','.tsx','.js','.mjs','.cjs','.jsx','.json'];
export function importClosure(roots,has,read){
  const found=new Set(),queue=[...roots];
  for(const f of roots)assert(has(f),f+' is not a file of HEAD');
  while(queue.length){
    const file=queue.shift();if(found.has(file))continue;found.add(file);
    if(!scriptKind.test(file))continue;
    const text=read(file);assert(typeof text==='string','No text of '+file);
    assert(!/\b(?:setupFiles|globalSetup)\b/.test(text),file+' holds the word setupFiles or globalSetup; a setup file is loaded by name, not by import, and the gate does not follow it. It is a HOLD until the gate is taught to pin it');
    const names=[];
    for(const m of text.matchAll(/^[ \t]*import\s+(?:[\w$*{},\s]+?\s*from\s*)?['"]([^'"\n]*)['"]/gm))names.push(m[1]);
    for(const m of text.matchAll(/^[ \t]*export\s+(?:type\s+)?(?:\*(?:\s*as\s+[\w$]+)?|\{[^}]*\})\s*from\s*['"]([^'"\n]*)['"]/gm))names.push(m[1]);
    for(const m of text.matchAll(/\b(?:import|require)\s*\(\s*(?:(['"])([^'"\n]*)\1\s*\)|([^)]*))/g)){
      // Text that builds an import statement inside a quoted string is not a call: "import {x} from '+name" has no bracket here.
      assert(m[2]!==undefined,file+' loads a module by a name the gate cannot read ('+JSON.stringify((m[3]??'').trim().slice(0,60))+'); it cannot tell which file that is');
      names.push(m[2]);
    }
    for(const name of names){
      assert(!name.startsWith('#'),file+' imports '+JSON.stringify(name)+'; a name starting with "#" is mapped by package.json and the gate cannot tell which file that is');
      if(!/^(?:\.\.?\/|\/|file:)/.test(name))continue;
      assert(!/^(?:\/|file:)/.test(name),file+' imports '+JSON.stringify(name)+' by an absolute name; the gate cannot tell that it is a file of this repository');
      const parts=file.split('/').slice(0,-1);
      for(const part of name.split('/')){
        if(part==='.'||part==='')continue;
        if(part==='..'){assert(parts.length>0,file+' imports '+JSON.stringify(name)+', which leaves the repository');parts.pop();}else parts.push(part);
      }
      const base=parts.join('/'),tries=has(base)?[base]:[...endings.map(e=>base+e),...(/\.[cm]?js$/.test(base)?[base.replace(/js$/,'ts')]:[]),...endings.map(e=>base+'/index'+e)].filter(has);
      assert(tries.length===1,file+' imports '+JSON.stringify(name)+', which is '+(tries.length?'more than one file of HEAD ('+tries.join(', ')+')':'no file of HEAD')+'; the gate cannot tell what the test configuration loads');
      queue.push(tries[0]);
    }
  }
  return [...found].sort();
}
export const skippedRecord=Object.freeze([
  Object.freeze({skipped:93,reason:'December 4, 2026: "Tests  1 failed | 455 passed | 93 skipped (549)" on agent/phase-two-gate at 5db70e9 and "Tests  578 passed | 93 skipped (671)" on agent/phase-two-subject at 2315588 and 506f328; the skipped tests are witness tests that stand aside when their private evidence is absent'}),
  Object.freeze({skipped:93,ran:467,script:'vitest run',config:Object.freeze({'vite.config.ts':'3828c3b18f95303a0fb88a78ec4746bf3d065fdb5d803bbda3f02be17efbd92e','vitest.config.ts':'884c474c47d65e13269b1e21d3d5d503b1254478dc8fe7073605d223d7ca27eb'}),
    reason:'December 4, 2026, the lead\'s Job 6b of 7:18 PM: "Tests  1 failed | 466 passed | 93 skipped (560)" measured through the gate\'s launcher on the tree of commit 6f844426ff8fa53d350415eeb0715d9130aa7725 (parent ba5a997 on agent/phase-two-gate), so 467 tests ran and 93 stood aside; the one failure is src/film/case-state.test.ts. The script and the two hashes are those of HEAD at ba5a997. Raise the least when a branch with more tests is merged'}),
  Object.freeze({skipped:93,ran:467,script:'vitest run',config:Object.freeze({
    'tools/first-heart-assets.mjs':'c659cccd0c8f775fa7afb283810ac17b1602c4fb88599b4f47bf8b4329a737d3',
    'tools/first-site-document.mjs':'ce7d68ab5b8fa90a072c99dc82dca87a6c70459e16287171c624e4347d60084d',
    'tools/hosted-heart.mjs':'df4967454cdca42af21b12e5757b6e2cfd5a0a4c656bb946eda3a42746f1b154',
    'tools/pack-heart-fields.mjs':'1efa7fd4c795003d9286a04cb620068b54697168b549e35ba43a2236c70ec855',
    'vite.config.ts':'3828c3b18f95303a0fb88a78ec4746bf3d065fdb5d803bbda3f02be17efbd92e',
    'vitest.config.ts':'884c474c47d65e13269b1e21d3d5d503b1254478dc8fe7073605d223d7ca27eb'}),
    reason:'December 4, 2026, the lead\'s ruling of 8:05 PM MT on the reviewer\'s finding (a file that vite.config.ts imports was changed and the test line still read VERIFIED): the record now holds the whole local import closure of vite.config.ts and vitest.config.ts as the gate computes it, six files at commit ee89dbd09aa4d545d07e2afcde40704b6cb3edf8. Neither configuration file names a setup file or a global setup (both read at 8:04 PM MT). The two counts are unchanged; 467 and 93 stand until two parties state the same count for the G7 subject commit'}),
  Object.freeze({skipped:95,ran:1063,commit:'db0b3432e0a2ea91c76ae0826d79f9bb0c1bcd12',script:'vitest run',config:Object.freeze({
    'tools/first-heart-assets.mjs':'c659cccd0c8f775fa7afb283810ac17b1602c4fb88599b4f47bf8b4329a737d3',
    'tools/first-site-document.mjs':'ce7d68ab5b8fa90a072c99dc82dca87a6c70459e16287171c624e4347d60084d',
    'tools/hosted-heart.mjs':'df4967454cdca42af21b12e5757b6e2cfd5a0a4c656bb946eda3a42746f1b154',
    'tools/pack-heart-fields.mjs':'1efa7fd4c795003d9286a04cb620068b54697168b549e35ba43a2236c70ec855',
    'vite.config.ts':'3828c3b18f95303a0fb88a78ec4746bf3d065fdb5d803bbda3f02be17efbd92e',
    'vitest.config.ts':'884c474c47d65e13269b1e21d3d5d503b1254478dc8fe7073605d223d7ca27eb'}),
    reason:'December 4, 2026, the lead\'s word of 10:30 PM MT: " Test Files  121 passed | 1 skipped (122)" and "      Tests  1063 passed | 95 skipped (1158)", test exit 0 in 59.7 s, measured once by the gate\'s author at 10:21 PM MT through the gate\'s launcher on the tree of the commit named here, with nothing run beside it; the reviewer read the same Tests line on that tree at 10:25 PM MT (stated by the lead). The script and the six hashes are those of HEAD there, unchanged from the line above. Of the 95, 93 are the witness tests of the lines above, which stand aside when their private evidence is absent. The other two are the judge\'s two live tests in tools/layoutcheck/live.test.mjs, the one skipped file: "every fixture page is judged as written, in a real browser" and "a saved file that is altered after the visit is refused", both skipped unless LAYOUTCHECK_LIVE_FIXTURES=1. The layout line requires the work of the first from this run\'s audit.json instead; nothing stands in for the second. The two names were read in the file; the run printed no skipped names, so that these two make the 93 into 95 is the lead\'s statement and the sum'}),
  Object.freeze({skipped:95,ran:1309,commit:'504efe973b82c5e501bb6b7fece2f16fca917ced',script:'vitest run',config:Object.freeze({
    'tools/first-heart-assets.mjs':'c659cccd0c8f775fa7afb283810ac17b1602c4fb88599b4f47bf8b4329a737d3',
    'tools/first-site-document.mjs':'ce7d68ab5b8fa90a072c99dc82dca87a6c70459e16287171c624e4347d60084d',
    'tools/hosted-heart.mjs':'df4967454cdca42af21b12e5757b6e2cfd5a0a4c656bb946eda3a42746f1b154',
    'tools/pack-heart-fields.mjs':'1efa7fd4c795003d9286a04cb620068b54697168b549e35ba43a2236c70ec855',
    'vite.config.ts':'3828c3b18f95303a0fb88a78ec4746bf3d065fdb5d803bbda3f02be17efbd92e',
    'vitest.config.ts':'884c474c47d65e13269b1e21d3d5d503b1254478dc8fe7073605d223d7ca27eb'}),
    reason:'December 5, 2026, the lead\'s word of 12:58 AM MT: " Test Files  142 passed | 1 skipped (143)" and "      Tests  1309 passed | 95 skipped (1404)", test exit 0 in 64.6 s, measured once by the gate\'s author from 12:01:55 AM to 12:02:59 AM MT through the gate\'s launcher on the tree of the commit named here, with nothing run beside it. That tree holds the judge of 8896e31 and the product of ba60f02. The script and the six hashes are those of HEAD there, unchanged from the line above. The 95 by file, measured by the gate\'s author on December 5 at 1:44 AM MT with the runner\'s own report by file of the whole suite on the tree of a4beeab, run plainly and not through the gate\'s launcher (1404 tests, 1309 passed, 95 skipped, none failed; the reviewer read 93 in ten files and 2 in tools/layoutcheck/live.test.mjs, stated by the lead): 93 in ten files, tools/current-gallery-witness.test.mjs 19, tools/current-guide-witness.test.mjs 21, tools/current-manual-gate.test.mjs 3, tools/current-manual-witness.test.mjs 12, tools/current-outline-witness.test.mjs 22, tools/current-pacing-witness.test.mjs 4, tools/current-screen-witness.test.mjs 1, tools/phase-one-resources.test.mjs 2, tools/resource-measurement/ordinary-budgets.test.mjs 3 and tools/resource-subjects.test.mjs 6; and both tests of tools/layoutcheck/live.test.mjs'}),
]);
export function suiteRecord(record){
  assert(Array.isArray(record)&&record.length>0,'No recorded number of skipped tests');
  for(const [i,line] of record.entries()){
    assert(Number.isInteger(line?.skipped)&&line.skipped>=0,'Skipped-tests record line '+(i+1)+' holds no whole number');
    assert(typeof line.reason==='string'&&line.reason.trim().length>=20,'Skipped-tests record line '+(i+1)+' has no reason');
  }
  const last=record.at(-1),n=record.length;
  assert(Number.isInteger(last.ran)&&last.ran>0,'Skipped-tests record line '+n+' (the one in force) holds no least number of tests that must run');
  assert(typeof last.script==='string'&&last.script.length>0,'Skipped-tests record line '+n+' (the one in force) holds no test script');
  assert(last.config&&typeof last.config==='object'&&suiteFiles.every(f=>Object.hasOwn(last.config,f))&&
    Object.entries(last.config).every(([f,h])=>typeof h==='string'&&/^[a-f0-9]{64}$/.test(h)&&f.length>0&&!f.startsWith('/')&&!f.split('/').some(x=>x===''||x==='.'||x==='..')),
    'Skipped-tests record line '+n+' (the one in force) does not hold one SHA-256 for each of '+suiteFiles.join(' and ')+' and for each local file they load');
  assert(last.commit===undefined?record.every(l=>l.commit===undefined):typeof last.commit==='string'&&/^[a-f0-9]{40}$/.test(last.commit),
    'Skipped-tests record line '+n+' (the one in force) does not name the 40-character commit its counts belong to');
  return last;
}
export function skippedLimit(record){return suiteRecord(record).skipped;}
// Before the suite is started: the counts in force are not carried to a commit they were not measured on.
export function refuseCarriedCounts(head,holds,record=skippedRecord){
  const line=suiteRecord(record);if(line.commit===undefined)return;
  assert(typeof head==='string'&&/^[a-f0-9]{40}$/.test(head),'No reading of HEAD');
  assert(line.commit===head||(typeof holds==='function'&&holds(line.commit)===true),'the counts in force ('+line.ran+' run at least, '+line.skipped+' skipped at most) are recorded in tools/phase-two-check.mjs (skippedRecord) for commit '+line.commit+
    ', which is not HEAD ('+head+') and not an ancestor of it; a count is not carried to another commit. It is a HOLD until a new record line there gives the counts of this commit and the reason');
}
// THE REFUSAL (the lead's order of December 4, 2026, 11:12 PM MT, on the reviewer's
// finding). The head named by the layout line in force and HEAD may not differ
// in any file the build reads. If they do, the judge is not started and the
// layout line is a HOLD that names both commits and the files: the figures of
// a pass are not carried to a product the pass did not read.
// WHAT THE BUILD READS, as found on December 4, 2026, 11:14 PM MT, on the tree
// of e27321b (from which HEAD differed then only under tools/):
//  - by reading package.json: the build script is the four commands of
//    buildScript below, and they run tools/validate.mjs, tools/credits.mjs and
//    tools/route-files.mjs;
//  - by reading vite.config.ts: it loads tools/hosted-heart.mjs,
//    tools/first-heart-assets.mjs and tools/first-site-document.mjs, and two
//    of those load tools/pack-heart-fields.mjs;
//  - by one build with a plug-in that wrote down every module the bundler took
//    in: 131 modules, of which 106 lie under src and 13 under node_modules,
//    the rest being index.html, config/showcase.json, cut/DEFAULT-GRID.json
//    and modules the bundler makes itself; the first-document step loaded 63
//    more times, 62 under src and config/showcase.json; the style sheets name
//    one font under src and the fonts under public/fonts;
//  - by reading the seven tools files: they read config/showcase.json,
//    references/approved/MANIFEST.sha256 and the key files config names (both
//    under references/approved today), the *.field files under
//    src/world/heart, two licence files under src, dist, and node_modules.
// No tsconfig, postcss, browserslist or .env file is tracked, and
// vitest.config.ts is not read by the build. node_modules is not tracked: the
// two package files stand for it. None of the gate's own files and nothing of
// the judge (tools/layoutcheck, held by the judge pin) lies under the list, so
// no exception by name is needed. kit, parts, planning, pipeline, review,
// audio, the rest of tools, of cut and of references may differ.
// LIMITS OF THE LIST. It was made from one build's module lists and by
// reading. Two things are checked on every run before it is trusted: that
// package.json at HEAD still holds buildScript, and that every local file
// vite.config.ts loads at HEAD lies under the list; either failing is a HOLD.
// Not checked: a later import, by a file under src or by one of the seven
// tools files, of a file outside the list (as cut/DEFAULT-GRID.json is
// imported today), and a key file that config would name outside
// references/approved. Such a file can differ unseen until the closure of the
// build is read on every run (the first mend after G7).
export const buildScript='node tools/validate.mjs && vite build && node tools/credits.mjs && node tools/route-files.mjs --emit';
export const buildReads=Object.freeze(['src','config','public','index.html','package.json','package-lock.json','vite.config.ts','cut/DEFAULT-GRID.json','references/approved',
  'tools/validate.mjs','tools/credits.mjs','tools/route-files.mjs','tools/hosted-heart.mjs','tools/first-heart-assets.mjs','tools/first-site-document.mjs','tools/pack-heart-fields.mjs']);
// The files under buildReads that differ between two commits, by git's comparison of the two trees. A rename gives both names.
// A commit this checkout does not hold makes git fail, and that is a refusal: it is never "nothing differs".
export function productDiffers(from,to){
  for(const c of [from,to])assert(typeof c==='string'&&/^[a-f0-9]{40}$/.test(c),'Not a commit id');
  return gitBytes(['diff','--name-only','--no-renames','--no-ext-diff','-z',from,to,'--',...buildReads]).toString('utf8').split('\0').filter(Boolean);
}
// Before the judge is started. product(head named by the line, HEAD) gives {differs, closure}: the files of the list that differ,
// and the local files vite.config.ts loads at HEAD. The script and the list are looked at first: a stale list is not trusted to say "nothing differs".
export function refuseOtherProduct(line,product,script,head){
  if(!line)return;
  const where='tools/phase-two-check.mjs (layoutRecord)',list='the list of what the build reads in tools/phase-two-check.mjs (buildReads)',none='No reading of what differs between the head named in '+where+' and HEAD';
  assert(typeof line.head==='string'&&/^[a-f0-9]{40}$/.test(line.head),'The layout line in force in '+where+' does not name the 40-character head it judged');
  assert(typeof head==='string'&&/^[a-f0-9]{40}$/.test(head),'No reading of HEAD');
  assert(script===buildScript,'package.json at HEAD builds with '+JSON.stringify(script)+'; '+list+' was made for '+JSON.stringify(buildScript)+'. It is a HOLD until the list is made again for the new script');
  assert(typeof product==='function',none);
  const got=product(line.head,head),names=a=>Array.isArray(a)&&a.every(f=>typeof f==='string'&&f.length>0);
  assert(got&&names(got.differs)&&names(got.closure)&&got.closure.includes('vite.config.ts'),none);
  for(const f of got.closure)assert(buildReads.some(x=>f===x||f.startsWith(x+'/')),f+' is loaded by vite.config.ts at HEAD and is not in '+list+'. It is a HOLD until the list holds it');
  const d=got.differs,shown=8;
  assert(d.length===0,'the layout line in force in '+where+' names head '+line.head+'; HEAD ('+head+') differs from it in '+d.length+(d.length===1?' file':' files')+' that the build reads: '+
    d.slice(0,shown).join(', ')+(d.length>shown?' and '+(d.length-shown)+' more':'')+'. The figures of a pass are not carried to a product the pass did not read. It is a HOLD until a record line there holds a full pass of the judge on this product');
}
// Before the suite is started: the script and the two configuration files are the recorded ones.
export function refuseChangedSuite(script,config,record=skippedRecord){
  const line=suiteRecord(record),where='tools/phase-two-check.mjs (skippedRecord)',next='. It is a HOLD until a new record line there gives the new value and the reason';
  assert(script===line.script,'the package\'s test script is '+JSON.stringify(script)+', not the '+JSON.stringify(line.script)+' recorded in '+where+next);
  assert(config&&typeof config==='object','No reading of the files that choose which tests run');
  for(const f of suiteFiles)assert(typeof config[f]==='string','No reading of '+f);
  // The list is the gate's own reading of this HEAD; the record must hold the same files with the same hashes.
  for(const f of Object.keys(config).sort()){
    assert(Object.hasOwn(line.config,f),f+' is loaded by the test configuration (vite.config.ts or vitest.config.ts, directly or through another local file) and has no SHA-256 recorded in '+where+
      '; a file that can choose which tests run is not pinned'+next);
    assert(config[f]===line.config[f],f+' at HEAD has SHA-256 '+config[f]+', not the '+line.config[f]+' recorded in '+where+
      '; a file that chooses which tests run has changed'+next);
  }
  for(const f of Object.keys(line.config).sort())assert(Object.hasOwn(config,f),f+' is recorded in '+where+' and is no longer loaded by the test configuration; the files that choose which tests run have changed'+next);
}
export function verifyCpuOutput(name,log,source,record=skippedRecord){
  const lines=log.split('\n').map(s=>s.replace(/\r$/,''));
  if(name==='test'){
    const tests=summary(lines,'Tests'),files=summary(lines,'Test Files'),line=suiteRecord(record),limit=line.skipped,unrun=tests.counts.skipped+tests.counts.todo,ran=tests.counts.passed+tests.counts.failed;
    assert(unrun<=limit,'skipped or todo tests: '+unrun+', above the '+limit+' recorded in tools/phase-two-check.mjs (skippedRecord); a test may have been switched off. The number changes only with a new record line that gives the reason');
    assert(ran>=line.ran,'tests run: '+ran+', below the '+line.ran+' recorded in tools/phase-two-check.mjs (skippedRecord) as the least that must run; tests may have been left out without being skipped. The number changes only with a new record line that gives the reason');
    return 'tests '+tests.text+'; test files '+files.text+'; skipped and todo are not passes; '+unrun+' unrun, within the recorded '+limit+'; '+ran+' run, not below the recorded '+line.ran;
  }
  // The layout judge is not read here: its words alone verify nothing (see readLayoutPass).
  const marks={build:[/Config and \d+ approved hashes verified/,/Wrote and verified \d+ physical static entry files/],
    enginecheck:[/# tests [1-9]\d*/,/# fail 0/,/"fixture": "baseline"/,/"fixture": "v2"/],
    routes:[/Verified [1-9]\d* physical static entry files/]};
  assert(marks[name],'Not an approved CPU check: '+name);
  for(const stamp of marks[name])assert.match(log,stamp,'No completed '+name+' workload in command output');
  return '';
}
// ---- The live layout judge ----
// The lead's rulings of December 4, 2026 (8:55, 9:06 and 9:11 PM MT). The gate
// starts the judge with --out=<this run's directory>/layoutcheck, a folder the
// gate has seen to be absent, and then reads that folder itself. The layout
// line is VERIFIED only when all of these hold:
//   - the child exits 0 and the judge's own process left its receipt;
//   - exactly one whole line "Layout, measured live: complete | source <HEAD>"
//     and exactly one whole line "N passed; N failed; N unproven; N not
//     applicable." (none or two of either is a HOLD; the words "Layout
//     evidence:" of the earlier stored-evidence reader verify nothing);
//   - audit.json of this run: its SHA-256 is the one on the judge's "Audit:"
//     line; schema, commit, output folder and distribution are this run's; it
//     is a full pass; every file it lists is in the folder with its length and
//     SHA-256, and the folder holds the number of files and bytes it says;
//   - the gate's own recount: every cell of the configuration at HEAD is there
//     once, each cell settled from its own clauses (failed, else unproven,
//     else passed, else not applicable), and the four sums equal both the
//     counts in audit.json and the printed line;
//   - failed is 0, unproven is 0, at least one cell passed, no load fault, and
//     the word, the exit code and the numbers agree;
//   - the judge's self-test is in audit.json: one entry for each row of
//     tools/layoutcheck/fixtures/index.mjs at HEAD (counted by the gate), each
//     judged as written;
//   - the files audit.json names as the judge that ran ("judge": every tracked
//     file under tools/layoutcheck outside fixtures, test files too) are those
//     of HEAD, each by the SHA-256 of its committed bytes, hashed by the gate;
//   - the record's floors hold and the judge's own files are the recorded ones.
// The four numbers are on the gate's line whatever the verdict, whenever they
// could be read. Exit 1 is read for its numbers and can never verify. Limit,
// named: the gate recounts what audit.json says of each clause; it does not
// judge the pictures again.
export function judgePin(listing){
  assert(typeof listing==='string'&&listing.endsWith('\n'),'No listing of tools/layoutcheck at HEAD');
  const rows=listing.slice(0,-1).split('\n'),kept=rows.filter(r=>!r.endsWith('.test.mjs'));
  assert(kept.length>0&&rows.every(r=>/^[0-7]{6} (blob|commit) [a-f0-9]{40}\t./.test(r)),'The listing of tools/layoutcheck at HEAD is not one the gate can read');
  return digest(kept.map(r=>r+'\n').join(''));
}
// The pin leaves the judge's test files out, so a hashed file that loaded one would carry code outside the pin. A plain search, no parsing:
// the hashed files that hold the text ".test.". One file is left out by its name, tools/layoutcheck/README.md: it is prose, node cannot load it
// as code, and it names two test files in a sentence. Every other hashed file is searched, whatever its ending. Anything under
// tools/layoutcheck that is not a plain file is a fault.
export function judgeTestNames(listing,read){
  judgePin(listing);
  return listing.slice(0,-1).split('\n').filter(r=>!r.endsWith('.test.mjs')&&!r.endsWith('\ttools/layoutcheck/README.md')).map(r=>{
    assert(/^100(644|755) blob /.test(r),'Not a plain file under tools/layoutcheck at HEAD: '+r.slice(r.indexOf('\t')+1));
    return r.slice(r.indexOf('\t')+1);
  }).filter(p=>Buffer.from(read(p)).includes('.test.'));
}
// Every file under tools/layoutcheck as HEAD holds it, with the SHA-256 of its committed bytes.
export function judgeFiles(listing,read){
  judgePin(listing);
  return listing.slice(0,-1).split('\n').map(r=>{
    const path=r.slice(r.indexOf('\t')+1);
    assert(/^100(644|755) blob /.test(r),'Not a plain file under tools/layoutcheck at HEAD: '+path);
    return {path,sha256:digest(read(path))};
  });
}
// Read the source text of the one fixture table, never the judge's module.
// Its two reviewed dialects, and the tail of clause names the later one may carry, are described in PHASE-TWO-GATE.md. The implementation
// is at the end of this file so the gate's other published code addresses stand.
// Both readers refuse any row they cannot consume; neither searches for likely
// constructor calls, and neither trusts the fixture names given by the audit.
//
// The small prelude before the list supplies its naming helpers. Check its code
// before interpreting either grammar. The end of the list must end the module.
// A new declaration dialect needs its own review, not a smaller fixture count.
//
// The earlier list uses ordinary single-line fx entries with optional reasons.
// The later one adds literal window dimensions, wrapped rows and listed evidence.
// Evidence may itself contain brackets, comments' signs, strings and expressions
// written inside regex literals; none of those is another constructor.
//
// A returned list is complete, nonempty and contains no duplicate names.
// A refusal is passed back as a judge fault: no layout pass can then verify.
//
// This public entry point and the rest of the gate use no parser package.
export function fixtureNames(text){
  return sourceFixtureNames(text);
}
const layoutWords=Object.freeze(['complete','INCOMPLETE','PARTIAL RUN, NOT A VERDICT']);
const four=n=>n.passed+' passed; '+n.failed+' failed; '+n.unproven+' unproven; '+n.notApplicable+' not applicable';
// The gate's own count of the cells in audit.json.
export function layoutCells(report,cfg){
  const want=new Set(cfg.screens.flatMap(s=>Object.keys(cfg.layout.sizes).flatMap(z=>cfg.layout.limits.map(l=>s.code+'/'+z+'/'+l.id))));
  const n={passed:0,failed:0,unproven:0,notApplicable:0},seen=new Set();
  assert(Array.isArray(report.cells),'audit.json has no list of cells');
  for(const c of report.cells){
    assert(c&&typeof c.id==='string'&&want.has(c.id)&&!seen.has(c.id),'audit.json holds a cell that is no cell of the configuration at HEAD, or holds one twice: '+String(JSON.stringify(c?.id)).slice(0,120));
    seen.add(c.id);
    assert(Array.isArray(c.clauses)&&c.clauses.length>0&&c.clauses.every(k=>k&&typeof k.status==='string'&&Object.hasOwn(n,k.status)),'Cell '+c.id+' has a clause without one of the four results');
    const s=c.clauses.map(k=>k.status),own=s.includes('failed')?'failed':s.includes('unproven')?'unproven':s.includes('passed')?'passed':'notApplicable';
    assert(c.status===own,'Cell '+c.id+' is written as '+String(JSON.stringify(c.status)).slice(0,40)+' where its own clauses give '+own);
    n[own]++;
  }
  assert(seen.size===want.size,'audit.json holds '+seen.size+' cells; the configuration at HEAD has '+want.size+' (screens × sizes × limits)');
  return {...n,total:seen.size};
}
export function readLayoutPass({status,log,source,dist,cfg,out,pass,passFault,line,judge,judgeFault}){
  const where='tools/phase-two-check.mjs (layoutRecord)',faults=[],why=[];
  const part=(what,fn)=>{try{return fn();}catch(e){faults.push(e instanceof assert.AssertionError?e.message:what+': '+e.message);return null;}};
  const lines=String(log).split('\n').map(s=>s.replace(/\r$/,''));
  // The two lines. Whatever reads as one of them is counted, wherever it stands in its line.
  const verdict=part('The verdict line',()=>{
    const v=lines.filter(s=>s.includes('Layout, measured live'));
    assert(v.length===1,v.length+' lines read as the judge\'s verdict line ("Layout, measured live: ..."); exactly one is needed'+
      (lines.some(s=>s.includes('Layout evidence:'))?'. The words "Layout evidence:" are those of the earlier stored-evidence reader and verify nothing':''));
    const m=/^Layout, measured live: (.+) \| source ([a-f0-9]{40})$/.exec(v[0]);
    assert(m&&layoutWords.includes(m[1]),'The judge\'s verdict line is not one the gate can read: '+JSON.stringify(v[0].slice(0,200)));
    return {word:m[1],source:m[2]};
  });
  if(verdict)part('The source',()=>assert(typeof source==='string'&&verdict.source===source,'The judge\'s source '+verdict.source+' is not HEAD'));
  const printed=part('The result line',()=>{
    const r=lines.filter(s=>/\d+ passed; \d+ failed; \d+ unproven/.test(s));
    assert(r.length===1,r.length+' lines read as the judge\'s result line ("N passed; N failed; N unproven; N not applicable."); exactly one is needed');
    const m=/^(0|[1-9]\d*) passed; (0|[1-9]\d*) failed; (0|[1-9]\d*) unproven; (0|[1-9]\d*) not applicable\.$/.exec(r[0]);
    assert(m,'The judge\'s result line is not one the gate can read: '+JSON.stringify(r[0].slice(0,200)));
    const [passed,failed,unproven,notApplicable]=m.slice(1).map(Number);
    assert([passed,failed,unproven,notApplicable].every(Number.isSafeInteger),'A number on the judge\'s result line is out of range');
    return {passed,failed,unproven,notApplicable};
  });
  // This run's audit.json, read by the gate from the folder it gave the judge.
  let report=null,recount=null,files=null,selfTest=null,ran=null;
  const audit=part('audit.json',()=>{
    assert(!passFault,'The judge\'s output folder '+out+' could not be read: '+passFault);
    assert(pass&&Buffer.isBuffer(pass.audit)&&Array.isArray(pass.files),'No audit.json was written under '+out+' in this run');
    const sha=digest(pass.audit),named=lines.filter(s=>s.startsWith('Audit:'));
    assert(named.length===1&&named[0]==='Audit: '+out+'/audit.json sha256 '+sha,'The audit.json the gate read under '+out+' (SHA-256 '+sha+') is not the one named on a single "Audit:" line of the judge');
    const r=JSON.parse(pass.audit.toString('utf8'));
    assert(r&&typeof r==='object'&&!Array.isArray(r),'audit.json is not a record');
    report=r;return {sha,bytes:pass.audit.length};
  });
  if(report){
    part('The binding of audit.json',()=>{
      assert(report.schema==='cardiac-layout-live/1','audit.json is not of the schema cardiac-layout-live/1');
      assert(report.subject&&report.subject.commit===source,'audit.json is of commit '+String(report.subject?.commit).slice(0,40)+', not HEAD');
      assert(report.output===out,'audit.json was written for another output folder than this run\'s');
      assert(report.dist&&report.dist.before===dist&&report.dist.after===dist,'audit.json is of another distribution than this run\'s build ('+dist+')');
    });
    part('The visits in audit.json',()=>{
      const ids=cfg.screens.flatMap(s=>Object.keys(cfg.layout.sizes).map(z=>s.code+'/'+z));
      assert(report.partial===false,'audit.json is of a partial run; only a full pass is read');
      assert(Array.isArray(report.tuples)&&report.tuplesExpected===ids.length&&report.tuplesVisited===ids.length&&report.tuples.length===ids.length&&
        new Set(report.tuples.map(t=>t?.id)).size===ids.length&&report.tuples.every(t=>ids.includes(t.id)),
        'audit.json does not hold one visit for each of the '+ids.length+' screen and size pairs of the configuration at HEAD');
    });
    if(verdict)part('The verdict in audit.json',()=>assert(report.verdict===verdict.word&&report.complete===(verdict.word==='complete'),
      'audit.json says '+String(JSON.stringify(report.verdict)).slice(0,60)+' (complete: '+String(report.complete).slice(0,10)+') where the judge printed '+JSON.stringify(verdict.word)));
    files=part('The files listed in audit.json',()=>{
      const disk=new Map(pass.files.map(f=>[f.name,f])),sum=pass.files.reduce((n,f)=>n+f.bytes,0);
      assert(report.written&&report.written.filesBeforeTheAudit===pass.files.length&&report.written.bytesBeforeTheAudit===sum,'audit.json says the pass wrote '+report.written?.filesBeforeTheAudit+' files, '+
        report.written?.bytesBeforeTheAudit+' bytes before the audit; the gate finds '+pass.files.length+' files, '+sum+' bytes under '+out);
      const listed=[...report.selfTest.flatMap(t=>t.files),...report.tuples.flatMap(t=>[...t.files,...t.still.files,...t.reduced.files])];
      assert(listed.length>0,'audit.json lists no file');
      for(const f of listed){
        const on=f&&typeof f.name==='string'?disk.get(f.name):null;
        assert(on&&on.bytes===f.bytes&&on.sha256===f.sha256,'A file listed in audit.json is not under '+out+' with its listed length and SHA-256: '+String(f?.name).slice(0,120));
      }
      return {count:pass.files.length+1,bytes:sum+pass.audit.length,listed:listed.length};
    });
    selfTest=part('The judge\'s self-test',()=>{
      assert(judge&&Array.isArray(judge.fixtures)&&judge.fixtures.length>0,'No count of the judge\'s fixture pages at HEAD'+(judgeFault?': '+judgeFault:''));
      const t=report.selfTest;assert(Array.isArray(t)&&t.every(x=>x&&typeof x.fixture==='string'),'audit.json holds no self-test of the judge');
      const got=t.map(x=>x.fixture).sort(),want=[...judge.fixtures].sort();
      assert(got.length===want.length&&got.every((g,i)=>g===want[i]),'The judge\'s self-test in audit.json covers '+got.length+' fixture pages; tools/layoutcheck/fixtures/index.mjs at HEAD has '+want.length+
        ' by the gate\'s count, and the names must be the same');
      const bad=t.filter(x=>x.ok!==true||!Array.isArray(x.wrong)||x.wrong.length!==0);
      assert(bad.length===0,bad.length+' of '+want.length+' fixture pages were not judged as written in this run: '+bad.slice(0,3).map(x=>x.fixture).join(', '));
      return want.length;
    });
    ran=part('The judge\'s files in audit.json',()=>{
      assert(judge&&Array.isArray(judge.files)&&judge.files.length>0,'The judge\'s files at HEAD were not read'+(judgeFault?': '+judgeFault:''));
      const want=new Map(judge.files.filter(f=>!f.path.includes('/fixtures/')).map(f=>[f.path,f.sha256])),got=report.judge;
      assert(Array.isArray(got)&&got.every(f=>f&&typeof f.path==='string'&&typeof f.sha256==='string'),'audit.json does not name the files of the judge that ran');
      const other=got.find(f=>want.get(f.path)!==f.sha256)?.path??[...want.keys()].find(p=>!got.some(f=>f.path===p));
      assert(other===undefined&&got.length===want.size,'audit.json names '+got.length+' files as the judge that ran; they are not the '+want.size+
        ' tracked files under tools/layoutcheck outside fixtures as HEAD holds them, each by its SHA-256'+(other===undefined?'':': '+String(other).slice(0,120)));
      return want.size;
    });
    recount=part('The recount',()=>{
      const n=layoutCells(report,cfg),c=report.counts;
      assert(c&&['passed','failed','unproven','notApplicable','total'].every(k=>c[k]===n[k]),'The gate\'s recount of the cells in this run\'s audit.json ('+four(n)+') is not the count audit.json gives');
      return n;
    });
    if(recount&&printed)part('The recount',()=>assert(four(recount)===four(printed),'The gate\'s recount of the cells in this run\'s audit.json ('+four(recount)+') is not what the judge printed'));
    part('The load faults',()=>{
      const f=report.tuples.filter(t=>!Array.isArray(t.faults)||t.faults.length>0).map(t=>t.id),told=report.tuplesWithFaults;
      assert(Array.isArray(told)&&told.length===f.length&&f.every((id,i)=>told[i]===id),'audit.json names '+(Array.isArray(told)?told.length:'no list of')+' visits with load faults; the gate counts '+f.length);
      assert(f.length===0,f.length+' screen and size pairs had load faults: '+f.slice(0,5).join(', '));
    });
  }
  // The verdict. The word, the exit code and the numbers must agree.
  const n=printed??recount,bad=n?n.failed>0||n.unproven>0:false;
  if(status!==0)why.push('the judge exited '+status+'; that exit is read for its numbers and can never verify');
  if(verdict&&verdict.word!=='complete')why.push('the judge\'s word is '+JSON.stringify(verdict.word)+', not "complete"');
  if(verdict&&(status===0)!==(verdict.word==='complete'))why.push('exit '+status+' beside the word '+JSON.stringify(verdict.word)+': the two disagree');
  if(bad)why.push(n.failed+' failed and '+n.unproven+' unproven cells');
  if(bad&&(verdict?.word==='complete'||status===0))why.push('a passing '+(verdict?.word==='complete'?'word':'exit code')+' beside '+n.failed+' failed and '+n.unproven+' unproven cells: the verdict and the numbers disagree');
  if(n&&n.passed===0)why.push('no cell passed');
  const judged=n?n.passed+n.failed+n.unproven:null;let least=null,most=null;
  if(!judge||!Array.isArray(judge.naming))why.push('the judge\'s own files at HEAD were not searched for the name of a test file'+(judgeFault?': '+judgeFault:''));
  else if(judge.naming.length)why.push('a judge file at HEAD holds the text ".test." ('+judge.naming.join(', ')+'): the judge\'s test files are outside the recorded files, and a file that loads one would carry code the record does not name');
  if(!line)why.push('no finished full pass of the judge is recorded in '+where+'; without the recorded least of cells judged and most not applicable the layout line cannot be VERIFIED');
  else{
    least=line.passed+line.failed+line.unproven;most=line.notApplicable;
    if(!judge||judge.pin!==line.judgePin)why.push('the judge\'s own files at HEAD (tools/layoutcheck without its test files: '+(judge?'SHA-256 '+judge.pin:'not read'+(judgeFault?', '+judgeFault:''))+') are not those '+(line.passPin===undefined?'of the recorded pass':'the record requires')+' ('+line.judgePin+
      '); a changed judge needs a fresh recorded pass. It is a HOLD until a new line in '+where+' gives the new value and the reason');
    if(n&&judged<least)why.push('cells judged (passed, failed and unproven together): '+judged+', below the '+least+' recorded in '+where+' as the least; a pass cannot be had by judging less. The number changes only with a new record line that gives the reason');
    if(n&&n.notApplicable>most)why.push('cells not applicable: '+n.notApplicable+', above the '+most+' recorded in '+where+' as the most; a pass cannot be had by judging less. The number changes only with a new record line that gives the reason');
  }
  const same=printed&&recount&&four(printed)===four(recount);
  const numbers=printed?four(printed)+(same?' (the same four by the gate\'s own recount of the '+recount.total+' cells in this run\'s audit.json)':' (as the judge printed them)')
    :recount?four(recount)+' (the gate\'s recount of this run\'s audit.json; the judge\'s own line could not be read)':'the four numbers could not be read';
  const seconds=report&&typeof report.window?.seconds==='number'&&Number.isFinite(report.window.seconds)?report.window.seconds:null;
  const measures=files&&audit?'; measured by the gate for the next record line: '+files.count+' files, '+files.bytes+' bytes under '+out+' with audit.json ('+audit.bytes+' bytes, SHA-256 '+audit.sha+')'+
    (seconds===null?'':'; audit.json gives a window of '+seconds+' s'):'';
  const all=[...why,...faults];
  if(all.length)return {verified:false,numbers:n,text:numbers+'; not verified: '+all.join('; ')+measures};
  return {verified:true,numbers:n,text:'source equals HEAD; '+numbers+'; '+judged+' cells judged, not below the recorded least of '+least+'; '+n.notApplicable+' not applicable, not above the recorded most of '+most+
    '; the judge\'s self-test in this run: '+selfTest+' of '+selfTest+' fixture pages judged as written, the pages counted by the gate at HEAD; the judge\'s own files are those '+(line.passPin===undefined?'of the recorded pass ('+line.judgePin+')':'the record requires ('+line.judgePin+
    '), which are not the files the recorded pass ran on ('+line.passPin+'); the record line gives the reason')+'; the '+ran+' files audit.json names as the judge that ran are those of HEAD, each by its SHA-256; '+files.listed+' listed files read back with their lengths and SHA-256; no load fault'+measures};
}
export function validatePartRoster(r,cfg,baseline){
  assert.equal(new Set(cfg.parts.map(p=>p.id)).size,cfg.parts.length,'Duplicate configured part');
  const roster=xs=>xs.map(p=>p.id+':'+p.unit).sort();
  assert.deepEqual(roster(r.parts),roster(cfg.parts),'Part roster mismatch');
  const units=new Set(cfg.units.map(u=>u.id));
  assert(cfg.parts.every(p=>units.has(p.unit)),'Unknown part unit');
  for(const id of roster(baseline.parts))assert(roster(r.parts).includes(id),'Baseline part missing or reassigned: '+id);
}
function parts(){
  const r=JSON.parse(committed('parts/PARTS.json')),cfg=JSON.parse(committed('config/showcase.json'));
  const baseline='f1bb547d2c83a203fd79dd62936315ee328b6aec';
  assert.equal(r.baseline.revision,baseline,'Unregistered parts baseline');
  validatePartRoster(r,cfg,JSON.parse(git('show',baseline+':config/showcase.json')));
  const log=completed('node',['tools/parts.mjs','--phase=2','--source-proof'],liveRunner,partsMinutes,undefined,makeChildHome(liveDir,'parts'));
  const first=log.split('\n')[0];assert(first.startsWith('Inventory: '+r.parts.length+' stand-ins across '+cfg.units.length+' units;'));
  return first+' Registration only, not a finished-parts claim.';
}
// The lines printed before the first child: the programs and the complete child environment.
export function programLines(p,env,browser){
  return ['Programs (absolute, resolved before the first child): node '+p.node+' '+process.version+'; npm '+p.npm+' '+p.npmVersion+
        '; git '+p.git+'; script shell '+scriptShell+'; ffprobe '+(p.ffprobe??'not found in '+systemPath.join(', '))+'; browser '+browser,
      'Child environment (complete; npm adds its own npm_* variables): '+Object.entries(env).map(([k,v])=>k+'='+v).join(' ')+
        '. From the caller by name: '+(callerVariables.join(', ')||'nothing')+'. Fixed: PATH (node directory, '+systemPath.join(', ')+'), '+Object.keys(fixedVariables).join(', ')+
        '. For each npm or node child, and for the browser asked for its version above, '+Object.keys(homeVariables('')).join(', ')+
        ' are replaced: HOME is out/work/gate-two-<run>/home/<check>, a new directory the gate makes holding only empty .config, .cache and .local/share folders, and it is left in place. '+
        'The caller\'s home directory, XDG_* variables, FONTCONFIG_FILE, FONTCONFIG_PATH and every other font variable reach no child. git and ffprobe run with HOME='+fixedVariables.HOME+'.',
      'Each "npm ..." below is started as: '+p.node+' '+p.npm+' '+npmFlags('out/work/gate-two-<run>').join(' ')+' ...',
      'Process receipts: every node process a script starts loads tools/phase-two-witness.mjs first ('+receiptVariable+
        '=out/work/gate-two-<run>/receipts/<check>-<nonce>.jsonl) and appends its arguments and exit code there when it exits. No check is VERIFIED on printed words or an exit code alone.'];
}
const ignoredOutputs=['out/work/gate-two-x','out/work/guide-visitor-x','dist/index.html'];
const liveIO={
  // Resolved and printed before the first child. Throws when node, npm or git
  // cannot be pinned, and then no check runs.
  programs(){
    refuseCallerNodeSettings();
    const {programs:p,env}=kit();
    // The run directory is made here, before the browser is asked for its version: that child gets a home too.
    // The gate writes only under ignored paths and removes nothing.
    assert.equal(git('check-ignore',...ignoredOutputs),ignoredOutputs.join('\n'),'Gate output paths are not all ignored');
    mkdirSync('out/work',{recursive:true});assert.equal(realpathSync('out/work'),resolve('out/work'),'Redirected private work directory');
    liveDir=mkdtempSync('out/work/gate-two-');mkdirSync(liveDir+'/receipts');mkdirSync(liveDir+'/home');
    return programLines(p,env,browserVersion(p,env,makeChildHome(liveDir,'browser')));
  },
  // The two files that choose which tests run, as HEAD holds them.
  testConfig(){
    const tracked=new Set(gitBytes(['ls-tree','-r','-z','--name-only','HEAD']).toString('utf8').split('\0').filter(Boolean));
    return Object.fromEntries(importClosure(suiteFiles,f=>tracked.has(f),committed).map(f=>[f,digest(committedBytes(f))]));
  },
  freeBytes(dir){assert(dir===liveDir,'Free disk is read for this run\'s directory only');return freeDiskBytes(dir);},
  machine:()=>({cores:availableParallelism(),platform:process.platform,node:process.version}),
  // The layout judge: its output folder before and after, and its own files and fixture rows as HEAD holds them.
  prepareLayout:prepareJudgeOutput,readLayout:readJudgeOutput,
  judge(){
    const listing=gitBytes(['ls-tree','-r','HEAD','--','tools/layoutcheck']).toString('utf8');
    return {pin:judgePin(listing),fixtures:fixtureNames(committed('tools/layoutcheck/fixtures/index.mjs')),naming:judgeTestNames(listing,committedBytes),files:judgeFiles(listing,committedBytes)};
  },
  // Whether a commit is an ancestor of HEAD: git's best common ancestor of the two is then the commit itself.
  holds(commit){assert(/^[a-f0-9]{40}$/.test(commit),'Not a commit id');return git('merge-base',commit,'HEAD')===commit;},
  // For the refusal above: what differs between a commit and HEAD in the files the build reads, and the local files vite.config.ts loads as HEAD holds them.
  product(commit,head){
    const tracked=new Set(gitBytes(['ls-tree','-r','-z','--name-only','HEAD']).toString('utf8').split('\0').filter(Boolean));
    return {differs:productDiffers(commit,head),closure:importClosure(['vite.config.ts'],f=>tracked.has(f),committed)};
  },
  context(){
    assert(liveDir,'No run directory');
    const root=process.cwd(),before=checkoutEqualsHead(root);refuseLocalOverrides(root);
    return {pkg:JSON.parse(committed('package.json')),cfg:JSON.parse(committed('config/showcase.json')),source:before.head,dir:liveDir,before};
  },
  recheck(ctx){
    const after=checkoutEqualsHead(process.cwd());assert.deepEqual(after,ctx.before,'HEAD or the tracked file list changed during the run');
    return after.files+' tracked working files hashed against HEAD '+after.head+' before the first child and after the last; no assume-unchanged or skip-worktree bit; ignored directories such as node_modules are not covered';
  },
  prepare:prepareObservation,read:readObservation,parts,
  // One new home directory per check, beside its receipt file.
  prepareReceipts:(dir,name)=>Object.assign(prepareReceipts(dir,name,randomBytes(16).toString('hex')),{home:makeChildHome(dir,name)}),
  readReceipts:(name,q,extra,code)=>readReceipts(q,process.cwd(),expectedProcesses(name,extra,
    gitBytes(['ls-tree','-z','--name-only','HEAD','src/engine/']).toString('utf8').split('\0').filter(n=>n.endsWith('.node-test.mjs'))),code),list:currentList,ledger:()=>committedBytes('kit/PROGRESS.md'),
  prepareBuild,readBuild,fingerprint:()=>distFingerprint('dist'),
  publication:()=>publication(gitBytes(['ls-tree','-z','HEAD:kit/addenda']).toString('utf8').split('\0').filter(Boolean).map(e=>{
      const tab=e.indexOf('\t'),[,type,id]=e.slice(0,tab).split(' ');return {name:e.slice(tab+1),type,id};}),committed('kit/addenda/002-partner-check-clarifications.md'),committed('kit/evidence/PHASE-0.md')),
  film:()=>checkPrivateFilm(committed('kit/PROGRESS.md'),process.env.CARDIAC_PHASE2_BLOCKOUT_DIR)
};
// Injection is a module-level testing seam only. The CLI has no fake-runner
// flag, configuration selector or receipt-only alternative to the eight commands.
export function checkPhaseTwo({runner=liveRunner,io=liveIO,print=console.log,record=skippedRecord,layout=layoutRecord}={}){
  const rows=[];const emit=(name,state,detail)=>{rows.push({name,state});print(state+': '+name+' — '+detail);};
  const perform=(name,fn,state='VERIFIED')=>{
    try{const detail=fn();assert(typeof detail==='string'&&detail.length>0,'Missing synchronous check result');emit(name,state,detail);}
    catch(e){emit(name,e instanceof Unavailable?'UNAVAILABLE ON THIS MACHINE':e instanceof NotRun?'NOT RUN':'HOLD',e.message);}
  };
  let preflight,ctx,built=null;
  try{for(const line of io.programs())print(line);ctx=io.context();}catch(e){preflight=e;}
  // The layout judge's two figures: the floors, or the record of its last finished full pass. Cannot tell is a HOLD on its line.
  // The two records as loaded, line by line, before anything else reads them. A record that is not plain data is not used and is
  // not read again: its check is a HOLD and is not started.
  const loaded={layout:recordLinesLoaded('layoutRecord',layout),suite:recordLinesLoaded('skippedRecord',record)};
  let needs=null,needsFault=null;
  if(loaded.layout.fault)needsFault=Error(loaded.layout.fault);
  else try{needs=layoutNeeds(layout,layout.length?io.machine():null);}catch(e){needsFault=e;}
  const limits={...limitMinutes,...(needs?{layoutcheck:needs.minutes}:{})};
  print('Child time limits in minutes (a timeout is a HOLD): '+Object.entries(limits).map(([n,m])=>n+' '+m).join(', ')+
    '. Free disk needed before layoutcheck is started (less is a HOLD): '+(needs?needs.bytes:layoutDiskBytes)+' bytes');
  print(needs?needs.line:'Layout judge figures: none; '+needsFault.message+'. layoutcheck will not be started');
  for(const line of [...loaded.layout.lines,...loaded.suite.lines])print(line);
  const clean=()=>{if(preflight)throw preflight;};
  for(const [name,script] of Object.entries(programs)){
    perform(name,()=>{
      clean();assert.equal(ctx.pkg.scripts[name],script,'Named command changed; review its implementation before running');
      const browser=graphics.has(name),args=name==='test'?['test']:['run',name];
      const dir=name==='guided'?'out/work/guide-visitor-'+ctx.source.slice(0,7)+'-native':ctx.dir+'/'+name;
      if(name==='determinism')args.push('--','--fixture=proof','--out='+dir);
      // A test marked "only" at HEAD fails the run instead of quietly skipping the rest.
      if(name==='test')args.push('--','--allowOnly=false');
      if(name==='screens'||name==='layoutcheck')args.push('--','--out='+dir);
      const usesDist=browser||['routes','layoutcheck'].includes(name),command='npm '+args.join(' ');
      // The suite is not started when its script or the files that choose its tests are not the recorded ones.
      if(name==='test'){try{assert(!loaded.suite.fault,loaded.suite.fault);refuseChangedSuite(ctx.pkg.scripts.test,io.testConfig(),record);refuseCarriedCounts(ctx.source,c=>io.holds(c),record);}catch(e){throw Error(command+' — not started: '+e.message);}}
      // The layout judge is not started on a disk it would fill: read just before it, after the other checks have written.
      // Its output folder must be absent: the gate looks itself, so what it reads afterwards was written in this run.
      let judgeOut=null;
      if(name==='layoutcheck'){
        let free;try{
          if(needsFault)throw needsFault;
          // The line in force is not carried to another product: asked before anything of the judge is prepared.
          refuseOtherProduct(layout.length?layout[layout.length-1]:null,typeof io.product==='function'?(c,h)=>io.product(c,h):undefined,ctx.pkg.scripts.build,ctx.source);
          judgeOut=io.prepareLayout(dir);free=io.freeBytes(ctx.dir);refuseShortDisk(free,ctx.dir,needs.bytes,needs.diskWords);}catch(e){throw Error(command+' — not started: '+e.message);}
      }
      const observation=browser?io.prepare(name,dir,ctx.cfg):name==='build'?io.prepareBuild():null;
      let receipts=null;
      try{
        receipts=io.prepareReceipts(ctx.dir,name);
        // The distribution is fingerprinted before and after every check that uses it.
        const distBefore=usesDist&&built?io.fingerprint():null,start=Date.now();
        const judging=name==='layoutcheck',run=ended('npm',args,runner,limits[name],receipts.path,receipts.home,judging?needs.timeWords:'',judging?[1]:[]),log=run.output,finish=Date.now();
        // Printed words and an exit code are not enough for any of the eight.
        const receipt=()=>{
          let told;try{told=io.readReceipts(name,receipts,args.slice(args.indexOf('--')+1||args.length),run.status);assert(typeof told==='string'&&told.length>0,'No process receipts');}
          catch(e){throw Error(command+' — exit '+run.status+' and its printed lines are not credited: '+e.message);}
          return told;
        };
        // Run the named commands even after a failure, but never credit stale dist.
        if(usesDist){
          assert(built&&rows.some(r=>r.name==='build'&&r.state==='VERIFIED'),command+' — current build did not pass');
          assert(distBefore===built.fingerprint&&io.fingerprint()===built.fingerprint,command+' — distribution differs from this build');
        }
        if(judging){
          // The judge's exit 1 is read for its numbers. Without the judge's own receipt nothing of it is read at all.
          const early=receipt();
          let got;try{
            let pass=null,passFault=null,judge=null,judgeFault=null;
            try{pass=io.readLayout(judgeOut);}catch(e){passFault=e.message;}
            try{judge=io.judge();}catch(e){judgeFault=e.message;}
            got=readLayoutPass({status:run.status,log,source:ctx.source,dist:built.fingerprint,cfg:ctx.cfg,out:resolve(dir),pass,passFault,line:layout.length?layout[layout.length-1]:null,judge,judgeFault});
          }catch(e){throw Error(command+' — output validation failed: '+e.message);}
          const text=command+' exit '+run.status+'; '+((finish-start)/1000).toFixed(3)+' s; '+early+'; '+got.text;
          if(!got.verified)throw Error(text);
          return text;
        }
        let detail='';try{
          if(browser)detail=io.read(name,observation,ctx.cfg,{source:ctx.source,dist:built.fingerprint,index:built.index},start,finish);
          else{
            detail=verifyCpuOutput(name,log,ctx.source,record);
            if(name==='build'){
              const b=io.readBuild(observation);assert.match(b.fingerprint,/^[a-f0-9]{64}$/);assert.match(b.index,/^[a-f0-9]{64}$/);
              built=b;detail=b.files+' dist files written in this run ('+b.how+'); fingerprint '+b.fingerprint;
            }
          }
          assert(typeof detail==='string'&&(detail.length>0||!browser));
        }catch(e){throw Error(command+' — output validation failed: '+e.message);}
        const told=receipt();
        return command+' exit 0; '+((finish-start)/1000).toFixed(3)+' s; '+told+(detail?'; '+detail:'');
      }finally{observation?.close?.();receipts?.close?.();}
    });
  }
  perform(unchanged,()=>{clean();return io.recheck(ctx);});
  perform(deployed,io.publication,'WITHHELD');
  perform('private whole-film blockout',io.film);
  perform('every part registered',()=>{clean();return io.parts();});
  let list,error;try{list=io.list();}catch(e){error=e;}
  const resolved=()=>{if(error)throw error;return list;};
  perform(informational[0],()=>resolved().nulls.length+' explicit null value(s): '+list.nulls.join(', '),'INFO');
  perform(informational[1],()=>resolved().unspecifiedCount+' fields in two recordings: pixel size, capture rate and frame count, each.','INFO');
  perform('judged list written',()=>{
    const l=resolved(),read=matchJudgedList(io.ledger(),l.block);
    assert(read&&read.sha256===digest(l.block)&&read.bytes===Buffer.byteLength(l.block)&&read.rows===l.rows.length,'The ledger\'s block was not read as the generated block');
    return l.rows.length+' exact planned views; the ledger\'s judged-list block: SHA-256 '+read.sha256+', '+read.bytes+' bytes, '+read.rows+' rows (read from the ledger\'s own bytes, which equal the generated block byte for byte; not a hash of the ledger file); the block is the first table in the file; not actual judgments';});
  const ok=disposition(rows);
  print((ok?'Phase 2 obligations satisfied with publication WITHHELD; no live playback claim.':'HOLD: Phase 2 did not pass.')+' Private blockout checked without recording or re-encoding; no public address started.');
  return ok;
}

const oldKey='\\[(?:count|one|sheets|chips|text|runs|touch|wings|cap|stage|hair)\\]: ';
const oldStatus=oldKey+'[SFU]',rowWords=oldKey+"'(?:[\\x20-\\x26\\x28-\\x5b\\x5d-\\x7e]|\\\\')*'";
const fixtureRow=new RegExp("^  fx\\('([a-z0-9-]+)', '(wide|medium|phone|tablet)', \\{(?:"+oldStatus+"(?:, "+oldStatus+")*)?\\}(?:, (?:zero|\\{"+rowWords+"(?:, "+rowWords+")*\\}))?\\),?$");
// A row is data, but its constructor decides its name. Recognise the two reviewed
// declaration preludes (nonempty, non-comment lines in order); the later one may end one statement with the tail of clause names
// that clauseTail, at the end of this file, reads, and with nothing else. Do not run even a naming helper. A new helper or a new statement before/after the array is a HOLD.
// The following are digests of the preludes alone, the later one's taken without its tail, NOT of the fixture rows.
const gPrelude='21df943a115de7f6ee79fecf5229b684c5b269d91b109b950afa436b779ac784';
const e95Prelude='f3b133cd84f896b7bc257243c80ed0932b002e892a52ad4165f8a17f611797c0';
function newerFixtureRows(body,first,file,more){
  let at=0;
  const stop=why=>{throw Error('Line '+(first+body.slice(0,at).split('\n').length-1)+' of '+file+': '+why);};
  const space=()=>{while(body[at]===' '||body[at]==='\n')at++;};
  const take=s=>{space();if(!body.startsWith(s,at))return false;at+=s.length;return true;};
  const need=s=>{if(!take(s))stop('wanted '+s+' in a fixture row');};
  const match=(re,why)=>{space();re.lastIndex=at;const m=re.exec(body);if(!m)stop(why);at=re.lastIndex;return m[0];};
  const words=()=>match(/'(?:[^\x00-\x1f'\\]|\\['\\])*'/y,'wanted a single-quoted fixture literal');
  const keys=new RegExp('(?:stage|chips|hair|edge|one|touch|wings|hover|sheets|text|square|runs|cap|count'+more.map(k=>'|'+k).join('')+')\\b','y'),key=()=>match(keys,'unknown fixture clause');
  const status=()=>match(/[SFUN]\b/y,'unknown fixture result');
  const dimension=()=>{const s=match(/[1-9]\d*/y,'wanted a positive window dimension');if(!Number.isSafeInteger(Number(s)))stop('window dimension out of range');return s;};
  const angleResult=()=>{need('(');status();need(')');};
  function entries(says){
    if(!says&&take('angles')){angleResult();return;}
    need('{');if(take('}')){if(says)stop('empty reason map');return;}
    do{
      if(take('...')){
        if(says)need('zero');
        else{need('angles');angleResult();}
      }else{
        need('[');key();need(']');need(':');
        if(!says)status();else if(!take('flatSheets')&&!take('stageNotBuilt'))words();
      }
    }while(take(','));
    need('}');
  }
  function evidence(){
    space();if(body[at]==="'"){words();return;}
    // Scan the literal as JS delimits it (including quoted slashes and character
    // classes). The native syntax check below never matches it against any data.
    if(!take('/')||body[at]==='/'||body[at]==='*')stop('wanted a listed string or regex literal');
    const start=at;let bracket=false;
    while(at<body.length&&body[at]!=='\n'){
      const c=body[at++];
      if(c==='\\'){if(at===body.length||body[at]==='\n')stop('unfinished regex escape');at++;continue;}
      if(c==='[')bracket=true;else if(c===']')bracket=false;
      else if(c==='/'&&!bracket){
        const pattern=body.slice(start,at-1),flags=body[at]==='m'?(at++,'m'):'';
        try{new RegExp(pattern,flags);}catch{stop('invalid listed regex literal');}
        return;
      }
    }
    stop('unterminated listed regex literal');
  }
  function comments(){
    for(;;){space();if(!body.startsWith('//',at))return;const end=body.indexOf('\n',at);at=end===-1?body.length:end+1;}
  }
  const names=[];
  for(;;){
    comments();if(at===body.length)break;
    const wrap=take('{');if(wrap)need('...');
    const custom=take('fxAt');if(!custom)need('fx');need('(');
    const slug=match(/'[a-z0-9][a-z0-9.-]*'/y,'wanted a literal fixture name').slice(1,-1);need(',');
    let size;
    if(custom){const w=dimension();need(',');size=w+'x'+dimension();}
    else size=match(/'(?:wide|medium|phone|tablet)'/y,'wanted a known fixture size').slice(1,-1);
    need(',');entries(false);
    if(take(',')&&!take('zero'))entries(true);
    need(')');
    if(wrap){
      need(',');
      if(take('refuses')){need(':');words();}
      else{need('listed');need(':');need('[');do{evidence();}while(take(','));need(']');}
      need('}');
    }
    names.push(slug+'-'+size);
    if(!take(',')){comments();if(at!==body.length)stop('wanted a comma between fixture rows');break;}
  }
  return names;
}
function sourceFixtureNames(text){
  const file='tools/layoutcheck/fixtures/index.mjs';
  assert(typeof text==='string','No '+file+' at HEAD');
  assert(!/[^\x20-\x7e\n]/.test(text),file+' contains a non-plain character');
  const lines=text.split('\n'),open=lines.indexOf('export const fixtures = ['),close=lines.length-2;
  assert(open>=0&&close>open+1&&lines[close]==='];'&&lines.at(-1)==='','The list of fixture pages in '+file+' is not one the gate can read to its end');
  const tail=clauseTail(lines.slice(0,open).filter(s=>s!==''&&!s.startsWith('//'))),prelude=digest(tail.rest.join('\n'));
  assert(tail.ok&&(prelude===e95Prelude||(prelude===gPrelude&&tail.names.length===0)),'Unrecognised fixture declarations before line '+(open+1)+' in '+file);
  const body=lines.slice(open+1,close);
  const names=prelude===e95Prelude?newerFixtureRows(body.join('\n'),open+2,file,tail.names):[];
  let comma=true;
  if(prelude===gPrelude)body.forEach((s,i)=>{
    if(/^  \/\/ [\x20-\x7e]*$/.test(s))return;
    const m=fixtureRow.exec(s);
    assert(m&&comma,'Line '+(open+2+i)+' of '+file+' is not a plain fixture row');
    comma=s.endsWith(',');
    names.push(m[1]+'-'+m[2]);
  });
  assert(names.length>0&&new Set(names).size===names.length,'A fixture page is listed twice, or none is listed, in '+file);
  return names;
}
// The tail of clause names (the lead's rulings of 8:32 and 8:37 PM MT, 5 December 2026). The judge names a clause it has come to
// read at the end of one statement of its declarations: after the last name the reviewed text binds there, a comma, a space,
// the name, " = " and its words in single quotes, once for each, then the statement's semicolon and the line's end. A name is lower-case letters alone; its words are lower-case
// words joined by single hyphens. A line of that form is cut back to the reviewed line, and what is left must hash to the later
// reviewed prelude; the older one is taken only with no tail. One of the nineteen lower-case names a statement of the reviewed text binds (the list below), or a name written twice, is
// refused. The twelve lower-case names the reviewed text binds as parameters are not in the list and are read; PHASE-TWO-GATE.md, rule 21, names them. A tail of any other form, or at any other place, is not cut, so the digest differs and the declarations are refused.
// What this loosens, said plainly: every binding before the list was one a reviewer read. Now a clause name of this form
// enters unread by the gate's reader. The pin is "these bytes and a tail of this form". No digest is retyped and none is added.
function clauseTail(kept){
  const form=/^(.* hair = 'inventory-width-count-and-crossings')((?:, [a-z]+ = '[a-z]+(?:-[a-z]+)*')+);$/;
  const bound=['count','one','sheets','chips','text','runs','touch','wings','cap','stage','hair','fx','edge','hover','square','angles','zero','unsaid','fixtures'];
  const names=[],rest=kept.map(s=>{
    const m=form.exec(s);if(!m)return s;
    for(const part of m[2].split(', ').slice(1))names.push(part.slice(0,part.indexOf(' ')));
    return m[1]+';';
  });
  return {rest,names,ok:names.every((n,i)=>!bound.includes(n)&&names.indexOf(n)===i)};
}
