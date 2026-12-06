import {readFileSync} from 'node:fs';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {expect, it, vi} from 'vitest';
import {DRAWN} from '../../core/drawn-time';
import {resetView} from '../../copy/copy';
import {addresses, config, demo} from '../routes';
import {wallBookReducer} from '../wallPoint';
import {emptyBook} from '../caseSession';
import {CaseContext} from '../SessionPanels';
import {atHome, homeFact, RESET, RESET_AT_ONCE, ResetButton, ResetView} from './ResetView';

// The band is the layout's own question (useBand asks the configured media queries); here a double answers it.
const band = vi.hoisted(() => ({now: 'wide' as 'wide' | 'medium' | 'sheet'}));
vi.mock('../useBand', () => ({useBand: () => band.now}));
// The case gallery reads a store that has no server snapshot (as in phone-room.test.tsx): a stand-in marks its place.
vi.mock('../CaseRail', async load => ({...await load<typeof import('../CaseRail')>(), CaseRail: () => <div role="region" aria-label="Case gallery"/>}));
const {Workspace} = await import('../Workspace');

const strip = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '');
const phone = strip(readFileSync('src/ui/phone.module.css', 'utf8')), room = readFileSync('src/ui/room.module.css', 'utf8');
type Props = React.ComponentProps<typeof ResetButton>;
const button = (props: Props) => ResetButton(props) as React.ReactElement<{onClick(e: {detail: number}): void, disabled?: boolean, 'aria-disabled'?: string}>;
// A click as the browser makes it: `detail` counts the pointer's presses, and is 0 where a key (Enter or Space on the button) made it.
const byPointer = {detail: 1}, byKey = {detail: 0};

/** A double of the page: it keeps the listeners it is given and plays a drawn event to them. */
function page() {
  const heard = new Set<(e: Event) => void>();
  return {
    heard,
    addEventListener: (type: string, fn: (e: Event) => void) => { if (type === DRAWN) heard.add(fn); },
    removeEventListener: (type: string, fn: (e: Event) => void) => { if (type === DRAWN) heard.delete(fn); },
    draw: (detail: unknown) => heard.forEach(fn => fn({detail} as unknown as Event)),
  };
}

it('takes its one word from the copy', () => {
  expect(resetView).toBe('Reset view');
});

it('reads one fact from the drawn event: home only where the event says so', () => {
  expect(atHome({version: 1, atHome: true})).toBe(true);
  expect(atHome({version: 1, atHome: false})).toBe(false);
  // The event that carries no such fact (the scene's of today): not known to be home.
  expect(atHome({version: 1, frame: {}, envelope: [0, 0, 1, 1], anchors: []})).toBe(false);
  for (const other of [null, undefined, 'home', 1, {atHome: 'true'}, {atHome: 1}, {frame: {atHome: true}}]) expect(atHome(other)).toBe(false);
});

it('follows the scene picture by picture, tells the control only when the fact changes, and lets go of the page', () => {
  const doc = page(), fact = homeFact(doc), told = vi.fn();
  expect(fact.read()).toBe(false);
  const stop = fact.watch(told);
  expect(doc.heard.size).toBe(1);
  doc.draw({version: 1});
  expect([fact.read(), told.mock.calls.length]).toEqual([false, 0]);
  doc.draw({version: 1, atHome: true});
  expect([fact.read(), told.mock.calls.length]).toEqual([true, 1]);
  doc.draw({version: 1, atHome: true});
  expect([fact.read(), told.mock.calls.length]).toEqual([true, 1]);
  // A turn by hand: the next picture is away from home. And a scene that stops saying it: enabled again.
  doc.draw({version: 1, atHome: false});
  expect([fact.read(), told.mock.calls.length]).toEqual([false, 2]);
  doc.draw({version: 1, atHome: true});
  doc.draw({version: 1});
  expect([fact.read(), told.mock.calls.length]).toEqual([false, 4]);
  stop();
  expect(doc.heard.size).toBe(0);
  // Without a page (the first document, CPU tests) it watches nothing and reads "not known to be home".
  const none = homeFact(undefined);
  none.watch(told)();
  expect(none.read()).toBe(false);
});

it('one page listener serves every control that watches, and goes with the last of them', () => {
  const doc = page(), fact = homeFact(doc), a = vi.fn(), b = vi.fn();
  const stopA = fact.watch(a), stopB = fact.watch(b);
  expect(doc.heard.size).toBe(1);
  doc.draw({atHome: true});
  expect([a.mock.calls.length, b.mock.calls.length]).toEqual([1, 1]);
  stopA();
  expect(doc.heard.size).toBe(1);
  stopB();
  expect(doc.heard.size).toBe(0);
});

it('enabled where the event carries no such fact: a press by the pointer sends the reset exactly once and keeps the row\'s time', () => {
  const send = vi.fn(), el = button({home: false, glyph: false, send});
  expect(el.type).toBe('button');
  el.props.onClick(byPointer);
  expect(send.mock.calls).toEqual([[{view: 'reset'}]]);
  expect(RESET).toEqual({view: 'reset'});
  // A second and a third press of the pointer in a row (detail 2, 3) are the pointer's too.
  el.props.onClick({detail: 2});
  expect(send.mock.calls.at(-1)).toEqual([{view: 'reset'}]);
});

it('a press by the keyboard asks the scene to land at once, as the key R does: the reset with the word atOnce', () => {
  const send = vi.fn(), el = button({home: false, glyph: true, send});
  el.props.onClick(byKey);
  expect(send.mock.calls).toEqual([[{view: 'reset', atOnce: true}]]);
  expect(RESET_AT_ONCE).toEqual({view: 'reset', atOnce: true});
});

it('never carries the native disabled, so it never leaves the tab order: enabled, it says nothing of disabled at all', () => {
  for (const glyph of [false, true]) {
    const el = button({home: false, glyph, send: () => {}}), html = render(<ResetButton home={false} glyph={glyph} send={() => {}}/>);
    expect(el.props.disabled).toBeUndefined();
    expect(el.props['aria-disabled']).toBeUndefined();
    expect(html).not.toMatch(/disabled/);
    expect(html).not.toMatch(/tabindex/i);
  }
});

it('where the event says home it is aria-disabled="true", still a button in the tab order, and a press by pointer or key sends nothing', () => {
  for (const glyph of [false, true]) {
    const send = vi.fn(), el = button({home: true, glyph, send}), html = render(<ResetButton home glyph={glyph} send={send}/>);
    expect(el.props.disabled).toBeUndefined();
    expect(el.props['aria-disabled']).toBe('true');
    el.props.onClick(byPointer);
    el.props.onClick(byKey);
    expect(send).not.toHaveBeenCalled();
    expect(html).toMatch(/^<button type="button"[^>]* aria-disabled="true"/);
    expect(html).not.toMatch(/ disabled(?:=|>| )/);
    expect(html).not.toMatch(/tabindex/i);
  }
});

it('is a real button, so Enter and Space press it, and it listens for no key of its own', () => {
  const html = render(<ResetButton home={false} glyph={false} send={() => {}}/>);
  expect(html).toMatch(/^<button type="button"/);
  const source = readFileSync('src/app/hairlines/ResetView.tsx', 'utf8');
  expect(source).not.toMatch(/keydown|keyup|keypress|onKey|resetKey/);
});

it('says "Reset view" in words from the medium breakpoint up', () => {
  for (const now of ['wide', 'medium'] as const) {
    band.now = now;
    const html = render(<ResetView className="x"/>);
    expect(html).toBe('<button type="button" class="x" data-reset-view="words">Reset view</button>');
  }
});

it('is a glyph with the accessible name below the medium breakpoint: an open circle ending in one arrowhead', () => {
  band.now = 'sheet';
  const html = render(<ResetView className="x"/>);
  band.now = 'wide';
  expect(html).toMatch(/^<button type="button" class="x" data-reset-view="glyph" aria-label="Reset view"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="[^"]+"><\/path><\/svg><\/button>$/);
  expect(html).not.toContain('>Reset view<');
  const d = html.match(/ d="([^"]+)"/)![1];
  // One arc, the long way round and counter-clockwise on the page (SVG's sweep flag 0), not closed; then one two-stroke arrowhead at its end.
  const arc = d.match(/^M([\d.]+) ([\d.]+)A([\d.]+) ([\d.]+) 0 1 0 ([\d.]+) ([\d.]+)M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)$/);
  expect(arc).not.toBeNull();
  const [sx, sy, rx, ry, ex, ey, , , tx, ty] = arc!.slice(1).map(Number);
  expect(rx).toBe(ry);
  expect([sx, sy]).not.toEqual([ex, ey]);
  expect([tx, ty]).toEqual([ex, ey]);
  expect(d).not.toMatch(/z/i);
  for (const n of d.match(/[\d.]+/g)!.map(Number)) expect(n >= 0 && n <= 24).toBe(true);
});

it('is drawn in the stroke of the row\'s other glyphs, on a target of the touch size at least', () => {
  const play = phone.match(/\.beatPlay svg\{([^}]*)\}/)![1], mine = phone.match(/\.beatReset svg\{([^}]*)\}/)![1];
  const of = (rule: string, name: string) => rule.match(new RegExp('(?:^|;)' + name + ':([^;]+)'))?.[1];
  for (const name of ['width', 'height', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin']) expect([name, of(mine, name)]).toEqual([name, of(play, name)]);
  // Open: the circle is not filled.
  expect(of(mine, 'fill')).toBe('none');
  const target = phone.match(/\.beatReset\{([^}]*)\}/)![1];
  expect(of(target, 'min-width')).toBe('var(--touch)');
  expect(of(target, 'height')).toBe('var(--touch)');
  expect(config.layout.minTouchPx).toBeGreaterThanOrEqual(44);
});

it('hangs the disabled look on aria-disabled="true" in both stylesheets, and on nothing native', () => {
  expect(phone).toMatch(/\.beatReset\[aria-disabled="true"\]\{opacity:\.35\}/);
  expect(strip(room)).toMatch(/\.transportTools \.resetView\[aria-disabled="true"\]\{opacity:\.35\}/);
  for (const sheet of [phone, strip(room)]) expect(sheet).not.toMatch(/\.(?:beatReset|resetView)[^{,]*:disabled/);
});

it('declares no cursor in any rule of the control: disabled or not, it shows the product\'s dot like everything else', () => {
  // The lead's ruling, 5 December 2026. The dot is index.html's; a `cursor` here would be a second word on it.
  for (const sheet of [phone, strip(room)]) {
    const rules = [...sheet.matchAll(/([^{}]*(?:beatReset|resetView)[^{}]*)\{([^}]*)\}/g)].map(([, selector, body]) => ({selector: selector.trim(), body}));
    expect(rules.length).toBeGreaterThan(0);
    expect(rules.some(rule => rule.selector.includes('[aria-disabled="true"]'))).toBe(true);
    expect(rules.filter(rule => /(?:^|;)\s*cursor\s*:/.test(rule.body)).map(rule => rule.selector)).toEqual([]);
  }
});

it('takes its border from a selector of the stylesheet\'s own kind, not from !important', () => {
  // The rule it must beat: `.product button{…border:0}` in room.module.css, one class and one element. Two classes beat it.
  expect(strip(room)).toMatch(/\.product button\{[^}]*border:0[^}]*\}/);
  expect(phone).toMatch(/(?:^|\n)\.beat\{/);
  const rules = phone.match(/[^\n{}]*\.beatReset[^{]*\{[^}]*\}/g) ?? [];
  expect(rules.length).toBe(3);
  for (const rule of rules) expect(rule).not.toMatch(/!important/);
  expect(rules[0]).toMatch(/^\.beat \.beatReset\{[^}]*;border:1px solid var\(--line\);/);
});

it('keeps its rules for the wide transport in one block at the end of the room\'s stylesheet', () => {
  const at = room.indexOf('/* The reset control');
  expect(at).toBeGreaterThan(0);
  const block = room.slice(at);
  expect(strip(block).trim().split('\n').every(line => /^\.transportTools \.resetView\b/.test(line.trim()))).toBe(true);
  expect(room.slice(0, at)).not.toMatch(/resetView/);
  expect(strip(block)).toMatch(/\.transportTools \.resetView\[aria-disabled="true"\]\{/);
});

// One address for each screen code: the demo case's where it has the screen, else the first case that has it.
const all = [...addresses.values()].filter(r => r.kind === 'screen');
const codes = [...new Set(all.map(r => r.kind === 'screen' ? r.screen.code : ''))];
const screens = codes.map(code => all.find(r => r.kind === 'screen' && r.screen.code === code && (!r.screen.case || r.patient?.slug === demo.slug))
  ?? all.find(r => r.kind === 'screen' && r.screen.code === code)!);
function workspace(found: (typeof screens)[number]) {
  if (found.kind !== 'screen') throw Error('not a screen');
  const book = wallBookReducer(emptyBook(), {type: 'enter', code: found.screen.code});
  return render(<CaseContext.Provider value={{book, dispatch: () => {}}}><Workspace screen={found.screen} patient={found.patient}
    dockedTools={false} slot={() => {}} open={() => {}} play={() => {}} previousStage=""/></CaseContext.Provider>);
}

it('stands once in every room, as the last control of the bottom line, right of the speed control', () => {
  expect(screens.length).toBe(38);
  for (const now of ['wide', 'medium', 'sheet'] as const) {
    band.now = now;
    for (const found of screens) {
      if (found.kind !== 'screen') continue;
      const html = workspace(found), where = now + ' ' + found.screen.code;
      const lines = html.match(/<section[^>]*aria-label="Wave playback(?: study)?"[\s\S]*?<\/section>/g) ?? [];
      expect([where, lines.length]).toEqual([where, 1]);
      expect([where, html.match(/data-reset-view/g)?.length]).toEqual([where, 1]);
      // Last in the line, straight after the speed control; on the wave screen's transport, last in its tools.
      expect([where, /<\/select><\/label><button type="button"[^>]*data-reset-view="[a-z]+"[^>]*>(?:Reset view|<svg[\s\S]*?<\/svg>)<\/button>(?:<\/div>)?<\/section>$/.test(lines[0])]).toEqual([where, true]);
      expect([where, lines[0].includes(now === 'sheet' ? 'data-reset-view="glyph" aria-label="Reset view"' : 'data-reset-view="words">Reset view<')]).toEqual([where, true]);
    }
  }
  band.now = 'wide';
});
