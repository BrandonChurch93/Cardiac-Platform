/** Rectangular aperture only, in client CSS pixels. Not a visibility, tissue,
 * occlusion or picking witness. Reject maps/clip shapes we cannot represent. */
export type ClientBox=Readonly<{left:number;top:number;width:number;height:number}>;
const pos=(n:number)=>Number.isFinite(n)&&n>0;
const valid=(r:ClientBox)=>pos(r.width)&&pos(r.height)&&[r.left,r.top,r.left+r.width,r.top+r.height].every(Number.isFinite);
const pixels=(s:string)=>/^(?:0|\d+(?:\.\d+)?px)$/.test(s)?Number.parseFloat(s):NaN;
const zero=(s:string)=>s==='0px'||s==='0';
const radii=['borderTopLeftRadius','borderTopRightRadius','borderBottomLeftRadius','borderBottomRightRadius'] as const;
const edges=['borderLeftWidth','borderTopWidth','borderRightWidth','borderBottomWidth'] as const;
const paddings=['paddingLeft','paddingTop','paddingRight','paddingBottom'] as const;
const overflow=['visible','hidden','clip','auto','scroll'];
const rect=(r:ClientBox)=>({left:r.left,top:r.top,width:r.width,height:r.height});

export function caseCanvasClip(canvas:HTMLCanvasElement){
  const doc=canvas.ownerDocument,w=doc.defaultView,html=doc.documentElement;
  if(!w||!canvas.isConnected||canvas.getRootNode()!==doc||doc.compatMode!=='CSS1Compat'||w!==w.top)return null;
  let l=0,t=0,r=html.clientWidth,b=html.clientHeight;
  if(!pos(r)||!pos(b))return null;
  const v=w.visualViewport;
  if(v){if(v.scale!==1||!valid({left:v.offsetLeft,top:v.offsetTop,width:v.width,height:v.height}))return null;
    l=Math.max(l,v.offsetLeft);t=Math.max(t,v.offsetTop);r=Math.min(r,v.offsetLeft+v.width);b=Math.min(b,v.offsetTop+v.height);}
  const extent=rect(canvas.getBoundingClientRect());if(!valid(extent)||canvas.getClientRects().length!==1)return null;
  l=Math.max(l,extent.left);t=Math.max(t,extent.top);r=Math.min(r,extent.left+extent.width);b=Math.min(b,extent.top+extent.height);
  const chain:HTMLElement[]=[],metrics:number[]=[extent.left,extent.top,extent.width,extent.height,html.clientWidth,html.clientHeight,
    v?.offsetLeft??0,v?.offsetTop??0,v?.width??html.clientWidth,v?.height??html.clientHeight];
  for(let n:HTMLElement|null=canvas;n;n=n.parentElement){
    chain.push(n);const s=w.getComputedStyle(n),prop=(p:string)=>s.getPropertyValue(p).trim();
    if(n.hidden||n.inert||n.getAttribute('aria-hidden')==='true'||s.display==='none'||s.visibility!=='visible'||!(Number(s.opacity)>0))return null;
    if(n.getAnimations?.().some(a=>a.pending||a.playState==='running'))return null;
    if(['transform','translate','rotate','scale','perspective','clip-path','mask-image','-webkit-mask-image','filter','backdrop-filter','offset-path']
      .some(p=>{const x=prop(p);return x!==''&&x!=='none';}))return null;
    const zoom=prop('zoom'),clip=prop('clip'),contain=prop('contain'),cv=prop('content-visibility');
    if(zoom&&!['normal','1'].includes(zoom)||clip&&clip!=='auto'||/paint|strict|content/.test(contain)||cv&&cv!=='visible')return null;
    if(n===canvas&&(s.objectFit!=='fill'||[...edges,...paddings,...radii].some(k=>!zero(s[k]))))return null;
    metrics.push(n.scrollLeft,n.scrollTop);
    if(!overflow.includes(s.overflowX)||!overflow.includes(s.overflowY))return null;
    const x=s.overflowX!=='visible',y=s.overflowY!=='visible';
    if(!x&&!y)continue;
    if(s.display==='contents'||n.getClientRects().length!==1||radii.some(k=>!zero(s[k])))return null;
    const margin=prop('overflow-clip-margin');if(margin&&!zero(margin))return null;
    const box=n.getBoundingClientRect(),[bl,bt,br,bb]=edges.map(k=>pixels(s[k]));
    if(!valid(box)||![bl,bt,br,bb].every(Number.isFinite))return null;
    const left=box.left+bl,top=box.top+bt,right=box.right-br,bottom=box.bottom-bb;
    // Overflow:hidden/clip and explicitly gutterless scrollers expose an
    // exact fractional padding box. Native gutters (including a left-side
    // scrollbar) cannot be recovered from integer clientLeft/clientWidth
    // without potentially rounding outward. Never certify that extra sliver.
    if(!['','auto'].includes(prop('scrollbar-gutter'))||
      [s.overflowX,s.overflowY].some(o=>o==='auto'||o==='scroll')&&prop('scrollbar-width')!=='none')return null;
    if(x){l=Math.max(l,left);r=Math.min(r,right);}if(y){t=Math.max(t,top);b=Math.min(b,bottom);}
    metrics.push(left,top,right,bottom);
  }
  const aperture={left:l,top:t,width:r-l,height:b-t};
  if(chain.at(-1)!==html||!valid(aperture)||!metrics.every(Number.isFinite))return null;
  return {clip:aperture,chain,metrics};
}
