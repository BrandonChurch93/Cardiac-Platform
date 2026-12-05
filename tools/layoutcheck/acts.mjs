// The reading "acts": the judge acts on the page (pointer, keys, a press) and reads what the page does.
// NOT BUILT YET: this first commit holds the fixture pages and their list only, so that they are seen to fail first.
import {opened} from './reading-kit.mjs';
import {actsFixtures} from './fixtures/acts.mjs';

const CLAUSES = ['angles/hover-panel-facing', 'light/other-panels-dim', 'light/pointer-light-on-tissue-and-nearest-glass', 'count/oldest-fold-on-overflow'];
export const reading = {
  name: 'acts', clauses: CLAUSES, fixtures: actsFixtures,
  visit: (browser, at) => opened(browser, at, 'acts', async () => {}, {still: 0}),
  // Below the medium breakpoint judge.mjs speaks for angles/hover-panel-facing itself; a clause has one owner on a tuple.
  judge: ({tuple}) => CLAUSES.filter(c => !(tuple.band === 'sheets' && c === 'angles/hover-panel-facing')).map(c => ({limit: c.split('/')[0], clause: c.split('/')[1], result: 'unproven', reason: 'the reading acts is not built yet', facts: {}}))
};
