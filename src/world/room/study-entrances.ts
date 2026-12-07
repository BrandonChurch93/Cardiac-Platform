import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {paintedRing} from './black-glass-fit';

const names=['Rhythm','Flow','Structure'] as const;
type Slot={x:number;y:number;h:number;halfWidth:number;bottom:number;bandTop:number;hot:boolean;svg:SVGElement|null};
export type EntranceSlots=Slot[]|null;
// Names, hit areas and focus stay on Glass's anchors. NDC is based on CSS
// boxes, never the number of pixels the rate fallback happens to draw.
export function readEntranceSlots(host:HTMLElement):EntranceSlots {
  const home=host.closest?.('[data-case-home]');if(!home)return null;
  const band=home.querySelector('[data-case-entrance-band]');
  if(!band)return null;
  const c=host.getBoundingClientRect(),b=band.getBoundingClientRect(),figure=host.closest('figure'),aperture=figure?.getBoundingClientRect()??c,slots:Slot[]=[];
  if(!c.width||!c.height||!b.width||!b.height)return null;
  const clipBottom=figure&&typeof getComputedStyle==='function'&&getComputedStyle(figure).getPropertyValue('--case-aperture').trim()==='canvas'?c.bottom:aperture.bottom;
  const ring=paintedRing(host),ringBottom=ring?c.top+c.height*(1+ring[1]+ring[3])/2:b.top;
  for(const name of names){
    const a=band.querySelector<HTMLAnchorElement>('a[data-finding-link="'+name+'"]'),svg=a?.querySelector('svg')??null;
    if(!a)return null;
    const box=a.getBoundingClientRect(),label=a.querySelector('span')?.getBoundingClientRect();
    if(!label||box.width<8)return null;
    const cx=box.left+box.width/2,bottom=Math.min(label.top-2,clipBottom-2,c.bottom-2),top=Math.max(box.top,b.top,aperture.top,c.top,ringBottom);
    const foot=bottom-Math.min(16,(bottom-top)*.13),h=foot-top;
    const halfWidth=Math.min(box.width*.5,cx-Math.max(c.left,aperture.left,b.left),Math.min(c.right,aperture.right,b.right)-cx)-1;
    if(h<12||halfWidth<8)return null;
    slots.push({x:2*(cx-c.left)/c.width-1,y:1-2*(foot-c.top)/c.height,h:2*h/c.height,halfWidth:2*halfWidth/c.width,bottom:1-2*(bottom-c.top)/c.height,
      bandTop:(b.top-c.top)/c.height,hot:a.matches(':hover,:focus-visible'),svg});
  }
  return slots;
}
export function bindEntranceSlots(host:HTMLElement){
  let stale=true,slots:EntranceSlots=null,nav:Element|null=null,request:(()=>void)|null=null,unhook:(()=>void)|null=null;
  const invalidate=()=>{stale=true;};
  function connect(){
    if(!nav||!request||unhook)return;
    const node=nav,doc=host.ownerDocument,active=()=>host.dataset.screen==='FI-1'&&node.isConnected&&host.closest?.('[data-case-home]')?.querySelector('[data-case-entrance-band]')===node;
    const changed=()=>{invalidate();if(active())request?.();};
    const input=(e:Event)=>{if((e.target as Element)?.closest?.('a[data-finding-link]'))changed();};
    const watch=new ResizeObserver(changed);watch.observe(node);for(const a of node.querySelectorAll('a[data-finding-link],a span'))watch.observe(a);
    const events=['pointerover','pointerout','focusin','focusout'];for(const e of events)node.addEventListener(e,input,true);
    doc?.fonts?.addEventListener('loadingdone',changed);
    unhook=()=>{watch.disconnect();for(const e of events)node.removeEventListener(e,input,true);doc?.fonts?.removeEventListener('loadingdone',changed);unhook=null;};
  }
  function read(){
    if(nav&&!nav.isConnected){unhook?.();nav=null;stale=true;}
    if(!nav){nav=host.closest?.('[data-case-home]')?.querySelector('[data-case-entrance-band]')??null;
      if(!nav)return null;stale=true;connect();}
    if(stale){slots=readEntranceSlots(host);stale=false;}return slots;
  }
  function listen(next:()=>void){
    request=next;connect();
    return ()=>{unhook?.();request=null;nav=null;slots=null;stale=true;};
  }
  return {read,invalidate,listen};
}

// Five meshes, no image files. The glass is a thin, single-surface studio
// reflection, not a transmissive material requiring another scene render.
const vert=`attribute vec4 stem;attribute vec3 axis;varying vec4 B;varying vec3 A,E,N,P,L,V;varying vec2 U;varying float S;
void main(){vec4 p=modelMatrix*vec4(position,1.);P=p.xyz;L=position;N=normalize(mat3(modelMatrix)*normal);V=p.xyz-modelMatrix[3].xyz;S=length(modelMatrix[0].xyz);
 vec3 eye=cameraPosition-modelMatrix[3].xyz;E=vec3(dot(eye,modelMatrix[0].xyz),dot(eye,modelMatrix[1].xyz),dot(eye,modelMatrix[2].xyz))/(S*S);B=stem;A=axis;U=uv;gl_Position=projectionMatrix*viewMatrix*p;}`;
const frag=`uniform float style,hot;varying vec4 B;varying vec3 A,E,N,P,L,V;varying vec2 U;varying float S;
void main(){vec3 n=normalize(N),v=normalize(cameraPosition-P),r=reflect(-v,n);
 vec3 c;float a=1.,light=1.+.24*hot;
 if(style<.5){
  // The slightly oversized shell is only a raster envelope. The ray/sphere
  // distance defines the true circle and a one-device-pixel coverage ramp.
  vec3 perpendicular=(V-v*dot(V,v))/(.482*S);float radial=length(perpendicular);
  float aa=max(.0001,fwidth(radial)),coverage=clamp((1.-radial)/aa+.5,0.,1.);
  if(coverage<=0.)discard;
  n=normalize(perpendicular+v*sqrt(max(0.,1.-radial*radial)));
  vec3 side=normalize(cross(vec3(0.,1.,0.),v)),up=cross(v,side);
  vec2 disc=vec2(dot(perpendicular,side),dot(perpendicular,up));
  float rim=exp(-max(0.,1.-radial)/max(.013,.80*aa));
  vec2 spot=(disc-vec2(-.34,.53))/vec2(.21,.105);
  float high=exp(-dot(spot,spot)*1.6);
  float mantle=pow(radial,5.)*(.25+.75*max(0.,dot(n,normalize(-.55*side+.8*up+.15*v))));
  float warm=pow(radial,8.)*smoothstep(.10,.91,-disc.y);
  float footCaustic=exp(-pow((radial-.905)/.039,2.))*smoothstep(.58,.94,-disc.y)*(.74+.26*disc.x);
  float edgeLight=.24+.76*pow(abs(dot(normalize(disc+vec2(.0001)),normalize(vec2(-.45,.89)))),2.);
  c=vec3(.027,.014,.009)+mantle*vec3(.52,.25,.13)+rim*edgeLight*vec3(2.15,1.63,1.16)+high*vec3(1.,.91,.82)+warm*vec3(.89,.30,.028)+footCaustic*vec3(1.15,.42,.037);
  a=coverage*clamp(.055+.48*mantle+.91*rim+.53*high+.23*warm+.29*footCaustic,0.,.97);
 }else if(style<1.5){
  float sd=2.*U.y-1.,d=abs(sd),fw=max(.005,fwidth(sd));float core=1.-smoothstep(.043-fw*.40,.043+fw*.48,d);
  float hotBand=exp(-d*d*62.),aura=exp(-d*d*3.9)*(1.-smoothstep(.63,1.,d));float tip=smoothstep(0.,.046,min(U.x,1.-U.x));
  c=mix(vec3(.92,.29,.001),vec3(1.50,.43,.001),hotBand);c=mix(c,vec3(4.,2.05,.55),core);
  a=(aura*.34+hotBand*.49+core*.17)*tip;
 }else if(style<2.5){
  vec3 ray=normalize(E-L),crossSection=normalize(cross(ray,normalize(A)));float side=dot(L-B.xyz,crossSection),aa=max(.00001,fwidth(side));
  a=(clamp((B.w-side)/aa+.5,0.,1.)-clamp((-B.w-side)/aa+.5,0.,1.))*clamp(L.y/max(.00001,fwidth(L.y))+.5,0.,1.);if(a<=0.)discard;
  float u=clamp(side/max(.00001,B.w),-1.,1.);vec3 upright=normalize(A);vec3 toward=normalize(ray-upright*dot(ray,upright));
  n=normalize(u*crossSection+sqrt(max(0.,1.-u*u))*toward);
  float wrap=clamp((dot(n,normalize(vec3(-.57,.79,.48)))+.27)/1.27,0.,1.);
  float returnLight=pow(1.-clamp(L.y,0.,1.),2.)*(.50-.40*n.y);
  float gloss=pow(max(0.,dot(r,normalize(vec3(-.52,.72,.56)))),13.);
  c=mix(vec3(.16,.103,.086),vec3(.96,.88,.79),wrap)+vec3(.22,.094,.035)*returnLight+vec3(.26,.23,.20)*gloss;
 }else{
  // Lit solid faces and narrow rounded shoulders, not both faces of an
  // outlined box. The separate upright cut has the same physical thickness.
  bool cube=style<3.5;vec3 halfSize=cube?vec3(.575,.425,.43):vec3(.51,.615,.023);
  vec3 d=normalize(L-E),entry=(-sign(d)*halfSize-E)/d,exit=(sign(d)*halfSize-E)/d;
  float nearT=max(entry.x,max(entry.y,entry.z)),farT=min(exit.x,min(exit.y,exit.z));
  vec3 h=E+nearT*d;vec3 rear=E+farT*d;
  vec3 clearances=halfSize-abs(h);float inset=max(min(clearances.x,clearances.y),max(min(clearances.y,clearances.z),min(clearances.z,clearances.x)));
  float fw=max(.0005,fwidth(inset)),coverage=clamp((farT-nearT)/max(.001,fwidth(farT-nearT))+.50,0.,1.);
  if(coverage<=0.)discard;
  vec3 back=halfSize-abs(rear);float backInset=max(min(back.x,back.y),max(min(back.y,back.z),min(back.z,back.x)));
  float backEdge=(1.-smoothstep(.002,.012+fwidth(backInset)*.55,backInset))*smoothstep(.035,.18,farT-nearT);
  float shoulder=1.-smoothstep(.003,.031+fw*.42,inset),edge=exp(-abs(inset-.011)/max(.004,.68*fw));
  float refl=pow(max(0.,dot(r,normalize(vec3(-.43,.75,.49)))),12.);
  float ceiling=pow(max(0.,n.y),2.);float sideLight=pow(abs(n.x),1.5);
  float leftKey=exp(-pow((h.x+.48)*7.,2.)-pow((h.y-.40)*9.,2.));
  float bottom=smoothstep(.15,.43,-h.y),grazing=pow(1.-abs(dot(n,v)),2.);
  vec3 bevelNormal=normalize(sign(h)*max(vec3(.00002),abs(h)-(halfSize-min(halfSize*.50,vec3(cube?.052:.018)))));
  vec3 through=refract(d,bevelNormal,1./1.50);vec3 farSlab=(sign(through)*halfSize-h)/through;
  vec3 exitP=h+min(farSlab.x,min(farSlab.y,farSlab.z))*through;
  float innerFloor=1.-smoothstep(.008,.19,halfSize.y+exitP.y);
  float internalSide=1.-smoothstep(.025,.19,halfSize.x-abs(exitP.x));
  float upper=clamp(h.y/halfSize.y*.50+.5,0.,1.);
  float softBox=exp(-pow((h.x+.13+h.y*.45)/.39,2.))*pow(upper,1.8);
  float corner=exp(-pow((abs(h.x)-halfSize.x)/.058,2.)-pow((h.y-halfSize.y)/.047,2.));
  float edgeRoom=.065+.28*ceiling+.19*sideLight+.21*upper+.61*leftKey+.29*corner;
  float lamp=exp(-pow((h.x+halfSize.x)/.070,2.)-pow((h.y-halfSize.y)/.047,2.))*smoothstep(-.05,.41,h.z);
  vec3 body=cube?vec3(.027,.024,.024):vec3(.082,.053,.043);
  c=body+vec3(.12,.099,.085)*(ceiling*.76+sideLight*.43+refl+bottom*.14)+vec3(.31,.203,.13)*backEdge
    +vec3(.22,.15,.10)*(innerFloor*.78+internalSide*.48)+vec3(.23,.193,.165)*softBox
    +vec3(1.,.80,.63)*(shoulder*edgeRoom+edge*(.14+.26*upper+.43*leftKey)+refl*.40)+vec3(2.55,1.17,.39)*(leftKey*.45+corner*.80)*shoulder
    +vec3(3.1,1.63,.69)*lamp*(.24+.76*shoulder);
  a=coverage*clamp((cube?.28:.21)+ceiling*.15+sideLight*.14+grazing*.06+shoulder*(.14+.16*upper)+edge*.095+backEdge*.14+(leftKey+corner*.7)*shoulder*.23+lamp*.24,0.,.98);
 }gl_FragColor=vec4(c*light,a);
 #include <colorspace_fragment>
}`;
const mat=(kind:number)=>new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:{style:{value:kind},hot:{value:0}},transparent:true,depthWrite:kind===2,side:kind===1?T.DoubleSide:T.FrontSide,forceSinglePass:true});
const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
// Tapered cross-sections follow each fork in three dimensions. The trunk
// and all its daughters occupy one indexed mesh, not a draw per branch.
function branches(){
  const pos:number[]=[],normals:number[]=[],stems:number[]=[],axes:number[]=[],idx:number[]=[];
  type Node=[number,number,number,number]; // x, height, depth, ceramic radius
  const limb=(knots:Node[],detail:number)=>{const start=pos.length/3,sides=4,steps=detail>=6?2:1;
    const path=new T.CatmullRomCurve3(knots.map(([x,y,z])=>v(x,y,z))),ns:Node[]=[];
    for(let i=0;i<=(knots.length-1)*steps;i++){const t=i/steps,j=Math.min(knots.length-2,Math.floor(t)),p=path.getPoint(t/(knots.length-1));
      ns.push([p.x,p.y,p.z,T.MathUtils.lerp(knots[j][3],j===knots.length-2?.00035:knots[j+1][3],t-j)]);}
    for(let i=0;i<ns.length;i++){const [x,y,z,r]=ns[i],a=ns[Math.max(0,i-1)],b=ns[Math.min(ns.length-1,i+1)];
      const axis=v(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),u=v(axis.y,-axis.x,0).normalize(),w=u.clone().cross(axis).normalize();
      for(let j=0;j<sides;j++){const phi=2*Math.PI*j/sides,k=u.clone().multiplyScalar(r*Math.cos(phi)).addScaledVector(w,r*Math.sin(phi));
        k.normalize();const envelope=r*Math.SQRT2+.006;pos.push(x+k.x*envelope,y+k.y*envelope,z+k.z*envelope);stems.push(x,y,z,r);axes.push(axis.x,axis.y,axis.z);
        k.addScaledVector(axis,(a[3]-b[3])/Math.max(.001,Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]))).normalize();normals.push(k.x,k.y,k.z);if(i){const l=start+(i-1)*sides+j,m=start+(i-1)*sides+(j+1)%sides;idx.push(l,l+sides,m,m,l+sides,m+sides);}}
    }};
  limb([[-.24,-.025,0,.090],[-.213,.10,.01,.088],[-.18,.18,.016,.083],[-.048,.34,.025,.069],[.052,.46,.012,.056],[.12,.62,-.016,.043],[.102,.77,-.028,.027],[.04,.89,-.035,.015],[-.035,.99,-.01,.003]],9);
  limb([[-.054,.326,.025,.061],[-.19,.403,.07,.049],[-.33,.474,.074,.036],[-.455,.602,.055,.024],[-.56,.705,.016,.013],[-.66,.758,0,.003]],7);
  limb([[.035,.438,.015,.057],[.20,.452,.005,.051],[.36,.497,.022,.039],[.515,.58,.033,.027],[.63,.65,.012,.015],[.73,.67,-.015,.003]],7);
  limb([[.112,.603,-.016,.043],[.254,.684,-.085,.034],[.36,.788,-.117,.027],[.475,.85,-.094,.018],[.604,.88,-.055,.004]],7);
  limb([[-.18,.40,.07,.041],[-.26,.545,.015,.034],[-.30,.684,-.032,.023],[-.39,.79,-.08,.015],[-.488,.88,-.115,.003]],6);
  limb([[.10,.76,-.028,.026],[.20,.85,-.048,.022],[.255,.95,-.018,.012],[.326,1.005,-.05,.003]],6);
  // Clustered secondary forks on both sides of each main limb make a crown,
  // rather than adding low-contrast hairlines uniformly on the tips.
  const sprays:number[][]=[
    [-.19,.40,-.40,.41,-.61,.48],[-.32,.47,-.50,.50,-.68,.56],[-.45,.60,-.60,.60,-.74,.65],[-.46,.60,-.45,.73,-.51,.83],
    [-.55,.70,-.60,.79,-.68,.85],[-.29,.67,-.21,.77,-.23,.90],[-.39,.79,-.35,.90,-.39,.98],
    [.20,.45,.32,.35,.48,.32],[.36,.50,.51,.47,.69,.52],[.51,.58,.54,.70,.65,.78],[.62,.65,.69,.72,.74,.78],
    [.25,.68,.26,.81,.20,.93],[.36,.79,.42,.93,.49,.98],[.48,.85,.58,.93,.68,.96],[.04,.89,-.09,.92,-.17,.99],
    [-.05,.34,-.16,.52,-.12,.64]];
  sprays.forEach(([x,y,a,b,c,d],i)=>{const z=(i%3-1)*.056,r=i===7?.029:.023;
    limb([[x,y,z,r],[a,b,z+.026,r*.65],[c,d,z+.054,.003]],5);
    const t=.60,sx=a+(c-a)*t,sy=b+(d-b)*t,sign=c>a?1:-1;
    if(i%2===0)limb([[a,b,z+.026,r*.58],[sx,sy+.048,z+.072,.009],[sx+sign*.055,sy+.10,z+.082,.002]],4);});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setIndex(idx);g.computeBoundingBox();
  const box=g.boundingBox!.clone(),s=1/box.max.y,mx=(box.min.x+box.max.x)/2;g.translate(-mx,0,0);g.scale(s,s,s);
  for(let i=0;i<stems.length;i+=4){stems[i]=(stems[i]-mx)*s;stems[i+1]*=s;stems[i+2]*=s;stems[i+3]*=s;}
  g.setAttribute('stem',new T.Float32BufferAttribute(stems,4));g.setAttribute('axis',new T.Float32BufferAttribute(axes,3));return g;
}
export function createStudyEntrances(scene:T.Scene){
  const root=new T.Group();root.name='Case home / physical study entrances';root.visible=false;scene.add(root);
  const groups=names.map(name=>{const g=new T.Group();g.name=name;root.add(g);return g;});
  const meshes=new Set<T.Object3D>(),materials=Array.from({length:5},(_,i)=>mat(i)),geometry:T.BufferGeometry[]=[];
  function mesh(i:number,group:number,g:T.BufferGeometry){const m=new T.Mesh(g,materials[i]);m.name='Study / '+['orb','hot filament','pale tree','glass cube','section pane'][i];groups[group].add(m);meshes.add(m);geometry.push(g);return m;}
  mesh(0,0,new T.SphereGeometry(.5,28,18)).position.y=.5;
  const filament=new T.PlaneGeometry(1,1,48,1),p=filament.getAttribute('position'),uv=filament.getAttribute('uv');
  for(let i=0;i<p.count;i++){const x=(uv.getX(i)-.5)*.92,y=.519+.085*Math.cos(7*x+.67);p.setXYZ(i,x,y+(uv.getY(i)-.5)*.29,.15*Math.cos(x*3));}p.needsUpdate=true;
  mesh(1,0,filament);
  mesh(2,1,branches());
  const cube=mesh(3,2,new RoundedBoxGeometry(1.16,.86,.87,2,.047));cube.position.y=.62;cube.rotation.y=-.31;
  const pane=mesh(4,2,new RoundedBoxGeometry(1.03,1.24,.052,1,.012));pane.rotation.y=1.04;pane.position.y=.62;pane.renderOrder=1;cube.renderOrder=2;
  // In homogeneous clip space each side of a DOM slot is a linear bound
  // on the uniform physical scale. Solve those four bounds at the real
  // vertices, including the cutting pane and the front corners of the cube.
  const support=groups.map(g=>{const points:T.Vector3[]=[];for(const m of g.children as T.Mesh[]){m.updateMatrix();const pos=m.geometry.attributes.position;
    for(let i=0;i<pos.count;i++)points.push(new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(m.matrix));}return points;});
  const ray=new T.Raycaster(),floor=new T.Plane(v(0,1,0),0),q=new T.Vector3(),vp=new T.Matrix4(),base=new T.Vector4(),delta=new T.Vector4();
  const lastVP=new T.Matrix4();let lastY=NaN,lastSlots:EntranceSlots=null;
  const footprints=groups.map(()=>new T.Vector3()),ready=new Set<SVGElement>();
  const clear=()=>{root.visible=false;lastSlots=null;for(const s of ready)s.style.removeProperty('visibility');ready.clear();};
  function fit(camera:T.PerspectiveCamera,y:number,slots:EntranceSlots){
    if(!slots||slots.length!==3){clear();return false;}floor.constant=-y;vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(root.visible&&lastSlots===slots&&lastY===y&&lastVP.equals(vp))return true;
    for(let i=0;i<3;i++){const slot=slots[i],g=groups[i];ray.setFromCamera(new T.Vector2(slot.x,slot.y),camera);
      if(!ray.ray.intersectPlane(floor,q)){clear();return false;}q.y=y;g.position.copy(q);
      base.set(q.x,q.y,q.z,1).applyMatrix4(vp);let size=Infinity;
      const limit=(available:number,perUnit:number)=>{if(perUnit>1e-8)size=Math.min(size,available/perUnit);};
      const left=slot.x-slot.halfWidth,right=slot.x+slot.halfWidth,top=slot.y+slot.h,bottom=slot.bottom;
      for(const p of support[i]){delta.set(p.x,p.y,p.z,0).applyMatrix4(vp);
        limit(right*base.w-base.x,delta.x-right*delta.w);limit(base.x-left*base.w,left*delta.w-delta.x);
        limit(top*base.w-base.y,delta.y-top*delta.w);limit(base.y-bottom*base.w,bottom*delta.w-delta.y);}
      if(!(Number.isFinite(size)&&size>0)){clear();return false;}size*=.991;
      g.scale.setScalar(size);footprints[i].set(q.x,q.z,size);for(const m of g.children)(m as T.Mesh<T.BufferGeometry,T.ShaderMaterial>).material.uniforms.hot.value=Number(slot.hot);
    }
    root.visible=true;root.updateMatrixWorld(true);lastY=y;lastSlots=slots;lastVP.copy(vp);
    return true;
  }
  let surface:HTMLCanvasElement|null=null,lost=false;
  const loss=()=>{lost=true;clear();},restore=()=>{lost=false;};
  function detach(){surface?.removeEventListener('webglcontextlost',loss);surface?.removeEventListener('webglcontextrestored',restore);surface=null;lost=false;}
  function presented(slots:EntranceSlots,canvas?:HTMLCanvasElement){
    if(canvas&&canvas!==surface){detach();surface=canvas;surface.addEventListener('webglcontextlost',loss);surface.addEventListener('webglcontextrestored',restore);}
    if(lost){clear();return;}
    for(const s of slots??[])if(s.svg&&!ready.has(s.svg)){s.svg.style.visibility='hidden';ready.add(s.svg);}
  }
  const scissor=new T.Vector4();
  // The old heart image is kept verbatim above the protected ring. Below it
  // only the five room meshes are submitted to the EXISTING mirror target.
  function mirrorLane(r:T.WebGLRenderer,c:T.Camera,target:T.WebGLRenderTarget,edge:number){
    const prior=r.getScissorTest();r.getScissor(scissor);const height=Math.max(0,Math.floor(target.height*(1-edge)));
    try{r.setScissor(0,0,target.width,height);r.setScissorTest(true);r.clear(true,true,false);r.render(root,c);
      // Three uses the actual render root as the WeakMap key for Object3D
      // renders too; the older renderLists declaration narrows it to Scene.
      const list=r.renderLists.get(root as unknown as T.Scene,0);return [...list.opaque,...list.transmissive,...list.transparent].map(x=>x.object.name);
    }finally{r.setScissor(scissor);r.setScissorTest(prior);}
  }
  return {root,meshes,footprints,fit,clear,presented,mirrorLane,dispose(){detach();clear();scene.remove(root);for(const g of geometry)g.dispose();for(const m of materials)m.dispose();}};
}
