import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {join,basename} from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const cfg=JSON.parse(readFileSync('config/showcase.json'));
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(join(dir,x.name)):[join(dir,x.name)]);}
assert(existsSync('dist/index.html'),'Missing built entry point');
const files=walk('dist'),total=files.reduce((n,x)=>n+statSync(x).size,0),limit=cfg.host.maxTotalMb*1e6;
assert(total<limit,`Static build exceeds ${limit} B`);
assert(files.every(x=>statSync(x).size<cfg.repo.maxFileMb*1e6),'Per-file cap exceeded');
assert(!files.some(x=>x.includes('references/approved')||x.includes('audio/supplied/')),'Private source input in output');
for(const p of files.filter(x=>x.endsWith('.html'))){
 const html=readFileSync(p,'utf8');
 assert(!/<(?:script|link|img|video|source|iframe|audio)\b[^>]*(?:src|href)=["'](?:https?:)?\/\//i.test(html),`Remote entry dependency in ${p}`);
 for(const m of html.matchAll(/(?:src|href)="(\.\/[^"#?]+)"/g)){const file=join(p.slice(0,-basename(p).length),m[1]);assert(existsSync(file),`Missing ${file}`);}
}
const all=execFileSync('git',['ls-files','-z'],{maxBuffer:10e6}).toString().split('\0').filter(Boolean);
assert(all.filter(existsSync).every(x=>statSync(x).size<cfg.repo.maxFileMb*1e6),'Oversized tracked file');
console.log(`Hostcheck: ${files.length} static files / ${total} B, within the project cap. Local entry assets exist; no supplied audio or approved originals in the site. This is not a Vercel deployment claim.`);
