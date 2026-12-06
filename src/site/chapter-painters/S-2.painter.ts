import * as T from 'three';
import {bounds,outside,pixels,section,type Mesh} from '../../app/sliceMesh';
import {config} from '../../app/routes';
import type {Painter,Triangles} from './contract';
import './S-2.css';

const clamp=(v:number)=>Math.max(0,Math.min(1,v)),bins=160;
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
      return {f,y:s.y,group,material,ink};
    });
    return {update({progress}){
      const p=clamp((progress-.12)/.68),settled=p>=1;
      studio.visible(shell.id,settled);draw(settled?0:sort.count(p));
      for(const {f,y,group,material,ink} of plates){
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
