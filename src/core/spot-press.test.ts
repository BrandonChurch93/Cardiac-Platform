import {describe,expect,it} from 'vitest';
import {CLICK_AFTER_TURN_MS,PRESS_SLOP_PX,PRESS_SLOP_TOUCH_PX,SPOT_SELECTOR,spotPress} from './spot-press';
import {heartTurn} from './heart-turn';

/** A hold made up for these tests: the heart's angle goes PER_PX radians for each px the hand stands from where it took hold. The
 * scene's own comes from heart-drag.ts (`takeHold`), and is not straight. */
const PER_PX=.008,perPx=(from:{clientX:number})=>(clientX:number)=>(clientX-from.clientX)*PER_PX;
const heart=()=>{const turns:number[]=[];let azimuth=.5;return {turns,hooks:{azimuth:()=>azimuth,turnTo:(a:number)=>{azimuth=a;turns.push(a);}},at:()=>azimuth};};
const at=(clientX:number,clientY=300,more:{pointerId?:number;pointerType?:string;timeStamp?:number}={})=>({pointerId:1,clientX,clientY,pointerType:'mouse',timeStamp:1000,...more});

describe('a press that starts on a dwell spot',()=>{
  it('states its numbers and the spots it means',()=>{
    expect([PRESS_SLOP_PX,PRESS_SLOP_TOUCH_PX,CLICK_AFTER_TURN_MS]).toEqual([6,10,500]);
    expect(SPOT_SELECTOR).toBe('[data-hairline-layer] [data-hairline-spot]');
  });
  it('that does not move turns nothing and its click goes through: the spot is selected',()=>{
    const h=heart(),p=spotPress(h.hooks,perPx);
    p.down(at(200));expect(p.up(at(200,300,{timeStamp:1100}))).toBe(false);
    expect(h.turns).toEqual([]);expect(p.swallows({timeStamp:1101,detail:1})).toBe(false);
  });
  it('that moves less than the slop across is still a press, however far it goes up or down',()=>{
    const h=heart(),p=spotPress(h.hooks,perPx);
    p.down(at(200));
    for(const [x,y] of [[205,300],[196,304],[200,305.9],[203,295],[205.9,100],[194.1,700]])expect(p.move(at(x,y))).toBeNull();
    expect(p.turning()).toBe(false);expect(p.up(at(203,295))).toBe(false);expect(h.turns).toEqual([]);
    expect(p.swallows({timeStamp:1001,detail:1})).toBe(false);
  });
  it('takes hold once, as the press becomes a turn, at the point where the slop was crossed and the height the press began at, and keeps that hold for the turn',()=>{
    const asked:{clientX:number;clientY:number;pointerType?:string}[]=[];let next=PER_PX;
    const h=heart(),p=spotPress(h.hooks,from=>{const rate=next;asked.push({clientX:from.clientX,clientY:from.clientY,pointerType:from.pointerType});return clientX=>(clientX-from.clientX)*rate;});
    p.down(at(200,310));expect(p.move(at(203,320))).toBeNull();expect(asked).toEqual([]);
    expect(p.move(at(206,330))).toBe('began');expect(asked).toEqual([{clientX:200+PRESS_SLOP_PX,clientY:310,pointerType:'mouse'}]);
    // A hold that would be another's while the hand holds the heart is not this turn's.
    next=5*PER_PX;
    expect(p.move(at(256,340))).toBe('turned');expect(h.at()).toBeCloseTo(.5+50*PER_PX,12);expect(asked).toHaveLength(1);
    p.up(at(256));
    // The next press takes hold again: leftward, the crossing lies to the left of the press.
    p.down(at(100,90));expect(p.move(at(80,90))).toBe('began');expect(asked).toHaveLength(2);expect(asked[1]).toMatchObject({clientX:100-PRESS_SLOP_PX,clientY:90});
    expect(h.at()).toBeCloseTo(.5+50*PER_PX-(20-PRESS_SLOP_PX)*5*PER_PX,12);
  });
  it('turns by what the hold says for the hand\'s place, straight or not: the heart is where the hold puts it at every move',()=>{
    // A hold that is no straight line: the turn goes as the square of the px from where the hand took hold.
    const h=heart(),p=spotPress(h.hooks,from=>clientX=>(clientX-from.clientX)**2*PER_PX);
    p.down(at(200));expect(p.move(at(210))).toBe('began');expect(h.at()).toBeCloseTo(.5+(10-PRESS_SLOP_PX)**2*PER_PX,12);
    expect(p.move(at(230))).toBe('turned');expect(h.at()).toBeCloseTo(.5+(30-PRESS_SLOP_PX)**2*PER_PX,12);
    // Back at the crossing the heart is where it was when the hand took hold.
    expect(p.move(at(200+PRESS_SLOP_PX))).toBe('turned');expect(h.at()).toBeCloseTo(.5,12);
  });
  it('that moves the slop or more turns the heart and does not select: the click that follows is the turn\'s',()=>{
    const h=heart(),p=spotPress(h.hooks,perPx);
    p.down(at(200));
    expect(p.move(at(203))).toBeNull();expect(p.move(at(206))).toBe('began');expect(p.turning()).toBe(true);
    // The turn counts from where the slop was crossed: no jump on that move, then one to one with the hand.
    expect(h.turns).toHaveLength(1);expect(h.at()).toBeCloseTo(.5,12);
    expect(p.move(at(256))).toBe('turned');expect(h.at()).toBeCloseTo(.5+50*PER_PX,12);
    expect(p.move(at(156))).toBe('turned');expect(h.at()).toBeCloseTo(.5-50*PER_PX,12);
    expect(p.up(at(156,300,{timeStamp:2000}))).toBe(true);expect(p.turning()).toBe(false);
    // The browser's click on release is cancelled, once.
    expect(p.swallows({timeStamp:2003,detail:1})).toBe(true);expect(p.swallows({timeStamp:2004,detail:1})).toBe(false);
    // Moves after the release turn nothing.
    expect(p.move(at(400))).toBeNull();expect(h.turns).toHaveLength(3);
  });
  it('gives a finger more room than a mouse or a pen',()=>{
    for(const [pointerType,slop] of [['mouse',6],['pen',6],['touch',10]] as const){
      const h=heart(),p=spotPress(h.hooks,perPx);
      p.down(at(100,100,{pointerType}));
      expect(p.move(at(100+slop-.01,100,{pointerType})),pointerType).toBeNull();expect(p.move(at(100+slop,100,{pointerType})),pointerType).toBe('began');
    }
  });
  // Lead, 10:00 PM MT, 4 December 2026: "'turned' must be true." Only movement across turns the heart, so only movement across
  // makes a press a turn.
  it('a slide straight up or down from a spot, however long, is not a turn: nothing begins, nothing turns, no click is waited for',()=>{
    for(const pointerType of ['mouse','pen','touch']){
      const h=heart();let began=0;const p=spotPress({...h.hooks,begin:()=>{began++;}},perPx);
      p.down(at(200,300,{pointerType}));
      for(const y of [320,360,100,900])expect(p.move(at(200,y,{pointerType})),pointerType).toBeNull();
      expect([began,h.turns,p.turning()],pointerType).toEqual([0,[],false]);
      expect(p.up(at(200,900,{pointerType,timeStamp:1100})),pointerType).toBe(false);expect(p.swallows({timeStamp:1101,detail:1})).toBe(false);
    }
  });
  it('a slide up that then goes across becomes a turn where it crosses the slop across, and turns by what lies past it',()=>{
    const h=heart(),p=spotPress(h.hooks,perPx);
    p.down(at(200,300));expect(p.move(at(203,200))).toBeNull();expect(p.move(at(230,180))).toBe('began');
    expect(h.at()).toBeCloseTo(.5+(30-6)*PER_PX,12);expect(p.up(at(230,180))).toBe(true);
  });
  it('never cancels a click from the keyboard, a late click, or a click after the browser took the gesture away',()=>{
    const h=heart(),p=spotPress(h.hooks,perPx);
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
    const h=heart(),p=spotPress(h.hooks,perPx);
    p.down(at(200));expect(p.move(at(300,300,{pointerId:2}))).toBeNull();expect(p.up(at(300,300,{pointerId:2}))).toBe(false);
    expect(p.move(at(210))).toBe('began');expect(h.turns).toHaveLength(1);
  });
  it('turns the heart on the move that crosses the slop, by what lies past the crossing: a flick heard as one move turns',()=>{
    for(const [pointerType,slop] of [['mouse',6],['touch',10]] as const){
      const h=heart(),began:number[]=[],p=spotPress({...h.hooks,begin:since=>{began.push(since,h.at());}},perPx);
      p.down(at(200,300,{pointerType,timeStamp:1000}));
      expect(p.move(at(320,300,{pointerType,timeStamp:1040})),pointerType).toBe('began');
      // 120 px in one move: the slop is not counted, the other px are.
      expect(h.at(),pointerType).toBeCloseTo(.5+(120-slop)*PER_PX,12);
      // The caller is told first, with the heart still where it was and the time of the press.
      expect(began).toEqual([1000,.5]);
      expect(p.move(at(330,300,{pointerType,timeStamp:1050}))).toBe('turned');expect(h.at()).toBeCloseTo(.5+(130-slop)*PER_PX,12);
      expect(p.up(at(330,300,{pointerType,timeStamp:1060}))).toBe(true);
    }
  });
  it('counts a slanted crossing from where it left the slop across, and leftward as leftward',()=>{
    const h=heart(),p=spotPress(h.hooks,perPx);
    // 30 across and 40 down: the slop of 6 is left at 6 across, whatever the way down.
    p.down(at(200,300));expect(p.move(at(230,340))).toBe('began');expect(h.at()).toBeCloseTo(.5+(30-6)*PER_PX,12);
    // 5 across and 40 down is 40 from the press point and still a press: 5 is under the slop across.
    const f=heart(),r=spotPress(f.hooks,perPx);
    r.down(at(200,300));expect(r.move(at(205,340))).toBeNull();expect(f.turns).toEqual([]);
    const g=heart(),q=spotPress(g.hooks,perPx);
    q.down(at(200,300));expect(q.move(at(140,300))).toBe('began');expect(g.at()).toBeCloseTo(.5-(60-6)*PER_PX,12);
  });
  it('tells the caller the time of the last move inside the slop, not of the press, when the hand rested first',()=>{
    const h=heart(),began:number[]=[],p=spotPress({...h.hooks,begin:since=>{began.push(since);}},perPx);
    p.down(at(200,300,{timeStamp:1000}));expect(p.move(at(202,300,{timeStamp:1900}))).toBeNull();
    expect(p.move(at(260,300,{timeStamp:1930}))).toBe('began');expect(began).toEqual([1900]);
  });
  it('stops waiting for the turn\'s click at the next press anywhere: a tap on another control after a finger\'s turn is heard',()=>{
    const h=heart(),p=spotPress(h.hooks,perPx);
    p.down(at(200,300,{pointerType:'touch'}));p.move(at(260,300,{pointerType:'touch'}));
    expect(p.up(at(260,300,{pointerType:'touch',timeStamp:2000}))).toBe(true);
    // A finger's turn sends no click. 158 ms later the finger taps another control: press, release, click.
    p.pressed();expect(p.swallows({timeStamp:2158,detail:1})).toBe(false);
    // Without a press between, the click is still the turn's.
    p.down(at(200));p.move(at(260));p.up(at(260,300,{timeStamp:3000}));
    expect(p.swallows({timeStamp:3158,detail:1})).toBe(true);
  });
  it('after a mouse turn cancels the release\'s own click, and a click on the same spot 200 ms later selects',()=>{
    const h=heart(),p=spotPress(h.hooks,perPx);
    p.down(at(200));p.move(at(260));expect(p.up(at(260,300,{timeStamp:3000}))).toBe(true);
    expect(p.swallows({timeStamp:3002,detail:1})).toBe(true);
    // The same spot again: a press, no move, a release, a click.
    p.pressed();p.down(at(200,300,{timeStamp:3200}));expect(p.up(at(200,300,{timeStamp:3260}))).toBe(false);
    expect(p.swallows({timeStamp:3261,detail:1})).toBe(false);
  });
  it('a flick heard as one move is thrown: down, one move of 120 px, up inside 60 ms, wired as the runtime wires it',()=>{
    for(const [pointerType,slop] of [['touch',10],['mouse',6]] as const){
      const turn=heartTurn();let azimuth=0,time=0;
      const p=spotPress({azimuth:()=>azimuth,begin:since=>{turn.grab();turn.track(azimuth,since);},turnTo:a=>{azimuth=a;turn.track(a,time);}},perPx);
      p.down(at(200,300,{pointerType,timeStamp:1000}));
      time=1030;expect(p.move(at(320,300,{pointerType,timeStamp:1030}))).toBe('began');
      expect(p.up(at(320,300,{pointerType,timeStamp:1050}))).toBe(true);
      // The hand's speed: the px past the slop over the time from the press to the release.
      expect(turn.speed(azimuth,1050),pointerType).toBeCloseTo((120-slop)*PER_PX/50,12);
      expect(turn.release(azimuth,1050,false)).toBe(true);expect(turn.moving()).toBe(true);
      expect(turn.at(1250)!).toBeGreaterThan(azimuth);
      // Under reduced motion the heart turns by the hand and nothing coasts.
      const still=heartTurn();still.grab();still.track(0,1000);still.track(azimuth,1030);expect(still.release(azimuth,1050,true)).toBe(false);
    }
  });
  it('a hand that rested on the spot and then moved once throws nothing if it let go late',()=>{
    const turn=heartTurn();let azimuth=0,time=0;
    const p=spotPress({azimuth:()=>azimuth,begin:since=>{turn.grab();turn.track(azimuth,since);},turnTo:a=>{azimuth=a;turn.track(a,time);}},perPx);
    p.down(at(200,300,{timeStamp:1000}));time=1030;p.move(at(320,300,{timeStamp:1030}));
    expect(p.up(at(320,300,{timeStamp:1400}))).toBe(true);expect(turn.release(azimuth,1400,false)).toBe(false);
  });
  it('a press given up before it turned turns nothing afterwards, and waits for no click',()=>{
    let azimuth=0;const turned:number[]=[];
    const p=spotPress({azimuth:()=>azimuth,turnTo:a=>{azimuth=a;turned.push(a);}},perPx);
    p.down(at(200,300,{timeStamp:1000}));expect(p.drop()).toBe(true);
    expect(p.move(at(300,300,{timeStamp:1020}))).toBeNull();expect(turned).toEqual([]);
    expect(p.up(at(300,300,{timeStamp:1040}))).toBe(false);expect(p.swallows({timeStamp:1045,detail:1})).toBe(false);
    // Nothing to give up twice, or with no press at all.
    expect(p.drop()).toBe(false);
  });
  it('a turn already begun is not given up: it goes on, and its release is still the turn\'s',()=>{
    let azimuth=0;
    const p=spotPress({azimuth:()=>azimuth,turnTo:a=>{azimuth=a;}},perPx);
    p.down(at(200,300,{timeStamp:1000}));expect(p.move(at(260,300,{timeStamp:1020}))).toBe('began');
    expect(p.drop()).toBe(false);expect(p.turning()).toBe(true);
    const before=azimuth;expect(p.move(at(300,300,{timeStamp:1040}))).toBe('turned');expect(azimuth).toBeGreaterThan(before);
    expect(p.up(at(300,300,{timeStamp:1060}))).toBe(true);
  });
  it('a press the heart is taken from is over, turned or not: nothing turns for it again, its lift is not a turn\'s, no click is waited for',()=>{
    let azimuth=0;
    const p=spotPress({azimuth:()=>azimuth,turnTo:a=>{azimuth=a;}},perPx);
    p.down(at(200,300,{timeStamp:1000}));expect(p.move(at(260,300,{timeStamp:1020}))).toBe('began');
    const turned=azimuth;p.stop();expect(p.turning()).toBe(false);
    expect(p.move(at(400,300,{timeStamp:1040}))).toBeNull();expect(azimuth).toBe(turned);
    expect(p.up(at(400,300,{timeStamp:1060}))).toBe(false);expect(p.swallows({timeStamp:1065,detail:1})).toBe(false);
    // Before it turned, and with no press at all.
    p.down(at(200,300,{timeStamp:2000}));p.stop();expect(p.move(at(300,300,{timeStamp:2020}))).toBeNull();expect(azimuth).toBe(turned);p.stop();
  });
});
