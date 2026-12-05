import {readFileSync} from 'node:fs';
import {expect, it} from 'vitest';
import {GLASS_ROLES} from '../../core/pointer-light';
import {NOT_WALLS, WALLS, inTheWay} from './surfaces';

// Every role the product marks: the one place that writes data-layout-role names them all (src/app/panelLayout.ts, type Role).
const layout = readFileSync(new URL('../panelLayout.ts', import.meta.url), 'utf8');
const marked = /export type Role=([^;]+);/.exec(layout)![1].split('|').map(r => r.replace(/'/g, '').trim());

it('reads every role the product marks from the layout\'s own list', () => {
  expect(marked.length).toBeGreaterThan(0);
  expect(marked.every(r => /^[a-z]+$/.test(r))).toBe(true);
  // The two writers of the mark take a Role and nothing wider.
  expect(layout).toMatch(/export type Marker=\{'data-layout-role':Role,/);
});

it('has every marked role in exactly one of its two lists: a new role is neither a wall nor a hole until someone decides', () => {
  for (const role of marked) expect([WALLS.includes(role), NOT_WALLS.includes(role)].filter(Boolean).length, role).toBe(1);
  // And the lists name no role the product does not mark, and none twice.
  for (const role of [...WALLS, ...NOT_WALLS]) expect(marked, role).toContain(role);
  expect(new Set([...WALLS, ...NOT_WALLS]).size).toBe(WALLS.length + NOT_WALLS.length);
});

it('takes for walls the glass roles, from the list the pointer\'s light reads, and chrome, chip, card and notice', () => {
  expect([...GLASS_ROLES]).toEqual(['main', 'supporting', 'sheet', 'popover']);
  expect([...WALLS]).toEqual([...GLASS_ROLES, 'chrome', 'chip', 'card', 'notice']);
  for (const role of WALLS) expect(inTheWay(role), role).toBe(true);
});

it('takes the stage for no wall: it is where the labels stand', () => {
  expect([...NOT_WALLS]).toEqual(['stage']);
  expect(inTheWay('stage')).toBe(false);
});

it('takes an unlisted role for no wall in the page, and the test above fails until it is listed', () => {
  expect(inTheWay('a role added later')).toBe(false);
  expect(inTheWay('')).toBe(false);
  expect(inTheWay(null)).toBe(false);
});
