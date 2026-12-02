import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const file=resolve(root,'parts/PARTS.json');
const configPath='config/showcase.json';
const config=JSON.parse(readFileSync(resolve(root,configPath),'utf8'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const shaPattern=/^[a-f0-9]{64}$/;
const git=args=>execFileSync('git',args,{cwd:root,maxBuffer:40*1024*1024});
const current=path=>sha(readFileSync(resolve(root,path)));
const original=(commit,path)=>sha(git(['show',`${commit}:${path}`]));
const sorted=keys=>[...keys].sort();
const deferred=new Set(['film-cut','film-mix','prompt-opening','review-page']); // kit/03-METHOD.md

// The first inventory identifies the actual preliminary code, a public record-only
// screen, an isolated study, or a declaration with no implementation. Never point
// to an unrelated screenshot or treat a spec hash as a shipped component.
const seed=[
  ['heart-mesh heart-inner','study','src/world/heart/cardiac-atlas.glb','src/world/heart/geometry.field','src/world/heart/decode.ts','src/world/heart/index.ts'],
  ['heart-maps','study','src/world/heart/maps.ts','src/world/heart/tissue.ts','src/world/heart/membrane.field','src/world/heart/vascular.field'],
  ['heart-detail wet-layer','study','src/world/heart/tissue.ts','src/world/heart/maps.ts','src/world/heart/membrane.field','src/world/heart/vascular.field'],
  ['beat','study','src/world/heart/beat.ts','src/world/heart/index.ts'],
  ['scar wave','screen-record','src/app/Wave.tsx','src/copy/record.ts'],
  ['room glass panels shell hairlines','study','src/ui/room.module.css','src/ui/chrome.tsx'],
  ['light','study','src/world/heart/index.ts'],
  ['post','study','src/core/SceneCore.ts'],
  ['text','study','src/app/Workspace.tsx','src/ui/room.module.css'],
  ['pointer','isolated-study','src/scenes/picking-study/face-painter.ts','src/scenes/picking-study/lab.ts'],
  ['capture','study','src/core/SceneCore.ts','tools/capture.mjs'],
  ['cases-arc','study','src/app/CaseRail.tsx','src/app/Workspace.tsx'],
  ['case-flight','declaration'],
  ['scan-stack assemble outline','screen-record','src/app/SessionPanels.tsx','src/app/Workspace.tsx'],
  ['screens-in screens-tw','study','src/app/Workspace.tsx','src/app/SessionPanels.tsx'],
  ['layers','study','src/app/Wave.tsx'],
  ['slice measure notes flow tube wall recorded upper','screen-record','src/app/Workspace.tsx','src/copy/record.ts'],
  ['view-switch','study','src/app/routes.ts','src/app/Workspace.tsx'],
  ['throw','declaration'],
  ['screens-fi','study','src/app/Workspace.tsx','src/app/Wave.tsx'],
  ['engine pacing run','study','src/engine/index.mjs','src/engine/worker.mjs','src/engine/grid.mjs','src/engine/wall.json'],
  ['lines','study','src/app/WallSketch.tsx','src/engine/geometry.mjs','src/ui/session.module.css'],
  ['split safety','screen-record','src/app/SessionPanels.tsx','src/copy/record.ts'],
  ['stent rings','screen-record','src/app/Workspace.tsx','src/copy/record.ts'],
  ['tool-row','declaration'],
  ['screens-pl sheet dock export screens-ho screens-po screens-sy','study','src/app/SessionPanels.tsx','src/app/caseSession.ts','src/app/Workspace.tsx'],
  ['beads sound','declaration'],
  ['guided-case','study','src/app/guideActions.ts','src/app/entry.tsx','src/app/WallSketch.tsx','src/ui/session.module.css'],
  ['site-sections site-scroll site-to-app','study','src/site/Story.tsx','src/app/entry.tsx'],
  ['load-line','declaration'],
  ['fallback-page','study','src/main.ts','index.html'],
  ['probe-page','study','src/probe/entry.ts','src/probe/measure.ts'],
  ['film-shots','isolated-study','src/film/timeline.ts','src/film/blocking.ts'],
  ['film-cut','isolated-study','cut/DEFAULT-GRID.json','src/film/grid.py'],
  ['prompt-opening film-mix','declaration'],
  ['review-page','study','review/working/index.html'],
  ['loop screenshot','declaration'],
];

export function newRegister(revision,hash=path=>original(revision,path)) {
  const index=new Map(), baseline={};
  for(const [ids,basis,...files] of seed)for(const id of ids.split(' ')){
    assert(!index.has(id),`Duplicate seed ${id}`);
    index.set(id,{basis,files});
  }
  assert.deepEqual(sorted(index.keys()),sorted(config.parts.map(x=>x.id)),'Seed/config mismatch');
  const rows=config.parts.map(({id,unit})=>{
    const {basis,files}=index.get(id);
    for(const path of files)baseline[path]??=hash(path);
    return {id,unit,state:'stand-in',basis,files};
  });
  return {version:1,baseline:{revision,configSha256:hash(configPath),files:baseline},parts:rows};
}

export function checkRegister(r,{phase,readHash=current,checkOriginal}={}) {
  assert(Number.isInteger(phase)&&phase>=1&&phase<=6,'Specify --phase=1 through --phase=6');
  assert.equal(r.version,1);assert.match(r.baseline.revision,/^[a-f0-9]{40}$/);
  assert.match(r.baseline.configSha256,shaPattern);
  const expected=new Map(config.parts.map(p=>[p.id,p.unit]));
  assert.deepEqual(sorted(r.parts.map(p=>p.id)),sorted(expected.keys()),'Every configured part must appear exactly once');
  const sources=new Set(), drift=[], held=[], declared=[];
  for(const row of r.parts){
    assert.equal(row.unit,expected.get(row.id),`Wrong unit: ${row.id}`);
    assert(['study','isolated-study','screen-record','declaration'].includes(row.basis),`Invalid basis: ${row.id}`);
    assert(Array.isArray(row.files)&&new Set(row.files).size===row.files.length,`Duplicate/invalid files: ${row.id}`);
    assert.equal(row.files.length===0,row.basis==='declaration',`Missing source or fabricated source for declaration: ${row.id}`);
    if(row.basis==='declaration')declared.push(row.id);
    for(const path of row.files){
      assert(typeof path==='string' && /^(src|tools|review|cut)\/[a-zA-Z0-9._/-]+$|^index\.html$/.test(path) && !path.split('/').includes('..'),`Invalid source path: ${row.id}`);
      sources.add(path);
    }
    // Fail closed until a per-part check can verify changed bytes AND fresh,
    // part-specific no-flag code/pixel evidence. Neither a rename nor a
    // change in a shared stylesheet may promote anything.
    assert.equal(row.state,'stand-in',`Unverified promotion of ${row.id}: no accepted stand-in removal receipt`);
    if(phase>=5 && (!deferred.has(row.id)||phase>=config.units.find(u=>u.id==='film').finalPhase))held.push(row.id);
  }
  assert.deepEqual(sorted(sources),sorted(Object.keys(r.baseline.files)),'Baseline/source paths differ');
  if(checkOriginal)assert.equal(checkOriginal(r.baseline.revision,configPath),r.baseline.configSha256,'Baseline config differs from original');
  for(const path of sources){
    const baseline=r.baseline.files[path];assert.match(baseline,shaPattern);
    if(checkOriginal)assert.equal(checkOriginal(r.baseline.revision,path),baseline,`Original source hash mismatch: ${path}`);
    if(readHash(path)!==baseline)drift.push(path);
  }
  return {count:r.parts.length,units:new Set(expected.values()).size,sources:sources.size,declared,drift,held};
}

if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  try{
    const args=process.argv.slice(2);
    if(args.includes('--create')){
      // Creation is write-once. Never rewrite hashes from the working tree.
      const revision=git(['rev-parse','HEAD']).toString().trim();
      const register=newRegister(revision);mkdirSync(resolve(root,'parts'),{recursive:true});
      writeFileSync(file,JSON.stringify(register,null,2)+'\n',{flag:'wx'});
    }
    const flag=args.find(x=>x.startsWith('--phase='));
    const phase=Number(flag?.split('=')[1]??JSON.parse(readFileSync(resolve(root,'kit/CLOCK.json'),'utf8')).phase);
    const r=JSON.parse(readFileSync(file,'utf8'));
    const result=checkRegister(r,{phase,checkOriginal:args.includes('--source-proof')?original:null});
    console.log(`Inventory: ${result.count} stand-ins across ${result.units} units; ${result.sources} original file hashes, ${result.declared.length} declaration-only parts. No part or scene is cleared.`);
    if(result.drift.length)console.log(`Changed sources, still stand-ins: ${result.drift.join(', ')}.`);
    if(result.held.length){console.error(`Phase ${phase} HELD by ${result.held.length} stand-ins: ${result.held.join(', ')}.`);process.exitCode=1;}
  }catch(error){console.error(error.message);process.exitCode=1;}
}
