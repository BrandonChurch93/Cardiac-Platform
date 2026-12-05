import {readFileSync, readdirSync, statSync} from 'node:fs';
import {basename, dirname, join, relative, resolve} from 'node:path';
import {describe, expect, it} from 'vitest';

/** THE IMPORT RULE (lead, 2:29 AM MT, 5 December 2026: "No product import from tools/**"; 3:06 AM MT: "The import rule's test:
 * YES, its own commit. vite.config.ts's three helpers are a closed list in the test by exact path, a reason each; a fourth
 * fails. Verify and smoke scripts are instruments, not counted.").
 *
 * WHAT IS COUNTED. Every code file under src/ and the page's own document, index.html.
 * WHAT IS NOT. Tests (`.test.` in the name) and instruments: files under src/ whose name begins `verify-` or `smoke-`, which are
 * run by hand with node and are no part of what is built. So that the leave is not a way round, no counted file may import one.
 * THE BUILD'S OWN FILE, vite.config.ts, may take from tools/ the three helpers listed here and no other.
 * An import is any quoted path after `from`, `import`, `import(`, `require(`, `new URL(` or `import.meta.glob(`, and in
 * index.html any `src` or `href`; it is counted when it leads into the repository's tools/ folder. Comments are not skipped. */
const root=resolve(__dirname,'..','..');
const CODE=/\.(ts|tsx|mts|js|jsx|mjs|cjs)$/;
const isTest=(path:string)=>/\.test\./.test(basename(path));
const isInstrument=(path:string)=>/^(verify|smoke)-/.test(basename(path));
const named=(path:string)=>relative(root,path).split('\\').join('/');
const files=(dir:string):string[]=>readdirSync(dir).flatMap(name=>{
  const path=join(dir,name);return statSync(path).isDirectory()?files(path):[path];});
const SPECIFIER=/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*|\bnew\s+URL\s*\(\s*|\bimport\.meta\.glob\s*\(\s*\[?\s*|\b(?:src|href)\s*=\s*)(['"`])([^'"`\n]+)\1/g;
/** The repository paths a file's text imports, for a file that stands at `path`. Bare package names are left out. */
function imports(path:string,text:string):string[]{
  const found:string[]=[];
  for(const match of text.matchAll(SPECIFIER)){
    const to=match[2];
    if(to.startsWith('.'))found.push(named(resolve(dirname(path),to)));
    else if(to.startsWith('/')&&!to.startsWith('//'))found.push(named(join(root,to)));
    else if(/^tools\//.test(to))found.push(to);
  }
  return found;
}
const intoTools=(to:string)=>to==='tools'||to.startsWith('tools/');
const fromTools=(path:string,text:string)=>imports(path,text).filter(intoTools);

const VITE_HELPERS:Readonly<Record<string,string>>={
  'tools/hosted-heart.mjs':'the build puts the heart\'s files beside the hosted page',
  'tools/first-heart-assets.mjs':'the build makes the light first heart\'s assets from the same model',
  'tools/first-site-document.mjs':'the build writes the site\'s first document into index.html',
};

describe('the import rule: nothing in the product imports from tools/**',()=>{
  const counted=[...files(join(root,'src')).filter(path=>CODE.test(path)&&!isTest(path)&&!isInstrument(path)),join(root,'index.html')];
  it('reads imports of every kind, and only those that lead into tools/',()=>{
    const at=join(root,'src','core','x.ts');
    expect(fromTools(at,`import {a} from '../../tools/a.mjs';`)).toEqual(['tools/a.mjs']);
    expect(fromTools(at,`import '../../tools/b.mjs';`)).toEqual(['tools/b.mjs']);
    expect(fromTools(at,`const c=await import("../../tools/c.mjs");`)).toEqual(['tools/c.mjs']);
    expect(fromTools(at,`new Worker(new URL('../../tools/d.worker.ts',import.meta.url));`)).toEqual(['tools/d.worker.ts']);
    expect(fromTools(at,`import.meta.glob('../../tools/layoutcheck/*.mjs');`)).toEqual(['tools/layoutcheck/*.mjs']);
    expect(fromTools(at,`const e=require('../../tools/e.cjs');export {f} from '/tools/f.mjs';`)).toEqual(['tools/e.cjs','tools/f.mjs']);
    expect(fromTools(join(root,'index.html'),`<script type="module" src="./tools/g.mjs"></script>`)).toEqual(['tools/g.mjs']);
    expect(fromTools(at,`import {h} from './tools/h';import {i} from '../world/tools';import three from 'three';`)).toEqual([]);
  });
  it('counts the product and leaves out tests and instruments by name alone',()=>{
    expect(counted.length).toBeGreaterThan(1);
    expect(counted.map(named)).toContain('src/bootstrap.ts');
    expect(counted.map(named)).toContain('src/core/visitor-runtime.ts');
    expect(counted.some(isTest)||counted.some(isInstrument)).toBe(false);
    expect(isInstrument('src/app/verify-wall-fit.mjs')&&isInstrument('src/app/hairlines/smoke-drag.mjs')).toBe(true);
    expect(isInstrument('src/app/verifier.ts')||isInstrument('src/core/smoke.ts')).toBe(false);
  });
  it('no counted file imports from tools/**',()=>{
    const breaks=counted.flatMap(path=>fromTools(path,readFileSync(path,'utf8')).map(to=>`${named(path)} imports ${to}`));
    expect(breaks).toEqual([]);
  });
  it('no counted file imports an instrument, so the leave is not a way round',()=>{
    const breaks=counted.flatMap(path=>imports(path,readFileSync(path,'utf8')).filter(to=>isInstrument(to)).map(to=>`${named(path)} imports ${to}`));
    expect(breaks).toEqual([]);
  });
  it('vite.config.ts takes its three helpers from tools/ and no fourth',()=>{
    const path=join(root,'vite.config.ts'),text=readFileSync(path,'utf8');
    expect(fromTools(path,text).sort()).toEqual(Object.keys(VITE_HELPERS).sort());
    for(const reason of Object.values(VITE_HELPERS))expect(reason.length).toBeGreaterThan(0);
    const fourth=fromTools(path,`${text}\nimport {more} from './tools/one-more.mjs';`).filter(to=>!(to in VITE_HELPERS));
    expect(fourth).toEqual(['tools/one-more.mjs']);
  });
});
