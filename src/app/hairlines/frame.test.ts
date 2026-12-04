import {describe, expect, it} from 'vitest';
import config from '../../../config/showcase.json';
import {drawnFor, fixture, labelSize, sizeNames, type SizeName} from './fixtures';
import {askedFor, hoverAt, capHeight, dotRadius, k1, layOut, layoutKey, linesOn, readDrawn, rowEnd, sourceLines, spotAt, type Scene, type SourceRow} from './frame';
import type {Label} from './labels';
import {audit, follow, type SolveInput} from './solver';

const label = (id: string, text: string): Label => ({id, anchor: id, show: 'load', text, number: text, unit: '', amount: null, decimals: 0});

/** A fixture as the layer would see it at a phase of the beat, with one panel row pointing at its own dot in the tissue. */
function sceneFor(name: SizeName, phase = 0, withRow = true): Scene {
  const f = fixture(name), raw = drawnFor(f, phase);
  const [l, t, r, b] = f.readout.heart.outline, panel = f.panels.find(p => p.role === 'main' || p.role === 'sheet')!;
  const rest: [number, number] = [l + 0.62 * (r - l), t + 0.55 * (b - t)], far = Math.hypot(rest[0] - (l + r) / 2, rest[1] - (t + b) / 2) * 0.1;
  const s = Math.sin(phase * 2 * Math.PI);
  raw.anchors.push({id: 'channel-1', screen: [rest[0] + far * s * 0.7, rest[1] - far * s * 0.7], rest, travel: far, facing: true});
  const rows: SourceRow[] = withRow ? [{anchor: 'channel-1', box: panel.role === 'sheet' ? [panel.box[0] + 20, panel.box[1] + 16, panel.box[2] - 20, panel.box[1] + 44] : [panel.box[0] + 24, panel.box[1] + 300, panel.box[2] - 24, panel.box[1] + 330]}] : [];
  return {viewport: f.viewport, drawn: readDrawn(raw)!, labels: f.labels.map(x => label(x.id, x.text)), sizes: f.sizes, panels: f.panels, rows};
}

/** The solver's input as it would be if the dots stood where they are drawn on this frame. */
function asDrawn(scene: Scene, input: SolveInput, sources: ReturnType<typeof layOut>['sources']): SolveInput {
  const at = (id: string) => scene.drawn.anchors.find(a => a.id === id)!.screen;
  return {...input, anchors: input.anchors.map(a => ({...a, screen: at(a.id), travel: 0})), reserved: sources.map(s => [at(s.anchor), s.line[1]]), reservedTravel: []};
}

describe('reading a drawn frame', () => {
  it('takes the envelope and each anchor\'s dot, rest, travel and facing', () => {
    const drawn = readDrawn({frame: {index: 7, frozen: true, timeMs: 116.7}, envelope: [10, 20, 110, 220], anchors: [{id: 'a', screen: [50, 60], rest: [51, 61], travel: 4, facing: true, depth: 3}]})!;
    expect(drawn).toEqual({frame: {index: 7, frozen: true, timeMs: 116.7}, envelope: [10, 20, 110, 220], steady: true, anchors: [{id: 'a', screen: [50, 60], rest: [51, 61], travel: 4, facing: true}]});
  });

  it('falls back to the outline and to the dot itself when the steadier values are missing, and says so', () => {
    const drawn = readDrawn({frame: {index: 0}, heart: {outline: [0, 0, 100, 100]}, anchors: [{id: 'a', screen: [5, 6], facing: true}]})!;
    expect(drawn.envelope).toEqual([0, 0, 100, 100]);
    expect(drawn.anchors[0]).toEqual({id: 'a', screen: [5, 6], rest: [5, 6], travel: 0, facing: true});
    expect(drawn.steady).toBe(false);
    expect(drawn.frame).toEqual({index: 0, frozen: false, timeMs: null});
  });

  it('refuses what is not a frame and drops anchors it cannot use', () => {
    for (const bad of [null, 3, 'x', {}, {anchors: []}, {envelope: [0, 0, 1], anchors: []}, {envelope: [5, 5, 1, 1], anchors: []}]) expect(readDrawn(bad)).toBeNull();
    const drawn = readDrawn({envelope: [0, 0, 9, 9], anchors: [null, {id: 'a'}, {id: '', screen: [1, 1]}, {id: 'b', screen: [1, NaN]}, {id: 'c', screen: [1, 2], facing: 'yes'}, {id: 'c', screen: [3, 4], facing: true}]})!;
    expect(drawn.anchors).toEqual([{id: 'c', screen: [1, 2], rest: [1, 2], travel: 0, facing: false}]);
  });
});

describe('label size', () => {
  it('is never under the text limit and keeps the key picture\'s proportion to the heart', () => {
    for (const name of sizeNames) {
      const {height} = config.layout.sizes[name];
      for (const heart of [0, 100, 300, 640, 900]) {
        const cap = capHeight(height, heart);
        expect(Number.isInteger(cap)).toBe(true);
        expect(cap).toBeGreaterThanOrEqual(config.layout.text.minCapShare * height);
        expect(cap).toBeGreaterThanOrEqual(k1.capPx / k1.heartPx * heart);
        expect(cap).toBeLessThan(Math.max(config.layout.text.minCapShare * height, k1.capPx / k1.heartPx * heart) + 1);
      }
    }
    // On K1 itself: 941 px tall, heart 640 px, capitals 20 px, dot 10 px across.
    expect(capHeight(941, 640)).toBe(20);
    expect(dotRadius(20)).toBe(5);
  });
});

describe.each(sizeNames)('laying out a frame at %s', (name: SizeName) => {
  it('breaks no rule at rest, and none at any phase of a beat that swells and twists', () => {
    const rest = sceneFor(name), layout = layOut(rest);
    expect(audit(layout.input, layout.solution)).toEqual([]);
    expect(layout.solution.shown.length).toBeGreaterThan(0);
    expect(layout.sources.map(s => s.id)).toEqual(['source:channel-1']);
    for (let i = 0; i < 48; i++) {
      const scene = sceneFor(name, i / 48), lines = linesOn(layout, scene.drawn, scene.labels);
      const dots = Object.fromEntries(scene.labels.map(l => [l.id, scene.drawn.anchors.find(a => a.id === l.anchor)!.screen]));
      expect(audit(asDrawn(scene, layout.input, layout.sources), follow(layout.solution, dots))).toEqual([]);
      // Every line ends exactly on its dot of this frame; the label and the far end have not moved.
      for (const line of lines) {
        expect(line.line[0]).toEqual(scene.drawn.anchors.find(a => a.id === line.anchor)!.screen);
        const placed = layout.solution.shown.find(p => p.id === line.id);
        if (placed) { expect(line.box).toEqual(placed.box); expect(line.line[1]).toEqual(placed.line[1]); }
      }
    }
  });

  it('solves once for a pose: the key does not change through the beat and does change with the pose', () => {
    const key = layoutKey(sceneFor(name));
    for (let i = 1; i < 12; i++) expect(layoutKey(sceneFor(name, i / 12))).toBe(key);
    const turned = sceneFor(name);
    turned.drawn.anchors[0].rest = [turned.drawn.anchors[0].rest[0] + 3, turned.drawn.anchors[0].rest[1]];
    expect(layoutKey(turned)).not.toBe(key);
    expect(layoutKey({...sceneFor(name), panels: []})).not.toBe(key);
  });

  it('gives the same layout for the same frame, with no history', () => {
    expect(layOut(sceneFor(name))).toEqual(layOut(sceneFor(name)));
  });

  it('counts a panel row\'s line toward the maximum and keeps labels clear of it', () => {
    const scene = sceneFor(name), [l, t, r, b] = scene.drawn.envelope, max = config.layout.hairlines.max;
    const many = Array.from({length: max}, (_, i) => 'm' + i);
    const anchors = [...scene.drawn.anchors.filter(a => a.id === 'channel-1'), ...many.map((id, i) => ({id, screen: [l + (r - l) * (0.2 + 0.12 * i), t + (b - t) * (0.2 + 0.1 * i)] as [number, number], rest: [l + (r - l) * (0.2 + 0.12 * i), t + (b - t) * (0.2 + 0.1 * i)] as [number, number], travel: 0, facing: true}))];
    const crowded: Scene = {...scene, drawn: {...scene.drawn, anchors}, labels: many.map(id => label(id, '0.65 m/s')), sizes: Object.fromEntries(many.map(id => [id, labelSize('0.65 m/s', scene.viewport.height, b - t)]))};
    const layout = layOut(crowded);
    expect(audit(layout.input, layout.solution)).toEqual([]);
    expect(layout.sources).toHaveLength(1);
    expect(layout.solution.shown.length + layout.sources.length).toBeLessThanOrEqual(max);
    expect(layout.solution.hidden.map(h => h.reason)).toContain('over-limit');
    expect(layOut({...crowded, rows: []}).solution.hidden.map(h => h.reason)).not.toContain('over-limit');
  });
});

describe('a panel row\'s line to its source', () => {
  const scene = sceneFor('wide');
  it('starts at the middle of the row\'s edge that faces the heart', () => {
    expect(rowEnd([1400, 300, 1800, 330], [600, 0, 1200, 900])).toEqual([1400, 315]);
    expect(rowEnd([100, 300, 400, 330], [600, 0, 1200, 900])).toEqual([400, 315]);
  });
  it('is not drawn to tissue that faces away, to an unknown anchor, or twice to one dot', () => {
    const away = {...scene.drawn, anchors: scene.drawn.anchors.map(a => ({...a, facing: false}))};
    expect(sourceLines(away, scene.rows, scene.viewport)).toEqual([]);
    expect(sourceLines(scene.drawn, [{anchor: 'nowhere', box: [0, 0, 10, 10]}], scene.viewport)).toEqual([]);
    expect(sourceLines(scene.drawn, [...scene.rows, ...scene.rows], scene.viewport)).toHaveLength(1);
    expect(sourceLines(scene.drawn, scene.rows, scene.viewport, 0)).toEqual([]);
  });
});

describe('finding the spot under the pointer', () => {
  const anchors = [{id: 'a', screen: [100, 100] as [number, number]}, {id: 'b', screen: [130, 100] as [number, number]}];
  it('takes the nearest dot within the touch radius and none outside it', () => {
    const radius = config.layout.minTouchPx / 2;
    expect(spotAt([104, 101], anchors, radius)).toBe('a');
    expect(spotAt([120, 100], anchors, radius)).toBe('b');
    expect(spotAt([100, 100 + radius], anchors, radius)).toBe('a');
    expect(spotAt([100, 101 + radius], anchors, radius)).toBeNull();
  });
});

describe('which labels are asked for', () => {
  const atLoad = label('a', '0.65 m/s'), onDwell: Label = {...label('b', '0.08 m/s'), show: 'dwell'}, other: Label = {...label('c', '0.34 m/s'), show: 'dwell'};
  const all = [atLoad, onDwell, other], spots = [{id: 'b', screen: [100, 100] as [number, number]}, {id: 'c', screen: [300, 100] as [number, number]}];
  const dwell = config.motion.interactions.find(i => i.n === 16)!.ms.dwell as number, radius = config.layout.minTouchPx / 2;
  const none = new Set<string>(), ids = (l: Label[]) => l.map(x => x.id);

  it('shows only the labels the screen shows at load until something is asked for', () => {
    expect(ids(askedFor(all, none, {id: null, since: 0}, 5000, false, dwell))).toEqual(['a']);
  });
  it('adds a label only after the pointer has rested on its spot for the dwell time, and drops it when the pointer leaves', () => {
    let hover = hoverAt({id: null, since: 0}, {at: [104, 97], touch: false}, spots, radius, 1000);
    expect(hover).toEqual({id: 'b', since: 1000});
    expect(ids(askedFor(all, none, hover, 1000 + dwell - 1, false, dwell))).toEqual(['a']);
    // Staying on the spot keeps the time it came; the dwell does not restart each frame.
    hover = hoverAt(hover, {at: [110, 104], touch: false}, spots, radius, 1000 + dwell - 1);
    expect(hover.since).toBe(1000);
    expect(ids(askedFor(all, none, hover, 1000 + dwell, false, dwell))).toEqual(['a', 'b']);
    hover = hoverAt(hover, {at: [200, 100], touch: false}, spots, radius, 2000);
    expect(ids(askedFor(all, none, hover, 2000, false, dwell))).toEqual(['a']);
    // Moving straight to another spot starts that spot's own dwell.
    hover = hoverAt(hoverAt(hover, {at: [100, 100], touch: false}, spots, radius, 3000), {at: [300, 100], touch: false}, spots, radius, 3100);
    expect(hover).toEqual({id: 'c', since: 3100});
    expect(ids(askedFor(all, none, hover, 3100 + dwell - 1, false, dwell))).toEqual(['a']);
  });
  it('never dwells for a finger: touch shows a label by selection only', () => {
    const hover = hoverAt({id: null, since: 0}, {at: [100, 100], touch: true}, spots, radius, 1000);
    expect(hover.id).toBeNull();
    expect(ids(askedFor(all, none, hover, 9000, false, dwell))).toEqual(['a']);
    expect(ids(askedFor(all, new Set(['c']), hover, 9000, false, dwell))).toEqual(['a', 'c']);
  });
  it('keeps config order whatever order things were selected in', () => {
    expect(ids(askedFor(all, new Set(['c', 'b']), {id: null, since: 0}, 0, false, dwell))).toEqual(['a', 'b', 'c']);
  });
  it('counts a rest at once on a frame held for study, which has no clock', () => {
    expect(ids(askedFor(all, none, {id: 'b', since: 0}, 0, true, dwell))).toEqual(['a', 'b']);
  });
});
