// THE SEAM'S PAIR: what a reading says of a view on a void visit (ACTS.md, ruling 61; readings.mjs, judgeReadings).
// A page of the reading "acts" (fixtures/acts.html, case no-panel-pending) whose visit is void: at the reset key its label
// layer says "pending" and never another word, so the kit's wait for rest after that key runs out. The reading itself says
// not applicable of three clauses there, each from what the visit showed (no panel at rest; never two panels at once; no panel
// opened beyond the caps). A void visit proves nothing, so each must read unproven, with the kit's sentence first and what the
// reading said kept beside it.
// ITS TWIN, which must stay as it is: acts-no-panel-wide (fixtures/acts.mjs), the same page with a visit that is not void,
// where the same three clauses read not applicable.
// THE UNSTATED ARM of the same expression (lead, 6 December 2026, 6:46 AM MT): the case no-panel-foreign, the same page, whose
// label layer says "soon" from the reset key on. That is none of the three words the rest reader knows, so the look after that
// key is unstated at once and nothing is waited for: the visit is unstated and not void. The reading says the same three not
// applicable; each must read unproven with the kit's sentence for an unstated look and "The reading said not-applicable".
// Its twin is the same acts-no-panel-wide.
// The names of the clauses are written out here: this file is read by fixtures/acts.mjs and reads nothing of it.
const U = 'unproven', said = 'The voided reading said not-applicable: ';
const unstated = 'rest is not known where the layer does not say its word, so the clause is unproven. The reading said not-applicable: ';
export const actsVoidFixtures = [
  {name: 'acts-no-panel-pending-wide', size: 'wide', path: '/acts.html?case=readout-no-panel-pending',
    expect: {'hover-panel-facing': U, 'other-panels-dim': U, 'pointer-light-on-tissue-and-nearest-glass': U, 'oldest-fold-on-overflow': U},
    says: {'hover-panel-facing': said + 'no panel stands in the resting view', 'other-panels-dim': said + 'the view never held two panels at once', 'oldest-fold-on-overflow': said}},
  {name: 'acts-no-panel-foreign-wide', size: 'wide', path: '/acts.html?case=readout-no-panel-foreign',
    expect: {'hover-panel-facing': U, 'other-panels-dim': U, 'pointer-light-on-tissue-and-nearest-glass': U, 'oldest-fold-on-overflow': U},
    says: {'hover-panel-facing': unstated + 'no panel stands in the resting view', 'other-panels-dim': unstated + 'the view never held two panels at once', 'oldest-fold-on-overflow': unstated + 'Read at depth 1'}}
];
