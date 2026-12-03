import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
import {runInNewContext} from 'node:vm';
import * as T from 'three';
import {it,expect} from 'vitest';
import config from '../config/showcase.json';
import provenance from '../src/world/heart/atlas-members.json';
import {firstDocument} from '../src/site/first-document';
import {makeAtlasWith} from '../src/world/heart/atlas-scene';
import {readAtlas} from '../src/world/heart/read-atlas';
import {readFields} from '../src/world/heart/read-fields';
import {readProjection} from '../src/world/heart/read-projection';
import {detailAfterLight} from '../src/core/first-detail-step';
import light from 'virtual:first-heart/light';
import full from 'virtual:first-heart/full';

const source=(name:string)=>readFileSync('src/world/heart/'+name);
const digest=(a:ArrayBufferView)=>createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
const geometry=(g:T.BufferGeometry)=>Object.fromEntries(Object.entries({...g.attributes,index:g.index!}).map(([k,a])=>
  [k,[a.array.constructor.name,a.itemSize,a.normalized,a.count,digest(a.array)]]));
it('projects every original mesh, index, vertex, normal, weight and crown byte into exactly one stage',()=>{
  const glb=source('cardiac-atlas.glb');expect(digest(glb)).toBe(provenance.derivedGlbSHA256);
  const original=readAtlas(T,glb),early=readProjection(T,light[0]),late=readProjection(T,full[0]);
  expect(early.map(m=>m.name)).toEqual(['Fused epicardium and outflow walls']);
  expect(late.filter(m=>m.layer==='cavity').map(m=>m.name)).toEqual(['LV','RV','RA','LA']);
  expect(late.filter(m=>['vein','artery'].includes(m.layer))).toHaveLength(61);
  const all=[...early,...late];expect(all).toHaveLength(original.length);
  for(const o of original){
    const same=all.filter(m=>m.name===o.name&&m.layer===o.layer);
    expect(same,o.name).toHaveLength(1);expect(geometry(same[0].g),o.name).toEqual(geometry(o.g));
  }
});
it('does not request the second body before a light paint opportunity, replace a disposed scene, or report a failed redraw as full',async()=>{
  for(const outcome of ['good','load-fails','draw-fails','departed']){
    const calls:string[]=[],frames:(()=>void)[]=[];let alive=true,release!:()=>void;
    const gate=new Promise<void>(r=>{release=r});
    detailAfterLight(f=>frames.push(f),async()=>{calls.push('request');if(outcome==='load-fails')throw Error('missing remainder');return 'maps';},
      gate,()=>alive,()=>{calls.push('refine','redraw');if(outcome==='draw-fails')throw Error('no draw');calls.push('full')},()=>calls.push('light-only'));
    expect(calls).toEqual([]);frames.shift()!();expect(calls).toEqual([]);const done=frames.shift()!();
    expect(calls).toEqual(['request']);if(outcome==='departed')alive=false;
    release();await done;
    expect(calls).toEqual(outcome==='good'?['request','refine','redraw','full']:outcome==='load-fails'?['request','light-only']:
      outcome==='draw-fails'?['request','refine','redraw','light-only']:['request']);
  }
});
it('lifts the same two coarse source mips to the complete original RGBA fields without changing mesh, shader, rig, scale or beat',()=>{
  const data=readProjection(T,light[0]),fields=readFields(T,light[1],light[2]);
  const scene=new T.Scene(),atlas=makeAtlasWith(T,scene,config,{heavy:false},fields,data);
  atlas.resize(.724);atlas.update(.317);
  const mesh=atlas.organ.getObjectByName('Fused epicardium and outflow walls') as T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>;
  const copy={mesh,g:mesh.geometry,mat:mesh.material,rig:atlas.root.getObjectByName('R4-F study rig'),env:scene.environment,scale:atlas.organ.scale.toArray()};
  const shader={uniforms:{} as Record<string,{value:any}>,vertexShader:'',fragmentShader:''};
  mesh.material.onBeforeCompile(shader as never,{} as never);
  const pulse=shader.uniforms.heartSignal.value.toArray();
  for(const [name,key] of [['membrane','heartLamina'],['vascular','heartTree']] as const){
    // Independent repeated 2x2 integer mean, including spot checks of every
    // output channel, not simply a hash produced by the packing function.
    const src=source(name+'.field'),w=src.readUInt16LE(0),h=src.readUInt16LE(2),rgba=inflateSync(src.subarray(4));
    const tex=shader.uniforms[key].value.image;
    expect([tex.width,tex.height]).toEqual([w/16,h/16]);
    function mean(x:number,y:number,c:number,n:number):number{
      if(n===0)return rgba[(y*w+x)*4+c];
      const step=1<<(n-1);return Math.round((mean(x,y,c,n-1)+mean(x+step,y,c,n-1)+mean(x,y+step,c,n-1)+mean(x+step,y+step,c,n-1))/4);
    }
    for(let y=0;y<tex.height;y++)for(let x=0;x<tex.width;x++)for(let c=0;c<4;c++)
      if(tex.data[(y*tex.width+x)*4+c]!==mean(x*16,y*16,c,4))throw Error('Incorrect '+name+' mip at '+[x,y,c]);
  }
  atlas.refine(readFields(T,full[1],full[2]),readProjection(T,full[0]));
  for(const [name,key] of [['membrane','heartLamina'],['vascular','heartTree']] as const){
    const src=source(name+'.field'),tex=shader.uniforms[key].value.image;
    expect([tex.width,tex.height]).toEqual([src.readUInt16LE(0),src.readUInt16LE(2)]);
    expect(digest(tex.data)).toBe(digest(inflateSync(src.subarray(4))));
  }
  expect(atlas.organ.getObjectByName(mesh.name)).toBe(copy.mesh);expect(mesh.geometry).toBe(copy.g);expect(mesh.material).toBe(copy.mat);
  expect(atlas.root.getObjectByName('R4-F study rig')).toBe(copy.rig);expect(scene.environment).toBe(copy.env);
  expect(atlas.organ.scale.toArray()).toEqual(copy.scale);expect(shader.uniforms.heartSignal.value.toArray()).toEqual(pulse);
  expect(atlas.describe()).toMatchObject({chamberCount:4,isolatableCoronaryMeshes:61});expect(atlas.cavities.visible||atlas.vessels.visible).toBe(false);
  atlas.dispose();
});
it('ships the actual eight chapter destinations before JS and yields the decorative line to native input',()=>{
  const markup=firstDocument(),html=readFileSync('index.html','utf8');
  for(const s of config.site.sections)expect(markup).toContain('id="'+s.code.toLowerCase()+'"');
  expect(markup).toContain('href="/app/cases/"');expect(markup).toContain(config.site.sections[0].headline);
  const boot=html.match(/<body>\s*<script>([\s\S]*?)<\/script>/)![1];
  for(const path of ['/','/#s-2','/app/','/?fixture=atlas','/?mode=capture','/probe/']){
    const win=new EventTarget(),doc=new EventTarget();let armed=false,removed=false;
    Object.assign(doc,{documentElement:{setAttribute(){armed=true;}},getElementById:()=>({remove(){removed=true;}})});
    runInNewContext(boot,{location:new URL(path,'https://local.invalid'),document:doc,window:win,URLSearchParams,AbortController});
    expect(armed,path).toBe(path==='/');
    const scroll=new Event('scroll',{cancelable:true});expect(win.dispatchEvent(scroll)).toBe(true);
    expect(removed,path).toBe(path==='/');expect(scroll.defaultPrevented).toBe(false);
  }
  expect(html).toMatch(/#pb-first-line\{[^}]*pointer-events:none/);
  expect(html).toMatch(/animation:pb-beat 1400ms ease-out 1 forwards/);
  expect(html).toContain('prefers-reduced-motion:reduce');
});
