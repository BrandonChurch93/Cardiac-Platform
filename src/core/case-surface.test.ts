import {afterEach,expect,it,vi} from 'vitest';
import * as T from 'three';
import config from '../../config/showcase.json';
import {outside} from '../app/sliceMesh';
import {caseSurface,sectionCount,surfaceMs,surfacePair,whole} from './case-surface';
import {sectionNormal} from './atlas-section';
import {cubicBezier} from './heart-turn';
import {withStructureView} from './structure-view';
import {initial,reading,STRUCTURE_SET} from './structure-measure';

const route=(screen:string,heartState:string,caseId='c-0417')=>({screen,heartState,caseId,section:''});
const wave=route('FI-4','wave'),slice=route('FI-9','slice'),flow=route('FI-7','flow'),measure=route('FI-10','measure');
const wanted=(v:number)=>Math.round((139-46*v/100)*65)/65,target=wanted(initial.depth);
const row=config.motion.interactions.find(x=>x.n===23)!,ms=row.ms.surface!,std=cubicBezier(config.motion.tokens[row.tokens.change as 'E-std'].values);
afterEach(()=>vi.unstubAllGlobals());
it('allows exactly the two directions of the supported same-case Slice pairs',()=>{
  for(const [a,b] of [[wave,slice],[flow,slice]]){expect(surfacePair(a,b)).toBe(true);expect(surfacePair(b,a)).toBe(true);}
  expect(surfacePair(wave,flow)).toBe(false);expect(surfacePair(flow,wave)).toBe(false);
  for(const a of [measure,route('FI-8','tube'),route('FI-9','study'),{...slice,section:'S-7'},route('FI-9','slice','c-0419')]){
    for(const b of [wave,flow,slice]){expect(surfacePair(b,a)).toBe(false);expect(surfacePair(a,b)).toBe(false);}
  }
  expect(surfacePair({...wave,caseId:'c-0419'},{...slice,caseId:'c-0419'})).toBe(false);
});
it('advances only on pictures, with row 23 surface time and curve, reversing from the last drawn cut',()=>{
  const p=caseSurface();p.route(wave,slice,'pointer',false);
  expect(surfaceMs).toBe(ms);expect(p.picture(300,false,false)).toBe(whole);
  const mid=p.picture(300+ms/4,false,false);
  expect(mid).toBeCloseTo(whole+(target-whole)*std(.25),10);
  p.route(slice,wave,'pointer',false);expect(p.closing()).toBe(true);
  expect(p.picture(4000,false,false)).toBe(mid);expect(p.picture(4000+ms/2,false,false)).toBeCloseTo(mid+(whole-mid)*std(.5),10);
  expect(p.picture(4000+ms,false,false)).toBe(whole);expect(p.moving()).toBe(false);
});
it.each([['key',false],[undefined,false],['bogus',false],['pointer',true]])('lands directly with cause %s, direct=%s',(cause,direct)=>{
  const p=caseSurface();p.route(wave,slice,cause,!!direct);expect(p.picture(0,false,false)).toBe(target);
  p.route(slice,wave,cause,!!direct);expect(p.picture(2,false,false)).toBe(whole);expect(p.moving()).toBe(false);
});
it('first load, another case and a site chapter never animate the plane',()=>{
  for(const a of [{},{...wave,section:'S-4'},route('FI-4','wave','c-0419')]){
    const p=caseSurface();p.route(a,slice,'pointer',false);expect(p.picture(0,false,false)).toBe(target);
    p.route(slice,a,'pointer',false);expect(p.picture(1,false,false)).toBe(whole);
  }
});
it('a grab holds the presented cut; release resumes there; reduce or a key can take over mid-course',()=>{
  const p=caseSurface();p.route(wave,slice,'pointer',false);p.picture(0,false,false);
  const midway=p.picture(ms/8,false,false);expect(p.picture(ms/2,false,true)).toBe(midway);
  expect(p.picture(ms*6,false,true)).toBe(midway);expect(p.picture(ms*7,false,false)).toBe(midway);
  expect(p.picture(ms*7.1,false,false)).toBeLessThan(midway);
  expect(p.picture(ms*7.1,true,false)).toBe(target);expect(p.moving()).toBe(false);
  p.peel(95,true);p.picture(ms*8,false,false);p.peel(5,false);expect(p.picture(ms*8,false,false)).toBe(wanted(5));
});
it('manual changes track repeated input, preserve the current peel on mid-close reversal and reset after departure',()=>{
  const p=caseSurface();p.route({},slice,undefined,true);p.picture(0,false,false);p.peel(70,true);p.picture(1,false,false);
  for(let i=1;i<=5;i++){p.peel(70+i,true);expect(p.picture(i*ms/30,false,false)).toBe(wanted(70+i));expect(p.moving()).toBe(false);}
  expect(p.picture(2*ms,false,false)).toBe(wanted(75));
  p.route(slice,wave,'pointer',false);p.picture(3*ms,false,false);const mid=p.picture(3.2*ms,false,false);
  p.route(wave,slice,'pointer',false);expect(p.picture(4*ms,false,false)).toBe(mid);
  expect(p.picture(5*ms,false,false)).toBe(wanted(75));
  p.route(slice,wave,'pointer',false);p.picture(6*ms,false,false);p.picture(7*ms,false,false);
  p.route(wave,slice,'pointer',false);p.picture(8*ms,false,false);expect(p.picture(9*ms,false,false)).toBe(target);
});
it('pickup changes only the destination of the original switch, then stays absolute at rest or moving',()=>{
  const p=caseSurface();p.route(wave,slice,'pointer',false);p.picture(0,false,false);
  const pickup=p.picture(ms*.3,false,false);p.peel(initial.depth,true);
  expect(p.picture(ms*.3,false,false)).toBe(pickup);
  p.peel(60,true);const moved=p.picture(ms*.3,false,false);
  expect(moved-pickup).toBeCloseTo((wanted(60)-target)*std(.3),10);
  for(const [phase,v] of [[.35,40],[.5,50],[.8,72],[.98,80],[1,84],[1.1,81],[1.3,70]]){
    p.peel(v,true);
    expect(p.picture(phase*ms,false,false)).toBeCloseTo(whole+(wanted(v)-whole)*std(phase),10);
    expect(p.moving()).toBe(phase<1);
  }
  expect(p.picture(ms*2,false,false)).toBe(wanted(70));
});
it('finishes at the original deadline if the hand releases early, and key takes over without waiting',()=>{
  const p=caseSurface();p.route(wave,slice,'pointer',false);p.picture(0,false,false);
  p.picture(ms*.3,false,false);p.peel(70,true);p.picture(ms*.4,false,false);
  expect(p.picture(ms,false,false)).toBe(wanted(70));expect(p.moving()).toBe(false);
  p.route(slice,wave,'pointer',false);p.picture(ms,false,false);p.picture(ms*1.1,false,false);
  p.route(wave,slice,'pointer',false);p.picture(ms*1.2,false,false);p.peel(69,false);
  expect(p.picture(ms*1.2,false,false)).toBe(wanted(69));expect(p.moving()).toBe(false);
});

// Verify the real skin and cap on the existing mesh, not a second representation.
function rig(){
  const doc=new EventTarget(),h=Object.assign(new EventTarget(),{dataset:{} as Record<string,string>,ownerDocument:Object.assign(doc,{querySelector:()=>null})});
  const organ=new T.Group(),cavities=new T.Group(),native=new T.MeshPhysicalMaterial(),g=new T.BoxGeometry(50,72,48);
  const shell=new T.Mesh(g,native);shell.name=outside;organ.add(shell,cavities);
  for(let i=0;i<4;i++){const m=new T.Mesh(new T.BoxGeometry(38-i,45-i,35-i),native);m.name='wall '+i;cavities.add(m);}
  const p=caseSurface();let a=wave,now=0,hand=false;
  const beats:number[]=[];
  const v=withStructureView(T,h as unknown as HTMLElement,{organ,cavities,pointAtTime:(x,_s,out=new T.Vector3())=>out.copy(x)},
    {update(s:number){beats.push(s);},beforeSample(_r:T.WebGLRenderer,_c:T.PerspectiveCamera,_f:string){},dispose(){}},
    ()=>a,{plane:p,ms:()=>now,hand:()=>hand});
  function navigate(b:typeof a,cause:string|undefined){
    h.dispatchEvent(new CustomEvent('priorbeat:scene',{detail:{navigationCause:cause}}));p.route(a,b,cause,false);a=b;
  }
  function draw(ms:number,format='visitor'){
    now=ms;v.update(ms/1000);v.beforeSample(null!,null!,format);
    if(shell.material===native)return whole;
    const group=organ.getObjectByName('Structure / atlas section')!,cap=group.children[4] as T.Mesh<T.BufferGeometry>;
    const pos=cap.geometry.getAttribute('position');expect(pos.count).toBeGreaterThan(0);
    const n=new T.Vector3(...sectionNormal),plane=new T.Vector3().fromBufferAttribute(pos,0).dot(n);
    for(let i=1;i<pos.count;i++)expect(new T.Vector3().fromBufferAttribute(pos,i).dot(n)).toBeCloseTo(plane,4);
    const high=25*n.x+24*n.z;
    return .5+sectionCount*(plane+high)/(2*high);
  }
  return {draw,navigate,beats,h,organ,shell,g,p,hold:(x:boolean)=>hand=x,end:()=>v.dispose()};
}
it('uses one live shell, an actual advancing cut face and the same beat through entry, retreat, interruption and release',()=>{
  const r=rig();expect(r.draw(0)).toBe(whole);r.navigate(slice,'pointer');expect(r.draw(1)).toBe(whole);
  const first=r.draw(ms/5),second=r.draw(ms/3);expect(first).toBeLessThan(whole);expect(second).toBeLessThan(first);
  expect(r.shell.geometry).toBe(r.g);r.navigate(wave,'pointer');expect(r.draw(ms/2)).toBeCloseTo(second,3);
  expect(reading(r.h)).toBeUndefined();const returning=r.draw(ms*.6);expect(returning).toBeGreaterThan(second);
  r.hold(true);expect(r.draw(ms*2)).toBeCloseTo(returning,3);r.hold(false);expect(r.draw(ms*3)).toBeCloseTo(returning,3);
  expect(r.draw(ms*4)).toBe(whole);expect(r.organ.getObjectByName('Structure / atlas section')).toBeUndefined();
  expect(r.beats.at(-1)).toBe(ms*4/1000);expect(r.beats.length).toBe(9);r.end();
});
it('keeps key and manual landings direct and carries the last visible cut through the Flow round trip',()=>{
  const r=rig();r.navigate(slice,'key');expect(r.draw(1)).toBeCloseTo(target,3);
  r.h.dispatchEvent(new CustomEvent(STRUCTURE_SET,{detail:{key:'depth',value:88,caseId:slice.caseId,screen:slice.screen}}));
  expect(r.draw(9)).toBeCloseTo(wanted(88),3);
  r.navigate(wave,'pointer');r.draw(10);const departing=r.draw(100);r.navigate(flow,'pointer');expect(r.draw(101)).toBe(departing);expect(r.draw(101+ms)).toBe(whole);
  expect(r.organ.getObjectByName('Structure / atlas section')).toBeUndefined();
  r.navigate(slice,'pointer');expect(r.draw(102+ms)).toBe(whole);expect(r.draw(102+2*ms)).toBeCloseTo(target,3);expect(r.draw(103+2*ms,'film')).toBe(whole);r.end();
});
it('keeps the cut and both native caliper anchors on the same fine plane on a Slice–Measure round trip',()=>{
  const r=rig(),n=new T.Vector3(...sectionNormal),high=25*n.x+24*n.z;
  r.navigate(slice,'key');r.draw(0);
  for(const value of [0,46,99,100]){
    r.h.dispatchEvent(new CustomEvent(STRUCTURE_SET,{detail:{key:'depth',value,caseId:slice.caseId,screen:slice.screen}}));
    const cut=r.draw(0);expect(cut).toBeCloseTo(wanted(value),4);
    r.navigate(measure,'pointer');expect(r.draw(0)).toBeCloseTo(cut,4);
    const ruler=r.organ.getObjectByName('Atlas caliper')!;expect(ruler.visible).toBe(true);
    // The two endpoint bars have a 0.38-mm display lift; only their anchors touch the cap.
    for(const tick of ruler.children.slice(1)){
      const rest=tick.position.dot(n)-.38;
      expect(.5+sectionCount*(rest+high)/(2*high)).toBeCloseTo(cut,4);
    }
    expect(reading(r.h)).toMatchObject({mode:'measure',depth:value,ready:true});
    r.navigate(slice,'pointer');expect(r.draw(0)).toBeCloseTo(cut,4);
  }
  r.end();
});
