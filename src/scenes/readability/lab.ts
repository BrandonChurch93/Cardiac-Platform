import "./lab.css";
import * as THREE from "three";
import {Text,configureTextBuilder} from "troika-three-text";
import cfg from "../../../config/showcase.json";

type Painter = "DOM"|"SDF";
const $ = <T extends HTMLElement = HTMLElement>(q:string)=>document.querySelector<T>(q)!;
const stage=$("#stage"), lens=$("#lens"), panel=$("#panel"), content=$("#content");
const font=new URL("./font/GlassLab-Medium.ttf",import.meta.url).href;
const word=(id:string)=>cfg.cases.wording.find(x=>x.id===id)!.text;
const model=cfg.cases.wren, channel=model.channels[0];
const val=(x:{value:number,unit?:string})=>String(x.value)+(x.unit?(x.unit==="%"?"":" ")+x.unit:"");
const rows=[
  [model.keyFindings[0].label,val(model.patient.pumpingStrength)],
  [model.keyFindings[1].label,val(model.scar.total)],
  [model.scar.denseScar.label,val(model.scar.denseScar)],
  [model.scar.borderZone.label,val(model.scar.borderZone)],
  [model.keyFindings[2].label,val(model.channelCount)],
  [channel.name,`${channel.length.value} × ${val(channel.width)}`],
  [model.speeds.channel1.label.split(" in ")[0],val(model.speeds.channel1)],
  [model.wall.thinnest.label,val(model.wall.thinnest)],
  [model.patient.beatLength.label,val(model.patient.badRhythmBeatLength)],
  [model.safety.nearestArtery.label,val(model.safety.nearestArtery)]
];
const glyphs:HTMLElement[]=[];
function glyph(host:HTMLElement,value:string){
  if(!/^[\x20-\x7e×]+$/.test(value))throw Error("Text outside the licensed local subset: "+value);
  const el=document.createElement("span");el.className="glyph";el.append(value);
  const base=document.createElement("i");base.className="base";base.ariaHidden="true";el.append(base);
  host.append(el);glyphs.push(el);return el;
}
const top=document.createElement("div");top.className="line title";content.append(top);
glyph(top,word("stage-findings"));const demo=document.createElement("button");demo.id="demo";
top.append(demo);glyph(demo,word("demo-data"));
for(const [label,value] of rows){
  const row=document.createElement("div");row.className="line"+(label===channel.name?" selected":"");
  content.append(row);glyph(row,label);glyph(row,value);
}
$("#notice").textContent=cfg.brand.footLine;
demo.onclick=()=>$<HTMLDialogElement>("dialog").showModal();
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(devicePixelRatio);renderer.setClearColor(0,0);
renderer.domElement.ariaHidden="true";stage.append(renderer.domElement);
const scene=new THREE.Scene(), group=new THREE.Group(), camera=new THREE.PerspectiveCamera();
scene.add(group);const gl=renderer.getContext();
const debug=gl.getExtension("WEBGL_debug_renderer_info");
const gpu=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):"masked";
configureTextBuilder({defaultFontURL:font,unicodeFontsURL:new URL("./unused-fallback/",import.meta.url).href,
  useWorker:true,sdfGlyphSize:128});
const meshes=glyphs.map(el=>{
  const mesh=new Text();mesh.font=font;mesh.text=el.textContent;mesh.fontWeight=cfg.layout.text.weightOnGlass;
  mesh.anchorY="top-baseline";mesh.anchorX="left";mesh.gpuAccelerateSDF=false;
  mesh.frustumCulled=false;group.add(mesh);return mesh;
});
let painter:Painter="DOM",time=0,playing=false,start=0,lastPaint=0;
let pw=0,ph=0,d=0,yaw=0,flat=false,revision=0,forceTilt=false;
const period=3200; // laboratory stimulus, not a production motion token
const deg=(a:number)=>a*180/Math.PI;
const coords=(x:number,y:number)=>{
  const s=d/(d+x*Math.sin(yaw));
  const r=lens.getBoundingClientRect();
  return {x:r.left+r.width/2+x*Math.cos(yaw)*s,y:r.top+r.height/2+y*s};
};
function draw(ms=time){
  time=ms;const [lo,hi]=cfg.layout.panel.farEdgeRatio;
  const ratio=hi-(hi-lo)*(.5-.5*Math.cos(2*Math.PI*ms/period));
  yaw=flat&&!forceTilt?0:Math.asin((1-ratio)/(1+ratio)*2*d/pw);
  panel.style.transform=`rotateY(${yaw}rad)`;
  group.rotation.y=yaw;renderer.domElement.hidden=painter!=="SDF";
  if(painter==="SDF")renderer.render(scene,camera);
  $("#meter").textContent=`${painter==="DOM"?"Browser text":"3D signed distance fields"} · ${yaw===0?"Flat phone/tablet sheet":deg(yaw).toFixed(1)+"° turn"}`;
  lastPaint++;
}
function setPainter(p:Painter){
  painter=p;stage.classList.toggle("sdf",p==="SDF");$("#painter").textContent="Painter: "+p;draw();
}
async function layout(){
  const generation=++revision;
  await document.fonts.load('500 20px GlassLab');
  flat=innerWidth<cfg.layout.breakpoints.medium;const w=lens.clientWidth,h=lens.clientHeight;
  // Both painters use precisely one unprojected DOM layout and its physical baselines.
  pw=Math.floor(Math.min(w-20,h*.89,470));ph=Math.floor(Math.min(h-22,pw*1.14));
  const fs=Math.min(23,Math.max(16,Math.floor(pw/20)));
  panel.style.width=pw+"px";panel.style.height=ph+"px";panel.style.setProperty("--font",fs+"px");
  panel.style.setProperty("--pad",Math.round(pw*.052)+"px");panel.style.transform="none";
  d=pw*1.8;lens.style.perspective=d+"px";camera.position.z=d;
  camera.aspect=w/h;camera.fov=deg(2*Math.atan(h/(2*d)));camera.near=1;camera.far=d*3;
  camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.domElement.style.width=w+"px";
  renderer.domElement.style.height=h+"px";
  const rect=panel.getBoundingClientRect();
  const updates=meshes.map((mesh,i)=>{
    const el=glyphs[i],style=getComputedStyle(el),b=el.querySelector(".base")!.getBoundingClientRect();
    const r=el.getBoundingClientRect();mesh.fontSize=parseFloat(style.fontSize);mesh.color=style.color;
    mesh.position.x=r.left-rect.left-pw/2;mesh.position.y=ph/2-(b.top-rect.top);
    return new Promise<void>(ok=>mesh.sync(ok));
  });
  await Promise.all(updates);if(generation===revision)draw();
}
function play(){
  if(playing)return;playing=true;start=performance.now()-time;
  $("#play").setAttribute("aria-pressed","true");$("#play").textContent="Pause turn";
  function tick(now:number){if(!playing)return;draw(now-start);requestAnimationFrame(tick);}
  requestAnimationFrame(tick);
}
function stop(){playing=false;$("#play").setAttribute("aria-pressed","false");$("#play").textContent="Play turn";}
function seek(ms:number,stress=false){stop();forceTilt=stress;draw(ms);}
$("#painter").onclick=()=>setPainter(painter==="DOM"?"SDF":"DOM");
$("#play").onclick=()=>playing?stop():play();
$("#reset").onclick=()=>{seek(0);setPainter("DOM")};
function facts(){
  const corners=[coords(-pw/2,-ph/2),coords(pw/2,-ph/2),coords(pw/2,ph/2),coords(-pw/2,ph/2)];
  const ratio=(corners[2].y-corners[1].y)/(corners[3].y-corners[0].y);
  const slant=deg(Math.atan2(corners[1].y-corners[0].y,corners[1].x-corners[0].x));
  const cells=glyphs.map((el,i)=>{
    const r=el.getBoundingClientRect();const m=meshes[i];
    const p=coords(m.position.x,-m.position.y),baseline=p.y;
    // Narrow search region for the leading cap, using its measured shaping advance.
    const range=document.createRange();range.setStart(el.firstChild!,0);range.setEnd(el.firstChild!,1);
    const g=range.getBoundingClientRect();
    return {text:el.textContent,x:r.x,y:r.y,w:r.width,h:r.height,baseline,
      first:{x:g.x,y:g.y,w:g.width,h:g.height},size:m.fontSize,
      sdfGlyphs:m.textRenderInfo?.glyphBounds?.length/4||0};
  });
  return {painter,playing,time,lastPaint,yawDeg:deg(yaw),slantDeg:slant,farEdgeRatio:ratio,
    minCapPx:innerHeight*cfg.layout.text.minCapShare,phoneFlat:flat&&!forceTilt,period,
    panel:{width:pw,height:ph,corners},cells,gpu};
}
let ready=layout();
window.addEventListener("resize",()=>{ready=layout()});
// Typed local-only probe; no application route, global capture API, or timers are altered.
Object.assign(window,{readability:{get ready(){return ready},seek,play,stop,facts,setPainter}});
