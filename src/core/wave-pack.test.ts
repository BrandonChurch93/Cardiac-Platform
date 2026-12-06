import {describe,expect,it} from 'vitest';
import {packArrival,CUT_BYTE} from './wave-pack';
import {placedCells} from './tissue-cells';
import {caseId,engine,fixturePaths,inspectWall} from '../engine/index.mjs';
import {createEveryBeatWave} from './every-beat-wave.mjs';
const decode=(a:Uint8Array,i:number)=>a[4*i]+256*a[4*i+1]+65536*a[4*i+2];
describe('the registered outer face of an arrival field',()=>{
  it('distinguishes cut from unreachable, masked and reachable, without rounding ticks',()=>{
    const ticks=new Int32Array([0,0,0,0,0,0xabcdef,-1,-1,-1,0]),ch=new Uint8Array(10);ch[5]=2;
    const f=packArrival('a',[5,1,2],.001,ticks,ch,new Uint8Array([0,1,0,1,0]),{dimensions:[5,1],rows:['MMM.M']});
    expect([...f.data]).toEqual([0xef,0xcd,0xab,3, 0,0,0,CUT_BYTE, 0,0,0,0, 0,0,0,0, 0,0,0,1]);
  });
  it('rejects a reachable cut, an oversized tick and a mask from a different wall',()=>{
    const run=(ticks:number,cut:number,rows=['M'])=>packArrival('a',[1,1,1],.001,new Int32Array([ticks]),new Uint8Array(1),new Uint8Array([cut]),{dimensions:[1,1],rows});
    expect(()=>run(1,1)).toThrow();expect(()=>run(0x1000000,0)).toThrow();expect(()=>run(1,0,['MM'])).toThrow();
  });
  for(const name of ['baseline','v1','v2'] as const)it(name+': every output pixel agrees with the actual Site 12 transfer or its cut mask',()=>{
    const paths=fixturePaths(name),r=engine(caseId,paths,{mapSiteId:11}),w=inspectWall(caseId,paths),[nx,ny,nz]=r.dimensions;
    const f=packArrival(caseId,r.dimensions,r.tickMs,r.map!.ticks,w.channel,w.cut),n=nx*ny;let reached=0,marked=0;
    for(let i=0;i<n;i++){const j=n*(nz-1)+i,t=r.map!.ticks[j],a=f.data[4*i+3],placed=placedCells.rows[Math.floor(i/nx)][i%nx]!=='.';
      expect(a).toBe(!placed?0:w.cut[i]?CUT_BYTE:t<0?0:1+w.channel[j]);if(a===CUT_BYTE)marked++;
      if(a>0&&a<CUT_BYTE){expect(decode(f.data,i)).toBe(t);reached++;}}
    expect(reached).toBeGreaterThan(0);expect(marked>0).toBe(name!=='baseline');
    if(name==='v2'){expect(r.loops).toHaveLength(0);expect(reached).toBe(647);}
  });
  it('leaves the ordinary no-cut FI-4 bytes identical to the separate low-edge field, not a paced map',()=>{
    const g=createEveryBeatWave(placedCells).everyBeatWave(caseId,[]),w=inspectWall(caseId),f=packArrival(caseId,g.dimensions,g.tickMs,g.ticks,w.channel);
    const [nx,ny,nz]=g.dimensions,n=nx*ny,original=new Uint8Array(4*n);
    for(let i=0;i<n;i++){const j=n*(nz-1)+i,t=g.ticks[j];if(t<0||placedCells.rows[Math.floor(i/nx)][i%nx]==='.')continue;
      original.set([t&255,(t>>8)&255,(t>>16)&255,1+w.channel[j]],4*i);}
    expect(f.data).toEqual(original);
  });
});
