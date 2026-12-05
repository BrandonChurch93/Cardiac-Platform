import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {parse,type ChildNode} from 'postcss';

// No rule in phone.module.css may tie with one of the room's rules for a whole kind
// of element. room.module.css opens with rules of the shape `.product a`,
// `.product input`, `.product h1` (lines 7 to 19): one class and one element name.
// A phone rule of the same weight that sets the same thing on the same kind of
// element (`.beatSpeed select`) wins or loses by which file the page reads last, and
// that is not one order: the development server reads the room's sheet a second time,
// after the phone's (index.html links it), and the build reads it once, first. Found
// on 4 December 2026: the sheet's heading stood 2 px lower in the build, and the
// speed control was a pill in the build and a filled box on the development server.
// The lead's order of 11:08 PM MT: no tie; each phone rule that meets a room rule
// carries one more class, so no order can decide.
type Found={selector:string;decls:Map<string,string>;line:number};
const read=(file:string):Found[]=>{
  const out:Found[]=[],walk=(nodes:ChildNode[])=>{for(const n of nodes){
    if(n.type==='rule'){const decls=new Map<string,string>();n.walkDecls(d=>{if(d.parent===n)decls.set(d.prop,d.value+(d.important?' !important':''))});
      for(const selector of n.selectors)out.push({selector:selector.trim(),decls,line:n.source?.start?.line??0})}
    else if(n.type==='atrule'&&n.nodes)walk(n.nodes);
  }};
  walk(parse(readFileSync(new URL(file,import.meta.url),'utf8')).nodes);return out;
};
// Weight of a selector as [ids, classes, elements]. :is(), :not() and :has() weigh as
// their heaviest argument, :where() as nothing.
const args=(s:string,from:number):[string,number]=>{let depth=0;for(let i=from;i<s.length;i++){if(s[i]==='(')depth++;else if(s[i]===')'&&--depth===0)return [s.slice(from+1,i),i+1]}return [s.slice(from+1),s.length]};
const split=(s:string):string[]=>{const parts:string[]=[];let depth=0,last=0;for(let i=0;i<s.length;i++){if(s[i]==='('||s[i]==='[')depth++;else if(s[i]===')'||s[i]===']')depth--;else if(s[i]===','&&depth===0){parts.push(s.slice(last,i));last=i+1}}parts.push(s.slice(last));return parts};
export function weight(selector:string):[number,number,number]{
  const w:[number,number,number]=[0,0,0];let i=0;const s=selector;
  while(i<s.length){const c=s[i];
    if(c==='#'){w[0]++;i++;while(i<s.length&&/[\w-]/.test(s[i]!))i++}
    else if(c==='.'){w[1]++;i++;while(i<s.length&&/[\w-]/.test(s[i]!))i++}
    else if(c==='['){w[1]++;i=s.indexOf(']',i)+1||s.length}
    else if(c===':'){
      if(s[i+1]===':'){w[2]++;i+=2;while(i<s.length&&/[\w-]/.test(s[i]!))i++;continue}
      let j=i+1;while(j<s.length&&/[\w-]/.test(s[j]!))j++;const name=s.slice(i+1,j);
      if(s[j]==='('){const [inner,end]=args(s,j);i=end;
        if(name==='where')continue;
        if(['is','not','has','matches'].includes(name)){const best=split(inner).map(weight).sort((a,b)=>b[0]-a[0]||b[1]-a[1]||b[2]-a[2])[0]??[0,0,0];w[0]+=best[0];w[1]+=best[1];w[2]+=best[2]}
        else w[1]++;
      }else{if(['before','after','first-line','first-letter'].includes(name))w[2]++;else w[1]++;i=j}
    }
    else if(/[a-zA-Z]/.test(c!)){w[2]++;while(i<s.length&&/[\w-]/.test(s[i]!))i++}
    else i++;
  }
  return w;
}
// The element name a selector ends on, and that last part with no state on it.
const last=(selector:string):string=>{let depth=0,cut=0;for(let i=0;i<selector.length;i++){const c=selector[i]!;if(c==='('||c==='[')depth++;else if(c===')'||c===']')depth--;else if(depth===0&&/[\s>+~]/.test(c))cut=i+1}return selector.slice(cut)};
const element=(selector:string):string|null=>last(selector).match(/^[a-zA-Z][\w-]*/)?.[0].toLowerCase()??null;
// Two properties meet when one would change what the other sets.
const family=(prop:string):string=>/^border(-(top|bottom)-(left|right))?-radius$/.test(prop)?'border-radius':prop.startsWith('border')?'border':prop.startsWith('margin')?'margin':prop.startsWith('padding')?'padding'
  :prop==='font'||prop.startsWith('font-')||prop==='line-height'?'font':prop.startsWith('background')?'background':prop.startsWith('text-decoration')?'text-decoration':prop.startsWith('outline')?'outline':prop;
const same=(a:number[],b:number[])=>a.every((v,i)=>v===b[i]);

const room=read('./room.module.css'),phone=read('./phone.module.css');
// The room's rules for a whole kind of element: `.product` and one element name, nothing more.
const blanket=room.filter(r=>/^\.product [a-z][a-z0-9]*$/.test(r.selector));
export const ties=(rules:Found[])=>rules.flatMap(p=>{const tag=element(p.selector);if(!tag)return [];
  return blanket.filter(r=>element(r.selector)===tag&&same(weight(r.selector),weight(p.selector))).flatMap(r=>[...p.decls].filter(([prop,value])=>!value.endsWith('!important')&&[...r.decls.keys()].some(k=>family(k)===family(prop)))
    .map(([prop,value])=>'line '+p.line+' '+p.selector+' {'+prop+':'+value+'} ties with room line '+r.line+' '+r.selector+' {'+[...r.decls].filter(([k])=>family(k)===family(prop)).map(([k,v])=>k+':'+v).join(';')+'}'))});

describe('phone.module.css against the room\'s rules for a whole kind of element',()=>{
  it('weighs selectors as the browser does',()=>{
    expect(weight('.product a')).toEqual([0,1,1]);
    expect(weight('.room .beatSpeed select')).toEqual([0,2,1]);
    expect(weight('.product a:not(.mark)')).toEqual([0,2,1]);
    expect(weight('.product :is(a,button,input,select):focus-visible')).toEqual([0,2,1]);
    expect(weight('.marks button[aria-pressed=false] .markName i')).toEqual([0,3,2]);
    expect(weight(':where(.a .b) h1')).toEqual([0,0,1]);
  });
  it('finds the room\'s blanket rules',()=>{
    // If room.module.css stops opening with them, this test guards nothing: say so.
    expect(blanket.map(r=>r.selector)).toEqual(expect.arrayContaining(['.product h1','.product a','.product button','.product input','.product select','.product dl']));
  });
  it('holds no rule of the same weight for the same thing on the same kind of element',()=>{
    expect(ties(phone)).toEqual([]);
  });
});

// The beat line is drawn in two places: in the phone room below the medium breakpoint
// (PhoneRoom.tsx) and, from the medium breakpoint up, in the workspace's bottom row
// (Workspace.tsx), where no phone room stands above it. A rule for one of the line's own
// parts that hangs on the phone room's root class (`.room`) reaches the line in the first
// place only. Found on 5 December 2026, read from the build at 1920x1080 and 1280x800: the
// scrubber stood as a raw native range input 40.375 px high, under the least touch size,
// and the speed control as a raw boxed select 46.375 px high, on every screen that carries
// the line. The lead's order of 7:41 AM MT: the line's own class for the room's.
const beatFile=readFileSync(new URL('../app/BeatLine.tsx',import.meta.url),'utf8'),beatFrom=beatFile.indexOf('export function BeatLine('),beatNext=beatFile.indexOf('\nexport ',beatFrom+1);
// The classes the BeatLine function itself writes (BeatFacts, further down the file, stands
// in the phone sheet only, and its rules may hang on the phone room).
const beatOwn=[...new Set([...beatFile.slice(beatFrom,beatNext<0?undefined:beatNext).matchAll(/css\.(beat\w*)/g)].map(m=>m[1]!))].sort();
const beatRules=phone.filter(r=>beatOwn.some(c=>new RegExp('\\.'+c+'(?![\\w-])').test(r.selector)));
const heavier=(a:number[],b:number[])=>{for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]!>b[i]!;return false};

describe('the beat line\'s own rules, wherever the line stands',()=>{
  it('is drawn in the phone room and in the workspace\'s bottom row',()=>{
    // If the line stops being drawn in both places, this test guards nothing: say so.
    expect(readFileSync(new URL('../app/PhoneRoom.tsx',import.meta.url),'utf8')).toMatch(/<BeatLine\b/);
    expect(readFileSync(new URL('../app/Workspace.tsx',import.meta.url),'utf8')).toMatch(/<BeatLine\b/);
    expect(beatFrom).toBeGreaterThan(-1);
    expect(beatOwn).toEqual(expect.arrayContaining(['beat','beatAxis','beatSpeed']));
  });
  it('hangs no rule for the line\'s input, select or any other part on the phone room',()=>{
    expect(beatRules.length).toBeGreaterThan(0);
    expect(beatRules.filter(r=>/(^|[\s>+~])\.room(?![\w-])/.test(r.selector)).map(r=>r.selector)).toEqual([]);
  });
  it('still outweighs the room\'s rules for every input and every select',()=>{
    const input=beatRules.filter(r=>/\.beatAxis input$/.test(r.selector)),select=beatRules.filter(r=>/\.beatSpeed select$/.test(r.selector));
    expect(input.length).toBe(1);expect(select.length).toBe(1);
    expect(heavier(weight(input[0]!.selector),weight('.product input'))).toBe(true);
    expect(heavier(weight(select[0]!.selector),weight('.product select'))).toBe(true);
  });
});

// The scrubber's thumb. A range input moves its thumb's middle from half a thumb inside one
// end to half a thumb inside the other, so over a scale as wide as the input a press lands
// the playhead up to half a thumb off (read on the build, 5 December 2026: 8 px at 8 px in
// from either end, about 4 px at the quarters, 390x844 and 1280x800). The lead's order of
// 10:08 AM MT and ruling of 10:13 AM: the thumb keeps a width, typed once as --beat-thumb;
// the thumb is that width in fact; and the input is one thumb wider than the scale, half at
// each end, so the thumb's middle runs the scale from end to end.
describe('the scrubber\'s thumb and the scale it runs',()=>{
  const css=readFileSync(new URL('./phone.module.css',import.meta.url),'utf8');
  const input=beatRules.filter(r=>/\.beatAxis input$/.test(r.selector)),thumbs=beatRules.filter(r=>/\.beatAxis input::(-webkit-slider|-moz-range)-thumb$/.test(r.selector));
  it('types the thumb\'s width once, as a named property on the line',()=>{
    expect([...css.matchAll(/--beat-thumb\s*:\s*([^;}]+)/g)].map(m=>m[1]!.trim())).toEqual([expect.stringMatching(/^\d+px$/)]);
    expect(phone.filter(r=>r.decls.has('--beat-thumb')).map(r=>r.selector)).toEqual(['.beat']);
  });
  it('makes the thumb that width in both engines, with its native look off',()=>{
    expect(thumbs.map(r=>r.selector.split('::')[1]).sort()).toEqual(['-moz-range-thumb','-webkit-slider-thumb']);
    for(const t of thumbs){expect(t.decls.get('width'),t.selector).toBe('var(--beat-thumb)');expect(t.decls.get('border'),t.selector).toBe('0')}
    expect(thumbs.find(t=>t.selector.endsWith('-webkit-slider-thumb'))!.decls.get('appearance')).toBe('none');
    expect(input[0]!.decls.get('appearance')).toBe('none');
    // One rule each: a selector list with a name an engine does not know is dropped whole.
    expect(thumbs.map(t=>t.line).sort()).toEqual([...new Set(thumbs.map(t=>t.line))].sort());
  });
  it('makes the input one thumb wider than the scale, half at each end',()=>{
    expect(input.length).toBe(1);
    expect(input[0]!.decls.get('width')).toBe('calc(100% + var(--beat-thumb))');
    expect(input[0]!.decls.get('inset')).toBe('0 calc(var(--beat-thumb)/-2)');
    // The room caps every input at its box's width; with the cap on, the input stays as wide as the scale and only
    // shifts (read on the build, 390x844: input 60 to 222.77 over a scale of 68 to 230.77).
    expect(room.filter(r=>r.selector==='.product input').map(r=>r.decls.get('max-width'))).toContain('100%');
    expect(input[0]!.decls.get('max-width')).toBe('none');
  });
});
