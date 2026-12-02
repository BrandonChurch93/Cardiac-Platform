import {config} from '../app/routes';
import {filmState} from './timeline';

// Keep the public integer getter/build unchanged. Take the initial phase and
// actual rate changes from its cue table, not a second list of cut positions.
const initial=filmState(0),runs=[{first:0,weightedFrames:0,rate:initial.heart.beatRate}];
for(let f=initial.cue.out;f<initial.bodyFrames;){
  const s=filmState(f),prev=runs[runs.length-1];
  if(s.heart.beatRate!==prev.rate)runs.push({first:f,
    weightedFrames:prev.weightedFrames+(f-prev.first)*prev.rate,rate:s.heart.beatRate});
  f=s.cue.out;
}
export function filmBeatCycles(f:number){
  if(!Number.isFinite(f)||f<0)throw RangeError('Invalid film beat frame');
  const r=runs.findLast(r=>r.first<=f)!;
  return initial.heart.phaseCycles+(r.weightedFrames+(f-r.first)*r.rate)/(60*config.film.fps);
}
