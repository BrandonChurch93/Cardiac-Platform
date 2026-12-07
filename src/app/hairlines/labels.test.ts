import {describe, expect, it} from 'vitest';
import config from '../../../config/showcase.json';
import {LAYERS} from '../../core/beat-controls';
import {anchorLayers, countAt, defaultLabels, labelsFor, layerOn, layersOff, wordsOf} from './labels';

describe('the hairline label selector', () => {
  it('gives the key screen its three labels from config, in order of importance', () => {
    const w = config.cases.wren;
    expect(labelsFor('FI-4', 'wave').map(l => [l.id, l.anchor, l.text, l.show])).toEqual([
      ['speed-healthy', 'speed-healthy', w.speeds.healthyMuscle.value + ' ' + w.speeds.healthyMuscle.unit, 'load'],
      ['speed-channel', 'speed-channel', w.speeds.channel1.value + ' ' + w.speeds.channel1.unit, 'load'],
      ['wall-thinnest', 'wall-thinnest', w.wall.thinnest.value + ' ' + w.wall.thinnest.unit, 'load'],
    ]);
    // The approved key picture reads these three.
    expect(labelsFor('FI-4', 'wave').map(l => l.text)).toEqual(['0.65 m/s', '0.29 m/s', '2.1 mm']);
  });

  it('gives the safety screen the artery and the nerve with their distances', () => {
    const s = config.cases.wren.safety;
    expect(labelsFor('PL-5', 'safety').map(l => l.text)).toEqual([s.nearestArtery.value + ' ' + s.nearestArtery.unit, s.breathingNerve.value + ' ' + s.breathingNerve.unit]);
  });

  // Ruling of the lead, 10:15:02 PM MT, 6 December 2026 (the kit names labels for FI-1 to FI-4 only; the screen's drawing
  // shows one line to the thin wall): "One label on FI-5 as on the key screen: dot, line and the value, for the site
  // wall-thinnest."
  it('gives the wall screen one label, the thinnest wall, with the value config holds and at the site the key screen uses', () => {
    const w = config.cases.wren.wall.thinnest;
    expect(labelsFor('FI-5', 'wall').map(l => [l.id, l.anchor, l.text, l.show])).toEqual([['wall-thinnest', 'wall-thinnest', w.value + ' ' + w.unit, 'load']]);
    expect(labelsFor('FI-5', 'wall')[0]).toEqual(labelsFor('FI-4', 'wave').find(l => l.id === 'wall-thinnest'));
    // It goes with the layer its site goes with, as on the key screen: off with Scar, on with every other layer off.
    expect(layerOn(labelsFor('FI-5', 'wall')[0].anchor, ['Scar'])).toBe(false);
    expect(layerOn(labelsFor('FI-5', 'wall')[0].anchor, LAYERS.filter(l => l !== 'Scar'))).toBe(true);
  });

  it('shows none on every other screen, and none when the heart is not in the screen\'s own state', () => {
    for (const screen of config.screens) {
      const labels = labelsFor(screen.code, screen.heartState);
      if (screen.code in defaultLabels) expect(labels.length).toBeGreaterThan(0);
      else expect(labels).toEqual([]);
      expect(labelsFor(screen.code, 'no-such-state')).toEqual([]);
    }
    expect(labelsFor('NO-1', 'rest')).toEqual([]);
  });

  it('never shows more at load than the configured maximum', () => {
    for (const screen of config.screens) expect(labelsFor(screen.code, screen.heartState).filter(l => l.show === 'load').length).toBeLessThanOrEqual(config.layout.hairlines.max);
  });

  it('uses config when config names a screen\'s labels, and the documented default when it does not', () => {
    const source = {screens: [{code: 'X-1', heartState: 'rest'}, {code: 'FI-4', heartState: 'wave'}], layout: {hairlines: {labels: {'X-1': [
      {id: 'a', anchor: 'spot-a', value: 'cases.wren.wall.healthyWall'},
      {id: 'b', anchor: 'spot-b', value: 'cases.wren.flow.line', show: 'dwell' as const},
      {id: 'a', anchor: 'again', value: 'cases.wren.wall.thinnest'},
      {id: 'c', anchor: 'spot-c', value: 'cases.nowhere.at.all'},
      {id: 'd', anchor: '', value: 'cases.wren.wall.thinnest'},
    ]}}}};
    expect(labelsFor('X-1', 'rest', source).map(l => [l.id, l.anchor, l.text, l.show])).toEqual([['a', 'spot-a', '9 mm', 'load'], ['b', 'spot-b', '0.80', 'dwell']]);
    expect(labelsFor('FI-4', 'wave', source).map(l => l.id)).toEqual(defaultLabels['FI-4'].map(l => l.id));
  });

  it('splits a label into the number that counts and the unit that fades in', () => {
    const speed = labelsFor('FI-4', 'wave')[0];
    expect([speed.number, speed.unit, speed.amount, speed.decimals]).toEqual(['0.65', ' m/s', 0.65, 2]);
    expect(speed.number + speed.unit).toBe(speed.text);
    expect(wordsOf({id: 'x', anchor: 'x', value: 'cases.wren.flow.line'})).toMatchObject({number: '0.80', unit: '', decimals: 2});
    expect(wordsOf({id: 'x', anchor: 'x', value: 'cases.wren.safety.clot'})).toMatchObject({text: 'no clot', number: 'no clot', unit: '', amount: null});
    expect(wordsOf({id: 'x', anchor: 'x', value: 'cases.wren.channels'})).toBeNull();
  });

  it('counts up with the finished number\'s decimals and ends on the finished number', () => {
    const speed = labelsFor('FI-4', 'wave')[0], artery = labelsFor('PL-5', 'safety')[0];
    expect(countAt(speed, 0)).toBe('0.00');
    expect(countAt(speed, 0.5)).toBe('0.33');
    expect(countAt(speed, 1)).toBe('0.65');
    expect(countAt(artery, 0.5)).toBe('6');
    expect(countAt(artery, 1)).toBe('11');
    expect(countAt({amount: null, decimals: 0, number: 'no clot'}, 0.2)).toBe('no clot');
    for (let i = 0; i <= 20; i++) expect(countAt(speed, i / 20)).toHaveLength(speed.number.length);
  });
});

describe('the layer of the heart a label goes with (ruling of the lead, 6 December 2026)', () => {
  it('reads the layers asked off as the scene writes them on the heart\'s element', () => {
    expect(layersOff(null)).toEqual([]);
    expect(layersOff(undefined)).toEqual([]);
    expect(layersOff('')).toEqual([]);
    expect(layersOff('Wave')).toEqual(['Wave']);
    expect(layersOff('Wave Scar  Channels')).toEqual(['Wave', 'Scar', 'Channels']);
  });
  it('puts the healthy speed with Wave, the channel\'s speed and the Channel 1 row\'s site with Channels, the wall with Scar', () => {
    expect(layerOn('speed-healthy', [])).toBe(true);
    expect(layerOn('speed-healthy', ['Wave'])).toBe(false);
    expect(layerOn('speed-healthy', ['Scar', 'Channels'])).toBe(true);
    expect(layerOn('speed-channel', ['Channels'])).toBe(false);
    expect(layerOn('speed-channel-entrance', ['Channels'])).toBe(false);
    expect(layerOn('speed-channel', ['Wave', 'Scar'])).toBe(true);
    expect(layerOn('wall-thinnest', ['Scar'])).toBe(false);
    expect(layerOn('wall-thinnest', ['Wave', 'Channels'])).toBe(true);
    // Every label FI-4 shows has a layer, and with every layer off none of them is on.
    expect(defaultLabels['FI-4'].filter(l => layerOn(l.anchor, ['Wave', 'Scar', 'Channels']))).toEqual([]);
    // The names are the scene's own.
    for (const name of Object.values(anchorLayers)) expect(LAYERS).toContain(name);
  });
  it('leaves a label with no layer where it is, whatever is off', () => {
    expect(layerOn('artery-nearest', ['Wave', 'Scar', 'Channels', 'Vessels', 'Fat'])).toBe(true);
  });
});
