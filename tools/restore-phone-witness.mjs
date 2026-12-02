// Rehydrate a private, content-addressed evidence delta. Never creates media
// from a description: each hard link must resolve to an exact existing file.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,linkSync,mkdirSync,readFileSync as read,realpathSync,statSync} from 'node:fs';
import {dirname,join,resolve,sep} from 'node:path';
const [destination,manifest,...earlier]=process.argv.slice(2);assert(destination&&manifest);
const dest=realpathSync(destination),roots=[dest,...earlier.map(p=>realpathSync(p))];
const inside=(root,p)=>{assert(/^pill-[a-z0-9-]+\/[a-zA-Z0-9._-]+$/.test(p)&&!p.includes('..'));return join(root,p);};
const sha=x=>createHash('sha256').update(x).digest('hex');
let count=0,links=0;
for(const [logical,rec] of Object.entries(JSON.parse(read(resolve(manifest))).files)){
  assert(/^[a-f0-9]{64}$/.test(rec.sha256)&&Number.isSafeInteger(rec.bytes)&&rec.bytes>0);
  const dst=inside(dest,logical),found=roots.map(r=>[r,inside(r,rec.identicalFile)]).find(([root,p])=>existsSync(p)&&realpathSync(p).startsWith(root+sep));
  assert(found,`Missing physical witness bytes: ${logical}`);const [,source]=found;
  assert(statSync(source).isFile());const b=read(source);assert.equal(b.length,rec.bytes);assert.equal(sha(b),rec.sha256,logical);
  if(existsSync(dst)){assert(realpathSync(dst).startsWith(dest+sep));assert.equal(sha(read(dst)),rec.sha256,dst);}
  else{mkdirSync(dirname(dst),{recursive:true});assert(realpathSync(dirname(dst)).startsWith(dest+sep));linkSync(source,dst);links++;}
  count++;
}
console.log(`Verified ${count} logical private files; restored ${links} exact hard links. Originals are unmodified.`);
