// One turn of each loop as a field over the whole wall.
//
// The engine's loop is a closed path of cells (index.mjs). This file gives every cell a time on that turn,
// by the same search and the same two walks, each run to its end instead of stopping at its goal:
//   - the walk through the loop's own channel, from the entry gate (the cells of that channel and the two gates);
//   - the walk back through the tissue outside the channels, from the exit gate, begun when the first comes out.
// A cell of the loop's channel is timed by the first walk; every other cell by the second. It goes one way,
// as the search does. Each cell is shown at its time less whole periods: `ticks` is that time, `periods` the
// whole periods taken off. The walk's own time is `ticks[i] + periods[i]*durationTicks`.
// The entry gate ends the turn: its walk's time is one whole period, shown at 0.
// The cells of the other two channels are not reached by either walk and stay dark (-1).
//
// A loop here is a loop by the engine's own rule (both walks arrive, and the turn is longer than the recovery
// time) that some pacing site reaches. The field is not a model of cellular excitation, of block or of collision.
//
// No existing engine file is changed and this file is not used by the worker.
import config from '../../config/showcase.json' with {type:'json'};
import spec from './wall.json' with {type:'json'};
import {checkedPaths} from './geometry.mjs';
import {makeGrid,arrival} from './grid.mjs';
import {caseId,space,pacingSites} from './index.mjs';

const demo=config.cases.wren;

/**
 * The loops of the built-in case under the visitor's lines (`paths`, as `engine` takes them), each with its field.
 * `ticks[u + nx*(v + ny*layer)]`: the cell's time on the turn, less whole periods, in ticks of `tickMs`; -1 where dark.
 */
export function loopFields(id,paths=[]) {
  if(id!==caseId)throw new RangeError('Only the built-in showcase case is supported');
  const g=makeGrid(config,spec,checkedPaths(paths,spec.size)),loops=[];
  const sites=pacingSites();
  for(const c of g.circuits){
    const {left,right,ordinal}=c;
    const through=arrival(g,left,v=>g.channel[v]===ordinal || v%g.plane===left || v%g.plane===right);
    if(through[right]===-1)continue;
    const back=arrival(g,right,v=>g.channel[v]===0);
    if(back[left]===-1)continue;
    const throughTicks=through[right],durationTicks=throughTicks+back[left];
    if(durationTicks*spec.tickMs<=spec.recoveryMs)continue;
    // As in the engine's result: a loop no pacing site reaches is not reported. The steps cost the same both
    // ways, so a site reaches the entry exactly when the entry reaches the site: one walk, not one a site.
    const fromEntry=arrival(g,left);
    if(!sites.some(s=>fromEntry[g.id(s.u,s.v,s.layer)]>=0))continue;
    const ticks=new Int32Array(g.n).fill(-1),periods=new Uint16Array(g.n);
    let reached=0,wholePeriodsMost=0;
    for(let i=0;i<g.n;i++){
      const t=g.channel[i]===ordinal ? through[i] : back[i]===-1 ? -1 : throughTicks+back[i];
      if(t<0)continue;
      const whole=Math.floor(t/durationTicks);
      ticks[i]=t-whole*durationTicks;periods[i]=whole;reached++;
      if(whole>wholePeriodsMost)wholePeriodsMost=whole;
    }
    loops.push({id:ordinal,channel:c.name,name:demo.twinTest.loops[ordinal-1].name,entry:left,exit:right,
      throughTicks,durationTicks,ms:Math.round(durationTicks*spec.tickMs),reached,wholePeriodsMost,ticks,periods});
  }
  return {version:1,caseId:id,space,tickMs:spec.tickMs,dimensions:spec.size.slice(),loops};
}
