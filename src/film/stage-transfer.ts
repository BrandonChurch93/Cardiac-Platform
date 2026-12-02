import {config} from '../app/routes';
import grid from '../../cut/DEFAULT-GRID.json';
import {filmState} from './timeline';
import type {Rect} from './stage-layout';

const contact=grid.landmarks.landing,shot=filmState(contact),first=shot.first,release=filmState(first).cue.out;
if(shot.shot!=='F-05'||shot.out-1!==contact||filmState(release).cue.index!==1)throw Error('Recheck F-05 edit');
export const transferFrames=Object.freeze({first,release,contact});
const row=config.motion.interactions.find(r=>r.n===22)!;
if(row.tokens.flight!=='E-std'||row.tokens.settle!=='S-hero')throw Error('Recheck transfer motion tokens');
const {lift,flight,settle}=row.ms,total=lift!+flight!+settle!;
const [x1,y1,x2,y2]=config.motion.tokens['E-std'].values;
const cubic=(t:number,a:number,b:number)=>3*(1-t)**2*t*a+3*(1-t)*t*t*b+t**3;
function ease(u:number){
  if(u<=0||u>=1)return u;
  let lo=0,hi=1;for(let i=0;i<42;i++){const m=(lo+hi)/2;if(cubic(m,x1,x2)<u)lo=m;else hi=m;}
  return cubic((lo+hi)/2,y1,y2);
}
const spring=config.motion.tokens['S-hero'],d=spring.damping/(2*spring.mass),w=Math.sqrt(spring.stiffness/spring.mass-d*d);
const response=(t:number)=>1-Math.exp(-d*t)*(Math.cos(w*t)+d/w*Math.sin(w*t));
/** The grid fixes the longer editorial interval. Retime row 22's 150:650:300
 * proportions into it. No imagined floor depth or physical contact point. */
export function transferProgress(frame:number){
  if(!Number.isFinite(frame)||frame<first||frame>contact)throw RangeError('Outside F-05');
  if(frame<=release)return 0;if(frame===contact)return 1;
  const u=(frame-release)/(contact-release),settleAt=(lift!+flight!)/total;
  if(u<=settleAt)return ease(u); // one moving path, no stop at lift-off
  const v=(u-settleAt)/(1-settleAt),blend=v*v*(3-2*v);
  const springTime=response(v*settle!/1000)/response(settle!/1000);
  // Start the spring warp at zero weight and zero weight slope, preserving the
  // incoming flight velocity. E-std supplies the zero terminal velocity.
  return ease(settleAt+(1-settleAt)*(v+blend*(springTime-v)));
}
/** Absolute CSS-pixel similarity: contain the current projected exterior at
 * source, interpolate its centre & log scale, reach identity once at contact. */
export function transferAt(frame:number,emblem:Rect,exterior:Rect){
  if([emblem,exterior].some(r=>![r.x,r.y,r.w,r.h].every(Number.isFinite)||r.w<=0||r.h<=0))throw Error('Missing projected extent');
  // The actual CSS emblem is a ring. Fit the bounding diagonal inside the
  // smaller inner diameter; fitting only the width could cross its corners.
  const p=transferProgress(frame),s=(Math.min(emblem.w,emblem.h)/Math.hypot(exterior.w,exterior.h))**(1-p);
  const x=exterior.x+exterior.w/2,y=exterior.y+exterior.h/2;
  const cx=x+(1-p)*(emblem.x+emblem.w/2-x),cy=y+(1-p)*(emblem.y+emblem.h/2-y);
  const ms=(frame-release)/(contact-release)*total;
  const phase=frame<release?'selected':frame===contact?'contact':ms<lift!?'lift':ms<lift!+flight!?'flight':'settle';
  return {phase,progress:p,scale:s,tx:cx-x*s,ty:cy-y*s};
}
