// The pre-9:45 archived publication/visitor diagnostic. It does not decide a kit size gate.
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {join,basename,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {staticFingerprint} from './static-fingerprint.mjs';
import {readVisit,readSiteTrace,networkHolds} from './first-download.mjs';
const cfg=JSON.parse(readFileSync('config/showcase.json'));
const args=process.argv.slice(2),visitFiles=[];let root=resolve('dist'),origin;
for(let i=0;i<args.length;i+=2){
 const [key,value]=args.slice(i,i+2); assert(value&&!value.startsWith('--'),`Missing argument for ${key}`);
 if(key==='--dist')root=resolve(value);
 else if(key==='--visit')visitFiles.push([readVisit,value]);
 else if(key==='--site-trace')visitFiles.push([readSiteTrace,value]);
 else if(key==='--published-origin')origin=value;
 else throw Error(`Unknown hostcheck argument: ${key}`);
}
function walk(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(join(dir,x.name)):[join(dir,x.name)]);}
assert(existsSync(join(root,'index.html')),'Missing built entry point');
const files=walk(root),total=files.reduce((n,x)=>n+statSync(x).size,0),limit=cfg.host.maxTotalMb*1e6;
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
console.log(`Static inventory only: ${files.length} files / ${total} B. Entry assets exist; no supplied audio or approved originals in the site.`);
const fingerprint=staticFingerprint(root),visits=[];
console.log(`First download: strictly under ${cfg.perf.firstPaintMb*1e6} B per level (config perf.firstPaintMb).`);
for(const [reader,file] of visitFiles){
 const v=reader(file,root,fingerprint,cfg);visits.push(v);
 if(v.firstFrameMs!=null) console.log(`First captured PNG at/after navigation: ${v.firstFrameMs.toFixed(1)} ms; initial bytes at that sample ${v.firstFrameBytesKnown?'fully accounted for':'UNKNOWN: response in flight'}. Neither site ownership, actual display time nor a light heart is implied.`);
 for(const m of v.marks){
  console.log(`${v.local?'LOCAL':'ORIGIN '+v.origin} ${v.route} ${m.label}: ${m.bodies} encoded body B / ${m.transfer} transfer B including HTTP overhead; ${JSON.stringify(m.encodings)}; ${m.bodyUnder&&m.transferUnder?'UNDER':'NOT UNDER'}.`);
 }
}
console.log('Ready-boundary counts are not first-paint timestamps. They do not prove that the loading line or a light heart appeared.');
const holds=networkHolds(visits,cfg,origin);
if(holds.length){for(const h of holds) console.error('HOLD: '+h);process.exitCode=1;}
else console.log('Network size line passed for the supplied published site visits. No visual or phase approval.');
