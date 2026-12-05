// A stand-in page for the layer's tests under node, where there is no browser. TEST-ONLY: nothing in the product
// imports it, and nothing read from it is a reading of the product in a browser.
//
// What it has: elements that keep their attributes, their children, a style object and a box given by hand; a document
// that finds an element by id and by `[attribute]`; listeners on the document, on the window and on an element, each
// called by hand (`send`, `sendToWindow`); a heart's element that counts the pictures the layer asks for.
//
// What of a real page it does NOT have:
// - no layout: an element's box is the one the test gave it (`box`), else 0,0,0,0; a word is measured at a fixed width
//   for each letter and a fixed height, which is no font;
// - no style sheet: `getComputedStyle` says of every element that it cuts nothing off, and nothing else;
// - no paint, and no hit test (`elementsFromPoint` is absent, so a row has no middle line of its own);
// - no media queries (`matchMedia` is absent: the layer then takes the wide band, a mouse, and full motion);
// - no `MutationObserver` (a scene that fails after the layer's mount is not heard);
// - no event that travels: a listener on the document hears what `send` gives it, whatever its target, and a listener
//   on the window what `sendToWindow` gives it; nothing bubbles and no browser event follows another (no click after a press);
// - no focus (`activeElement` is always null), no animation frame, no clock, no canvas;
// - no selector but `[name]`, and `closest` knows that one form alone;
// - no React: a test calls the layer's `start` and `show` as the component's effects do.

import {PICTURE_REQUEST} from '../../core/drawn-time';
import {heartId} from './frame';

type Listener = (event: unknown) => void;
type Box = [number, number, number, number];

const letterPx = 9, linePx = 16;
const named = (selector: string) => { const m = /^\[([\w-]+)\]$/.exec(selector); if (!m) throw Error('The stand-in page knows no selector but [name]: ' + selector); return m[1]; };

class Heard {
  readonly listeners = new Map<string, Set<Listener>>();
  addEventListener(type: string, listener: Listener) { let set = this.listeners.get(type); if (!set) this.listeners.set(type, set = new Set()); set.add(listener); }
  removeEventListener(type: string, listener: Listener) { this.listeners.get(type)?.delete(listener); }
  hear(type: string, event: unknown) { for (const listener of [...this.listeners.get(type) ?? []]) listener(event); }
}

export class StandInElement extends Heard {
  id = ''; className = ''; type = ''; textContent = '';
  readonly children: StandInElement[] = [];
  parentElement: StandInElement | null = null;
  /** left, top, right, bottom, given by the test. */
  box: Box | null = null;
  readonly attributes = new Map<string, string>();
  readonly style: Record<string, string> & {setProperty(name: string, value: string): void} = Object.assign(Object.create({setProperty(this: Record<string, string>, name: string, value: string) { this[name] = value; }}), {clipPath: ''});
  /** The events dispatched on this element, by type. */
  readonly dispatched: string[] = [];
  constructor(readonly tagName: string) { super(); }
  setAttribute(name: string, value: string) { if (name === 'id') this.id = String(value); this.attributes.set(name, String(value)); }
  getAttribute(name: string) { return this.attributes.get(name) ?? null; }
  hasAttribute(name: string) { return this.attributes.has(name); }
  removeAttribute(name: string) { this.attributes.delete(name); }
  appendChild(child: StandInElement) { child.remove(); child.parentElement = this; this.children.push(child); return child; }
  remove() { const parent = this.parentElement; if (!parent) return; parent.children.splice(parent.children.indexOf(this), 1); this.parentElement = null; }
  contains(other: StandInElement | null) { for (let el = other; el; el = el.parentElement) if (el === this) return true; return false; }
  closest(selector: string) { const name = named(selector); for (let el: StandInElement | null = this; el; el = el.parentElement) if (el.hasAttribute(name)) return el; return null; }
  matches() { return false; }
  focus() { /* no focus here */ }
  /** Every element under this one, in the page's order. */
  under(): StandInElement[] { return this.children.flatMap(child => [child, ...child.under()]); }
  querySelectorAll(selector: string) { const name = named(selector); return this.under().filter(el => el.hasAttribute(name)); }
  compareDocumentPosition(other: StandInElement) { const all = top(this).under(); return all.indexOf(other) > all.indexOf(this) ? 4 : 2; }
  getBoundingClientRect() {
    const [left, top, right, bottom] = this.box ?? [0, 0, this.textContent.length * letterPx, this.textContent ? linePx : 0];
    return {left, top, right, bottom, width: right - left, height: bottom - top, x: left, y: top};
  }
  dispatchEvent(event: {type: string}) { this.dispatched.push(event.type); this.hear(event.type, event); return true; }
}
class StandInButton extends StandInElement {}
const top = (el: StandInElement) => { let at = el; while (at.parentElement) at = at.parentElement; return at; };

export type StandIn = {
  heart: StandInElement, root: StandInElement, svg: StandInElement, words: StandInElement, body: StandInElement,
  make(tag: string, attributes?: Record<string, string>, box?: Box): StandInElement,
  /** An event as the document's listeners hear it: `target` is the heart's element unless another is given. */
  send(type: string, detail?: unknown, target?: StandInElement): void,
  /** An event as the window's listeners hear it: a pointer's move, a key. */
  sendToWindow(type: string, init?: Record<string, unknown>): void,
  /** How many pictures the layer has asked the heart's element for. */
  asked(): number,
  /** The parts of the layer in the page: id, part, kind and state of each. */
  parts(): {id: string | null, part: string | null, kind: string | null, state: string | null}[],
  /** Takes the stand-in away again: the globals are as they were. */
  leave(): void,
};

/** Puts a stand-in page in the place of the browser's globals, with the heart's element and the layer's three empty holders in it. */
export function standIn(viewport: {width: number, height: number}, withHeart = true): StandIn {
  const html = Object.assign(new StandInElement('html'), {clientWidth: viewport.width, clientHeight: viewport.height}), body = html.appendChild(new StandInElement('body'));
  const make = (tag: string, attributes: Record<string, string> = {}, box?: Box) => {
    const el = tag === 'button' ? new StandInButton(tag) : new StandInElement(tag);
    for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value);
    if (box) el.box = box;
    return el;
  };
  const heart = make('figure', {id: heartId}), root = make('div', {'data-hairline-layer': ''}, [0, 0, viewport.width, viewport.height]), svg = make('svg'), words = make('div');
  if (withHeart) body.appendChild(heart);
  body.appendChild(root); root.appendChild(svg); root.appendChild(words);
  const documentHeard = new Heard(), windowHeard = new Heard();
  const document = {
    documentElement: html, body, activeElement: null,
    createElement: (tag: string) => make(tag), createElementNS: (_: string, tag: string) => make(tag),
    getElementById: (id: string) => html.under().find(el => el.id === id) ?? null,
    querySelectorAll: (selector: string) => html.querySelectorAll(selector),
    addEventListener: (type: string, listener: Listener) => documentHeard.addEventListener(type, listener),
    removeEventListener: (type: string, listener: Listener) => documentHeard.removeEventListener(type, listener),
  };
  const window = {
    innerWidth: viewport.width, innerHeight: viewport.height,
    addEventListener: (type: string, listener: Listener) => windowHeard.addEventListener(type, listener),
    removeEventListener: (type: string, listener: Listener) => windowHeard.removeEventListener(type, listener),
  };
  const put: Record<string, unknown> = {document, window, HTMLButtonElement: StandInButton, Node: {DOCUMENT_POSITION_FOLLOWING: 4}, getComputedStyle: () => ({overflowX: 'visible', overflowY: 'visible'})};
  const globals = globalThis as Record<string, unknown>, before = Object.fromEntries(Object.keys(put).map(name => [name, Object.getOwnPropertyDescriptor(globals, name)]));
  for (const [name, value] of Object.entries(put)) Object.defineProperty(globals, name, {value, configurable: true, writable: true});
  return {
    heart, root, svg, words, body, make,
    send: (type, detail, target = heart) => documentHeard.hear(type, {type, target, detail}),
    sendToWindow: (type, init = {}) => windowHeard.hear(type, {type, ...init}),
    asked: () => heart.dispatched.filter(type => type === PICTURE_REQUEST).length,
    parts: () => root.querySelectorAll('[data-hairline-part]').map(el => ({id: el.getAttribute('data-hairline-id'), part: el.getAttribute('data-hairline-part'), kind: el.getAttribute('data-hairline-kind'), state: el.getAttribute('data-hairline-state')})),
    leave: () => { for (const [name, was] of Object.entries(before)) { if (was) Object.defineProperty(globals, name, was); else delete globals[name]; } },
  };
}
