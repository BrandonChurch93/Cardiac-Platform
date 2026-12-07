import {describe,it,expect,vi} from 'vitest';
import * as T from 'three';
import {bindEntranceSlots,createStudyEntrances,readEntranceSlots,type EntranceSlots} from './study-entrances';

const rect=(x:number,y:number,width:number,height:number)=>({left:x,top:y,right:x+width,bottom:y+height,width,height});
const fake=(fail=false)=>{
  const links=['Rhythm','Flow','Structure'].map((name,i)=>({name,svg:{style:{}},getBoundingClientRect:()=>rect(190+i*170,470,140,110),
    matches:()=>name==='Rhythm',querySelector(q:string){return q==='svg'?this.svg:{getBoundingClientRect:()=>rect(190+i*170,554,140,24)};}}));
  const band={getBoundingClientRect:()=>rect(130,450,630,135),querySelector:(s:string)=>links.find(l=>s.includes('"'+l.name+'"'))};
  const home={querySelector:()=>fail?null:band};
  return {links,host:{getBoundingClientRect:()=>rect(100,50,720,560),closest:(s:string)=>s==='figure'?{getBoundingClientRect:()=>rect(100,50,720,498)}:home} as unknown as HTMLElement};
};
describe('physical case-home study entrances',()=>{
  it('uses the live band, named slots, label and clipping aperture, not backing pixels',()=>{
    const {host}=fake(),s=readEntranceSlots(host)!;expect(s).toHaveLength(3);expect(s.map(i=>i.hot)).toEqual([true,false,false]);
    expect(s[0].x).toBeCloseTo((260-100)*2/720-1);expect(s[0].y).toBeCloseTo(1-(546-(546-470)*.13-50)*2/560);
    expect(readEntranceSlots(fake(true).host)).toBeNull();
  });
  it('on FI-4 without the band, pointer movement, hover and focus anywhere request no picture through this binding',()=>{
    const doc=new EventTarget(),fonts=new EventTarget(),requests=vi.fn(),host={dataset:{screen:'FI-4'},closest:()=>null,ownerDocument:Object.assign(doc,{fonts})} as unknown as HTMLElement;
    const docListen=vi.spyOn(doc,'addEventListener'),fontListen=vi.spyOn(fonts,'addEventListener');let resize=()=>{},observers=0;
    vi.stubGlobal('ResizeObserver',class{constructor(f:()=>void){observers++;resize=f;}observe(){}disconnect(){}});
    const binding=bindEntranceSlots(host),stop=binding.listen(requests);
    try{expect(binding.read()).toBeNull();
      for(const type of ['pointermove','pointerover','pointerout','focusin','focusout'])doc.dispatchEvent(new Event(type));
      fonts.dispatchEvent(new Event('loadingdone'));resize();expect(requests).not.toHaveBeenCalled();
      expect(docListen).not.toHaveBeenCalled();expect(fontListen).not.toHaveBeenCalled();expect(observers).toBe(0);
    }finally{stop();vi.unstubAllGlobals();}
  });
  it('keeps five real meshes under budget, broadens the tree and does not hide a fallback before the pass succeeds',()=>{
    const scene=new T.Scene(),e=createStudyEntrances(scene),camera=new T.PerspectiveCamera(42,1.5,.1,1000);camera.position.set(0,0,290);camera.updateMatrixWorld();
    const s:EntranceSlots=[-.5,0,.5].map(x=>({x,y:-.74,h:.2,halfWidth:.15,bottom:-.78,bandTop:.70,hot:x===-.5,svg:null}));
    const svg={style:{visibility:'',removeProperty(){this.visibility='';}}};s[0].svg=svg as unknown as SVGElement;
    const canvas=new EventTarget() as HTMLCanvasElement;
    try{expect(e.fit(camera,-50,s)).toBe(true);expect(svg.style.visibility).toBe('');e.presented(s,canvas);expect(svg.style.visibility).toBe('hidden');
      canvas.dispatchEvent(new Event('webglcontextlost'));expect(svg.style.visibility).toBe('');e.presented(s,canvas);expect(svg.style.visibility).toBe('');
      canvas.dispatchEvent(new Event('webglcontextrestored'));expect(svg.style.visibility).toBe('');expect(e.fit(camera,-50,s)).toBe(true);e.presented(s,canvas);expect(svg.style.visibility).toBe('hidden');
      const by=e.root.children.map(g=>g.children.reduce((sum,o)=>{const a=(o as T.Mesh).geometry;return sum+(a.index?.count??a.attributes.position.count)/3;},0));
      expect(by[1]).toBeLessThanOrEqual(900);expect(by.reduce((a,b)=>a+b)).toBeLessThanOrEqual(2650);expect(e.meshes.size).toBe(5);
      const tree=e.root.children[1].children[0] as T.Mesh;tree.geometry.computeBoundingBox();const wh=tree.geometry.boundingBox!.getSize(new T.Vector3());expect(wh.x/wh.y).toBeGreaterThan(1.25);
      expect(e.root.children.map(g=>g.position.y)).toEqual([-50,-50,-50]);expect(e.fit(camera,-50,null)).toBe(false);expect(svg.style.visibility).toBe('');
    }finally{e.dispose();}expect(scene.children).toHaveLength(0);
  });
});
