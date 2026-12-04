import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {execFileSync} from 'node:child_process';import {pathToFileURL,fileURLToPath} from 'node:url';
import {joinFloor,joinGallery} from './resource-subject-replay.mjs';import {project} from './acq/project.mjs';import {preflight,sha} from './acq/common.mjs';
import {complete} from './history.mjs';
const [old,b4]=process.argv.slice(2),read=n=>fs.readFileSync(path.join(old,n)),j=n=>JSON.parse(read(n)),p=j('ordinary.raw.json'),f=j('floor.raw.json'),g=j('gallery.raw.json'),sp=j('floor.projection.json');
await preflight();assert.equal(p.subject,'2d4a6100673bc9eea2d843571e21b9d093f80c26');assert.equal(p.distTreeSha256,'dc6e15e1850c8b2696c7b36fdb182a3f6ba15eb1350f0c907619529c9b86d46d');
joinFloor(f,sp);joinGallery(g,read('gallery.raw.json.gallery.png'),read('gallery.raw.json.gallery-dom.png'));
for(const [scope,name,r] of [['probe','ordinary',p],['floor','floor',f],['gallery','gallery',g]]){const t=j(name+'.raw.json.wire.json').terminal;complete(scope,r,t);const bad=structuredClone(t);if(scope==='probe')bad.low[17].n++;assert.throws(()=>complete(scope,r,scope==='probe'?bad:bad-1));}
console.log('PASS original native terminal cross-checks; REJECT altered ordered probe, missing last floor presentation or gallery event');
const L=p=>import(pathToFileURL(path.resolve(p))),{policyRows,privateB4}=await L('tools/resource-subjects.mjs'),{compareCurrentResourceLoads}=await L('tools/phase-one-check.mjs');
const cfg=JSON.parse(fs.readFileSync('config/showcase.json')),ordinary={physicalFrames:364,rows:policyRows(j('canonical.json').results,cfg)},b=privateB4(b4),check=(P,F,G)=>compareCurrentResourceLoads(cfg.perf.budgets,ordinary,b,P,F,G);
check(p,f,g);console.log('PASS historical 085 native counts, independent PNGs, immutable B4 and every-frame arithmetic',p.rows.map(r=>r.frames),f.frames.length,g.frames.length);
const bad=structuredClone(f);bad.frames[1].framePeak=Number.MAX_SAFE_INTEGER;
assert.throws(()=>check(p,bad,g));assert.throws(()=>joinFloor(bad,sp));const gone=structuredClone(p);gone.rows[2].warmSignatures[0].n--;assert.throws(()=>check(gone,f,g));
const fake=Buffer.from(read('gallery.raw.json.gallery.png'));fake.fill(0,0,8);assert.throws(()=>joinGallery(g,fake,read('gallery.raw.json.gallery-dom.png')));
assert.throws(()=>project(f,read('floor.raw.json')));assert.throws(()=>execFileSync(process.execPath,[fileURLToPath(new URL('probe/reconcile.mjs',import.meta.url)),path.join(old,'ordinary.raw.json'),path.join(os.tmpdir(),'unused-old-reconcile-'+process.pid)],{stdio:'pipe'}));
console.log('REJECT overbudget transition/false ledger high-water, missing warm frame, swapped/corrupt raster, old floor/old probe presented to selected replay');
