import type {PlanPaths,WallPoint} from '../engine/index.mjs';
import wall from '../engine/wall.json';
import {sessionReducer,type Action,type Book} from './caseSession';
import {demo} from './routes';

export const [wallWidth,wallHeight]=wall.size;
export const lineLength=(path:WallPoint[])=>path.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-path[i][0],p[1]-path[i][1]),0);
const within=(p:WallPoint)=>Array.isArray(p)&&p.length===2&&p.every((n,i)=>Number.isFinite(n)&&n>=0&&n<=(i?wallHeight:wallWidth)-1);
export const validSketch=(paths:PlanPaths)=>Array.isArray(paths)&&paths.length<=64&&paths.every(path=>Array.isArray(path)&&path.length>=2&&path.length<=512&&path.every(within)&&lineLength(path)>0);
export type WallBook=Book&{wallScreen?:string};
export type PointPick={book:WallBook,line:number,index:number,path:WallPoint[],point:WallPoint};
export function pickPoint(book:WallBook,line:number,index:number):PointPick|null{
  const s=book.current;if(book.wallScreen!=='PL-2'||s?.caseId!==demo.slug||s.selected!=='sketch'||!Number.isInteger(line)||!Number.isInteger(index))return null;
  const path=s.sketch?.[line],point=path?.[index];return path&&point?{book,line,index,path,point}:null;
}
export type Change={kind:'move';to:WallPoint}|{kind:'remove'};
export function changedPaths(book:WallBook,pick:PointPick,change:Change):PlanPaths|null{
  const live=pickPoint(book,pick.line,pick.index);
  if(book!==pick.book||!live||live.point!==pick.point||live.path!==pick.path)return null;
  const paths=book.current!.sketch!;
  if(change.kind==='move'&&(!within(change.to)||change.to.every((v,i)=>v===pick.point[i])||
    [pick.path[pick.index-1],pick.path[pick.index+1]].some(n=>n&&change.to.every((v,i)=>v===n[i]))))return null;
  const next=paths.flatMap((p,l)=>l!==pick.line?[p]:change.kind==='remove'?(p.length===2?[]:[p.filter((_,i)=>i!==pick.index)]):
    [p.map((pt,i)=>i===pick.index?[...change.to] as WallPoint:pt)]);
  return validSketch(next)?next:null;
}
export type WallAction=Action|{type:'pointEdit';pick:PointPick;change:Change}|{type:'leaveCaseScreen'};
// UI envelope only. Route changes invalidate selection even when the underlying
// session is unchanged; history navigation cannot resurrect a former book token.
export function wallBookReducer(book:WallBook,a:WallAction):WallBook{
  if(a.type==='leaveCaseScreen')return {...book,wallScreen:undefined};
  if(a.type==='pointEdit'){
    const paths=changedPaths(book,a.pick,a.change);return paths?{...sessionReducer(book,{type:'editSketch',paths}),wallScreen:book.wallScreen}:book;
  }
  if(a.type==='editSketch'&&!validSketch(a.paths))return book;
  const next=sessionReducer(book,a);
  if(a.type==='enter'||a.type==='replay')return {...next,wallScreen:a.code};
  return next===book?book:{...next,wallScreen:book.wallScreen};
}
