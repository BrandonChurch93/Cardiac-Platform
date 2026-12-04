// Test input for the hairline solver and layer, in the shape of the scene's
// read-only readout (`document.getElementById('priorbeat-heart').priorbeatReadout()`,
// version 1) plus the panel boxes the layout markers give.
//
// These are stand-in positions for tests only. The wide set is the approved key
// picture K1 measured at 1672 x 941 and scaled to 1920 x 1080; the other three
// are plausible arrangements for their size, not measurements of the product.
// Nothing here is read by the running application.

import config from '../../../config/showcase.json';
import type {Box, Pt} from './geometry';
import type {Anchor, Obstacle, Size, SolveInput} from './solver';

export type ReadoutAnchor = {id: string, scenePoint: [number, number, number], screen: [number, number], depth: number, facing: boolean};
export type Readout = {
  version: 1,
  anchors: ReadoutAnchor[],
  heart: {outline: [number, number, number, number], centre: [number, number], depth: number},
  frame: {index: number, beatPhase: number, beatScale: number, frozen: boolean},
};
export type PanelBox = {role: 'main' | 'supporting' | 'card' | 'chip' | 'chrome' | 'sheet', opened: number, box: Box};
export type SizeName = keyof typeof config.layout.sizes;
export type Fixture = {name: SizeName, viewport: Size, readout: Readout, panels: PanelBox[], labels: {id: string, text: string}[], sizes: Record<string, Size>};

export const limits = {max: config.layout.hairlines.max, widthPx: config.layout.hairlines.widthPx};
export const sizeNames = Object.keys(config.layout.sizes) as SizeName[];

const labels = [
  {id: 'speed-healthy', text: '0.65 m/s'},
  {id: 'wall-thinnest', text: '2.1 mm'},
  {id: 'speed-channel', text: '0.29 m/s'},
];

// Where each dot sits inside the heart's outline box, as shares of the box, read from K1.
const spots: Record<string, Pt> = {'speed-healthy': [0.226, 0.486], 'wall-thinnest': [0.906, 0.792], 'speed-channel': [0.859, 0.925]};

const layouts: Record<SizeName, {outline: [number, number, number, number], panels: PanelBox[]}> = {
  wide: {outline: [677, 75, 1166, 810], panels: [
    {role: 'chrome', opened: 0, box: [0, 0, 1920, 64]}, {role: 'chrome', opened: 0, box: [0, 855, 1920, 1080]},
    {role: 'supporting', opened: 1, box: [86, 126, 482, 741]}, {role: 'main', opened: 2, box: [1338, 86, 1849, 769]},
  ]},
  medium: {outline: [460, 70, 821, 613], panels: [
    {role: 'chrome', opened: 0, box: [0, 0, 1280, 56]}, {role: 'chrome', opened: 0, box: [0, 650, 1280, 800]},
    {role: 'main', opened: 1, box: [930, 80, 1240, 600]},
  ]},
  tablet: {outline: [237, 90, 597, 632], panels: [
    {role: 'chrome', opened: 0, box: [0, 0, 834, 56]}, {role: 'sheet', opened: 1, box: [0, 657, 834, 1194]},
  ]},
  phone: {outline: [95, 70, 295, 371], panels: [
    {role: 'chrome', opened: 0, box: [0, 0, 390, 52]}, {role: 'sheet', opened: 1, box: [0, 464, 390, 844]},
  ]},
};

/** The height of a capital in K1's two lower labels over K1's height: 20 px of 941, measured on the approved picture. */
export const k1CapShare = 20 / 941;

/**
 * A label's box for a text. The capital's height follows K1's share, scaled by how tall the heart stands on this
 * screen against K1 (`checks.heartFill.share`), and never falls under `layout.text.minCapShare`. Stand-in metrics, not a font.
 */
export function labelSize(text: string, viewportHeight: number, heartHeight: number): Size {
  const share = Math.max(config.layout.text.minCapShare, k1CapShare * (heartHeight / viewportHeight) / config.checks.heartFill.share);
  const font = share * viewportHeight / 0.7;
  return {width: Math.ceil(text.length * font * 0.55), height: Math.ceil(font * 1.2)};
}

export function fixture(name: SizeName): Fixture {
  const viewport = config.layout.sizes[name], {outline, panels} = layouts[name];
  const at = (id: string): [number, number] => [
    Math.round(outline[0] + spots[id][0] * (outline[2] - outline[0])), Math.round(outline[1] + spots[id][1] * (outline[3] - outline[1]))];
  const centre: [number, number] = [(outline[0] + outline[2]) / 2, (outline[1] + outline[3]) / 2];
  return {
    name, viewport, panels, labels,
    sizes: Object.fromEntries(labels.map(l => [l.id, labelSize(l.text, viewport.height, outline[3] - outline[1])])),
    readout: {
      version: 1,
      anchors: labels.map((l, i) => ({id: l.id, scenePoint: [10 * i, 20 * i, 30], screen: at(l.id), depth: 0.5, facing: true})),
      heart: {outline, centre, depth: 0.5},
      frame: {index: 0, beatPhase: 0, beatScale: 1, frozen: true},
    },
  };
}

/** The solver's input for a fixture, with any part replaced. */
export function inputFor(f: Fixture, change: Partial<SolveInput> = {}): SolveInput {
  const anchors: Anchor[] = f.readout.anchors.map(a => ({id: a.id, screen: a.screen, facing: a.facing}));
  const obstacles: Obstacle[] = f.panels.map(p => ({role: p.role, box: p.box}));
  return {viewport: f.viewport, heart: {outline: f.readout.heart.outline, centre: f.readout.heart.centre}, anchors, sizes: f.sizes, obstacles, limits, ...change};
}

/** A small seeded generator for the property tests, so a failing case can be run again by its seed. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The heart's outline and every anchor moved as a beat moves them: scaled about the heart's centre. */
export function beat(input: SolveInput, scale: number): SolveInput {
  const [cx, cy] = input.heart.centre, [l, t, r, b] = input.heart.outline;
  const move = (x: number, y: number): [number, number] => [cx + (x - cx) * scale, cy + (y - cy) * scale];
  return {...input, heart: {centre: input.heart.centre, outline: [...move(l, t), ...move(r, b)]}, anchors: input.anchors.map(a => ({...a, screen: move(a.screen[0], a.screen[1])}))};
}

/**
 * A drawn-frame payload for a fixture, as the scene's event carries it: the envelope of the beat, and each anchor's
 * dot now, at rest, and its travel. The beat here swells and twists about the heart's centre, so a dot moves on a
 * curve, as the product's does. `phase` runs 0 to 1 over one beat.
 */
export function drawnFor(f: Fixture, phase = 0, frozen = false) {
  const {outline, centre} = f.readout.heart, swell = 0.02, twist = 0.08;
  const grow = (v: number, c: number, k: number) => c + (v - c) * k;
  const s = Math.sin(phase * 2 * Math.PI), scale = 1 + swell * s, angle = twist * s;
  const move = ([x, y]: readonly [number, number]): [number, number] => {
    const dx = (x - centre[0]) * scale, dy = (y - centre[1]) * scale;
    return [centre[0] + dx * Math.cos(angle) - dy * Math.sin(angle), centre[1] + dx * Math.sin(angle) + dy * Math.cos(angle)];
  };
  const far = ([x, y]: readonly [number, number]) => Math.hypot(x - centre[0], y - centre[1]) * (swell + twist + swell * twist);
  return {
    frame: {index: Math.round(phase * 60), frozen},
    envelope: [grow(outline[0], centre[0], 1 + swell), grow(outline[1], centre[1], 1 + swell), grow(outline[2], centre[0], 1 + swell), grow(outline[3], centre[1], 1 + swell)],
    anchors: f.readout.anchors.map(a => ({id: a.id, screen: move(a.screen), rest: a.screen, travel: far(a.screen), facing: a.facing})),
  };
}
