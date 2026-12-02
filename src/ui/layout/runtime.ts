import type {Frame,Placement,Projection,Rect} from './spatial';

/** Synchronous read-only DOM sampler. The painter must supply a same-frame
 * projected snapshot, never a CSS canvas extent masquerading as anatomy. */
export function readWorkspace(args:{key:string,insets:{top:number,right:number,bottom:number,left:number},expectedCallouts?:string[],projection?:Projection,paintedCallouts?:Placement['labels']}){
  const main=document.querySelector<HTMLElement>('main[data-screen]'),code=main?.dataset.screen;
  if(!main||!(code==='FI-4'||code==='PL-2'))throw Error('Unsupported starter screen: '+code);
  const box=(r:DOMRect):Rect=>({x:r.x,y:r.y,w:r.width,h:r.height}),bounds=(e:Element)=>box(e.getBoundingClientRect());
  const viewport={x:0,y:0,w:innerWidth,h:innerHeight},i=args.insets,safe={x:i.left,y:i.top,w:innerWidth-i.left-i.right,h:innerHeight-i.top-i.bottom};
  const slots:readonly (readonly [string,'main'|'supporting',string])[]=code==='FI-4'?
    [['findings','main','section[aria-label="Wave findings"]'],['layers','supporting','section[aria-label="Layer switches"]']]:
    [['treatment','main','section[aria-label="Treatment lines"]'],['workspace-views','supporting','main aside']];
  const hidden:string[]=[],missing:string[]=[];
  const panels=slots.flatMap(([id,role,selector])=>{const el=document.querySelector(selector);if(!el){missing.push(selector);return []}
    if(!el.getClientRects().length||!el.checkVisibility()){hidden.push(id);return []}
    const text:Rect[]=[],walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const n=walker.currentNode;if(!n.textContent?.trim())continue;const r=new Range();r.selectNodeContents(n);for(const q of r.getClientRects())if(q.width&&q.height)text.push(box(q))}
    return [{id,role,opened:0,box:bounds(el),selector,text}];});
  const chrome=['header','header + div','main h1','nav[aria-label="Findings views"]','section[aria-label="Wave playback study"]'].flatMap(selector=>{
    const el=document.querySelector(selector);return el?.getClientRects().length?[{selector,box:bounds(el)}]:[]});
  const stage=main.querySelector('figure[aria-label^="Heart workspace"]'),canvas=stage?.querySelector('canvas'),cap=stage?.querySelector('figcaption')?.innerText;
  const frame:Frame={key:args.key,viewport,safe,reserved:chrome.map(s=>s.box),panels:panels.map(({id,role,opened,box})=>({id,role,opened,box})),
    expectedCallouts:args.expectedCallouts??[],projection:args.projection??{kind:'unavailable',reason:'The application supplies a stage canvas, not landmark IDs, post-beat camera projections, facing flags or a heart envelope for this paint.'}};
  const observed:Placement={panels:frame.panels.map(({id,box})=>({id,box})),parked:[],labels:args.paintedCallouts??[]};
  return {screen:code,address:location.pathname,frame,observed,missing,hidden,chrome,panels,scroll:[scrollX,scrollY],
    stage:stage?bounds(stage):null,canvas:canvas?bounds(canvas):null,caption:cap,heartReady:canvas?.parentElement?.dataset.heartReady??null,
    rendered:canvas?.parentElement?{frame:canvas.parentElement.dataset.frame,fixture:canvas.parentElement.dataset.fixture,state:canvas.parentElement.dataset.renderedState,triangles:canvas.parentElement.dataset.triangles}:null};
}
