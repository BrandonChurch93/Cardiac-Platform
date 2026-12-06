import * as T from 'three';
import {outside,pixels,section,type Mesh,type Slice} from '../../app/sliceMesh';
import {sectionNormal,sectionMesh,sectionBands} from '../../core/atlas-section';
export {sectionMesh,sectionBands} from '../../core/atlas-section';
import type {Painter} from './contract';

const [nx,,nz]=sectionNormal;
const samples=160;
export const station=(p:number)=>Math.round(samples*(.97-.31*Math.max(0,Math.min(1,(p-.08)/.76))));

// Raster reference for cross-checking the vector section. The two sides of each material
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
// A repeatable cut-muscle finish in millimetres. This is presentation grain,
// never a claim about measured fibre orientation.
function muscleMap(){
  const n=192,bytes=new Uint8Array(n*n*4),tau=Math.PI*2;
  const hash=(x:number,y:number)=>{let h=Math.imul(x+17,73856093)^Math.imul(y+51,19349663);h=Math.imul(h^(h>>>16),2246822519);return (h>>>0)/4294967296;};
  function field(u:number,v:number,w:number,h:number){
    const x=(u-Math.floor(u))*w,y=(v-Math.floor(v))*h,ix=Math.floor(x),iy=Math.floor(y);
    let a=x-ix,b=y-iy;a=a*a*(3-2*a);b=b*b*(3-2*b);
    const q=(dx:number,dy:number)=>hash((ix+dx)%w,(iy+dy)%h);
    return (q(0,0)*(1-a)+q(1,0)*a)*(1-b)+(q(0,1)*(1-a)+q(1,1)*a)*b;
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const u=i/n,v=j/n,curl=.023*Math.sin(tau*u)+.037*field(u,v,3,3);
    const fine=field(u,v+u+curl,11,91),bundle=field(u,v+u+curl,6,28),broad=field(u,v,5,5);
    const g=.30*broad+.45*bundle+.25*fine,k=4*(i+n*j);
    bytes[k]=135+59*g;bytes[k+1]=45+40*g;bytes[k+2]=44+32*g;bytes[k+3]=255;
  }
  const map=new T.DataTexture(bytes,n,n);map.colorSpace=T.SRGBColorSpace;
  map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
}
const cutaway:Painter={
  fullDetail:true,poster:.54,
  description:'An oblique plane cuts the stand-in atlas, showing its shell and chamber outlines. This is geometry, not a scan image.',
  enter(studio){
    const parts=studio.parts.filter(p=>p.id===outside||p.layer==='cavity');
    if(!parts.some(p=>p.id===outside)||!parts.some(p=>p.layer==='cavity'))throw Error('Incomplete cutaway atlas');
    const scans:Mesh[]=[],depth={value:0},owned=studio.own,setShell=studio.cutSkin(outside,sectionNormal);
    for(const part of parts){
      const snap=part.snapshot(),outer=part.id===outside;scans.push(sectionMesh(part.id,snap));
      if(outer)continue;
      const g=owned(new T.BufferGeometry());
      g.setAttribute('position',new T.BufferAttribute(snap.xyz,3));g.setIndex(new T.BufferAttribute(snap.index,1));g.computeVertexNormals();
      const m=owned(new T.MeshPhysicalMaterial({color:0x71352f,side:T.DoubleSide,roughness:.75,specularIntensity:.27,clearcoat:.06,clearcoatRoughness:.52}));
      m.onBeforeCompile=shader=>{
        shader.uniforms.cutDepth=depth;
        shader.vertexShader='varying float chapterDepth;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nchapterDepth=dot(position.xz,vec2('+nx.toFixed(9)+','+nz.toFixed(9)+'));');
        shader.fragmentShader='varying float chapterDepth;uniform float cutDepth;\n'+shader.fragmentShader
          .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(chapterDepth>cutDepth)discard;')
          .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nfloat recess=mix(.88,.16,smoothstep(0.,20.,cutDepth-chapterDepth));reflectedLight.directDiffuse*=recess;reflectedLight.indirectDiffuse*=recess;reflectedLight.directSpecular*=recess;');
      };
      studio.followTissueBeat(m);
      studio.group.add(new T.Mesh(g,m));
    }
    const face=new T.Group();studio.group.add(face);
    const map=owned(muscleMap()),g=owned(new T.BufferGeometry());
    const cutMaterial=owned(new T.MeshPhysicalMaterial({map,side:T.DoubleSide,flatShading:true,roughness:.65,clearcoat:.16,clearcoatRoughness:.42}));
    cutMaterial.onBeforeCompile=shader=>{
      shader.vertexShader='attribute vec2 rimMm;varying vec2 vCutRim;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nvCutRim=rimMm;');
      shader.fragmentShader='varying vec2 vCutRim;\n'+shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\nfloat r=min(vCutRim.x,vCutRim.y);float w=clamp(fwidth(r),.03,.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.45,.19,.13),.64*(1.-smoothstep(.10,.36+w,r)));')
        .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*.38;');
    };
    studio.followTissueBeat(cutMaterial);face.add(new T.Mesh(g,cutMaterial));
    let last=-1;
    return {update({progress}){
      const idx=station(progress);if(idx===last)return;last=idx;
      const cut=section(scans,idx,samples);
      depth.value=cut.y;setShell(cut.y);
      const bands=sectionBands(cut);
      g.dispose();g.setAttribute('position',new T.BufferAttribute(bands.pos,3));g.setAttribute('uv',new T.BufferAttribute(bands.uv,2));
      g.setAttribute('rimMm',new T.BufferAttribute(bands.rim,2));g.computeVertexNormals();g.computeBoundingSphere();
      studio.visible(outside,false);
    }};
  }
};
export default cutaway;
