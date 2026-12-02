import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {createStageDepthStudy} from '../../film/stage-depth';
import {createStageTransferStudy} from '../../film/stage-scene';
import {openPrivateFilm} from '../../film/private-entry';
import {filmState} from '../../film/timeline';
import grid from '../../../cut/DEFAULT-GRID.json';
import compact from '../../../cut/F05-WITNESS.json';
import pin from '../../engine/registration/pin.json';

// If the delivery guard weakens, the test fails BEFORE any real core or renderer.
const calls=vi.hoisted(()=>({core:0}));
vi.mock('../../core/SceneCore',()=>({SceneCore:class{constructor(){
  ++calls.core;throw Error('Forbidden core construction in CPU witness');
}}}));
const sha=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
const frozen='c4c03e0da3af4651c4da8b402a1edb129257027e';
const parent='747fabb6d2fa41b14511fb76e277e01b7c287a7b';
const historicalSheet=execFileSync('git',['show',frozen+':src/ui/room.module.css']);
const nativeBytes=execFileSync('git',['show',compact.auditCommit+':src/scenes/route-audit/flight-endpoints-native.json']);
const native=JSON.parse(nativeBytes.toString());
const rect=([x,y,w,h]:number[])=>({x,y,w,h}),size=([w,h]:number[])=>({w,h});
const shot=grid.shots.find(s=>s.id==='F-05')!,first=shot.first,last=shot.out-1,release=filmState(first).cue.out;
const tol=1e-8;
const rounded=(x:number)=>Number(x.toFixed(9));
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(a:number,b:number,x:number)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);};

function inputs(v:number) {
  const {viewport,source:s,destination:d,click}=native.runs[v],{width:w,height:h}=viewport;
  expect(click.trusted&&d.sameCanvas&&d.slotIsAtlasParent).toBe(true);
  expect(s.link.atlasInCard).toBe(0);
  expect(d.boxes.slot.rect).toEqual(d.boxes.canvas.rect);expect(d.boxes.slot.rect).not.toEqual(d.boxes.figure.rect);
  const row=compact.visits[v];
  expect([row.view,row.card,row.emblem,row.interior,row.canvas,row.buffer]).toEqual([
    [w,h],s.boxes.card.rect,s.boxes.emblem.rect,s.boxes.emblem.clientRect,d.boxes.canvas.rect,d.canvasBitmap]);
  const shared={caseId:native.fixture.id,viewport:{w,h}};
  return {a:{...shared,card:rect(s.boxes.card.rect),emblem:rect(s.boxes.emblem.rect),interior:rect(s.boxes.emblem.clientRect)},
    b:{...shared,canvas:rect(d.boxes.canvas.rect),buffer:size(d.canvasBitmap)},slot:rect(d.boxes.slot.rect)};
}

// Non-GPU scalar transcription of heartDeform, driven by the LIVE material
// uniforms and live mesh POSITION/index bytes. Does not call beatSignals,
// deformPoint, old.seek's worldOut, or inspect new.seek's result.
function geometry(scene:T.Scene) {
  const visible:T.Mesh<T.BufferGeometry,T.MeshPhysicalMaterial>[]=[];
  scene.traverseVisible(o=>{if(o instanceof T.Mesh)visible.push(o);});
  expect(visible.map(o=>o.name)).toEqual([pin.mesh]);
  const mesh=visible[0],att=mesh.geometry.getAttribute('position'),index=mesh.geometry.getIndex()!;
  const P=att.array,I=index.array;
  if(!(P instanceof Float32Array)||!(I instanceof Uint32Array))throw Error('Changed exterior attributes');
  const bytes=(a:Float32Array|Uint32Array)=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
  expect(sha(bytes(P))).toBe(pin.positionsSha256);expect(sha(bytes(I))).toBe(pin.indicesSha256);
  const ids=[...new Set(I)].sort((a,b)=>a-b);
  expect(ids.length).toBe(att.count);expect(ids[0]).toBe(0);expect(ids.at(-1)).toBe(att.count-1);
  const shader={uniforms:{} as Record<string,{value:unknown}>,vertexShader:'#include <beginnormal_vertex>\n#include <begin_vertex>',fragmentShader:''};
  Reflect.apply(mesh.material.onBeforeCompile,mesh.material,[shader]);
  expect(shader.vertexShader).toContain('vec3 transformed=P0;');
  const signal=shader.uniforms.heartSignal.value as T.Vector2;
  const m=shader.uniforms.heartMechanics.value as T.Vector4,side=shader.uniforms.heartSideMm.value as number;
  const e=mesh.matrixWorld.elements;
  return {count:ids.length,faces:I.length/3,lowest(footprint=false){
    let min=Infinity,next=Infinity,id=-1,point=new T.Vector3(),minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
    for (const i of ids) {
      const x=P[3*i],y=P[3*i+1],z=P[3*i+2],h=clamp((y+57)/76),u=smooth(7,38,y),v=signal.x,a=signal.y;
      const turn=((1-h)*m.x+h*m.y)*v*(1-.64*u),c=Math.cos(turn),s=Math.sin(turn),axis=12-20*h;
      const rr=1-.075*v*Math.sin(3.14159265*h)-.034*a*u,t=smooth(-15,30,x);
      const X=axis+rr*((x-axis)*c+z*s),Z=rr*(z*c-(x-axis)*s);
      const Y=y-h*(.42*76*m.z+.58*((1-t)*m.w+t*side))*v*(1-.73*u)-2.4*a*u;
      const wx=e[0]*X+e[4]*Y+e[8]*Z+e[12],wy=e[1]*X+e[5]*Y+e[9]*Z+e[13],wz=e[2]*X+e[6]*Y+e[10]*Z+e[14];
      if (wy<min){next=min;min=wy;id=i;point.set(wx,wy,wz);} else if (wy<next) next=wy;
      if (footprint){minX=Math.min(minX,wx);maxX=Math.max(maxX,wx);minZ=Math.min(minZ,wz);maxZ=Math.max(maxZ,wz);}
    }
    return {min,next,id,point,bounds:[minX,maxX,minZ,maxZ]};
  }};
}

// Barycentric finite-triangle membership in horizontal x/z coordinates.
// Returns signed weights, not a closest point to an infinite plane.
function weights(t:T.Triangle,p:T.Vector3) {
  const area=(a:T.Vector3,b:T.Vector3,c:T.Vector3)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
  const total=area(t.a,t.b,t.c);if(!total)throw Error('Degenerate support');
  return [area(p,t.b,t.c),area(t.a,p,t.c),area(t.a,t.b,p)].map(w=>w/total);
}
const inside=(w:number[])=>w.every(v=>v>=-1e-12&&v<=1+1e-12);
function ringRule(css:string){
  const rules=[...css.matchAll(/\.stageSlot::after\{([^}]*)\}/g)];
  expect(rules).toHaveLength(1);expect(rules[0][1]).toContain('position:absolute');
  expect(css).toContain('.product *:after{box-sizing:border-box}');
  return rules[0][1];
}
function ringTop(slot:ReturnType<typeof rect>,css=historicalSheet.toString()){
  const props=new Map(ringRule(css).split(';').map(d=>d.split(':') as [string,string]));
  const fraction=(k:string)=>{const v=props.get(k)??'';if(!/^\d+(\.\d+)?%$/.test(v))throw Error('Unresolved ring '+k);return parseFloat(v)/100;};
  return slot.y+slot.h*(1-fraction('bottom')-fraction('height'));
}

it('keeps the historic stylesheet and distinguishes moving the ring from unrelated phone rules',()=>{
  expect(sha(historicalSheet)).toBe('81d718b863858bf42d1baa762728fceebc174461394daa483e41a84f5e488efa');
  const old=historicalSheet.toString(),rule=ringRule(old);
  // Only this declaration is checked in today's stylesheet. This does NOT
  // remeasure today's card, actual slot, CSS cascade, or pixels.
  expect(ringRule(readFileSync('src/ui/room.module.css','utf8'))).toBe(rule);
  const moved=old.replace(rule,rule.replace('bottom:4%','bottom:5%')),slot=rect([11,23,200,100]);
  expect(ringRule(moved)).not.toBe(rule);
  expect(ringTop(slot,moved)).toBeCloseTo(ringTop(slot,old)-1,10);
});

it('authenticates original input and refuses every actual F-05 picture before construction',()=>{
  expect(sha(nativeBytes)).toBe(compact.auditSHA256);
  expect(sha(readFileSync('src/world/heart/cardiac-atlas.glb'))).toBe(pin.glbSha256);
  expect(execFileSync('git',['rev-parse',frozen+'^'],{encoding:'utf8'}).trim()).toBe(parent);
  for(const path of ['src/film/stage-depth.ts','src/film/stage-scene.ts','src/film/private-entry.ts',
    'src/world/heart/beat.ts','cut/F05-WITNESS.json']){
    expect(sha(readFileSync(path))).toBe(sha(execFileSync('git',['show',frozen+':'+path])));
  }
  expect(last).toBe(grid.landmarks.landing);
  const pipe=openPrivateFilm(null as unknown as HTMLCanvasElement);
  try{
    for(let frame=first;frame<=last;frame++){
      expect(filmState(frame).delivery.missing.toSorted()).toEqual(['card-to-atlas-flight','stage-contact']);
      const r=pipe.dispatch({frame,purpose:'private-blockout',output:'atlas-frame'});
      expect(r).toMatchObject({shot:'F-05',frame,drawn:false,status:'blocked'});
      expect(r.reasons).toEqual(expect.arrayContaining(['card-to-atlas-flight','stage-contact']));
    }
    expect(calls.core).toBe(0);
  }finally{pipe.dispose();}
});

for(const view of [0,1])it('independent all-frame finite-face and timing witness '+compact.visits[view].view.join('x'),async()=>{
  const {a,b,slot}=inputs(view),study=createStageDepthStudy(a,b),old=createStageTransferStudy(a,b);
  try {
    const body=geometry(study.scene),previous=geometry(old.scene),faces=study.getSupport();
    expect(faces).toHaveLength(2);const vertices=faces.flatMap(f=>[f.a,f.b,f.c]),floor=vertices[0].y;
    expect(vertices.every(v=>v.y===floor)).toBe(true);
    const extents=[Math.min(...vertices.map(v=>v.x)),Math.max(...vertices.map(v=>v.x)),
      Math.min(...vertices.map(v=>v.z)),Math.max(...vertices.map(v=>v.z))];
    const footprint=(extents[1]-extents[0])*(extents[3]-extents[2]);
    // Both halves use real corners, sharing a diagonal (not two copies of the
    // same half). Together they fill a rectangle rather than an infinite plane.
    for (const p of vertices) expect([extents[0],extents[1]].includes(p.x)&&[extents[2],extents[3]].includes(p.z)).toBe(true);
    const diagonal=[faces[0].a,faces[0].b,faces[0].c].filter(p=>[faces[1].a,faces[1].b,faces[1].c].some(q=>p.equals(q)));
    expect(diagonal).toHaveLength(2);expect(diagonal[0].x).not.toBe(diagonal[1].x);expect(diagonal[0].z).not.toBe(diagonal[1].z);
    expect(faces[0].getArea()+faces[1].getArea()).toBeCloseTo(footprint,8);
    const rows:{frame:number;gap:number;face:number;id:number;point:number[];weights:number[];secondGap:number}[]=[];
    let terminalCss=[0,0],oldMid=NaN;
    // Descend, rather than advance from release. Never consult the study's
    // clearanceMm, overPrivateFace, phase, or reported lowestMm.
    for(let frame=last;frame>=first;--frame){
      study.seek(frame);
      expect(study.getSupport()).toEqual(faces);
      const p=body.lowest(frame===last),w=faces.map(f=>weights(f,p.point));
      const gap=p.min-floor,face=w.findIndex(inside);
      rows.unshift({frame,gap,face,id:p.id,point:p.point.toArray(),weights:face>=0?w[face]:[],secondGap:p.next-floor});
      if(frame===last){
        for(let i=0;i<4;i++)expect(p.bounds[i]).toBeCloseTo(extents[i],8);
        const q=p.point.clone().project(study.camera);terminalCss=[(1+q.x)*a.viewport.w/2,(1-q.y)*a.viewport.h/2];
      }
      if(frame===814){old.seek(frame);oldMid=previous.lowest().min-floor;}
    }
    const end=rows.at(-1)!,pre=rows.at(-2)!,earlier=rows.slice(0,-1);
    const firstAt=(offset:number)=>rows.find(r=>r.face>=0&&r.gap<=offset+tol)?.frame??null;
    expect(end.face).toBeGreaterThanOrEqual(0);expect(Math.abs(end.gap)).toBeLessThan(tol);
    const face=faces[end.face],reconstructed=new T.Vector3();
    [face.a,face.b,face.c].forEach((v,i)=>reconstructed.addScaledVector(v,end.weights[i]));
    expect(reconstructed.distanceTo(new T.Vector3(...end.point))).toBeLessThan(1e-10);
    expect(end.secondGap).toBeGreaterThan(tol);expect(firstAt(0)).toBe(last);
    expect(earlier.every(r=>r.gap>tol)).toBe(true);expect(Math.min(...earlier.map(r=>r.gap))).toBe(pre.gap);
    // Refit ONLY a control face to the actual preceding sample. If a
    // one-frame-early arrival were accepted, the crossing index would change.
    expect(pre.face).toBeGreaterThanOrEqual(0);expect(firstAt(pre.gap)).toBe(last-1);
    expect(earlier.slice(0,-1).every(r=>r.gap>pre.gap+tol)).toBe(true);
    expect(firstAt(-.25)).toBeNull();expect(firstAt(.25)!).toBeLessThan(last);
    expect(rows.filter(r=>r.frame<firstAt(.25)!).every(r=>r.gap>.25+tol)).toBe(true);
    // Move the entire finite rectangle sideways by two widths. Same plane
    // equation/minimum, but its complete x interval now misses the whole mesh.
    const dx=2*(extents[1]-extents[0]),point=new T.Vector3(...end.point);
    const shifted=faces.map(f=>new T.Triangle(...[f.a,f.b,f.c].map(p=>p.clone().add(new T.Vector3(dx,0,0))) as [T.Vector3,T.Vector3,T.Vector3]));
    expect(shifted.every(f=>!inside(weights(f,point)))).toBe(true);
    const shiftedGap=extents[0]+dx-extents[1];expect(shiftedGap).toBeGreaterThan(0);
    const ring=ringTop(slot),above=ring-terminalCss[1];expect(above).toBeGreaterThan(0);
    const mid=rows.find(r=>r.frame===814)!.gap;expect(Math.abs(oldMid)).toBeLessThan(tol);expect(mid).toBeGreaterThan(tol);
    expect(study.getSupport()).toEqual(faces);
    for(const frame of [first-1,last+1,last-.5,NaN])expect(()=>study.seek(frame)).toThrow();
    const details={viewport:compact.visits[view].view,indexedVertices:body.count,triangles:body.faces,centreSamples:rows.length,
      finiteSupportY:rounded(floor),supportXZ:extents.map(rounded),releaseFrame:release,
      releaseClearanceMm:rounded(rows.find(r=>r.frame===release)!.gap),
      frame814OldMm:rounded(oldMid),frame814PhysicalMm:rounded(mid),lastPositiveFrame:pre.frame,lastPositiveMm:rounded(pre.gap),
      firstTouchFrame:firstAt(0),touchVertex:end.id,touchWorldMm:end.point.map(rounded),face:end.face,barycentricXZ:end.weights.map(rounded),
      otherVerticesMinimumGapMm:rounded(end.secondGap),ringBorderBoxTopCssY:rounded(ring),pointCss:terminalCss.map(rounded),
      projectedAboveRingBoxCssPx:rounded(above),controls:{raisedByPreviousGapFirstFrame:firstAt(pre.gap),
        raisedQuarterMmFirstAtOrBelow:firstAt(.25),loweredQuarterMmFirstAtOrBelow:firstAt(-.25),
        sameHeightSidewaysEntireMeshSeparatedXMm:rounded(shiftedGap)}};
    await expect(JSON.stringify(details,null,2)+'\n').toMatchFileSnapshot('./'+a.viewport.w+'.json');
  }finally{study.dispose();old.dispose();}
},120000);
