import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {inspectWall,caseId} from '../engine/index.mjs';
import {BYTE,CHANNELS,FIELDS,FIELD_MAX_MM,FIELD_MIN_MM,tissueMap,toByte,toMm,type Wall} from './tissue-map';

/** The engine's bytes for dead and healthy tissue, as its grid writes them (src/engine/grid.mjs). The tests that use them first
 * show that the engine's wall holds such cells. */
const DEAD=0,HEALTHY=1;
const real=()=>inspectWall(caseId) as unknown as Wall;
const radius=config.look.layers.scar.edgeMm;
/** A base for tests: every dead cell of a wall's outside layer. The product's base is data that comes from elsewhere. */
const deadBase=(w:Wall)=>{const [nx,ny,nz]=w.dimensions,outer=(nz-1)*nx*ny;return Uint8Array.from({length:nx*ny},(_,i)=>w.tissue[outer+i]===DEAD?1:0);};
/** A small wall of one layer from rows of text: `.` healthy, `#` dead, a digit a channel's cell. */
function wall(rows:string[]):Wall{
  const w=rows[0].length,h=rows.length,tissue=new Uint8Array(w*h),channel=new Uint8Array(w*h);
  rows.forEach((row,v)=>[...row].forEach((ch,u)=>{const i=v*w+u;if(ch==='#')tissue[i]=DEAD;else if(ch==='.')tissue[i]=HEALTHY;else{tissue[i]=3+Number(ch);channel[i]=Number(ch);}}));
  return {dimensions:[w,h,1],tissue,channel};
}
/** The share rule, worked again here by itself: of the chart's cells whose middles are within `r` of a cell's middle, the part that are scar. */
function shareOf(base:ArrayLike<number>,nx:number,ny:number,u:number,v:number,r:number){
  let counted=0,scar=0;
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if((x-u)*(x-u)+(y-v)*(y-v)<=r*r){counted++;if(base[y*nx+x])scar++;}
  return scar/counted;
}

describe('the tissue map',()=>{
  it('is as large as the engine\'s wall and keeps four fields a cell',()=>{
    const w=real(),m=tissueMap(w,deadBase(w),radius);
    expect([m.width,m.height]).toEqual([w.dimensions[0],w.dimensions[1]]);expect(FIELDS).toBe(1+CHANNELS);expect(m.data.length).toBe(m.width*m.height*FIELDS);
  });
  it('the scar\'s strength at every cell of the engine\'s wall is the share of scar cells in the disc round it',()=>{
    const w=real(),[nx,ny]=w.dimensions,base=deadBase(w),m=tissueMap(w,base,radius);
    const wrong:string[]=[];let full=0,none=0,between=0;
    for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
      const want=shareOf(base,nx,ny,u,v,radius),got=m.share(u,v);
      if(Math.abs(got-want)>.5/BYTE+1e-12)wrong.push(`${u},${v}: ${got} for ${want}`);
      if(want===1)full++;else if(want===0)none++;else between++;
    }
    expect(wrong).toEqual([]);
    // The engine's wall has all three: the comparison above is not empty.
    expect(full).toBeGreaterThan(0);expect(none).toBeGreaterThan(0);expect(between).toBeGreaterThan(0);
  });
  it('which cells are scar is the caller\'s data, not the map\'s: another base gives another scar on the same wall',()=>{
    const w=real(),[nx,ny]=w.dimensions,none=tissueMap(w,new Uint8Array(nx*ny),radius);
    for(let i=0;i<nx*ny;i++)expect(none.data[i*FIELDS]).toBe(0);
    const one=new Uint8Array(nx*ny);one[10*nx+10]=1;const m=tissueMap(w,one,radius);
    expect(m.member(0,10,10)).toBe(true);expect(m.member(0,11,10)).toBe(false);
    expect(m.share(10,10)).toBeCloseTo(shareOf(one,nx,ny,10,10,radius),2);expect(m.share(10,10)).toBeGreaterThan(0);
    expect(m.share(10+Math.floor(radius),10)).toBeGreaterThan(0);expect(m.share(10+Math.floor(radius)+1,10)).toBe(0);
    // The channels are the engine's whatever the base says.
    expect([...tissueMap(w,deadBase(w),radius).data].filter((_,i)=>i%FIELDS>0)).toEqual([...none.data].filter((_,i)=>i%FIELDS>0));
    expect(()=>tissueMap(w,new Uint8Array(3),radius)).toThrow();
  });
  it('the one rule makes every edge: a wide gap stays clear down its middle, a path one cell wide only dims the scar, and cells past the chart\'s edge are not counted',()=>{
    const rows=Array.from({length:21},(_,v)=>'#'.repeat(9)+(v===10?'.':'#')+'#'.repeat(9)+'.'.repeat(9)+'#'.repeat(9));
    const w=wall(rows),m=tissueMap(w,deadBase(w),3);
    // Deep in the scar: whole. In the chart's corner too: the cells that are not there are not counted.
    expect(m.share(4,4)).toBe(1);expect(m.share(0,0)).toBe(1);expect(m.share(36,20)).toBe(1);
    // One healthy cell in the scar: the scar is only dimmed there, by one cell of the disc's 29.
    expect(m.share(9,10)).toBeCloseTo(28/29,2);
    // A gap nine cells wide: clear down its middle, part scar at its edge, and the scar itself thins toward the gap.
    expect(m.share(23,10)).toBe(0);expect(m.share(19,10)).toBeGreaterThan(0);expect(m.share(19,10)).toBeLessThan(.5);
    expect(m.share(18,10)).toBeGreaterThan(.5);expect(m.share(18,10)).toBeLessThan(1);
    let last=1;for(let u=14;u<=23;u++){expect(m.share(u,10)).toBeLessThanOrEqual(last);last=m.share(u,10);}
    // A disc of no width is the cell itself.
    const sharp=tissueMap(w,deadBase(w),0);expect(sharp.share(18,10)).toBe(1);expect(sharp.share(19,10)).toBe(0);
  });
  it('on the engine\'s wall each channel\'s cells are the engine\'s, and no other cell is of a channel',()=>{
    const w=real(),[nx,ny,nz]=w.dimensions,outer=(nz-1)*nx*ny,m=tissueMap(w,deadBase(w),radius),seen=new Array(CHANNELS+1).fill(0),wrong:string[]=[];
    for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
      const channel=w.channel[outer+v*nx+u];seen[channel]++;
      for(let k=1;k<=CHANNELS;k++){
        if(m.member(k,u,v)!==(channel===k))wrong.push(`member ${k} at ${u},${v}`);
        // A cell of a channel is at least half a cell inside it; every other cell holds the least.
        if(channel===k?m.depthMm(k,u,v)<-FIELD_MIN_MM-1e-9:m.data[(v*nx+u)*FIELDS+k]!==toByte(FIELD_MIN_MM))wrong.push(`depth ${k} at ${u},${v}`);
      }
    }
    expect(wrong).toEqual([]);for(let k=1;k<=CHANNELS;k++)expect(seen[k],'channel '+k).toBeGreaterThan(0);
  });
  it('a channel\'s field says how far inside the channel a cell is, less half a cell',()=>{
    const m=tissueMap(wall(['.........','.1111111.','.1111111.','.1111111.','.1111111.','.1111111.','.........']),new Uint8Array(63),radius);
    const step=(FIELD_MAX_MM-FIELD_MIN_MM)/BYTE,near=(got:number,want:number)=>expect(Math.abs(got-want)).toBeLessThanOrEqual(step/2+1e-12);
    expect(m.depthMm(1,0,0)).toBe(FIELD_MIN_MM);expect(m.depthMm(2,4,3)).toBe(FIELD_MIN_MM);
    near(m.depthMm(1,1,3),.5);near(m.depthMm(1,2,3),1.5);near(m.depthMm(1,4,3),2.5);
    // Between a cell on the channel's edge and its neighbour outside, the field passes nought half way: on the cell's own edge.
    expect((m.depthMm(1,1,3)+m.depthMm(1,0,3))/2).toBeCloseTo(0,1);
    // Never more than the most a field can say, and a channel that reaches the chart's edge ends there.
    const wide=tissueMap(wall(Array.from({length:30},()=>'1'.repeat(30))),new Uint8Array(900),radius);
    expect(wide.depthMm(1,15,15)).toBe(FIELD_MAX_MM);near(wide.depthMm(1,0,15),.5);
  });
  it('stores a depth in a byte and reads it back to within half a step',()=>{
    for(const mm of [FIELD_MIN_MM,0,.5,1,2.25,FIELD_MAX_MM])expect(Math.abs(toMm(toByte(mm))-mm)).toBeLessThanOrEqual((FIELD_MAX_MM-FIELD_MIN_MM)/BYTE/2+1e-12);
    expect(toByte(-9)).toBe(0);expect(toByte(99)).toBe(BYTE);
    // A cell of a channel is told from a cell outside it by its byte alone.
    expect(toByte(-FIELD_MIN_MM)).toBeGreaterThan(toByte(0));expect(toByte(0)).toBeGreaterThan(toByte(FIELD_MIN_MM));
  });
  it('answers nothing outside the chart',()=>{
    const w=wall(['##','##']),m=tissueMap(w,deadBase(w),radius);
    expect(m.member(0,-1,0)).toBe(false);expect(m.member(0,2,0)).toBe(false);expect(m.member(0,.5,0)).toBe(false);expect(m.share(0,2)).toBe(0);expect(m.depthMm(1,0,2)).toBe(FIELD_MIN_MM);
  });
});
