import config from '../../../config/showcase.json';
import {type Pt,type Rect,point,inside,intersects} from './geometry';
import {evaluate,type Frame,type Placement} from './spatial';
export type Corners=[Pt,Pt,Pt,Pt]; // top-left, top-right, bottom-right, bottom-left
export type PanelPaint={id:string,corners:Corners,face:'wing'|'square',textSlantDeg:number,minCapPx:number};
export type Paint={kind:'unavailable',reason:string}|{kind:'measured',frame:string,panels:PanelPaint[]};
/** A CSS rectangle alone cannot prove perspective, text slant, cap height
 * or a square document. The geometry result is never itself a paint pass. */
export function auditPaint(f:Frame,s:Placement,paint:Paint){
  const geometry=evaluate(f,s),issues=[...geometry.issues],L=config.layout;
  if(geometry.mode==='unknown')return {scope:'starter-spatial-paint' as const,ok:false,issues,wholeProductLayoutcheck:'incomplete' as const};
  if(!paint||paint.kind!=='measured')issues.push('unavailable:painted-panel-corners-and-type');
  else if(paint.frame!==f.key||!Array.isArray(paint.panels))issues.push('invalid:paint-frame');
  else{
    const seen=new Set<string>();
    for(const g of paint.panels){
      const observed=s.panels.find(p=>p.id===g?.id);
      if(!g||!observed||seen.has(g.id)||!Array.isArray(g.corners)||g.corners.length!==4||!g.corners.every(point)){issues.push('invalid:paint-panel');continue}
      seen.add(g.id);const c=g.corners;
      const bound:Rect={x:Math.min(...c.map(p=>p.x)),y:Math.min(...c.map(p=>p.y)),w:Math.max(...c.map(p=>p.x))-Math.min(...c.map(p=>p.x)),h:Math.max(...c.map(p=>p.y))-Math.min(...c.map(p=>p.y))};
      if(!c.every(p=>inside(p,observed.box))||Object.keys(bound).some(k=>Math.abs(bound[k as keyof Rect]-observed.box[k as keyof Rect])>0.5))issues.push('paint-does-not-match-box:'+g.id);
      const turns=c.map((p,i)=>{const a=c[(i+1)%4],b=c[(i+2)%4];return(a.x-p.x)*(b.y-a.y)-(a.y-p.y)*(b.x-a.x)});
      if(!turns.every(t=>t>0)||intersects(c[0],c[1],c[2],c[3])||intersects(c[1],c[2],c[3],c[0]))issues.push('invalid:quad:'+g.id);
      const edge=(a:Pt,b:Pt)=>Math.hypot(a.x-b.x,a.y-b.y),left=edge(c[0],c[3]),right=edge(c[1],c[2]),ratio=Math.min(left,right)/Math.max(left,right);
      const intent=f.panels.find(p=>p.id===g.id)?.presentation;
      if(geometry.mode==='wings'&&!intent)issues.push('missing:panel-intent:'+g.id);
      if(g.face!==(geometry.mode==='wings'&&intent==='wing'?'wing':'square'))issues.push('wrong-panel-facing:'+g.id);
      if(g.face==='wing'){
        const [low,high]=L.panel.farEdgeRatio;
        if(geometry.mode!=='wings'||!Number.isFinite(ratio)||ratio<low||ratio>high)issues.push('wing-edge-ratio:'+g.id);
        if(f.projection.kind==='projected'&&(observed.box.x<f.projection.heart.x?left<=right:right<=left))issues.push('outward-wing:'+g.id);
      }else if(g.face!=='square'||c[0].y!==c[1].y||c[2].y!==c[3].y||c[0].x!==c[3].x||c[1].x!==c[2].x)issues.push('not-square:'+g.id);
      if(!Number.isFinite(g.textSlantDeg)||Math.abs(g.textSlantDeg)>L.text.maxSlantDeg)issues.push('text-slant:'+g.id);
      if(!Number.isFinite(g.minCapPx)||g.minCapPx<f.viewport.h*L.text.minCapShare)issues.push('text-cap-height:'+g.id);
    }
    if(seen.size!==s.panels.length)issues.push('missing:paint-panel');
  }
  return {scope:'starter-spatial-paint' as const,ok:!issues.length,issues:[...new Set(issues)].sort(),wholeProductLayoutcheck:'incomplete' as const};
}
