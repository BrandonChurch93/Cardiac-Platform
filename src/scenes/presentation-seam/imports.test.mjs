import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {parseAst,transformWithOxc} from 'vite';
import {it,expect} from 'vitest';

// Inspect ordinary static ESM edges after the repo's TS transformer drops
// type imports. No build, bundling, served response, request or size claim.
const base='2c72b0e951bc6e79c3c9274ac654e6d35f2b19cd';
const tracked=new Set(execFileSync('git',['ls-tree','-r','--name-only',base,'src','config'],{encoding:'utf8'}).trim().split('\n'));
async function graph(entry,old){
  const found=new Set(),assets=new Set();
  async function visit(p){
    if(found.has(p))return;found.add(p);
    const text=old?execFileSync('git',['show',base+':'+p],{encoding:'utf8'}):readFileSync(p,'utf8');
    const js=p.endsWith('.ts')?(await transformWithOxc(text,p)).code:text;
    for(const node of parseAst(js).body){
      const key=node.source?.value;if(typeof key!=='string')continue;
      if(!key.startsWith('.')){assets.add(key);continue;}
      const rel=join(dirname(p),key);
      if(/\?|\.json$/.test(rel)){assets.add(rel);continue;}
      const next=[rel,rel+'.ts',rel+'.mjs',rel+'/index.ts'].find(f=>old?tracked.has(f):existsSync(f)&&/\.(ts|mjs)$/.test(f));
      if(!next)throw Error('Unresolved static import '+p+': '+key);
      await visit(next);
    }
  }
  await visit(entry);return {found,assets:[...assets].sort()};
}
it('keeps the verifier, registration pin, layout adapter and optional detail off the selected first-heart static import path',async()=>{
  const entry='src/core/first-heart.ts',before=await graph(entry,true),after=await graph(entry,false);
  expect(after.assets).toEqual(before.assets);
  expect(after.found.has('src/core/presentation-channel.ts')).toBe(true);
  for(const name of ['src/core/presentation.ts','src/scenes/presentation-seam/viewport.ts','src/world/heart/first-detail.ts',
    'src/world/heart/index.ts','src/world/heart/geometry-source.ts'])expect(after.found.has(name),name).toBe(false);
  expect(after.assets.some(x=>x.includes('registration/pin')||x==='virtual:first-heart/full')).toBe(false);
  const opt=await graph('src/scenes/presentation-seam/viewport.ts',false);
  expect(opt.found.has('src/core/presentation.ts')).toBe(true);expect(opt.assets).toContain('src/engine/registration/pin.json');
});
