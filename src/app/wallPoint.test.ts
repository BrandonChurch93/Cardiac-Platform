import {describe,expect,it} from 'vitest';
import {engine,fixturePaths} from '../engine/index.mjs';
import type {PlanPaths,WallPoint} from '../engine/index.mjs';
import {emptyBook,prepareHandoff} from './caseSession';
import {demo} from './routes';
import {changedPaths,lineLength,pickPoint,validSketch,wallBookReducer as reduce,type WallBook,type PointPick} from './wallPoint';
const enter=()=>reduce(emptyBook(),{type:'enter',code:'PL-2'});
const sketch=(paths=fixturePaths('v2'))=>reduce(enter(),{type:'editSketch',paths});
const move=(pick:PointPick,to:WallPoint)=>({type:'pointEdit' as const,pick,change:{kind:'move' as const,to}});
describe('explicit editable flat wall points',()=>{
  it('refuses recorded plans, no plan, the wrong case or screen, and missing or noninteger addresses',()=>{
    const a=enter(),b=sketch();expect(pickPoint(a,0,0)).toBeNull();
    expect(pickPoint(reduce(a,{type:'choose',version:'v1'}),0,0)).toBeNull();
    for(const v of [reduce(b,{type:'choose',version:'none'}),reduce(b,{type:'leaveCaseScreen'}),{...b,current:{...b.current!,caseId:'other'}}])expect(pickPoint(v,0,0)).toBeNull();
    for(const [l,i] of [[-1,0],[0,-1],[0,2],[9,0],[0,NaN],[.5,0]])expect(pickPoint(b,l,i)).toBeNull();
    expect(pickPoint(b,1,1)?.point).toEqual([64,35]);
  });
  it('moves exactly one selected vertex, recomputes geometric length in the real solver, clears old result and refuses sketch export',()=>{
    const orig=fixturePaths('v2'),b=sketch(orig),p=pickPoint(b,1,1)!,after=reduce(b,move(p,[64,40]));
    expect(after.current!.sketch).toEqual([orig[0],[[64,17],[64,40]]]);
    expect(orig).toEqual(fixturePaths('v2'));expect(after.current!.result).toBeNull();expect(after.current!.signature).toBeNull();
    const r=engine(demo.slug,after.current!.sketch!,{siteId:0});expect(r.lines.map(l=>l.lengthMm)).toEqual([28,23]);expect(r.totalLengthMm).toBe(51);
    expect(prepareHandoff(after.current!,{name:demo.patient,id:demo.id}).ok).toBe(false);
    expect(reduce(after,{type:'undo'}).current).toBe(b.current);expect(reduce(reduce(after,{type:'undo'}),{type:'redo'}).current).toBe(after.current);
  });
  it('deletes an interior authored vertex, or the whole two-point line, never leaving a one-point path',()=>{
    const b=sketch([[[0,0],[2,2],[4,0]],[[1,1],[5,1]]]);
    const a=reduce(b,{type:'pointEdit',pick:pickPoint(b,0,1)!,change:{kind:'remove'}});
    expect(a.current!.sketch![0]).toEqual([[0,0],[4,0]]);expect(lineLength(a.current!.sketch![0])).toBe(4);
    const c=reduce(a,{type:'pointEdit',pick:pickPoint(a,1,1)!,change:{kind:'remove'}});
    expect(c.current!.sketch).toEqual([[[0,0],[4,0]]]);const z=reduce(c,{type:'pointEdit',pick:pickPoint(c,0,1)!,change:{kind:'remove'}});
    expect(z.current!.sketch).toEqual([]);expect(validSketch([])).toBe(true);
    const loop=sketch([[[0,0],[1,1],[0,0]]]);expect(changedPaths(loop,pickPoint(loop,0,1)!,{kind:'remove'})).toBeNull();
  });
  it('rejects stale coordinate-identical same-index picks across route, plan, history, guide restore, or replacement',()=>{
    const b=sketch(),p=pickPoint(b,0,0)!,a=move(p,[30,22]),edit=reduce(b,a);
    const stale:WallBook[]=[reduce(b,{type:'enter',code:'PL-3'}),reduce(reduce(b,{type:'leaveCaseScreen'}),{type:'enter',code:'PL-2'}),
      reduce(reduce(b,{type:'choose',version:'v1'}),{type:'choose',version:'sketch'}),
      reduce(edit,{type:'undo'}),reduce(reduce(edit,{type:'undo'}),{type:'redo'}),reduce(edit,{type:'restoreBook',book:b}),
      reduce(b,{type:'editSketch',paths:fixturePaths('v2')}),sketch(fixturePaths('v1'))];
    for(const s of stale)expect(reduce(s,a)).toBe(s);
    expect(reduce(b,move({...p,path:[...p.path]},[30,22]))).toBe(b);
    expect(reduce(b,move({...p,point:[34,22]},[30,22]))).toBe(b);
  });
  it('validates actual chart bounds and rejects no-op, collapsed, nonfinite, short or overlong strokes',()=>{
    const b=sketch(),p=pickPoint(b,0,0)!;
    for(const v of [[-1,0],[80,0],[1,64],[NaN,10],[4,Infinity],[34,22],[34,50]] as WallPoint[])expect(reduce(b,move(p,v))).toBe(b);
    for(const paths of [[[[0,0]]],[[[0,0],[0,0]]],[[[1,2],[-1,0]]],Array.from({length:65},()=>[[1,1],[2,2]]),[Array(513).fill([0,0])]] as PlanPaths[]){
      expect(validSketch(paths)).toBe(false);expect(reduce(b,{type:'editSketch',paths})).toBe(b);
    }
    expect(validSketch([[[0,0],[79,63]]])).toBe(true);expect(lineLength([[0,0],[3,4]])).toBe(5);
  });
});
