// The census's word on a control: is it on top at its one point (census.mjs, `target.reached`). No browser: the census's
// own text is run here against a played page, whose `elementFromPoint` answers as this test says. What a real browser puts
// on top at a point is not proven here.
//
// Lead's ruling (5 December 2026, 12:37 PM MT): "`reached` ... takes the narrow sense: the control, or something inside
// it, is on top at the point. The third case is not thrown away. It is written as a fact of its own ..., so a later reader
// can count the controls that lie under an ancestor at their point ... a control under its ancestor's own drawing reads
// reached today and must read not reached, with the ancestor named as what covers it."
const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {census} from './census.mjs';

const STYLE = {display: 'block', visibility: 'visible', opacity: '1', overflowX: 'visible', overflowY: 'visible', clipPath: 'none', clip: 'auto', position: 'static', pointerEvents: 'auto',
  backgroundColor: 'rgba(0, 0, 0, 0)', backgroundImage: 'none', backdropFilter: 'none', boxShadow: 'none', transform: 'none', perspective: 'none', rotate: 'none', scale: 'none', transformOrigin: '0px 0px', stroke: 'none',
  ...Object.fromEntries(['Top', 'Right', 'Bottom', 'Left'].flatMap(k => [['border' + k + 'Width', '0px'], ['border' + k + 'Style', 'none'], ['border' + k + 'Color', 'rgb(0, 0, 0)']]))};
// One element of the played page: a tag, a box [left, top, width, height], and what it holds.
class El {
  constructor(tag, {id = '', cls = '', box = [0, 0, 0, 0], style = {}, text = ''} = {}, children = []) {
    Object.assign(this, {tagName: tag.toUpperCase(), id, className: cls, box, style: {...STYLE, ...style}, text, children, parentElement: null, nodeType: 1, dataset: {}});
    for (const c of children) c.parentElement = this;
  }
  get textContent() { return this.text + this.children.map(c => c.textContent).join(''); }
  get offsetWidth() { return this.box[2]; } get offsetHeight() { return this.box[3]; }
  get clientWidth() { return this.box[2]; } get clientHeight() { return this.box[3]; }
  get scrollWidth() { return this.box[2]; } get scrollHeight() { return this.box[3]; }
  getAttribute() { return null; }
  getBoundingClientRect() { const [left, top, width, height] = this.box; return {left, top, width, height, right: left + width, bottom: top + height}; }
  getClientRects() { return this.box[2] > 0 && this.box[3] > 0 ? [this.getBoundingClientRect()] : []; }
  contains(o) { for (let n = o; n; n = n.parentElement) if (n === this) return true; return false; }
  // The selectors the census asks with, as far as this page needs them: a bare tag name is matched, and nothing here holds an attribute.
  matches(sel) { return sel.split(',').some(s => s.trim() === '*' || s.trim() === this.tagName.toLowerCase()); }
  closest(sel) { for (let n = this; n; n = n.parentElement) if (n.matches(sel)) return n; return null; }
  querySelectorAll(sel) { const out = []; const walk = n => { for (const c of n.children) { if (c.matches(sel)) out.push(c); walk(c); } }; walk(this); return out; }
}
const fill = {backgroundColor: 'rgb(20, 20, 20)'};
// Runs the census's own function with this page's globals in place, and takes them away again.
function read(body, onTop) {
  const page = {innerWidth: 800, innerHeight: 600, devicePixelRatio: 1, scrollX: 0, scrollY: 0, location: {href: 'played:page'}, NodeFilter: {SHOW_TEXT: 4},
    getComputedStyle: (e, layer) => layer ? {content: 'none'} : e.style, matchMedia: () => ({matches: false}),
    document: {body, documentElement: {scrollWidth: 800, scrollHeight: 600}, elementFromPoint: (x, y) => onTop(x, y), createTreeWalker: () => ({nextNode: () => null}), createRange: () => ({}), getElementById: () => null}};
  const had = Object.fromEntries(Object.keys(page).map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  for (const [k, value] of Object.entries(page)) Object.defineProperty(globalThis, k, {value, configurable: true, writable: true});
  try { return census(); } finally { for (const [k, d] of Object.entries(had)) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } }
}

test('a control is reached where it, or something inside it, is on top at its point; under its ancestor\'s own drawing it is not reached, and the ancestor is named', () => {
  const dot = new El('span', {cls: 'dot', box: [130, 110, 20, 20], style: fill});
  const own = new El('button', {id: 'own', box: [100, 20, 80, 40], style: fill, text: 'Own'}), holds = new El('button', {id: 'holds', box: [100, 100, 80, 40], style: fill}, [dot]);
  const under = new El('button', {id: 'under', box: [100, 180, 80, 40], style: fill, text: 'Under'}), veiled = new El('button', {id: 'veiled', box: [100, 260, 80, 40], style: fill, text: 'Veiled'});
  const bare = new El('button', {id: 'bare', box: [100, 340, 80, 40], style: fill, text: 'Bare'});
  const card = new El('div', {cls: 'card', box: [0, 0, 400, 400], style: fill}, [own, holds, under, veiled, bare]), veil = new El('div', {cls: 'veil', box: [90, 250, 100, 60], style: fill});
  const body = new El('body', {box: [0, 0, 800, 600]}, [new El('main', {id: 'm', box: [0, 0, 800, 600]}, [card, veil])]);
  // What is on top at each control's point: itself; what it holds; its ancestor (the card's own drawing lies over it); a box
  // that is neither it nor round it; nothing.
  const tops = new Map([['140,40', own], ['140,120', dot], ['140,200', card], ['140,280', veil], ['140,360', null]]), asked = [];
  const got = read(body, (x, y) => { asked.push(x + ',' + y); assert.ok(tops.has(x + ',' + y), 'asked at ' + x + ',' + y + ', a point this page has no answer for'); return tops.get(x + ',' + y); });
  assert.deepEqual(asked, [...tops.keys()], 'each control is asked at its one point, the centre of what is in view of it');
  const said = Object.fromEntries(got.elements.filter(e => e.target).map(e => [e.desc, {reached: e.target.reached, coveredByAncestor: e.target.coveredByAncestor ?? null}]));
  assert.deepEqual(said, {
    'button#own': {reached: true, coveredByAncestor: null},
    'button#holds': {reached: true, coveredByAncestor: null},
    'button#under': {reached: false, coveredByAncestor: 'div.card'},
    'button#veiled': {reached: false, coveredByAncestor: null},
    'button#bare': {reached: false, coveredByAncestor: null}});
  // The fact of its own is on that row alone, so a later reader can count the controls that lie under an ancestor at their point.
  assert.deepEqual(got.elements.filter(e => e.target && 'coveredByAncestor' in e.target).map(e => e.desc), ['button#under']);
  // Nothing of the page's is left in this process.
  assert.equal(typeof globalThis.document, 'undefined'); assert.equal(typeof globalThis.innerWidth, 'undefined');
});
