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

// THE SUBJECT'S BEHAVIOURS (lead, 5 December 2026, 6:25 AM MT): "they are the subject's behaviours, not layout limits, and I
// stretch no limit to hold them. They get a list of their own in the inventory, beside the limits: two entries, the drag
// (line 50) and the reset (line 73), each with its kit line... The refusal of an unknown clause stays."
// The list is fixed here, as the clauses of the limits are. It is in no cell and in no count of the cells: the config's limits
// stay eleven and the cells stay screens × sizes × limits. A reading (readings.mjs) may own a behaviour by the name
// 'behaviours/<id>', whole, as it owns a clause; what it says of a view is kept in rows of its own (behavioursOf, below).
// The words are those of the kit's line, held to the line by test (the behaviours tests): this file names the kit and never
// changes it.
export const BEHAVIOURS = 'behaviours';
const freeze = b => Object.freeze({...b, kit: Object.freeze(b.kit)});
export const behaviours = Object.freeze([
  {id: 'drag-follows-the-hand-coasts-and-settles', kit: {file: 'kit/02-SUBJECT.md', line: 50, words: 'A dragged heart follows the hand one to one and keeps its speed when let go, then coasts and settles.'}},
  {id: 'reset-control-or-key-brings-it-back', kit: {file: 'kit/02-SUBJECT.md', line: 73, words: 'Press the reset control or `R` to bring it back.'}}
].map(freeze));
// Every name a reading may speak for: the clauses of the limits as the cells hold them, then the behaviours.
export const knownClauses = cells => new Set([...cells.flatMap(c => c.clauses.map(k => c.limit + '/' + k.id)), ...behaviours.map(b => BEHAVIOURS + '/' + b.id)]);
// What was said of the behaviours on the views of a pass. judged: [{tuple, observations}], as the judge made them. Returns the
// rows (one for each behaviour on each view visited: a behaviour no reading spoke for on a view is unproven there, and says so),
// the counts, and forCells: the same views with the behaviours' observations taken out, for the cells. 'satisfied' and
// 'not-applicable' speak for the whole behaviour on that view, as they do for a clause; 'not-applicable' needs a basis.
// An observation that names a behaviour which is not on the list stops the pass, as an unknown clause does.
const BEHAVIOUR_RESULTS = {satisfied: 'passed', failed: 'failed', unproven: 'unproven', 'not-applicable': 'notApplicable'};
export function behavioursOf(judged) {
  const rows = [], counts = Object.fromEntries(behaviours.map(b => [b.id, {passed: 0, failed: 0, unproven: 0, notApplicable: 0, unspoken: 0}]));
  const forCells = judged.map(j => ({...j, observations: j.observations.filter(o => o.limit !== BEHAVIOURS)}));
  for (const j of judged) {
    const said = j.observations.filter(o => o.limit === BEHAVIOURS);
    for (const o of said) {
      check(behaviours.some(b => b.id === o.clause), 'observation for an unknown behaviour ' + BEHAVIOURS + '/' + o.clause + ' on ' + j.tuple.id);
      check(Object.hasOwn(BEHAVIOUR_RESULTS, o.result), 'a result is one of ' + Object.keys(BEHAVIOUR_RESULTS).join(', ') + ', got ' + JSON.stringify(o.result) + ' (' + BEHAVIOURS + '/' + o.clause + ' on ' + j.tuple.id + ')');
      check(o.result !== 'not-applicable' || o.basis, 'not applicable needs a basis (' + BEHAVIOURS + '/' + o.clause + ' on ' + j.tuple.id + ')');
      check(said.filter(x => x.clause === o.clause).length === 1, 'two observations of one behaviour (' + BEHAVIOURS + '/' + o.clause + ' on ' + j.tuple.id + '): one \'satisfied\' would settle what the other left open');
    }
    for (const b of behaviours) {
      const o = said.find(x => x.clause === b.id), status = o ? BEHAVIOUR_RESULTS[o.result] : 'unproven';
      // Unproven where no reading spoke: provisional, the lead's, 6:40 AM MT 5 December ("it is the strict side"); which views owe each behaviour he rules later.
      rows.push({view: j.tuple.id, behaviour: b.id, status, reason: o ? o.reason : 'no reading speaks for this behaviour on this view',
        ...(o ? {facts: o.facts, ...(o.basis ? {basis: o.basis} : {}), ...(o.facts?.address ? {address: o.facts.address} : {})} : {})});
      counts[b.id][status]++; if (!o) counts[b.id].unspoken++;
    }
  }
  const total = k => rows.filter(r => r.status === k).length;
  return {list: behaviours, views: judged.length, rows, counts, failed: total('failed'), unproven: total('unproven'), forCells,
    note: 'a list beside the limits (lead, 5 December 2026, 6:25 AM MT): in no cell and no count of the cells; a behaviour failed or unproven on a view visited keeps the pass from reading complete, as a cell does (ruled, the lead, 6:37 AM MT 5 December 2026); a behaviour no reading spoke for on a view is unproven there (provisional, the lead\'s, 6:40 AM MT 5 December)'};
}
// The lines the command prints of them: the list with each kit line and its counts, every failure whole, the unproven that a
// reading spoke for by their reasons (the first view named).
export function behaviourLines(b) {
  const name = id => BEHAVIOURS + '/' + id, lines = ['Behaviours of the subject (a list beside the limits, in no cell and no count of the cells): ' + b.list.length + ', each read on each of the ' + b.views + ' views visited.'];
  for (const x of b.list) { const c = b.counts[x.id];
    lines.push('  ' + name(x.id) + ' (' + x.kit.file + ' line ' + x.kit.line + '): ' + c.passed + ' passed, ' + c.failed + ' failed, ' + c.unproven + ' unproven, ' + c.notApplicable + ' not applicable; no reading spoke for it on ' + c.unspoken + ' of them.'); }
  for (const r of b.rows) if (r.status === 'failed') lines.push('  FAILED ' + r.view + ' ' + name(r.behaviour) + ': ' + r.reason);
  const groups = new Map();
  for (const r of b.rows) if (r.status === 'unproven' && r.facts !== undefined) { const key = r.behaviour + '\n' + r.reason, g = groups.get(key) ?? {first: r.view, n: 0, r}; g.n++; groups.set(key, g); }
  for (const g of groups.values()) lines.push('  unproven on ' + g.n + ' (' + g.first + ' first) ' + name(g.r.behaviour) + ': ' + g.r.reason);
  return lines;
}
// The band of a window. Lead, 5 December 2026, 3:13 AM MT: "The judge reads it from the config by name, the width and
// layout.breakpoints.wideMinHeight together. A window 1440 wide and under 940 high is medium." 940 was the number of that hour.
// Lead, 6 December 2026, 7:43 AM MT: "The number is 840, as you measured it." A window 1440 wide and under 840 high is medium. The product reads the same
// numbers the same way (src/app/panelLayout.ts). The number is not guessed: breakpoints without it stop the caller.
export function bandOf(breakpoints, width, height) {
  check(Number.isFinite(breakpoints?.wide) && Number.isFinite(breakpoints?.medium), 'layout.breakpoints must give wide and medium as numbers');
  check(Number.isFinite(breakpoints.wideMinHeight) && breakpoints.wideMinHeight > 0, 'layout.breakpoints.wideMinHeight is not a number: the wide band is read from the width and that height together, and it is not guessed');
  check(Number.isFinite(width) && Number.isFinite(height), 'a window needs a width and a height to have a band');
  return width >= breakpoints.wide && height >= breakpoints.wideMinHeight ? 'wide' : width >= breakpoints.medium ? 'medium' : 'sheets';
}
// The view of one of the judge's own pages: one of the config's sizes by name, or a window of the page's own (fixtures/index.mjs, fxAt),
// and the band of that window. cli.mjs, the live tests and every reading's own test take a fixture's view from here.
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
