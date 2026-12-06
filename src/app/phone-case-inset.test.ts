import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
it('gives a case name the painted chip’s own block inset, without adding space for a missing name',()=>{
  const room=readFileSync(new URL('../ui/room.module.css',import.meta.url),'utf8');
  const phone=readFileSync(new URL('../ui/phone.module.css',import.meta.url),'utf8');
  expect(room.match(/--demo-chip-block-inset:/g)).toHaveLength(1);
  expect(room).toMatch(/\.product\{[^}]*--demo-chip-block-inset:7px/);
  expect(room).toMatch(/\.demo::before\{[^}]*inset:var\(--demo-chip-block-inset\) 0/);
  expect(phone).toMatch(/\.who\{[^}]*padding-top:var\(--demo-chip-block-inset\)/);
  expect(phone).toContain('.who:has(>.whoCase:only-child){padding-top:0}');
});
