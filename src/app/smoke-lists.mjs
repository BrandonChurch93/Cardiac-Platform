// The browser smokes under src/app, in two lists, and the helpers in a closed third (the lead, 5 December 2026).
// GATE: the smoke passes or fails by its own exit code on a product fault, with no human reading.
// READINGS: the smoke says in its first line that it is a reading; it judges nothing.
// A smoke that is pass or fail by design and fails today stands in GATE and is reported failing. Nothing is put among
// the readings to keep the runner green: src/app/smoke-lists.test.ts holds the lists to what is on disk (every script
// under src/app in exactly one list; whatever starts a browser is in GATE or READINGS, whatever its name).
// No smoke is changed by being listed; each stays its author's. The runner is src/app/smoke-run.mjs.
//
// `how` is the way the smoke's author wrote it to be run, and the runner adds nothing to it:
//   'new'   node <file> <a folder that does not exist yet>     (the smoke makes it)
//   'made'  node <file> <a folder the runner has made>         (the smoke does not make it)
//   'own'   node <file>                                        (the smoke makes a folder of its own under the temporary
//                                                               folder; the runner sets nothing, and reads the folders
//                                                               that appeared there while the smoke ran)
// `why` is one line: what the smoke holds, and what its exit code stands on.
// `judges:false` marks a smoke in whose text no exit code is set and nothing is asserted: it ends non-zero only when it
// cannot run. It is no reading by its first line, so it stands in GATE; the runner says of each that it judges nothing.

import {existsSync,lstatSync,readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';

export const GATE=[
  {file:'src/app/verify-findings-rail.mjs',how:'own',why:'the built FI-4 composition at seven wide windows: projected text and whole targets, flat previous/current/next rail, ten rows without scrolling and both filaments entirely on the heart side; non-zero on any failure'},
  {file:'src/app/verify-built-against-dev.mjs',how:'new',why:'the built page against the development server, element for element, every screen at the phone and tablet sizes, each page read once its heart says it is ready; exit 1 on a difference it lists, and where a heart does not say so inside the page\'s bound'},
  {file:'src/app/verify-case-atlas-unavailable.mjs',how:'made',why:'the case list with WebGL off: the cases are still listed and one opens; stops at its first failed assert'},
  {file:'src/app/verify-case-atlas.mjs',how:'own',why:'the case atlas at two sizes in one serial run; stops at its first failed assert'},
  {file:'src/app/verify-case-handoff.mjs',how:'own',why:'a visitor\'s walk through the handoff, with history and a real download, on a build of its own; stops at its first failed assert'},
  {file:'src/app/verify-demo-safe-inset.mjs',how:'own',why:'the demo under a real safe-area inset, by wheel, touch and keys; stops at its first failed assert'},
  {file:'src/app/verify-dialog-return.mjs',how:'own',why:'where focus and scroll return to when a dialog closes, by real input; stops at its first failed assert'},
  {file:'src/app/verify-flow.mjs',how:'own',why:'the flow through the screens on a build of its own, of a local fixture page; stops at its first failed assert'},
  {file:'src/app/verify-guided-case.mjs',how:'own',why:'the guided case played in real time on a build of its own; stops at its first failed assert'},
  {file:'src/app/verify-intake-ring.mjs',how:'own',why:'UI-015, the intake\'s focus ring by real input; stops at its first failed assert'},
  {file:'src/app/verify-phone-beat.mjs',how:'new',why:'the bottom line and the heart on an ordinary visit below the medium breakpoint; exit 1 on a failure it lists'},
  {file:'src/app/verify-phone-box.mjs',how:'new',why:'the heart\'s canvas box on whole pixels with the sheet at rest, every screen, eight windows; exit 1 on a failure it lists'},
  {file:'src/app/verify-phone-fields.mjs',how:'new',why:'the search field and the three selects in the sheet on Find a case below the medium breakpoint, by their boxes at the phone and tablet sizes: one height, and in a row one line for the fields and one for the words over them; exit 1 on a failure it lists'},
  {file:'src/app/verify-phone-figures.mjs',how:'new',why:'every figure in the sheet below the medium breakpoint, canvas or svg alike, by its box at the phone and tablet sizes: plain no taller than the body with the sheet raised less 1 px, the picture one size at rest and raised, and under the guide every part the same size as plain with its top and foot shown by a scroll; a picture alone taller than the window under the guide\'s bar is a case not ruled and a failure in words of its own ("not ruled"); exit 1 on a failure it lists'},
  {file:'src/app/verify-phone-folds.mjs',how:'new',why:'a fold chip pressed below the medium breakpoint, by keyboard and by finger, on every screen that shows one, at the phone and tablet sizes: the focus goes to the sheet\'s handle, named after the panel that came up, with its ring by keyboard, and nothing moves; exit 1 on a failure it lists'},
  {file:'src/app/verify-phone-guide.mjs',how:'new',why:'the sheet in the guided case below the medium breakpoint; exit 1 on a failure it lists'},
  {file:'src/app/verify-phone-inset.mjs',how:'new',why:'the bottom safe inset and the top safe inset below the medium breakpoint; exit 1 on a failure it counts'},
  {file:'src/app/verify-phone-lit-row.mjs',how:'new',why:'the resting sheet\'s body standing scrolled for its lit row at the phone sizes and not at the tablet size, plain and guided; exit 1 on a failure it lists'},
  {file:'src/app/verify-phone-lists.mjs',how:'new',why:'the two case lists below the medium breakpoint; exit 1 on a failure it counts'},
  {file:'src/app/verify-phone-marks.mjs',how:'new',why:'the layer marks clear of the heart\'s outline and the outline no smaller than its least share, on every screen that shows the marks, at the phone size and two shorter windows, with a bottom inset and with none; exit 1 on a failure it lists'},
  {file:'src/app/verify-phone-modes.mjs',how:'new',why:'the three older phone modes still open and work at the phone and tablet sizes; exit 1 on a failure it lists'},
  {file:'src/app/verify-phone-sheets.mjs',how:'new',why:'the phone and tablet room and its sheet; exit 1 on a failure it counts'},
  {file:'src/app/verify-phone-strip.mjs',how:'new',why:'every sheet\'s bottom and last row, every screen, plain and guided, at the phone and tablet sizes; exit 1 on a failure it lists'},
  {file:'src/app/verify-phone-wave.mjs',how:'new',why:'the wave on the real atlas, held on one beat frame, at the phone sizes: the document as tall as the window, the sheet\'s body moving under a finger, the lit row whole and on top, plain and guided; stops at its first failed assert'},
  {file:'src/app/verify-pl4-answer-first.mjs',how:'new',why:'PL-4: the result is the pane\'s first block and whole without scrolling; exit 1 on a failure it counts'},
  {file:'src/app/verify-twin-intake.mjs',how:'own',why:'the twin intake by a visitor\'s actions at two sizes on a build of its own; stops at its first failed assert'},
  {file:'src/app/verify-wall-first-copy.mjs',how:'own',why:'the first real Make activation and the browser\'s own validation message; stops at its first failed assert'},
  {file:'src/app/verify-wall-fit.mjs',how:'own',why:'the wall whole in a phone frame without a scroll command; stops at its first failed assert'},
  {file:'src/app/verify-wall-point.mjs',how:'own',why:'one short-phone visitor at the wall; stops at its first failed assert'},
  {file:'src/app/hairlines/smoke.mjs',how:'new',why:'FIXTURE: the hairline layer on frames the smoke makes; exit 1 on an error it lists'},
  {file:'src/app/hairlines/smoke-answer.mjs',how:'new',why:'FIXTURE: the first painted answer at the down on a spot; exit 1 on an error or a failed read, exit 2 when the machine could not show it'},
  {file:'src/app/hairlines/smoke-box.mjs',how:'new',why:'the hairline layer\'s own box on the product as built; exit 1 on an error or a failed read'},
  {file:'src/app/hairlines/smoke-drag.mjs',how:'new',why:'FIXTURE: a press that begins on a spot, press or turn; a drag\'s turn judged with the radius the page states, a throw and a flick by the count; exit 1 on an error or a failed turn or count it lists'},
  {file:'src/app/hairlines/smoke-flick.mjs',how:'new',why:'FIXTURE: a one-move flick from a spot, many times, each judged by the count the page states; exit 1 on an error or a failed count it lists'},
  {file:'src/app/hairlines/smoke-gestures.mjs',how:'new',why:'FIXTURE: nine gestures that begin on a spot, the turn judged with the radius the page states; exit 1 on an error or a failed turn it lists, exit 2 when only the longest drag was not made for want of the stage\'s mark'},
  {file:'src/app/hairlines/smoke-mark.mjs',how:'new',why:'SURVEY COPY: the time from the mark to the first placed label; exit 1 on an error or a failed read'},
  {file:'src/app/hairlines/smoke-nearest.mjs',how:'new',why:'SURVEY COPY: a finger\'s press goes to the nearest spot; exit 1 on an error or a failed read, exit 3 when a site lies outside the heart'},
  {file:'src/app/hairlines/smoke-press.mjs',how:'new',judges:false,why:'FIXTURE, superseded by smoke-answer and kept: the dot at the click; prints only'},
  {file:'src/app/hairlines/smoke-real.mjs',how:'new',judges:false,why:'what the layer does with the scene\'s own drawn-frame event; prints only'},
  {file:'src/app/hairlines/smoke-reset.mjs',how:'new',why:'the reset control on the dist of the checkout: one in the room, its look, a press by pointer and by key sends the reset once and the view comes home, a key-made press in the first picture after the click; the rate\'s words before and after a late font; exit 1 on a fault it lists, and on an unproven press (pictures without an envelope from an event without atHome); a key-made press, or a pointer\'s press under reduced motion, whose pictures before the home envelope carry no envelope and each say atHome true passes as home by the scene\'s word alone, counted in the last line'},
  {file:'src/app/hairlines/smoke-sites.mjs',how:'new',why:'SURVEY COPY: the layer with the surveyor\'s five sites; exit 1 on an error or a failed read, exit 3 when a site lies outside the heart'},
  {file:'src/app/hairlines/smoke-slant.mjs',how:'new',why:'FIXTURE: how far from a turned panel row\'s middle line its hairline ends; exit 1 on a failed read or an error'},
  {file:'src/app/hairlines/smoke-source.mjs',how:'new',why:'FIXTURE: a row scrolled out of sight is left without a line; exit 1 when a read differs'},
  {file:'src/app/hairlines/smoke-spots.mjs',how:'new',judges:false,why:'FIXTURE: the spots, the labels that show only when asked for; prints only'},
  {file:'src/app/hairlines/smoke-stack.mjs',how:'new',judges:false,why:'FIXTURE: paint order and the layer on screens without labels; prints only'},
  {file:'src/app/hairlines/smoke-stage.mjs',how:'new',why:'the heart\'s stage: caption, the judge\'s mark, the drawn box against the element\'s middle; exit 1 on an error it lists'},
  {file:'src/app/hairlines/smoke-surface.mjs',how:'new',why:'SURVEY COPY: spots and labels on a figure that carries the judge\'s stage mark; exit 1 on an error or a failed read, exit 3 when a site lies outside the heart'},
  {file:'src/app/hairlines/smoke-turnable.mjs',how:'new',judges:false,why:'where the reset control stands, can the heart be turned, on the dist of the checkout, every screen; prints only'},
  {file:'src/app/hairlines/smoke-wheel.mjs',how:'new',why:'FIXTURE: the wheel over a spot zooms the heart as over its canvas; exit 1 on an error or a failed read'},
  {file:'src/app/hairlines/smoke-why.mjs',how:'new',why:'why a label stands or does not, on the dist of the checkout; exit 1 on a fault it lists'},
  {file:'src/app/hairlines/smoke-word.mjs',how:'new',why:'the layer\'s word against the pictures and the parts, on the dist of the checkout; exit 1 on a fault it lists'},
];

export const READINGS=[
  {file:'src/app/verify-phone-chip.mjs',how:'new',why:'a reading for the lead: could the folded panel\'s chip share the heart\'s first row at the phone size; a table, no judgement'},
];

/** Not smokes: what the smokes and the runner are built from, and three scripts that start no browser. Closed. */
export const HELPERS={
  'src/app/smoke-build.mjs':'the build a smoke makes for itself, in its own folder',
  'src/app/smoke-server.mjs':'where a smoke reads the page from, BUILT or DEV, and the check that dist is not stale',
  'src/app/smoke-workers.mjs':'what a smoke holds about the workers a page starts',
  'src/app/smoke-lists.mjs':'these lists and the three classes',
  'src/app/smoke-run.mjs':'the runner',
  'src/app/compare-demo-safe-inset.mjs':'no browser: compares the pictures in two folders that verify-demo-safe-inset wrote',
  'src/app/compare-intake-ring.mjs':'no browser: compares the pictures in two folders that verify-intake-ring wrote',
  'src/app/verify-wall-first-copy-pixels.mjs':'no browser: reads the pictures in a folder that verify-wall-first-copy wrote',
};

/** hairlines/smoke-drag for src/app/hairlines/smoke-drag.mjs: the name of its log and of its folder in a run. */
export const nameOf=file=>file.replace(/^src\/app\//,'').replace(/\.[a-z]+$/,'').split('/').join('-');

/** What the shell may hold that changes WHAT a smoke reads. The runner takes these away, so that the gate is the same
 * gate whatever the shell holds: each smoke runs with its author's defaults, and reads the build. */
export const SCRUBBED_ENV=[/^PRIORBEAT_(SERVE|BEFORE)$/,/^(SCREENS|SIZES|WINDOWS|FRAME|SAFE_INSET)$/,/^HAIRLINE_/];
/** What a smoke reads that says only where the browser is. Left as it is. */
export const KEPT_ENV=['CARDIAC_CHROME','CHROMIUM'];
export const scrubbed=env=>Object.fromEntries(Object.entries(env).filter(([name])=>!SCRUBBED_ENV.some(re=>re.test(name))));

/** How a script ended (the lead, 6:49 and 8:30 AM MT). `named` is the receipt's named count, or null when none was read;
 * `judges` is false for a smoke that sets no exit code and asserts nothing.
 * FAIL: any exit but 0. NAMED FAULTS: exit 0 and a named count of 1 or more. RAN: exit 0 from a smoke that judges nothing
 * by its own exit code; it is counted apart and is never a PASS. PASS: exit 0 from a smoke that judges, with a named
 * count of 0 or none read. */
export function classOf(exit,named,judges=true){
  if(exit!==0)return 'FAIL';
  if(named!==null&&named>=1)return 'NAMED FAULTS';
  return judges?'PASS':'RAN';
}

/** The named count in a smoke's own folder: every .json file in it, and in each folder one level down (a smoke that makes
 * its own folder makes it there), that carries a `named` field. A list counts its lines; a number is the count. The
 * smoke's build (dist) and linked folders are not read. count is null when no receipt carries the field. */
export function namedIn(dir){
  const found={count:null,lines:[],from:[]};
  if(!existsSync(dir))return found;
  const plain=(at,want)=>readdirSync(at).sort().filter(name=>{const s=lstatSync(join(at,name));return want==='file'?s.isFile()&&name.endsWith('.json'):s.isDirectory()&&name!=='dist'});
  const receipts=[...plain(dir,'file'),...plain(dir,'dir').flatMap(sub=>plain(join(dir,sub),'file').map(name=>sub+'/'+name))];
  for(const name of receipts){
    let receipt;try{receipt=JSON.parse(readFileSync(join(dir,name),'utf8'))}catch{continue}
    if(receipt===null||typeof receipt!=='object'||Array.isArray(receipt)||!Object.hasOwn(receipt,'named'))continue;
    const named=receipt.named;
    if(Array.isArray(named)){found.count=(found.count??0)+named.length;found.lines.push(...named.map(line=>typeof line==='string'?line:JSON.stringify(line)))}
    else if(Number.isInteger(named)&&named>=0)found.count=(found.count??0)+named;
    else throw Error('the named field of '+name+' is neither a count nor a list: '+JSON.stringify(named));
    found.from.push(name);
  }
  return found;
}

/** The runner's own total. `rows` are what was run; `wholeGate` is how many smokes the gate list holds. The four counts
 * are given apart. It reads SMOKES PASSED only when the whole gate was run and every smoke in it is PASS; where some of
 * the gate RAN and nothing failed it says so in those words, and RAN is never added to PASS. exit: 1 when anything failed
 * or nothing in the gate was run, 2 when nothing failed and a named fault stands, 0 otherwise; a part of the gate in
 * which nothing failed ends 0 and says PART RUN. `passed` is true only with SMOKES PASSED. */
export function verdict(rows,wholeGate){
  const count=cls=>rows.filter(r=>r.cls===cls).length,gate=rows.filter(r=>r.list==='gate'),read=rows.filter(r=>r.list==='reading');
  const fail=count('FAIL'),faults=count('NAMED FAULTS'),pass=count('PASS'),ran=count('RAN'),part=gate.length<wholeGate,none=gate.length===0;
  const clean=!part&&!none&&fail===0&&faults===0,passed=clean&&ran===0;
  const tally=pass+' PASS, '+ran+' RAN (exit 0, judge nothing by their own exit code), '+faults+' NAMED FAULTS, '+fail+' FAIL; '
    +gate.length+' of '+wholeGate+' in the gate run'+(read.length?', '+read.length+' reading(s)':'');
  const head=fail||faults||none?'SMOKES NOT PASSED'+(part?' (PART RUN, not the whole gate)':'')
    :part?'PART RUN, not the whole gate; nothing that ran failed'
    :ran?'NOTHING FAILED, AND '+ran+' OF THE GATE ONLY RAN':'SMOKES PASSED';
  return {passed,part,exit:fail||none?1:faults?2:0,line:head+': '+tally};
}
