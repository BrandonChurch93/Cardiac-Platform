import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

// A turned panel stands flat under the pointer, and while a focus that is shown is inside it. The heading of a
// screen takes the focus after every change of screen and never shows it (its outline is none), so a focus on a
// heading must not flatten the panel: after a change by press both panels keep their turn.
const room=readFileSync(new URL('./room.module.css',import.meta.url),'utf8');
const home=readFileSync(new URL('../app/CaseHome.module.css',import.meta.url),'utf8');
const shown=':has(:focus-visible:not(h1,h2))';

it('a heading takes the focus without showing it',()=>{
  expect(room).toContain('.product h1:focus,.product h2:focus{outline:none}');
});
it('no turned panel is flattened by a focus that is not shown',()=>{
  expect(room).not.toContain(':focus-within');
  expect(home).not.toContain(':focus-within');
});
it('each turned panel is flat under the pointer and with a shown focus inside, a heading apart',()=>{
  expect(room).toContain('.leftWing:hover,.leftWing'+shown+'{transform:none}');
  expect(room).toContain('.layerWing:hover,.layerWing'+shown+',.workmain[data-wave] .rightWing:hover,.workmain[data-wave] .rightWing'+shown+'{transform:none}');
  expect(home).toMatch(/\.story:is\(:hover,:has\(:focus-visible:not\(h1,h2\)\)\)\s*\{\s*transform:\s*none;?\s*\}/);
});
