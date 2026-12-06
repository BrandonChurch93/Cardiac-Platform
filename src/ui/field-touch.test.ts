import {readdirSync,readFileSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {parse,type Rule} from 'postcss';
import {expect,it} from 'vitest';

// Limit "smallerScreens", the touch size, on the fields a visitor types in.
// The layout map of 5 December 2026 measured the search field of the case list (IN-3)
// 43.219 px high at 1280 and at 390: a button, a select and a link took their least height
// from the touch key, a text field took its height from its font and padding alone unless
// it stood in a label of class "field". The lead's orders of 1:16 AM and 1:50 AM MT: the
// field is as high as the least touch size, from the key that holds it, no number typed;
// one base rule for every text field; the test says what the rule catches and what it
// leaves, by kind, and fails when another kind appears.
// A browser measures the boxes; this test holds what produces them.
const sheets=[
  ...readdirSync('src/ui').filter(f=>f.endsWith('.module.css')).map(f=>'src/ui/'+f),
  ...readdirSync('src/app').filter(f=>f.endsWith('.module.css')).map(f=>'src/app/'+f),
];
const flat=(text:string)=>text.replace(/\s+/g,' ').trim();
const walk=(dir:string):string[]=>readdirSync(dir).flatMap(name=>{const path=join(dir,name);return statSync(path).isDirectory()?walk(path):[path]});
const drawn=walk('src').filter(f=>f.endsWith('.tsx')&&!/\.test\.tsx$/.test(f)).map(f=>({file:f.split('\\').join('/'),text:readFileSync(f,'utf8')}));
// The page itself (index.html) is read as well as the drawn source: it holds one range.
const sources=[{file:'index.html',text:readFileSync('index.html','utf8')},...drawn];

// 1. Every kind of input the product draws, by search of its own source.
const typed=['number','search','text'],left=['range'];
const kinds=()=>{
  const found:Record<string,string[]>={};
  for(const {file,text} of sources)for(const [tag] of text.matchAll(/<input\b[^>]*/g)){
    const kind=/\stype="([a-z]+)"/.exec(tag)?.[1]??'no type written';
    (found[kind]??=[]).includes(file)||found[kind].push(file);
  }
  for(const files of Object.values(found))files.sort();
  return found;
};
it('draws four kinds of input and no other: three a visitor types in, and the range',()=>{
  expect(kinds()).toEqual({
    number:['src/app/WallPointEditor.tsx','src/app/WallSketch.tsx'],
    range:['index.html','src/app/BeatLine.tsx','src/app/TwinIntake.tsx','src/app/Wave.tsx','src/app/Workspace.tsx'],
    search:['src/app/Workspace.tsx'],
    text:['src/app/SessionPanels.tsx'],
  });
  expect(Object.keys(kinds()).sort()).toEqual([...typed,...left].sort());
  // No other thing to type in is drawn: no text area, no element made editable.
  for(const {file,text} of sources){expect(text,file).not.toMatch(/<textarea\b/);expect(text,file).not.toMatch(/contentEditable/i);}
});

// 2. The base rule: what it catches and what it leaves.
const base='.product input:is('+['text','search','number'].map(k=>'[type='+k+']').join(',')+')';
const room=()=>parse(readFileSync('src/ui/room.module.css','utf8'));
it('gives every field a visitor types in its least height from the touch key, in one base rule',()=>{
  const found:Record<string,string>[]=[];
  room().walkRules((rule:Rule)=>{if(rule.parent?.type==='root'&&rule.selectors.map(flat).includes(base))
    found.push(Object.fromEntries(rule.nodes.flatMap(n=>n.type==='decl'?[[n.prop,flat(n.value)]]:[])))});
  expect(found).toEqual([{'min-height':'var(--touch)'}]);
  // It catches the three typed kinds, each by name, and leaves the range.
  const caught=[...base.matchAll(/\[type=([a-z]+)\]/g)].map(m=>m[1]).sort();
  expect(caught).toEqual(typed);
  for(const kind of left)expect(caught).not.toContain(kind);
});

// 3. Nothing else in the sheets sets another height on a typed field. A rule that names an
// input is read as a typed field's unless a class in it is one whose labels hold a range and
// never a typed field.
const labelsHolding=(kindsWanted:string[])=>{
  const out=new Set<string>();
  for(const {text} of sources)for(const m of text.matchAll(/<label className=\{css\.(\w+)\}>(?:(?!<\/label>)[\s\S])*?<input\b[^>]*\stype="([a-z]+)"/g))if(kindsWanted.includes(m[2]))out.add(m[1]);
  return out;
};
const rangeHolders=()=>{const mixed=labelsHolding(typed);return [...labelsHolding(left)].filter(c=>!mixed.has(c)).sort()};
it('writes no other height on a typed field in any sheet',()=>{
  expect(rangeHolders()).toEqual(['beatAxis','scrub']);
  const heights=['height','min-height','max-height','block-size','min-block-size','max-block-size'];
  const onTyped:string[]=[];
  for(const file of sheets)parse(readFileSync(file,'utf8')).walkRules((rule:Rule)=>{
    for(const selector of rule.selectors.map(flat)){
      if(!/(^|[\s>+~])input(?![\w-])/.test(selector)||rangeHolders().some(c=>new RegExp('\\.'+c+'(?![\\w-])').test(selector)))continue;
      rule.each(d=>{if(d.type==='decl'&&heights.includes(d.prop))onTyped.push(file+' | '+selector+' | '+d.prop+':'+flat(d.value))});
    }
  });
  expect(onTyped.sort()).toEqual([
    'src/ui/room.module.css | '+base+' | min-height:var(--touch)',
    'src/ui/session.module.css | .chartControls .coordinates input | height:var(--touch)',
    'src/ui/session.module.css | .field.field input | min-height:var(--touch)',
  ]);
});

it('feeds the touch key to the style sheet from the config, and sizes boxes by their border',()=>{
  expect(readFileSync('src/app/entry.tsx','utf8')).toContain("'--touch':config.layout.minTouchPx+'px'");
  // The least height counts the field's padding and border, so it is the box on the screen.
  let sizing='';
  room().walkRules((rule:Rule)=>{if(rule.selectors.map(flat).includes('.product *'))rule.each(d=>{if(d.type==='decl'&&d.prop==='box-sizing')sizing=d.value})});
  expect(sizing).toBe('border-box');
});
