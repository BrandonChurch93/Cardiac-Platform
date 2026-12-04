import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {firstDocument} from '../src/site/first-document';
const html=readFileSync('index.html','utf8');
it('retains the authentic centerline but reveals it with a stationary stroke inside opposed translated layers',()=>{
  expect(html).toContain('M0 50H310l20-12 15 26 20-45 20 31h255');
  expect(html).not.toMatch(/stroke-dashoffset|pb-retire/);
  expect(html).toContain('pb-reveal-window');expect(html).toContain('pb-registered');
});
it('wire ready light to a beat-owned mount, not simply module arrival',()=>{
  expect(readFileSync('src/bootstrap.ts','utf8')).toContain('linkFirstBeat(');
  expect(readFileSync('src/core/early-hero.ts','utf8')).toContain('opening.ready(');
});
it('keeps the signed-out top notice operable before and through hydration',()=>{
  const native=firstDocument();
  expect(native).toMatch(/<details[^>]*data-native-demo[^>]*><summary[^>]*>/);
  expect(native).toContain('href="/app/cases/"');expect(native).toContain('Demo data');
});
