import {describe,expect,it} from 'vitest';
import {caseCanvasClip} from './caseCanvasClip';
// Explicit layout inputs only. No browser, raster, renderer or CSS measurement.
const box=(left:number,top:number,width:number,height:number)=>({left,top,width,height,right:left+width,bottom:top+height});
function fixture(){
  const css=()=>({display:'block',visibility:'visible',opacity:'1',objectFit:'fill',overflowX:'visible',overflowY:'visible',
    ...Object.fromEntries(['borderLeftWidth','borderTopWidth','borderRightWidth','borderBottomWidth','paddingLeft','paddingTop','paddingRight','paddingBottom','borderTopLeftRadius','borderTopRightRadius','borderBottomLeftRadius','borderBottomRightRadius'].map(k=>[k,'0px'])),
    props:{} as Record<string,string>,getPropertyValue(p:string){return this.props[p]??'';}});
  const node=(parentElement:any,r:ReturnType<typeof box>)=>({parentElement,r,s:css(),scrollLeft:0,scrollTop:0,clientWidth:r.width,clientHeight:r.height,clientTop:0,clientLeft:0,
    getAttribute:()=>null,getClientRects:()=>[r],getBoundingClientRect:()=>r});
  const root=node(null,box(0,0,500,450)),frame=node(root,box(80.25,74.75,300.5,160.25)),heart=node(frame,box(40,0,405,390)),
    el=node(heart,box(40,0,405,390));
  const w:any={getComputedStyle:(n:any)=>n.s,visualViewport:{scale:1,offsetLeft:0,offsetTop:0,width:500,height:450}};w.top=w;
  const doc={compatMode:'CSS1Compat',documentElement:root,defaultView:w};const canvas=Object.assign(el,{ownerDocument:doc,isConnected:true,getRootNode:()=>doc}) as unknown as HTMLCanvasElement;
  return {w,frame,heart,el,read:()=>caseCanvasClip(canvas)};
}
describe('axis-aligned case canvas aperture',()=>{
  it('uses the emitting canvas, clips only blocked axes, preserves subpixels and intersects visual viewport',()=>{
    const f=fixture();f.frame.s.overflowX='clip';Object.assign(f.frame.s,{borderLeftWidth:'0.5px',borderRightWidth:'1px'});
    f.heart.s.overflowY='hidden';f.w.visualViewport.offsetTop=20.25;f.w.visualViewport.height=99.5;
    expect(f.read()?.clip).toEqual({left:80.75,top:20.25,width:299,height:99.5});
  });
  it('refuses ambiguous native gutters, accepts a declared gutterless fractional scrollport',()=>{
    const f=fixture();f.heart.s.overflowX='auto';Object.assign(f.heart,{clientLeft:15,clientWidth:390});
    expect(f.read()).toBeNull();
    f.heart.s.overflowX='visible';f.frame.s.overflowX='auto';f.frame.s.props['scrollbar-width']='none';
    expect(f.read()?.clip).toEqual({left:80.25,top:0,width:300.5,height:390});
  });
  it.each(['transform','scale','translate','rotate','perspective','clip-path','mask-image','offset-path','filter','backdrop-filter','contain','zoom','content-visibility'])('refuses unsupported %s on an ancestor',prop=>{
    const f=fixture();f.frame.s.props[prop]=prop==='contain'?'paint':prop==='content-visibility'?'auto':prop==='zoom'?'2':'non-default';expect(f.read()).toBeNull();
  });
  it('refuses letterboxing, positive canvas inset, rounded clips and missing/empty viewport',()=>{
    const f=fixture();f.el.s.objectFit='contain';expect(f.read()).toBeNull();f.el.s.objectFit='fill';
    Object.assign(f.el.s,{paddingLeft:'1px'});expect(f.read()).toBeNull();Object.assign(f.el.s,{paddingLeft:'0px'});
    f.frame.s.overflowX='clip';Object.assign(f.frame.s,{borderTopLeftRadius:'2px'});expect(f.read()).toBeNull();
    Object.assign(f.frame.s,{borderTopLeftRadius:'0px'});f.w.visualViewport.width=1;expect(f.read()).toBeNull();f.w.visualViewport.scale=2;expect(f.read()).toBeNull();
  });
});
