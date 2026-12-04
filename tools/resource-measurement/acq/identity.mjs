import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32e6}),sha=b=>createHash('sha256').update(b).digest('hex');
export function exactInputs(){
 assert.equal(git('rev-parse','HEAD^{tree}').trim(),'6b606def5bcb5adc80d0676a2a41f4490add825a');
 assert.equal(git('show','-s','--format=%P','HEAD').trim(),'7568e50eddba92c6fbc8c30be346966855eb1609 c80b7d343514b4dcc0ee0a815c2b7cf9f61a8452');
 const paths=['src','config','public','parts','cut/DEFAULT-GRID.json','tools','index.html','vite.config.*','tsconfig*.json','package*.json','.env*','.npmrc','vercel.json','ASSETS.md','references/approved'];
 const tree=git('ls-tree','-rz','HEAD','--',...paths).split('\0').filter(Boolean);assert(tree.length>0);
 for(const line of tree){const [meta,p]=line.split('\t'),[mode,type,id]=meta.split(' '),st=fs.lstatSync(p);assert(st.isFile(),p);assert.equal(type,'blob');
   assert.equal(st.mode&0o111?'100755':'100644',mode,p);const b=fs.readFileSync(p);assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),id,p);}
 assert.equal(git('diff','--cached','--name-only','HEAD','--',...paths),'');assert.equal(git('ls-files','--others','--',...paths),'');
 const expected=JSON.parse(fs.readFileSync(new URL('../dist-inventory.json',import.meta.url)));assert.equal(expected.length,87);
 assert(fs.lstatSync('dist').isDirectory());function inventory(d,prefix=''){return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>{const p=prefix+e.name,abs=d+'/'+e.name;if(e.isDirectory())return inventory(abs,p+'/');assert(e.isFile(),p);const b=fs.readFileSync(abs);return [[p,b.length,sha(b)]];});}
 assert.deepEqual(inventory('dist').sort(([a],[b])=>a<b?-1:a>b?1:0),expected,'served tree differs from exact 87-path/length/body inventory');
 return {sourceBlobs:tree.length,servedFiles:expected.length};
}
