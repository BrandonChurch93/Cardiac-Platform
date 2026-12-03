// CPU-only dependency accounting. Use a separate vite build --manifest;
// this is not a measured network transfer or proof of a compositor frame.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
const dir=resolve(process.argv[2]??'dist'),stock=resolve(process.argv[3]??'dist');
const read=(d,p)=>readFileSync(join(d,p)),hash=b=>createHash('sha256').update(b).digest('hex');
const graph=JSON.parse(read(dir,'.vite/manifest.json')),site=read(stock,'index.html').toString();
const htmlCss=site.match(/data-first-site-style[^>]*href="\.\/([^"]+)"/)[1];
assert(site.includes('id="pb-first-line"')&&site.includes('<!--pb-story:start-->')&&site.includes('href="/app/cases/"'));
assert(!read(stock,'app/cases/index.html').toString().includes('<!--pb-story:start-->'));
function closure(entries){
  const files=new Set(),seen=new Set();
  function walk(id){
    if(seen.has(id))return;seen.add(id);const row=graph[id];assert(row,id);files.add(row.file);
    for(const f of [...(row.css??[]),...(row.assets??[])])files.add(f);
    for(const dep of row.imports??[])walk(dep);
  }entries.forEach(walk);return files;
}
const cold=closure(['index.html','src/app/entry.tsx','src/core/first-heart.ts']);
cold.add('index.html');cold.add(htmlCss);
const hot=new Set([...closure(['src/world/heart/first-detail.ts'])].filter(f=>!cold.has(f)));
const bodies=s=>[...s].filter(f=>f.endsWith('.bin'));
assert.equal(bodies(cold).length,1);assert.match(bodies(cold)[0],/heart-light-[a-f\d]{64}\.bin$/);
assert.equal(bodies(hot).length,1);assert.match(bodies(hot)[0],/heart-full-[a-f\d]{64}\.bin$/);
const original=readdirSync(join(stock,'assets')).filter(n=>/^heart-[a-f\d]{64}\.bin$/.test(n));assert.equal(original.length,1);
let groups={};for(const [k,s] of [['through_light',cold],['additional_through_full',hot]]){
  const files=[...s].sort().map(f=>{
    const bytes=read(stock,f);
    if(f!=='index.html')assert.equal(hash(bytes),hash(read(dir,f)),'manifest and stock bytes differ: '+f);
    if(f.endsWith('.bin'))assert(f.includes(hash(bytes)));
    return {path:f,bytes:bytes.length,sha256:hash(bytes)};
  });groups[k]={rawBytes:files.reduce((n,f)=>n+f.bytes,0),files};
}
const budget=JSON.parse(readFileSync('config/showcase.json')).perf.firstPaintMb*1000000;
assert(groups.through_light.rawBytes<budget,'Uncompressed cold closure exceeds firstPaintMb');
console.log(JSON.stringify({kind:'static dependency upper bound, not a wire trace; includes linked worker even if unrequested',budget,
  diagram:'native Story HTML + CSS + once-only M9 line → React/visitor + strict light body → sized live exterior draw → strict late body → same mesh/material/canvas, current beat redraw',
  ...groups,combinedRawBytes:groups.through_light.rawBytes+groups.additional_through_full.rawBytes,
  nonOpeningOnly:{path:'assets/'+original[0],bytes:statSync(join(stock,'assets',original[0])).size}},null,2));
