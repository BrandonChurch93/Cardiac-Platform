// The pages of the reading "acts" (acts.mjs) and what each must be judged as. All are fixtures/acts.html; ?case= names what the
// page does. Every clause the reading owns is bitten both ways: a page that must pass (or be let off) and its twin that must fail.
// A clause not named for a page is not asserted there. `says`: words the reason of that clause must hold.
import {actsVoidFixtures} from './acts-void.mjs';
const S = 'satisfied', F = 'failed', U = 'unproven', N = 'not-applicable';
export const hover = 'hover-panel-facing', dim = 'other-panels-dim', light = 'pointer-light-on-tissue-and-nearest-glass', fold = 'oldest-fold-on-overflow';
// The address says whether the page gives the scene's readout (the judge owner's rule for every fixture page, the live tests: "the
// pages named readout- have one, the others none"): every page here does, as case=readout-<name>, but no-readout, which gives none.
const at = name => '/acts.html?case=' + (name === 'no-readout' ? '' : 'readout-') + name;
const fx = (name, size, expect, says) => ({name: 'acts-' + name + '-' + size, size, path: at(name), expect, ...(says ? {says} : {})});
// A page in a window of its own, as the judge owner's fxAt (fixtures/index.mjs): the name and the size say the window.
const fxAt = (name, width, height, expect, says) => ({name: 'acts-' + name + '-' + width + 'x' + height, size: width + 'x' + height, window: {width, height}, path: at(name), expect, ...(says ? {says} : {})});
const finger = 'a mouse at a finger size; the kit names no hover for a finger';
const unread = 'no panel is open, so there is no edge of glass to light, and the half of the clause that names the glass was not read (ACTS.md, ruling 26)';
// The ink of a dimmed panel at a known opacity, as the reason prints it to one decimal place: the judge's own measure is read on
// pages of opacity 0.5, 0.8 and 1, flat and turned, on every pass, and a pass stops at the self-test if one comes back otherwise.
const ink = share => '(' + share.toFixed(1) + ' to one decimal place';
// The kit's line as the reason of a chip nobody can press carries it (ACTS.md, ruling 50), up to the number of the config's row.
const kitChip = 'The kit: "Pressing the chip opens it again." (config/showcase.json, motion.interactions n ';
// Which of the three was read, and the one ground on which the three fail below medium, as the reason prints them.
const noControl = 'is not seen to hold a control: the judge owner\'s census lists as a control a link with an href, a button, a form field, a summary, and an element with a pressable role, a tabindex other than -1 or contenteditable (tools/layoutcheck/census.mjs, lines 97 and 98), and at rest it lists none with a part in view on the chip or in it';
// The third of the named limit (ACTS.md, ruling 50): the census lists a control in the chip with no part in view, and the
// reading's own filter drops it. The words say so, and what it is, up to the figures of its box.
const notInView = title => noControl + '; it does list 1 there with no part in view, and this reading drops what has no part in view by its own filter (tools/layoutcheck/acts.mjs, stateOf, its first line), so no press is tried on it or on the chip\'s box: button "' + title + ' +" at left ';
const byBrowser = 'that the browser itself reports disabled at rest (:disabled): the browser gives it no press';
const byAria = 'that states aria-disabled "true" at rest: the page itself says it is not to be pressed';
const ground = 'Either that chip stands for "Findings sheet", and then it cannot be pressed to open it again; or it does not, and then the panel that left folded into no chip (the same row: "The oldest panel moves back and shrinks to a chip."): the kit\'s line fails both ways. ' + kitChip;
// The count of the points not on top and the first of them, as every reason they bear on prints them (ACTS.md, ruling 41).
const notOnTop = (count, what) => 'points not on top: ' + count + ' (' + what + ' at ';

export const actsFixtures = [
  // The page answers as the kit says. Below 1024 px the two readings made with a mouse read unproven, and say why.
  fx('faces', 'wide', {[hover]: S, [dim]: S, [light]: S, [fold]: N}, {[hover]: 'at depth 1', [dim]: 'at depth 1', [light]: 'an eye must tell light from the ring', [fold]: 'at depth 1'}),
  fx('faces', 'medium', {[hover]: N, [dim]: N, [light]: S, [fold]: N}, {[hover]: 'was flat at rest', [dim]: 'never held two panels at once', [fold]: 'at depth 1'}),
  fx('faces', 'tablet', {[dim]: U, [light]: U, [fold]: N}, {[dim]: finger, [light]: finger}),
  fx('faces', 'phone', {[dim]: U, [light]: U, [fold]: N}, {[dim]: finger, [light]: finger}),
  // A panel under the pointer turns to face the visitor, and turns back.
  fx('no-facing', 'wide', {[hover]: F}, {[hover]: 'did not face'}),
  fx('part-facing', 'wide', {[hover]: F}, {[hover]: 'did not face'}),
  fx('no-return', 'wide', {[hover]: F}, {[hover]: 'did not go back'}),
  fx('slow-facing', 'wide', {[hover]: U}, {[hover]: 'not settled'}),
  // Settled (ACTS.md, ruling 52): a panel held part-way on its way stands still to the pixel and is not at rest. The one that goes
  // back passes, and its twin that ends part-way fails; the one still on its way at the bound is unproven; the one held on its
  // way to facing passes (its twin that turns part-way and no farther is part-facing, above).
  fx('returns-held', 'wide', {[hover]: S}, {[hover]: 'went back when it left'}),
  fx('no-return-held', 'wide', {[hover]: F}, {[hover]: 'did not go back'}),
  fx('returns-late', 'wide', {[hover]: U}, {[hover]: 'a running animation with an end stood on it at the last look: a script\'s animation, 4000 ms long'}), // not settled after the pointer left, and what the look saw
  fx('faces-held', 'wide', {[hover]: S}, {[hover]: 'faced the visitor under the pointer'}),
  fx('flat', 'wide', {[hover]: N, [dim]: S}, {[hover]: 'was flat at rest', [dim]: ink(0.8)}),
  // Panels dim when another has the pointer.
  fx('no-dim', 'wide', {[hover]: S, [dim]: F}, {[dim]: ink(1)}),
  fx('dim-half', 'wide', {[dim]: F}, {[dim]: ink(0.5)}),
  fx('flat-no-dim', 'wide', {[dim]: F}, {[dim]: ink(1)}),
  fx('flat-dim-half', 'wide', {[dim]: F}, {[dim]: ink(0.5)}),
  fx('one-then-two', 'wide', {[dim]: S, [fold]: S}, {[dim]: 'at depth 1'}),
  fx('one-then-two-no-dim', 'wide', {[dim]: F}, {[dim]: 'at depth 1'}),
  // The pointer carries a soft light across the tissue and the nearest edge of glass.
  fx('no-light', 'wide', {[light]: F}, {[light]: 'an eye must tell light from the ring'}),
  fx('no-light', 'medium', {[light]: F}, {[light]: 'ms after the key (600 ms asked), against'}), // the outline after the reset key, at once and later, printed (ACTS.md, ruling 29)
  fx('light-tissue-only', 'wide', {[dim]: S, [light]: F}, {[dim]: ink(0.8), [light]: 'nearest edge of glass'}), // and the ink of a turned panel at 0.8
  fx('light-ring', 'wide', {[light]: F}, {[light]: 'an eye must tell light from the ring'}),
  fx('light-stuck', 'medium', {[light]: F}, {[light]: 'did not follow'}),
  fx('deaf', 'wide', {[hover]: F, [light]: U}, {[light]: 'does not answer the pointer'}),
  // The heart's box is the scene's readout, heart.outline, never a guess from pixels (ACTS.md, ruling 27). Something as bright as
  // tissue beside the heart, as on the product, must not draw the pointer off the heart. No readout, an outline that is not four
  // finite numbers, or no tissue inside it: unproven, in those words.
  fx('beside', 'wide', {[light]: S}, {[light]: 'the heart\'s outline is '}),
  fx('no-readout', 'wide', {[light]: U}, {[light]: 'gave no readout'}),
  fx('outline-three', 'wide', {[light]: U}, {[light]: 'not four finite numbers'}),
  fx('outline-dark', 'wide', {[light]: U}, {[light]: 'no point of tissue inside the heart\'s outline'}),
  // A held study frame is never lit, by the subject's own source: where the readout says the frame is held the lack of a light
  // proves nothing and the clause never reads failed (ACTS.md, ruling 28). A held page that lights is read as any other.
  fx('held-no-light', 'wide', {[light]: U}, {[light]: 'a held study frame is never lit'}),
  fx('held-no-light', 'medium', {[light]: U}, {[light]: 'src/core/visitor-runtime.ts lines 183 to 185 and 209 at 2adb95e'}),
  fx('held-faces', 'wide', {[light]: S}),
  // No panel is open, so the half of the clause that names the glass cannot be read: never satisfied there, and a tissue that
  // does not light fails all the same (ACTS.md, ruling 26). Every reason of such a view says the half was not read, and why.
  fx('no-panel', 'wide', {[hover]: N, [dim]: N, [light]: U, [fold]: N}, {[hover]: 'no panel stands in the resting view', [light]: unread}),
  fx('no-panel', 'phone', {[light]: U}, {[light]: unread}),
  fx('no-panel-no-light', 'wide', {[light]: F}, {[light]: unread}),
  // A further panel folds the oldest into a chip, and the chip opens it again.
  fx('fold', 'wide', {[fold]: S}, {[fold]: 'at depth 1'}),
  fx('fold', 'medium', {[fold]: S}),
  fx('fold', 'phone', {[fold]: S}),
  fx('no-fold', 'wide', {[fold]: F}, {[fold]: 'at depth 1'}),
  fx('no-fold', 'medium', {[fold]: F}),
  fx('no-fold', 'phone', {[fold]: F}),
  fx('fold-newest', 'wide', {[fold]: F}, {[fold]: 'not the oldest'}),
  // The band is the judge owner's (inventory.mjs, bandOf): wide only at 1440 px across and layout.breakpoints.wideMinHeight high.
  // A window 1440 x 900 is medium, so one panel in all; 1440 x 940 is wide. A page that takes 1440 x 900 for wide keeps two panels
  // at rest and opens a third with nothing folding: it fails there, and passes at 1440 x 940 where it is right.
  fxAt('fold', 1440, 900, {[fold]: S}, {[fold]: 'in the medium band (the judge\'s, from the window) 1 panel in all'}),
  fxAt('fold', 1440, 940, {[fold]: S}, {[fold]: '1 main and 2 supporting'}),
  fxAt('fold-width-alone', 1440, 900, {[fold]: F}, {[fold]: 'in the medium band (the judge\'s, from the window) 1 panel in all'}),
  fxAt('fold-width-alone', 1440, 940, {[fold]: S}, {[fold]: '1 main and 2 supporting'}),
  fx('chip-dead', 'wide', {[fold]: F}, {[fold]: 'did not open it again'}),
  // The guards of the visit: a press that asks for a file is refused and counted; a press that leaves the address is counted and the page loaded again.
  fx('asks-download', 'medium', {[fold]: N}, {[fold]: '1 press asked for a download, which was refused'}),
  fx('moves-address', 'medium', {[fold]: N}, {[fold]: '1 press changed the address'}),
  // A POINT NOT ON TOP (ACTS.md, ruling 41). A control of the resting view is tried at ONE point, its middle; where something else
  // stands on top there it is not reached and not pressed, and a clause that bears on it is unproven: what a press of it would
  // open is not known. Twin of the first two: one-then-two above, the same page with nothing on top, which must pass both.
  // What was read and failed stays failed, whatever was not reached (the third).
  fx('control-covered', 'wide', {[dim]: U, [fold]: U}, {[dim]: notOnTop(1, 'the control "Open notes"'), [fold]: notOnTop(1, 'the control "Open notes"')}),
  fx('fold-covered', 'wide', {[dim]: U, [fold]: U}, {[dim]: notOnTop(1, 'the control "More"'), [fold]: 'under i.cover'}),
  fx('covered-fails', 'wide', {[dim]: F, [fold]: F}, {[dim]: notOnTop(1, 'the control "More"'), [fold]: notOnTop(1, 'the control "More"')}),
  // WHICH PANEL A PANEL IS, ACROSS A PRESS (ACTS.md, ruling 49): the one the page still states to be that panel, by its id at
  // wide and medium and by its aria-label below. The first run of its text is not the page's statement. The pair, where the cap
  // is full (one panel at medium, one sheet below): a press changes the first words of the panel and its statement holds, so it
  // is one panel and nothing opened; its twin changes the statement and leaves the words, so by the page's own word another
  // panel stands there, the first left the view and no chip stands for it.
  fx('retitled', 'medium', {[fold]: N}, {[fold]: 'none opened a panel'}),
  fx('retitled', 'phone', {[fold]: N}, {[fold]: 'none opened a panel'}),
  fx('restated', 'medium', {[fold]: F}, {[fold]: '"panel-findings" left the view, but no chip stands for it'}),
  fx('restated', 'phone', {[fold]: F}, {[fold]: '"Findings sheet" left the view, but no chip stands for it'}),
  // A panel that states nothing is never passed and never failed: unproven, naming the element. Twins: faces above, the same
  // page stating its panels, let off at both sizes.
  fx('unstated', 'wide', {[fold]: U}, {[fold]: 'the panel section.panel (marked main) states no id at rest'}),
  fx('unstated', 'phone', {[fold]: U}, {[fold]: 'the panel section.panel (marked main) states no aria-label at rest'}),
  // The chip of a folded panel, at wide and medium, is the one whose aria-controls is the place's id. A chip that names no
  // place leaves it unproven; a chip that names another place does not stand for the panel that left. Twin of both: fold above.
  fx('chip-unstated', 'wide', {[fold]: U}, {[fold]: 'that names no place (it has no aria-controls)'}),
  fx('chip-misnamed', 'wide', {[fold]: F}, {[fold]: 'the chip that came names "panel-other" by its aria-controls'}),
  // Two chips of one view that state the same thing: the reading does not choose between them, and the clause is unproven.
  // Twin: fold above, where each chip states its own.
  fx('chips-alike', 'wide', {[fold]: U}, {[fold]: 'two chips name the same place by their aria-controls "panel-rhythm" after press 2: the judge does not choose between them'}),
  fx('chips-alike', 'phone', {[fold]: U}, {[fold]: 'two chips carry the same words "Findings +" after press 1: the judge does not choose between them'}),
  // A chip that did not open its panel again fails only where the press is shown to have landed on it: the page's own hit test,
  // at the point pressed, names it. Where something else is on top there, no press is made and the clause is unproven.
  // Twin: chip-dead above, whose press lands and opens nothing, failed, and fold, whose press lands and opens it.
  fx('chip-covered', 'wide', {[fold]: U}, {[fold]: 'is not shown to land on it'}),
  fx('chip-covered', 'phone', {[fold]: U}, {[fold]: 'the page\'s own hit test names i.cover and not the chip'}),
  fx('chip-dead', 'phone', {[fold]: F}, {[fold]: 'where the page\'s own hit test named it, and did not open it again'}),
  // A CHIP NOBODY CAN PRESS (ACTS.md, ruling 50): it holds no control, or one the browser itself reports disabled, or one that
  // states aria-disabled "true". No press is made on any of the three and the clause fails by the page's own statement, read at
  // rest, against the kit's sentence; the reason says which of the three was read and carries the kit's line.
  // Twin of all three: fold above, the same page with a chip that can be pressed, satisfied.
  fx('chip-no-control', 'wide', {[fold]: F}, {[fold]: noControl + '. No press was made. ' + kitChip}),
  fx('chip-disabled', 'wide', {[fold]: F}, {[fold]: byBrowser + '. No press was made. ' + kitChip}),
  fx('chip-aria-disabled', 'wide', {[fold]: F}, {[fold]: byAria + '. No press was made. ' + kitChip}),
  // Below medium nothing the page states ties a chip to a panel, and the same three fail on one ground only: with the one
  // press a panel left and exactly ONE chip came, and that chip cannot be pressed. Either it stands for the panel, and then
  // it cannot be pressed to open it again, or it does not, and then the panel that left folded into no chip.
  // Twin of all three: fold at phone above, satisfied; and chips-two-disabled below, where the ground does not reach.
  fx('chip-no-control', 'phone', {[fold]: F}, {[fold]: 'the panel "Findings sheet" left the view and exactly one chip came with that press (div.chip). It ' + noControl + '. No press was made. ' + ground.replace('then it cannot be pressed to open it again', 'then the census lists no control to press it by and open it again')}),
  fx('chip-disabled', 'phone', {[fold]: F}, {[fold]: 'the panel "Findings sheet" left the view and exactly one chip came with that press (div.chip, words "Findings +"). It holds a control (button) ' + byBrowser + '. No press was made. ' + ground}),
  fx('chip-aria-disabled', 'phone', {[fold]: F}, {[fold]: 'the panel "Findings sheet" left the view and exactly one chip came with that press (div.chip, words "Findings +"). It holds a control (button) ' + byAria + '. No press was made. ' + ground}),
  // THE THIRD OF THE NAMED LIMIT (ACTS.md, ruling 50; the lead, December 5, 2026, 6:59 and 8:15 PM MT): the census lists a
  // control in the chip with no part in view. The result stands as built (failed, as the first of the three), and the words
  // tell it from a chip where the census lists nothing. Twin: chip-no-control above at the same size, failed in the words of
  // the first of the three, which end at "on the chip or in it. No press was made." and name no control.
  fx('chip-control-unseen', 'wide', {[fold]: F}, {[fold]: notInView('Rhythm')}),
  fx('chip-control-unseen', 'phone', {[fold]: F}, {[fold]: 'exactly one chip came with that press (div.chip). It ' + notInView('Findings')}),
  // Two chips came with the one press and the one the judge would press is disabled: the ground does not reach, and a chip
  // stands for a panel below medium only by the press. Unproven, never failed. Twin: chip-disabled at phone, one chip, failed.
  fx('chips-two-disabled', 'phone', {[fold]: U}, {[fold]: 'left the view and 2 chips came with that press. The one the judge would press (div.chip, words "Findings +") holds a control (button) ' + byBrowser + '. No press was made. Below medium a chip stands for a panel only by the press'}),
  // A chip whose control only lacks a name: a visitor can press it and this judge, which tells a chip below medium by the name
  // of its control, does not. Unproven, in ruling 49's words, which gain that a control without a name was found.
  // Twin: chip-no-control at phone, where the chip holds no control at all, failed.
  fx('chip-nameless', 'phone', {[fold]: U}, {[fold]: 'that holds no control with a name, so it cannot be pressed to show which panel it stands for (ACTS.md, ruling 49); a control without a name was found in it (button): a visitor can press it'}),
  // BELOW MEDIUM, A CHIP WITH THE VERY WORDS OF ONE THAT STOOD BEFORE THE PRESS (ACTS.md, ruling 51): it may have stayed or may
  // have come as that one left, and the judge cannot tell, so it has not seen that no chip stands for the panel: unproven.
  // Twin: restated at phone above, where the panel leaves and no chip stands after the press at all, failed.
  fx('chip-returns', 'phone', {[fold]: U}, {[fold]: 'a chip stands there after the press with the very words "Findings +" that a chip carried before it: the judge cannot tell a chip that came from one that stayed'}),
  // A VOID VISIT PROVES NOTHING (ACTS.md, ruling 61): the page of no-panel with a visit that is void. Its row stands in a file of
  // its own (fixtures/acts-void.mjs) and is an entry of this list, so that every pass and both live tests judge it.
  ...actsVoidFixtures
];

// THE PAGES THE READING REGISTERS (ACTS.md, ruling 47): the whole list above, every page of it, and no shorter one. They are
// what the judge owner's live fixture test judges in a part of its own and what every pass's self-test judges, with the judge's
// own pages. The pages of the glass half, below, are not registered: the reading's own suite (the acts tests) judges them.
// The pages of the whole list a registered list leaves out, in sentences; none where the registered list holds every entry.
export const leftOut = (whole, registered) => whole.filter(f => !registered.includes(f)).map(f => 'the page ' + f.name + ' of the reading\'s whole list is not registered: neither the judge owner\'s live fixture test nor a pass\'s self-test would judge it');

// What is judged in a real browser by nobody, in sentences; none where all is held (the acts tests hold this file, the cases of
// fixtures/acts.html and the reading's pages on disk to it). cases: the names fixtures/acts.html knows. files: the reading's
// pages on disk. lists: every list of pages this file exports, {name, pages}. live: the lists the real-browser tests of
// the acts tests walk, {test, pages}. registered: what the reading registers, which the judge owner's live test and every pass's
// self-test judge.
export function judgedNowhere({cases, files, lists, live, registered}) {
  const out = [], judged = [...new Set([...live.flatMap(l => l.pages), ...registered])], caseOf = f => (f.path.split('?case=')[1] ?? '').replace(/^readout-/, ''), fileOf = f => f.path.split('?')[0].slice(1);
  for (const l of lists) for (const f of l.pages) if (!judged.includes(f)) out.push('the page ' + f.name + ' (list ' + l.name + ' of fixtures/acts.mjs) is judged in a real browser by none of the acts tests and is not registered');
  for (const f of registered) {
    if (!lists.some(l => l.pages.includes(f))) out.push('the registered page ' + f.name + ' is an entry of no list of fixtures/acts.mjs');
    if (!cases.includes(caseOf(f))) out.push('the case ' + caseOf(f) + ' of the registered page ' + f.name + ' is not one fixtures/acts.html knows'); }
  for (const c of cases) if (!judged.some(f => caseOf(f) === c)) out.push('the case ' + c + ' of fixtures/acts.html is named by no page that is judged in a real browser');
  for (const n of files) if (!judged.some(f => fileOf(f) === n)) out.push('the file fixtures/' + n + ' is the page of nothing that is judged in a real browser');
  return out;
}

// THE GLASS HALF of light/pointer-light-on-tissue-and-nearest-glass, read at the live address (the same page with no
// ?studyFrame) after the page's own "Pause wave" (ACTS.md, rulings 30 to 33): the pointer resting in an open panel lights that
// panel's nearest edge. Until the seam's read of the scene's readout is in the tree the reading's own visit does not go to the
// live address, so these pages are held by the reading's own browser test (the acts tests), through the same walk (liveGlass),
// the same figures (glassRows) and the same verdict (glassHalf) the reading is to use, and by no test of the judge owner's.
// glass: what the half must read, or 'none' where no panel is open at rest. says: words its reason must hold. turns: whether a
// panel must have turned under the pointer (true) or none may have (false).
const gx = (name, size, glass, says, more = {}) => ({name: 'acts-glass-' + name + '-' + size, size, path: at(name), glass, says, ...more});
export const actsGlassPages = [
  gx('faces', 'wide', S, 'never against the picture at rest', {turns: true}),
  gx('faces', 'medium', S, 'brighter along'),
  // The two the lead asked for by name: a panel with the light and no turn reads satisfied; a panel that turns to the pointer
  // with no light reads failed.
  gx('flat', 'wide', S, 'brighter along', {turns: false}),
  gx('light-tissue-only', 'wide', F, 'the nearest edge of glass did not light', {turns: true}),
  gx('flat-light-tissue-only', 'wide', F, 'the nearest edge of glass did not light', {turns: false}),
  gx('glass-far-edge', 'wide', F, 'the nearest edge of glass did not light'),
  gx('glass-all-edges', 'medium', F, 'the nearest edge of glass did not light'),
  gx('glass-crawls', 'wide', U, 'the page changes by itself'),
  gx('panel-through', 'wide', U, 'no pair of opposite points is on top'),
  gx('panel-restless', 'wide', U, 'never came steady'),
  gx('no-pause', 'wide', U, 'no "Pause wave" control'),
  // The Pause is looked for by its accessible name, exactly "Pause wave", and by that alone (ACTS.md, ruling 42): renamed, it is
  // not found. Twin: faces above, the same page with the control so named.
  gx('pause-renamed', 'wide', U, 'it was looked for by that name alone'),
  // A POINT NOT ON TOP (ACTS.md, ruling 41). The Pause is tried at ONE point, its middle, and an edge at its one point: where
  // something else stands on top the place is not reached, and the half is unproven though every edge that was read lit.
  // Twins, the same pages with nothing on top: faces above (the Pause) and flat above (the edge). An edge read that is dark
  // fails, whatever was not reached.
  gx('pause-covered', 'wide', U, notOnTop(1, 'the control "Pause wave"')),
  gx('edge-covered', 'wide', U, notOnTop(1, 'the top edge of "Findings"'), {turns: false}),
  gx('edge-covered-dark', 'wide', F, 'the nearest edge of glass did not light', {turns: false}),
  gx('no-panel', 'wide', 'none', 'no panel is open at rest')
];

// THE PAGE'S BOUND (ACTS.md, ruling 40). One page that never answers again once the pointer has come into a panel, and its twin,
// the page that is well (acts-faces-wide above). They are read by the reading's own test (the acts tests), each under a bound a
// test can wait for. The hanging page is NOT in the list the reading registers: under the bound a pass has (180,000 ms,
// provisional) it would hold every self-test and the judge owner's live test for that long and prove no more. void: words its
// void must hold.
export const actsBoundPages = [
  {name: 'acts-hangs-wide', size: 'wide', path: at('hangs'), twin: 'acts-faces-wide', void: 'while the pointer was on the panels; its page was closed'}
];
