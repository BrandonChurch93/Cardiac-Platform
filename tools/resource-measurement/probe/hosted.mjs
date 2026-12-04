import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {inflateSync} from 'node:zlib';import {createHash} from 'node:crypto';
export async function verifyHosted(){
 const get=p=>fs.readFileSync(p),name=x=>'src/world/heart/'+x,geo=get(name('geometry.field')),h=b=>createHash('sha256').update(b).digest('hex');
 const {packField}=await import(pathToFileURL(path.resolve('tools/pack-heart-fields.mjs'))),{unpackField}=await import(pathToFileURL(path.resolve(name('field-unfilter.mjs'))));
 const full=get('dist/assets/heart-fc19768ed7d740d788520e7216e1bc6da13673c17452aabc5531b1721cd260bc.bin');
 assert.equal(h(full),'fc19768ed7d740d788520e7216e1bc6da13673c17452aabc5531b1721cd260bc');assert(full.subarray(0,geo.length).equals(geo));
 let o=geo.length;for(const n of ['membrane','vascular']){const raw=get(name(n+'.field')),packed=packField(raw,n),part=full.subarray(o,o+packed.length);assert(part.equals(packed));
  assert(Buffer.from(unpackField(part,inflateSync)).equals(inflateSync(raw.subarray(4))));o+=packed.length;}assert.equal(o,full.length);
}
