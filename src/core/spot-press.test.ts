import {describe,expect,it} from 'vitest';
import {CLICK_AFTER_TURN_MS,PRESS_SLOP_PX,PRESS_SLOP_TOUCH_PX,SPOT_SELECTOR,spotPress} from './spot-press';

const heart=()=>{const turns:number[]=[];let azimuth=.5;return {turns,hooks:{azimuth:()=>azimuth,turnTo:(a:number)=>{azimuth=a;turns.push(a);}},at:()=>azimuth};};
const at=(clientX:number,clientY=300,more:{pointerId?:number;pointerType?:string;timeStamp?:number}={})=>({pointerId:1,clientX,clientY,pointerType:'mouse',timeStamp:1000,...more});

describe('a press that starts on a dwell spot',()=>{
  it('states its numbers and the spots it means',()=>{
    expect([PRESS_SLOP_PX,PRESS_SLOP_TOUCH_PX,CLICK_AFTER_TURN_MS]).toEqual([6,10,500]);
    expect(SPOT_SELECTOR).toBe('[data-hairline-layer] [data-hairline-spot]');
  });
  it('that does not move turns nothing and its click goes through: the spot is selected',()=>{
    const h=heart(),p=spotPress(h.hooks,.008);
    p.down(at(200));expect(p.up(at(200,300,{timeStamp:1100}))).toBe(false);
    expect(h.turns).toEqual([]);expect(p.swallows({timeStamp:1101,detail:1})).toBe(false);
  });
  it('that moves less than the slop is still a press, in any direction',()=>{
    const h=heart(),p=spotPress(h.hooks,.008);
    p.down(at(200));
    for(const [x,y] of [[205,300],[196,304],[200,305.9],[203,295]])expect(p.move(at(x,y))).toBeNull();
    expect(p.turning()).toBe(false);expect(p.up(at(203,295))).toBe(false);expect(h.turns).toEqual([]);
    expect(p.swallows({timeStamp:1001,detail:1})).toBe(false);
  });
  it('that moves the slop or more turns the heart and does not select: the click that follows is the turn\'s',()=>{
    const h=heart(),p=spotPress(h.hooks,.008);
    p.down(at(200));
    expect(p.move(at(203))).toBeNull();expect(p.move(at(206))).toBe('began');expect(p.turning()).toBe(true);
    // The turn counts from where the slop was crossed: no jump on that move, then one to one with the hand.
    expect(h.turns).toEqual([]);
    expect(p.move(at(256))).toBe('turned');expect(h.at()).toBeCloseTo(.5+50*.008,12);
    expect(p.move(at(156))).toBe('turned');expect(h.at()).toBeCloseTo(.5-50*.008,12);
    expect(p.up(at(156,300,{timeStamp:2000}))).toBe(true);expect(p.turning()).toBe(false);
    // The browser's click on release is cancelled, once.
    expect(p.swallows({timeStamp:2003,detail:1})).toBe(true);expect(p.swallows({timeStamp:2004,detail:1})).toBe(false);
    // Moves after the release turn nothing.
    expect(p.move(at(400))).toBeNull();expect(h.turns).toHaveLength(2);
  });
  it('gives a finger more room than a mouse or a pen',()=>{
    for(const [pointerType,slop] of [['mouse',6],['pen',6],['touch',10]] as const){
      const h=heart(),p=spotPress(h.hooks,.008);
      p.down(at(100,100,{pointerType}));
      expect(p.move(at(100+slop-.01,100,{pointerType})),pointerType).toBeNull();expect(p.move(at(100+slop,100,{pointerType})),pointerType).toBe('began');
    }
  });
  it('a drag straight up or down from a spot is a drag too, and turns nothing sideways',()=>{
    const h=heart(),p=spotPress(h.hooks,.008);
    p.down(at(200,300));expect(p.move(at(200,320))).toBe('began');expect(p.move(at(200,360))).toBe('turned');
    expect(h.at()).toBeCloseTo(.5,12);expect(p.up(at(200,360))).toBe(true);
  });
  it('never cancels a click from the keyboard, a late click, or a click after the browser took the gesture away',()=>{
    const h=heart(),p=spotPress(h.hooks,.008);
    p.down(at(200));p.move(at(220));p.up(at(220,300,{timeStamp:3000}));
    expect(p.swallows({timeStamp:3001,detail:0})).toBe(false);
    expect(p.swallows({timeStamp:3000+CLICK_AFTER_TURN_MS+1,detail:1})).toBe(false);
    p.down(at(200));p.move(at(220));expect(p.up(at(220,300,{timeStamp:5000}),true)).toBe(true);
    expect(p.swallows({timeStamp:5001,detail:1})).toBe(false);
    // And a new press forgets an old turn.
    p.down(at(200));p.move(at(220));p.up(at(220,300,{timeStamp:6000}));p.down(at(300,300,{timeStamp:6100}));
    expect(p.swallows({timeStamp:6101,detail:1})).toBe(false);
  });
  it('follows only the pointer that pressed',()=>{
    const h=heart(),p=spotPress(h.hooks,.008);
    p.down(at(200));expect(p.move(at(300,300,{pointerId:2}))).toBeNull();expect(p.up(at(300,300,{pointerId:2}))).toBe(false);
    expect(p.move(at(210))).toBe('began');expect(h.turns).toEqual([]);
  });
});
