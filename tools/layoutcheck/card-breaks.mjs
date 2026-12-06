// THE BREAKS OF WHAT A CARD IS (judge.mjs, cardOf, and the three places measure and judge use it), kept in the judge's folder
// by the lead's order (5 December 2026, 9:50 PM MT: "Keep the runner this time: in the judge's folder as its own commit").
// Each break changes one string of judge.mjs to a wrong one; card.test.mjs is then run and must turn red. A break that leaves
// the test green names a line of the judge that no test of the card holds.
//
//   node tools/layoutcheck/card-breaks.mjs          run every break, one at a time; exit 0 where every one turned the test red
//   node tools/layoutcheck/card-breaks.mjs --list   print the names and change nothing
//
// It writes judge.mjs in the working tree and puts it back after each break, in a `finally` and on a signal, and reads it back
// at the end against the bytes it began with. It refuses to begin where tools/layoutcheck differs from the commit. No browser.
// It touches no file outside tools/layoutcheck/judge.mjs. card-breaks.test.mjs holds that each string stands exactly once.
//
// HISTORY. The first run of these 38 names (5 December 2026, on the tree of fd0b944) was made by a runner that was not kept;
// its log kept the names and which tests turned red. The strings below were written again from those names on ae90fab, so
// whether each is letter for letter the first run's is not known.
import {execFileSync, spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..', '..');
export const FILE = join(here, 'judge.mjs'), TEST = 'tools/layoutcheck/card.test.mjs';

// [name, the string as written, the string put in its place]
export const BREAKS = [
  // condition 1: itself one link, an `a` with an address
  ['any-tag-is-a-link', "const linked = e.tag === 'a' && typeof e.card.href === 'string'", "const linked = typeof e.card.href === 'string'"],
  ['no-address-is-a-link', "e.tag === 'a' && typeof e.card.href === 'string' && e.card.href !== '';", "e.tag === 'a';"],
  ['empty-address-is-a-link', "typeof e.card.href === 'string' && e.card.href !== '';", "typeof e.card.href === 'string';"],
  // condition 4: one press and no panel
  ['controls-not-read', "if (controls.length) not.push(", "if (false) not.push("],
  ['controls-anywhere', "const controls = census.elements.filter(x => x.target && within(x)),", "const controls = census.elements.filter(x => x.target),"],
  ['the-card-itself-a-control', "const controls = census.elements.filter(x => x.target && within(x)),", "const controls = census.elements.filter(x => x.target && (within(x) || x.i === e.i)),"],
  ['headings-not-read', "if ((e.card.headings ?? []).length) not.push(", "if (false) not.push("],
  ['scrollers-not-read', "if (scrolls.length) not.push(", "if (false) not.push("],
  ['itself-scrolling-not-read', "if (itself) not.push(", "if (false) not.push("],
  ['opened-not-read', "if (e.opened !== null && e.opened !== undefined) not.push(", "if (false) not.push("],
  ['opened-empty-not-read', "if (e.opened !== null && e.opened !== undefined) not.push(", "if (e.opened) not.push("],
  ['marked-inside-not-read', "if (marked.length) not.push(", "if (false) not.push("],
  ['condition-4-not-held', "if (not.length) faults.push('a card is one press and no panel: '", "if (false) faults.push('a card is one press and no panel: '"],
  // condition 2: the painted words hold the patient of exactly one entry
  ['two-names-pass', "if (named.length > 1) { faults.push('a card\\'s painted words hold", "if (false) { faults.push('a card\\'s painted words hold"],
  ['first-name-wins', "const entry = named[0], screen =", "const entry = config.cases.list[0], screen ="],
  ['no-name-is-a-card', "if (!named.length) return out('claims card and names no case');", "if (!named.length) return out(null, {element: e.desc, i: e.i, case: null, patient: null, opensOn: null, path: e.card.path});"],
  ['no-name-is-a-fault', "if (!named.length) return out('claims card and names no case');", "if (!named.length) { faults.push('claims card and names no case'); return out(null); }"],
  ['words-anywhere', "const painted = census.runs.filter(within).sort(", "const painted = census.runs.slice().sort("],
  ['words-out-of-view-count', "const painted = census.runs.filter(within).sort(", "const painted = [...census.runs, ...(census.outOfView ?? [])].filter(within).sort("],
  ['words-not-ordered', "census.runs.filter(within).sort((a, b) => a.order - b.order).map(r => r.text)", "census.runs.filter(within).map(r => r.text)"],
  // condition 3: its address is that entry's own
  ['address-not-read', "if (linked && e.card.path !== want) faults.push(", "if (false) faults.push("],
  ['address-as-written', "if (linked && e.card.path !== want) faults.push(", "if (linked && e.card.href !== want) faults.push("],
  ['slug-not-put-in', "screen.pattern.split('{case}').join(entry.slug);", "screen.pattern;"],
  ['route-left-out', "const want = config.routes.app + screen.pattern", "const want = screen.pattern"],
  ['address-ends-with', "if (linked && e.card.path !== want) faults.push(", "if (linked && !String(e.card.path).endsWith(want)) faults.push("],
  // what comes back
  ['a-card-with-faults-is-a-card', "return out(null, faults.length ? null : {element: e.desc,", "return out(null, false ? null : {element: e.desc,"],
  ['old-record-is-a-fault', "if (!e.card) return out('this record does not hold the card\\'s address and the headings inside it, so the card is not measured');", "if (!e.card) { faults.push('this record does not hold the card\\'s address and the headings inside it'); return out(null); }"],
  ['no-config-passes', "if (!config) return out('no config was given, so the card is not measured');", "if (!config) return out(null);"],
  ['missing-screen-throws-or-passes', "if (!screen || typeof screen.pattern !== 'string' || typeof config.routes?.app !== 'string') return out(", "if (false) return out("],
  ['not-read-not-said', "const end = why => why + '; ' + CARD_NOT_READ, faults = [],", "const end = why => why, faults = [],"],
  // measure: what is done with what comes back
  ['faults-not-pushed', "for (const why of c.faults) say(why);", ""],
  ['waits-not-pushed', "if (c.waits !== null) unverified.push({element: e.desc, i: e.i, role: 'card', why: c.waits});", ""],
  ['cards-not-kept', "if (c.card) cards.push(c.card); }", "}"],
  // judge: the config handed on, and the count's sentence
  ['config-not-passed', "const m = measure(census, tuple, config), L = config.layout,", "const m = measure(census, tuple), L = config.layout,"],
  ['count-does-not-name-cards', "if (carded) for (let k = n0; k < out.length; k++)", "if (false) for (let k = n0; k < out.length; k++)"],
  ['not-read-said-twice', "carded + (out[k].reason.includes(CARD_NOT_READ) ? '' : '; ' + CARD_NOT_READ)};", "carded + '; ' + CARD_NOT_READ};"],
  ['not-read-never-said-by-count', "carded + (out[k].reason.includes(CARD_NOT_READ) ? '' : '; ' + CARD_NOT_READ)};", "carded};"],
  ['brief-holds-no-cards', "...(role('card').length ? {cards: {measuredAsCards: cards, notRead: CARD_NOT_READ}} : {}),", ""],
];

const run = () => { const r = spawnSync(process.execPath, ['--test', TEST], {cwd: root, encoding: 'utf8'});
  return {exit: r.status, red: [...(r.stdout ?? '').matchAll(/^not ok (\d+)/gm)].map(m => m[1])}; };

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--list')) { for (const [name] of BREAKS) console.log(name); process.exit(0); }
  const dirty = execFileSync('git', ['status', '--porcelain', '--', 'tools/layoutcheck'], {cwd: root, encoding: 'utf8'}).trim();
  if (dirty) { console.error('refused: tools/layoutcheck differs from the commit, so a break could not be told from a change in hand:\n' + dirty); process.exit(2); }
  const good = readFileSync(FILE, 'utf8'), back = () => writeFileSync(FILE, good);
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { back(); console.log('stopped by ' + s + '; judge.mjs put back'); process.exit(3); });
  const head = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim(), notRed = [], notRun = [];
  console.log('breaks of what a card is, on ' + head + ', each against ' + TEST);
  const whole = run(); console.log('unbroken: exit ' + whole.exit + (whole.red.length ? ', not ok ' + whole.red.join(',') : ', no test failed'));
  if (whole.exit !== 0) { console.log('the test is red before any break: nothing is run'); process.exit(2); }
  try {
    for (const [name, from, to] of BREAKS) {
      if (good.split(from).length !== 2) { notRun.push(name); console.log(name + ': NOT RUN, its string stands ' + (good.split(from).length - 1) + ' time(s) in judge.mjs'); continue; }
      let r; try { writeFileSync(FILE, good.replace(from, () => to)); r = run(); } finally { back(); }
      if (r.exit !== 0 && r.red.length) console.log(name + ': exit ' + r.exit + ', not ok ' + r.red.join(','));
      else { notRed.push(name); console.log(name + ': NOT RED (exit ' + r.exit + ')'); }
    }
  } finally { back(); }
  const same = readFileSync(FILE, 'utf8') === good;
  console.log('breaks ' + BREAKS.length + ', turned the test red ' + (BREAKS.length - notRed.length - notRun.length) + ', not red ' + notRed.length + (notRed.length ? ' (' + notRed.join(', ') + ')' : '')
    + ', not run ' + notRun.length + (notRun.length ? ' (' + notRun.join(', ') + ')' : '') + '; judge.mjs read back ' + (same ? 'as it began' : 'DIFFERENT FROM HOW IT BEGAN'));
  process.exit(same && !notRed.length && !notRun.length ? 0 : 1);
}
