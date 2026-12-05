import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {capRatio,textFloorPx} from './text-floor';
import {frameFloor,frameFloorPx,frameFloorVar,frameShape} from './frame-floor';

// The top line's text floor from 1024 px wide: taken from the largest 16:9 frame
// that fits the window. These tests hold the arithmetic and where it is applied;
// a browser measures the line itself.
const share=config.layout.text.minCapShare;

it('takes the floor from the largest 16:9 frame that fits the window',()=>{
  expect(frameShape).toEqual({width:16,height:9});
  expect(frameFloorVar).toBe('--text-min-frame');
  expect(frameFloor(share)).toBe('calc(min(100vh,56.25vw)*'+share+'/'+capRatio+')');
  // A 16:9 window: the frame is the window, so the floor is the window's own.
  for(const [w,h] of [[1920,1080],[1280,720],[2560,1440]])expect(frameFloorPx(share,w,h)).toBeCloseTo(textFloorPx(share,h),9);
  // A window taller than 16:9: the frame's height, 9/16 of the width.
  expect(frameFloorPx(share,1280,1024)).toBeCloseTo(textFloorPx(share,720),9);
  expect(frameFloorPx(share,1024,1366)).toBeCloseTo(textFloorPx(share,576),9);
  // A window wider than 16:9: the window's height.
  expect(frameFloorPx(share,2560,1080)).toBeCloseTo(textFloorPx(share,1080),9);
});

it('is never above the window\'s own floor, and equal to it at the wide size',()=>{
  for(const [name,size] of Object.entries(config.layout.sizes)){
    expect(frameFloorPx(share,size.width,size.height),name).toBeLessThanOrEqual(textFloorPx(share,size.height)+1e-9);
  }
  const wide=config.layout.sizes.wide;
  expect(frameFloorPx(share,wide.width,wide.height)).toBeCloseTo(textFloorPx(share,wide.height),9);
});

it('is used by the room\'s top line only, from the medium breakpoint',()=>{
  const css=readFileSync('src/ui/room.module.css','utf8');
  expect([...css.matchAll(/--text-min-frame/g)].length).toBe(1);
  expect(css).toContain('@media(min-width:'+config.layout.breakpoints.medium+'px){.topline[data-room]{--text-min:var('+frameFloorVar+');font-size:max(16px,var(--text-min))}}');
  // No other rule sets the floor's own name: everything else reads the window's floor.
  expect([...css.matchAll(/--text-min\s*:/g)].length).toBe(1);
  for(const file of ['src/ui/phone.module.css','src/ui/session.module.css'])expect(readFileSync(file,'utf8')).not.toContain(frameFloorVar);
});

it('is handed to the style sheet beside the window\'s floor',()=>{
  expect(readFileSync('src/app/entry.tsx','utf8')).toContain("'--text-min':textFloor(config.layout.text.minCapShare),[frameFloorVar]:frameFloor(config.layout.text.minCapShare),");
});
