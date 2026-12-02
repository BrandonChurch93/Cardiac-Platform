// Minimal optical target used only for the independent clock test. Not the load benchmark.
import type * as T from 'three';
export function makeTimingFixture(t:typeof T,scene:T.Scene){
  const group=new t.Group();const mat=new t.MeshBasicMaterial({color:0xbba188});
  const geo=new t.TorusGeometry(46,1.2,12,100),gauge=new t.Mesh(geo,mat);
  const hand=new t.Mesh(new t.BoxGeometry(1.5,35,2),mat);hand.position.y=18;
  const needle=new t.Group();needle.add(hand);group.add(needle,gauge);
  for(let i=0;i<60;i++){let l=new t.Mesh(new t.BoxGeometry(.8,i%5===0?5:1.9,1),mat);let a=i*Math.PI/30;l.position.set(41*Math.sin(a),41*Math.cos(a),0);l.rotation.z=-a;group.add(l);}
  scene.add(group);
  return {update:(s:number)=>{needle.rotation.z=-s*2.7;},resize:(_:number)=>{},describe:()=>({name:'Optical timing target, not a budget workload',heavy:false}),dispose:()=>{group.traverse((o:any)=>o.geometry?.dispose());mat.dispose();scene.remove(group);}};
}
