import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';

// The bottom lines' sheet places the time under the head and fades the end labels by rules written in the sheet
// alone. This test works those rules out as a browser does, for many widths of the axis and every place of the
// head, and holds what a visitor must never see: the head's time standing on the end time, or an end label cut.
// Nothing is typed here that the sheet says: the rules, the half width and the stops are read from it.
const sheet=readFileSync(new URL('./beat.module.css',import.meta.url),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
const rule=(selector:string)=>{
  const found=[...sheet.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find(m=>m[1]!.trim()===selector);
  if(!found)throw new Error('no rule '+selector);
  return found[2]!;
};
const declared=(body:string,name:string)=>{
  const found=body.split(';').map(d=>d.trim()).find(d=>d.startsWith(name+':'));
  if(!found)throw new Error('no '+name);
  return found.slice(name.length+1).trim();
};
// The sheet's own custom properties, wherever it sets them.
const custom=(name:string)=>{const m=sheet.match(new RegExp(name+':([^;}]+)'));return m?m[1]!.trim():null};

// A length the browser would work out: px, ch, a percentage of the axis, var(), calc(), clamp(), + - * and brackets.
type Frame={axis:number,ch:number,at:number};
function length(text:string,f:Frame):number{
  let i=0;
  const skip=()=>{while(text[i]===' ')i++};
  const sum=():number=>{
    let v=product();
    for(;;){skip();const op=text[i];if((op!=='+'&&op!=='-')||text[i+1]!==' ')return v;i++;const next=product();v=op==='+'?v+next:v-next}
  };
  const product=():number=>{
    let v=term();
    for(;;){skip();if(text[i]!=='*')return v;i++;v*=term()}
  };
  const term=():number=>{
    skip();
    if(text[i]==='('){i++;const v=sum();skip();i++;return v}
    const name=text.slice(i).match(/^(calc|clamp|var)\(/);
    if(name){
      i+=name[0].length;
      if(name[1]==='var'){
        const end=text.indexOf(')',i),key=text.slice(i,end).trim();i=end+1;
        if(key==='--beat-at')return f.at*f.axis;
        const value=custom(key);
        if(value===null)throw new Error('no value for '+key);
        return length(value,f);
      }
      const parts=[sum()];
      for(skip();text[i]===',';skip()){i++;parts.push(sum())}
      i++;
      return name[1]==='clamp'?Math.max(parts[0]!,Math.min(parts[1]!,parts[2]!)):parts[0]!;
    }
    const n=text.slice(i).match(/^-?[\d.]+(px|ch|%)?/);
    if(!n)throw new Error('cannot read "'+text.slice(i,i+24)+'"');
    i+=n[0].length;
    const v=parseFloat(n[0]);
    return n[1]==='ch'?v*f.ch:n[1]==='%'?v/100*f.axis:v;
  };
  return sum();
}
// The top-level commas of a function's arguments.
const parts=(text:string)=>{
  const out:string[]=[];let depth=0,from=0;
  for(let i=0;i<text.length;i++){const c=text[i];if(c==='(')depth++;else if(c===')')depth--;else if(c===','&&depth===0){out.push(text.slice(from,i));from=i+1}}
  out.push(text.slice(from));
  return out.map(p=>p.trim());
};

// The time's words: one line, their end `padding-inline-end` from the axis's right end; as wide as the longest time, twice the half width.
const times=[declared(rule('.wave .time>span'),'padding-inline-end'),declared(rule('.at'),'padding-inline-end')];
// The end labels' mask: black where a label shows, transparent where it has given way.
const fade=rule('.fade'),mask=declared(fade,'mask-image');
const stops=parts(mask.slice(mask.indexOf('(')+1,mask.lastIndexOf(')'))).slice(1).map(s=>{const cut=s.indexOf(' ');return {shows:s.slice(0,cut)==='#000',at:s.slice(cut+1)}});
/** Where the mask's stops stand for one axis and one place of the head. */
const edges=(f:Frame)=>stops.map(s=>length(s.at,f));
/** How much of an end label shows at x: 1 whole, 0 gone. */
const shown=(x:number,at:number[])=>{
  if(x<=at[0]!)return stops[0]!.shows?1:0;
  for(let k=1;k<stops.length;k++)if(x<=at[k]!){const a=stops[k-1]!.shows?1:0,b=stops[k]!.shows?1:0;return at[k]===at[k-1]?b:a+(b-a)*(x-at[k-1]!)/(at[k]!-at[k-1]!)}
  return stops.at(-1)!.shows?1:0;
};
// Every axis the labels are drawn on (the sheet draws them from 880px of line), in several sizes of digit, the head at every five-hundredth.
const frames:Frame[]=[];
for(const axis of [560,700,880,1291,1514,2400])for(const ch of [7.5,9,10.5,13])for(let k=0;k<=500;k++)frames.push({axis,ch,at:k/500});
const half=(f:Frame)=>length(custom('--beat-half')!,f);

it('reads the sheet as written: two places for the time, one mask for the end labels, drawn twice alike',()=>{
  expect(times[0]).toBe(times[1]);
  expect(declared(fade,'-webkit-mask-image')).toBe(mask);
  expect(stops.map(s=>s.shows)).toEqual([true,false,false,true]);
  expect(length('calc(100% - 2*var(--beat-half) - 14px)',{axis:1000,ch:10,at:0})).toBe(931);
  expect(length('clamp(0px,calc(100% - var(--beat-at) - var(--beat-half)),calc(100% - 2*var(--beat-half)))',{axis:1000,ch:10,at:.5})).toBe(472.5);
});

it('never stands the head\'s time on the end time, and never cuts the end time',()=>{
  for(const f of frames){
    const where='axis '+f.axis+' ch '+f.ch+' head at '+f.at,wide=2*half(f),at=edges(f);
    const timeEnd=f.axis-length(times[0]!,f),endStart=f.axis-wide;
    // The time's words end before the end time begins.
    expect(timeEnd,where).toBeLessThanOrEqual(endStart);
    // And the end time is whole from its first digit to its last.
    for(const x of [endStart,endStart+wide/2,f.axis])expect(shown(x,at),where+' x '+x).toBe(1);
  }
});

it('never stands the head\'s time on a part of the start label that shows',()=>{
  for(const f of frames){
    const where='axis '+f.axis+' ch '+f.ch+' head at '+f.at,wide=2*half(f),at=edges(f);
    // The start label is one digit wide and gives way where the time stands: no part of it shows inside the time's room.
    const roomStart=f.axis-length(times[0]!,f)-wide;
    for(const x of [0,f.ch/4,f.ch/2,3*f.ch/4,f.ch])if(x>=roomStart)expect(shown(x,at),where+' x '+x).toBe(0);
  }
});
