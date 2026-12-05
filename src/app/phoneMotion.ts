import {config} from './routes';
// Every time and curve the phone layout moves by, from config motion. No move is
// timed by hand (motion.rules).
type Spring={mass:number,stiffness:number,damping:number};
type Row={n:number,ms:Record<string,number>,tokens:Record<string,string>};
const row=(n:number)=>(config.motion.interactions as unknown as Row[]).find(r=>r.n===n)!;
const tokens=config.motion.tokens as unknown as Record<string,{type:string,values?:number[],halfLifeMs?:number}&Partial<Spring>>;
const bezier=(name:string)=>'cubic-bezier('+tokens[name].values!.join(',')+')';

// A spring's path from 0 to 1 as a CSS linear() curve. The spring counts as
// settled when the change left is under a tenth of a percent (motion.rules); the
// curve covers the time up to that moment, so scaling it to a row's time keeps
// the spring's shape.
export const settledWithin=0.001;
export function springPath({mass,stiffness,damping}:Spring,points:number):number[]{
  const w0=Math.sqrt(stiffness/mass),zeta=damping/(2*Math.sqrt(stiffness*mass));
  const at=(t:number)=>{
    if(zeta<1){const wd=w0*Math.sqrt(1-zeta*zeta);return 1-Math.exp(-zeta*w0*t)*(Math.cos(wd*t)+zeta*w0/wd*Math.sin(wd*t))}
    if(zeta===1)return 1-Math.exp(-w0*t)*(1+w0*t);
    const root=Math.sqrt(zeta*zeta-1),a=w0*(zeta-root),b=w0*(zeta+root);
    return 1-(b*Math.exp(-a*t)-a*Math.exp(-b*t))/(b-a);
  };
  // The slowest term's envelope gives the moment the spring is settled.
  const rate=zeta<1?zeta*w0:w0*(zeta-Math.sqrt(Math.max(0,zeta*zeta-1)));
  const scale=zeta<1?1/Math.sqrt(1-zeta*zeta):zeta===1?1:(zeta+Math.sqrt(zeta*zeta-1))/(2*Math.sqrt(zeta*zeta-1));
  const end=Math.log(scale/settledWithin)/rate;
  return Array.from({length:points+1},(_,i)=>i===points?1:at(end*i/points));
}
const linear=(path:number[])=>'linear('+path.map(v=>+v.toFixed(4)).join(',')+')';
// How many straight pieces the curve is drawn with. Not a time and not a size.
const pieces=32;
const spring=(name:string)=>linear(springPath(tokens[name] as Spring,pieces));

// Row 1, "Panel opens": the handle pressed, the sheet rises. Row 2, "Panel
// closes": pressed again, it goes back the way it came, faster. Row 7, "Panel
// drag and dock": let go after a drag, it settles on a position. By key, instant
// (motion.rules). With reduced motion, travel becomes a fade (row 43).
export const sheetMotion={
  rise:{ms:row(1).ms.open,easing:spring(row(1).tokens.move)},
  lower:{ms:row(2).ms.close,easing:bezier(row(2).tokens.move)},
  settle:{ms:row(7).ms.settle,easing:spring(row(7).tokens.settle)},
  coastHalfLifeMs:tokens[row(11).tokens.coast].halfLifeMs!,
  fadeMs:config.motion.reduced.fadeMs,
};
// Row 20, "Play or pause"; row 18, "Scrubber drag"; rows 5 and 6, hover and press.
export const beatMotion={playMs:row(20).ms.ease,playEasing:bezier(row(20).tokens.ease)};
// Is motion reduced: the one shared read (the system setting or the product's own switch).
export {reducedMotion} from '../core/reduced-motion';
