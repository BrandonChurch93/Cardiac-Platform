import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {THROW_MOST_TURNS,THROW_SAMPLE_MS,TURN,coastSpeed,coastWay,cubicBezier,heartTurn,mostThrowSpeed,shortWay} from './heart-turn';

/** A hand that turns the heart at a steady speed (radians a ms), a position every `every` ms, from time 1000 for `forMs`. */
function drag(turn:ReturnType<typeof heartTurn>,speed:number,forMs=200,every=10){
  let angle=0,t=1000;turn.grab();turn.track(angle,t);
  for(let ms=every;ms<=forMs;ms+=every){t=1000+ms;angle=speed*ms;turn.track(angle,t);}
  return {angle,t};
}

/** The whole way of a coast, written out here from the rule: the sum, over 900 ms, of a speed that starts at the release speed and whose
 * part above the floor 2^-4.5 halves every 200 ms. */
const wholeWay=(release:number)=>{const floor=2**-4.5;return release*(200/Math.LN2*(1-floor)-floor*900)/(1-floor);};

describe('throw, coast and settle',()=>{
  it('takes its numbers from row 11 of motion.interactions and the tokens it names; one number is its own',()=>{
    expect(TURN).toEqual({halfLifeMs:200,coastMaxMs:900,resetMs:500,resetKey:'R',resetEase:[.2,0,0,1]});
    const row=config.motion.interactions.find(r=>r.n===11)!;
    expect(row.name).toBe('Rotate with inertia');expect(config.motion.tokens['F-coast'].halfLifeMs).toBe(TURN.halfLifeMs);
    expect(THROW_SAMPLE_MS).toBe(100);
  });
  it('keeps its speed when let go: the first moments of the coast go on at the hand\'s speed',()=>{
    const turn=heartTurn(),{angle,t}=drag(turn,.004);
    expect(turn.release(angle,t,false)).toBe(true);expect(turn.moving()).toBe(true);
    expect(turn.at(t)).toBeCloseTo(angle,12);
    // One ms on: the hand's speed, less the little the friction has taken (under half a percent in a ms).
    expect((turn.at(t+1)!-angle)/.004).toBeGreaterThan(.995);expect((turn.at(t+1)!-angle)/.004).toBeLessThan(1);
  });
  it('begins at the hand\'s speed, loses speed all the way, and has none left at 900 ms: no dropped speed, no visible stop',()=>{
    const turn=heartTurn(),{angle,t}=drag(turn,.004);turn.release(angle,t,false);
    const speedAt=(ms:number)=>(turn.at(t+ms+.001)!-turn.at(t+ms)!)/.001;
    expect(speedAt(0)).toBeCloseTo(.004,6);
    let before=speedAt(0);for(let ms=10;ms<900;ms+=10){const now=speedAt(ms);expect(now).toBeLessThan(before);expect(now).toBeGreaterThan(0);before=now;}
    // The last ms before the end: under a five-thousandth of the release speed, and falling to nothing.
    expect(speedAt(899)/.004).toBeLessThan(.0002);expect(speedAt(899.99)/.004).toBeLessThan(.000003);
    expect(coastSpeed(.004,0)).toBe(.004);expect(coastSpeed(.004,900)).toBe(0);expect(coastSpeed(.004,5000)).toBe(0);
  });
  it('what halves every 200 ms is the speed above the floor a plain half-life would leave at 900 ms',()=>{
    const floor=2**-4.5,turn=heartTurn(),{angle,t}=drag(turn,.004);turn.release(angle,t,false);
    const speedAt=(ms:number)=>(turn.at(t+ms+.001)!-turn.at(t+ms)!)/.001;
    for(const ms of [0,200,400,600,800]){
      expect(speedAt(ms)).toBeCloseTo(.004*(2**(-ms/200)-floor)/(1-floor),6);expect(coastSpeed(.004,ms)).toBeCloseTo(.004*(2**(-ms/200)-floor)/(1-floor),15);}
    // Beside the plain half-life: the same at the release, never faster, never more than the floor's share slower.
    for(let ms=0;ms<=900;ms+=50){const plain=.004*2**(-ms/200),d=plain-coastSpeed(.004,ms);expect(d).toBeGreaterThanOrEqual(0);expect(d).toBeLessThanOrEqual(.004*floor+1e-15);}
    expect(floor).toBeLessThan(.045);
  });
  it('ends 900 ms after the release and stays where it ended',()=>{
    const turn=heartTurn(),{angle,t}=drag(turn,.004);turn.release(angle,t,false);
    const end=angle+wholeWay(.004);
    expect(turn.at(t+899)).toBeLessThan(end);expect(end-turn.at(t+899)!).toBeLessThan(1e-6);expect(turn.moving()).toBe(true);
    expect(turn.at(t+900)).toBeCloseTo(end,12);expect(turn.moving()).toBe(false);expect(turn.at(t+901)).toBeNull();
    expect(coastWay(.004,900)).toBeCloseTo(wholeWay(.004),15);expect(coastWay(.004,60000)).toBe(coastWay(.004,900));expect(coastWay(.004,0)).toBe(0);
    // The whole way of a throw: 0.856 of what a plain half-life with no end at all would have gone, 247 ms at the release speed.
    expect(wholeWay(.004)/(.004*200/Math.LN2)).toBeCloseTo(.8558,4);expect(wholeWay(.004)/.004).toBeCloseTo(246.925,3);
  });
  it('a late look still lands on the end: time off screen or a slow frame loses nothing',()=>{
    const turn=heartTurn(),{angle,t}=drag(turn,-.003);turn.release(angle,t,false);
    expect(turn.at(t+60000)).toBeCloseTo(angle+wholeWay(-.003),12);expect(turn.moving()).toBe(false);
  });
  it('goes the way the hand went, either way round',()=>{
    for(const speed of [.002,-.002]){const turn=heartTurn(),{angle,t}=drag(turn,speed);turn.release(angle,t,false);expect(Math.sign(turn.at(t+300)!-angle)).toBe(Math.sign(speed));}
  });
  it('a hand that stopped before letting go throws nothing; one that slowed throws at the slower speed',()=>{
    const still=heartTurn(),a=drag(still,.004);
    expect(still.release(a.angle,a.t+THROW_SAMPLE_MS+1,false)).toBe(false);expect(still.moving()).toBe(false);expect(still.at(a.t+200)).toBeNull();
    // Fast for 200 ms, then the last 100 ms at a tenth of that speed.
    const slowed=heartTurn(),b=drag(slowed,.004);let angle=b.angle,t=b.t;
    for(let i=0;i<10;i++){t+=10;angle+=.0004*10;slowed.track(angle,t);}
    expect(slowed.speed(angle,t)).toBeCloseTo(.0004,9);
    // A press let go with no move at all throws nothing.
    const press=heartTurn();press.grab();expect(press.release(0,5000,false)).toBe(false);
  });
  it('a pause in the hand inside the last 100 ms counts: the speed is taken up to the moment of letting go',()=>{
    const turn=heartTurn(),{angle,t}=drag(turn,.004);
    // Let go 50 ms after the last move: 50 ms of movement at .004, then 50 ms of none, in the last 100 ms.
    expect(turn.speed(angle,t+50)).toBeCloseTo(.002,9);
  });
  it('on a slow machine, where the hand is heard only now and then, the speed is read between the positions heard',()=>{
    const turn=heartTurn();turn.grab();turn.track(0,1000);turn.track(.6,1250);turn.track(1.2,1500);
    // The last 100 ms before letting go at 1510: 90 ms at the hand's .6 in 250 ms, then 10 ms of none.
    expect(turn.speed(1.2,1510)).toBeCloseTo(.6/250*90/100,12);
    // But not when the last of them is older than the 100 ms: the hand was still.
    expect(turn.speed(1.2,1601)).toBe(0);
  });
  it('the same movement gives the same throw however the browser grouped its reports',()=>{
    // 120 px in 90 ms at a steady speed, let go 10 ms later. Measured in the browser, 4 December 2026: the page heard it as one
    // move, or as two (100 px at 75 ms, 120 px at 90.1 ms), and once the press was 100.1 ms before the release.
    const px=.008,speeds=[[[0,0],[120,90]],[[0,0],[100,75],[120,90]],[[0,0],[20,15],[40,30],[60,45],[80,60],[100,75],[120,90]]].map(heard=>{
      const turn=heartTurn();turn.grab();for(const [x,ms] of heard)turn.track(x*px,5000+ms);return turn.speed(120*px,5100);});
    for(const speed of speeds)expect(speed).toBeCloseTo(120*px/100,12);
    const late=heartTurn();late.grab();late.track(0,5000);late.track(100*px,5075);late.track(120*px,5090.1);
    expect(late.speed(120*px,5100.1)/(120*px/100)).toBeGreaterThan(.998);expect(late.speed(120*px,5100.1)/(120*px/100)).toBeLessThan(1);
    // A press held still and then flicked: only the last 100 ms count, read from where the heart was when they began.
    const flick=heartTurn();flick.grab();flick.track(0,1000);flick.track(0,2000);flick.track(.3,2050);
    expect(flick.speed(.3,2050)).toBeCloseTo(.3/100,12);
    // Taken less than 100 ms ago: measured from where it was taken.
    const quick=heartTurn();quick.grab();quick.track(0,1000);quick.track(.2,1040);expect(quick.speed(.2,1040)).toBeCloseTo(.2/40,12);
  });
  it('under reduced motion there is no coast: the heart stops where it was let go',()=>{
    const turn=heartTurn(),{angle,t}=drag(turn,.004);
    expect(turn.release(angle,t,true)).toBe(false);expect(turn.moving()).toBe(false);expect(turn.at(t+100)).toBeNull();
  });
  it('a new press, or a move of the hand, stops a coast where it is',()=>{
    const turn=heartTurn(),{angle,t}=drag(turn,.004);turn.release(angle,t,false);
    const there=turn.at(t+150)!;turn.grab();expect(turn.moving()).toBe(false);expect(turn.at(t+200)).toBeNull();expect(there).toBeGreaterThan(angle);
    const again=heartTurn(),b=drag(again,.004);again.release(b.angle,b.t,false);again.track(2,b.t+100);expect(again.moving()).toBe(false);
  });
  it('holds no more of the hand than the last 100 ms and one position before it',()=>{
    const turn=heartTurn();turn.grab();
    for(let i=0;i<10000;i++)turn.track(i*.001,1000+i);
    // Seen from outside: the speed is that of the last 100 ms only.
    turn.track(10,11000);for(let i=1;i<=20;i++)turn.track(10+i*.01,11000+i*5);
    expect(turn.speed(10.2,11100)).toBeCloseTo(.2/100,9);
  });
});

/** Lead, 10:00 PM MT, 4 December 2026: "A top speed for a throw: yes, a clamp in src/core/heart-turn.ts. Stand-in: no throw carries
 * the heart more than one whole turn. A named constant in your file marked stand-in". */
describe('the most a throw carries the heart',()=>{
  const whole=2*Math.PI;
  it('is a stand-in named in one place: one whole turn',()=>{
    expect(THROW_MOST_TURNS).toBe(1);
    // The release speed whose whole coast is that far, from the coast's own rule.
    expect(coastWay(mostThrowSpeed(),TURN.coastMaxMs)).toBeCloseTo(whole,12);expect(wholeWay(mostThrowSpeed())).toBeCloseTo(whole,12);
  });
  it('no throw carries the heart more than one whole turn, however fast the hand, either way round',()=>{
    for(const speed of [.03,.05,.5,5,-.03,-5]){
      const turn=heartTurn(),a=drag(turn,speed,60,10);
      expect(turn.release(a.angle,a.t,false),String(speed)).toBe(true);
      const end=turn.at(a.t+TURN.coastMaxMs)!;
      expect(end-a.angle,String(speed)).toBeCloseTo(Math.sign(speed)*whole,10);
      expect(turn.moving()).toBe(false);
    }
  });
  it('a limited throw is still a coast of the same kind: it begins at the limit\'s speed, loses speed all the way, and ends at 900 ms',()=>{
    const turn=heartTurn(),a=drag(turn,.5,60,10);turn.release(a.angle,a.t,false);
    const most=mostThrowSpeed();
    expect(turn.at(a.t+1)!-a.angle).toBeCloseTo(coastWay(most,1),12);
    let before=a.angle,step=Infinity;
    for(let ms=50;ms<=850;ms+=50){const now=heartTurn();const b=drag(now,.5,60,10);now.release(b.angle,b.t,false);const at=now.at(b.t+ms)!;expect(at-before).toBeGreaterThan(0);expect(at-before).toBeLessThan(step);step=at-before;before=at;}
  });
  it('a throw that would carry it less is not changed, up to the limit itself',()=>{
    for(const speed of [.0005,.004,.02,mostThrowSpeed()*.999,-.004]){
      const turn=heartTurn(),a=drag(turn,speed,200,10);turn.release(a.angle,a.t,false);
      expect(turn.at(a.t+TURN.coastMaxMs)!-a.angle,String(speed)).toBeCloseTo(coastWay(speed,TURN.coastMaxMs),10);
    }
  });
  it('the hand itself is not limited: a drag turns the heart as far and as fast as the hand goes',()=>{
    const turn=heartTurn(),a=drag(turn,5,200,10);expect(a.angle).toBe(1000);expect(turn.speed(a.angle,a.t)).toBeCloseTo(5,12);
  });
  it('takes its limit from the numbers it is given: a longer coast has a lower top speed for the same one turn',()=>{
    const long={...TURN,coastMaxMs:1800};
    expect(coastWay(mostThrowSpeed(long),1800,long)).toBeCloseTo(whole,12);expect(mostThrowSpeed(long)).toBeLessThan(mostThrowSpeed());
    const turn=heartTurn(long),a=drag(turn,5,60,10);turn.release(a.angle,a.t,false);expect(turn.at(a.t+1800)!-a.angle).toBeCloseTo(whole,10);
  });
});

describe('the way back to the front view',()=>{
  it('by the reset control: 500 ms on the standard curve, ending exactly at the front',()=>{
    const turn=heartTurn(),ease=cubicBezier([.2,0,0,1]);
    expect(turn.reset(1.2,3000,false)).toBeCloseTo(1.2,12);expect(turn.moving()).toBe(true);
    expect(turn.at(3000)).toBeCloseTo(1.2,12);expect(turn.at(3125)).toBeCloseTo(1.2*(1-ease(.25)),12);expect(turn.at(3250)).toBeCloseTo(1.2*(1-ease(.5)),12);
    // It never passes the front and never turns back: every step is nearer.
    let before=1.2;for(let ms=10;ms<500;ms+=10){const a=turn.at(3000+ms)!;expect(a).toBeLessThanOrEqual(before);expect(a).toBeGreaterThanOrEqual(0);before=a;}
    expect(turn.at(3500)).toBe(0);expect(turn.moving()).toBe(false);expect(turn.at(3501)).toBeNull();
  });
  it('by the key, or under reduced motion: at once',()=>{
    const turn=heartTurn();expect(turn.reset(1.2,3000,true)).toBe(0);expect(turn.moving()).toBe(false);expect(turn.at(3001)).toBeNull();
  });
  it('goes the short way round after many turns, and does nothing when already at the front',()=>{
    const turn=heartTurn();
    expect(turn.reset(4*Math.PI+.3,0,false)).toBeCloseTo(.3,9);expect(turn.reset(-2*Math.PI-.3,0,false)).toBeCloseTo(-.3,9);
    expect(turn.reset(Math.PI+.1,0,false)).toBeCloseTo(-Math.PI+.1,9);
    expect(turn.reset(0,0,false)).toBe(0);expect(turn.moving()).toBe(false);expect(turn.reset(6*Math.PI,0,false)).toBe(0);expect(turn.moving()).toBe(false);
    expect(shortWay(2*Math.PI)).toBe(0);expect(shortWay(-.5)).toBe(-.5);
  });
  it('stops a coast, and a press stops a return',()=>{
    const turn=heartTurn();turn.grab();turn.track(0,1000);turn.track(.4,1050);turn.release(.4,1050,false);
    const from=turn.reset(turn.at(1100)!,1100,false);expect(turn.at(1100)).toBeCloseTo(from,12);
    turn.grab();expect(turn.at(1200)).toBeNull();
  });
  it('the curve is the CSS cubic-bezier: ends at its ends, and (0.2, 0, 0, 1) is past half way by a quarter of the time',()=>{
    const ease=cubicBezier([.2,0,0,1]);
    expect(ease(0)).toBe(0);expect(ease(1)).toBe(1);expect(ease(-1)).toBe(0);expect(ease(2)).toBe(1);
    for(let p=.01,last=0;p<1;p+=.01){const v=ease(p);expect(v).toBeGreaterThanOrEqual(last);last=v;}
    expect(ease(.25)).toBeGreaterThan(.5);
    const linear=cubicBezier([.25,.25,.75,.75]);for(const p of [.1,.37,.5,.9])expect(linear(p)).toBeCloseTo(p,9);
  });
});
