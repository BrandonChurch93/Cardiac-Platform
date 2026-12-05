import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import {describe, expect, it} from 'vitest';
import {SURFACE_DETAIL, saySurfaceDetail, unsaySurfaceDetail} from './surface-detail';

const root=join(__dirname,'..','..');
const files=(dir:string):string[]=>readdirSync(dir).flatMap(name=>{
  const path=join(dir,name);return statSync(path).isDirectory()?files(path):[path];});
const product=files(join(root,'src')).filter(path=>/\.(ts|tsx|mjs)$/.test(path)&&!/\.test\.(ts|tsx|mjs)$/.test(path));
const named=(path:string)=>relative(root,path).split('\\').join('/');

const WRITE=/dataset\.surfaceDetail\s*=[^=]|delete\s+[\w.]*dataset\.surfaceDetail|data-surface-detail['"]\s*,/;

describe('data-surface-detail: one source for the value',()=>{
  it('holds the three words and writes and takes off the one attribute',()=>{
    expect(Object.values(SURFACE_DETAIL)).toEqual(['light','full','detail-unconfirmed']);
    const host={dataset:{} as {surfaceDetail?:string}};
    saySurfaceDetail(host,SURFACE_DETAIL.full);expect(host.dataset.surfaceDetail).toBe('full');
    unsaySurfaceDetail(host);expect('surfaceDetail' in host.dataset).toBe(false);
  });
  it('is written in the product by this file, and by nothing else but the site\'s opening while that still writes by hand',()=>{
    // A closed list by exact path, a reason each. The source must be among the writers; the opening may be, until its three lines
    // go through the source (proposed to the lead; not the scene's file). Any other writer fails here.
    const source='src/core/surface-detail.ts';
    const may:Readonly<Record<string,string>>={
      [source]:'the one source: the scene writes through it',
      'src/core/first-heart.ts':'the site\'s opening writes its three words by hand until its lines go through the source',
    };
    const writes=product.filter(path=>WRITE.test(readFileSync(path,'utf8'))).map(named);
    expect(writes).toContain(source);
    expect(writes.filter(path=>!(path in may))).toEqual([]);
    // The reader of writes sees a write by hand, a removal and a setAttribute.
    for(const text of [`host.dataset.surfaceDetail='full';`,`delete host.dataset.surfaceDetail;`,`host.setAttribute('data-surface-detail','full');`])expect(WRITE.test(text)).toBe(true);
    expect(WRITE.test(`if(host.dataset.surfaceDetail==='full')go();`)).toBe(false);
  });
  it('is read by nothing in the product',()=>{
    const reads=product.filter(path=>{
      const text=readFileSync(path,'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm,'').replace(/dataset\.surfaceDetail\s*=[^=]|delete\s+[\w.]*dataset\.surfaceDetail/g,'');
      return /surfaceDetail(?!\?:)|data-surface-detail/.test(text.replace(/saySurfaceDetail|unsaySurfaceDetail|SurfaceDetail\b/g,''));
    }).map(named);
    expect(reads).toEqual([]);
  });
});
