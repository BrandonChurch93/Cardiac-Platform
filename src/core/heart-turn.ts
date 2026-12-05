import config from '../../config/showcase.json';

/** Throw, coast and settle, and the way back to the front view.
 *
 * kit/02-SUBJECT.md line 50: "A dragged heart follows the hand one to one and keeps its speed when let go, then coasts and settles."
 * Line 73: "Turn the heart by dragging it, throw it, let it coast. Zoom with the wheel or two fingers. Press the reset control or `R`
 * to bring it back." Line 84, reduced motion: "nothing turns by itself".
 *
 * The numbers are row 11 of `motion.interactions` in config/showcase.json ("Rotate with inertia") and the tokens it names:
 * - the coast begins at the hand's speed and ends `ms.coastMax` (900 ms) after the release with no speed left at all (lead,
 *   7:02 PM MT, 4 December 2026: "reaches exactly zero at 900 ms. No dropped speed and no visible stop"). A speed that only
 *   halved every `motion.tokens[F-coast].halfLifeMs` (200 ms) would still have 2^-4.5 of itself, a twenty-third, at 900 ms. So
 *   that floor is taken off and the rest scaled back up to the hand's speed: what halves every 200 ms is the speed above the
 *   floor. The speed is `release * (2^(-ms/200) - 2^-4.5) / (1 - 2^-4.5)`: the hand's speed at 0 ms, falling all the way, 0 at
 *   900 ms. See `coastSpeed` and `coastWay`.
 * - the reset control brings the heart back to the front view in `ms.reset` (500 ms) on `motion.tokens[E-std]`; the key in
 *   `values.resetKey` (R) does it at once ("By key, instant.").
 * - under reduced motion there is no coast: the heart stops where it was let go, and every reset is at once (lead, 6:48 PM MT,
 *   4 December 2026).
 * - a throw has a top speed (`mostThrowSpeed`): a stand-in, THROW_MOST_TURNS, not yet in config.
 * One more number is not in config yet: THROW_SAMPLE_MS, the stretch of the hand's last movement the release speed is taken from. A
 * hand that has been still for that long before letting go throws nothing. The lead moves it to config (7:02 PM MT).
 *
 * This module turns nothing itself. It is told where the hand put the heart and when, and answers where the heart is at a time.
 * Angles are radians of azimuth; times are ms on one clock (the page's: event time stamps and animation callback times). */
const row=config.motion.interactions.find(r=>r.n===11) as unknown as {ms:{coastMax:number;reset:number};values:{resetKey:string};tokens:{coast:string;reset:string}};
const tokens=config.motion.tokens as unknown as Record<string,{halfLifeMs?:number;values?:number[]}>;
export const THROW_SAMPLE_MS=100;
/** STAND-IN (lead, 10:00 PM MT, 4 December 2026): "no throw carries the heart more than one whole turn." The most a coast may carry
 * the heart, in whole turns. Its config key comes in one later config edit; the number is Brandon's at the look sample. The hand's
 * own turning is never limited, only the speed the heart keeps when it is let go. */
export const THROW_MOST_TURNS=1;
export const TURN={halfLifeMs:tokens[row.tokens.coast].halfLifeMs!,coastMaxMs:row.ms.coastMax,resetMs:row.ms.reset,resetKey:row.values.resetKey,
  resetEase:tokens[row.tokens.reset].values as [number,number,number,number]};

/** A CSS cubic-bezier easing: the part of the change done (0 to 1) at a part of the time (0 to 1). */
export function cubicBezier([x1,y1,x2,y2]:readonly number[]){
  const at=(a:number,b:number,s:number)=>3*a*s*(1-s)*(1-s)+3*b*s*s*(1-s)+s*s*s;
  return (part:number)=>{
    if(part<=0)return 0;if(part>=1)return 1;
    let lo=0,hi=1;for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(at(x1,x2,mid)<part)lo=mid;else hi=mid;}
    return at(y1,y2,(lo+hi)/2);
  };
}
/** The same view, as an angle between -PI and PI: a heart thrown round many times goes back the short way. */
export const shortWay=(angle:number)=>{const turn=2*Math.PI,a=angle-turn*Math.round(angle/turn);return Math.abs(a)<1e-12?0:a;};

type Coast={halfLifeMs:number;coastMaxMs:number};
/** The speed of a coast `ms` after a release at `release`: the release speed at 0, less all the way, exactly 0 from `coastMaxMs` on. */
export function coastSpeed(release:number,ms:number,numbers:Coast=TURN):number{
  if(ms>=numbers.coastMaxMs)return 0;
  const floor=2**(-numbers.coastMaxMs/numbers.halfLifeMs);
  return release*(2**(-Math.max(0,ms)/numbers.halfLifeMs)-floor)/(1-floor);
}
/** How far a coast has got `ms` after the release: the sum of `coastSpeed` from the release to then. It stays at its last value from `coastMaxMs` on. */
export function coastWay(release:number,ms:number,numbers:Coast=TURN):number{
  const t=Math.min(Math.max(0,ms),numbers.coastMaxMs),floor=2**(-numbers.coastMaxMs/numbers.halfLifeMs);
  return release*(numbers.halfLifeMs/Math.LN2*(1-2**(-t/numbers.halfLifeMs))-floor*t)/(1-floor);
}

/** The fastest release, in radians a ms, either way: the one whose whole coast is THROW_MOST_TURNS turns. */
export function mostThrowSpeed(numbers:Coast=TURN):number{
  const wayAtOne=coastWay(1,numbers.coastMaxMs,numbers);
  return wayAtOne>0?THROW_MOST_TURNS*2*Math.PI/wayAtOne:Infinity;
}

export function heartTurn(numbers:{halfLifeMs:number;coastMaxMs:number;resetMs:number;resetEase:readonly number[]}=TURN){
  const ease=cubicBezier(numbers.resetEase);
  let hand:{t:number;a:number}[]=[];
  let run:{kind:'coast';t0:number;a0:number;speed:number}|{kind:'reset';t0:number;a0:number}|null=null;
  const coasted=(speed:number,ms:number)=>coastWay(speed,ms,numbers);
  return {
    /** A hand, or a key, took the heart: whatever was moving it stops where it is. */
    grab(){run=null;hand=[];},
    /** The hand put the heart at this angle at this time. */
    track(angle:number,timeMs:number){
      run=null;hand.push({t:timeMs,a:angle});
      // Kept: the movement of the last THROW_SAMPLE_MS, and the one position before it.
      while(hand.length>2&&hand[1].t<timeMs-THROW_SAMPLE_MS)hand.shift();
    },
    /** The speed the heart would be thrown with if let go now, in radians a ms: how far the hand took it in the last THROW_SAMPLE_MS,
     * over that time. Where the heart was at the start of that stretch is read between the two positions either side of it, so the
     * answer does not depend on how many positions the browser reported or when. A hand that took the heart less than
     * THROW_SAMPLE_MS ago is measured from where it took it. */
    speed(angle:number,timeMs:number):number{
      if(!hand.length)return 0;
      const from=timeMs-THROW_SAMPLE_MS,i=hand.findIndex(s=>s.t>=from);
      const before=hand[i-1],after=hand[i];
      const base=i===-1?{t:from,a:hand[hand.length-1].a}:i===0?after:{t:from,a:before.a+(after.a-before.a)*(from-before.t)/(after.t-before.t)};
      return timeMs>base.t?(angle-base.a)/(timeMs-base.t):0;
    },
    /** The hand let go with the heart at this angle. True when a coast begins. Under reduced motion none does. A hand faster than
     * `mostThrowSpeed` throws at that speed: the coast is the same coast, and ends THROW_MOST_TURNS turns on. */
    release(angle:number,timeMs:number,reduced:boolean):boolean{
      const most=mostThrowSpeed(numbers),speed=reduced?0:Math.max(-most,Math.min(most,this.speed(angle,timeMs)));hand=[];
      run=speed===0?null:{kind:'coast',t0:timeMs,a0:angle,speed};
      return run!==null;
    },
    /** Back to the front view from this angle. Returns the angle to show now: 0 when it is at once (the key, or reduced motion),
     * else the same view the short way round, from which `at` goes to 0. */
    reset(angle:number,timeMs:number,atOnce:boolean):number{
      hand=[];const from=shortWay(angle);
      run=atOnce||from===0?null:{kind:'reset',t0:timeMs,a0:from};
      return run?from:0;
    },
    /** True while a coast or a return is still to be shown. */
    moving:()=>run!==null,
    /** Where the heart is at this time. Null when nothing moves it. The last answer of a coast or a return is where it stays. */
    at(timeMs:number):number|null{
      if(!run)return null;
      const ms=Math.max(0,timeMs-run.t0),now=run;
      if(now.kind==='coast'){
        if(ms>=numbers.coastMaxMs)run=null;
        return now.a0+coasted(now.speed,Math.min(ms,numbers.coastMaxMs));
      }
      if(ms>=numbers.resetMs){run=null;return 0;}
      return now.a0*(1-ease(ms/numbers.resetMs));
    }};
}
