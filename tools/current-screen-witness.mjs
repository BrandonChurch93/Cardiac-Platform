// CPU-only receipt reader. Capture jobs are not imported. This module has NO aggregate-pass state.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync as read,realpathSync,statSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import {staticFingerprint} from './static-fingerprint.mjs';
const pin='66ee60a6591c287b9278ca79c9d6d7c40e0c97b1',rev='3cfaebd6152eb6ca86e9bc46c5a6e6d857cba702';
const dist='f6bdd7aaec473265e1e5080822cf360e52bfc20cd5e1d846ce554594878db3e8';
const reports={standard:'257ca41d84fbe4ebd800a3d214155420277e3921acbe1559d66527ec0f5fa893',fold:'deb5408a04479c1dade22558d2becbc42471efc2b506acb2bd5ab05041a1cf19'};
const checkers={screens:'ade71f063b6879c4e744562031a42b10887d5714d1b01f6a2288c45cd7ad3040','phone-fold':'608067c5ad0e6b374e0b1b0cff0a06195d2de95d0c7d0d812f1eb70a5f337cd3'};
const unresolved='timed guide; four independent guarded local handoffs and press states; protected touch/keyboard/contour, chart, sticky-header, first-entry, fit and dialog returns; outline focus and gallery/fallback journeys';
const git=(repo,...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8'}).trim(),sha=b=>createHash('sha256').update(b).digest('hex');
export function appliesToCurrent(repo='.'){return git(repo,'merge-base',pin,'HEAD')===pin;}
export function replayCurrentNative(repo='.',evidence=process.env.CARDIAC_CURRENT_SCREEN_ROOT??'out/work/ordinary-current-3cfaebd6152e-f6bdd7aaec47'){
 repo=realpathSync(repo);const root=realpathSync(resolve(repo,evidence));
 const inputs=['config/showcase.json','src/app','src/ui','src/copy','src/site','src/core','src/probe','src/world/heart','src/world/room','src/engine','src/bootstrap.ts','index.html','vite.config.ts','package.json','package-lock.json','tools/route-files.mjs','tools/credits.mjs'];
 assert(appliesToCurrent(repo),'Not the integrated ordinary software lineage');
 assert.equal(git(repo,'diff','--name-only',pin,'--',...inputs),'','Product inputs differ from capture software');
 assert.equal(staticFingerprint(join(repo,'dist')),dist,'Wrong live product distribution');
 for(const [name,h] of Object.entries(checkers))assert.equal(sha(read(join(repo,'src/scenes/route-audit',name+'.mjs'))),h,'Capture checker drift: '+name);
 const bytes=(p,h)=>{assert(!p.split('/').some(s=>s===''||s==='.'||s==='..'));const file=realpathSync(join(root,p));assert.equal(relative(root,file),p,'Redirected evidence path');assert(statSync(file).isFile());const b=read(file);assert.equal(sha(b),h,'Original SHA-256 mismatch: '+p);return b;};
 const cfg=JSON.parse(read(join(repo,'config/showcase.json'))),channel=cfg.cases.wren.channels[0];
 const targets=[...cfg.site.sections.map(s=>({code:s.code,path:cfg.routes.site+'#'+s.code.toLowerCase(),state:s.heartState,site:true})),...cfg.screens.map(s=>({code:s.code,path:cfg.routes.app+s.address,state:s.heartState,site:false}))];
 assert.equal(new Set(targets.map(t=>t.code)).size,46);assert.deepEqual(cfg.layout.sizes,{wide:{width:1920,height:1080},medium:{width:1280,height:800},tablet:{width:834,height:1194},phone:{width:390,height:844}});
 const folders={},phone=[];
 for(const [suite,h] of Object.entries(reports)){
   const doc=JSON.parse(bytes(suite+'/audit.json',h)),standard=suite==='standard',cases=standard?targets:targets.filter(t=>t.code==='FI-4');
   const sizes=standard?Object.entries(cfg.layout.sizes):[['phone',cfg.layout.sizes.phone],['short-phone',{width:375,height:667}]];
   const expected=sizes.flatMap(([size,vp])=>cases.map(t=>({size,vp,t}))),hashes=new Set();
   assert.equal(doc.rev,rev);assert.equal(doc.bundleSha256,dist);assert.equal(doc.browser,'156.0.8078.48');assert.equal(doc.mode,standard?'standard 184; includes nominal FI-4 first-fold and touch checks':'focused FI-4 both');
   assert(!doc.provenance&&doc.passed===true);assert.deepEqual(doc.errors,[]);
   for(const v of [doc.expected,doc.attempted,doc.captured,doc.clean,doc.rows.length])assert.equal(v,expected.length);
   const addresses=new Set(targets.map(t=>t.path.split('#')[0]));assert.deepEqual(new Set(Object.keys(doc.addresses)),addresses);
   for(const p of addresses){const a=doc.addresses[p];assert(a.physicalIndex&&a.http===200);assert.deepEqual(a.failures,[]);}
   for(const [i,{size,vp,t}] of expected.entries()){
     const r=doc.rows[i],g=r.geometry,a=g.atlas;
     assert.deepEqual([r.size,r.code,r.path,r.png],[size,t.code,t.path,size+'/'+t.code+'.png']);assert.deepEqual(r.viewport,vp);assert.deepEqual(r.faults,[]);
     assert(g.chip&&g.heading&&g.collisions===0&&g.canvasPixels.every(n=>n>0));assert.equal(a.fixture,'phase-1-atlas-heart');assert.equal(a.heartReady,'true');
     assert.deepEqual([a.frame,a.renderedState,a.triangles],['19','study','149500']);assert.equal(a.heartState,t.state);assert.equal(t.site?a.section:a.screen,t.code);
     assert(r.atlasCrop.tissueColored>=10&&r.atlasCrop.redRange>=24);assert(!hashes.has(r.sha256));hashes.add(r.sha256);
     const b=bytes(suite+'/'+size+'/'+t.code+'.png',r.sha256);assert.equal(b.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(b.toString('ascii',12,16),'IHDR');assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[vp.width,vp.height]);
     if(t.code==='FI-4'&&size.includes('phone')){
       const f=r.firstFold;assert.deepEqual(f.faults,[]);assert.deepEqual(f.layout,[vp.width,vp.height]);assert.deepEqual(f.insets,[0,0,34,0]);assert.equal(f.scrollY,0);assert.equal(f.scale,1);
       assert.deepEqual([f.term.text,f.definition.text],[channel.name,channel.length.value+' × '+channel.width.value+' '+channel.width.unit]);
       for(const q of [f.term,f.definition]){assert(q.fontPx>=15&&q.hitTest.points>0&&!q.hitTest.paintedCover);assert.deepEqual(q.blocked,[]);assert.deepEqual(q.clips,[]);assert(q.lines.length&&q.lines.length===q.ink.length&&q.ink.every(l=>l.complete&&l.ink>0));assert(q.lines.every(l=>l.left>=f.safe.left&&l.right<=f.safe.right&&l.top>=f.safe.top&&l.bottom<=f.safe.bottom));}
       assert(f.touch.openedModelLimits&&f.touch.swipes>0);assert.deepEqual(f.touch.faults,[]);assert.equal(new Set(f.touch.expected).size,10);assert.deepEqual(new Set(f.touch.seen),new Set(f.touch.expected));phone.push([suite,size,r.sha256]);
     }
   }folders[suite]={native:hashes.size,reportSha256:h};
 }
 assert.equal(phone.length,3);return {scope:'NATIVE COVERAGE ONLY',revision:rev,dist,folders,phone,aggregate:'HOLD',unresolved};
}
// New journey evidence requires a separate, reviewed, pinned reader. Never accept a report's flag,
// a missing optional profile field, an old signed artifact alone, or speculative future evidence.
export function currentScreenAggregate(repo='.',evidence){
 const result=replayCurrentNative(repo,evidence);
 console.log('NATIVE COVERAGE VERIFIED (screen subcheck only): '+result.folders.standard.native+' standard + '+result.folders.fold.native+' FI-4; all original files verified.');
 throw Error('Current protected journeys not verified: '+unresolved);
}
export function guardScreenAggregate(legacy,repo='.',evidence){
 if(appliesToCurrent(repo))return currentScreenAggregate(repo,evidence);
 // A rebase, unrelated private build or relabelled checkout cannot choose the legacy shortcut.
 assert.equal(git(repo,'merge-base',pin,'HEAD'),git(repo,'rev-parse','HEAD'),'Unregistered visitor lineage');
 assert.equal(git(repo,'diff','--name-only','HEAD','--','kit/evidence'),'','Historical profile files changed');
 return legacy();
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 assert.equal(process.argv.length,4,'node tools/current-screen-witness.mjs PRODUCT EVIDENCE');
 console.log(JSON.stringify(replayCurrentNative(process.argv[2],process.argv[3]),null,2));
}
