// Runs under `npm test` (Vitest) and under `node --test`. No browser.
// The wide band (lead, 5 December 2026, 3:13 AM MT): "The judge reads it from the config by name, the width and
// layout.breakpoints.wideMinHeight together." The line itself, in place of the one of that hour:
// "Lead, 6 December 2026, 3:40 AM MT: A window at least 1440 wide and at least 800 high is wide. A window 1440 wide and under 800 high is medium. This is a smaller promise than every laptop: below 1440 wide or 800 high the room stays medium."
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as inv from './inventory.mjs';
import {fixtures} from './fixtures/index.mjs';

const config = JSON.parse(readFileSync(new URL('../../config/showcase.json', import.meta.url), 'utf8')), bp = config.layout.breakpoints;

test('the config names the least height of the wide band', () => {
  assert.equal(typeof bp.wideMinHeight, 'number');
});
test('a window is wide only when it is wide enough and tall enough', () => {
  const {bandOf} = inv, at = {wide: 1440, medium: 1024, wideMinHeight: 800};
  assert.equal(typeof bandOf, 'function');
  assert.equal(bandOf(at, 1440, 700), 'medium');
  assert.equal(bandOf(at, 1440, 799), 'medium');
  assert.equal(bandOf(at, 1440, 800), 'wide');
  assert.equal(bandOf(at, 1920, 1080), 'wide');
  assert.equal(bandOf(at, 1439, 2000), 'medium');
  assert.equal(bandOf(at, 1280, 800), 'medium');
  assert.equal(bandOf(at, 1024, 600), 'medium');
  assert.equal(bandOf(at, 1023, 2000), 'sheets');
  assert.equal(bandOf(at, 390, 844), 'sheets');
});
test('the number is read by name and is not guessed', () => {
  const {bandOf} = inv;
  assert.throws(() => bandOf({wide: 1440, medium: 1024}, 1920, 1080), /wideMinHeight/);
  assert.throws(() => bandOf({wide: 1440, medium: 1024, wideMinHeight: '800'}, 1920, 1080), /wideMinHeight/);
  assert.throws(() => bandOf({wide: 1440, medium: 1024, wideMinHeight: 800}, 1920), /height/);
});
test('the four sizes of the config keep their bands', () => {
  const cells = inv.inventory(config), band = size => cells.find(c => c.size === size).band;
  assert.deepEqual(['wide', 'medium', 'tablet', 'phone'].map(band), ['wide', 'medium', 'sheets', 'sheets']);
});
test('a wide size shorter than the least height is inventoried as medium, with the medium clauses', () => {
  const cfg = structuredClone(config); cfg.layout.sizes.wide.height = bp.wideMinHeight - 1;
  const cell = inv.inventory(cfg).find(c => c.size === 'wide' && c.limit === 'smallerScreens'), when = id => cell.clauses.find(c => c.id === id).when;
  assert.equal(cell.band, 'medium');
  assert.ok(!when('one-panel-at-a-time').startsWith('excluded:'));
  assert.ok(when('wide-wings').startsWith('excluded:'));
});
test('a fixture page is judged in its own window where it names one, and in the config\'s size where it does not', () => {
  const {fixtureTuple} = inv;
  assert.equal(typeof fixtureTuple, 'function');
  const own = fixtures.find(f => f.name === 'ok-1440x700'), sized = fixtures.find(f => f.name === 'ok-wide');
  assert.deepEqual(fixtureTuple(own, config), {id: 'fixture/ok-1440x700', screen: 'FX-1', size: '1440x700', path: '/page.html?case=ok', width: 1440, height: 700, band: 'medium'});
  assert.deepEqual(fixtureTuple(sized, config), {id: 'fixture/ok-wide', screen: 'FX-1', size: 'wide', path: '/page.html?case=ok', ...config.layout.sizes.wide, band: 'wide'});
  assert.equal(fixtureTuple(fixtures.find(f => f.name === 'ok-1440x800'), config).band, 'wide');
  assert.throws(() => fixtureTuple({name: 'x', size: 'nowhere', path: '/'}, config), /window/);
});
test('a config without the number is refused by the live judge with the key and the file named, and replayed by the width alone with that said', () => {
  const {bandRule} = inv;
  assert.equal(typeof bandRule, 'function');
  assert.deepEqual(bandRule(config), {readBy: 'the width and layout.breakpoints.wideMinHeight together', wideMinHeight: bp.wideMinHeight, widthAlone: false});
  const old = structuredClone(config); delete old.layout.breakpoints.wideMinHeight;
  assert.throws(() => bandRule(old), /config\/showcase\.json holds no layout\.breakpoints\.wideMinHeight/);
  assert.deepEqual(bandRule(old, {replay: true}), {readBy: 'the width alone', wideMinHeight: null, widthAlone: true});
  const wrong = structuredClone(config); wrong.layout.breakpoints.wideMinHeight = '800';
  assert.throws(() => bandRule(wrong), /config\/showcase\.json.*layout\.breakpoints\.wideMinHeight/);
  assert.throws(() => bandRule(wrong, {replay: true}), /config\/showcase\.json.*layout\.breakpoints\.wideMinHeight/);
  assert.throws(() => inv.inventory(wrong), /wideMinHeight/);
});
