import * as T from 'three';
import {bounds,outside,pixels,section,type Mesh} from '../../app/sliceMesh';
import {config} from '../../app/routes';
import type {Painter,Triangles} from './contract';
import './S-2.css';

const clamp=(v:number)=>Math.max(0,Math.min(1,v)),bins=160;
// The plate is a window onto a representative atlas section, not patient
// imagery. Its rim, film base and grain never contribute to the tissue mask.
function plateFilm(src:Uint8ClampedArray,n:number){
  const dst=new Uint8Array(src.length),edge=new Float32Array(n*n);
  const mask=(i:number)=>src[4*i]===18?0:src[4*i]<100?1:2;
  for(let i=0;i<edge.length;i++)edge[i]=i<n||i%n===0||mask(i)!==mask(i-1)||mask(i)!==mask(i-n)?0:n;
  for(let i=n+1;i<edge.length;i++)edge[i]=Math.min(edge[i],edge[i-1]+1,edge[i-n]+1,edge[i-n-1]+1.414);
  for(let i=edge.length-n-2;i>=0;i--)edge[i]=Math.min(edge[i],edge[i+1]+1,edge[i+n]+1,edge[i+n+1]+1.414);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=4*(y*n+x),v=src[k],u=x/(n-1),t=y/(n-1),grain=((Math.imul(x+11,1274126177)^Math.imul(y+9,1597334677))>>>27)/31;
    const corner=Math.hypot(Math.max(0,Math.abs(u-.5)-.462),Math.max(0,Math.abs(t-.5)-.462));
    const rim=Math.min(u,t,1-u,1-t,.038-corner),inset=rim>.008;
    const dark=v===18,d=edge[y*n+x],boundary=Math.exp(-d*.30);
    const light=!inset?136+88*(1-t):dark?18+10*u+7*grain+23*boundary:v<100?30+15*grain+30*boundary:
      88+79*boundary+2.7*Math.min(d,17)+18*grain+9*Math.sin(x*.18+y*.09+d*.43);
    dst[k]=light;dst[k+1]=light+1;dst[k+2]=light+2;dst[k+3]=rim<0?0:!inset?220:dark?191:244;
  }
  return dst;
}
// Counting sort the genuine triangles by their highest vertex. A growing
// prefix reveals only original triangles below the assembly front.
export function assemblyOrder(part:Triangles,low:number,high:number){
  const {index,xyz}=part,n=index.length/3,band=new Uint8Array(n),ends=new Uint32Array(bins+1);
  for(let i=0;i<n;i++){
    const j=i*3,y=Math.max(xyz[index[j]*3+1],xyz[index[j+1]*3+1],xyz[index[j+2]*3+1]);
    band[i]=Math.min(bins-1,Math.floor(bins*clamp((y-low)/(high-low))));ends[band[i]+1]++;
  }
  for(let i=1;i<=bins;i++)ends[i]+=ends[i-1];
  const offsets=ends.slice(),ordered=new Uint32Array(index.length);
  for(let i=0;i<n;i++){const j=i*3,k=3*offsets[band[i]]++;ordered[k]=index[j];ordered[k+1]=index[j+1];ordered[k+2]=index[j+2];}
  return {ordered,count:(p:number)=>ends[Math.floor(bins*clamp(p))]};
}
export const scanPainter:Painter={
  fullDetail:true,poster:.48,description:'Representative sections of the invented case atlas assemble into its heart. These are not patient scan images.',
  enter(studio){
    const shell=studio.parts.find(p=>p.id===outside);if(!shell)throw Error('No indexed exterior');
    const meshes:Mesh[]=studio.parts.filter(p=>p===shell||p.layer==='cavity').map(p=>{
      const {xyz,index}=p.snapshot();return {name:p.id,xyz,idx:index};
    });
    const exterior=meshes.find(m=>m.name===outside)!;
    const {low,high}=bounds(meshes),sort=assemblyOrder({xyz:exterior.xyz,index:exterior.idx},low,high),draw=studio.skin(shell.id,sort.ordered);
    const count=config.cases.wren.scans.mri.slices.value,size=80,n=14;
    const band=typeof matchMedia==='function'?matchMedia('(min-width:1024px)'):null;
    const pane=studio.own(new T.PlaneGeometry(43,48));
    // Skin and cap partition ONE ordered index at the identical triangle.
    // Their edge is shared even between sample stations and during a beat.
    let crown:T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>|undefined;
    const cap=()=>{
      if(crown)return crown;
      const g=studio.own(new T.BufferGeometry());
      g.setAttribute('position',new T.BufferAttribute(exterior.xyz,3));g.setIndex(new T.BufferAttribute(sort.ordered,1));g.computeVertexNormals();
      const m=studio.own(new T.MeshPhysicalMaterial({color:0x292c2d,roughness:.48,metalness:.18,clearcoat:.22,clearcoatRoughness:.44}));
      m.onBeforeCompile=s=>{
        s.vertexShader='varying float scanY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nscanY=position.y;');
        s.fragmentShader='varying float scanY;\n'+s.fragmentShader.replace('#include <opaque_fragment>',
          'float d=abs(fract(scanY/6.4+.5)-.5)*6.4;float aa=clamp(fwidth(scanY),.08,.65);float ink=1.-smoothstep(.085,.085+aa,d);outgoingLight=mix(outgoingLight,vec3(.69,.72,.72),ink*.86);\n#include <opaque_fragment>');
      };
      const artery=studio.parts.find(p=>p.layer==='artery');studio.followTissueBeat(m,artery?.id);
      crown=new T.Mesh(g,m);crown.name='Unassembled section cap';studio.group.add(crown);return crown;
    };
    const plates=Array.from({length:n},(_,i)=>{
      const f=.06+.88*i/(n-1),s=section(meshes,1+Math.round(f*(count-1)),count),group=new T.Group();
      const bytes=pixels(s,size);
      for(let j=0;j<bytes.length;j+=4){const v=bytes[j];bytes[j+3]=v===18?0:210;bytes[j]=Math.min(255,v*1.3);bytes[j+1]=Math.min(255,v*1.36);bytes[j+2]=Math.min(255,v*1.37);}
      const map=studio.own(new T.DataTexture(new Uint8Array(bytes.buffer),size,size));map.colorSpace=T.SRGBColorSpace;
      map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
      const material=studio.own(new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false}));
      const plane=new T.Mesh(studio.own(new T.PlaneGeometry(2*s.rad,2*s.rad).rotateX(Math.PI/2)),material);
      const positions:number[]=[];
      for(const lines of Object.values(s.lines))for(const [x,z,xx,zz] of lines)positions.push(x,.08,z,xx,.08,zz);
      const g=studio.own(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      const ink=studio.own(new T.LineBasicMaterial({color:0xd5dddb,transparent:true,depthWrite:false}));
      const edge=new T.LineSegments(g,ink);plane.renderOrder=10+i*2;edge.renderOrder=plane.renderOrder+1;
      group.add(plane,edge);studio.group.add(group);
      let tile:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>|undefined;
      function sheet(){
        if(tile)return tile;
        const dim=144,film=studio.own(new T.DataTexture(plateFilm(pixels(s,dim),dim),dim,dim));
        film.colorSpace=T.SRGBColorSpace;film.magFilter=film.minFilter=T.LinearFilter;film.needsUpdate=true;
        const m=studio.own(new T.MeshBasicMaterial({map:film,transparent:true,side:T.DoubleSide,depthWrite:false}));
        tile=new T.Mesh(pane,m);tile.name='Representative scan plate '+s.index;tile.renderOrder=50-i;
        studio.group.add(tile);return tile;
      }
      return {f,y:s.y,group,material,ink,sheet,hideSheet:()=>{if(tile)tile.visible=false;}};
    });
    return {update({progress}){
      const p=clamp((progress-.12)/.68),settled=p>=1;
      const built=sort.count(p),wide=!!band?.matches;
      studio.visible(shell.id,settled);draw(settled?0:built);
      if(wide&&!settled){const c=cap();c.visible=true;c.geometry.setDrawRange(3*built,sort.ordered.length-3*built);}else if(crown)crown.visible=false;
      for(const [i,{f,y,group,material,ink,sheet,hideSheet}] of plates.entries()){
        if(wide){
          // Two distinct objects: the scan train approaches from the left;
          // the registered contour cap stays in contact with the assembly.
          group.visible=false;
          const front=low+(high-low)*p;
          const step=(i+.5)-p*(n-1),a=clamp((step+1.6)/1.6)*clamp((1-p)/.12);
          if(a<=0||settled){hideSheet();continue;}
          const tile=sheet(),t=clamp(step/(n*(1-p)+.5)),feed=clamp(-step/1.6);
          tile.visible=true;tile.material.opacity=(1-.64*t)*a;
          tile.position.set((-54-56*t)*(1-feed),-12+29*t+feed*(front+12),14-39*t-feed*11);
          tile.rotation.set(-.03-feed*1.30,-.38+feed*.38,.055*(1-feed));
          tile.scale.setScalar((1-.49*t)*(1-.24*feed));continue;
        }
        hideSheet();
        const ahead=f-p,alpha=clamp((ahead+.025)/.09);group.visible=alpha>0&&!settled;if(!group.visible)continue;
        const fan=clamp(ahead/.66),hot=1-clamp(Math.abs(ahead)/.18);
        group.position.set(fan*(8+f*13),y+fan*(5+f*12),fan*(f-.5)*11);
        group.rotation.set(-fan*(.54+.16*f),0,fan*(f-.5)*.18);
        material.opacity=alpha*(.45+.24*hot);ink.opacity=alpha*(.52+.44*hot);
        ink.color.setHex(hot>.5?0xe6bd7e:0xc2cfce);
      }
    }};
  }
};
export default scanPainter;
