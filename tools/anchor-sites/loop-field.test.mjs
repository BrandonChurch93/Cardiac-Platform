// One turn of each loop as a field over the whole wall (src/engine/loop-field.mjs), held to the engine.
//
// The rule (the lead's "B"): one way, as the engine's own search goes. The walk through the channel and the
// walk back through the tissue outside the channels both run to their end. A cell of the loop's channel is
// timed by the first walk; every other cell by the second, after the first has come out. Each cell is shown
// at its time less whole periods. The cells of the other two channels stay dark.
//
// This test lives here, not in src/engine, so that src/engine gains one file only.
//
// Fails when
//   - a loop here is not the engine's loop (its number, its period, its entry),
//   - a cell on the engine's own loop is not shown at the engine's own time,
//   - the field differs from the two walks done again here by a plain search with no heap
//     (so the file is not held to the engine's search, nor to itself),
//   - a shown time is outside one period, or does not add back up to the walk's time,
//   - two lit neighbours are shown further apart, counted round the period, than one step of the walk,
//   - a cell of another channel is lit, a dead or cut cell is lit, or an alive cell outside the channels is dark,
//   - the worker, the client or the engine's entry file names this file.
import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import config from '../../config/showcase.json';
import spec from '../../src/engine/wall.json';
import placed from '../../src/core/placed-cells.json';
import {makeGrid} from '../../src/engine/grid.mjs';
import {caseId,engine,fixturePaths,space} from '../../src/engine/index.mjs';
import {loopFields} from '../../src/engine/loop-field.mjs';

const [nx,ny,nz]=spec.size,plane=nx*ny,n=plane*nz;
const raw=(l,i)=>l.ticks[i]<0?-1:l.ticks[i]+l.periods[i]*l.durationTicks;
/** A walk from one cell over the cells a rule allows. The engine's steps (six neighbours, whole ticks), by a plain search. */
function walk(g,source,allowed){
  const dist=new Int32Array(g.n).fill(-1);
  if(!g.tissue[source]||!allowed(source))return dist;
  dist[source]=0;let front=[source];
  while(front.length){
    const next=[];
    for(const v of front){
      const t=dist[v],x=v%g.nx,y=Math.floor(v/g.nx)%g.ny;
      const relax=(w,axis)=>{if(!g.tissue[w]||!allowed(w))return;const nt=t+g.edgeTicks[axis][g.tissue[v]][g.tissue[w]];
        if(dist[w]===-1||nt<dist[w]){dist[w]=nt;next.push(w);}};
      if(x>0)relax(v-1,0);if(x+1<g.nx)relax(v+1,0);if(y>0)relax(v-g.nx,0);if(y+1<g.ny)relax(v+g.nx,0);
      if(v>=g.plane)relax(v-g.plane,1);if(v+g.plane<g.n)relax(v+g.plane,1);
    }
    front=next;
  }
  return dist;
}
// "cut off": one short line across the only way from the pacing sites to loop 3's entry. The loop's own path is whole.
const plans={baseline:[],v1:fixturePaths('v1'),v2:fixturePaths('v2'),'cut off':[[[30,19],[30,21]]]};

describe('the loops are the engine\'s loops',()=>{
  for(const [name,paths] of Object.entries(plans))it(name+': the same loops, periods and entries',()=>{
    const e=engine(caseId,paths),f=loopFields(caseId,paths);
    expect(f.loops.map(l=>[l.id,l.name,l.channel,l.entry,l.durationTicks,l.ms])).toEqual(e.loops.map(l=>[l.id,l.name,l.channel,l.entry,l.durationTicks,l.ms]));
    expect([f.version,f.caseId,f.space,f.tickMs,f.dimensions]).toEqual([1,caseId,space,spec.tickMs,spec.size]);
  });
  it('baseline has three, the first stored plan one, the second none',()=>{
    expect(loopFields(caseId).loops.map(l=>l.id)).toEqual([1,2,3]);
    expect(loopFields(caseId,plans.v1).loops.map(l=>l.id)).toEqual([2]);
    expect(loopFields(caseId,plans.v2).loops).toEqual([]);
  });
  it('a loop no pacing site reaches is not given, as in the engine\'s result',()=>{
    expect(engine(caseId,plans['cut off']).loops.map(l=>l.id)).toEqual([1,2]);
    expect(loopFields(caseId,plans['cut off']).loops.map(l=>l.id)).toEqual([1,2]);
  });
  it('a cell on the engine\'s own loop is shown at the engine\'s own time',()=>{
    for(const paths of [plans.baseline,plans.v1]){
      const e=engine(caseId,paths),f=loopFields(caseId,paths);
      for(const [k,l] of f.loops.entries()){
        const own=e.loops[k];
        own.cells.forEach((cell,j)=>{
          if(j)expect(raw(l,cell),'step '+j).toBe(own.ticks[j]);
          expect(l.ticks[cell],'step '+j).toBe(own.ticks[j]%own.durationTicks);
        });
        // The turn begins and ends at the entry: shown at 0, one whole period on.
        expect(l.ticks[l.entry]).toBe(0);expect(l.periods[l.entry]).toBe(1);
        expect(raw(l,l.exit)).toBe(l.throughTicks);
        expect(own.ticks[own.cells.indexOf(l.exit)]).toBe(l.throughTicks);
      }
    }
  });
});

describe('the field is the two walks, each run to its end',()=>{
  for(const [name,paths] of Object.entries(plans))it(name+': the same as the two walks done again by a plain search',()=>{
    const g=makeGrid(config,spec,paths),f=loopFields(caseId,paths);
    for(const l of f.loops){
      const c=g.circuits.find(c=>c.ordinal===l.id);
      const first=walk(g,c.left,i=>g.channel[i]===l.id||i%plane===c.left||i%plane===c.right);
      const second=walk(g,c.right,i=>g.channel[i]===0);
      expect(first[c.right]).toBe(l.throughTicks);
      expect(first[c.right]+second[c.left]).toBe(l.durationTicks);
      const want=new Int32Array(n).fill(-1);
      for(let i=0;i<n;i++)want[i]=g.channel[i]===l.id?first[i]:second[i]<0?-1:first[c.right]+second[i];
      expect(Int32Array.from({length:n},(_,i)=>raw(l,i))).toEqual(want);
    }
  });
  it('it goes one way: on the way back no cell is sooner than the exit',()=>{
    const g=makeGrid(config,spec,[]);
    for(const l of loopFields(caseId).loops)for(let i=0;i<n;i++)
      if(g.channel[i]===0&&l.ticks[i]>=0)expect(raw(l,i)).toBeGreaterThanOrEqual(l.throughTicks);
  });
});

describe('each cell is shown at its time less whole periods',()=>{
  it('a shown time lies inside one period and adds back up',()=>{
    for(const l of loopFields(caseId).loops){
      expect(l.ticks).toBeInstanceOf(Int32Array);expect(l.ticks).toHaveLength(n);expect(l.periods).toHaveLength(n);
      let most=0;
      for(let i=0;i<n;i++){
        if(l.ticks[i]<0){expect(l.ticks[i]).toBe(-1);expect(l.periods[i]).toBe(0);continue;}
        expect(l.ticks[i]).toBeLessThan(l.durationTicks);
        most=Math.max(most,l.periods[i]);
      }
      expect(most).toBeGreaterThanOrEqual(1);
      expect(most).toBe(l.wholePeriodsMost);
    }
  });
  it('the cells of the loop\'s own channel are all within the first period',()=>{
    const g=makeGrid(config,spec,[]);
    for(const l of loopFields(caseId).loops)for(let i=0;i<n;i++)if(g.channel[i]===l.id&&l.ticks[i]>=0)expect(l.periods[i]).toBe(0);
  });
});

describe('the shown times run round the period with no jump',()=>{
  for(const [name,paths] of Object.entries(plans))it(name+': two lit neighbours are never further apart, counted round the period, than one step',()=>{
    const g=makeGrid(config,spec,paths);
    for(const l of loopFields(caseId,paths).loops){
      const T=l.durationTicks;let pairs=0,wraps=0;
      const pair=(a,b,axis)=>{
        if(l.ticks[a]<0||l.ticks[b]<0)return;
        const d=Math.abs(l.ticks[a]-l.ticks[b]),round=Math.min(d,T-d);pairs++;if(round!==d)wraps++;
        expect(round,'cells '+a+' and '+b).toBeLessThanOrEqual(g.edgeTicks[axis][g.tissue[a]][g.tissue[b]]);
      };
      for(let i=0;i<n;i++){const x=i%nx,y=Math.floor(i/nx)%ny;
        if(x+1<nx)pair(i,i+1,0);if(y+1<ny)pair(i,i+nx,0);if(i+plane<n)pair(i,i+plane,1);}
      expect(pairs).toBeGreaterThan(10000);
      // The turn's end falls on a few pairs only: there the shown time goes from the period's end to 0.
      expect(wraps).toBeGreaterThan(0);expect(wraps).toBeLessThan(20);
    }
  });
  it('baseline, as surveyed: most of the wall is lit after the turn has come round, a whole period taken off',()=>{
    const off=l=>{const by=[];for(let i=0;i<n;i++)if(l.ticks[i]>=0)by[l.periods[i]]=(by[l.periods[i]]||0)+1;return by;};
    const f=loopFields(caseId);
    expect(f.loops.map(off)).toEqual([[1113,4959,15],[540,4971,36],[399,5025]]);
    expect(f.loops.map(l=>l.reached)).toEqual([6087,5547,5424]);
    expect(f.loops.map(l=>l.wholePeriodsMost)).toEqual([2,2,1]);
  });
});

describe('what is lit and what is dark',()=>{
  for(const [name,paths] of Object.entries(plans))it(name+': the other channels are dark; dead and cut cells are dark; the rest is lit',()=>{
    const g=makeGrid(config,spec,paths);
    for(const l of loopFields(caseId,paths).loops){
      let lit=0;
      for(let i=0;i<n;i++){
        const on=l.ticks[i]>=0;lit+=on;
        if(!g.tissue[i]||g.blocked[i%plane])expect(on,'dead or cut cell '+i).toBe(false);
        else if(g.channel[i]!==0&&g.channel[i]!==l.id)expect(on,'cell '+i+' of channel '+g.channel[i]).toBe(false);
      }
      expect(lit).toBe(l.reached);
    }
  });
  it('baseline: every alive cell outside the channels is lit, and every cell of the loop\'s own channel',()=>{
    const g=makeGrid(config,spec,[]);
    for(const l of loopFields(caseId).loops)for(let i=0;i<n;i++)
      if(g.tissue[i]&&(g.channel[i]===0||g.channel[i]===l.id))expect(l.ticks[i]>=0,'cell '+i).toBe(true);
  });
  it('baseline, as surveyed: of the 1,001 alive cells with a place, 790, 610 and 569 are lit',()=>{
    const g=makeGrid(config,spec,[]),f=loopFields(caseId);
    const count=l=>{let alive=0,lit=0;for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
      if(placed.rows[v][u]==='.'||!g.tissue[u+nx*v])continue;alive++;if(l.ticks[u+nx*v]>=0)lit++;}return [alive,lit];};
    expect(f.loops.map(count)).toEqual([[1001,790],[1001,610],[1001,569]]);
    expect(f.loops.map(l=>(l.durationTicks*f.tickMs).toFixed(3))).toEqual(['410.000','364.998','452.002']);
  });
});

describe('the file stands alone',()=>{
  it('is the same every time',()=>{
    const a=loopFields(caseId),b=loopFields(caseId);
    expect(a.loops.map(l=>[...l.ticks])).toEqual(b.loops.map(l=>[...l.ticks]));
  });
  it('refuses any case but the built-in one, and lines off the wall',()=>{
    expect(()=>loopFields('other')).toThrow(RangeError);
    expect(()=>loopFields(caseId,[[[0,0],[999,0]]])).toThrow(RangeError);
  });
  it('is not named by the worker, the client or the engine\'s entry file',()=>{
    for(const name of ['worker.mjs','client.mjs','index.mjs','grid.mjs','geometry.mjs'])
      expect(readFileSync(new URL('../../src/engine/'+name,import.meta.url),'utf8')).not.toContain('loop-field');
  });
});
