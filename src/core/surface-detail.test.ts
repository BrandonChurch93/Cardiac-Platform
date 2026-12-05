import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join, relative} from 'node:path';
import {describe, expect, it} from 'vitest';
import {SURFACE_DETAIL, saySurfaceDetail, unsaySurfaceDetail} from './surface-detail';

const root=join(__dirname,'..','..');
const files=(dir:string):string[]=>readdirSync(dir).flatMap(name=>{
  const path=join(dir,name);return statSync(path).isDirectory()?files(path):[path];});
const product=files(join(root,'src')).filter(path=>/\.(ts|tsx|mjs)$/.test(path)&&!/\.test\.(ts|tsx|mjs)$/.test(path));
const named=(path:string)=>relative(root,path).split('\\').join('/');

describe('data-surface-detail: one source for the value',()=>{
  it('holds the three words and writes and takes off the one attribute',()=>{
    expect(Object.values(SURFACE_DETAIL)).toEqual(['light','full','detail-unconfirmed']);
    const host={dataset:{} as {surfaceDetail?:string}};
    saySurfaceDetail(host,SURFACE_DETAIL.full);expect(host.dataset.surfaceDetail).toBe('full');
    unsaySurfaceDetail(host);expect('surfaceDetail' in host.dataset).toBe(false);
  });
  it('is written in the product by this file, and by the site\'s opening alone beside it',()=>{
    // A closed list by exact path, a reason each. A third writer fails here.
    const writers={
      'src/core/surface-detail.ts':'the one source: the scene writes through it',
      'src/core/first-heart.ts':'the site\'s opening still writes its three words by hand (not the scene\'s file; its lines are proposed to the lead)',
    };
    const writes=product.filter(path=>/dataset\.surfaceDetail\s*=[^=]|delete\s+[\w.]*dataset\.surfaceDetail|data-surface-detail['"]\s*,/.test(readFileSync(path,'utf8'))).map(named).sort();
    expect(writes).toEqual(Object.keys(writers).sort());
  });
  it('is read by nothing in the product',()=>{
    const reads=product.filter(path=>{
      const text=readFileSync(path,'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm,'').replace(/dataset\.surfaceDetail\s*=[^=]|delete\s+[\w.]*dataset\.surfaceDetail/g,'');
      return /surfaceDetail(?!\?:)|data-surface-detail/.test(text.replace(/saySurfaceDetail|unsaySurfaceDetail|SurfaceDetail\b/g,''));
    }).map(named);
    expect(reads).toEqual([]);
  });
});
