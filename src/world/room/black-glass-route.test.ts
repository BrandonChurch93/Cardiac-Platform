import {describe,expect,it,vi} from 'vitest';
import * as T from 'three';
import {visitorFloorPass,isFloorRoute} from '../../core/visitorFloor';
import {createHeartFloor} from './heart-floor';
import {blackGlassScreen} from './black-glass';
import {chapterTissue,createChapterFloor} from './chapter-floor';

describe('the separate chapter mirror source',()=>{
  it('submits the borrowed assembly range, not a whole heart, and lends no floor light to the chapter',()=>{
    const t=fixture(),organ=t.shell.parent as T.Group,root={querySelector:()=>({getBoundingClientRect:()=>({top:960})})};
    const box={left:0,top:0,width:900,height:1000},host={getBoundingClientRect:()=>box,closest:()=>root,
      parentElement:{closest:()=>true,getBoundingClientRect:()=>box,clientLeft:0,clientTop:0,clientHeight:1000}} as unknown as HTMLElement;
    vi.stubGlobal('getComputedStyle',()=>new Proxy({content:'""',display:'block',borderTopLeftRadius:'50%',boxSizing:'border-box',left:'150px',bottom:'100px',width:'600px',height:'80px'} as Record<string,string>,{get:(o,k:string)=>o[k]??'0px'}));
    const group=new T.Group();group.name='Story S-2';organ.add(group);t.shell.visible=false;
    const g=new T.BufferGeometry();g.setAttribute('position',t.geometry.getAttribute('position'));g.setIndex(t.geometry.index);g.setDrawRange(0,6);
    const source=new T.Mesh(g,t.shell.material),plate=new T.Mesh(t.geometry,new T.MeshBasicMaterial());group.add(source,plate);
    const actual:{g:T.BufferGeometry;m:T.Material|T.Material[]}[]=[];t.r.render=((s:T.Scene)=>s.traverseVisible(o=>{if(o instanceof T.Mesh)actual.push({g:o.geometry,m:o.material});})) as typeof t.r.render;
    const chapter=createChapterFloor(t.scene,organ,host,()=>'S-2');
    try{chapter.enabled=true;chapter.sample(t.r as unknown as T.WebGLRenderer,t.camera);
      expect(actual.length).toBe(1);expect(actual[0].g).toBe(g);expect(actual[0].m).toBe(t.shell.material);expect(actual[0].g.drawRange.count).toBe(6);
      expect(t.scene.getObjectByName('Warm floor return')).toBeUndefined();expect(t.scene.environment).toBe(t.normalEnv);
      const receiver=t.scene.getObjectByName('Wide chapter · pool and heart reflection')!;expect(receiver.visible).toBe(true);
      chapter.enabled=false;expect(receiver.visible).toBe(false);expect(t.shell.visible).toBe(false);expect(plate.visible).toBe(true);
    }finally{chapter.dispose();vi.unstubAllGlobals();t.dispose();plate.material.dispose();}expect(t.scene.getObjectByName('Wide chapter · pool and heart reflection')).toBeUndefined();
  });
  it('uses the presented index range in assembly and clipped chapter surfaces, not scan plates, pins or the hidden shell',()=>{
    const root=new T.Group(),geo=new T.BoxGeometry(),skin=new T.MeshPhysicalMaterial(),shell=new T.Mesh(geo,skin);
    shell.name='Fused epicardium and outflow walls';shell.userData={restSpace:'heart-local millimetres',layer:'muscle'};root.add(shell);shell.visible=false;
    const group=new T.Group(),portion=new T.BufferGeometry();portion.setAttribute('position',geo.getAttribute('position'));portion.setIndex(geo.index);portion.setDrawRange(0,6);
    const active=new T.Mesh(portion,skin),plate=new T.Mesh(geo,new T.MeshBasicMaterial());group.name='Story S-2';group.add(active,plate);root.add(group);
    expect(chapterTissue(root,'S-2')).toEqual([active]);expect(chapterTissue(root,'S-2')[0].geometry.drawRange.count).toBe(6);
    const crown=new T.Mesh(portion,skin);crown.name='Unassembled section cap';group.add(crown);expect(chapterTissue(root,'S-2')).toEqual([active,crown]);crown.visible=false;
    group.name='Story S-3';active.geometry=geo;
    const face=new T.BufferGeometry();face.setAttribute('rimMm',new T.Float32BufferAttribute([1,1],2));
    const cap=new T.Mesh(face,new T.MeshStandardMaterial()),pane=new T.Mesh(new T.PlaneGeometry(),new T.MeshPhysicalMaterial());
    group.add(cap,pane);expect(chapterTissue(root,'S-3')).toEqual([active,cap]);
    group.name='Story S-5';active.name='Selected anterior artery';plate.name='Illustrative narrowing pin';expect(chapterTissue(root,'S-5')).toEqual([active]);
    group.visible=false;shell.visible=true;expect(chapterTissue(root,'S-5')).toEqual([shell]);expect(shell.material).toBe(skin);
  });
});

// Real painter, rig, camera, textures, shader choice, material & native index.
// Only the submission is replaced: this records what is visible INSIDE the
// mirror draw, not what the fixture says it intended to draw.
function fixture(){
  const scene=new T.Scene(),organ=new T.Group(),root=new T.Group(),studio=new T.Group();
  studio.name='R4-F study rig';studio.add(new T.DirectionalLight());root.add(organ,studio);scene.add(root);
  const normalEnv=new T.Texture();scene.environment=normalEnv;
  const geometry=new T.BoxGeometry(20,40,28,2,6,2);geometry.clearGroups();
  const shell=new T.Mesh(geometry,new T.MeshStandardMaterial());shell.name='Fused epicardium and outflow walls';
  Object.assign(shell.userData,{restSpace:'heart-local millimetres',layer:'muscle'});organ.add(shell);
  const foreign=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());foreign.name='Not anatomy';scene.add(foreign);
  const camera=new T.PerspectiveCamera(28,940/1058,1,1600);camera.position.z=300;camera.updateMatrixWorld();
  let screen='FI-4',section='',target:T.WebGLRenderTarget|null=null,die=false;
  const draws:{native:boolean;amber:boolean;synthetic:boolean;other:boolean;tex:number;width:number;height:number;material:T.Material}[]=[];
  const r={getRenderTarget:()=>target,getActiveCubeFace:()=>0,getActiveMipmapLevel:()=>0,getClearAlpha:()=>0,getClearColor:()=>{},setClearColor:()=>{},clear:()=>{},
    setRenderTarget:(t:T.WebGLRenderTarget|null)=>{target=t;},xr:{enabled:true},shadowMap:{autoUpdate:true},autoClear:true,
    render(){const shown=new Set<T.Object3D>();scene.traverseVisible(o=>shown.add(o));const amber=scene.getObjectByName('FI-4 amber softboxes');
      draws.push({native:shell.geometry===geometry,amber:!!amber&&shown.has(amber),synthetic:shown.has(scene.getObjectByName('Warm floor return')!),
        other:shown.has(foreign),tex:target!.texture.magFilter,width:target!.width,height:target!.height,material:shell.material});
      if(die)throw Error('interrupted mirror draw');},renderLists:{get:()=>({opaque:[{object:shell}],transmissive:[],transparent:[]})}};
  const f=visitorFloorPass(()=>createHeartFloor(scene,organ,()=>blackGlassScreen(screen,section)),()=>isFloorRoute(screen,section));
  const draw=(s:string,chapter='',format='visitor')=>{screen=s;section=chapter;f.beforeSample(r as unknown as T.WebGLRenderer,camera,format);};
  const active=()=>({visible:f.painter?.describe().visible,amber:scene.getObjectByName('FI-4 amber softboxes')?.visible??false,ordinaryEnv:scene.environment===normalEnv});
  return {draw,draws,f,active,scene,camera,normalEnv,shell,geometry,r,foreign,target:()=>target,interrupt:()=>{die=true;},
    dispose(){f.dispose();normalEnv.dispose();shell.material.dispose();geometry.dispose();foreign.material.dispose();foreign.geometry.dispose();}};
}
describe('the application floor room at actual submission',()=>{
  it('Application floor screens keep B; case thumbnails and site chapters draw neither its floor nor its light.',()=>{
    const t=fixture();try{
      t.draw('FI-4');expect(t.active()).toEqual({visible:true,amber:true,ordinaryEnv:false});
      expect(t.draws[0]).toMatchObject({native:true,amber:true,synthetic:true,other:false,width:569,height:640,tex:T.LinearFilter,material:t.shell.material});
      t.draw('FI-4','','case-preview');expect(t.draws).toHaveLength(1);expect(t.active()).toEqual({visible:false,amber:false,ordinaryEnv:true});
      t.draw('FI-4');expect(t.draws.at(-1)).toEqual(t.draws[0]);
      for(const screen of ['FI-7','IN-2','FI-9']){
        const n=t.draws.length;t.draw(screen);expect(t.draws).toHaveLength(n+1);expect(t.active()).toEqual({visible:true,amber:true,ordinaryEnv:false});
        expect(t.draws.at(-1)).toEqual({native:true,amber:true,synthetic:true,other:false,width:569,height:640,tex:T.LinearFilter,material:t.shell.material});
        expect(t.shell.geometry).toBe(t.geometry);
      }
      t.draw('FI-4');const before=t.draws.length;
      for(const section of ['S-1','S-7']){t.draw('FI-4',section);expect(t.draws).toHaveLength(before);expect(t.active()).toEqual({visible:false,amber:false,ordinaryEnv:true});}
      t.draw('FI-4');expect(t.draws.at(-1)).toEqual(t.draws[0]);
    }finally{t.dispose();}
  });
  it('enters B directly on IN-2 and keeps a lowered mirror size across application floors and a thumbnail',()=>{
    const t=fixture();try{
      t.draw('IN-2');expect(t.draws[0]).toEqual({native:true,amber:true,synthetic:true,other:false,width:569,height:640,tex:T.LinearFilter,material:t.shell.material});expect(t.active()).toEqual({visible:true,amber:true,ordinaryEnv:false});
      t.f.setResolution(192);
      for(const [s,f] of [['FI-4','visitor'],['FI-4','case-preview'],['FI-7','visitor'],['FI-4','visitor']])t.draw(s,'',f);
      expect(t.draws.slice(1).map(d=>[d.height,d.native,d.tex])).toEqual([[192,true,T.LinearFilter],[192,true,T.LinearFilter],[192,true,T.LinearFilter]]);
    }finally{t.dispose();}
  });
  it('does not light a rejected sample or leave the renderer and other scene objects changed after a failed mirror',()=>{
    const t=fixture();try{
      t.draw('FI-4');t.camera.position.y=-100;t.draw('FI-4');expect(t.active()).toEqual({visible:false,amber:false,ordinaryEnv:true});
      t.camera.position.y=0;t.interrupt();expect(()=>t.draw('FI-4')).toThrow('interrupted mirror draw');
      expect(t.active()).toEqual({visible:false,amber:false,ordinaryEnv:true});expect(t.foreign.visible).toBe(true);
      expect(t.target()).toBe(null);expect(t.r.xr.enabled&&t.r.shadowMap.autoUpdate&&t.r.autoClear).toBe(true);
      expect(t.shell.geometry).toBe(t.geometry);
    }finally{t.dispose();}
  });
});
