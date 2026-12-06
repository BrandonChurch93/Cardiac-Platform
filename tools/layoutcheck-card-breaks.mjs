// THE BREAKS OF WHAT A CARD IS (judge.mjs, cardOf, and the three places measure and judge use it), kept in the judge's folder
// by the lead's order (5 December 2026, 9:50 PM MT: "Keep the runner this time: in the judge's folder as its own commit"). MOVED by the lead on 6 December 2026, 1:02 AM MT, from tools/layoutcheck/card-breaks.mjs to tools/layoutcheck-card-breaks.mjs, beside the judge's folder and outside the pin: it names a test file in earnest and runs it, it is no part of a pass, and the gate lets no hashed file of the judge hold a test file's name. The place changed and not the keeping.
// Each break changes one string of judge.mjs to a wrong one; card.test.mjs is then run and must turn red. A break that leaves
// the test green names a line of the judge that no test of the card holds.
//
//   node tools/layoutcheck-card-breaks.mjs          run every break, one at a time; exit 0 where every one turned the test red
//   node tools/layoutcheck-card-breaks.mjs --list   print the names and change nothing
//
// What it holds itself to (lead, 5 December 2026, 10:09 PM MT), each seen in its own print:
// (a) it does not start unless tools/layoutcheck/judge.mjs is the committed blob, by git's hash of the file; it reads the hash
//     again after each break and at the end, and stops with the words if they ever differ;
// (b) for each break it prints the name, the string it took out, the string it put in, and the tests that went red, word for
//     word; a break that turns nothing red is printed as such and counted apart, and so is one whose string does not stand once;
// (c) it prints its header (HEADER, below), which says what is UNKNOWN of these strings;
// (d) the suite does not pick it up as a test (node --test and Vitest take *.test.mjs; this is layoutcheck-card-breaks.mjs): it is run only
//     by name. tools/layoutcheck/card-breaks.test.mjs reads this file's list and runs no break.
// It writes no file but judge.mjs in the working tree, puts it back after each break in a `finally` and on a signal, and opens
// no browser. It also refuses where anything else under tools/layoutcheck differs from the commit.
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..');
export const FILE = join(here, 'layoutcheck', 'judge.mjs'), TEST = 'tools/layoutcheck/card.test.mjs';
export const HEADER = 'the first run\'s strings were not kept: the first run of these names (5 December 2026, on the tree of fd0b944) was made by a runner that was not kept, and its log kept the names and which tests turned red. '
  + 'These strings were written again from the names; whether each is letter for letter the first run\'s is UNKNOWN. '
  + 'This file is no test and the suite does not pick it up: it is run only by name.';
// git's own hash of a file's bytes (`git hash-object`).
export const blobHash = bytes => createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');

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
  return {exit: r.status, red: [...(r.stdout ?? '').matchAll(/^not ok \d+ - .*$/gm)].map(m => m[0])}; };

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--list')) { for (const [name] of BREAKS) console.log(name); process.exit(0); }
  const git = (...a) => execFileSync('git', a, {cwd: root, encoding: 'utf8'}).trim(), hashNow = () => blobHash(readFileSync(FILE));
  const head = git('rev-parse', 'HEAD'), committed = git('rev-parse', 'HEAD:tools/layoutcheck/judge.mjs'), began = hashNow();
  console.log('breaks of what a card is, on ' + head + ', each against ' + TEST); console.log(HEADER);
  console.log('judge.mjs: committed blob ' + committed + ', in the working tree ' + began);
  if (began !== committed) { console.log('refused: tools/layoutcheck/judge.mjs is not the committed blob; nothing is run and nothing is written'); process.exit(2); }
  const dirty = git('status', '--porcelain', '--', 'tools/layoutcheck');
  if (dirty) { console.log('refused: tools/layoutcheck differs from the commit, so a break could not be told from a change in hand; nothing is run and nothing is written:\n' + dirty); process.exit(2); }
  const good = readFileSync(FILE), text = good.toString('utf8'), back = () => writeFileSync(FILE, good);
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { back(); console.log('stopped by ' + s + '; judge.mjs put back, its hash now ' + hashNow()); process.exit(3); });
  const whole = run(); console.log('unbroken: exit ' + whole.exit + (whole.red.length ? '\n  ' + whole.red.join('\n  ') : ', no test failed'));
  if (whole.exit !== 0) { console.log('the test is red before any break: nothing is run'); process.exit(2); }
  const notRed = [], notRun = []; let red = 0, n = 0;
  for (const [name, from, to] of BREAKS) {
    n++; console.log('\n' + n + '. ' + name + '\n  taken out: ' + from + '\n  put in:    ' + (to === '' ? '(nothing: the string is taken out)' : to));
    const stands = text.split(from).length - 1;
    if (stands !== 1) { notRun.push(name); console.log('  NOT RUN: its string stands ' + stands + ' time(s) in judge.mjs'); continue; }
    let r; try { writeFileSync(FILE, text.replace(from, () => to)); r = run(); } finally { back(); }
    const after = hashNow();
    if (after !== committed) { console.log('  STOPPED: after this break judge.mjs was put back and its hash is ' + after + ', not the committed ' + committed + '; nothing more is run or written'); process.exit(3); }
    if (r.exit !== 0 && r.red.length) { red++; console.log('  exit ' + r.exit + ', turned red:\n    ' + r.red.join('\n    ') + '\n  judge.mjs put back, hash ' + after); }
    else { notRed.push(name); console.log('  TURNED NOTHING RED (exit ' + r.exit + ')\n  judge.mjs put back, hash ' + after); }
  }
  const end = hashNow();
  console.log('\nbreaks ' + BREAKS.length + '; turned a test red ' + red + '; turned nothing red ' + notRed.length + (notRed.length ? ' (' + notRed.join(', ') + ')' : '')
    + '; not run ' + notRun.length + (notRun.length ? ' (' + notRun.join(', ') + ')' : ''));
  console.log('judge.mjs at the end: hash ' + end + (end === committed ? ', the committed blob' : ', NOT THE COMMITTED BLOB ' + committed));
  process.exit(end === committed && !notRed.length && !notRun.length ? 0 : 1);
}
