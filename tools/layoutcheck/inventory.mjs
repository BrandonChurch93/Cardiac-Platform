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
    const band = width >= breakpoints.wide ? 'wide' : width >= breakpoints.medium ? 'medium' : 'sheets';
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
