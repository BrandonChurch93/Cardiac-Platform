import {beforeAll,describe,expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {emptyBook,sessionReducer as reduce,type Book} from '../../app/caseSession';
import {demo,resolveRoute,screenPath,config} from '../../app/routes';
import {fixturePaths,type PlanPaths,type WallPoint} from '../../engine/index.mjs';
import {readPinnedExterior} from '../../engine/registration/read-atlas.mjs';
import {registerExterior} from '../../engine/registration/surface.mjs';
import measured from '../../engine/registration/measured.json';
import alternate from '../../engine/intrinsic/construction.json';
import {construction,observePL2,prepareExterior,resolvePL2,type Observation} from './selected';

const route=(code:string)=>resolveRoute(screenPath(code,demo));
const enter=(code='PL-2')=>reduce(emptyBook(),{type:'enter',code});
const view=(book:Book,previous:Observation|null=null)=>observePL2(route('PL-2'),book,previous);
function ready(observation:Observation) { if (!observation.ok) throw Error(observation.reason); return observation; }
const decoded=readPinnedExterior(); // read-atlas independently checks the entire GLB digest
if (!(decoded.positions instanceof Float32Array) || !(decoded.indices instanceof Uint32Array)) throw Error('Unexpected GLB attribute type');
const mesh={positions:decoded.positions,indices:decoded.indices};
let registration:Awaited<ReturnType<typeof prepareExterior>>;
beforeAll(async()=>{registration=await prepareExterior(construction,mesh);expect(registration.ok).toBe(true)});
const digest=(...rel:string[])=>{
  const h=createHash('sha256'); for (const p of rel) h.update(readFileSync(new URL(p,import.meta.url)));return h.digest('hex');
};
// From the existing app's caseSession.test / verify-case-handoff input. Not
// a clinical coordinate, screenshot, or substitute for a user's selection.
const recordedSketch:PlanPaths=[[[42,42],[42,47]]];
const edit=(paths:PlanPaths)=>reduce(enter(),{type:'editSketch',paths});
const cases=()=>({
  v1:reduce(enter(),{type:'choose',version:'v1'}),
  v2:enter(),
  sketch:edit(structuredClone(recordedSketch))
});

describe('current PL-2 plan is not a selected vertex',()=>{
  it('uses the resolved address and working selection, not initial address or default version',()=>{
    const b=reduce(enter('PL-1'),{type:'choose',version:'v1'});
    expect(b.current?.startedAt).toBe('PL-1');
    const s=ready(view(b));expect(s.selection.version).toBe('v1');
    expect(s.vertices.map(v=>v.uv)).toEqual(fixturePaths('v1').flat());
    expect(resolvePL2(s,null,registration)).toEqual({ok:false,reason:'vertex-not-selected'});
    expect(resolvePL2(observePL2(route('FI-4'),b),s.vertices[0],registration)).toEqual({ok:false,reason:'not-pl2'});
    expect(observePL2(resolveRoute('/not-a-screen'),b)).toEqual({ok:false,reason:'not-pl2'});
  });
  it('refuses missing, unsupported or mismatched state, including empty and malformed sketches',()=>{
    expect(resolvePL2(null)).toEqual({ok:false,reason:'missing-observation'});
    expect(view(emptyBook())).toEqual({ok:false,reason:'missing-session'});
    expect(view(enter('PL-1'))).toEqual({ok:false,reason:'no-plan-selected'});
    const r=route('PL-2'); if (r.kind!=='screen') throw Error('fixture route');
    expect(observePL2({...r,patient:undefined},enter())).toEqual({ok:false,reason:'wrong-case'});
    const b=enter();expect(view({...b,current:{...b.current!,caseId:'other-case'}})).toEqual({ok:false,reason:'wrong-case'});
    expect(view({...b,current:{...b.current!,selected:'future' as never}})).toEqual({ok:false,reason:'unsupported-version'});
    expect(view({...b,current:{...b.current!,selected:'sketch'}})).toEqual({ok:false,reason:'invalid-chart-paths'});
    expect(view(edit([]))).toEqual({ok:false,reason:'empty-sketch'});
    for (const bad of [[[[0,0]]],[[[0,0],[80,63]]],[[[0,NaN],[1,1]]],[[Array(2),[1,1]]]])
      expect(view(edit(bad as PlanPaths))).toEqual({ok:false,reason:'invalid-chart-paths'});
  });
  it('compares issued references, never supplied indices, coincident UVs or a self-built inventory',()=>{
    const b=enter(),s=ready(view(b)),ref=s.vertices[0];
    for (const other of [{...ref},{...ref,pathIndex:999},{...ref,vertexIndex:-1},structuredClone(ref)])
      expect(resolvePL2(s,other,registration)).toEqual({ok:false,reason:'stale-or-foreign-vertex'});
    expect(resolvePL2({...s,vertices:[ref]},ref,registration)).toEqual({ok:false,reason:'stale-or-foreign-vertex'});
    const copied=ready(view(reduce(b,{type:'editSketch',paths:fixturePaths('v2')})));
    expect(copied.vertices.map(v=>v.uv)).toEqual(s.vertices.map(v=>v.uv));
    expect(copied.selection.version).toBe('sketch');
    expect(resolvePL2(copied,ref,registration)).toEqual({ok:false,reason:'stale-or-foreign-vertex'});
  });
  it('invalidates old choices on version switch, edit, undo, redo, replay, restoreBook and route return',()=>{
    const b=enter(),s=ready(view(b)),v=s.vertices[0],changed=reduce(b,{type:'choose',version:'v1'});
    expect(view(b,s)).toBe(s);expect(resolvePL2(view(b,s),v,registration).ok).toBe(true);
    const undo=reduce(changed,{type:'undo'});expect(undo.current).toBe(b.current);
    const restored=reduce(changed,{type:'restoreBook',book:b});expect(restored).toBe(b);
    for (const book of [changed,undo,reduce(undo,{type:'redo'}),reduce(b,{type:'replay',code:'PL-2'}),
      reduce(b,{type:'restore',code:'PL-2'}),restored])
      expect(resolvePL2(view(book,view(changed,s)),v,registration)).toEqual({ok:false,reason:'stale-or-foreign-vertex'});
    const away=observePL2(route('PL-3'),b);
    expect(resolvePL2(away,v,registration)).toEqual({ok:false,reason:'not-pl2'});
    expect(resolvePL2(view(b,away),v,registration)).toEqual({ok:false,reason:'stale-or-foreign-vertex'});
    const draft=edit(recordedSketch),original=ready(view(draft));
    const appended=reduce(draft,{type:'editSketch',paths:[...recordedSketch,...fixturePaths('v1')]});
    for (const newer of [appended,reduce(appended,{type:'undo'})])
      expect(resolvePL2(view(newer),original.vertices[0],registration)).toEqual({ok:false,reason:'stale-or-foreign-vertex'});
  });
  it('copies chart pairs; duplicate points on different committed paths retain distinct identity',()=>{
    const lines=structuredClone(recordedSketch),book=edit([...lines,...lines]);const s=ready(view(book));
    const a=s.vertices[0],b=s.vertices[2];expect(a.pathIndex).toBe(0);expect(b.pathIndex).toBe(1);
    expect(a.uv).toEqual(b.uv);expect(a).not.toBe(b);lines[0][0][0]=0;
    expect(a.uv).toEqual(recordedSketch[0][0]);expect(Object.isFrozen(a.uv)&&Object.isFrozen(a)&&Object.isFrozen(s.vertices)).toBe(true);
    expect(resolvePL2(view(book,s),a,registration)).toEqual({ok:false,reason:'stale-or-foreign-vertex'});
    for (const ref of [a,b]) {const result=resolvePL2(s,ref,registration);expect(result.ok&&result.vertex===ref).toBe(true);}
  });
  it('does not renew an old identity if a caller replaces the session on the same book object',()=>{
    const b=enter(),s=ready(view(b));b.current={...b.current!};
    expect(resolvePL2(view(b,s),s.vertices[0],registration)).toEqual({ok:false,reason:'stale-or-foreign-vertex'});
  });
});

describe('exact registered rest exterior only',()=>{
  it('rejects a second real construction on this same GLB, wrong pins, missing map and a forged handle',async()=>{
    expect(digest('../../engine/registration/pin.json','../../engine/registration/surface.mjs')).toBe(construction.registrationHash);
    const s=ready(view(enter())),ref=s.vertices[0];
    expect(alternate.glbSha256).toBe(construction.glbSha256);expect(alternate.mesh).toBe(construction.mesh);
    for (const id of [{...construction,registrationHash:digest('../../engine/intrinsic/construction.json')},
      ...(['glbSha256','mesh','space','positionsSha256','indicesSha256'] as const).map(k=>({...construction,[k]:'wrong'}))]) {
      const refusal=await prepareExterior(id,mesh);
      expect(resolvePL2(s,ref,refusal)).toEqual({ok:false,reason:'registration-mismatch'});
    }
    for (const missing of [null,await prepareExterior(null,mesh),await prepareExterior(construction,null)])
      expect(resolvePL2(s,ref,missing)).toEqual({ok:false,reason:'registration-absent'});
    expect(resolvePL2(s,ref,{ok:true,construction})).toEqual({ok:false,reason:'registration-mismatch'});
  });
  it('re-hashes ordered GLB positions and indices; no nearest-face substitute for damaged geometry',async()=>{
    const s=ready(view(enter())),positions=mesh.positions.slice(),indices=mesh.indices.slice();
    positions[0]+=1;[indices[0],indices[1]]=[indices[1],indices[0]];
    for (const g of [{...mesh,positions},{...mesh,indices},{...mesh,positions:new Float32Array(3)}])
      expect(resolvePL2(s,s.vertices[0],await prepareExterior(construction,g))).toEqual({ok:false,reason:'geometry-refused'});
  });
  it('propagates actual chart holes/folds even with valid, explicitly supplied committed coordinates',()=>{
    for (const reason of ['outside-patch','ambiguous-sheet','grazing-face','ray-miss'] as const) {
      const p=measured.example[reason] as WallPoint;
      const s=ready(view(edit([[p,recordedSketch[0][0]]])));
      const r=resolvePL2(s,s.vertices[0],registration);
      expect(r).toEqual({ok:false,reason:'unregistered-vertex',detail:reason});
      expect(resolvePL2(s,s.vertices[1],registration).ok).toBe(true);
    }
  });
  it('does not turn two registered endpoints into a claim about their intervening stroke',async()=>{
    const gap:PlanPaths=[[[31,18],[33,18]]]; // Existing negative in surface.node-test.mjs.
    const s=ready(view(edit(gap)));
    for (const vertex of s.vertices) {
      const r=resolvePL2(s,vertex,registration);
      expect(r.ok&&r.kind).toBe('explicit-chart-vertex-on-rest-exterior');
    }
    const line=(await registerExterior(mesh)).measureStroke(gap[0]);
    expect(line.complete).toBe(false);expect(line.surfaceMm).toBeNull();
  });
  it('reproduces actual original faces, indexed vertices and barycentric rest positions on all listed inputs',async()=>{
    const rows=Object.entries(cases()).map(([version,book])=>{
      const s=ready(view(book));const paths=version==='sketch'?recordedSketch:fixturePaths(version as 'v1'|'v2');
      expect(s.vertices.map(v=>v.uv)).toEqual(paths.flat());
      const vertices=s.vertices.map(vertex=>{
        const r=resolvePL2(s,vertex,registration);if (!r.ok) throw Error(r.reason);
        const {faceIndex,indices,bary,rest,uv}=r.anchor;
        const original=Array.from(mesh.indices.subarray(faceIndex*3,faceIndex*3+3));
        expect(indices).toEqual(original);expect(uv).toEqual(paths[vertex.pathIndex][vertex.vertexIndex]);
        expect(r.vertex.selection).toBe(s.selection);expect(bary.reduce((a,b)=>a+b,0)).toBeCloseTo(1,12);
        for (let k=0;k<3;k++) expect(rest[k]).toBeCloseTo(indices.reduce((a,id,j)=>a+bary[j]*mesh.positions[3*id+k],0),10);
        for (const x of [r,r.anchor,indices,bary,rest,r.construction,s.selection]) expect(Object.isFrozen(x)).toBe(true);
        return {path:vertex.pathIndex,vertex:vertex.vertexIndex,uv,faceIndex,indices,bary,rest};
      });
      if(version==='v2'){
        // Faces from the separately gated projection-study fixture, not a new projection.
        expect(vertices.map(v=>v.faceIndex)).toEqual([75758,37379,29080,9041]);
        expect(vertices.length).not.toBe(config.cases.wren.plans.v2.points.value);
      }
      return {selection:s.selection,withoutExplicitChoice:resolvePL2(s,null,registration),vertices};
    });
    const original=enter(),current=ready(view(original)),choice=current.vertices[0],v1=view(cases().v1,current);
    const restored=reduce(cases().v1,{type:'restoreBook',book:original});
    const rejected=Object.entries(measured.example).filter(([k])=>k!=='accepted').map(([,point])=>{
      const s=ready(view(edit([[point as WallPoint,recordedSketch[0][0]]])));
      return {uv:point,result:resolvePL2(s,s.vertices[0],registration)};
    });
    const refusalControls={
      restoredSameBook:resolvePL2(view(restored,v1),choice,registration),
      foreignIndex:resolvePL2(current,{...choice,pathIndex:999},registration),
      absentMap:resolvePL2(current,choice,null),
      sameGlbOtherMap:resolvePL2(current,choice,await prepareExterior({...construction,registrationHash:digest('../../engine/intrinsic/construction.json')},mesh)),
      refusedChartVertices:rejected
    };
    const receipt={scope:'CPU only. Each vertex queried separately as an explicit control; no live vertex choice, world position, visibility, line coverage or inner-wall correspondence.',construction,rows,refusalControls};
    await expect(JSON.stringify(receipt,null,2)+'\n').toMatchFileSnapshot('./measured.json');
  });
});
