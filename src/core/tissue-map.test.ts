import {describe,expect,it} from 'vitest';
import {inspectWall,caseId} from '../engine/index.mjs';
import {CHANNELS,FIELDS,FIELD_MAX_MM,FIELD_MIN_MM,tissueMap,toByte,toMm,type Wall,type WallCell} from './tissue-map';

/** The engine's byte for dead tissue, as the engine's own grid writes it (src/engine: tissue 0). Read from the wall below, not assumed:
 * the test that uses it first shows that the engine's wall holds such cells and that no channel cell is one. */
const DEAD=0,HEALTHY=1;
const dead=(c:WallCell)=>c.tissue===DEAD;
const real=()=>inspectWall(caseId) as unknown as Wall;
/** A small wall of one layer from rows of text: `.` healthy, `#` dead, a digit a channel's cell. */
function wall(rows:string[]):Wall{
  const w=rows[0].length,h=rows.length,tissue=new Uint8Array(w*h),channel=new Uint8Array(w*h);
  rows.forEach((row,v)=>[...row].forEach((ch,u)=>{const i=v*w+u;if(ch==='#')tissue[i]=DEAD;else if(ch==='.')tissue[i]=HEALTHY;else{tissue[i]=3+Number(ch);channel[i]=Number(ch);}}));
  return {dimensions:[w,h,1],tissue,channel};
}

describe('the tissue map',()=>{
  it('is as large as the engine\'s wall and keeps four fields a cell',()=>{
    const w=real(),m=tissueMap(w,dead);
    expect([m.width,m.height]).toEqual([w.dimensions[0],w.dimensions[1]]);expect(FIELDS).toBe(1+CHANNELS);expect(m.data.length).toBe(m.width*m.height*FIELDS);
  });
  it('on the engine\'s wall: no healthy cell is of any layer, every dead cell is scar, and each channel\'s cells are the engine\'s',()=>{
    const w=real(),[nx,ny,nz]=w.dimensions,outer=(nz-1)*nx*ny,m=tissueMap(w,dead);
    const seen={dead:0,healthy:0,channel:new Array(CHANNELS+1).fill(0)};
    for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
      const tissue=w.tissue[outer+v*nx+u],channel=w.channel[outer+v*nx+u],of=[0,1,2,3].map(f=>m.member(f,u,v));
      if(tissue===HEALTHY){seen.healthy++;expect(of,`healthy cell ${u},${v}`).toEqual([false,false,false,false]);
        for(let f=0;f<FIELDS;f++){expect(m.data[(v*nx+u)*FIELDS+f]).toBe(toByte(FIELD_MIN_MM));expect(m.depthMm(f,u,v)).toBe(FIELD_MIN_MM);}}
      if(tissue===DEAD){seen.dead++;expect(channel,`a dead cell in a channel at ${u},${v}`).toBe(0);expect(of).toEqual([true,false,false,false]);}
      if(channel){seen.channel[channel]++;expect(of).toEqual([false,channel===1,channel===2,channel===3]);}
      else expect(of.slice(1)).toEqual([false,false,false]);
      // A cell is of one layer at most, and a cell of a layer is at least half a cell inside it.
      expect(of.filter(Boolean).length).toBeLessThanOrEqual(1);
      of.forEach((is,f)=>{if(is)expect(m.depthMm(f,u,v)).toBeGreaterThanOrEqual(-FIELD_MIN_MM-1e-9);});
    }
    // The engine's wall holds all of these: the test above is not empty.
    expect(seen.dead).toBeGreaterThan(0);expect(seen.healthy).toBeGreaterThan(0);for(let c=1;c<=CHANNELS;c++)expect(seen.channel[c],'channel '+c).toBeGreaterThan(0);
  });
  it('what counts as scar is the caller\'s rule, not the map\'s',()=>{
    const w=wall(['..##','.1##']);
    expect(tissueMap(w,dead).member(0,2,0)).toBe(true);expect(tissueMap(w,()=>false).member(0,2,0)).toBe(false);
    const only=tissueMap(w,c=>c.u===3&&c.tissue===DEAD);expect(only.member(0,2,0)).toBe(false);expect(only.member(0,3,0)).toBe(true);
    // A channel's cell is the channel's, whatever the rule says.
    const all=tissueMap(w,()=>true);expect(all.member(0,1,1)).toBe(false);expect(all.member(1,1,1)).toBe(true);expect(all.member(0,0,0)).toBe(true);
  });
  it('a field says how far inside the layer a cell is, less half a cell, and minus half a cell outside it',()=>{
    const m=tissueMap(wall(['.........','.#######.','.#######.','.#######.','.#######.','.#######.','.........']),dead);
    expect(m.depthMm(0,0,0)).toBe(FIELD_MIN_MM);expect(m.depthMm(0,4,0)).toBe(FIELD_MIN_MM);
    const step=(FIELD_MAX_MM-FIELD_MIN_MM)/255;
    expect(m.depthMm(0,1,3)).toBeCloseTo(.5,1);expect(Math.abs(m.depthMm(0,1,3)-.5)).toBeLessThanOrEqual(step/2+1e-12);
    expect(Math.abs(m.depthMm(0,2,3)-1.5)).toBeLessThanOrEqual(step/2+1e-12);expect(Math.abs(m.depthMm(0,4,3)-2.5)).toBeLessThanOrEqual(step/2+1e-12);
    // Between a cell of the layer on its edge and its neighbour outside, the field passes nought half way: on the cell's own edge.
    expect((m.depthMm(0,1,3)+m.depthMm(0,0,3))/2).toBeCloseTo(0,1);
    // Never more than the most a field can say, and a layer that reaches the chart's edge ends there.
    const wide=tissueMap(wall(Array.from({length:30},()=>'#'.repeat(30))),dead);
    expect(wide.depthMm(0,15,15)).toBe(FIELD_MAX_MM);expect(Math.abs(wide.depthMm(0,0,15)-.5)).toBeLessThanOrEqual(step/2+1e-12);
  });
  it('stores a depth in a byte and reads it back to within half a step',()=>{
    for(const mm of [FIELD_MIN_MM,0,.5,1,2.25,FIELD_MAX_MM])expect(Math.abs(toMm(toByte(mm))-mm)).toBeLessThanOrEqual((FIELD_MAX_MM-FIELD_MIN_MM)/255/2+1e-12);
    expect(toByte(-9)).toBe(0);expect(toByte(99)).toBe(255);
    // A cell of a layer is told from a cell outside it by its byte alone.
    expect(toByte(-FIELD_MIN_MM)).toBeGreaterThan(toByte(0));expect(toByte(0)).toBeGreaterThan(toByte(FIELD_MIN_MM));
  });
  it('answers nothing outside the chart',()=>{
    const m=tissueMap(wall(['##','##']),dead);
    expect(m.member(0,-1,0)).toBe(false);expect(m.member(0,2,0)).toBe(false);expect(m.member(0,.5,0)).toBe(false);expect(m.depthMm(0,0,2)).toBe(FIELD_MIN_MM);
  });
});
