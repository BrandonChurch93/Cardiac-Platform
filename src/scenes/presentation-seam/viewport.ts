import type {Route} from '../../app/routes';
import {currentPresentation,observePresentation,type Presentation} from '../../core/presentation';

type Box = Readonly<Pick<DOMRectReadOnly,'left'|'top'|'width'|'height'>>;
export type ViewportContext = Readonly<{
  route:Route; caseId:string|null; layoutEpoch:number;
  // Effective rectangular aperture in client CSS px, including ancestor clips.
  // Supply null unless the entire raster fills the axis-aligned canvas DOMRect
  // (no border/padding, letterbox or non-axis-aligned/negative transforms).
  clip:Box|null;
}>;
const copy = ({left,top,width,height}:Box):Box => ({left,top,width,height});
const valid = (b:Box) => [b.left,b.top,b.width,b.height,b.left+b.width,b.top+b.height].every(Number.isFinite)
  && b.width>0 && b.height>0 && b.left+b.width>b.left && b.top+b.height>b.top;
const same = (a:Box,b:Box) => a.left===b.left && a.top===b.top && a.width===b.width && a.height===b.height;
const fits = (a:Box,b:Box) => a.left>=b.left && a.top>=b.top
  && a.left+a.width<=b.left+b.width && a.top+a.height<=b.top+b.height;
const miss = <R extends string>(reason:R) => ({ok:false as const,reason});

/** Opt-in transport only. The caller owns the case and monotonic layout epoch
 * (including route re-entry, scroll, resize/reparent and clip changes).
 * Install once per canvas; call toClient(event, projectedRasterExtent) before
 * consuming that event's work and dispose on teardown. Both coordinates are
 * top-left-origin. Input is a caller-known 2D extent, not a landmark, a rest
 * vertex or a claim that a particular surface is visible. No frame is
 * requested. Never assign today's context to a cached frame. */
export function observeViewport(canvas:HTMLCanvasElement,context:()=>ViewportContext|null){
  type Sample = Extract<Presentation,{kind:'world-sample'}>;
  function measure(e:Sample){
    const c=context();
    if(!canvas.isConnected || !c?.clip || c.route.kind!=='screen' || !c.caseId ||
      c.caseId!==c.route.patient?.slug || !Number.isSafeInteger(c.layoutEpoch) || c.layoutEpoch<0 ||
      canvas.width!==e.raster[0] || canvas.height!==e.raster[1])return null;
    const screen=c.route.screen.code;
    if((screen!=='FI-4' && screen!=='PL-2') || !c.route.patient.screens.includes(screen))return null;
    const rect=copy(canvas.getBoundingClientRect()),clip=copy(c.clip);
    const doc=canvas.ownerDocument,root=doc.documentElement;if(!doc.defaultView)return null;
    const v=doc.defaultView.visualViewport;
    const viewport={left:0,top:0,width:root.clientWidth,height:root.clientHeight};
    const visual=v?{left:v.offsetLeft,top:v.offsetTop,width:v.width,height:v.height}:viewport;
    if(![rect,clip,viewport,visual].every(valid))return null;
    return {caseId:c.caseId,screen,layoutEpoch:c.layoutEpoch,rect,clip,viewport,visual};
  }
  type Layout=NonNullable<ReturnType<typeof measure>>;
  const read=(e:Sample)=>{try{return measure(e);}catch{return null;}};
  let listening=false,bound:{e:Sample;layout:Layout}|null=null;
  const stop=observePresentation(canvas,e=>{
    bound=null;
    if(!listening || e.kind!=='world-sample' || !Number.isFinite(e.frame))return;
    const layout=read(e);
    // Both the host reader and subscriber dispatch may be reentrant.
    if(layout && listening && currentPresentation(canvas,e)===e)bound={e,layout};
  });
  listening=true;
  return {
    dispose(){listening=false;bound=null;stop();},
    // Positive-area, top-left-origin raster extent for EXACTLY this event.
    // No implicit nearest point, rounding to a sample or clamping at the edge.
    toClient(e:Presentation|null,raster:Box|null){
      if(!e || e.kind!=='world-sample')return miss('no-frame');
      const b=bound;
      if(!b || b.e!==e || currentPresentation(canvas,e)!==e)return miss('unbound-frame');
      const n=read(e);
      if(!n || bound!==b || currentPresentation(canvas,e)!==e || n.caseId!==b.layout.caseId ||
        n.screen!==b.layout.screen || n.layoutEpoch!==b.layout.layoutEpoch || !same(n.rect,b.layout.rect) ||
        !same(n.clip,b.layout.clip) || !same(n.viewport,b.layout.viewport) || !same(n.visual,b.layout.visual)){
        if(bound===b)bound=null;
        return miss('stale-layout');
      }
      const [w,h]=e.raster;
      if(!raster || !valid(raster) || !fits(raster,{left:0,top:0,width:w,height:h}))return miss('outside-raster');
      const {rect,clip,viewport,visual,caseId,screen,layoutEpoch}=n;
      const box={left:rect.left+(raster.left/w)*rect.width,top:rect.top+(raster.top/h)*rect.height,
        width:(raster.width/w)*rect.width,height:(raster.height/h)*rect.height};
      if(!valid(box) || ![clip,viewport,visual].every(v=>fits(box,v)))return miss('clipped');
      return {ok:true as const,canvasId:e.canvasId,generation:e.generation,serial:e.serial,frame:e.frame,
        caseId,screen,layoutEpoch,box};
    }
  };
}
