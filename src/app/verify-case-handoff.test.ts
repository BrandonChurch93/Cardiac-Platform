import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';

// The handoff smoke (src/app/verify-case-handoff.mjs) presses the working copy's restore
// button by its name. The product has written that name as "Restore starting state: " and
// the screen's name since c80b7d3 ("Use human screen names in the case workspace"); the
// smoke went on asking for "Restore PL-2 starting state" and, once its set-up ran again
// (5 December 2026), stopped there: "locator.click: Timeout 30000ms exceeded ... waiting
// for getByRole('button', { name: 'Restore PL-2 starting state' })".
// A browser walks the handoff; this test holds that the smoke asks for the button by the
// words the product writes, with the screen's name taken from the config.
it('asks for the restore button by the name the product gives it',()=>{
  const product=readFileSync('src/app/SessionPanels.tsx','utf8'),smoke=readFileSync('src/app/verify-case-handoff.mjs','utf8');
  expect(product).toContain('>Restore starting state: {screen.name}</button>');
  expect(smoke).toContain("getByRole('button',{name:'Restore starting state: '+cfg.screens.find(s=>s.code==='PL-2').name})");
  expect(smoke).not.toContain('Restore PL-2 starting state');
});
