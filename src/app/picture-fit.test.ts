import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {pictureSide} from './pictureFit';

// The lead's rule of 9:31 PM MT, 4 December 2026: a figure is never taller than the window
// it scrolls in. Picture, caption and control are read together; the picture gives way, in
// proportion; the control keeps its touch height and the caption its lines.
it('gives a square picture the side that leaves its whole figure a whole pixel under the window',()=>{
  // TW-4 in the room at 1366x768 with a flag chosen, as measured in the browser: a window
  // 408 px high, a figure 417.5 px high around a picture 250 px high.
  const side=pictureSide(408,417.5,250);
  expect(side).toBe(239);
  // The lead's ruling of 10:00 PM MT, 4 December 2026: the figure stands at least one whole
  // pixel under its window, so that it can be placed whole wherever the scroll's own whole
  // pixels fall and no reading rests on half a pixel.
  for(const [windowPx,figurePx,picturePx] of [[408,417.5,250],[443.39,417.7,250],[287.68,417.7,250],[336.97,437.81,231.94],[408,408,250],[408.99,417.5,250]]){
    const fitted=pictureSide(windowPx,figurePx,picturePx);
    expect(Number.isInteger(fitted),windowPx+' '+figurePx).toBe(true);
    expect(windowPx-(figurePx-picturePx+fitted),windowPx+' '+figurePx).toBeGreaterThanOrEqual(1);
    expect(windowPx-(figurePx-picturePx+fitted),windowPx+' '+figurePx).toBeLessThan(2);
  }
  // What is not picture is never cut into: with no room left the picture has no side.
  expect(pictureSide(100,417.5,250)).toBe(0);
  // The same answer whatever side the picture has at the time it is measured.
  expect(pictureSide(408,417.5-250+239,239)).toBe(239);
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
  // over it, so the panel measures nothing below the medium breakpoint: there the sheet does (below).
  expect(panel).toMatch(/const pane=usePictureFit\(headed\)/);
  expect(panel).toMatch(/<section ref=\{pane\} className=\{room\.pane\+' '\+css\.panel\}/);
});

// The lead's ruling of 6:59 PM MT, 5 December 2026: below the medium breakpoint the window is the
// sheet's body with the sheet raised to its highest stop, the tallest a visitor can give the
// figure. The picture's side comes from that at rest too, so it does not change as the sheet moves.
it('below the medium breakpoint the sheet tells each canvas figure the side that fits its body with the sheet raised',()=>{
  const hook=readFileSync('src/app/pictureFit.ts','utf8'),sheet=readFileSync('src/app/PhoneSheet.tsx','utf8');
  // The hook takes the height of the window from whoever knows better than the box as it stands.
  expect(hook).toMatch(/export function usePictureFit\(on:boolean,windowOf\?:\(box:HTMLElement\)=>number\)/);
  expect(hook).toMatch(/pictureSide\(room\.current\?room\.current\(box\):tall\(box,true\),tall\(figure\),tall\(picture\)\)/);
  // The sheet gives it its body, and the raised body's room as the window: a sum of the raised top
  // (sheetBox, from the config's shares), what stands above the body, the body's foot and the safe line.
  expect(sheet).toMatch(/usePictureFit\(true,raisedBody\)/);
  // The body's foot is taken where it stands with nothing under the sheet (the lead, 8:34 PM MT, 5 December 2026:
  // the guide's bar takes room from the sheet's window and never from what the sheet holds).
  expect(sheet).toMatch(/raisedRoom\(held\?here\.top:box\(el\)\.raisedTop,b\.top-here\.top,plainFoot\(b\.bottom,here\.bottom,screen\),screen-safeInset\(el\)\)/);
  expect(sheet).toMatch(/screen=el\.ownerDocument\.documentElement\.clientHeight/);
  // Nothing in that sum reads where the sheet stands now but the parts that move with it and cancel.
  expect(/const raisedBody=[^;]*;[^;]*;/.exec(sheet)?.[0]??'at').not.toMatch(/sheetAt|sheetOffsetVar|\bat\b/);
});
