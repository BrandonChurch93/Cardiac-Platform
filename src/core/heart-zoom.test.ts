import {describe,expect,it} from 'vitest';
import {Matrix4,PerspectiveCamera,Vector3} from 'three';
import config from '../../config/showcase.json';
import {TURN} from './heart-turn';
import {LIVE_SECTION,PINCH_MIN_PX,PINCH_WHEEL_PX_PER_DOUBLING,TOUCH_ACTION,WHEEL_LINE_PX,WHEEL_PAGE_PX,WHEEL_PX_PER_DOUBLING,ZOOM,ZOOM_EDGE_PX,ZOOM_FARTHEST,ZOOM_NEAREST,ballsAbout,fieldWidthMm,fingersHoldHeart,
  fingersOnHeart,heartPlace,heartZoom,heldZoom,nearestWhole,turnReach,wheelZoomsHeart,zoomAfterWheel} from './heart-zoom';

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

/** Lead, 12:02 AM MT, 5 December 2026: "no hard cut edge may ever be shown. ... the nearest zoom is bound by a rule, not a typed
 * number: the heart stays whole inside the canvas box at the nearest zoom, at every layout, through the whole beat and at any turn.
 * Take the bound from the scene's own shapes ... and the canvas box; ZOOM_NEAREST stays as the cap's name above it." */
describe('the nearest the heart may come and stay whole',()=>{
  const REST_MM=341,T=Math.tan(15*Math.PI/180);
  const view=(more:Partial<Parameters<typeof nearestWhole>[1]>={})=>({aspect:1,halfTan:T,elevation:0,restMm:REST_MM,widthPx:1e9,heightPx:1e9,...more});
  // A heart of balls, mm about the point the eye looks at: off the upright line, taller than it is wide, lumpy.
  const balls:number[]=[];
  for(let i=0;i<400;i++){const a=i*2.399963,h=-70+140*i/399,rad=12+38*Math.abs(Math.sin(i*.37));balls.push(9+rad*Math.cos(a),h,-6+rad*Math.sin(a),.5+2*((i*7)%5)/5);}
  /** The greatest reach past the middle of any ball, as a part of the half picture (1: at the edge), over every turn asked. */
  const farthestOut=(zoom:number,v:ReturnType<typeof view>,turns=180)=>{
    const camera=new PerspectiveCamera(30,v.aspect,1,5000),mm=v.restMm/zoom,p=new Vector3();let out=0;
    for(let k=0;k<turns;k++){
      const az=2*Math.PI*k/turns,ring=mm*Math.cos(v.elevation);
      camera.position.set(ring*Math.sin(az),mm*Math.sin(v.elevation),ring*Math.cos(az));camera.lookAt(0,0,0);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
      const right=new Vector3().setFromMatrixColumn(camera.matrixWorld,0),up=new Vector3().setFromMatrixColumn(camera.matrixWorld,1);
      for(let i=0;i<balls.length;i+=4)for(const [sx,sy] of [[1,0],[-1,0],[0,1],[0,-1],[.7071,.7071],[-.7071,.7071],[.7071,-.7071],[-.7071,-.7071]]){
        // The ball's own edge as the eye sees it: its centre moved by its radius across the picture.
        p.set(balls[i],balls[i+1],balls[i+2]).addScaledVector(right,sx*balls[i+3]).addScaledVector(up,sy*balls[i+3]).project(camera);
        out=Math.max(out,Math.abs(p.x),Math.abs(p.y));
      }
    }
    return out;
  };
  it('the reach about the upright line: each height keeps the farthest any ball there comes from the line, never less',()=>{
    const reach=turnReach([30,10,0,5, 0,10,-12,1, 3,-40,4,2]);
    const at=(mm:number)=>reach.reach[Math.min(reach.reach.length-1,Math.floor((mm-reach.low)/reach.step))];
    expect(reach.low).toBeCloseTo(-42,9);expect(reach.low+reach.step*reach.reach.length).toBeCloseTo(15,9);
    for(const mm of [5.01,10,14.99])expect(at(mm),String(mm)).toBeCloseTo(35,9);
    for(const mm of [-41.9,-40,-38.1])expect(at(mm),String(mm)).toBeCloseTo(7,9);
    expect(at(-20)).toBeLessThan(0);
  });
  it('the envelope\'s balls are put where their mesh stands, about the point the eye looks at, and grow with a mesh drawn larger',()=>{
    const stands=new Matrix4().makeRotationY(Math.PI/2).scale(new Vector3(2,3,2)).setPosition(10,20,30);
    const about=ballsAbout([new Float32Array([1,1,1,.5]),new Float32Array([0,0,0,2, 5,0,0,1])],[stands.elements,new Matrix4().elements],[1,2,3]);
    const p=new Vector3(1,1,1).applyMatrix4(stands);
    expect([...about.slice(0,4)].map(v=>+v.toFixed(9))).toEqual([+(p.x-1).toFixed(9),+(p.y-2).toFixed(9),+(p.z-3).toFixed(9),1.5]);
    expect([...about.slice(4)]).toEqual([-1,-2,-3,2, 4,-2,-3,1]);
    expect(ballsAbout([],[],[0,0,0]).length).toBe(0);
  });
  it('one point beside the line: the nearest is where its circle just fits, known exactly',()=>{
    // A point 50 mm from the line at the eye's height, in a square picture: as it goes round it needs the eye 50*sqrt(1+1/T^2) away.
    const nearest=nearestWhole(turnReach([50,0,0,0]),view(),{farthest:1,nearest:100}),exact=REST_MM/(50*Math.hypot(1,1/T));
    expect(nearest).toBeLessThanOrEqual(exact);expect(nearest).toBeGreaterThan(exact*.995);
  });
  it('at the nearest the whole heart is inside the picture at every turn; a little nearer and it is not',()=>{
    for(const v of [view(),view({aspect:940/1058}),view({aspect:834/730}),view({aspect:390/455}),view({elevation:.3}),view({aspect:2,elevation:-.2})]){
      const reach=turnReach(balls),nearest=nearestWhole(reach,v,{farthest:.01,nearest:100});
      expect(farthestOut(nearest,v),JSON.stringify(v)).toBeLessThanOrEqual(1);
      // Not so careful that it is useless: 15% nearer, some turn has the heart past an edge.
      expect(farthestOut(nearest*1.15,v),JSON.stringify(v)).toBeGreaterThan(1);
    }
  });
  it('a px is kept between the heart and the edge: ZOOM_EDGE_PX on every side',()=>{
    expect(ZOOM_EDGE_PX).toBe(1);
    const reach=turnReach(balls),v=view({widthPx:448,heightPx:448}),nearest=nearestWhole(reach,v,{farthest:.01,nearest:100});
    expect(nearest).toBeLessThan(nearestWhole(reach,view(),{farthest:.01,nearest:100}));
    expect(farthestOut(nearest,v)).toBeLessThanOrEqual(1-2*ZOOM_EDGE_PX/448);
  });
  it('never nearer than ZOOM_NEAREST, never farther than the approved view; with no shape known, or no picture, the approved view',()=>{
    expect(nearestWhole(turnReach([1,0,0,0]),view())).toBe(ZOOM_NEAREST);
    expect(nearestWhole(turnReach([500,0,0,0]),view())).toBe(ZOOM_FARTHEST);
    // A point on the line itself is still a point: far above the eye it is past the top.
    expect(nearestWhole(turnReach([0,300,0,0, 0,-300,0,0]),view())).toBe(ZOOM_FARTHEST);expect(nearestWhole(turnReach([0,0,0,0]),view())).toBe(ZOOM_NEAREST);
    expect(nearestWhole(turnReach([]),view())).toBe(ZOOM_FARTHEST);
    expect(nearestWhole(null,view())).toBe(ZOOM_FARTHEST);
    for(const bad of [view({aspect:0}),view({restMm:Number.NaN}),view({widthPx:2}),view({heightPx:0}),view({halfTan:0})])expect(nearestWhole(turnReach(balls),bad)).toBe(ZOOM_FARTHEST);
  });
  it('the zoom is held to it: the wheel and the fingers stop there, a nearer zoom comes back to it, and it never passes ZOOM_NEAREST',()=>{
    const z=heartZoom();
    expect(z.hold(1.3)).toBe(1);z.wheel({deltaY:-10*WHEEL_PX_PER_DOUBLING});expect(z.value()).toBeCloseTo(1.3,12);expect(z.nearest()).toBeCloseTo(1.3,12);
    z.begin(100);expect(z.move(400)).toBeCloseTo(1.3,12);expect(z.move(100)).toBeCloseTo(1.3,12);expect(z.move(50)).toBeCloseTo(1,12);z.end();
    expect(z.hold(99)).toBe(1);z.wheel({deltaY:-10*WHEEL_PX_PER_DOUBLING});expect(z.value()).toBe(ZOOM_NEAREST);
    // The picture grew smaller under a zoomed heart: the zoom comes back to what is whole there.
    expect(z.hold(1.2)).toBeCloseTo(1.2,12);expect(z.value()).toBeCloseTo(1.2,12);
    expect(z.hold(.5)).toBe(1);expect(z.nearest()).toBe(1);z.wheel({deltaY:-10*WHEEL_PX_PER_DOUBLING});expect(z.value()).toBe(1);
    expect(z.hold(Number.NaN)).toBe(1);expect(z.nearest()).toBe(1);
  });
});
