import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {TURN} from './heart-turn';
import {LIVE_SECTION,PINCH_MIN_PX,PINCH_WHEEL_PX_PER_DOUBLING,TOUCH_ACTION,WHEEL_LINE_PX,WHEEL_PAGE_PX,WHEEL_PX_PER_DOUBLING,ZOOM,ZOOM_FARTHEST,ZOOM_NEAREST,fieldWidthMm,fingersHoldHeart,
  fingersOnHeart,heartPlace,heartZoom,heldZoom,wheelZoomsHeart,zoomAfterWheel} from './heart-zoom';

/** kit/02-SUBJECT.md line 62: "On the site a finger on the page scrolls the page and never grabs the heart, except in the section that
 * holds the live application. In the application one finger turns the heart, two fingers zoom, and a sheet is dragged by its handle."
 * Line 73: "Zoom with the wheel or two fingers." The two limits and the wheel's numbers are stated in heart-zoom.ts and are provisional. */
describe('where the heart is',()=>{
  it('the live section is the one config gives an opensOn: S-6',()=>{
    expect(LIVE_SECTION).toBe('S-6');
    expect((config.site.sections as {code:string;opensOn?:string}[]).filter(s=>s.opensOn!==undefined).map(s=>s.code)).toEqual(['S-6']);
  });
  it('a screen with no section is the application; a section is the site, S-6 its live section; an element that says nothing is the site',()=>{
    expect(heartPlace('FI-4','')).toBe('application');expect(heartPlace('IN-1',undefined)).toBe('application');
    expect(heartPlace('PL-2','S-6')).toBe('live-section');expect(heartPlace('','S-6')).toBe('live-section');
    for(const section of ['S-1','S-2','S-4','S-5','S-7'])expect(heartPlace('',section),section).toBe('site');
    expect(heartPlace('FI-4','S-4')).toBe('site');expect(heartPlace('','')).toBe('site');expect(heartPlace(undefined,undefined)).toBe('site');
  });
  it('fingers have the heart in the application and the live section, never on the rest of the site',()=>{
    expect(fingersHoldHeart('application')).toBe(true);expect(fingersHoldHeart('live-section')).toBe(true);expect(fingersHoldHeart('site')).toBe(false);
  });
  it('the browser keeps nothing of a finger in the application, the page\'s up and down in the live section, and that with its own pinch on the rest of the site',()=>{
    expect(TOUCH_ACTION).toEqual({application:'none','live-section':'pan-y',site:'pan-y pinch-zoom'});
  });
  it('the wheel zooms in the application; in the live section only with Ctrl or Command; nowhere else',()=>{
    const plain={},ctrl={ctrlKey:true},cmd={metaKey:true};
    expect([plain,ctrl,cmd].map(k=>wheelZoomsHeart('application',k))).toEqual([true,true,true]);
    expect([plain,ctrl,cmd].map(k=>wheelZoomsHeart('live-section',k))).toEqual([false,true,true]);
    expect([plain,ctrl,cmd].map(k=>wheelZoomsHeart('site',k))).toEqual([false,false,false]);
  });
});

describe('the zoom under the wheel',()=>{
  it('WHEEL_PX_PER_DOUBLING of wheel away doubles the heart, the same toward halves it, held between the limits',()=>{
    expect(zoomAfterWheel(1,{deltaY:-WHEEL_PX_PER_DOUBLING})).toBeCloseTo(2,12);expect(zoomAfterWheel(2,{deltaY:WHEEL_PX_PER_DOUBLING})).toBeCloseTo(1,12);
    expect(zoomAfterWheel(1,{deltaY:-WHEEL_PX_PER_DOUBLING/2})).toBeCloseTo(Math.SQRT2,12);
    expect(zoomAfterWheel(1,{deltaY:100})).toBe(1);expect(zoomAfterWheel(2,{deltaY:-9000})).toBe(ZOOM_NEAREST);expect(zoomAfterWheel(1.5,{deltaY:0})).toBe(1.5);
  });
  it('with Ctrl or Command the wheel is a trackpad\'s pinch and counts in its smaller numbers',()=>{
    expect(zoomAfterWheel(1,{deltaY:-PINCH_WHEEL_PX_PER_DOUBLING,ctrlKey:true})).toBeCloseTo(2,12);
    expect(zoomAfterWheel(1,{deltaY:-PINCH_WHEEL_PX_PER_DOUBLING,metaKey:true})).toBeCloseTo(2,12);
    expect(zoomAfterWheel(1,{deltaY:-10,ctrlKey:true})).toBeCloseTo(Math.exp(.1),12);
  });
  it('a wheel that counts lines or pages is turned into px by name; what is not a number changes nothing',()=>{
    expect(zoomAfterWheel(1,{deltaY:-1,deltaMode:1})).toBeCloseTo(2**(WHEEL_LINE_PX/WHEEL_PX_PER_DOUBLING),12);
    expect(zoomAfterWheel(1,{deltaY:-1,deltaMode:2})).toBeCloseTo(2**(WHEEL_PAGE_PX/WHEEL_PX_PER_DOUBLING),12);
    expect(zoomAfterWheel(1.5,{deltaY:Number.NaN})).toBe(1.5);expect(zoomAfterWheel(Number.NaN,{deltaY:-10})).toBeGreaterThan(1);
  });
  it('the numbers are the named stand-ins',()=>{
    expect({WHEEL_PX_PER_DOUBLING,WHEEL_LINE_PX,WHEEL_PAGE_PX}).toEqual({WHEEL_PX_PER_DOUBLING:400,WHEEL_LINE_PX:16,WHEEL_PAGE_PX:400});
    expect(PINCH_WHEEL_PX_PER_DOUBLING).toBeCloseTo(69.3147,4);
  });
  it('the wheel moves the zoom the fingers left, stops a way back where it is, and is not heard while two fingers hold the heart',()=>{
    const z=heartZoom();expect(z.wheel({deltaY:-WHEEL_PX_PER_DOUBLING/2})).toBeCloseTo(Math.SQRT2,12);
    z.reset(0,false);const mid=z.at(100)!;expect(z.wheel({deltaY:0})).toBe(mid);expect(z.moving()).toBe(false);
    z.begin(100);z.move(110);const held=z.value();expect(z.wheel({deltaY:-400})).toBe(held);
  });
});

describe('the two limits of the zoom',()=>{
  it('farthest is the approved view, nearest the ratio of the lens\'s two angles in the config: about 2.035',()=>{
    expect(ZOOM_FARTHEST).toBe(1);
    expect(config.camera.fovDeg).toEqual({min:15,max:30});
    expect(ZOOM_NEAREST).toBeCloseTo(Math.tan(15*Math.PI/180)/Math.tan(7.5*Math.PI/180),12);
    expect(ZOOM_NEAREST).toBeCloseTo(2.0353,4);
  });
  it('holds every zoom between them, and takes what is not a number for the approved view',()=>{
    expect(heldZoom(.2)).toBe(1);expect(heldZoom(1)).toBe(1);expect(heldZoom(1.5)).toBe(1.5);expect(heldZoom(9)).toBe(ZOOM_NEAREST);
    expect(heldZoom(Number.NaN)).toBe(1);expect(heldZoom(Infinity)).toBe(1);
  });
  it('goes back with the turn: the same time and the same easing',()=>{
    expect(ZOOM.resetMs).toBe(TURN.resetMs);expect(ZOOM.resetEase).toEqual(TURN.resetEase);
  });
});

describe('the width of the view for a zoom',()=>{
  it('asks for nothing at the approved view, so SceneCore\'s own view is used untouched',()=>{
    expect(fieldWidthMm(1,2,182.87)).toBeNull();expect(fieldWidthMm(.5,2,182.87)).toBeNull();expect(fieldWidthMm(Number.NaN,2,182.87)).toBeNull();
  });
  it('is the approved view\'s width over the zoom: half as wide a view, a heart twice as large',()=>{
    expect(fieldWidthMm(2,1.5,180)).toBeCloseTo(1.5*180/2,12);
    expect(fieldWidthMm(99,1.5,180)).toBeCloseTo(1.5*180/ZOOM_NEAREST,12);
  });
  it('asks for nothing where there is no picture or no view to measure',()=>{
    expect(fieldWidthMm(2,0,180)).toBeNull();expect(fieldWidthMm(2,1.5,0)).toBeNull();expect(fieldWidthMm(2,Number.NaN,180)).toBeNull();
  });
});

describe('the zoom under two fingers',()=>{
  it('follows the fingers one to one: twice as far apart, twice as large; back together, back where it was',()=>{
    const z=heartZoom();expect(z.value()).toBe(1);
    z.begin(100);expect(z.pinching()).toBe(true);
    expect(z.move(150)).toBeCloseTo(1.5,12);expect(z.move(200)).toBeCloseTo(2,12);expect(z.move(100)).toBe(1);
    z.end();expect(z.pinching()).toBe(false);expect(z.value()).toBe(1);
  });
  it('stops at the nearest and at the farthest, and comes back the distance it went past',()=>{
    const z=heartZoom();z.begin(100);
    expect(z.move(400)).toBe(ZOOM_NEAREST);expect(z.move(300)).toBe(ZOOM_NEAREST);expect(z.move(150)).toBeCloseTo(1.5,12);
    expect(z.move(40)).toBe(1);expect(z.move(0)).toBe(1);expect(z.move(90)).toBe(1);expect(z.move(120)).toBeCloseTo(1.2,12);
  });
  it('a second pinch starts from where the first left the zoom',()=>{
    const z=heartZoom();z.begin(100);z.move(150);z.end();
    z.begin(60);expect(z.value()).toBeCloseTo(1.5,12);expect(z.move(72)).toBeCloseTo(1.8,12);expect(z.move(30)).toBe(1);
  });
  it('does not jump when the fingers start together: they are measured as PINCH_MIN_PX apart',()=>{
    const z=heartZoom();z.begin(0);
    expect(z.move(PINCH_MIN_PX)).toBe(1);expect(z.move(PINCH_MIN_PX*1.5)).toBeCloseTo(1.5,12);
    expect(PINCH_MIN_PX).toBe(24);
  });
  it('changes nothing for a move with no pinch, or a distance that is not a number',()=>{
    const z=heartZoom();expect(z.move(500)).toBe(1);
    z.begin(100);z.move(150);expect(z.move(Number.NaN)).toBeCloseTo(1.5,12);z.end();expect(z.move(500)).toBeCloseTo(1.5,12);
  });
});

describe('the way back to the approved view',()=>{
  const zoomed=()=>{const z=heartZoom();z.begin(100);z.move(200);z.end();return z;};
  it('is at once by the key and under reduced motion',()=>{
    const z=zoomed();expect(z.reset(1000,true)).toBe(1);expect(z.moving()).toBe(false);expect(z.value()).toBe(1);expect(z.at(1100)).toBeNull();
  });
  it('by the control takes TURN.resetMs: it starts where the zoom is, only ever comes nearer the approved view, and ends exactly on it',()=>{
    const z=zoomed();expect(z.reset(1000,false)).toBeCloseTo(2,12);expect(z.moving()).toBe(true);
    let before=2;
    for(let ms=0;ms<TURN.resetMs;ms+=10){const now=z.at(1000+ms)!;expect(now).toBeLessThanOrEqual(before+1e-12);expect(now).toBeGreaterThanOrEqual(1);before=now;}
    expect(z.at(1000)).toBeCloseTo(2,12);expect(z.moving()).toBe(true);
    expect(z.at(1000+TURN.resetMs)).toBe(1);expect(z.moving()).toBe(false);expect(z.at(2000)).toBeNull();expect(z.value()).toBe(1);
  });
  it('at half its time under the standard easing it is most of the way back, by ratio',()=>{
    const z=zoomed();z.reset(0,false);const mid=z.at(TURN.resetMs/2)!;
    // cubic-bezier(.2,0,0,1) has done about 0.89 of its change at half its time: 2^(1-0.89).
    expect(mid).toBeGreaterThan(1);expect(mid).toBeLessThan(1.15);
  });
  it('starts nothing when the view is already the approved one',()=>{
    const z=heartZoom();expect(z.reset(0,false)).toBe(1);expect(z.moving()).toBe(false);
  });
  it('two fingers stop a way back where it is and zoom from there',()=>{
    const z=zoomed();z.reset(0,false);const mid=z.at(100)!;
    z.begin(100);expect(z.moving()).toBe(false);expect(z.at(200)).toBeNull();expect(z.value()).toBe(mid);
    expect(z.move(110)).toBeCloseTo(Math.min(ZOOM_NEAREST,mid*1.1),12);
  });
});

describe('the fingers on the heart',()=>{
  const at=(pointerId:number,clientX:number,clientY=300)=>({pointerId,clientX,clientY});
  it('the first finger turns; the second makes the two zoom, from how far apart they are',()=>{
    const f=fingersOnHeart();
    expect(f.down(at(1,100))).toEqual({does:'turn'});expect(f.pinching()).toBe(false);
    expect(f.down(at(2,160,380))).toEqual({does:'pinch',apartPx:100});expect(f.pinching()).toBe(true);expect(f.count()).toBe(2);
  });
  it('gives the distance between the two for a move of either, and nothing for a finger it does not know',()=>{
    const f=fingersOnHeart();f.down(at(1,100));expect(f.move(at(1,130))).toBeNull();
    f.down(at(2,230));expect(f.move(at(1,100))).toBe(130);expect(f.move(at(2,300))).toBe(200);expect(f.move(at(7,900))).toBeNull();
  });
  it('a third finger changes nothing, and its moves give no distance',()=>{
    const f=fingersOnHeart();f.down(at(1,100));f.down(at(2,200));
    expect(f.down(at(3,500))).toEqual({does:'none'});expect(f.move(at(3,900))).toBeNull();expect(f.move(at(2,250))).toBe(150);
    expect(f.up(at(3,900))).toBe(false);expect(f.pinching()).toBe(true);
  });
  it('when one of the two lifts the zoom ends and the finger left turns nothing, until all have lifted',()=>{
    const f=fingersOnHeart();f.down(at(1,100));f.down(at(2,200));
    expect(f.up(at(2,200))).toBe(true);expect(f.pinching()).toBe(false);expect(f.resting()).toBe(true);expect(f.has(1)).toBe(true);
    expect(f.move(at(1,400))).toBeNull();
    expect(f.up(at(1,400))).toBe(false);expect(f.resting()).toBe(false);expect(f.count()).toBe(0);
    // The heart is free of fingers: the next one turns.
    expect(f.down(at(5,100))).toEqual({does:'turn'});
  });
  it('a finger put down again beside the one left zooms again, and never turns',()=>{
    const f=fingersOnHeart();f.down(at(1,100));f.down(at(2,200));f.up(at(1,100));
    expect(f.down(at(3,260))).toEqual({does:'pinch',apartPx:60});expect(f.pinching()).toBe(true);expect(f.resting()).toBe(false);
    f.up(at(2,200));f.up(at(3,260));expect(f.down(at(4,0))).toEqual({does:'turn'});
  });
  it('forgets every finger when told none is left, saying whether that ended a zoom; the next finger turns',()=>{
    const f=fingersOnHeart();f.down(at(1,100));expect(f.none()).toBe(false);expect(f.count()).toBe(0);
    f.down(at(1,100));f.down(at(2,200));expect(f.none()).toBe(true);expect(f.pinching()).toBe(false);expect(f.resting()).toBe(false);
    expect(f.down(at(1,100))).toEqual({does:'turn'});
  });
  it('a lift of a finger it does not know is nothing',()=>{
    const f=fingersOnHeart();expect(f.up(at(9,0))).toBe(false);expect(f.count()).toBe(0);
  });
});
