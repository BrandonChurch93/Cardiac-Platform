import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {parse,type ChildNode} from 'postcss';

// No rule in session.module.css may tie with one of the room's rules for a whole kind
// of element. It is the rule src/ui/phone-ties.test.ts holds for the phone's sheet, for
// the same cause: room.module.css opens with rules of the shape `.product a`,
// `.product button`, `.product select`: one class and one element name. A rule of the
// session's sheet of the same weight that sets the same thing on the same kind of
// element (`.field select`, `.chartControls button`) wins or loses by which file the
// page reads last, and that is not one order: the development server reads the room's
// sheet a second time, after the others (index.html links it), and the build reads it
// once, first. The lead's orders of 11:08 PM MT, 4 December 2026 (no tie; the rule that
// meets a room rule carries one more class, so no order can decide) and of 5 December
// (the session's sheet next, no value changed).
// The reading and weighing below are those of src/ui/phone-ties.test.ts, word for word.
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
function weight(selector:string):[number,number,number]{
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

const room=read('./room.module.css'),session=read('./session.module.css');
// The room's rules for a whole kind of element: `.product` and one element name, nothing more.
const blanket=room.filter(r=>/^\.product [a-z][a-z0-9]*$/.test(r.selector));
const ties=(rules:Found[])=>rules.flatMap(p=>{const tag=element(p.selector);if(!tag)return [];
  return blanket.filter(r=>element(r.selector)===tag&&same(weight(r.selector),weight(p.selector))).flatMap(r=>[...p.decls].filter(([prop,value])=>!value.endsWith('!important')&&[...r.decls.keys()].some(k=>family(k)===family(prop)))
    .map(([prop,value])=>'line '+p.line+' '+p.selector+' {'+prop+':'+value+'} ties with room line '+r.line+' '+r.selector+' {'+[...r.decls].filter(([k])=>family(k)===family(prop)).map(([k,v])=>k+':'+v).join(';')+'}'))});

describe('session.module.css against the room\'s rules for a whole kind of element',()=>{
  it('weighs selectors as the browser does',()=>{
    expect(weight('.product a')).toEqual([0,1,1]);
    expect(weight('.field select')).toEqual([0,1,1]);
    expect(weight('.field.field select')).toEqual([0,2,1]);
    expect(weight('.product a:not(.mark)')).toEqual([0,2,1]);
    expect(weight(':where(.a .b) h1')).toEqual([0,0,1]);
  });
  it('finds the room\'s blanket rules',()=>{
    // If room.module.css stops opening with them, this test guards nothing: say so.
    expect(blanket.map(r=>r.selector)).toEqual(expect.arrayContaining(['.product h1','.product a','.product button','.product input','.product select','.product dl']));
  });
  it('holds no rule of the same weight for the same thing on the same kind of element',()=>{
    expect(ties(session)).toEqual([]);
  });
  it('keeps the phone\'s Keep/hold button narrower than its row\'s other buttons',()=>{
    // One more class on `.sliceButtons button` made it heavier than `.sliceButtons .phoneAlternative`,
    // and the button at 390x844 on TW-4 grew from 89.4 to 97.4 px wide (BUILT, 5 December 2026):
    // its own 6 px at the sides lost to the row's 10 px. The button's rule outweighs the row's.
    const row=session.filter(r=>/^\.sliceButtons(\.sliceButtons)* button$/.test(r.selector)&&[...r.decls.keys()].some(k=>family(k)==='padding'));
    const own=session.filter(r=>r.selector.endsWith(' .phoneAlternative')&&r.decls.has('padding-inline'));
    expect(row.length).toBeGreaterThan(0);expect(own.length).toBe(1);
    const heavier=(a:number[],b:number[])=>a[0]!-b[0]!||a[1]!-b[1]!||a[2]!-b[2]!;
    for(const r of row)expect(heavier(weight(own[0]!.selector),weight(r.selector)),own[0]!.selector+' against '+r.selector).toBeGreaterThan(0);
  });
});
