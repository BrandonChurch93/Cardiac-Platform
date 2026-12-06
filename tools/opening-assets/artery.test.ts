import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';

it('matches the recorded seeded cast hash and joins every indexed vertex in one component under 30,000 triangles',()=>{
  const bytes=readFileSync(new URL('../../src/site/opening-artery.bin',import.meta.url));
  const record=readFileSync(new URL('./artery.sha256',import.meta.url),'utf8').trim();
  expect(record).toBe(createHash('sha256').update(bytes).digest('hex')+'  src/site/opening-artery.bin');
  const b=gunzipSync(bytes),n=b.readUInt32LE(0),k=b.readUInt32LE(4);
  expect(b.length).toBe(8+8*n+2*k);expect(k%3).toBe(0);expect(k/3).toBeLessThan(30000);
  const parents=Array.from({length:n},(_,i)=>i);
  const root=(i:number):number=>{while(parents[i]!==i)i=parents[i]=parents[parents[i]];return i;};
  const index=(i:number)=>b.readUInt16LE(8+6*n+2*i);
  for(let i=0;i<k;i+=3){const [a,b,c]=[index(i),index(i+1),index(i+2)];if(Math.max(a,b,c)>=n)throw Error('Out-of-range index');parents[root(a)]=root(b);parents[root(c)]=root(b);}
  expect(new Set(parents.map((_,i)=>root(i))).size).toBe(1);
});
