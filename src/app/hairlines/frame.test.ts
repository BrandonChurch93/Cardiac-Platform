import {readFileSync} from 'node:fs';
import {describe, expect, it} from 'vitest';
import config from '../../../config/showcase.json';
import {drawnFor, fixture, labelSize, sizeNames, type SizeName} from './fixtures';
import {askedFor, away, calmFor, seen, crowdedOut, givingWay, hoverAt, capHeight, dotRadius, k1, layOut, layoutKey, letGo, linesOn, pageTime, ranked, readDrawn, onPanel, rowEnd, rowMiddle, rowSeen, separationOf, sourceLines, spotAt, spotsAtRest, spotsFor, mediumQuery, touchSize, type Scene, type SourceRow, onWindow} from './frame';
import {bandQueries} from '../panelLayout';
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
    expect(drawn).toEqual({frame: {index: 7, frozen: true, timeMs: 116.7}, pictureMs: null, envelope: [10, 20, 110, 220], steady: true, anchors: [{id: 'a', screen: [50, 60], rest: [51, 61], travel: 4, facing: true, visibleThroughBeat: null}]});
  });

  it('falls back to the dot itself when the steadier values are missing, and says so', () => {
    const drawn = readDrawn({frame: {index: 0}, envelope: [0, 0, 100, 100], anchors: [{id: 'a', screen: [5, 6], facing: true}]})!;
    expect(drawn.envelope).toEqual([0, 0, 100, 100]);
    expect(drawn.anchors[0]).toEqual({id: 'a', screen: [5, 6], rest: [5, 6], travel: 0, facing: true, visibleThroughBeat: null});
    expect(drawn.steady).toBe(false);
    expect(drawn.frame).toEqual({index: 0, frozen: false, timeMs: null});
  });

  it('takes no other box in place of a missing envelope', () => {
    const anchors = [{id: 'a', screen: [5, 6], facing: true}];
    expect(readDrawn({frame: {index: 0}, envelope: null, outline: [0, 0, 100, 100], anchors})).toBeNull();
    expect(readDrawn({frame: {index: 0}, heart: {outline: [0, 0, 100, 100], envelope: [0, 0, 100, 100]}, anchors})).toBeNull();
  });

  it('refuses what is not a frame and drops anchors it cannot use', () => {
    for (const bad of [null, 3, 'x', {}, {anchors: []}, {envelope: [0, 0, 1], anchors: []}, {envelope: [5, 5, 1, 1], anchors: []}]) expect(readDrawn(bad)).toBeNull();
    const drawn = readDrawn({envelope: [0, 0, 9, 9], anchors: [null, {id: 'a'}, {id: '', screen: [1, 1]}, {id: 'b', screen: [1, NaN]}, {id: 'c', screen: [1, 2], facing: 'yes'}, {id: 'c', screen: [3, 4], facing: true}]})!;
    expect(drawn.anchors).toEqual([{id: 'c', screen: [1, 2], rest: [1, 2], travel: 0, facing: false, visibleThroughBeat: null}]);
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

const sheets = (name: SizeName) => fixture(name).viewport.width < config.layout.breakpoints.medium;

describe.each(sizeNames)('laying out a frame at %s', (name: SizeName) => {
  it('breaks no rule at rest, and none at any phase of a beat that swells and twists', () => {
    const rest = sceneFor(name), layout = layOut(rest);
    expect(audit(layout.input, layout.solution)).toEqual([]);
    expect(layout.solution.shown.length).toBeGreaterThan(0);
    // Below the medium breakpoint the panels are flat sheets and a row has no line to its source.
    expect(layout.sources.map(s => s.id)).toEqual(sheets(name) ? [] : ['source:channel-1']);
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
    const anchors = [...scene.drawn.anchors.filter(a => a.id === 'channel-1'), ...many.map((id, i) => ({id, screen: [l + (r - l) * (0.2 + 0.12 * i), t + (b - t) * (0.2 + 0.1 * i)] as [number, number], rest: [l + (r - l) * (0.2 + 0.12 * i), t + (b - t) * (0.2 + 0.1 * i)] as [number, number], travel: 0, facing: true, visibleThroughBeat: true}))];
    const crowded: Scene = {...scene, drawn: {...scene.drawn, anchors}, labels: many.map(id => label(id, '0.65 m/s')), sizes: Object.fromEntries(many.map(id => [id, labelSize('0.65 m/s', scene.viewport.height, b - t)]))};
    const layout = layOut(crowded);
    expect(audit(layout.input, layout.solution)).toEqual([]);
    expect(layout.sources).toHaveLength(sheets(name) ? 0 : 1);
    expect(layout.solution.shown.length + layout.sources.length).toBeLessThanOrEqual(max);
    if (!sheets(name)) expect(layout.solution.hidden.map(h => h.reason)).toContain('over-limit');
    expect(layOut({...crowded, rows: []}).solution.hidden.map(h => h.reason)).not.toContain('over-limit');
  });
});

describe('a panel row\'s line to its source', () => {
  const scene = sceneFor('wide');
  it('ends on the outer edge of the row\'s panel that faces the heart, at the row\'s height', () => {
    expect(rowEnd([1400, 300, 1800, 330], [600, 0, 1200, 900], [1380, 100, 1820, 800])).toEqual([1380, 315]);
    expect(rowEnd([100, 300, 400, 330], [600, 0, 1200, 900], [80, 100, 420, 800])).toEqual([420, 315]);
    // A row that reports no panel ends on its own edge.
    expect(rowEnd([1400, 300, 1800, 330], [600, 0, 1200, 900])).toEqual([1400, 315]);
    expect(rowEnd([100, 300, 400, 330], [600, 0, 1200, 900], null)).toEqual([400, 315]);
  });
  it('follows a turned panel\'s slanting row out to the panel\'s edge', () => {
    // The row's middle line falls 6 px over 300 px; the panel's edge is 20 px beyond the first point.
    expect(rowEnd([1400, 300, 1800, 336], [600, 0, 1200, 900], [1380, 100, 1820, 800], [[1400, 312], [1700, 318]])).toEqual([1380, 311.6]);
    // Two points on top of each other say nothing about the slant.
    expect(rowEnd([1400, 300, 1800, 336], [600, 0, 1200, 900], [1380, 100, 1820, 800], [[1400, 312], [1400.5, 318]])).toEqual([1380, 318]);
  });
  // MEASURED in Chromium on a level page: asked what lies at a point (x, y), the page answers with everything that
  // touches the square of one pixel from (x, y) to (x + 1, y + 1). These tests hold the search to that rule.
  const touches = (left: number, right: number, top: (x: number) => number, bottom: (x: number) => number) => (x: number, y: number) =>
    x + 1 > left && x < right && y + 1 > Math.min(top(x), top(x + 1)) && y < Math.max(bottom(x), bottom(x + 1));
  it('finds a level row\'s middle at the middle of its box, on a page that answers for a whole pixel at a time', () => {
    const glass: [number, number, number, number] = [1576, 80, 1896, 640], heart: [number, number, number, number] = [400, 200, 1100, 900];
    for (const [top, bottom] of [[320, 360], [320.390625, 360.390625], [100, 141]]) {
      const row: [number, number, number, number] = [1576, top, 1896, bottom], middle = rowMiddle(row, touches(1576, 1896, () => top, () => bottom))!;
      expect(middle[0][1], top + ' to ' + bottom).toBeCloseTo((top + bottom) / 2, 1);
      expect(middle[1][1], top + ' to ' + bottom).toBeCloseTo((top + bottom) / 2, 1);
      expect(rowEnd(row, heart, glass, middle)![1], top + ' to ' + bottom).toBeCloseTo((top + bottom) / 2, 1);
    }
  });
  it('finds the middle of a row that is level but lies in a turned panel, where it does not fill its box', () => {
    // Its far end is shorter than its near end: 40 px tall at the left, 30 px at the right, about the same middle height.
    const half = (x: number) => 20 - 5 * (x - 1400) / 400;
    const [a, b] = rowMiddle([1400, 320, 1800, 360], touches(1400, 1800, x => 340 - half(x), x => 340 + half(x)))!;
    expect(a[1]).toBeCloseTo(340, 1);
    expect(b[1]).toBeCloseTo(340, 1);
  });
  it('finds a slanting row\'s middle line by asking which pixels the row touches', () => {
    // A row 30 px tall whose top falls from 300 to 306 across 400 px.
    const top = (x: number) => 300 + 6 * (x - 1400) / 400, on = touches(1400, 1800, top, x => top(x) + 30);
    const [a, b] = rowMiddle([1400, 300, 1800, 336], on)!;
    expect(a[1]).toBeCloseTo(top(a[0]) + 15, 1);
    expect(b[1]).toBeCloseTo(top(b[0]) + 15, 1);
    // The two points are a pixel's middle inside each end of the row.
    expect(a[0]).toBeGreaterThan(1400); expect(b[0]).toBeLessThan(1800); expect(b[0] - a[0]).toBeGreaterThan(390);
    expect(rowMiddle([1400, 300, 1800, 336], () => false)).toBeNull();
    expect(rowMiddle([1400, 300, 1406, 336], on)).toBeNull();
  });
  it('has no line for a row scrolled out of sight, whether the panel cuts it off or an unmarked pane inside the panel', () => {
    // The page from 1024 px up: the mark is on the glass, and a pane without a mark scrolls inside it.
    const glass: [number, number, number, number] = [1576, 80, 1896, 640], pane: [number, number, number, number] = [1576, 240, 1896, 440];
    const below: [number, number, number, number] = [1576, 600, 1896, 640], inside: [number, number, number, number] = [1576, 320, 1896, 360], above: [number, number, number, number] = [1576, 100, 1896, 140];
    // Against the glass alone all three rows read as seen, which is the fault this guards.
    for (const row of [below, inside, above]) expect(rowSeen(row, [glass])).toBe(true);
    expect(rowSeen(below, [glass, pane])).toBe(false);
    expect(rowSeen(above, [glass, pane])).toBe(false);
    expect(rowSeen(inside, [glass, pane])).toBe(true);
    // A row whose middle is on the pane's own edge is still seen; one past the panel is not; with nothing around it, it is seen.
    expect(rowSeen([1576, 420, 1896, 460], [glass, pane])).toBe(true);
    expect(rowSeen([1576, 421, 1896, 461], [glass, pane])).toBe(false);
    expect(rowSeen([1576, 630, 1896, 670], [glass])).toBe(false);
    expect(rowSeen(inside, [])).toBe(true);
    // A box that is no box hides the row rather than showing it.
    expect(rowSeen(inside, [[0, 0, 0, 0]])).toBe(false);
    expect(rowSeen([0, 0, 0, 0], [glass])).toBe(false);
  });
  it('has no end on a panel that is not beside the heart', () => {
    expect(rowEnd([300, 700, 1500, 730], [600, 0, 1200, 900], [200, 650, 1600, 900])).toBeNull();
    const across: SourceRow = {anchor: 'channel-1', box: [300, 700, 1500, 730], panel: [200, 650, 1600, 900]};
    expect(sourceLines(scene.drawn, [across], scene.viewport)).toEqual([]);
  });
  it('lies nowhere under its panel: its far end is on the panel\'s edge and the rest is outside the panel', () => {
    const [line] = sourceLines(scene.drawn, scene.rows.map(r => ({...r, panel: [r.box[0] - 24, r.box[1] - 200, r.box[2] + 24, r.box[3] + 200] as [number, number, number, number]})), scene.viewport);
    expect(line.line[1][0]).toBe(scene.rows[0].box[0] - 24);
    expect(line.line[0][0]).toBeLessThan(line.line[1][0]);
  });
  it('is not drawn below the medium breakpoint, where panels are flat sheets', () => {
    for (const name of sizeNames) {
      const s = sceneFor(name);
      expect(sourceLines(s.drawn, s.rows, s.viewport).length, name).toBe(s.viewport.width < config.layout.breakpoints.medium ? 0 : 1);
    }
    const wide = sceneFor('wide');
    expect(sourceLines(wide.drawn, wide.rows, {...wide.viewport, width: config.layout.breakpoints.medium - 1})).toEqual([]);
  });
  it('asks the layout\'s own question for the breakpoint when the caller has asked the browser, never the layer\'s width', () => {
    // Ruling of the lead, 5 December 2026: the same question as for a touch size. A window exactly at the medium
    // breakpoint with a classic scrollbar: the layer is narrower than the breakpoint by the bar, the layout still
    // stands in its medium band with its panels beside the heart, and the row's line is drawn.
    const medium = config.layout.breakpoints.medium, bar = 15, layer = {width: medium - bar, height: 800};
    const id = scene.rows[0].anchor, anchor = scene.drawn.anchors.find(a => a.id === id)!;
    const drawn = {...scene.drawn, envelope: [300, 200, 600, 600] as [number, number, number, number], anchors: [{...anchor, screen: [450, 400] as [number, number], rest: [450, 400] as [number, number], facing: true}]};
    const rows: SourceRow[] = [{anchor: id, box: [760, 380, 960, 410], panel: [740, 300, 1000, 700]}];
    expect(layer.width).toBeLessThan(medium);
    expect(sourceLines(drawn, rows, layer)).toEqual([]);
    expect(sourceLines(drawn, rows, layer, undefined, true)).toHaveLength(1);
    expect(sourceLines(drawn, rows, layer, undefined, true)[0].line).toEqual([[450, 400], [740, 395]]);
    // And the other way: a layer as wide as the breakpoint or wider in a window the layout calls narrower has none.
    expect(sourceLines(scene.drawn, scene.rows, scene.viewport)).toHaveLength(1);
    expect(sourceLines(scene.drawn, scene.rows, scene.viewport, undefined, false)).toEqual([]);
    // The layout carries the answer through, and solves again when it changes.
    const narrow = {...scene, viewport: layer, drawn, rows, labels: [], sizes: {}, panels: [], spots: []};
    expect(layOut(narrow).sources).toEqual([]);
    expect(layOut({...narrow, mediumOrWider: true}).sources).toHaveLength(1);
    expect(layOut({...scene, mediumOrWider: false}).sources).toEqual([]);
    expect(layoutKey({...narrow, mediumOrWider: true})).not.toBe(layoutKey({...narrow, mediumOrWider: false}));
    expect(layoutKey({...scene, mediumOrWider: true})).toBe(layoutKey(scene));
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

describe('the spots a visitor can reach', () => {
  const radius = config.layout.minTouchPx / 2, viewport = {width: 1280, height: 800};
  const dwell = (id: string): Label => ({...label(id, '0.08 m/s'), show: 'dwell'});
  const at = (id: string, x: number, y: number, facing = true) => ({id, screen: [x, y] as [number, number], facing});
  const ids = (s: {id: string}[]) => s.map(x => x.id);

  it('gives a spot to each label that waits to be asked for, in config\'s order, and none to a label shown at load', () => {
    const labels = [label('a', '0.65 m/s'), dwell('c'), dwell('b')];
    expect(ids(spotsFor(labels, [at('a', 100, 100), at('b', 300, 100), at('c', 500, 100)], [], viewport))).toEqual(['c', 'b']);
  });
  it('gives none where the tissue is turned away, off screen, missing, or under a panel', () => {
    const labels = [dwell('away'), dwell('off'), dwell('gone'), dwell('under'), dwell('clear')];
    const anchors = [at('away', 100, 100, false), at('off', -5, 100), at('under', 1000, 400), at('clear', 600, 400)];
    const panels = [{role: 'supporting', box: [900, 100, 1260, 700] as [number, number, number, number]}];
    expect(ids(spotsFor(labels, anchors, panels, viewport))).toEqual(['clear']);
  });
  it('leaves no spot to the keyboard alone because another is close, and config\'s order decides nothing', () => {
    const labels = [dwell('first'), dwell('second'), dwell('third')];
    const anchors = [at('first', 400, 400), at('second', 400 + radius - 1, 400), at('third', 400 + 2 * radius - 2, 400)];
    const close = spotsFor(labels, anchors, [], viewport);
    expect(close).toEqual(anchors.map(a => ({id: a.id, screen: a.screen})));
    // The same spots whichever label config names first.
    const turned = spotsFor([...labels].reverse(), anchors, [], viewport);
    expect([...turned].reverse()).toEqual(close);
  });
  it('lets the oldest selected label go when a new line would pass the limit, and never a label the screen shows at load', () => {
    const max = config.layout.hairlines.max, atLoad = ['a', 'b', 'c'].map(id => label(id, '0.65 m/s')), picked = ['p1', 'p2', 'p3'].map(dwell);
    expect(letGo([...atLoad, picked[0]], ['p1'], 1, max)).toEqual([]);
    expect(letGo([...atLoad, picked[0], picked[1]], ['p1', 'p2'], 1, max)).toEqual(['p1']);
    expect(letGo([...atLoad, picked[1], picked[0]], ['p2', 'p1'], 1, max)).toEqual(['p2']);
    expect(letGo([...atLoad, ...picked], ['p1', 'p2', 'p3'], 1, max)).toEqual(['p1', 'p2']);
    expect(letGo([...atLoad, ...picked], ['p1', 'p2', 'p3'], 0, max)).toEqual(['p1']);
    // Nothing selected to let go: the solver's own limit is what holds then.
    expect(letGo([...atLoad, ...atLoad, ...atLoad], [], 1, max)).toEqual([]);
  });
  describe('where a place on the tissue is already held', () => {
    const size = {width: 90, height: 24}, labels = [label('load', '0.65 m/s'), dwell('near'), dwell('far')];
    const sizes = {load: size, near: size, far: size}, separation = separationOf(labels, sizes);
    const beating = (id: string, x: number, y: number, travel: number, facing = true) => ({id, screen: [x + travel, y] as [number, number], rest: [x, y] as [number, number], travel, facing});

    it('takes the smallest distance between two dots from the solver, for the labels\' measured sizes', () => {
      expect(separation).toBeGreaterThan(0);
      expect(separationOf(labels, {load: size, near: {width: 90, height: 48}, far: size})).toBe(2 * separation);
    });
    it('offers no spot whose dot would share a place with a label the screen shows at load, and offers it again when they part', () => {
      const close = [beating('load', 400, 400, 3), beating('near', 400 + separation + 5, 400, 3), beating('far', 700, 400, 3)];
      expect(ids(spotsFor(labels, close, [], viewport, {separation}))).toEqual(['far']);
      const apart = [beating('load', 400, 400, 3), beating('near', 400 + separation + 6, 400, 3), beating('far', 700, 400, 3)];
      expect(ids(spotsFor(labels, apart, [], viewport, {separation}))).toEqual(['near', 'far']);
    });
    it('offers the spot when the label at load does not stand: turned away, off screen, missing or under a panel', () => {
      const near = beating('near', 405, 400, 3), far = beating('far', 700, 400, 3);
      expect(ids(spotsFor(labels, [beating('load', 400, 400, 3, false), near, far], [], viewport, {separation}))).toEqual(['near', 'far']);
      expect(ids(spotsFor(labels, [near, far], [], viewport, {separation}))).toEqual(['near', 'far']);
      expect(ids(spotsFor(labels, [beating('load', -4, 400, 3), beating('near', 5, 400, 3), far], [], viewport, {separation}))).toEqual(['near', 'far']);
      const panel = [{role: 'supporting', box: [900, 100, 1260, 700] as [number, number, number, number]}];
      expect(ids(spotsFor(labels, [beating('load', 898, 400, 3), beating('near', 890, 400, 3), far], panel, viewport, {separation}))).toEqual(['near', 'far']);
      // The same two with no panel there: the label at load stands and the spot beside it is not offered.
      expect(ids(spotsFor(labels, [beating('load', 898, 400, 3), beating('near', 890, 400, 3), far], [], viewport, {separation}))).toEqual(['far']);
    });
    it('offers no spot beside the dot of a panel row\'s line', () => {
      const anchors = [beating('near', 400, 400, 3), beating('far', 700, 400, 3)];
      expect(ids(spotsFor(labels, anchors, [], viewport, {separation, sources: [{at: [404, 400], travel: 3}]}))).toEqual(['far']);
      expect(ids(spotsFor(labels, anchors, [], viewport, {separation, sources: []}))).toEqual(['near', 'far']);
    });
    it('judges by where the dots rest, so a spot does not come and go with the beat', () => {
      const through = [0, 0.25, 0.5, 0.75].map(phase => { const d = 3 * Math.sin(2 * Math.PI * phase);
        return ids(spotsFor(labels, [{...beating('load', 400, 400, 3), screen: [400 - d, 400]}, {...beating('near', 400 + separation + 5, 400, 3), screen: [400 + separation + 5 + d, 400]}], [], viewport, {separation})); });
      expect(new Set(through.map(String)).size).toBe(1);
    });
    it('agrees with the solver: a spot that is offered has its label shown when it alone is asked for, and one that is not offered would have been hidden', () => {
      const anchors = [beating('load', 640, 400, 3), beating('near', 640 + separation + 5, 400, 3), beating('far', 700, 330, 3)];
      const offered = ids(spotsFor(labels, anchors, [], viewport, {separation}));
      for (const l of labels.filter(x => x.show === 'dwell')) {
        const scene: Scene = {viewport, drawn: readDrawn({frame: {index: 0, frozen: true}, envelope: [540, 250, 740, 550], anchors})!, labels: [labels[0], l], sizes, panels: [], rows: []};
        expect(layOut(scene).solution.shown.some(p => p.id === l.id)).toBe(offered.includes(l.id));
      }
      expect(offered).toEqual(['far']);
    });
  });
  describe('two selected spots whose dots would share a place', () => {
    const size = {width: 90, height: 24}, labels = [label('load', '0.65 m/s'), dwell('p1'), dwell('p2')], sizes = {load: size, p1: size, p2: size};
    const anchors = [{id: 'load', screen: [600, 330], rest: [600, 330], travel: 3, facing: true}, {id: 'p1', screen: [640, 450], rest: [640, 450], travel: 3, facing: true}, {id: 'p2', screen: [650, 450], rest: [650, 450], travel: 3, facing: true}];
    const sceneOf = (selected: string[], rested: string | null = null): Scene => ({viewport, drawn: readDrawn({frame: {index: 0, frozen: true}, envelope: [540, 250, 740, 550], anchors})!,
      labels: ranked(labels.filter(l => l.show === 'load' || selected.includes(l.id) || l.id === rested), selected), sizes, panels: [], rows: []});

    it('puts the labels at load first, then the selected with the newest first, then the one rested on', () => {
      const all = [label('a', '1'), dwell('b'), dwell('c'), dwell('d'), label('e', '2')];
      expect(ids(ranked(all, ['c', 'b']))).toEqual(['a', 'e', 'b', 'c', 'd']);
      expect(ids(ranked(all, ['b', 'c']))).toEqual(['a', 'e', 'c', 'b', 'd']);
      expect(ids(ranked(all, []))).toEqual(['a', 'e', 'b', 'c', 'd']);
    });
    it('shows the newest and lets the older go, whichever stands first in config', () => {
      const later = layOut(sceneOf(['p1', 'p2'])).solution;
      expect(ids(later.shown)).toEqual(['load', 'p2']);
      expect(crowdedOut(later, ['p1', 'p2'])).toEqual(['p1']);
      const earlier = layOut(sceneOf(['p2', 'p1'])).solution;
      expect(ids(earlier.shown)).toEqual(['load', 'p1']);
      expect(crowdedOut(earlier, ['p2', 'p1'])).toEqual(['p2']);
    });
    it('leaves every selected label shown once the crowded ones have let go', () => {
      const after = layOut(sceneOf(['p2'])).solution;
      expect(crowdedOut(after, ['p2'])).toEqual([]);
      expect(ids(after.shown)).toEqual(['load', 'p2']);
    });
    it('never lets a selected label go for a label the pointer only rests on', () => {
      const rested = layOut(sceneOf(['p2'], 'p1')).solution;
      expect(ids(rested.shown)).toEqual(['load', 'p2']);
      expect(crowdedOut(rested, ['p2'])).toEqual([]);
    });
    it('settles a shared place before the limit, so a label that gives way beside a newer one costs no older selection its place', () => {
      // Two at load, one row's line, an older selection far off, and the two that share a place: six asked, five lines needed.
      const far = {id: 'p0', screen: [560, 520], rest: [560, 520], travel: 3, facing: true}, second = {id: 'load2', screen: [700, 300], rest: [700, 300], travel: 3, facing: true};
      const all = [label('load', '0.65 m/s'), label('load2', '0.29 m/s'), dwell('p0'), dwell('p1'), dwell('p2')], selected = ['p0', 'p1', 'p2'];
      const scene: Scene = {viewport, drawn: readDrawn({frame: {index: 0, frozen: true}, envelope: [540, 250, 740, 550], anchors: [...anchors, far, second]})!,
        labels: ranked(all, selected), sizes: {...sizes, p0: size, load2: size}, panels: [], rows: []};
      const solution = layOut(scene).solution;
      expect(givingWay(solution, all, selected, 0, [], 4)).toEqual(['p1']);
      // With one line fewer allowed, the oldest selection lets go as well: the limit is counted on the labels that could stand.
      const tight = layOut({...scene, labels: ranked(all, selected)}).solution;
      expect(givingWay(tight, all, selected, 1, [], 4)).toEqual(['p1', 'p0']);
      // A label the pointer rests on, past the limit, takes the oldest selection's place (ruling: a new line lets the oldest pinned go).
      expect(givingWay({shown: [], hidden: [{id: 'p2', reason: 'over-limit'}], kept: 0}, all, ['p0', 'p1'], 0, [], 4)).toEqual(['p0']);
      // Nothing that stands lets go for a label that is turned away: it is no line.
      expect(givingWay({shown: [], hidden: [{id: 'p2', reason: 'turned-away'}], kept: 0}, all, ['p0', 'p1'], 0, [], 5)).toEqual([]);
    });
    describe('a selected label whose tissue has turned away', () => {
      const all = [label('load', '0.65 m/s'), label('load2', '0.29 m/s'), dwell('p0'), dwell('p1'), dwell('p2')];
      const hidden = (id: string, reason: 'turned-away' | 'off-screen' | 'covered' | 'over-limit') => ({shown: [], hidden: [{id, reason}], kept: 0});

      it('is away, and so is one whose dot is off the screen or under a panel; a label hidden for any other reason is not', () => {
        const solution = {shown: [], hidden: [{id: 'p0', reason: 'turned-away' as const}, {id: 'p1', reason: 'off-screen' as const}, {id: 'p2', reason: 'covered' as const}, {id: 'load', reason: 'turned-away' as const}, {id: 'load2', reason: 'no-room' as const}], kept: 0};
        expect(away(solution, ['p2', 'p0', 'p1'])).toEqual(['p2', 'p0', 'p1']);
        expect(away(solution, ['p0'])).toEqual(['p0']);
        expect(away(solution, [])).toEqual([]);
        expect(away({shown: [], hidden: [{id: 'p0', reason: 'no-room'}, {id: 'p1', reason: 'shared-dot'}, {id: 'p2', reason: 'over-limit'}], kept: 0}, ['p0', 'p1', 'p2'])).toEqual([]);
      });
      it('keeps its selection while it is away, whatever stands: it is no line and blocks no new line', () => {
        // Two at load and two selected stand: four lines. The fifth asked for is away. Limit five: nothing lets go.
        expect(givingWay(hidden('p2', 'turned-away'), all, ['p0', 'p1', 'p2'], 0, [], 5)).toEqual([]);
        // The same with one row's line: five lines stand, the limit is reached. The one that is away stays selected.
        for (const reason of ['turned-away', 'off-screen', 'covered'] as const) {
          expect(givingWay(hidden('p2', reason), all, ['p0', 'p1', 'p2'], 1, [], 5)).toEqual([]);
          expect(givingWay(hidden('p2', reason), all, ['p0', 'p1', 'p2'], 1, ['p2'], 5)).toEqual([]);
        }
        // A new line past the limit lets the oldest that stands go, as ever, and never the one that is away, however old it is.
        expect(givingWay(hidden('p0', 'turned-away'), all, ['p0', 'p1', 'p2'], 2, ['p0'], 5)).toEqual(['p1']);
      });
      it('is let go at the moment it faces again if no line is free, before any that stands, however new it is', () => {
        const none = {shown: [], hidden: [], kept: 0};
        // Two at load, p0, p1 and one row's line stand: five. p2, the newest selection, was away and faces again: a sixth.
        expect(givingWay(none, all, ['p0', 'p1', 'p2'], 1, ['p2'], 5)).toEqual(['p2']);
        // The solver may have turned it away for the limit itself: the same.
        expect(givingWay(hidden('p2', 'over-limit'), all, ['p0', 'p1', 'p2'], 1, ['p2'], 5)).toEqual(['p2']);
        // The oldest selection coming back: it goes, and the ones that stand stay.
        expect(givingWay(none, all, ['p0', 'p1', 'p2'], 1, ['p0'], 5)).toEqual(['p0']);
        // Without the word that it was away, the oldest that stands would go instead: that is a new line's rule, not this one.
        expect(givingWay(none, all, ['p0', 'p1', 'p2'], 1, [], 5)).toEqual(['p0']);
      });
      it('returns if a line has come free by then', () => {
        const none = {shown: [], hidden: [], kept: 0};
        // Two at load, p0, p1 and p2 coming back: five lines, the limit. Nothing lets go.
        expect(givingWay(none, all, ['p0', 'p1', 'p2'], 0, ['p2'], 5)).toEqual([]);
        // One at load fewer asked for and a row's line instead: still five.
        expect(givingWay(none, all.slice(1), ['p0', 'p1', 'p2'], 1, ['p2'], 5)).toEqual([]);
      });
      it('lets the oldest go first when two come back and one line is free, and counts each once', () => {
        const none = {shown: [], hidden: [], kept: 0};
        // Two at load, one row's line, p2 standing: four. p0 and p1 come back: six. One must go: p0, the older.
        expect(givingWay(none, all, ['p0', 'p1', 'p2'], 1, ['p0', 'p1'], 5)).toEqual(['p0']);
        // Two rows' lines: seven. Both that come back go, and nothing that stands.
        expect(givingWay(none, all, ['p0', 'p1', 'p2'], 2, ['p0', 'p1'], 5)).toEqual(['p0', 'p1']);
        // Three rows' lines: eight. Both go, and then the one that stands, the limit holding at every moment.
        const out = givingWay(none, all, ['p0', 'p1', 'p2'], 3, ['p0', 'p1'], 5);
        expect(out).toEqual(['p0', 'p1', 'p2']);
        expect(new Set(out).size).toBe(out.length);
      });
      it('takes no place from a label that stands when it comes back: it is ranked after every other', () => {
        const five = [label('a', '1'), dwell('b'), dwell('c'), dwell('d'), label('e', '2')];
        expect(ids(ranked(five, ['b', 'c'], ['c']))).toEqual(['a', 'e', 'b', 'd', 'c']);
        expect(ids(ranked(five, ['b', 'c'], ['b', 'c']))).toEqual(['a', 'e', 'd', 'b', 'c']);
        // A label that is not selected is not moved by the word.
        expect(ids(ranked(five, ['b', 'c'], ['d']))).toEqual(['a', 'e', 'c', 'b', 'd']);
      });
    });
    it('lets nothing go that is hidden for another reason, and nothing that is not selected', () => {
      expect(crowdedOut({shown: [], hidden: [{id: 'p1', reason: 'turned-away'}, {id: 'p2', reason: 'off-screen'}, {id: 'load', reason: 'shared-dot'}], kept: 0}, ['p1', 'p2'])).toEqual([]);
      expect(crowdedOut({shown: [], hidden: [{id: 'p1', reason: 'no-room'}, {id: 'p2', reason: 'shared-dot'}], kept: 0}, ['p1', 'p2'])).toEqual(['p1', 'p2']);
    });
  });
  it('is the same for the same frame', () => {
    const labels = [dwell('a'), dwell('b')], anchors = [at('a', 100, 100), at('b', 300, 100)];
    expect(spotsFor(labels, anchors, [], viewport)).toEqual(spotsFor(labels, anchors, [], viewport));
  });
  it('knows a point on a panel from a point beside it', () => {
    const panels = [{role: 'card', box: [900, 100, 1260, 700] as [number, number, number, number]}];
    expect(onPanel([950, 300], panels)).toBe(true);
    expect(onPanel([890, 300], panels)).toBe(false);
    expect(onPanel([950, 300], [])).toBe(false);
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

describe('the time a drawn frame\'s labels move by', () => {
  const frame = (extra: object) => ({frame: {index: 3, timeMs: 50}, envelope: [0, 0, 100, 100], anchors: [], ...extra});
  it('is the picture\'s own time on the page\'s clock, and never the wave\'s', () => {
    expect(readDrawn(frame({pictureMs: 81234.5}))!.pictureMs).toBe(81234.5);
    expect(pageTime(readDrawn(frame({pictureMs: 81234.5}))!)).toBe(81234.5);
    // Two pictures of a held wave: the wave's time stands still and the labels' time goes on.
    const held = [81234.5, 81251.2].map(pictureMs => readDrawn(frame({pictureMs}))!);
    expect(held.map(d => d.frame.timeMs)).toEqual([50, 50]);
    expect(held.map(pageTime)).toEqual([81234.5, 81251.2]);
  });
  it('is none when the frame carries no picture time: such a frame is not drawn, and the wave\'s time is not taken in its place', () => {
    for (const bad of [{}, {pictureMs: null}, {pictureMs: NaN}, {pictureMs: '5'}, {pictureMs: Infinity}]) { const d = readDrawn(frame(bad))!; expect(d.pictureMs).toBeNull(); expect(pageTime(d)).toBeNull(); }
  });
  it('is not needed on a frame held for study, which has no motion', () => {
    expect(pageTime(readDrawn({frame: {index: 19, frozen: true}, envelope: [0, 0, 100, 100], anchors: []})!)).toBe(0);
    expect(pageTime(readDrawn({frame: {index: 19, frozen: true}, pictureMs: 633.3, envelope: [0, 0, 100, 100], anchors: []})!)).toBe(633.3);
  });
  it('drops a site the reader sends with no place on screen, as it does for one behind the eye', () => {
    const d = readDrawn(frame({pictureMs: 1, anchors: [{id: 'behind', screen: null, rest: null, travel: null, depth: null, facing: false}, {id: 'seen', screen: [5, 6], rest: null, travel: null, facing: true}]}))!;
    expect(d.anchors).toEqual([{id: 'seen', screen: [5, 6], rest: [5, 6], travel: 0, facing: true, visibleThroughBeat: null}]);
    expect(d.steady).toBe(false);
  });
});

describe('a frame the scene sends with no envelope, as it does for a while after every turn', () => {
  const frame = (index: number, envelope: number[] | null, x: number) => ({version: 1, frame: {index, frozen: false, timeMs: index * 1000 / 30}, envelope, anchors: [{id: 'a', screen: [x, 60], rest: [x, 60], travel: 0, facing: true, depth: 1}]});

  it('is not drawn, whatever was reported before it', () => {
    const run = [frame(0, null, 40), frame(31, [10, 20, 110, 220], 50), frame(32, null, 58), frame(33, null, 61), frame(90, [14, 22, 120, 218], 70)];
    expect(run.map(f => readDrawn(f)?.envelope ?? null)).toEqual([null, [10, 20, 110, 220], null, null, [14, 22, 120, 218]]);
    // Nothing is remembered between frames: each frame read alone gives the same as in the run.
    expect(readDrawn(run[2])).toBeNull();
    expect(readDrawn(run[4])).toEqual(readDrawn(JSON.parse(JSON.stringify(run[4]))));
  });
  it('brings the labels in as a fade on the first frame that has an envelope again, and only on that frame', () => {
    expect(calmFor(false, false, true)).toBe('reduced');
    expect(calmFor(false, false, false)).toBe('draw');
    expect(calmFor(false, true, false)).toBe('reduced');
    // A frame held for study has no motion at all, whatever came before it.
    expect(calmFor(true, false, true)).toBe('instant');
    expect(calmFor(true, true, false)).toBe('instant');
  });
});

describe('the layer\'s box on the window', () => {
  // The layer is a fixed box. Where an element above it holds fixed boxes it is placed from that element, and has to be
  // moved back by where it stands; its size is the window's whatever holds it.
  it('is the window\'s box at 1920x1080 where a holder stands at 73,72, and stays there once placed', () => {
    const wide = {width: 1920, height: 1080};
    const first = onWindow([0, 0], [73, 72], wide);
    expect(first).toEqual({shift: [-73, -72], width: 1920, height: 1080});
    expect(onWindow(first.shift, [0, 0], wide)).toEqual(first);
  });
  it('is the window\'s box at 1280x800 where nothing holds it', () => {
    expect(onWindow([0, 0], [0, 0], {width: 1280, height: 800})).toEqual({shift: [0, 0], width: 1280, height: 800});
  });
  it('comes back when the holder lets go, and does not step to and fro over less than a hundredth of a pixel', () => {
    expect(onWindow([-73, -72], [-73, -72], {width: 1280, height: 800})).toEqual({shift: [0, 0], width: 1280, height: 800});
    expect(onWindow([-73, -72], [0.004, -0.004], {width: 1920, height: 1080}).shift).toEqual([-73, -72]);
  });
});

// Rulings of the lead, 5 December 2026, 1:16 AM MT: the solver's rules for spots, and what a touch size is.
describe('what the layout tells the solver about spots and touch', () => {
  const dwell = (id: string): Label => ({...label(id, '0.29 m/s'), show: 'dwell'});

  it('gives the least distance as half the least touch size, read from the key that holds that size', () => {
    const layout = layOut(sceneFor('wide'));
    expect(layout.input.spotClear).toBe(config.layout.minTouchPx / 2);
    // No second number: the source names the key and writes no figure for it.
    const source = readFileSync('src/app/hairlines/frame.ts', 'utf8');
    expect(source).toMatch(/spotClear: config\.layout\.minTouchPx \/ 2/);
    expect(source).not.toMatch(/spotClear: \d/);
    expect(readFileSync('src/app/hairlines/solver.ts', 'utf8')).not.toMatch(/minTouchPx|\b22\b|\b44\b/);
  });

  it('gives every spot of the frame at rest with its travel, asked for or not, and none when the scene names none', () => {
    const scene = sceneFor('wide', 0.25), [first, second] = scene.drawn.anchors;
    const labels = [dwell(first.id), dwell(second.id)];
    const spots = spotsAtRest(spotsFor(labels, scene.drawn.anchors, [], scene.viewport), labels, scene.drawn.anchors);
    expect(spots).toEqual([{id: first.id, screen: first.rest, travel: first.travel}, {id: second.id, screen: second.rest, travel: second.travel}]);
    // The dots are away from rest at this phase: the layout is made on resting places.
    expect(first.screen).not.toEqual(first.rest);
    expect(first.travel).toBeGreaterThan(0);
    // Only the first is asked for; the second still stands in the solver's input as a spot.
    const layout = layOut({...scene, labels: [labels[0]], spots});
    expect(layout.input.spots).toEqual(spots);
    expect(layout.input.anchors.map(a => a.id)).toEqual([first.id]);
    expect(audit(layout.input, layout.solution)).toEqual([]);
    expect(layOut(scene).input.spots).toEqual([]);
  });

  it('calls a size a touch size when the first pointer is coarse or the window is narrower than the medium breakpoint: either one', () => {
    // Ruling of the lead, 5 December 2026: the window is read, by the same question the layout asks for the medium
    // breakpoint, so the labels and the layout cannot disagree. `asks` answers that question as a browser would.
    expect(mediumQuery).toBe(bandQueries(config.layout.breakpoints).medium);
    const medium = config.layout.breakpoints.medium, at = /^\(min-width:(\d+)px\)$/.exec(mediumQuery);
    expect(at && Number(at[1])).toBe(medium);
    const asks = (windowWidth: number) => windowWidth >= Number(at![1]);
    expect(touchSize(asks(medium), false)).toBe(false);
    expect(touchSize(asks(medium - 1), false)).toBe(true);
    expect(touchSize(asks(medium), true)).toBe(true);
    expect(touchSize(asks(1920), true)).toBe(true);
    for (const name of sizeNames) expect(touchSize(asks(config.layout.sizes[name].width), false), name).toBe(sheets(name));
    const scene = sceneFor('phone');
    expect(layOut(scene).input.touch).toBe(false);
    expect(layOut({...scene, touch: true}).input.touch).toBe(true);
  });

  it('reads the window and not the layer: a layer narrower than its window by a scrollbar is no touch size at the breakpoint', () => {
    // A window exactly at the medium breakpoint with a classic scrollbar: the layer's own box is narrower than the
    // breakpoint by the bar, and the layout still stands in its medium band.
    const medium = config.layout.breakpoints.medium, bar = 15, windowWidth = medium, layerWidth = windowWidth - bar;
    expect(layerWidth).toBeLessThan(medium);
    const asks = (width: number) => width >= medium;
    expect(touchSize(asks(windowWidth), false)).toBe(false);
    const scene = sceneFor('medium');
    expect(layOut({...scene, viewport: {...scene.viewport, width: layerWidth}, touch: touchSize(asks(windowWidth), false)}).input.touch).toBe(false);
  });

  it('solves again when the spots or the touch answer change', () => {
    const scene = sceneFor('wide'), key = layoutKey(scene), spot = {id: 's', screen: [700, 400] as [number, number], travel: 2};
    expect(layoutKey({...scene, spots: [], touch: false})).toBe(key);
    expect(layoutKey({...scene, touch: true})).not.toBe(key);
    expect(layoutKey({...scene, spots: [spot]})).not.toBe(key);
    expect(layoutKey({...scene, spots: [{...spot, screen: [701, 400]}]})).not.toBe(layoutKey({...scene, spots: [spot]}));
    expect(layoutKey({...scene, spots: [{...spot, travel: 3}]})).not.toBe(layoutKey({...scene, spots: [spot]}));
  });
});

// Rulings of the lead (5:46 and 6:25 AM MT, 5 December 2026): a label goes by the scene's word on whether its site is seen,
// not by `facing`. The word is `visibleThroughBeat`: true only if the site faces the eye now and at every frame of the beat,
// for the picture's eye; false when not; null where the scene gave none. It says nothing of tissue in front (the scene's own
// words, src/core/anchor-sites.ts). A site where it is false is as a site turned away: no label, no line of a row, no spot,
// and ONE reason, `turned-away` (lead, 11:33 AM MT, 5 December 2026): the layer is told nothing of tissue and names none.
describe('a site the scene says is not seen', () => {
  const name: SizeName = 'wide';
  const raw = (word?: unknown, facing = true, key = 'visibleThroughBeat') => ({frame: {index: 3, frozen: false, timeMs: 100}, pictureMs: 5, envelope: [10, 20, 110, 220],
    anchors: [{id: 'a', screen: [50, 60], rest: [51, 61], travel: 4, facing, depth: 3, ...(word === undefined ? {} : {[key]: word})}]});
  /** The scene of a size with the scene's word on every site of it set to `word`, and, where given, its `facing`. */
  const said = (word: boolean | null, phase = 0, facing?: boolean): Scene => { const scene = sceneFor(name, phase);
    return {...scene, drawn: {...scene.drawn, anchors: scene.drawn.anchors.map(a => ({...a, visibleThroughBeat: word, ...(facing === undefined ? {} : {facing})}))}}; };

  it('reads the scene\'s word with each site, and null where the scene gave none', () => {
    expect(readDrawn(raw(false))!.anchors[0]).toEqual({id: 'a', screen: [50, 60], rest: [51, 61], travel: 4, facing: true, visibleThroughBeat: false});
    expect(readDrawn(raw(true))!.anchors[0].visibleThroughBeat).toBe(true);
    for (const none of [undefined, null, 'yes', 1]) expect(readDrawn(raw(none))!.anchors[0].visibleThroughBeat).toBeNull();
  });

  // The lead, 11:33 AM MT, 5 December 2026: no refusal in the product; the scene and the layer ship in one build. This is the
  // one watch. It reads the scene's file as text (the layer imports nothing of src/core).
  // RED HERE: the scene changed what it draws. Read again `readDrawn` in frame.ts against `drawnDetail` and the type `DrawnDetail`
  // in src/core/scene-readout.ts, key by key (THE VERSION'S RULE stands above that type), and `seen`; only then change this number.
  it('was written against the scene\'s drawn event of version 1', () => {
    const said = /^export const DRAWN_VERSION\s*=\s*(\d+)\s*;/m.exec(readFileSync('src/core/scene-readout.ts', 'utf8'));
    expect(said && Number(said[1])).toBe(1);
  });

  it('reads the word under the name visibleThroughBeat alone: a key named visible is no word', () => {
    const old = readDrawn(raw(false, true, 'visible'))!.anchors[0];
    expect(old).toEqual({id: 'a', screen: [50, 60], rest: [51, 61], travel: 4, facing: true, visibleThroughBeat: null});
    expect(seen(old)).toBe(true);
    expect(seen({facing: true, visible: false} as {facing: boolean})).toBe(true);
  });

  it('goes by that word when it is true or false, and by facing when it is null or absent', () => {
    expect(seen({facing: true, visibleThroughBeat: false})).toBe(false);
    expect(seen({facing: true, visibleThroughBeat: true})).toBe(true);
    expect(seen({facing: false, visibleThroughBeat: true})).toBe(true);
    expect(seen({facing: true, visibleThroughBeat: null})).toBe(true);
    expect(seen({facing: false, visibleThroughBeat: null})).toBe(false);
    expect(seen({facing: true})).toBe(true);
    expect(seen({facing: false})).toBe(false);
  });

  it('shows no label on it, though its tissue faces the visitor at the moment; the label leaves as turned-away, the one reason', () => {
    const open = layOut(said(true)), hidden = layOut(said(false));
    expect(open.solution.shown.length).toBeGreaterThan(0);
    expect(hidden.solution.shown).toEqual([]);
    expect(said(false).drawn.anchors.every(a => a.facing)).toBe(true);
    expect(hidden.solution.hidden.map(h => h.reason)).toEqual(open.solution.shown.map(() => 'turned-away'));
    expect(linesOn(hidden, said(false).drawn, said(false).labels).filter(l => l.kind === 'label')).toEqual([]);
  });

  it('has no word of tissue anywhere: not a reason, not a question, not a branch', () => {
    for (const file of ['src/app/hairlines/frame.ts', 'src/app/hairlines/solver.ts', 'src/app/hairlines/index.tsx', 'src/app/hairlines/lives.ts', 'src/app/hairlines/word.ts'])
      expect(readFileSync(file, 'utf8').match(/behind-tissue|behindTissue|behind nearer tissue|nearer tissue/g) ?? [], file).toEqual([]);
  });

  it('keeps turned-away for a site that does not face the eye, whatever the word, unless the word is true', () => {
    for (const word of [false, null]) {
      const turned = layOut(said(word, 0, false));
      expect(turned.solution.shown).toEqual([]);
      expect(new Set(turned.solution.hidden.map(h => h.reason))).toEqual(new Set(['turned-away']));
    }
    // The word true is the scene's answer for the whole beat: the label stands, as on a site that faces.
    expect(layOut(said(true, 0, false)).solution).toEqual(layOut(said(true)).solution);
    // No word and a facing site: facing stands in, nothing leaves for tissue.
    expect(layOut(said(null)).solution).toEqual(layOut(said(true)).solution);
  });

  it('counts a selected label on it as away, as on any site turned away: its selection is kept and it blocks no new line', () => {
    const hidden = layOut({...said(false), labels: said(false).labels}), ids = hidden.solution.hidden.map(h => h.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(away(hidden.solution, ids)).toEqual(ids);
    expect(crowdedOut(hidden.solution, ids)).toEqual([]);
  });

  it('draws no line of a row to it', () => {
    expect(sourceLines(said(true).drawn, said(true).rows, said(true).viewport)).toHaveLength(1);
    expect(sourceLines(said(false).drawn, said(false).rows, said(false).viewport)).toEqual([]);
    expect(layOut(said(false)).sources).toEqual([]);
  });

  it('offers no spot on it', () => {
    const dwell: Label = {...label('s', '0.08 m/s'), show: 'dwell'}, at = {id: 's', screen: [600, 400] as [number, number], facing: true};
    expect(spotsFor([dwell], [{...at, visibleThroughBeat: true}], [], {width: 1280, height: 800}).map(s => s.id)).toEqual(['s']);
    expect(spotsFor([dwell], [{...at, visibleThroughBeat: false}], [], {width: 1280, height: 800})).toEqual([]);
    expect(spotsFor([dwell], [at], [], {width: 1280, height: 800}).map(s => s.id)).toEqual(['s']);
  });

  it('solves again when the word changes, and gives the same answer for the same frame whatever came before', () => {
    expect(layoutKey(said(false))).not.toBe(layoutKey(said(true)));
    // Nothing is remembered: seen, then hidden, then seen again gives what seen alone gives; and so for hidden.
    const first = layOut(said(true)), between = layOut(said(false)), again = layOut(said(true));
    expect(again).toEqual(first);
    expect(layOut(said(false))).toEqual(between);
  });

  it('is where the layer asks, and nowhere else: beside the one question (seen) no line of the layer reads facing', () => {
    for (const file of ['src/app/hairlines/frame.ts', 'src/app/hairlines/index.tsx']) {
      const code = readFileSync(file, 'utf8').split('\n').filter(line => !/^\s*(\*|\/\/|\/\*)/.test(line) && !/^export const seen\b/.test(line));
      expect(code.filter(line => /\b(a|anchor|x)\.facing\b/.test(line)), file).toEqual([]);
    }
  });
});

describe('the first frame of the screen that has an envelope (ruling of the lead, 6 December 2026)', () => {
  it('draws the labels out, though frames with no envelope came before it; an envelope that returns after a gap keeps the fade', () => {
    expect(calmFor(false, false, true, true)).toBe('draw');
    expect(calmFor(false, false, false, true)).toBe('draw');
    // Told nothing of a first frame, or told it is not the first: the fade, as before.
    expect(calmFor(false, false, true)).toBe('reduced');
    expect(calmFor(false, false, true, false)).toBe('reduced');
    // Less motion and a frame held for study are as they were, first frame or not.
    expect(calmFor(false, true, true, true)).toBe('reduced');
    expect(calmFor(true, false, true, true)).toBe('instant');
  });
});

describe('where the scene says each site\'s places through the beat (ruling of the lead, 6 December 2026)', () => {
  type P = [number, number];
  const viewport = {width: 1280, height: 800}, envelope: [number, number, number, number] = [440, 200, 760, 600];
  const size = {width: 90, height: 24}, frames = 25, far = 30;
  /** The wall's swing: every site on it is carried by the same step at the same frame. */
  const swing = (k: number): P => [far * Math.cos(k / frames * 2 * Math.PI), far * Math.sin(k / frames * 2 * Math.PI)];
  const path = (rest: P, own: (k: number) => P = () => [0, 0]): P[] => Array.from({length: frames}, (_, k): P => [rest[0] + swing(k)[0] + own(k)[0], rest[1] + swing(k)[1] + own(k)[1]]);
  const reachOf = (rest: P, places: readonly (readonly [number, number])[]) => Math.max(...places.map(p => Math.hypot(p[0] - rest[0], p[1] - rest[1])));
  const stepOf = (places: readonly (readonly [number, number])[]) => Math.max(...places.map((p, k) => { const q = places[(k + 1) % places.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]); }));
  /** A site as the scene's event states it, its path among the rest. `at`: the frame the picture shows. */
  const site = (id: string, rest: P, own?: (k: number) => P, at = 0) => { const placesThroughBeat = path(rest, own); return {id, screen: placesThroughBeat[at], rest, travel: reachOf(rest, placesThroughBeat), facing: true, placesThroughBeat}; };
  const without = <T extends {placesThroughBeat: unknown}>({placesThroughBeat: _, ...rest}: T) => rest;
  const drawnOf = (anchors: object[]) => readDrawn({frame: {index: 0, frozen: false, timeMs: 0}, pictureMs: 0, envelope, anchors})!;
  const sceneOf = (anchors: object[], labels: readonly Label[], rows: SourceRow[] = [], panels: Scene['panels'] = []): Scene =>
    ({viewport, drawn: drawnOf(anchors), labels, sizes: Object.fromEntries(labels.map(l => [l.id, size])), panels, rows, mediumOrWider: true});
  const separation = separationOf([label('a', '0.65 m/s')], {a: size});
  const mid: P = [600, 400];

  describe('reading the path', () => {
    const raw = (more: object) => ({id: 'a', screen: [54, 65], rest: [51, 61], travel: 5, facing: true, ...more});
    const read = (more: object) => drawnOf([raw(more)]).anchors[0];

    it('takes a whole path whose greatest reach from rest is the site\'s travel', () => {
      const placesThroughBeat = [[54, 65], [51, 61], [48, 57]];
      expect(read({placesThroughBeat})).toEqual({id: 'a', screen: [54, 65], rest: [51, 61], travel: 5, facing: true, visibleThroughBeat: null, places: placesThroughBeat});
      // Within the tolerance agreed with the scene: a billionth of a pixel.
      expect(read({placesThroughBeat, travel: 5 + 5e-10}).places).toEqual(placesThroughBeat);
    });

    it('takes no path that is not whole, and none whose reach is not the travel: the site is then read as before', () => {
      const plain = {id: 'a', screen: [54, 65], rest: [51, 61], travel: 5, facing: true, visibleThroughBeat: null};
      for (const placesThroughBeat of [undefined, null, [], 'x', [[54, 65], null, [48, 57]], [[54, 65], [51]], [[54, 65], [51, NaN]], [[54, 65], [51, 61], [47, 57]], [[52, 62]]]) {
        const anchor = read({placesThroughBeat});
        expect(anchor, JSON.stringify(placesThroughBeat)).toEqual(plain);
        expect('places' in anchor).toBe(false);
      }
      expect('places' in read({placesThroughBeat: [[54, 65], [51, 61], [48, 57]], travel: 5 + 2e-9})).toBe(false);
      // With no rest or travel the dot itself stands in for both, and no path is taken.
      const bare = drawnOf([{id: 'a', screen: [54, 65], facing: true, placesThroughBeat: [[54, 65]]}]);
      expect('places' in bare.anchors[0]).toBe(false);
      expect(bare.steady).toBe(false);
    });
  });

  describe('what the layout tells the solver', () => {
    // At the fourth frame these two stand 10 px nearer to rest than the swing alone would put them, so that frame is not their farthest.
    const dent = (k: number): P => k === 3 ? [-10 * swing(3)[0] / far, -10 * swing(3)[1] / far] : [0, 0];
    const a = site('a', mid, dent), b = site('b', [mid[0] + 60, mid[1] + 40]), row = site('row', [mid[0] + 20, mid[1] + 120], dent);
    // A site no label asks for, which takes the greatest step of all.
    const other = site('other', [mid[0] - 100, mid[1]], k => k % 2 ? [0, 40] : [0, 0]);
    const rows: SourceRow[] = [{anchor: 'row', box: [900, 300, 1200, 330], panel: [880, 100, 1260, 700]}];
    const scene = sceneOf([a, b, row, other], [label('a', '0.65 m/s'), label('b', '0.29 m/s')], rows, [{role: 'main', box: [880, 100, 1260, 700]}]);

    it('gives each label\'s dot its path and each row\'s line its dot\'s path, and nothing of a site that is not asked for', () => {
      const {input, sources} = layOut(scene);
      expect(input.anchors.map(x => x.places)).toEqual([a.placesThroughBeat, b.placesThroughBeat]);
      expect(sources.map(s => s.places)).toEqual([row.placesThroughBeat]);
      expect(input.reservedPlaces).toEqual([row.placesThroughBeat]);
      // The step a rule keeps in hand is the two things' own (ruling of the lead, 6 December 2026): the leaping site tells the solver nothing.
      expect(stepOf(other.placesThroughBeat)).toBeGreaterThan(stepOf(a.placesThroughBeat));
      expect(input).not.toHaveProperty('stepInHand');
      expect(layOut(sceneOf([a, b, row, site('other', other.rest)], scene.labels, rows, scene.panels)).solution).toEqual(layOut(scene).solution);
      // Rest and travel are given as before.
      expect(input.anchors.map(x => [x.screen, x.travel])).toEqual([[a.rest, a.travel], [b.rest, b.travel]]);
      expect(input.reservedTravel).toEqual([row.travel]);
    });

    it('gives none where the scene gave none', () => {
      const {input, sources} = layOut(sceneOf([a, b, row, other].map(without), scene.labels, rows, scene.panels));
      expect(input.anchors.map(x => x.places)).toEqual([undefined, undefined]);
      expect(sources.map(s => s.places)).toEqual([undefined]);
      expect(input.reservedPlaces).toEqual([undefined]);
      expect(input).not.toHaveProperty('stepInHand');
    });

    it('solves again when a path changes, a row\'s among them, and not for a site that is not asked for, nor through the beat', () => {
      const key = layoutKey(scene), moved = (s: ReturnType<typeof site>, k: number, by: number) => ({...s, placesThroughBeat: s.placesThroughBeat.map((p, i): P => i === k ? [p[0] + by, p[1]] : p)});
      // One place of a path, a pixel aside at the frame that is not its farthest, so that nothing else of the site changes.
      const inward = (s: ReturnType<typeof site>) => { const changed = moved(s, 3, 1); expect(reachOf(s.rest, changed.placesThroughBeat)).toBe(s.travel); return changed; };
      expect(layoutKey(sceneOf([inward(a), b, row, other], scene.labels, rows, scene.panels))).not.toBe(key);
      expect(layoutKey(sceneOf([a, b, inward(row), other], scene.labels, rows, scene.panels))).not.toBe(key);
      const slower = site('other', other.rest, k => k % 2 ? [0, 39] : [0, 0]);
      expect(layoutKey(sceneOf([a, b, row, slower], scene.labels, rows, scene.panels))).toBe(key);
      // Through the beat only `screen` changes.
      for (let k = 1; k < frames; k++) expect(layoutKey(sceneOf([a, b, row, other].map(s => ({...s, screen: s.placesThroughBeat[k]})), scene.labels, rows, scene.panels))).toBe(key);
    });
  });

  describe('two labels and a row\'s line on one wall', () => {
    // Three dots that ride together, nearer to one another at rest than the least distance and both travels.
    const first = site('first', [mid[0] + 20, mid[1] + 60]), second = site('second', [mid[0] + 10, mid[1] + 60 - 4 * separation]);
    const row = site('row', [mid[0] + 60, mid[1] - 10]);
    const main = {role: 'main', box: [1000, 100, 1260, 700] as [number, number, number, number]};
    const rows: SourceRow[] = [{anchor: 'row', box: [1020, 300, 1240, 330], panel: main.box}];
    const labels = [label('first', '0.65 m/s'), label('second', '2.1 mm')];
    const sites = [first, second, row];

    it('hides the second by rest and both travels where the scene gives no paths', () => {
      expect(4 * separation).toBeLessThan(separation + 2 * far);
      expect(layOut(sceneOf(sites.map(without), labels, rows, [main])).solution.hidden).toEqual([{id: 'second', reason: 'shared-dot'}]);
    });

    it('shows both with the paths, and no rule is broken at any frame of the beat as the dots are drawn there', () => {
      const scene = sceneOf(sites, labels, rows, [main]), layout = layOut(scene);
      expect(layout.solution.hidden).toEqual([]);
      expect(layout.solution.shown.map(p => p.id)).toEqual(['first', 'second']);
      expect(layout.sources.map(s => s.id)).toEqual(['source:row']);
      expect(audit(layout.input, layout.solution)).toEqual([]);
      for (let k = 0; k < frames; k++) {
        const now = sceneOf(sites.map(s => ({...s, screen: s.placesThroughBeat[k]})), labels, rows, [main]);
        expect(layoutKey(now)).toBe(layoutKey(scene));
        const at = (id: string) => now.drawn.anchors.find(x => x.id === id)!.screen;
        const drawn: SolveInput = {...layout.input, anchors: layout.input.anchors.map(x => ({...x, screen: at(x.id), travel: 0, places: undefined})), reserved: layout.sources.map(s => [at(s.anchor), s.line[1]]), reservedTravel: [], reservedPlaces: undefined};
        expect(audit(drawn, follow(layout.solution, {first: at('first'), second: at('second')}))).toEqual([]);
        const lines = linesOn(layout, now.drawn, labels);
        expect(lines.map(l => l.line[0])).toEqual([at('row'), at('first'), at('second')]);
      }
    });
  });

  describe('the spots a visitor can reach', () => {
    const dwell = (id: string): Label => ({...label(id, '0.08 m/s'), show: 'dwell'});
    const labels = [label('load', '0.65 m/s'), dwell('near')];
    const load = site('load', mid), near = site('near', [mid[0] + 4 * separation, mid[1]]);
    const ids = (s: {id: string}[]) => s.map(x => x.id);
    const offered = (anchors: object[], held: object = {}) => ids(spotsFor(labels, drawnOf(anchors).anchors, [], viewport, {separation, ...held}));

    it('offers a spot whose dot rides with the dot of a label at load and never comes nearer than the least distance and a step', () => {
      expect(offered([load, near].map(without))).toEqual([]);
      expect(offered([load, near])).toEqual(['near']);
      // Not when one frame brings them together. What some other site steps is no rule for these two.
      expect(offered([load, site('near', near.rest, k => k === 9 ? [-3.5 * separation, 0] : [0, 0])])).toEqual([]);
      expect(offered([load, near], {stepInHand: 3.5 * separation})).toEqual(['near']);
    });

    it('offers none beside the dot of a panel row\'s line unless the two paths keep them apart', () => {
      const source = site('row', [mid[0] + 8 * separation, mid[1]]);
      expect(offered([near], {sources: [{at: source.rest, travel: source.travel}]})).toEqual([]);
      expect(offered([near], {sources: [{at: source.rest, travel: source.travel, places: source.placesThroughBeat}]})).toEqual(['near']);
    });

    it('agrees with the solver: a spot that is offered has its label shown when it is asked for, and one that is not would have been hidden', () => {
      for (const anchors of [[load, near], [load, near].map(without), [load, site('near', near.rest, k => k === 9 ? [-3.5 * separation, 0] : [0, 0])]]) {
        const scene = sceneOf(anchors, labels);
        const spot = ids(spotsFor(labels, scene.drawn.anchors, [], viewport, {separation: separationOf(labels, scene.sizes)})).includes('near');
        expect(layOut(scene).solution.shown.some(p => p.id === 'near')).toBe(spot);
      }
    });
  });
});

// Smaller words (rulings of the lead, 3:00 PM MT, 6 December 2026): "Trigger: only for a label that would otherwise be hidden
// as no-room and that a smaller size brings back beside the wall. Never to win a place above, below or across the heart."
// "Steps: whole pixels of capital height, the largest that fits. Floor 0.80 of the present size; under the floor the label is
// hidden as now." "One size for every label on the screen, the smallest that any shown label needs."
import {capsToTry, layOutFor, smallestWordsShare, type Layout} from './frame';
import type {Size} from './solver';
describe('smaller words for a label that has no room beside the wall', () => {
  const f = fixture('wide'), drawn = readDrawn(drawnFor(f, 0))!;
  /** Words as they would measure at a capital height: every letter and the line in proportion to it. Stand-in metrics, not a font. */
  const sizeAt = (cap: number, text: string): Size => ({width: Math.ceil(text.length * 0.75 * cap), height: Math.ceil(1.6 * cap)});
  /** The wide fixture with the main wall's near edge at `wallX`, standing from the bar at the head to the strip at the foot, or (`open`) from the window's head to its foot with no strip at the foot. */
  const sceneWith = (wallX: number, texts: Record<string, string> = {}, open = false) => (cap: number): Scene => {
    const labels = f.labels.filter(x => texts[x.id] !== '').map(x => label(x.id, texts[x.id] ?? x.text));
    const panels = f.panels.filter(p => !(open && p.role === 'chrome' && p.box[1] > f.viewport.height / 2)).map(p => p.role === 'main' ? {role: p.role, box: [wallX, open ? 0 : 64, f.viewport.width, open ? f.viewport.height : 855] as [number, number, number, number]} : {role: p.role, box: p.box});
    return {viewport: f.viewport, drawn, labels, sizes: Object.fromEntries(labels.map(l => [l.id, sizeAt(cap, l.text)])), panels, rows: []};
  };
  const laid = 25, height = f.viewport.height;
  const shown = (layout: Layout) => layout.solution.shown.map(p => p.id + ' ' + p.rail), hidden = (layout: Layout) => layout.solution.hidden.map(h => h.id + ' ' + h.reason);

  it('tries whole pixels under the size laid, the largest first, down to 0.80 of it and no further, and never under the kit\'s text limit', () => {
    expect(smallestWordsShare).toBe(0.8);
    expect(capsToTry(30, 1000)).toEqual([29, 28, 27, 26, 25, 24]);
    expect(capsToTry(25, 1000)).toEqual([24, 23, 22, 21, 20]);
    expect(capsToTry(24, 1000)).toEqual([23, 22, 21, 20]);
    expect(capsToTry(31, 1000)).toEqual([30, 29, 28, 27, 26, 25]);
    // The kit's limit stands above the lead's floor where it is the higher (layout.text.minCapShare of the window's height).
    const least = (h: number) => Math.ceil(config.layout.text.minCapShare * h);
    expect(capsToTry(30, 2650)).toEqual([29, 28, 27]);
    expect(least(2650)).toBe(27);
    expect(capsToTry(least(2650), 2650)).toEqual([]);
    for (const [cap, h] of [[30, 1000], [20, 900], [13, 1200], [40, 3000]]) for (const c of capsToTry(cap, h)) {
      expect(Number.isInteger(c) && c < cap).toBe(true);
      expect(c / cap).toBeGreaterThanOrEqual(smallestWordsShare);
      expect(c).toBeGreaterThanOrEqual(config.layout.text.minCapShare * h);
    }
  });

  it('brings a label hidden as no-room back beside the wall at the largest whole size that fits, and every label takes that size', () => {
    for (const [wallX, cap] of [[1338, 24], [1326, 22], [1308, 20]]) {
      const sceneAt = sceneWith(wallX);
      expect(hidden(layOut(sceneAt(laid))), 'at the size laid, wall ' + wallX).toEqual(['speed-channel no-room']);
      const out = layOutFor(laid, height, sceneAt);
      expect(out.cap, 'wall ' + wallX).toBe(cap);
      expect(out.layout).toEqual(layOut(sceneAt(cap)));
      expect(shown(out.layout)).toEqual(['speed-healthy left', 'wall-thinnest right', 'speed-channel right']);
      // One size for every label: each label's box is the box of its words at that size.
      for (const p of out.layout.solution.shown) expect([p.box[2] - p.box[0], p.box[3] - p.box[1]]).toEqual([out.layout.input.sizes[p.id].width, out.layout.input.sizes[p.id].height]);
      // The largest that fits: one pixel larger and the label is still hidden.
      expect(hidden(layOut(sceneAt(cap + 1)))).toEqual(['speed-channel no-room']);
    }
  });

  it('leaves the size as laid, and the label hidden as now, where no size down to the floor brings it back', () => {
    const sceneAt = sceneWith(1302, {'wall-thinnest': ''});
    // It would come back one pixel under the floor.
    for (const c of [laid, ...capsToTry(laid, height)]) expect(hidden(layOut(sceneAt(c))), 'at ' + c).toEqual(['speed-channel no-room']);
    expect(hidden(layOut(sceneAt(capsToTry(laid, height).at(-1)! - 1)))).toEqual([]);
    const out = layOutFor(laid, height, sceneAt);
    expect(out.cap).toBe(laid);
    expect(out.layout).toEqual(layOut(sceneAt(laid)));
  });

  it('asks for no other size where no label is hidden as no-room: the words stand at the size laid', () => {
    const asked: number[] = [], sceneAt = sceneWith(1400), counted = (cap: number) => { asked.push(cap); return sceneAt(cap); };
    const out = layOutFor(laid, height, counted);
    expect(hidden(out.layout)).toEqual([]);
    expect({cap: out.cap, asked}).toEqual({cap: laid, asked: [laid]});
    // A label hidden for another reason asks for no smaller size either.
    const away: Scene = {...sceneAt(laid), drawn: {...drawn, anchors: drawn.anchors.map(a => a.id === 'speed-channel' ? {...a, facing: false} : a)}};
    const then: number[] = [];
    expect(layOutFor(laid, height, cap => { then.push(cap); return {...away, sizes: sceneAt(cap).sizes}; }).cap).toBe(laid);
    expect(then).toEqual([laid]);
  });

  it('takes one size for all, the smallest that any label brought back needs', () => {
    const sceneAt = sceneWith(1314, {'wall-thinnest': '2.10 mm'});
    expect(hidden(layOut(sceneAt(laid)))).toEqual(['wall-thinnest no-room', 'speed-channel no-room']);
    // The one comes back two pixels down, the other four.
    expect(hidden(layOut(sceneAt(23)))).toEqual(['speed-channel no-room']);
    expect(hidden(layOut(sceneAt(22)))).toEqual(['speed-channel no-room']);
    const out = layOutFor(laid, height, sceneAt);
    expect(out.cap).toBe(21);
    expect(shown(out.layout)).toEqual(['speed-healthy left', 'wall-thinnest right', 'speed-channel right']);
    expect(out.layout).toEqual(layOut(sceneAt(21)));
  });

  it('where the floor stops one of two, takes the largest size at which the other stands', () => {
    const sceneAt = sceneWith(1296);
    expect(hidden(layOut(sceneAt(laid)))).toEqual(['wall-thinnest no-room', 'speed-channel no-room']);
    const out = layOutFor(laid, height, sceneAt);
    expect(out.cap).toBe(23);
    expect(shown(out.layout)).toEqual(['speed-healthy left', 'wall-thinnest right']);
    expect(hidden(out.layout)).toEqual(['speed-channel no-room']);
    expect(hidden(layOut(sceneAt(24)))).toEqual(['wall-thinnest no-room', 'speed-channel no-room']);
  });

  it('never takes a smaller size to win a place above or below the heart', () => {
    const sceneAt = sceneWith(1302, {}, true);
    // At the size laid one label stands below and the other has no room. A pixel smaller the first stands beside the wall and the second takes the place below.
    expect([shown(layOut(sceneAt(laid))), hidden(layOut(sceneAt(laid)))]).toEqual([['speed-healthy left', 'wall-thinnest below'], ['speed-channel no-room']]);
    for (const c of capsToTry(laid, height)) expect(shown(layOut(sceneAt(c))), 'at ' + c).toEqual(['speed-healthy left', 'wall-thinnest right', 'speed-channel below']);
    const out = layOutFor(laid, height, sceneAt);
    expect(out.cap).toBe(laid);
    expect(out.layout).toEqual(layOut(sceneAt(laid)));
  });

  it('keeps the kit\'s label size as the size laid: capHeight is not changed by it', () => {
    expect(capHeight(941, 640)).toBe(20);
    expect(capsToTry(capHeight(941, 640), 941)).toEqual([19, 18, 17, 16]);
  });
});
