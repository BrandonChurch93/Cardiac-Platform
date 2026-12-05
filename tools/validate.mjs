import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const c=JSON.parse(readFileSync('config/showcase.json','utf8'));
const manifest=readFileSync('references/approved/MANIFEST.sha256','utf8').split('\n').filter(Boolean);
assert.equal(manifest.length,c.keys.length);
for(const k of c.keys){
 const digest=createHash('sha256').update(readFileSync(k.file)).digest('hex');
 assert.equal(digest,k.sha256,`Changed key ${k.id}`);
 assert(manifest.some(row=>row.startsWith(digest)&&row.trimEnd().endsWith(k.file.split('/').pop())),`Unlisted ${k.id}`);
}
const ids=(rows,k)=>new Set(rows.map(r=>r[k]));
const screens=ids(c.screens,'code'), units=ids(c.units,'id'), keys=ids(c.keys,'id'), groups=ids(c.groups,'code');
assert.equal(screens.size,c.screens.length);assert.equal(ids(c.screens,'address').size,screens.size);
for(const s of c.screens){assert(c.heart.states.includes(s.heartState));assert(units.has(s.unit));assert(groups.has(s.group));}
for(const s of c.site.sections) assert(c.heart.states.includes(s.heartState));
for(const u of c.units){assert(u.keys.every(k=>keys.has(k)));for(const still of u.stills){if(still.screen) assert(screens.has(still.screen));}}
for(const p of c.cases.list){assert(screens.has(p.opensOn),`Bad opener: ${p.id}`); assert(p.screens.every(s=>screens.has(s)));}
const rows=ids(c.motion.interactions,'n');
const tokens=JSON.stringify(c.motion.tokens);
for(const row of c.motion.interactions){assert(row.closing,`Missing closing ${row.n}`); if(row.closing.row) assert(rows.has(row.closing.row)); for(const value of Object.values(row.tokens??{})) assert(tokens.includes(`"${value}"`),`Row ${row.n}: unknown ${value}`);}
assert(Math.abs(Object.values(c.film.shots).reduce((n,s)=>n+s.share,0)-1)<1e-8);
assert(Math.abs(c.card.frames-c.card.beats*c.card.fps*60/c.heart.beat.restBpm)<1e-8);
assert(c.checks.heartFill.share>0&&c.checks.heartFill.share<1);
const CURVES=['smoothstep','linear'],L=c.look.layers;
for(const [key,value] of [['look.layers.patchFadeCurve',L.patchFadeCurve],['look.layers.scar.edgeCurve',L.scar.edgeCurve],['look.layers.channels.edgeCurve',L.channels.edgeCurve]])assert(CURVES.includes(value),`Unknown curve at ${key}: ${value}`);
console.log(`Config and ${keys.size} approved hashes verified. ${screens.size} screen definitions (not evidence of built pages).`);
