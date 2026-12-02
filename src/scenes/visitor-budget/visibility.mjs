import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Recognize the reviewed group assignments, not historical asset hashes or descriptive
// text in describe(). Geometry counts themselves must always come from the current input.
export function reviewedVisibility(source){
  const hash=createHash('sha256').update(source).digest('hex');
  const s=source.toString().replace(/\s+/g,'');
  const writes=[...s.matchAll(/([A-Za-z_]+)\.visible=(true|false)(?=[;,])/g)].map(m=>m[1]+':'+m[2]).sort().join(',');
  assert(s.includes('constmesh=newT.Mesh(a.g,mat.get(a.layer)!);'),'Scene mesh no longer maps directly to decoded geometry.');
  assert.equal((s.match(/\.add\(mesh\)/g)??[]).length,1,'Unknown mesh insertion policy');
  if(writes==='cavities:false,vessels:false'&&
      s.includes("constgroup=a.layer==='cavity'?cavities:['vein','artery'].includes(a.layer)?vessels:organ;")&&
      s.includes('group.add(mesh);if(group===organ)visibleTriangles+=a.g.index!.count/3;'))
    return {hash,hidden:['cavity','artery','vein'],fields:['membrane','vascular']};
  if(writes==='cavities:false'&&s.includes("(a.layer==='cavity'?cavities:organ).add(mesh);"))
    return {hash,hidden:['cavity'],fields:[]};
  assert.fail('Not a reviewed scene-visibility implementation: '+hash);
}
