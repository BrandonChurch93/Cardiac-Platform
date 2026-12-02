import {copyFileSync,existsSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {basename,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8'));
const paths=process.argv.slice(2),keys=paths.includes('--keys'),files=paths.filter(x=>x!=='--keys');
if(!files.length)throw Error('Usage: npm run status -- [--keys] picture [picture …] [finished .mp4]. Only attach OUTPUT copies.');
const now=new Date(),date=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Boise',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(now).replace(/[^0-9]/g,'');
const dir=resolve(`out/work/delivery/${date}`);mkdirSync(dir,{recursive:true});
const list=[];
for(const k of cfg.keys){const bytes=readFileSync(k.file);if(createHash('sha256').update(bytes).digest('hex')!==k.sha256)throw Error('Changed approved picture: stop.');if(keys){let dst=`${dir}/${basename(k.file)}`;copyFileSync(k.file,dst);list.push(dst);}}
const n=files.filter(x=>!x.toLowerCase().endsWith('.mp4')).length;if(n+(keys?cfg.keys.length:0)>cfg.status.shots)throw Error('Too many status images');
for(const f of files){if(!existsSync(f)||!statSync(f).isFile())throw Error(`Missing ${f}`);
 const dst=`${dir}/${basename(f)}`;if(/\.mp4$/i.test(f))copyFileSync(f,dst);else await sharp(f).resize({width:cfg.status.longEdgePx,height:cfg.status.longEdgePx,fit:'inside',withoutEnlargement:true}).toFile(dst);list.push(dst);}
writeFileSync(`${dir}/delivery.json`,JSON.stringify({when:now.toISOString(),timeZone:'America/Boise',files:list.map(basenameSafe)},null,2)+'\n');console.log(`Disposable copies:\n${list.join('\n')}`);
function basenameSafe(f){return basename(f);}
