// Offline receipt→file verification. Refuse unaccounted native photos or invented duplicates.
import {readFileSync,readdirSync} from 'node:fs';import {resolve,join} from 'node:path';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const dir=resolve(process.argv[2]),map=new Map(),read=(d,f='audit.json')=>JSON.parse(readFileSync(join(dir,d,f))),digest=f=>createHash('sha256').update(readFileSync(join(dir,f))).digest('hex');
const add=(d,p,h)=>{const name=join(d,p);assert(!map.has(name)||map.get(name)===h,name);assert.equal(digest(name),h,name);map.set(name,h)};
for(const d of ['chart-legacy','intake'])for(const r of read(d).runs)for(const p of r.shots)add(d,r.w+'/'+p.name+'.png',p.sha);
for(const r of read('headers-legacy').runs)for(const p of r.pics)add('headers-legacy',r.size+'/'+p.label+'.png',p.sha256);
for(const d of ['control-retry','workspace','entry-trace'])for(const v of read(d).runs)for(const p of v.photos??v.shots)add(d,(d==='entry-trace'?v.width+'-'+v.mode:v.width)+'/'+p.file,p.sha256);
for(const d of ['pill-375-no-preference','pill-390-reduce','pill-375-reduce']){const v=read(d,'receipt.json');for(const [label,p] of Object.entries(v.poses))add(d,label+'.png',p.screenshotSha256);for(const p of Object.values(v.pill))add(d,p.file,p.sha256)}
for(const d of ['fit-standard','fit-fold'])for(const p of read(d).rows)add(d,p.png,p.sha256);
const guide='guide-visitor-852b2f0-native';for(const p of read(guide).pictures)add(guide,p.file,p.sha256);
for(const [key,p] of Object.entries(read('fit-poses').images))add('fit-poses',key+'.png',p.sha256);
for(const p of read('sticky').rows)for(const m of ['touch','key'])add('sticky',p.width+'/'+p.name+'-'+m+'.png',p[m+'Image']);
for(const p of read('dialog').rows){add('dialog',p.width+'/'+p.pose+'-open.png',p.openImage);add('dialog',p.width+'/'+p.pose+'-dismissed.png',p.image)}
function walk(d=''){return readdirSync(join(dir,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(d,e.name)):[join(d,e.name)])}
const all=walk().filter(f=>f.endsWith('.png')).sort();assert.deepEqual(all,[...map.keys()].sort());for(const f of all)console.log(map.get(f)+'  '+f)
