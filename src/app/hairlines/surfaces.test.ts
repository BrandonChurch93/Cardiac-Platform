import {expect, it} from 'vitest';
import {GLASS_ROLES} from '../../core/pointer-light';
import {inTheWay} from './surfaces';

it('takes the glass roles, and only those, for surfaces in the labels\' way', () => {
  // The list is the one the pointer's light reads (src/core/pointer-light.ts): one place says which roles are glass.
  expect([...GLASS_ROLES]).toEqual(['main', 'supporting', 'sheet', 'popover']);
  for (const role of GLASS_ROLES) expect(inTheWay(role), role).toBe(true);
});

it('takes no other role for a surface: a role is a wall only when the list names it', () => {
  // Every other role the layout writes today (src/app/panelLayout.ts, type Role).
  for (const role of ['card', 'chip', 'chrome', 'notice', 'stage']) expect(inTheWay(role), role).toBe(false);
  // A role added later is neither a wall nor a hole by default: it is not in the way until the list says so.
  expect(inTheWay('a role added later')).toBe(false);
  expect(inTheWay('')).toBe(false);
  expect(inTheWay(null)).toBe(false);
});
