import type * as Three from 'three';
import platesURL from './opening-study-plates.jpg';
import arteryURL from './opening-study-artery.bin?url';
import {createHeartFloor} from '../world/room/heart-floor';

let preparing=false,image:HTMLImageElement|undefined,bytes:ArrayBuffer|undefined,arteryFailed=false;
export function prepareAssets(){
  if(preparing)return;preparing=true;
  const picture=new Image();picture.src=platesURL;void picture.decode().then(()=>{image=picture;}).catch(()=>{});
  void fetch(arteryURL).then(async response=>{
    if(!response.ok||!response.body)throw Error('Missing opening artery');
    const data=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const d=new DataView(data),n=d.getUint32(0,true),k=d.getUint32(4,true);
    if(n!==4758||k!==28332||data.byteLength!==8+6*n+2*k)throw Error('Wrong opening artery');
    bytes=data;
  }).catch(()=>{arteryFailed=true;});
}
// Private S-1 set. Fixed room coordinates, with the same depth buffer as the
// beating shell. Nothing is attached to the heart or its deformation program.
export function openingStudy(T:typeof Three,scene:Three.Scene,organ:Three.Group,vessels:Three.Group){
  const set=new T.Group();set.name='S-1 | private study';scene.add(set);
  const owned:{dispose():void}[]=[];function own<U extends {dispose():void}>(v:U){owned.push(v);return v;}
  const V=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  const ink=(color:number,opacity=1)=>own(new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity>=1,side:T.DoubleSide}));
  const pulse=(u:number,at:number)=>{
    const d=(u-at+.5+1)%1-.5,pts=[[ -.055,0],[-.045,1.8],[-.036,0],[-.018,0],[-.011,-2.5],[0,11],[.008,-5.7],[.016,0],[.03,1.8],[.052,0]];
    for(let i=1;i<pts.length;i++)if(d>=pts[i-1][0]&&d<=pts[i][0]){const [a,v]=pts[i-1],[b,w]=pts[i],q=(d-a)/(b-a);return v+(w-v)*q*q*(3-2*q);}
    return 0;
  };
  const centre=(u:number)=>{const a=2*Math.PI*u,x=91*Math.cos(a),z=78*Math.sin(a);
    return V(x+5.2,4+.165*x-.13*z+pulse(u,.604)+1.2*pulse(u,.922),z);};
  const steps=576,sides=12,verts:number[]=[],ix:number[]=[],uvs:number[]=[];
  // Rounded cross-section, visible crest and transparent interior all come
  // from one depth-tested piece of glass. No glow sprite or front/back masks.
  for(let i=0;i<=steps;i++){const u=i/steps,p=centre(u),angle=u*Math.PI*2;
    for(let j=0;j<=sides;j++){const v=j/sides,b=v*Math.PI*2,dx=1.05*Math.cos(b);
      verts.push(p.x+dx*Math.cos(angle),p.y+.87*Math.sin(b),p.z+dx*Math.sin(angle));uvs.push(u,v);
      if(i<steps&&j<sides){const k=i*(sides+1)+j,n=k+sides+1;ix.push(k,k+1,n,k+1,n+1,n);}}}
  const band=own(new T.BufferGeometry());band.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  band.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));band.setIndex(ix);band.computeVertexNormals();
  const glass=own(new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,
    vertexShader:`varying vec3 N,P;varying vec2 arc;void main(){vec4 p=modelViewMatrix*vec4(position,1.);P=p.xyz;N=normalMatrix*normal;arc=uv;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec3 N,P;varying vec2 arc;void main(){vec3 n=normalize(N),v=normalize(-P);
      float rim=pow(1.-abs(dot(n,v)),2.0),side=abs(cos(6.283185*arc.x));
      float strip=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.2,.9,.42)))),8.);
      float hot=.48*side*side+.52*strip;
      float alpha=min(.94,.06+.68*rim+.39*strip+.18*pow(side,4.));
      vec3 silver=mix(vec3(.33,.31,.3),vec3(3.0,2.83,2.65),min(1.,.80*rim+.82*strip+.36*pow(side,4.)));
      gl_FragColor=vec4(silver,alpha);}`}));
  set.add(new T.Mesh(band,glass));
  const stack=new T.Group(),tree=new T.Group();set.add(stack,tree);
  const texture=own(new T.Texture());texture.colorSpace=T.SRGBColorSpace;
  const rim=ink(0xbbbab1,.74),depthGlass=ink(0x9ca39c,.031);depthGlass.side=T.FrontSide;
  const sh=new T.Shape();sh.moveTo(-12.9,-15);sh.lineTo(12.9,-15);sh.quadraticCurveTo(14,-15,14,-13.9);
  sh.lineTo(14,13.9);sh.quadraticCurveTo(14,15,12.9,15);sh.lineTo(-12.9,15);sh.quadraticCurveTo(-14,15,-14,13.9);
  sh.lineTo(-14,-13.9);sh.quadraticCurveTo(-14,-15,-12.9,-15);sh.closePath();
  const plate=own(new T.ExtrudeGeometry(sh,{depth:.28,bevelEnabled:true,bevelSize:.11,bevelThickness:.10,bevelSegments:2,curveSegments:5}));
  const edge=own(new T.BufferGeometry().setFromPoints(sh.getPoints(8).map(p=>V(p.x,p.y,.39))));
  const edgeMat=own(new T.LineBasicMaterial({color:rim.color,transparent:true,opacity:.76}));
  for(let i=0;i<6;i++){
    const leaf=new T.Group();leaf.position.set(i*4.8-12,i*-.35+.875,i*2.7-6.75);
    stack.add(leaf);
    leaf.add(new T.Mesh(plate,depthGlass),new T.LineLoop(edge,edgeMat));
    const pic=own(new T.PlaneGeometry(27.5,29.5)),uv=pic.getAttribute('uv');
    for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))/6);
    const mat=own(new T.MeshBasicMaterial({map:texture,color:0xdfdcd5,side:T.DoubleSide,transparent:true,opacity:i===5?.96:.61,depthWrite:false}));
    // Grayscale image information lives on the pane; the air in the
    // image is translucent, not a black rectangle occluding the next pane.
    mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.a*=mix(.86,1.,smoothstep(.007,.16,diffuseColor.r));');};
    const face=new T.Mesh(pic,mat);face.position.z=.405;leaf.add(face);
  }
  stack.rotation.set(.03,-.40,-.025);
  // True registered LAD and its branches; do not make a hollow second heart
  // from the front and back coronary systems overlaid on one another.
  const coral=own(new T.MeshPhysicalMaterial({color:0xc37764,roughness:.37,metalness:.025,clearcoat:.32,clearcoatRoughness:.29,emissive:0x561c0c,emissiveIntensity:.22}));
  coral.onBeforeCompile=shader=>{
    shader.vertexShader='varying float branchHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbranchHeight=position.y;');
    shader.fragmentShader='varying float branchHeight;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.64,.36,.33),vec3(1.30,1.08,.96),smoothstep(-52.,15.,branchHeight));');
  };
  const spray=new T.Group();tree.add(spray);spray.scale.setScalar(.61);spray.rotation.set(-.04,-.41,.52);
  const branch=new T.Group();spray.add(branch);branch.position.set(-16,18,-28);
  let filled=false;
  function installBranch(bytes:ArrayBuffer){const d=new DataView(bytes),n=d.getUint32(0,true),k=d.getUint32(4,true);
    const xyz=Float32Array.from(new Int16Array(bytes,8,n*3),q=>q/256);
    const g=own(new T.BufferGeometry());g.setAttribute('position',new T.BufferAttribute(xyz,3));
    g.setIndex(new T.BufferAttribute(new Uint16Array(bytes,8+6*n,k),1));g.computeVertexNormals();
    branch.add(new T.Mesh(g,coral));filled=true;
  }
  const warm=new T.DirectionalLight(0xff9f58,.88);warm.position.set(-80,65,21);set.add(warm);
  const graze=new T.PointLight(0xff904d,950,99,2);graze.position.set(-55,18,40);set.add(graze);
  let floor:ReturnType<typeof createHeartFloor>|undefined;
  return {
    sample(on:boolean,r:Three.WebGLRenderer,c:Three.PerspectiveCamera){
      set.visible=on;if(floor)floor.enabled=on;if(!on)return;
      const mobile=c.aspect<1.10;
      set.scale.setScalar(organ.scale.x);
      set.scale.x*=mobile?.79:1;
      stack.position.set(mobile?-72:-75,-44,7);tree.position.set(mobile?85:82,-43,10);
      if(!texture.image&&image){texture.image=image;texture.needsUpdate=true;}
      if(!filled&&bytes)installBranch(bytes);
      if(arteryFailed&&!filled&&vessels.children.length){for(const v of vessels.children){
        const m=v as Three.Mesh,id=Number(v.name.slice(2,6));
        if(m.isMesh&&v.userData.layer==='artery'&&id>=2631&&id<=2648)branch.add(new T.Mesh(m.geometry,coral));
      }filled=branch.children.length>0;}
      if(!floor){floor=createHeartFloor(scene,organ);floor.resolution=256;}floor.enabled=true;floor.sample(r,c);
    },
    dispose(){floor?.dispose();scene.remove(set);for(const resource of owned)resource.dispose();}
  };
}
