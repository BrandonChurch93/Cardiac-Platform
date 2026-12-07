import * as T from 'three';
import {createHeartFloor} from './heart-floor';
import {blackGlass,blackGlassVertex} from './black-glass';
import {paintedRing} from './black-glass-fit';

type Surface=T.Mesh<T.BufferGeometry,T.Material|T.Material[]>;
const outside='Fused epicardium and outflow walls';
const chamberMatches=new WeakMap<T.BufferGeometry,boolean>();
function isChamber(g:T.BufferGeometry,organ:T.Group){
  if(chamberMatches.has(g))return chamberMatches.get(g)!;
  const pos=g.getAttribute('position')?.array,idx=g.index?.array;let match=false;
  // S-3 uses copies of the registered cavity arrays. Check them once, not
  // material class or display name: a glass cutting pane is not anatomy.
  if(pos&&idx)organ.traverse(o=>{const m=o as Surface;if(match||!m.isMesh||m.userData.layer!=='cavity')return;
    const p=m.geometry.getAttribute('position')?.array,i=m.geometry.index?.array;
    if(p?.length===pos.length&&i?.length===idx.length&&pos.every((v,k)=>v===p[k])&&idx.every((v,k)=>v===i[k]))match=true;
  });chamberMatches.set(g,match);return match;
}
/** The chapter host finalizes its leased visibility and draw ranges before the
 * ordinary fixture's beforeSample. Borrow only presented anatomy at that point. */
export function chapterTissue(organ:T.Group,section:string){
  const surfaces:Surface[]=[],shell=organ.getObjectByName(outside) as Surface;
  const group=organ.getObjectByName('Story '+section);
  organ.traverseVisible(o=>{const m=o as Surface;if(!m.isMesh)return;
    if(m.userData.restSpace==='heart-local millimetres'&&typeof m.userData.layer==='string'){surfaces.push(m);return;}
    let node=m.parent;while(node&&node!==group)node=node.parent;if(!node)return;
    if(section==='S-2'&&((m.material===shell.material&&m.geometry.getAttribute('position')===shell.geometry.getAttribute('position'))||m.name==='Unassembled section cap'))surfaces.push(m);
    if(section==='S-3'&&!Array.isArray(m.material)&&(m.material as T.MeshStandardMaterial).isMeshStandardMaterial&&
       (m.geometry===shell.geometry||m.geometry.hasAttribute('rimMm')||isChamber(m.geometry,organ)))surfaces.push(m);
    if(section==='S-5'&&(m.name==='Selected anterior artery'||m.name==='Atlas arterial flow layer'))surfaces.push(m);
  });return surfaces;
}

export function chapterFootprint(host:HTMLElement){
  const ring=paintedRing(host),root=host.closest('main[data-active-section]'),foot=root?.querySelector('[data-current] .pb-chapter-foot');
  if(!ring||!foot)return null;
  const box=host.getBoundingClientRect(),end=foot.getBoundingClientRect().top-box.top;
  const bottom=(1+ring[1]+ring[3])*box.height/2;
  if(end-bottom<Math.ceil(.018*box.height+2))return null;
  return {ring,end:(end-2)/box.height};
}

/** One existing mirror helper and one pool receiver. The helper owns a
 * private pass; the visitor scene never acquires the workspace environment,
 * bounce, or spotlights. No material or buffer of the visible heart is edited. */
export function createChapterFloor(scene:T.Scene,organ:T.Group,host:HTMLElement,section:()=>string){
  const shell=organ.getObjectByName(outside) as Surface,rig=organ.parent?.getObjectByName('R4-F study rig');
  if(!shell||!rig)throw Error('Missing native chapter mirror source');
  function make(capacity:number){
    const pass=new T.Scene(),group=new T.Group(),lightBank=new T.Group();pass.add(group,lightBank);lightBank.name=rig!.name;
    const lights:{from:T.Light,to:T.Light}[]=[];
    rig!.traverse(o=>{const from=o as T.Light;if(!from.isLight)return;const to=from.clone(false);to.matrixAutoUpdate=false;
      lightBank.add(to);lights.push({from,to});});
    const reference=new T.Mesh(shell.geometry,shell.material);reference.name=outside;reference.userData={...shell.userData};reference.visible=false;
    group.matrixAutoUpdate=false;group.add(reference);
    const slots=Array.from({length:capacity},()=>{const p=new T.Mesh(shell.geometry,shell.material);
      p.userData={...shell.userData};p.matrixAutoUpdate=false;p.visible=false;group.add(p);return p;});
    const floor=createHeartFloor(pass,group);floor.resolution=256;
    const receiver=pass.getObjectByName('FI-4 rough floor · heart only') as T.Mesh<T.PlaneGeometry,T.ShaderMaterial>;
    receiver.name='Wide chapter · pool and heart reflection';scene.add(receiver);
    // Same B pool program, plane, fit reference, real depth/colour target and
    // rough specular samples as the workspace, without its main-scene rig.
    const mat=receiver.material;mat.vertexShader=blackGlassVertex;mat.fragmentShader=blackGlass;
    const tex=mat.uniforms.heartMap.value as T.Texture;tex.minFilter=tex.magFilter=T.LinearFilter;
    return {pass,group,lights,slots,floor,receiver};
  }
  let owned:ReturnType<typeof make>|undefined,enabled=false,size=256;
  const inv=new T.Matrix4(),drop=()=>{if(!owned)return;scene.remove(owned.receiver);owned.floor.dispose();for(const {to} of owned.lights)to.dispose();owned=undefined;};
  return {get enabled(){return enabled;},set enabled(on:boolean){enabled=on;if(!on&&owned)owned.floor.enabled=false;},
    get resolution(){return size;},set resolution(n:number){size=Math.min(256,n);if(owned)owned.floor.resolution=size;},
    sample(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera){
      const bounds=enabled?chapterFootprint(host):null;
      if(!bounds){if(owned)owned.floor.enabled=false;return;}
      const s=section(),sources=chapterTissue(organ,s);
      if(!owned||sources.length>owned.slots.length){drop();owned=make(Math.max(12,sources.length));owned.floor.resolution=size;}
      const {group,lights,pass,slots,floor,receiver}=owned;
      organ.updateWorldMatrix(true,true);group.matrix.copy(organ.matrixWorld);inv.copy(group.matrix).invert();
      for(let i=0;i<slots.length;i++){const p=slots[i],source=sources[i];p.visible=!!source;if(!source)continue;
        p.geometry=source.geometry;p.material=source.material;p.name=source.name||'Presented '+s+' tissue';
        p.matrix.multiplyMatrices(inv,source.matrixWorld);p.frustumCulled=source.frustumCulled;p.renderOrder=source.renderOrder;}
      for(const {from,to} of lights){from.updateWorldMatrix(true,false);to.matrix.copy(from.matrixWorld);to.intensity=from.intensity;to.color.copy(from.color);to.visible=from.visible;}
      pass.environment=scene.environment;
      const u=receiver.material.uniforms,k=1/Math.tan(camera.fov*Math.PI/360);
      u.poolRing.value.fromArray(bounds.ring);u.poolReference.value.set(290*Math.tan(35*Math.PI/360)*k,k/camera.aspect,k);
      // The app's open-shell attenuation compensates for an absent section
      // face. Here the actual presented section face participates instead.
      u.glassClip.value.set(0,bounds.end);floor.enabled=true;floor.sample(renderer,camera);
    },dispose:drop};
}
