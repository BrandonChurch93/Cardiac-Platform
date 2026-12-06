// The unit of decision is a compound limit on a particular screen at one size.
// A partial measurement can disprove that limit; it cannot certify the rest.
const required = 'required', conditional = 'needs native applicability evidence';
const clause = (id, when = required) => ({id, when});
const iff = (condition, reason) => condition ? required : 'excluded: ' + reason;
const clauses = {
  stage: ({fill}) => [clause('center-and-focal-plane', conditional), clause('heart-only-reflection'),
    clause('visible-heart-height-share', iff(fill, 'not a wide Findings/Plan view'))],
  depthLayers: () => [clause('room-floor-heart-depth-order'), clause('facing-hairlines-at-heart-depth', conditional),
    clause('glass-in-nearer-wings', conditional), clause('flat-chrome-chip-position-and-maximum', conditional)],
  panelZones: () => [clause('panels-outside-heart-outline', conditional), clause('only-permitted-occluders')],
  angles: () => [clause('inward-edge-ratio-and-text-slant', conditional), clause('hover-panel-facing', conditional),
    clause('square-list-or-document', conditional)],
  count: () => [clause('open-main-and-supporting-caps-excluding-cards-and-chips'), clause('oldest-fold-on-overflow', conditional)],
  text: () => [clause('painted-cap-height'), clause('glass-weight-case-tabular-figures', conditional)],
  hairlines: () => [clause('inventory-width-count-and-crossings', conditional), clause('own-dot-and-turn-reroute', conditional)],
  accentColor: () => [clause('view-specific-semantic-accent-and-glass-white'), clause('red-confined-to-heart'),
    clause('warning-triangle-and-word-and-frequency', conditional)],
  light: () => [clause('pointer-light-on-tissue-and-nearest-glass', conditional), clause('other-panels-dim', conditional)],
  smallerScreens: ({band}) => [clause('wide-wings', iff(band === 'wide', 'not wide')),
    clause('one-panel-at-a-time', iff(band === 'medium', 'not medium')),
    clause('bottom-flat-sheets-and-top-heart-share', iff(band === 'sheets', 'not below medium')),
    clause('application-runs'), clause('minimum-touch-targets', conditional)],
  performance: () => [clause('drop-pixel-ratio-then-reflection', conditional), clause('retain-text-sharpness-under-load', conditional)]
};

function check(ok, reason) { if (!ok) throw Error(reason); }
// The band of a window. Lead, 5 December 2026, 3:13 AM MT: "The judge reads it from the config by name, the width and
// layout.breakpoints.wideMinHeight together." The line itself, in place of the one of that hour: "Lead, 6 December 2026, 3:40 AM MT:
// A window at least 1440 wide and at least 800 high is wide. A window 1440 wide and under 800 high is medium. This is a smaller promise than every laptop: below 1440 wide or 800 high the room stays medium." The product reads the same
// numbers the same way (src/app/panelLayout.ts). The number is not guessed: breakpoints without it stop the caller.
export function bandOf(breakpoints, width, height) {
  check(Number.isFinite(breakpoints?.wide) && Number.isFinite(breakpoints?.medium), 'layout.breakpoints must give wide and medium as numbers');
  check(Number.isFinite(breakpoints.wideMinHeight) && breakpoints.wideMinHeight > 0, 'layout.breakpoints.wideMinHeight is not a number: the wide band is read from the width and that height together, and it is not guessed');
  check(Number.isFinite(width) && Number.isFinite(height), 'a window needs a width and a height to have a band');
  return width >= breakpoints.wide && height >= breakpoints.wideMinHeight ? 'wide' : width >= breakpoints.medium ? 'medium' : 'sheets';
}
// The view of one of the judge's own pages: one of the config's sizes by name, or a window of the page's own (fixtures/index.mjs, fxAt),
// and the band of that window. cli.mjs, live.test.mjs and every reading's own test take a fixture's view from here.
export function fixtureTuple(f, config) {
  const size = {...config.layout.sizes[f.size], ...(f.window ?? {})};
  check(Number.isInteger(size.width) && Number.isInteger(size.height), 'fixture ' + f.name + ' names no size of the config and no window of its own');
  return {id: 'fixture/' + f.name, screen: 'FX-1', size: f.size, path: f.path, width: size.width, height: size.height, band: bandOf(config.layout.breakpoints, size.width, size.height)};
}
// Which rule the band is read by, said by name. The live judge calls it plainly and is refused (cli.mjs: exit 2) by a config without
// the number. The records command, which replays stored evidence of older sources, calls it with {replay: true}: a config written
// before the number existed (before 212163d) is read by the width alone, as it always was, and the command prints that it did
// (lead, 5 December 2026, 3:37 AM MT). A number that is there and is not a number is refused by both.
export function bandRule(config, {replay = false} = {}) {
  const at = config.layout.breakpoints;
  if (at.wideMinHeight === undefined) {
    check(replay, 'config/showcase.json holds no layout.breakpoints.wideMinHeight: the wide band is read from the width and that height together, and the judge does not guess it');
    return {readBy: 'the width alone', wideMinHeight: null, widthAlone: true};
  }
  check(Number.isFinite(at.wideMinHeight) && at.wideMinHeight > 0, 'config/showcase.json: layout.breakpoints.wideMinHeight is not a number above 0 (' + JSON.stringify(at.wideMinHeight) + ')');
  return {readBy: 'the width and layout.breakpoints.wideMinHeight together', wideMinHeight: at.wideMinHeight, widthAlone: false};
}
export function inventory(config) {
  const {screens, layout: {sizes, limits, breakpoints}} = config;
  check(screens.length === 38 && new Set(screens.map(s => s.code)).size === 38 &&
    new Set(screens.map(s => s.address)).size === 38 && screens.every(s => /^[A-Z]{2}-[1-9]\d*$/.test(s.code) && s.group === s.code.split('-')[0] && s.address),
  'unexpected or duplicate screen inventory');
  check(Object.keys(sizes).sort().join() === 'medium,phone,tablet,wide' &&
    Object.values(sizes).every(s => [s.width, s.height].every(n => Number.isInteger(n) && n > 0)) &&
    0 < breakpoints.medium && breakpoints.medium < breakpoints.wide, 'unexpected viewport inventory');
  check(limits.map(l => l.id).sort().join() === Object.keys(clauses).sort().join(), 'unknown, missing or duplicate limit');
  return screens.flatMap(screen => Object.entries(sizes).flatMap(([size, {width, height}]) => {
    // A config written before the number existed (before 212163d) has no such rule: the records command, which replays stored
    // evidence of older sources, reads it by the width alone, as it always did, and prints that it did (bandRule above). The live
    // judge does not: cli.mjs refuses such a config.
    const band = breakpoints.wideMinHeight === undefined ? (width >= breakpoints.wide ? 'wide' : width >= breakpoints.medium ? 'medium' : 'sheets') : bandOf(breakpoints, width, height);
    return limits.map(limit => ({
      id: [screen.code, size, limit.id].join('/'), screen: screen.code, path: config.routes.app + screen.address,
      size, width, height, limit: limit.id, band, status: 'unproven',
      clauses: clauses[limit.id]({band, fill: band === 'wide' && ['FI','PL'].includes(screen.group)}),
      observations: []
    }));
  }));
}

export function summarize(cells) {
  const counts = {passed: 0, failed: 0, unproven: 0, notApplicable: 0};
  for (const c of cells) counts[c.status]++;
  const withObservations = cells.filter(c => c.observations.length).length;
  return {total: cells.length, ...counts, withObservations, withoutObservations: cells.length - withObservations,
    partiallyObservedUnproven: cells.filter(c => c.status === 'unproven' && c.observations.length).length};
}

// This reducer is deliberately independent of the collectors. Only reviewed
// adapters may add observations; there is no CLI route for arbitrary verdicts.
// "satisfied"/"not-applicable" mean proof of an ENTIRE clause, not that one
// sampled component looks fine. The two historical adapters never emit them.
export function settle(cell) {
  for (const clause of cell.clauses) {
    const observed = cell.observations.filter(x => x.clause === clause.id);
    if (clause.when.startsWith('excluded:')) clause.status = 'notApplicable';
    else if (observed.some(o => o.result === 'failed')) clause.status = 'failed';
    else if (observed.some(o => o.result === 'satisfied')) clause.status = 'passed';
    else if (clause.when === conditional && observed.length && observed.every(o => o.result === 'not-applicable' && o.basis))
      clause.status = 'notApplicable';
    else clause.status = 'unproven';
  }
  const statuses = cell.clauses.map(c => c.status);
  cell.status = statuses.includes('failed') ? 'failed' : statuses.includes('unproven') ? 'unproven' :
    statuses.includes('passed') ? 'passed' : 'notApplicable';
  return cell;
}
