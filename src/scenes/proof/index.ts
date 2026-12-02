import type * as Three from 'three';
import { bodyMesh, position, tissueMaps, tube, type Coords } from './tissue';
import {plate} from './glass';

type T3=typeof Three;
interface Config {seed:number; heart:{lengthMm:number;beat:{restBpm:number}}}
export interface ProofOptions {heavy?:boolean}
const TAU=Math.PI*2;
const limit=(n:number)=>Math.min(1,Math.max(0,n));
const fract=(n:number)=>n-Math.floor(n);

function lightMap(T:T3){
  const W=256,H=128,a=new Uint16Array(W*H*4);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const lat=((y+.5)/H-.5)*Math.PI,lon=((x+.5)/W-.5)*TAU;
    const X=Math.cos(lat)*Math.cos(lon),Y=Math.sin(lat),Z=Math.cos(lat)*Math.sin(lon);
    const key=Math.pow(limit(-.62*X+.64*Y+.453*Z),14)*3.2;
    const rim=Math.pow(limit(.70*X+.41*Y-.585*Z),32)*3.5;
    const fill=Math.pow(limit(.56*X-.22*Y+.799*Z),8)*.49;
    const c=[.026+key+rim*.98+fill,.025+key*.94+rim*.98+fill*.81,.025+key*.90+rim+fill*.72,1],p=(y*W+x)*4;
    for(let i=0;i<4;i++)a[p+i]=T.DataUtils.toHalfFloat(c[i]);
  }
  const t=new T.DataTexture(a,W,H,T.RGBAFormat,T.HalfFloatType);
  t.mapping=T.EquirectangularReflectionMapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;
  t.needsUpdate=true;return t;
}
function room(T:T3, floor:boolean){
  const mat=new T.ShaderMaterial({transparent:floor,depthWrite:false, uniforms:{isFloor:{value:floor?1:0}},
    vertexShader:'varying vec3 worldP;void main(){ vec4 w=modelMatrix*vec4(position,1.);worldP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`varying vec3 worldP;uniform float isFloor;
    void main(){
      vec2 b=worldP.xy/240.; float wall=exp(-dot(b-vec2(-.12,.01),b-vec2(-.12,.01))*2.35);
      float pool=exp(-worldP.x*worldP.x/.66e4-worldP.z*worldP.z/2.1e4);
      float horizon=exp(-abs(worldP.z+85.)*.006);
      vec3 wallC=mix(vec3(.0026,.0027,.0031),vec3(.0153,.0129,.0122),wall);
      vec3 floorC=vec3(.0072,.0072,.0081)+vec3(.005,.0046,.0045)*horizon+vec3(.014,.010,.008)*pool;
      float grit=fract(sin(dot(floor(worldP.xy*4.+worldP.z*.7),vec2(53.3,17.1)))*451.74)-.5;
      gl_FragColor=vec4(mix(wallC,floorC,isFloor)+grit*.0008,mix(1.,.61,isFloor));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const mesh=new T.Mesh(new T.PlaneGeometry(2600,2600),mat);
  if(floor){mesh.rotation.x=-Math.PI*.5;mesh.position.y=-64.5;}else mesh.position.z=-280;
  mesh.name=floor?'Satin floor, transparent above specimen reflection':'Studio cyclorama';mesh.renderOrder=floor?-1:-20;return mesh;
}
function stageRing(T:T3){
  const group=new T.Group();const a:number[]=[], colors:number[]=[];
  function seg(x:number,z:number,X:number,Z:number,k:number){
    a.push(x,0,z,X,0,Z);
    const c=new T.Color(0xc0ad92).multiplyScalar(k); colors.push(c.r,c.g,c.b,c.r,c.g,c.b);
  }
  for(let i=0;i<256;i++){
    const a=TAU*i/256,b=TAU*(i+1)/256;seg(49*Math.cos(a),41*Math.sin(a),49*Math.cos(b),41*Math.sin(b),.14+.27*(.5+.5*Math.sin(a)));
  }
  for(let i=0;i<72;i++){
    const a=TAU*i/72,r=i%6===0?1.06:1.027;seg(49*Math.cos(a),41*Math.sin(a),49*r*Math.cos(a),41*r*Math.sin(a),i%6===0?.52:.30);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const m=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.72,depthWrite:false});
  const line=new T.LineSegments(g,m);line.renderOrder=2;group.name='Engraved scale, not a medical reading';group.add(line);group.position.y=-64.12;return group;
}
function auricle(T:T3, side:number){
  const g=new T.SphereGeometry(1,56,36),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=1+.09*Math.sin(x*5+y*3)*Math.cos(z*4)+.04*Math.sin(y*12-x*6);
    const X=(side<0?-24.2:17.2)+x*(side<0?14:15)*w+side*(2.2*y);
    const Y=(side<0?21:24)+y*(side<0?17.1:12.5)*w+side*2.7*x-2*z;
    const Z=(side<0?3:-3)+z*12*w+3.7*x*y;
    p.setXYZ(i,X,Y,Z);
  }
  g.computeVertexNormals();return g;
}

/**
 * Setup is synchronous; construction time is not a GPU frame sample. No URL, camera,
 * renderer state, tick source, DOM or input handlers are needed. Units are millimetres.
 */
export function makeProof(T:T3,scene:Three.Scene,config:Config,options:ProofOptions={}){
  const heavy=options.heavy===true,mapSize=heavy?4096:512;
  const root=new T.Group();root.name='PHASE 0 / SYNTHETIC CALIBRATION FIXTURE';
  const stage=new T.Group(), organ=new T.Group(), reflection=new T.Group();stage.add(organ,reflection);root.add(stage);
  const oldEnv=scene.environment,env=lightMap(T);scene.environment=env;
  const ownedTextures:Three.Texture[]=[env];const mats=tissueMaps(T,mapSize,config.seed);
  ownedTextures.push(mats.map,mats.normal,mats.packed);
  const uni={value:0}, mm=config.heart.lengthMm, scale=mm/120;
  const mk=(n:number,color:number|null, coat=.64)=>{
    const m=new T.MeshPhysicalMaterial({
      color:color??0xffffff,map:color===null?mats.map:null,
      roughness:.88,roughnessMap:mats.packed,normalMap:mats.normal,normalScale:new T.Vector2(n,n),
      clearcoat:coat,clearcoatMap:mats.packed,clearcoatRoughness:.65,clearcoatRoughnessMap:mats.packed,
      specularIntensity:.9,specularIntensityMap:mats.packed,ior:1.37,envMapIntensity:.69,
      sheen:.10,sheenRoughness:.63,sheenColor:0x9d4547
    });
    m.onBeforeCompile=(s)=>{
      s.uniforms.proofSqueeze=uni;
      s.vertexShader='uniform float proofSqueeze;\n'+s.vertexShader;
      s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        float pfh=clamp((position.y+60.)/120.,0.,1.);float pfa=(.073-.123*pfh)*proofSqueeze;
        mat2 pfr=mat2(cos(pfa),-sin(pfa),sin(pfa),cos(pfa));objectNormal.xz=pfr*objectNormal.xz;
        objectNormal.y*=1.+.037*proofSqueeze;`);
      s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed.xz=pfr*transformed.xz*(1.-.031*proofSqueeze*sin(3.14159*pfh));
        transformed.y-=3.9*pfh*proofSqueeze;`);
      // The blue packed channel is local thickness; warm wrap adds thin-wall scatter
      // below the physical wet/specular coat. This intentionally does not use screen refraction.
      s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        float pfthin=texture2D(roughnessMap,vRoughnessMapUv).b;
        float pfedge=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.8);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.46,.19,.09)*pfedge*pfthin;`);
    };
    m.customProgramCacheKey=()=> 'cardiac-proof-layered-3';
    return m;
  };
  const tissue=mk(.78,null),crown=mk(.66,0x985e53,.55),flap=mk(.82,0x833e42),inner=mk(.32,0x4a2228,.33);
  const arterial=mk(.48,0x9f4f4b),venous=mk(.44,0x704653),fat=mk(.69,0xb1845d,.61);
  const primary=new T.Mesh(bodyMesh(T,heavy?1024:144,heavy?736:100),tissue);primary.name='Ventricular mantle';organ.add(primary);
  const inflows=[
    {label:'Posterior outlet',p:[[-8,14,-4],[-14,29,-5.7],[-14,43,-5],[-10,55.8,1.4]],r:[12.0,12.8,11.8,11.5],s:0},
    {label:'Anterior outlet',p:[[-12,12,10],[-5,24,12],[3.6,34.3,15.2],[7.3,43.2,21.5]],r:[10.8,11.9,10.3,9.9],s:1.5},
    {label:'Posterior inlet',p:[[12,13,-12],[15,26,-14],[17.6,36,-10]],r:[7.4,6.6,6],s:4}
  ];
  const mirrorSources:Three.BufferGeometry[]=[];
  for(const v of inflows){
    const g=tube(T,v.p as Coords[],v.r,heavy?100:38,heavy?108:56,true,v.s);
    if(v===inflows[0]){
      g.computeBoundingBox();const cap=g.boundingBox!.max.y;
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>28)p.setY(i,28+(y-28)*32/(cap-28));}
      p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();
    }
    const m=new T.Mesh(g,[crown,inner]);m.name=v.label;organ.add(m);mirrorSources.push(g);
  }
  for(const s of [-1,1]){const g=auricle(T,s);const m=new T.Mesh(g,flap);m.name='Ear-shaped folded inlet';organ.add(m);mirrorSources.push(g);}
  // Sparse, asymmetrical open coronary trees with tapered daughters, never a net.
  function sample(u:number,v:number,raise:number):Coords{
    const p=position(u,v),a=(u-.5)*TAU;return [p[0]+Math.sin(a)*raise,p[1],p[2]+Math.cos(a)*raise];
  }
  function branch(pts:number[][], r:number,mat:Three.Material){
    const p=pts.map(([u,v],i)=>sample(u,v,r*(.42+.2*i/pts.length)));
    const m=new T.Mesh(tube(T,p,pts.map((_,i)=>r*(1-.88*i/(pts.length-1))),heavy?80:32,heavy?18:11),mat);
    m.name='Tapered surface vessel';organ.add(m);
  }
  const spine=[[.563,.722],[.563,.645],[.573,.557],[.573,.498],[.577,.42],[.580,.333],[.567,.257],[.566,.169],[.55,.085]];
  branch(spine,1.42,arterial);branch(spine.map(([u,v])=>[u+.010+.002*Math.sin(v*16),v+.005]),1.08,venous);
  for(const a of [
    [[.574,.555],[.535,.521],[.503,.481],[.476,.456],[.444,.437]],
    [[.571,.496],[.609,.471],[.633,.421],[.650,.363]],
    [[.58,.365],[.544,.342],[.524,.299],[.508,.254]],
    [[.56,.674],[.519,.655],[.483,.653],[.438,.649],[.399,.608],[.37,.581]],
    [[.482,.653],[.460,.611],[.438,.573],[.430,.520]],
    [[.567,.622],[.604,.611],[.634,.578],[.669,.546],[.698,.496]],
  ])branch(a,.83,a[0][0]>.58?venous:arterial);
  // Lobulated fat ribbon integrated into the groove, with partial submergence into muscle.
  const nodules=88,gFat=new T.IcosahedronGeometry(1,2),bulbs=new T.InstancedMesh(gFat,fat,nodules);
  const dummy=new T.Object3D();
  for(let i=0;i<nodules;i++){
    const q=fract(i*.618033989+.273),j=fract(i*.381966+.623),s=Math.sin(i*81.6);
    let v=.18+.54*q, u=.562+.015*Math.sin(v*9)+.012*s;
    if(i>44){u=.305+.40*q;v=.648+.088*Math.sin((u-.45)*TAU*1.6)+.02*s;}
    const r=(.9+1.4*j)*(.49+.85*v);
    const p=sample(u,v,-r*.87);dummy.position.set(...p);dummy.rotation.set(.16*s,.2*q,.52*s);
    dummy.scale.set(r*(1.15+.4*q),r*1.58,r*.99);dummy.updateMatrix();bulbs.setMatrixAt(i,dummy.matrix);
    bulbs.setColorAt(i,new T.Color().setRGB(.90+.10*q,.83+.15*j,.80+.19*j));
  }
  bulbs.name='Lobulated fat along two grooves';organ.add(bulbs);
  // A low-resolution, five-tap geometric reflection of the organ. Deliberately exclude all plates,
  // labels and the room. True silhouette follows the source turn and squeeze at each supplied time.
  const mirrorGeo=bodyMesh(T,80,54),ghostMaterials:Three.Material[]=[];
  for(let j=0;j<5;j++){
    const g=new T.Group();g.position.set((j-2)*1.12,-64.5*(1+.55),.3*Math.abs(j-2));g.scale.set(1,-.55,1);
    const mirrorMat=new T.MeshBasicMaterial({map:mats.map,color:0x854c40,transparent:true,opacity:.078,depthWrite:false});
    ghostMaterials.push(mirrorMat);
    const body=new T.Mesh(mirrorGeo,mirrorMat);body.renderOrder=-2;g.add(body);
    for(const src of mirrorSources){const child=new T.Mesh(src,mirrorMat);child.renderOrder=-2;g.add(child);}
    reflection.add(g);
  }
  const ring=stageRing(T);stage.add(ring);
  const floor=room(T,true);stage.add(floor);root.add(room(T,false));
  const glass=[0,1,2].map(n=>plate(T,n,mm));glass.forEach(p=>{root.add(p.root);ownedTextures.push(p.ink);});
  const key=new T.DirectionalLight(0xffece0,2.1);key.position.set(-80,112,104);root.add(key);
  const fill=new T.DirectionalLight(0xdcdfe6,.70);fill.position.set(65,-18,98);root.add(fill);
  const rim=new T.DirectionalLight(0xffe6cc,1.42);rim.position.set(58,54,-58);root.add(rim);
  root.add(new T.HemisphereLight(0xd4c9c4,0x61504d,.60));scene.add(root);
  let aspect=16/9, layout='wide';
  function resize(a:number){
    aspect=Number.isFinite(a)&&a>0?a:16/9;
    const phone=aspect<.90;layout=phone?'stacked':'wings';
    if(phone){
      const z= Math.min(1,aspect/.56);stage.scale.setScalar(.79*z*scale);stage.position.set(0,20,0);
      // Three non-overlapping physical plates below the organ, with readable labels on tall screens.
      const k=Math.min(.57,aspect*.87);
      glass[0].root.position.set(-32*k,-55,9);glass[0].root.scale.setScalar(k);glass[0].root.rotation.set(0,.035,0);
      for(let j=1;j<=2;j++){const p=glass[j].root;p.position.set(28*k,-55+(j===1?16:-16)*k,9);p.scale.setScalar(k);p.rotation.set(0,-.035,0);}
    }else{
      const compact=Math.min(1,aspect/1.49);
      stage.position.set(0,0,0);stage.scale.setScalar(scale*compact);
      const span=Math.min(98,69.5*aspect*.84);
      glass[0].root.position.set(-span,3,8);glass[0].root.scale.setScalar(compact);glass[0].root.rotation.set(0,.35,-.025);
      for(let j=1;j<=2;j++){const p=glass[j].root;p.position.set(span,(j===1?19.9:-17)*compact,8);p.scale.setScalar(compact);p.rotation.set(0,-.33,.020);}
    }
  }
  function update(seconds:number){
    const s=Number.isFinite(seconds)?seconds:0,ph=fract(s*config.heart.beat.restBpm/60);
    uni.value=Math.pow(Math.max(0,Math.sin(Math.PI*limit(ph/.48))),2)*(.89+.11*Math.cos(TAU*ph));
    const turn=.025+.083*Math.sin(s*.37);organ.rotation.y=turn;
    for(const g of reflection.children){g.rotation.y=turn;g.scale.y=-.55*(1-.029*uni.value);}
  }
  const ts=ownedTextures.map(t=>{const im=t.image as {width:number;height:number};const bpp=t.type===T.HalfFloatType?8:4;let w=im.width,h=im.height,bytes=0;
    do{bytes+=w*h*bpp;if(!t.generateMipmaps||w===1&&h===1)break;w=Math.max(1,w>>1);h=Math.max(1,h>>1);}while(true);
    return {width:im.width,height:im.height,mipBytes:bytes};});
  let triangles=0,meshDraws=0;root.traverse(o=>{if(o instanceof T.Mesh){
    const tris=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
    triangles+=tris*(o instanceof T.InstancedMesh?o.count:1);meshDraws+=Array.isArray(o.material)?o.geometry.groups.length:1;
  }});
  const geometries=new Set<Three.BufferGeometry>(),materials=new Set<Three.Material>(ghostMaterials);
  root.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.LineSegments){geometries.add(o.geometry);const m=o.material;Array.isArray(m)?m.forEach(i=>materials.add(i)):materials.add(m);}});
  resize(aspect);update(0);let disposed=false;
  return {
    update,resize,
    describe(){return {id:'phase-0-calibration',heavy,layout,aspect,heartLengthMm:mm,triangles:Math.round(triangles),heartBodyTriangles:(primary.geometry.index?.count??0)/3,
      meshDrawsBeforeCulling:meshDraws,textureSize:mapSize,tissueMaps:3,textures:ts,textureBytes:ts.reduce((n,t)=>n+t.mipBytes,0),
      textureByteScope:'Owned input textures incl. full mip chain where enabled; excludes driver copies, PMREM, post and render targets.',
      triangleScope:'Indexed triangles including instances and five-tap geometric mirror, before culling; excludes line primitives.',
      plateCount:3,normalBudget:'144x100 mantle, 512px maps',heavyBudget:'1024x736 mantle, 4096px maps',
      layerNames:['albedo and fat','fibre normals','roughness','thickness-weighted scatter','spatial specular intensity','wet clearcoat','studio IBL']};},
    dispose(){if(disposed)return;disposed=true;scene.remove(root);if(scene.environment===env)scene.environment=oldEnv;
      geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());ownedTextures.forEach(t=>t.dispose());bulbs.dispose();}
  };
}
