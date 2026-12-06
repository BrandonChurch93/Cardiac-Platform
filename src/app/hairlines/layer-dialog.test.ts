// A modal dialog over the page: what the labels' layer does while it is open and when it closes. The layer's own code,
// run under node on a stand-in page (stand-in-page.ts says what of a real page that is not); the dialog is a stand-in
// too, one marked element with a box, put into the page and taken out by hand. No reading of the product in a browser
// is made here.
//
// The lead, 8:12:25 AM MT, 6 December 2026: "A modal dialog is no wall for the layout and for the spots offered; the
// pointer keeps it as a wall, so a pointer over the dialog rests on no spot. The page behind an open modal does not
// change: no label leaves when it opens, none arrives when it closes."
//
// FAILING FIRST, on the layer as it stood at ee8babaf: red there were
//   1 'names the walls that are modal dialogs …' (surfaces.ts had no such list),
//   2 'leaves every label where it stands …, on a page whose clock runs' (the labels left: their dots were covered),
//   3 'leaves every label where it stands …, on a page held for study, at Escape too' (the same, inside the key's own turn),
//   4 'goes on offering the spot …' (the spot under the dialog was taken out of the page),
//   5 'takes the pointer over the dialog for a pointer on a wall …' (red there for the label at rest, which had left
//     under the dialog, and not for the pointer: what it holds of the pointer is shown by breaking that line, BY THE SHOWING).
// Green there:
//   6 'still takes every other wall for a wall …' (BY THE SHOWING: shown by breaking the line it guards),
//   7 'finds the mark of a dialog on one element …', which reads the product's sources and guards no line of the layer.

import {readdirSync, readFileSync} from 'node:fs';
import {afterEach, expect, it} from 'vitest';
import {config} from '../routes';
import {drawnFor, fixture} from './fixtures';
import {drawnEvent} from './frame';
import {start} from './index';
import type {LabelSpec} from './labels';
import {timings} from './motion';
import {standIn, type StandIn, type StandInElement} from './stand-in-page';
import * as surfaces from './surfaces';
import {wordAttribute} from './word';

const f = fixture('wide'), tick = 1000 / 60;
const fi4 = config.screens.find(s => s.code === 'FI-4')!;
const hairlines = config.layout.hairlines as {labels?: Record<string, LabelSpec[]>};
let page: StandIn | null = null, layer: ReturnType<typeof start> | null = null;

afterEach(() => { layer?.stop(); page?.leave(); layer = page = null; delete hairlines.labels; });

const healthy: LabelSpec = {id: 'speed-healthy', anchor: 'speed-healthy', value: 'cases.wren.speeds.healthyMuscle'};
const channel: LabelSpec = {id: 'speed-channel', anchor: 'speed-channel', value: 'cases.wren.speeds.channel1'};
const waits: LabelSpec = {id: 'wall-thinnest', anchor: 'wall-thinnest', value: 'cases.wren.wall.thinnest', show: 'dwell'};

const mount = (labels: LabelSpec[]) => {
  hairlines.labels = {'FI-4': labels};
  const p = page = standIn(f.viewport);
  layer = start(p.root as unknown as HTMLDivElement, p.svg as unknown as SVGSVGElement, p.words as unknown as HTMLDivElement);
  layer.show('FI-4', fi4.heartState);
  return p;
};
/** One picture of the heart as it rests, at `now` on the page's clock: a wave that is held, or (`frozen`) a page held for study. */
const rested = (p: StandIn, now: number, frozen = false) => { const raw = drawnFor(f, 0, frozen); p.send(drawnEvent, {...raw, pictureMs: now, frame: {...raw.frame, timeMs: now}}); };
const word = (p: StandIn) => p.root.getAttribute(wordAttribute);
const at = (id: string) => f.readout.anchors.find(a => a.id === id)!.screen;
const over = (id: string) => { const [clientX, clientY] = at(id); return {clientX, clientY, pointerType: 'mouse'}; };
/** Every part of the layer as the page has it: its name, its state, and where it is written. */
const partsOf = (p: StandIn) => (p.root as StandInElement).querySelectorAll('[data-hairline-part]').map(el => [el.getAttribute('data-hairline-id'), el.getAttribute('data-hairline-part'), el.getAttribute('data-hairline-state'),
  ...['x1', 'y1', 'x2', 'y2', 'cx', 'cy'].map(name => el.getAttribute(name)), el.style.left ?? null, el.style.top ?? null].join(' '));
const labelsIn = (p: StandIn) => p.parts().filter(part => part.part === 'label').map(l => [l.id, l.state]);
const spotsIn = (p: StandIn) => p.words.querySelectorAll('[data-hairline-spot]').map(b => [b.getAttribute('data-hairline-spot'), b.style.left, b.style.top].join(' '));
/** A dialog's box over the heart: every site of the fixture is under it. */
const box = (): [number, number, number, number] => { const xs = f.readout.anchors.map(a => a.screen[0]), ys = f.readout.anchors.map(a => a.screen[1]), room = 40; return [Math.min(...xs) - room, Math.min(...ys) - room, Math.max(...xs) + room, Math.max(...ys) + room]; };
const open = (p: StandIn, role = 'popover') => p.body.appendChild(p.make(role === 'popover' ? 'dialog' : 'div', {'data-layout-role': role}, box()));

it('names the walls that are modal dialogs, and lays the labels out against every wall but those', () => {
  const {MODAL, WALLS, inTheWay, inTheLayoutsWay} = surfaces as typeof surfaces & {MODAL?: readonly string[], inTheLayoutsWay?: (role: string | null | undefined) => boolean};
  expect([...MODAL ?? []]).toEqual(['popover']);
  // A modal dialog is a wall still: for the pointer.
  for (const role of MODAL!) { expect(WALLS, role).toContain(role); expect(inTheWay(role), role).toBe(true); expect(inTheLayoutsWay!(role), role).toBe(false); }
  for (const role of WALLS.filter(role => !MODAL!.includes(role))) expect(inTheLayoutsWay!(role), role).toBe(true);
  for (const role of ['stage', 'a role added later', '', null, undefined]) expect(inTheLayoutsWay!(role), String(role)).toBe(false);
});

for (const frozen of [false, true]) {
  it('leaves every label where it stands when a modal dialog opens over the heart, in every picture drawn while it is open, and when it closes: none leaves, none arrives anew, ' + (frozen ? 'on a page held for study, at Escape too' : 'on a page whose clock runs'), () => {
    const p = mount([healthy, channel]);
    let now = 0;
    const play = (pictures: number) => { const seen = new Set<string>(); for (let n = 0; n < pictures; n++) { now += tick; rested(p, now, frozen); seen.add(JSON.stringify([word(p), partsOf(p)])); } return [...seen]; };
    play(120);
    expect(word(p)).toBe('held');
    expect(labelsIn(p)).toEqual([['speed-healthy', 'held'], ['speed-channel', 'held']]);
    const before = JSON.stringify([word(p), partsOf(p)]);
    // The dialog opens, and pictures are drawn while it is open: the page behind it does not change.
    const dialog = open(p);
    expect(play(60)).toEqual([before]);
    // Escape, pressed with the dialog still in the page: on a page held for study the layer lays out in that very turn.
    p.sendToWindow('keydown', {key: 'Escape'});
    if (frozen) expect(JSON.stringify([word(p), partsOf(p)])).toBe(before);
    expect(labelsIn(p)).toEqual([['speed-healthy', 'held'], ['speed-channel', 'held']]);
    expect(play(60)).toEqual([before]);
    // It closes: nothing arrives, for nothing had left.
    dialog.remove();
    expect(play(60)).toEqual([before]);
  });
}

it('goes on offering the spot that a modal dialog stands over: the spot stays in the page where it was', () => {
  const p = mount([healthy, waits]);
  let now = 0;
  const play = (pictures: number) => { for (let n = 0; n < pictures; n++) { now += tick; rested(p, now); } };
  play(120);
  const before = spotsIn(p);
  expect(before.map(s => s.split(' ')[0])).toEqual(['wall-thinnest']);
  const dialog = open(p);
  play(60);
  expect(spotsIn(p)).toEqual(before);
  dialog.remove();
  play(60);
  expect(spotsIn(p)).toEqual(before);
});

it('takes the pointer over the dialog for a pointer on a wall: it rests on no spot, its label does not come, and no picture is asked for', () => {
  const p = mount([healthy, waits]);
  let now = 0;
  const play = (ms: number) => { for (const until = now + ms; now < until;) { now += tick; rested(p, now); } };
  const does = (act: () => void) => { const before = p.asked(); act(); return [word(p), p.asked() - before]; };
  play(2000);
  expect(labelsIn(p)).toEqual([['speed-healthy', 'held']]);
  const dialog = open(p);
  play(1000);
  // The pointer comes to where the spot is, which is under the dialog, and stays past the dwell.
  expect(does(() => p.sendToWindow('pointermove', over('wall-thinnest')))).toEqual(['held', 0]);
  play(timings.dwell + 2000);
  expect(labelsIn(p)).toEqual([['speed-healthy', 'held']]);
  expect(word(p)).toBe('held');
  // The same pointer at the same place with the dialog gone: the spot is asked, and its label comes. The test can tell the two apart.
  dialog.remove();
  expect(does(() => p.sendToWindow('pointermove', over('wall-thinnest')))).toEqual(['pending', 1]);
  play(timings.dwell + 2000);
  expect(labelsIn(p)).toEqual([['speed-healthy', 'held'], ['wall-thinnest', 'held']]);
});

it('still takes every other wall for a wall of the layout: a card over the heart, which is no dialog, covers the sites and the labels leave', () => {
  const p = mount([healthy, channel]);
  let now = 0;
  const play = (ms: number) => { for (const until = now + ms; now < until;) { now += tick; rested(p, now); } };
  play(2000);
  expect(labelsIn(p)).toEqual([['speed-healthy', 'held'], ['speed-channel', 'held']]);
  open(p, 'card');
  play(4000);
  expect(labelsIn(p)).toEqual([]);
});

it('finds the mark of a dialog on one element of the product and no other, and that element is opened as a modal: a second writer of the mark fails here until someone has decided', () => {
  const src = new URL('../../', import.meta.url);
  const files = (readdirSync(src, {recursive: true}) as string[]).map(name => name.split('\\').join('/')).filter(name => /\.(ts|tsx)$/.test(name) && !/\.test\.tsx?$/.test(name));
  const writers = files.filter(name => /fixed\('popover'\)/.test(readFileSync(new URL(name, src), 'utf8')));
  expect(writers).toEqual(['ui/chrome.tsx']);
  const chrome = readFileSync(new URL('ui/chrome.tsx', src), 'utf8');
  expect(chrome.match(/fixed\('popover'\)/g)).toHaveLength(1);
  expect(chrome).toMatch(/<dialog ref=\{ref\} className=\{css\.dialog\} \{\.\.\.fixed\('popover'\)\}/);
  expect(chrome).toMatch(/useEffect\(\(\)=>\{const el=ref\.current!;el\.showModal\(\);/);
  expect(chrome).not.toMatch(/\.show\(\)/);
  // The other writer of the mark gives a placed panel its role, and the layout places none as a dialog.
  const layout = readFileSync(new URL('app/panelLayout.ts', src), 'utf8');
  expect(layout).toMatch(/panels:order\.filter\(p=>kept\.has\(p\.id\)\)\.map\(p=>place\(p,band==='sheet'\?'sheet':p\.kind\)\)/);
  expect(layout).toMatch(/export type Kind='main'\|'supporting';/);
});
