import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {wingDepthVar} from './wingFit';

it('keeps the legacy right-wing hook’s pre-paint observers, kit limit and sheet depth independent of tools',()=>{
  const hook=readFileSync('src/app/wingFit.ts','utf8');
  expect(hook).toMatch(/useLayoutEffect\(/);
  expect(hook).toMatch(/new ResizeObserver\(/);expect(hook).toMatch(/new MutationObserver\(/);
  expect(hook).toMatch(/config\.layout\.text\.maxSlantDeg/);
  expect(wingDepthVar).toBe('--wing-depth');expect(hook).toMatch(/getPropertyValue\(wingDepthVar\)/);
  expect(hook).not.toMatch(/from\s*'[^']*tools\//);
});
