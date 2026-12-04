import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import postcss from 'postcss';
import * as T from 'three';
import config from '../config/showcase.json';
import {makeAtlasWith} from '../src/world/heart/atlas-scene';
import {readFields} from '../src/world/heart/read-fields';
import {readProjection} from '../src/world/heart/read-projection';
import {isFloorRoute} from '../src/core/visitorFloor';
import light from 'virtual:first-heart/light';
import full from 'virtual:first-heart/full';

const native=readFileSync('index.html','utf8').match(/<style data-first-site-room>([\s\S]*?)<\/style>/)?.[1]??'';
const css=postcss.parse(readFileSync('src/ui/room.module.css','utf8')+'\n'+native);
const active='[data-active-section="S-1"]>div:has(>figure):has(#priorbeat-heart[data-surface-detail]):has(canvas)';
function values(selector:string,prop:string){
  const found:{value:string,guard:string}[]=[];
  css.walkRules(r=>{if(!r.selectors.includes(selector))return;
    r.walkDecls(prop,d=>{found.push({value:d.value,guard:r.parent?.type==='atrule'?String((r.parent as {params:string}).params):''});});});
  return found;
}
it('gives the mounted S-1 specimen the enclosing sticky room as backdrop; the general figure remains isolated',()=>{
  expect(values('.stage','isolation')).toContainEqual({value:'isolate',guard:''});
  expect(values(active+'>figure','isolation')).toEqual([{value:'auto',guard:''}]);
});
it('uses the exact viewport-fixed Story paint only above the phone breakpoint, preserving the local phone room',()=>{
  expect(values('.story','background-attachment')).toContainEqual({value:'fixed',guard:''});
  expect(values(active,'background')).toEqual([{value:'inherit',guard:'(width > 650px)'}]);
  expect(values('.stickyStage','background')).toContainEqual({guard:'(max-width:650px)',value:expect.stringContaining('ellipse at 50% 66%')});
});
it('neither light nor full includes room geometry filling the aperture; a synthetic full-aperture plane invalidates the same test',()=>{
  const scene=new T.Scene(),atlas=makeAtlasWith(T,scene,config,{heavy:false},readFields(T,light[1],light[2]),readProjection(T,light[0]));
  const w=652,h=607,aspect=w/h,cam=new T.PerspectiveCamera(config.camera.fovDeg.max,aspect,1,1600);
  cam.position.set(0,0,290*Math.tan(35*Math.PI/360)/Math.tan(cam.fov*Math.PI/360));
  cam.lookAt(0,0,0);cam.updateMatrixWorld();atlas.resize(aspect);scene.updateMatrixWorld(true);
  const visible=()=>{const out:T.Mesh[]=[];scene.traverseVisible(o=>{if(o instanceof T.Mesh)out.push(o);});return out;};
  function footprint(t:number){
    const b=new T.Box2(),p=new T.Vector3(),v=new T.Vector2();
    for(const obj of visible()){const pos=obj.geometry.getAttribute('position');
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i);if(obj.userData.layer)atlas.pointAtTime(p,t,p);
        p.applyMatrix4(obj.matrixWorld).project(cam);b.expandByPoint(v.set(p.x,p.y));
      }}return b;
  }
  try{
    for(const detail of ['light','full']){
      if(detail==='full')atlas.refine(readFields(T,full[1],full[2]),readProjection(T,full[0]));
      expect(visible().map(o=>o.name)).toEqual(['Fused epicardium and outflow walls']);
      expect(isFloorRoute('FI-4','S-1',true)).toBe(false);expect(isFloorRoute('FI-4','',true)).toBe(true);
      for(const t of [0,.16,.32,.5]){
        const b=footprint(t);expect(b.min.x).toBeGreaterThan(-.9);expect(b.max.x).toBeLessThan(.9);
        expect(b.min.y).toBeGreaterThan(-.95);expect(b.max.y).toBeLessThan(.95);
        if(t===0)console.log(JSON.stringify({detail,visibleMeshes:visible().length,slot:[w,h],modelNDC:[b.min.toArray(),b.max.toArray()]}));
      }
    }
    const sheet=new T.Mesh(new T.PlaneGeometry(2000,2000),new T.MeshBasicMaterial());scene.add(sheet);scene.updateMatrixWorld(true);
    sheet.visible=false;const excluded=footprint(0);expect(excluded.min.x).toBeGreaterThan(-.9);expect(excluded.max.x).toBeLessThan(.9);
    sheet.visible=true;
    const fills=footprint(0);expect(fills.min.x).toBeLessThan(-1);expect(fills.max.x).toBeGreaterThan(1);
    expect(fills.min.y).toBeLessThan(-1);expect(fills.max.y).toBeGreaterThan(1);
    scene.remove(sheet);sheet.geometry.dispose();sheet.material.dispose();
  }finally{atlas.dispose();}
});
