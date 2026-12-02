import {appendFileSync,existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const dir='out/looks', log=`${dir}/LOOKS.ndjson`;
const [unit,how,...paths]=process.argv.slice(2);
if (!unit){console.log(existsSync(log)?readFileSync(log,'utf8').trim():'No built looks recorded.');process.exit(0);}
if (!how||!paths.length) throw Error('Usage: npm run look -- unit "what changed" image [clip]');
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8'));
if (!['proof',...cfg.units.map(x=>x.id)].includes(unit)) throw Error('Unknown look unit');
const files=paths.map(path=>{
 const full=resolve(path), p=relative(process.cwd(),full);
 if (p.startsWith('..')||!existsSync(full)||!statSync(full).isFile()) throw Error(`Missing repo file: ${path}`);
 return {path:p,bytes:statSync(full).size,sha256:createHash('sha256').update(readFileSync(full)).digest('hex')};
});
const row={at:new Date().toISOString(),commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),unit,how,files};
mkdirSync(dir,{recursive:true});appendFileSync(log,JSON.stringify(row)+'\n');console.log(row);
