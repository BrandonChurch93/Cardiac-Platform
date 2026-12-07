import * as T from 'three';
import {bounds,outside,pixels,section,type Mesh,type Slice} from '../../app/sliceMesh';
import {createCutMuscleFinish} from '../../core/atlas-section-skin';
import {sectionNormal,sectionMesh,sectionBands} from '../../core/atlas-section';
export {sectionMesh,sectionBands} from '../../core/atlas-section';
import type {Painter} from './contract';

const [nx,,nz]=sectionNormal;
const samples=160;
const whole=samples+1;
export function station(p:number){
  if(p<.08)return Math.round(whole+(Math.round(samples*.97)-whole)*Math.max(0,p)/.08);
  if(p<=.685){
    // Keep the entrance and the .54 poster. Advance the remaining opening
    // smoothly so the deepest physical section is reached by .675.
    const t=Math.max(0,Math.min(1,(p-.54)/(.675-.54)));
    const opening=p+(.84-.675)*t*t*(3-2*t);
    return Math.round(samples*(.97-.31*Math.min(1,(opening-.08)/.76)));
  }
  const u=Math.min(1,(p-.685)/.30),deep=Math.round(samples*.66);
  return Math.round(deep+(whole-deep)*u*u*(3-2*u));
}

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
      const m=owned(new T.MeshPhysicalMaterial({color:0x5c2d2e,side:T.DoubleSide,roughness:.60,specularIntensity:.33,clearcoat:.105,clearcoatRoughness:.41}));
      m.onBeforeCompile=shader=>{
        shader.uniforms.cutDepth=depth;
        shader.vertexShader='varying float chapterDepth;\n'+shader.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nchapterDepth=dot(position.xz,vec2('+nx.toFixed(9)+','+nz.toFixed(9)+'));');
        shader.fragmentShader='varying float chapterDepth;uniform float cutDepth;\n'+shader.fragmentShader
          .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(chapterDepth>cutDepth)discard;')
          .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nfloat recess=mix(.81,.125,smoothstep(0.,20.,cutDepth-chapterDepth));reflectedLight.directDiffuse*=recess;reflectedLight.indirectDiffuse*=recess;reflectedLight.directSpecular*=recess;');
      };
      studio.followTissueBeat(m);
      studio.group.add(new T.Mesh(g,m));
    }
    const face=new T.Group();studio.group.add(face);
    const finish=createCutMuscleFinish(T),g=owned(new T.BufferGeometry());
    owned(finish.map);const cutMaterial=owned(finish.material);
    studio.followTissueBeat(cutMaterial);face.add(new T.Mesh(g,cutMaterial));
    // A clear sheet is an independent object, not another cut or an image
    // over the canvas. Its normal and depth are the shell's exact plane.
    // Keep the glass independent of the beat; it is the cutting instrument.
    const shape=parts.find(p=>p.id===outside)!.snapshot().xyz;
    let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
    for(let i=0;i<shape.length;i+=3){l=Math.min(l,shape[i]);r=Math.max(r,shape[i]);b=Math.min(b,shape[i+1]);t=Math.max(t,shape[i+1]);}
    const left=l-4,right=r+4,bottom=b+6,top=t-23,w=(right-left)/nz,h=top-bottom,mid=(right+left)/2;
    const glassMaterial=owned(new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
      uniforms:{sizeMm:{value:new T.Vector2(w,h)}},
      vertexShader:'varying vec2 vGlass;void main(){vGlass=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 vGlass;uniform vec2 sizeMm;void main(){
        vec2 p=(vGlass-.5)*sizeMm,corner=abs(p)-(sizeMm*.5-.85);
        float d=.85-(length(max(corner,0.))+min(max(corner.x,corner.y),0.));
        // Screen-space thickness: the edge stays a hairline even on the near end
        // of the oblique plane. Reflections follow that edge, never the clear face.
        float px=d/max(fwidth(d),.0001);
        vec2 cornerDist=(vGlass-vec2(.045,1.))*vec2(12.,17.);
        float upper=exp(-dot(cornerDist,cornerDist));
        float topEdge=smoothstep(.97,.995,vGlass.y);
        float footEdge=1.-smoothstep(.005,.03,vGlass.y);
        float alongFoot=(vGlass.x-.24)*2.8;
        float foot=footEdge*(.13+.20*exp(-alongFoot*alongFoot));
        float ends=pow(abs(vGlass.y*2.-1.),3.);
        float light=.014+.052*ends+.065*topEdge+foot+.50*upper;
        float hair=smoothstep(-.4,.28,px)*(1.-smoothstep(.40,1.28+.28*upper,px));
        float alpha=hair*light;
        if(alpha<=0.)discard;
        gl_FragColor=vec4(vec3(.81,.85,.87),alpha);
        #include <colorspace_fragment>
      }`}));
    const glass=new T.Mesh(owned(new T.PlaneGeometry(w,h)),glassMaterial);
    glass.name='Registered oblique section glass';glass.rotation.y=Math.atan2(nx,nz);glass.renderOrder=4;studio.group.add(glass);
    const wide=typeof matchMedia==='function'?matchMedia('(min-width:1024px)'):null;
    const beyond=bounds(scans).high+.001;let last=-1;
    return {update({progress}){
      const idx=station(progress);glass.visible=!!wide?.matches&&idx!==whole;
      if(idx===last)return;
      // The final endpoint is outside the series, not the midpoint of slice
      // 160. Stop borrowing the shell before the chapter host releases us.
      if(idx===whole||last===whole)for(const child of studio.group.children)child.visible=idx!==whole;
      last=idx;
      if(idx===whole){depth.value=beyond;setShell(beyond);studio.visible(outside,true);return;}
      const cut=section(scans,idx,samples);
      glass.visible=!!wide?.matches;glass.position.set(mid,(bottom+top)/2,(cut.y-nx*mid)/nz);
      depth.value=cut.y;setShell(cut.y);
      const bands=sectionBands(cut);
      g.dispose();g.setAttribute('position',new T.BufferAttribute(bands.pos,3));g.setAttribute('uv',new T.BufferAttribute(bands.uv,2));
      g.setAttribute('rimMm',new T.BufferAttribute(bands.rim,2));g.computeVertexNormals();g.computeBoundingSphere();
      studio.visible(outside,false);
    }};
  }
};
export default cutaway;
