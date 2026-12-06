import * as T from 'three';
import {outside,pixels,section,type Mesh,type Slice} from '../../app/sliceMesh';
import type {Painter,Triangles} from './contract';

// (across, depth, up) in a single oblique section frame. Depth increases
// toward the viewer. The clipping program, section contours and glass plane
// must use the same basis; none of them reads the camera or renderer.
const angle=.72, nx=Math.sin(angle),nz=Math.cos(angle);
const samples=160,size=224;
export function sectionMesh(name:string,{xyz,index}:Triangles):Mesh {
  const p=new Float32Array(xyz.length);
  for(let i=0;i<xyz.length;i+=3){
    p[i]=nz*xyz[i]-nx*xyz[i+2];p[i+1]=nx*xyz[i]+nz*xyz[i+2];p[i+2]=xyz[i+1];
  }
  return {name,xyz:p,idx:index};
}
export const station=(p:number)=>Math.round(samples*(.91-.63*Math.max(0,Math.min(1,(p-.08)/.76))));

// Scan-convert the exact contour pairs. The two sides of each material
// transition are kept distinct: outside is transparent, an open chamber
// shows its own back wall, and the intervening wall is filled. A fine edge
// is diagram ink, not a purported scan intensity or tissue measurement.
export function faceInk(s:Slice,n:number,rgba:Uint8Array){
  const v=pixels(s,n),mask=new Uint8Array(n*n);
  for(let i=0;i<mask.length;i++)mask[i]=v[4*i]===18?0:v[4*i]<100?2:1;
  for(let i=0;i<mask.length;i++){
    const k=4*i,wall=mask[i]===1,x=i%n,y=Math.floor(i/n);
    if(!wall){rgba[k+3]=0;continue;}
    const l=x?mask[i-1]:0,r=x<n-1?mask[i+1]:0,b=y?mask[i-n]:0,t=y<n-1?mask[i+n]:0;
    const edge=l===0||r===0||b===0||t===0,inside=l===2||r===2||b===2||t===2;
    rgba[k]=edge?239:inside?219:177;rgba[k+1]=edge?197:inside?157:96;rgba[k+2]=edge?162:inside?118:79;rgba[k+3]=255;
  }
  return rgba;
}
const cutaway:Painter={
  fullDetail:true,poster:.54,
  description:'An oblique plane cuts the stand-in atlas, showing its shell and chamber outlines. This is geometry, not a scan image.',
  enter(studio){
    const parts=studio.parts.filter(p=>p.id===outside||p.layer==='cavity');
    if(!parts.some(p=>p.id===outside)||!parts.some(p=>p.layer==='cavity'))throw Error('Incomplete cutaway atlas');
    const scans:Mesh[]=[],depth={value:0},owned=studio.own;
    for(const part of parts){
      const snap=part.snapshot(),outer=part.id===outside;scans.push(sectionMesh(part.id,snap));
      const g=owned(new T.BufferGeometry());
      g.setAttribute('position',new T.BufferAttribute(snap.xyz,3));g.setIndex(new T.BufferAttribute(snap.index,1));g.computeVertexNormals();
      const m=owned(new T.MeshStandardMaterial({color:outer?0x985e51:0x633f3c,side:outer?T.FrontSide:T.DoubleSide,roughness:outer?.56:.69}));
      m.onBeforeCompile=shader=>{
        shader.uniforms.cutDepth=depth;
        shader.vertexShader='varying float chapterDepth;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nchapterDepth=dot(position.xz,vec2('+nx.toFixed(9)+','+nz.toFixed(9)+'));');
        shader.fragmentShader='varying float chapterDepth;uniform float cutDepth;\n'+shader.fragmentShader
          .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(chapterDepth>cutDepth)discard;');
      };
      studio.group.add(new T.Mesh(g,m));
    }
    const face=new T.Group();face.rotation.y=angle;studio.group.add(face);
    const data=new Uint8Array(size*size*4),map=owned(new T.DataTexture(data,size,size));
    map.colorSpace=T.SRGBColorSpace;map.minFilter=map.magFilter=T.LinearFilter;
    const cap=new T.Mesh(owned(new T.PlaneGeometry(1,1)),owned(new T.MeshBasicMaterial({map,alphaTest:.45,side:T.DoubleSide})));
    face.add(cap);
    const shell=scans.find(m=>m.name===outside)!;
    let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
    for(let i=0;i<shell.xyz.length;i+=3){
      left=Math.min(left,shell.xyz[i]);right=Math.max(right,shell.xyz[i]);
      bottom=Math.min(bottom,shell.xyz[i+2]);top=Math.max(top,shell.xyz[i+2]);
    }
    const glassG=owned(new T.PlaneGeometry(right-left+7,top-bottom+7));
    const glass=new T.Mesh(glassG,owned(new T.MeshBasicMaterial({color:0xb6cfcd,side:T.DoubleSide,transparent:true,opacity:.055,depthWrite:false})));
    glass.position.set((left+right)/2,(top+bottom)/2,.1);face.add(glass);
    const edge=new T.LineSegments(owned(new T.EdgesGeometry(glassG)),owned(new T.LineBasicMaterial({color:0xb3c8c4,transparent:true,opacity:.4,depthWrite:false})));
    edge.position.copy(glass.position);face.add(edge);
    let last=-1;
    return {update({progress}){
      const idx=station(progress);if(idx===last)return;last=idx;
      const cut=section(scans,idx,samples);
      depth.value=cut.y;face.position.set(nx*cut.y,0,nz*cut.y);
      cap.scale.set(2*cut.rad,2*cut.rad,1);faceInk(cut,size,data);map.needsUpdate=true;
      // Only lease the exterior. The host restores the original exactly,
      // including its live tissue and beat, when a non-visitor sample is taken
      // or when the chapter ends. This study itself is in atlas rest space.
      studio.visible(outside,false);
    }};
  }
};
export default cutaway;
