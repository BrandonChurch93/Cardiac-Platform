import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {expect,it} from 'vitest';
import {guideAim} from './guideAim';

// The guide says where it is about to aim, before it scrolls there and before it reads
// the target's box (the lead's ruling of 1:28 AM MT, 5 December 2026, item 4; asked by the
// phone room's builder at 3:17 AM MT). Below the medium breakpoint the sheet hears it on
// its own element and stands raised before the box is read, so the pointer is sent to
// where the target ends. A watcher of data-guide-active would run only after `aim` has
// finished, which is after the box is read; hence an event, sent first.
// The entry holds no listener and carries no detail: the event's target is the frame.
// The word is written once in the product, in guideAim.ts, and the sheet's listener
// imports it (the lead's condition, 3:25 AM MT): two spellings cannot drift apart.
const entry=readFileSync('src/app/entry.tsx','utf8');
const from=entry.indexOf('const aim=('),to=entry.indexOf('const cues=cuesFor(',from),aim=entry.slice(from,to);
const said='frame.dispatchEvent(new CustomEvent(guideAim,{bubbles:true}));';
const product=(dir:string):string[]=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?product(join(dir,e.name)):/\.(ts|tsx)$/.test(e.name)&&!/\.test\.tsx?$/.test(e.name)?[join(dir,e.name)]:[]);
const written=(file:string)=>readFileSync(file,'utf8').split(/(['"`])priorbeat:guide-aim\1/).length>>1;

it('finds the guide\'s aim in the entry',()=>{
  expect(from).toBeGreaterThan(0);expect(to).toBeGreaterThan(from);
  expect(aim).toContain('frame.scrollIntoView(');expect(aim).toContain('el.getBoundingClientRect()');
});
it('names the event once in the product, where the sheet can import it',()=>{
  expect(guideAim).toBe('priorbeat:guide-aim');
  const files=product('src');expect(files.length).toBeGreaterThan(50);
  expect(files.filter(written).map(f=>f.split('\\').join('/'))).toEqual(['src/app/guideAim.ts']);
  expect(written('src/app/guideAim.ts')).toBe(1);
  expect(entry).toMatch(/import \{guideAim\} from '\.\/guideAim';/);
});
it('says it on the frame, bubbling and with no detail, once',()=>{
  expect(aim.split(said).length-1).toBe(1);
  expect(entry.split('CustomEvent(guideAim').length-1).toBe(1);expect(entry).not.toContain('priorbeat:guide-aim');
});
it('says it before the scroll, and the scroll before the box is read',()=>{
  const at=aim.indexOf(said),scroll=aim.indexOf('frame.scrollIntoView('),box=aim.indexOf('el.getBoundingClientRect()');
  expect(at).toBeGreaterThan(-1);expect(at).toBeLessThan(scroll);expect(scroll).toBeLessThan(box);
});
it('is said on the frame the guide scrolls to: the chart\'s editor on a phone, the target itself otherwise',()=>{
  const frame=aim.indexOf('const frame='),at=aim.indexOf(said);
  expect(frame).toBeGreaterThan(-1);expect(frame).toBeLessThan(at);
  expect(aim.slice(at+said.length).startsWith('frame.scrollIntoView(')).toBe(true);
});
it('is heard by nobody in the entry: the listener is the sheet\'s own',()=>{
  expect(entry).not.toMatch(/addEventListener\(\s*guideAim\b/);
});
