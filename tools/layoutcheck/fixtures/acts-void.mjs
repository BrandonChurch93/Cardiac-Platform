// THE SEAM'S PAIR: what a reading says of a view on a void visit (ACTS.md, ruling 61; readings.mjs, judgeReadings).
// A page of the reading "acts" (fixtures/acts.html, case no-panel-pending) whose visit is void: at the reset key its label
// layer says "pending" and never another word, so the kit's wait for rest after that key runs out. The reading itself says
// not applicable of three clauses there, each from what the visit showed (no panel at rest; never two panels at once; no panel
// opened beyond the caps). A void visit proves nothing, so each must read unproven, with the kit's sentence first and what the
// reading said kept beside it.
// ITS TWIN, which must stay as it is: acts-no-panel-wide (fixtures/acts.mjs), the same page with a visit that is not void,
// where the same three clauses read not applicable.
// The names of the clauses are written out here: this file is read by fixtures/acts.mjs and reads nothing of it.
const U = 'unproven', said = 'The voided reading said not-applicable: ';
export const actsVoidFixtures = [
  {name: 'acts-no-panel-pending-wide', size: 'wide', path: '/acts.html?case=readout-no-panel-pending',
    expect: {'hover-panel-facing': U, 'other-panels-dim': U, 'pointer-light-on-tissue-and-nearest-glass': U, 'oldest-fold-on-overflow': U},
    says: {'hover-panel-facing': said + 'no panel stands in the resting view', 'other-panels-dim': said + 'the view never held two panels at once', 'oldest-fold-on-overflow': said}}
];
