// A written basis is a sentence that stands in the config or the kit at HEAD.
// The file and the line are found by code at run time; none is typed here.
// A sentence that is not found, or found twice, stops the run.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

export function quoteFinder(repo) {
  const cache = new Map();
  return (file, sentence) => {
    let text = cache.get(file); if (text === undefined) cache.set(file, text = readFileSync(join(repo, file), 'utf8'));
    const at = text.indexOf(sentence);
    if (at < 0) throw Error('basis sentence not found in ' + file + ': ' + sentence);
    if (text.indexOf(sentence, at + 1) >= 0) throw Error('basis sentence stands more than once in ' + file + ': ' + sentence);
    return {file, line: text.slice(0, at).split('\n').length, quote: sentence};
  };
}

// The sentence of a limit as the config gives it, with its line.
export const limitSentence = (find, config, limit, sentence) => {
  const row = config.layout.limits.find(l => l.id === limit);
  if (!row || !row.text.includes(sentence)) throw Error('sentence is not part of limit ' + limit + ': ' + sentence);
  return find('config/showcase.json', sentence);
};

// Not-applicable rules. Each needs (1) a positive census in this run and
// (2) a sentence found above. "approved" is set only on the lead's ruling;
// until then the rule reports unproven and says what it would have said.
// Screens with no stage heart, by the lead's ruling of 4 December 2026, 4:45 PM MT. The sentence is the screen's own row in the kit.
export const noStageHeart = {
  'IN-2': {approved: true, file: 'kit/02A-SCREENS.md', sentence: 'eight cases as glass cards in an arc, each with its own small heart'},
  'IN-3': {approved: true, file: 'kit/02A-SCREENS.md', sentence: 'Search line, three filters, a dense list of every case in `cases.list`'}
};
// THE TWO THINGS THE KIT LETS COVER THE HEART, and the view where the kit puts each (kit/02-SUBJECT.md: "The cutting plane and the
// before-and-after divider are the only exceptions"). Nothing in the page tells the judge either, so on these views the clause
// panelZones/only-permitted-occluders is unproven (lead, 5 December 2026, 7:13 PM MT; judge.mjs, occluders).
export const heartExceptions = {
  'FI-9': {thing: 'the cutting plane', file: 'kit/02A-SCREENS.md', sentence: 'Glass cutting plane, layers lifting away, chamber sizes'},
  'PL-4': {thing: 'the before-and-after divider', file: 'kit/02A-SCREENS.md', sentence: '`PL-4`: the divider drags.'}
};
// angles-below-medium: approved by the lead's ruling 2 of 5 December 2026, 1:16 AM MT: "APPROVED as you state it (every text node and
// painted surface inside a marked element, every panel measures flat, then not applicable)". A panel that does not measure flat below
// the medium breakpoint fails the three clauses; a surface or text outside every marked element leaves them unproven (judge.mjs).
export const notApplicableRules = {
  'angles-below-medium': {approved: true, file: 'config/showcase.json', sentence: 'below it panels are flat sheets',
    clauses: ['inward-edge-ratio-and-text-slant', 'hover-panel-facing', 'square-list-or-document'],
    census: 'every text node and painted surface is inside a marked element, and every panel measures flat'},
  'no-text-on-glass': {approved: false, file: 'config/showcase.json', sentence: 'Text on glass is medium weight, in sentence case, and numbers are set in figures of equal width.',
    clauses: ['glass-weight-case-tabular-figures'],
    census: 'every text node is inside a marked element whose role was checked by measurement, and none of them is a panel'}
};
