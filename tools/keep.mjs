import {copyFileSync,existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {resolve,relative,basename,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const [round,...inputs]=process.argv.slice(2);
if(!round||!/^[a-z0-9-]+$/.test(round)||!inputs.length)throw Error('Usage: npm run keep -- <milestone-id> <out/work/file> …');
const c=JSON.parse(readFileSync('config/showcase.json','utf8')),dest=resolve('out/kept',round);
mkdirSync(dest,{recursive:true});
const log=`${dest}/MANIFEST.json`,previous=existsSync(log)?JSON.parse(readFileSync(log)): {revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),files:{}};
for(const p of inputs){const f=resolve(p);
 if(!f.startsWith(resolve('out/work')+sep)||!statSync(f).isFile())throw Error('Only locally generated outputs can be kept.');
 if(statSync(f).size>c.repo.maxFileMb*1e6)throw Error('Above repo limit; deliver externally.');
 const name=basename(f);copyFileSync(f,`${dest}/${name}`);previous.files[name]={bytes:statSync(f).size,sha256:createHash('sha256').update(readFileSync(f)).digest('hex')};}
writeFileSync(log,JSON.stringify(previous,null,2)+'\n');console.log(relative(process.cwd(),dest),Object.keys(previous.files));
