import type * as Three from 'three';
import platesURL from './opening-study-plates.jpg';
import {createHeartFloor} from '../world/room/heart-floor';

// Private S-1 set. Fixed room coordinates, with the same depth buffer as the
// beating shell. Nothing is attached to the heart or its deformation program.
export function openingStudy(T:typeof Three,scene:Three.Scene,organ:Three.Group,vessels:Three.Group){
  const set=new T.Group();set.name='S-1 | private study';scene.add(set);
  const owned:{dispose():void}[]=[];function own<U extends {dispose():void}>(v:U){owned.push(v);return v;}
  const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  const ink=(color:number,opacity=1)=>own(new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity>=1,side:T.DoubleSide}));
  const pulse=(u:number,at:number)=>{
    const d=(u-at+.5+1)%1-.5,pts=[[ -.055,0],[-.045,1.8],[-.036,0],[-.018,0],[-.011,-2.5],[0,11],[.008,-5.7],[.016,0],[.03,1.8],[.052,0]];
    for(let i=1;i<pts.length;i++)if(d>=pts[i-1][0]&&d<=pts[i][0]){const [a,v]=pts[i-1],[b,w]=pts[i];return v+(w-v)*(d-a)/(b-a);}
    return 0;
  };
  const centre=(u:number)=>{const a=2*Math.PI*u,x=91*Math.cos(a),z=78*Math.sin(a);
    return V(x,4+.165*x-.13*z+pulse(u,.446)+pulse(u,.937),z);};
  const steps=512,verts:number[]=[],ix:number[]=[];
  // A solid, bevel-width glass band and two separately lit edges. Upper and
  // lower crossings come from the orbit itself, never from renderOrder.
  for(let i=0;i<=steps;i++){const u=i/steps,p=centre(u);
    for(const dy of [-.67,.67])verts.push(p.x,p.y+dy,p.z);
    if(i<steps){const k=i*2;ix.push(k,k+1,k+2,k+2,k+1,k+3);}}
  const band=own(new T.BufferGeometry());band.setAttribute('position',new T.Float32BufferAttribute(verts,3));band.setIndex(ix);
  set.add(new T.Mesh(band,ink(0xe4ccaa,.39)));
  for(const [dy,r,col] of [[.67,.126,0xffefd4],[-.67,.08,0xbda991]]){
    const path=new T.CatmullRomCurve3(Array.from({length:steps},(_,i)=>{const v=centre(i/steps);v.y+=dy;return v;}),true,'centripetal');
    set.add(new T.Mesh(own(new T.TubeGeometry(path,steps,r,5,true)),ink(col)));
  }
  const stack=new T.Group(),tree=new T.Group();set.add(stack,tree);
  const texture=own(new T.TextureLoader().load(platesURL));texture.colorSpace=T.SRGBColorSpace;
  const rim=ink(0xbbbab1,.74),depthGlass=ink(0x9ca39c,.105);
  for(let i=0;i<6;i++){
    const leaf=new T.Group();leaf.position.set(i*2.7-6.75,i*-.35+.875,i*2.8-7);
    stack.add(leaf);
    const plate=own(new T.BoxGeometry(28,30,.28));leaf.add(new T.Mesh(plate,depthGlass));
    const outline=new T.LineSegments(own(new T.EdgesGeometry(plate)),own(new T.LineBasicMaterial({color:rim.color,transparent:true,opacity:.7})));leaf.add(outline);
    const pic=own(new T.PlaneGeometry(27.5,29.5)),uv=pic.getAttribute('uv');
    for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))/6);
    const mat=own(new T.MeshBasicMaterial({map:texture,color:0xdfdcd5,side:T.DoubleSide,transparent:true,opacity:i===5?.96:.61,depthWrite:false}));
    const face=new T.Mesh(pic,mat);face.position.z=.19;leaf.add(face);
  }
  stack.rotation.set(.03,-.40,-.025);
  // Truthful tree: borrow the actual registered coronary surface buffers
  // once the normal refine supplies them; no second anatomical asset.
  const coral=own(new T.MeshStandardMaterial({color:0xc57960,roughness:.43,metalness:.06,emissive:0x561c0c,emissiveIntensity:.3}));
  const spray=new T.Group();tree.add(spray);spray.scale.setScalar(.52);spray.rotation.set(-.04,-.48,.21);spray.position.y=8;
  const warm=new T.DirectionalLight(0xff9f58,.81);warm.position.set(-80,65,21);set.add(warm);
  let floor:ReturnType<typeof createHeartFloor>|undefined,filled=false;
  return {
    sample(on:boolean,r:Three.WebGLRenderer,c:Three.PerspectiveCamera){
      set.visible=on;if(floor)floor.enabled=on;if(!on)return;
      const mobile=c.aspect<1.10;
      set.scale.setScalar(organ.scale.x);
      set.scale.x*=mobile?.79:1;
      stack.position.set(mobile?-66:-72,-44,7);tree.position.set(mobile?70:79,-45,10);
      if(!filled&&vessels.children.length){for(const v of vessels.children){
        const m=v as Three.Mesh;if(m.isMesh&&v.userData.layer==='artery')spray.add(new T.Mesh(m.geometry,coral));
      }filled=spray.children.length>0;}
      floor??=createHeartFloor(scene,organ);floor.enabled=true;floor.sample(r,c);
    },
    dispose(){floor?.dispose();scene.remove(set);for(const resource of owned)resource.dispose();}
  };
}
