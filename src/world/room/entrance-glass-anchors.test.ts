import {describe,expect,it} from 'vitest';
import source from './black-glass.ts?raw';
import {blackGlass,entranceGlass} from './black-glass';

// Read the actual literal pairs, including the whole multiline floor patch.
// A new anchor is covered automatically; changing the construction fails loudly.
function declaredPatches() {
  const head=/export\s+const\s+entranceGlass\s*=\s*blackGlass\b/.exec(source);
  if(!head)throw Error('entranceGlass guard expected a replace chain on blackGlass');
  let rest=source.slice(head.index+head[0].length).trimStart();
  const pairs:{anchor:string;replacement:string}[]=[];
  while(!rest.startsWith(';')){
    const m=/^\.replace\(\s*'([^'\\\n]+)'\s*,\s*(?:'([^'\\\n]*)'|`([^`\\]*)`)\s*\)/.exec(rest);
    if(!m||(m[3]??'').includes('${'))throw Error('entranceGlass guard expected literal .replace arguments: '+rest.slice(0,90));
    pairs.push({anchor:m[1],replacement:m[2]??m[3]});rest=rest.slice(m[0].length).trimStart();
  }
  return pairs;
}
const pairs=declaredPatches();
const known=[
  'uniform sampler2D heartMap;', 'vec2 d=texel*vec2(.42,.70);', 'float reflected=r.a*boundary;',
  'diffuse<=0.&&reflected<=0.', '1.-(1.-.52*diffuse)*(1.-.74*reflected)',
];
function verify(base:string,derived:string){
  for(const anchor of known)if(!pairs.some(p=>p.anchor===anchor))throw Error('missing entranceGlass declaration: '+anchor);
  const spans=pairs.map(({anchor,replacement})=>{
    const count=base.split(anchor).length-1;
    if(count!==1)throw Error('entranceGlass '+(count===0?'missing':'duplicate')+' base anchor ('+count+'): '+anchor);
    return {start:base.indexOf(anchor),anchor,replacement};
  }).sort((a,b)=>a.start-b.start);
  let offset=0,end=0;
  for(const {start,anchor,replacement} of spans){
    if(start<end)throw Error('overlapping entranceGlass anchor: '+anchor);
    if(!derived.startsWith(replacement,start+offset))throw Error('entranceGlass replacement missing at anchor: '+anchor);
    offset+=replacement.length-anchor.length;end=start+anchor.length;
  }
}
describe('entranceGlass shader anchors',()=>{
  it('finds every anchor exactly once and its full replacement at the derived position',()=>verify(blackGlass,entranceGlass));
  it.each(pairs)('rejects missing, duplicate and unapplied cases by name: $anchor',({anchor,replacement})=>{
    const start=blackGlass.indexOf(anchor),derived=entranceGlass.indexOf(replacement);
    expect(()=>verify(blackGlass.slice(0,start)+blackGlass.slice(start+anchor.length),entranceGlass))
      .toThrow('entranceGlass missing base anchor (0): '+anchor);
    expect(()=>verify(blackGlass+'\n'+anchor,entranceGlass)).toThrow('entranceGlass duplicate base anchor (2): '+anchor);
    expect(()=>verify(blackGlass,entranceGlass.slice(0,derived)+'!'+entranceGlass.slice(derived+1)))
      .toThrow('entranceGlass replacement missing at anchor: '+anchor);
  });
});
