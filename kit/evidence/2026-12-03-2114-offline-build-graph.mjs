// Offline only; no server, browser, install, product source edits or network measurements.
// Arguments: retained selected dist, freshly rebuilt stock dist, private candidate dist, exact candidate source tree.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const [selected,stock,candidate,root]=process.argv.slice(2).map(p=>path.resolve(p));assert(root,'Supply four paths.');
const sha=b=>createHash('sha256').update(b).digest('hex'),walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const snap=p=>{const rows=walk(p).map(f=>path.relative(p,f)).sort().map(n=>[n,sha(fs.readFileSync(path.join(p,n)))]);return {files:rows.length,digest:sha(JSON.stringify(rows)),entries:new Map(rows)}};
const a=snap(selected),s=snap(stock),c=snap(candidate);assert.equal(a.digest,'6422a5a96269577727b887d99700b0de2517abbec6fe163adbed378c419a6d4b');
assert.deepEqual(a,s);const version=createRequire(path.join(root,'package.json'));const {build}=await import(pathToFileURL(version.resolve('vite')));
process.chdir(root);const product=await build({root,configFile:path.join(root,'vite.config.ts'),logLevel:'error',build:{write:false}});
const out=[].concat(product).flatMap(b=>b.output),chunks=out.filter(f=>f.type==='chunk');
const evidence=[];for(const chunk of chunks){
 assert.equal(sha(Buffer.from(chunk.code)),c.entries.get(chunk.fileName),'audit build differs: '+chunk.fileName);
 for(const [id,m] of Object.entries(chunk.modules))if(m.renderedLength>0)evidence.push({chunk:chunk.fileName,id:id.split('?')[0].replaceAll('\\','/'),rendered:m.renderedLength});
}
const extraScripts=out.filter(f=>f.type==='asset'&&f.fileName.endsWith('.js'));
for(const f of extraScripts)assert.equal(sha(Buffer.from(f.source)),c.entries.get(f.fileName),'audit worker differs: '+f.fileName);
const fileType=(m,suffix)=>[...m.keys()].filter(n=>n.endsWith(suffix)).sort();
const auditedJS=[...chunks,...extraScripts].map(f=>f.fileName).sort();assert.deepEqual(auditedJS,fileType(c.entries,'.js'));
const html=fileType(s.entries,'.html');assert.deepEqual(html,fileType(c.entries,'.html'),'a static route entry disappeared');
const matched=suffix=>evidence.filter(e=>e.id.endsWith('/'+suffix)).map(e=>e.chunk);
const diagnosed=['src/app/selectedPlanLocator.ts','src/scenes/picking-study/ordinary-cell-harness.ts','src/scenes/presentation-seam/registered-point.ts',
 'src/scenes/picking-study/face-painter.ts','src/scenes/picking-study/lab.ts'];
const bounded='src/scenes/presentation-seam/committed-point.ts';if(fs.existsSync(path.join(root,bounded)))diagnosed.push(bounded);
for(const name of diagnosed){assert(fs.existsSync(path.join(root,name)));assert.deepEqual(matched(name),[],'private diagnostic in ordinary build: '+name)}
const common=[...s.entries].filter(([n,hash])=>c.entries.get(n)===hash).map(([n])=>n);
const lockedAssets=[...s.entries.keys()].filter(n=>/\/heart-(light|full)-.+\.bin$/.test(n)||/\/light-unpack\.worker-.+\.js$/.test(n));
assert.equal(lockedAssets.length,3);for(const n of lockedAssets)assert(common.includes(n),'selected asset changed: '+n);
const basic=['src/core/SceneCore.ts','src/core/presentation.ts','src/app/WallPointEditor.tsx','src/app/selectedPointScope.ts'];
console.log(JSON.stringify({stock:{files:s.files,dist:s.digest},candidate:{files:c.files,dist:c.digest},
 sameRelativeNameAndContents:common.length,sharedLockedAssets:lockedAssets,matchedEmittedJavaScriptChunks:chunks.length,
 fullJavaScriptInventory:{stock:fileType(s.entries,'.js').length,candidate:auditedJS.length,extraScriptAssets:extraScripts.map(f=>f.fileName)},unchangedHtmlPathCount:html.length,
 diagnosticsAbsentFromTheseEmittedChunkModules:diagnosed,ordinaryHooksOrOwners:Object.fromEntries(basic.map(n=>[n,matched(n)])),
 transferMeasured:false,installOrRelease:false},null,2));
