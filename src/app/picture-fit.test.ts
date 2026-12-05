import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {pictureSide} from './pictureFit';

// The lead's rule of 9:31 PM MT, 4 December 2026: a figure is never taller than the window
// it scrolls in. Picture, caption and control are read together; the picture gives way, in
// proportion; the control keeps its touch height and the caption its lines.
it('gives a square picture the side that leaves its whole figure no taller than the window',()=>{
  // TW-4 in the room at 1366x768 with a flag chosen, as measured in the browser: a window
  // 408 px high, a figure 417.5 px high around a picture 250 px high.
  const side=pictureSide(408,417.5,250);
  expect(side).toBe(240);
  expect(417.5-250+side).toBeLessThanOrEqual(408);
  // Whole pixels, rounded down, so the figure never passes the window by a fraction.
  expect(pictureSide(443.39,417.7,250)).toBe(275);
  expect(Number.isInteger(pictureSide(287.68,417.7,250))).toBe(true);
  // What is not picture is never cut into: with no room left the picture has no side.
  expect(pictureSide(100,417.5,250)).toBe(0);
  // The same answer whatever side the picture has at the time it is measured.
  expect(pictureSide(408,417.5-250+240,240)).toBe(240);
});

it('lets the picture take that side and never more than it had',()=>{
  const css=readFileSync('src/ui/session.module.css','utf8');
  const rule=/\.sliceFrame canvas\{([^}]*)\}/.exec(css)?.[1]??'';
  // The picture's own limits stay; the side from the window is one more of them, and
  // where nothing has measured a window it limits nothing.
  expect(rule).toContain('width:min(100%,250px,var(--picture-side,100%))');
  expect(rule).toContain('aspect-ratio:1');
});

it('measures, in the room only, the window each canvas figure scrolls in and tells the figure',()=>{
  const hook=readFileSync('src/app/pictureFit.ts','utf8'),panel=readFileSync('src/app/SessionPanels.tsx','utf8');
  expect(hook).toMatch(/querySelectorAll<HTMLElement>\('figure>canvas'\)/);
  expect(hook).toMatch(/style\.setProperty\('--picture-side',side\)/);
  expect(hook).toMatch(/new ResizeObserver\(/);expect(hook).toMatch(/new MutationObserver\(/);
  // The working panel is the window; `headed` is true only where the room's panel head stands
  // over it, so the sheets below the medium breakpoint are not measured.
  expect(panel).toMatch(/const pane=usePictureFit\(headed\)/);
  expect(panel).toMatch(/<section ref=\{pane\} className=\{room\.pane\+' '\+css\.panel\}/);
});
