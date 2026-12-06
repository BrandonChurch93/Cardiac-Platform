// Tools-only tripwire for a standing rule from another review:
//   1. only tools/ordinary-native-fields/gate.test.mjs may pass a third
//      argument to the native close-up guard;
//   2. the helper that lists observed ordinary misses has exactly one call site.
// It reads source text only and runs nothing. It holds on branches where the
// guard takes two arguments and on branches where it takes an optional third.
import {describe,it,expect} from 'vitest';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

const guard='guard'+'NativeCloseUp',helper='observed'+'OrdinaryMisses';
const only='tools/ordinary-native-fields/gate.test.mjs',self='tools/phase-two-tripwire.test.mjs';
const skip=new Set(['node_modules','dist','out','.git','.vercel','playwright-report','test-results']);
function sources(dir=''){
  return readdirSync(dir||'.',{withFileTypes:true}).flatMap(e=>{
    const path=dir?join(dir,e.name):e.name;
    if(e.isDirectory())return skip.has(e.name)?[]:sources(path);
    return e.isFile()&&/\.(mjs|cjs|js|jsx|ts|tsx|mts|cts)$/.test(e.name)?[path]:[];
  });
}
// Count the top-level arguments of the call that opens at text[open]==='('.
// Strings, template literals and nested brackets are skipped as units. The
// scan covers the whole file text, so a call written inside a string or a
// comment counts as a call. That is deliberate: it errs towards reporting.
export function countArguments(text,open){
  let depth=0,count=0,content=false;
  for(let i=open;i<text.length;i++){
    const c=text[i];
    if(c==='"'||c==="'"||c==='`'){
      const quote=c;content=true;
      for(i++;i<text.length&&text[i]!==quote;i++)if(text[i]==='\\')i++;
      if(i>=text.length)break;
      continue;
    }
    if(c==='('||c==='['||c==='{'){if(depth++>0)content=true;continue;}
    if(c===')'||c===']'||c==='}'){
      if(--depth===0)return count+(content?1:0);
      continue;
    }
    if(depth===1&&c===','){count++;content=false;continue;}
    if(!/\s/.test(c))content=true;
  }
  throw Error('Unbalanced call');
}
// Every place a name is followed by "(", except its own declaration.
function calls(text,name){
  const found=[],pattern=new RegExp('(?<![A-Za-z0-9_$])'+name+'\\s*\\(','g');
  for(let m;(m=pattern.exec(text));){
    const declared=/function\s*\*?\s*$/.test(text.slice(Math.max(0,m.index-24),m.index));
    if(!declared)found.push({line:text.slice(0,m.index).split('\n').length,args:countArguments(text,m.index+m[0].length-1)});
  }
  return found;
}
const files=sources().filter(f=>f!==self).map(f=>[f.split('\\').join('/'),readFileSync(f,'utf8')]);
describe('standing rule for the native close-up guard',()=>{
  it('the argument counter reads nested calls, strings and templates',()=>{
    const n=s=>countArguments(s,s.indexOf('('));
    expect(n('f()')).toBe(0);expect(n('f( )')).toBe(0);expect(n('f(a)')).toBe(1);expect(n('f(a,b)')).toBe(2);
    expect(n('f(a,g(b,c),[d,e],{h:1,i:2})')).toBe(4);expect(n("f(j('a,b'),j(\"c,d\"),s)")).toBe(3);
    expect(n('f(`a,${b}`,c)')).toBe(2);expect(n("f('it\\'s, fine',b)")).toBe(2);expect(n('f(a,b,)')).toBe(2);
    expect(()=>n('f(a,b')).toThrow(/Unbalanced/);
  });
  it('both names are on this branch, so the rule below is not vacuous',()=>{
    const all=files.map(([,t])=>t).join('\n');
    expect(all).toMatch(new RegExp('export function '+guard+'\\('));
    expect(all).toMatch(new RegExp('function '+helper+'\\('));
    expect(files.some(([f])=>f===only)).toBe(true);
  });
  it('only '+only+' may pass a third argument to the guard',()=>{
    const uses=files.flatMap(([f,t])=>calls(t,guard).map(c=>({file:f,...c})));
    expect(uses.length).toBeGreaterThan(0);
    expect(uses.filter(c=>c.args>=3&&c.file!==only)).toEqual([]);
    // The gate's own call takes the two it always took.
    const gate=uses.filter(c=>c.file==='tools/phase-one-check.mjs');
    expect(gate).toHaveLength(1);expect(gate[0].args).toBe(2);
  });
  it('the helper for observed ordinary misses has exactly one call site',()=>{
    const uses=files.flatMap(([f,t])=>calls(t,helper).map(c=>({file:f,...c})));
    expect(uses).toHaveLength(1);expect(uses[0].file).toBe('tools/phase-one-check.mjs');
    // And it is not handed around under another name.
    for(const [f,t] of files){
      const bare=[...t.matchAll(new RegExp('(?<![A-Za-z0-9_$])'+helper+'(?![A-Za-z0-9_$])(?!\\s*\\()','g'))];
      expect({file:f,count:bare.length}).toEqual({file:f,count:0});
    }
  });
});
