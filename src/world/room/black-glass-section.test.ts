import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {blackGlassRig} from './black-glass';
import {directoryReflectionEnd} from './black-glass-fit';
import {createHeartFloor} from './heart-floor';
import {withStructureView} from '../../core/structure-view';
import {outside} from '../../app/sliceMesh';
import {caseSurface,whole,handStation,surfaceMs} from '../../core/case-surface';

describe('section and phone limits on the B room',()=>{
  it('uses the single drawn plane through a mid-close hold, reversal, and direct or reduced endpoint',()=>{
    const p=caseSurface(),wave={screen:'FI-4',heartState:'wave',caseId:'c-0417',section:''},slice={...wave,screen:'FI-9',heartState:'slice'};
    p.route({},slice,undefined,true);const cut=p.picture(0,true,false),normal=(station:number)=>(station-cut)/(whole-cut);
    expect(cut).toBe(handStation(p.depth()));expect(p.wholeFraction()).toBe(0);
    p.route(slice,wave,'pointer',false);
    const picture=(ms:number,hand=false)=>{const station=p.picture(ms,false,hand);expect(p.wholeFraction()).toBeCloseTo(normal(station),10);return p.wholeFraction();};
    expect(picture(0)).toBe(0);const mid=picture(150);expect(mid).toBeGreaterThan(0);expect(mid).toBeLessThan(1);
    expect(picture(220,true)).toBe(mid);expect(picture(1800,true)).toBe(mid);expect(picture(1900)).toBe(mid);
    const later=picture(2000);expect(later).toBeGreaterThan(mid);
    p.route(wave,slice,'pointer',false);expect(picture(2000)).toBe(later);expect(picture(2200)).toBeLessThan(later);
    expect(p.picture(2000+surfaceMs,false,false)).toBe(cut);expect(p.wholeFraction()).toBe(0);
    p.route(slice,wave,'pointer',false);p.picture(2800,false,false);expect(p.picture(2801,true,false)).toBe(whole);expect(p.wholeFraction()).toBe(1);
    p.route(wave,slice,'key',true);expect(p.picture(2802,false,false)).toBe(cut);expect(p.wholeFraction()).toBe(0);
  });
  it('lets the real Structure group control the right rake submitted by the real floor sampler',()=>{
    const scene=new T.Scene(),organ=new T.Group(),cavities=new T.Group(),skin=new T.MeshPhysicalMaterial();
    const geometry=new T.BoxGeometry(50,72,48),shell=new T.Mesh(geometry,skin);geometry.clearGroups();shell.name=outside;
    Object.assign(shell.userData,{layer:'muscle',restSpace:'heart-local millimetres'});
    const fixtureRig=new T.Group(),fixtureLight=new T.DirectionalLight();fixtureRig.name='R4-F study rig';fixtureRig.add(fixtureLight);
    scene.add(organ,fixtureRig);organ.add(shell,cavities);cavities.visible=false;
    const walls=Array.from({length:4},(_,i)=>new T.BoxGeometry(37-i*5,42-i*6,39-i*4));
    walls.forEach((g,i)=>{const wall=new T.Mesh(g,skin);wall.name='chamber '+i;cavities.add(wall);});
    const floor=createHeartFloor(scene,organ,()=>true),camera=new T.PerspectiveCamera(28,1,1,1600);
    floor.enabled=true;camera.position.z=300;camera.updateMatrixWorld();
    const host=Object.assign(new EventTarget(),{dataset:{}}) as unknown as HTMLElement;
    let route={screen:'FI-4',heartState:'wave',caseId:'c-0417',section:''};
    const submitted:number[]=[];
    // Replace GPU submission only. Neither the group nor the light switch is constructed by this test.
    const renderer={getRenderTarget:()=>null,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,getClearAlpha:()=>0,getClearColor(){},setClearColor(){},clear(){},
      setRenderTarget(){},xr:{enabled:false},shadowMap:{autoUpdate:false},autoClear:true,
      render(){const mount=scene.getObjectByName('FI-4 amber softboxes')!;
        submitted.push((mount.children.find(o=>o instanceof T.DirectionalLight&&o.position.x>0) as T.DirectionalLight).intensity);},
      renderLists:{get:()=>({opaque:[{object:shell}],transmissive:[],transparent:[]})}} as unknown as T.WebGLRenderer;
    const view=withStructureView(T,host,{organ,cavities,pointAtTime:(p,_t,out)=>out.copy(p)},
      {update(){},beforeSample:(r,c,_format)=>floor.sample(r,c),dispose:()=>floor.dispose()},()=>route);
    const draw=(open:boolean)=>{route={...route,screen:open?'FI-9':'FI-4',heartState:open?'slice':'wave'};
      host.dispatchEvent(new Event('priorbeat:scene'));view.beforeSample(renderer,camera,'visitor');};
    try{
      draw(false);const ordinaryBPower=submitted[0];expect(ordinaryBPower).toBeGreaterThan(0);
      draw(true);const real=organ.children.find(o=>o.children.some(k=>(k as T.Mesh).geometry?.hasAttribute('rimMm')));
      expect(real?.name).toBe('Structure / atlas section');expect(real?.visible).toBe(true);
      draw(false);expect(organ.children).not.toContain(real);draw(true);
      expect(submitted).toEqual([ordinaryBPower,0,ordinaryBPower,0]);
    }finally{view.dispose();geometry.dispose();walls.forEach(g=>g.dispose());skin.dispose();fixtureLight.dispose();}
  });
  it('only closes the right rake, restores it, and does not change the ordinary environment',()=>{
    const scene=new T.Scene(),prior=new T.Texture();scene.environment=prior;
    const rig=blackGlassRig(scene),left=[...rig.lights].find(l=>l.position.x<0)!,right=[...rig.lights].find(l=>l.position.x>0)!;
    try{
      rig.show(true);const warm=scene.environment;expect(warm).not.toBe(prior);
      const [leftPower,rightPower]=[left.intensity,right.intensity];
      rig.section(true);expect([left.intensity,right.intensity,right.visible,scene.environment]).toEqual([leftPower,0,true,warm]);
      rig.section(false);expect(right.intensity).toBe(rightPower);
      rig.section(true);rig.show(false);expect(scene.environment).toBe(prior);
      rig.show(true);rig.section(false);expect([left.intensity,right.intensity,scene.environment]).toEqual([leftPower,rightPower,warm]);
    }finally{rig.dispose();prior.dispose();}
  });
  it('uses the directory band actually painted, in CSS canvas coordinates',()=>{
    function host(screen:string,top:number|null,bandHeight=44){
      return {dataset:{screen},closest:()=>({querySelector:()=>top===null?null:({getBoundingClientRect:()=>({top,height:bandHeight})})}),
        getBoundingClientRect:()=>({top:42,height:301})} as unknown as HTMLElement;
    }
    expect(directoryReflectionEnd(host('IN-2',310.859375))).toBeCloseTo((310.859375-2-42)/301,9);
    expect(directoryReflectionEnd(host('IN-2',296))).toBeCloseTo(252/301,9);
    expect(directoryReflectionEnd(host('IN-2',null))).toBe(2);
    expect(directoryReflectionEnd(host('IN-2',0,0))).toBe(2);
    expect(directoryReflectionEnd(host('FI-9',296))).toBe(2);
  });
});
