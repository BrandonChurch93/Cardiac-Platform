import {demo,resolveRoute,screenPath} from '../app/routes';

export type Rect=Readonly<{x:number;y:number;w:number;h:number}>;
type View=Readonly<{w:number;h:number}>;
export type Source=Readonly<{caseId:string;viewport:View;card:Rect;emblem:Rect;interior:Rect}>;
export type Destination=Readonly<{caseId:string;viewport:View;canvas:Rect;buffer:View}>;
const rect=(el:Element)=>{const b=el.getBoundingClientRect();return Object.freeze({x:b.left,y:b.top,w:b.width,h:b.height});};
const unique=(root:ParentNode,selector:string)=>{
  const els=root.querySelectorAll(selector);if(els.length!==1)throw Error('Missing or ambiguous film anchor: '+selector);return els[0];
};
const view=(d:Document)=>{
  const win=d.defaultView;if(!win)throw Error('Detached film layout');
  if(win.visualViewport&&(win.visualViewport.scale!==1||win.visualViewport.offsetLeft!==0||win.visualViewport.offsetTop!==0))
    throw Error('Unsupported zoomed film registration');
  return Object.freeze({w:win.innerWidth,h:win.innerHeight});
};
export function inside(a:Rect,b:Rect){
  return [a.x,a.y,a.w,a.h,b.x,b.y,b.w,b.h].every(Number.isFinite)&&a.w>0&&a.h>0&&a.x>=b.x&&a.y>=b.y&&a.x+a.w<=b.x+b.w&&a.y+a.h<=b.y+b.h;
}
/** Read two real mounted product routes separately, without navigating,
 * drawing, substituting a screen centre or touching the live atlas. CSS pixels. */
export function readWrenCard(d:Document):Source{
  if(demo.data!=='wren'||demo.opensOn!=='FI-1')throw Error('Missing Wren directory case');
  const gallery=unique(d,'main[data-screen="IN-2"] [role="region"][aria-label="Case gallery"]');
  const card=unique(gallery,'a[href="'+screenPath(demo.opensOn,demo)+'"]');
  if(unique(card,'strong').textContent!==demo.patient)throw Error('Wrong selected case');
  const icon=unique(card,':scope > div[aria-hidden="true"] > i') as HTMLElement,emblem=rect(icon);
  const interior=Object.freeze({x:emblem.x+icon.clientLeft,y:emblem.y+icon.clientTop,w:icon.clientWidth,h:icon.clientHeight});
  if(!inside(emblem,rect(gallery)))throw Error('Scroll the Wren emblem fully into view before measuring');
  return Object.freeze({caseId:demo.id,viewport:view(d),card:rect(card),emblem,interior});
}
export function readWrenStage(d:Document):Destination{
  const main=unique(d,'main[data-screen="FI-1"]'),route=resolveRoute(d.location.pathname);
  if(route.kind!=='screen'||route.patient?.id!==demo.id||route.screen.code!=='FI-1')throw Error('Wrong destination case or route');
  const canvas=unique(main,'figure #priorbeat-heart[data-fixture="phase-1-atlas-heart"] > canvas') as HTMLCanvasElement;
  return Object.freeze({caseId:demo.id,viewport:view(d),canvas:rect(canvas),buffer:Object.freeze({w:canvas.width,h:canvas.height})});
}
export function verifyRegistration(a:Source,b:Destination){
  const screen={x:0,y:0,...a.viewport};
  if(a.caseId!==demo.id||b.caseId!==demo.id||a.viewport.w!==b.viewport.w||a.viewport.h!==b.viewport.h||
    ![b.buffer.w,b.buffer.h].every(v=>Number.isSafeInteger(v)&&v>0)||
    !inside(a.interior,a.emblem)||!inside(a.emblem,a.card)||!inside(a.emblem,screen)||!inside(b.canvas,screen))throw Error('Incompatible film registration');
}
