import config from '../../config/showcase.json';
import {BEAT_LENGTH_MS} from '../core/beat-length';
import {beatSignals,type BeatConfig} from '../world/heart/visitor-beat';

// The one trace of the bottom line, for the wave screen's transport and for the beat line of
// every other screen. It is a schematic lead, not a medical trace and not a case result: the
// shapes of its three waves are drawn, but their places on the axis are read from the heart's
// own beat (world/heart/beat.ts), the one the scene draws the heart with, so the trace and the
// heart keep one beat. Nothing here is typed in to match a picture.
//   the small wave (P) begins where the upper chambers begin to squeeze;
//   the sharp spike (QRS) begins where the lower chambers begin to squeeze;
//   the slow wave (T) ends where the lower chambers have let go.
export type BeatMarks={lengthMs:number,upperOnMs:number,lowerOnMs:number,lowerOffMs:number};

/** Where the heart's own beat puts its events, read from the beat's signals a millisecond at a time. */
export function beatMarks(beat:BeatConfig=config.heart.beat as BeatConfig,lengthMs:number=60000/beat.restBpm):BeatMarks{
  const steps=Math.ceil(lengthMs),at=(i:number)=>beatSignals(((i%steps+steps)%steps)/1000,beat);
  const still=1e-9;let upperOnMs=0,lowerOnMs=0,lowerOffMs=0;
  for(let i=0;i<steps;i++){
    const now=at(i),next=at(i+1);
    if(now.atrial<=still&&next.atrial>still)upperOnMs=i;
    if(now.vent<=still&&next.vent>still)lowerOnMs=i;
    if(now.vent>still&&next.vent<=still)lowerOffMs=(i+1)%steps;
  }
  return {lengthMs,upperOnMs,lowerOnMs,lowerOffMs};
}

// The drawn shapes: each wave a bell, its height a share of the spike's and its width in ms.
// These are the schematic's own, as a lead of a resting heart is usually drawn.
const shape={p:{height:.16,widthMs:24},q:{height:-.12,widthMs:2.2,afterMs:7},r:{height:1,widthMs:2.8,afterMs:14},s:{height:-.24,widthMs:2.4,afterMs:21},t:{height:.3,widthShare:.09}};
// A bell is taken as begun, and as over, this many widths from its middle.
const reach=2.4;

/** The lead's height at a time in the beat, the spike's top being 1 and the resting line 0. It wraps on the beat's length. */
export function leadAt(ms:number,m:BeatMarks=marks):number{
  const bell=(middle:number,width:number,height:number)=>{
    let d=((ms-middle)%m.lengthMs+m.lengthMs)%m.lengthMs;if(d>m.lengthMs/2)d-=m.lengthMs;
    return height*Math.exp(-.5*(d/width)**2);
  };
  const squeeze=((m.lowerOffMs-m.lowerOnMs)%m.lengthMs+m.lengthMs)%m.lengthMs,tWidth=shape.t.widthShare*squeeze;
  return bell(m.upperOnMs+reach*shape.p.widthMs,shape.p.widthMs,shape.p.height)
    +bell(m.lowerOnMs+shape.q.afterMs,shape.q.widthMs,shape.q.height)
    +bell(m.lowerOnMs+shape.r.afterMs,shape.r.widthMs,shape.r.height)
    +bell(m.lowerOnMs+shape.s.afterMs,shape.s.widthMs,shape.s.height)
    +bell(m.lowerOnMs+squeeze-reach*tWidth,tWidth,shape.t.height);
}

// The picture the path is drawn in: the same box both lines have always given their trace.
export const traceBox={width:1000,height:56,restY:44,spikeY:3};
const y=(v:number)=>traceBox.restY-v*(traceBox.restY-traceBox.spikeY);
/** The whole beat as one path: a point every third millisecond, and every half millisecond through the spike. */
export function tracePath(m:BeatMarks=marks):string{
  const points:string[]=[],spikeEnd=shape.s.afterMs+reach*shape.s.widthMs;
  const inSpike=(ms:number)=>{let d=((ms-m.lowerOnMs)%m.lengthMs+m.lengthMs)%m.lengthMs;if(d>m.lengthMs/2)d-=m.lengthMs;return d>-3&&d<spikeEnd+3};
  for(let ms=0;ms<m.lengthMs;ms+=inSpike(ms)?.5:3)points.push((ms/m.lengthMs*traceBox.width).toFixed(2)+' '+y(leadAt(ms,m)).toFixed(1));
  points.push(traceBox.width+' '+y(leadAt(m.lengthMs,m)).toFixed(1));
  return 'M'+points.join(' L');
}

export const marks=beatMarks(config.heart.beat as BeatConfig,BEAT_LENGTH_MS);
export const leadTrace=tracePath(marks);

// The axis's tick marks: one every hundred milliseconds of the beat's own length. The step is the
// scale's, like a ruler's; where the ticks fall on the line follows from the length.
export const tickStepMs=100;
export const tickShare=(lengthMs:number)=>tickStepMs/lengthMs;
