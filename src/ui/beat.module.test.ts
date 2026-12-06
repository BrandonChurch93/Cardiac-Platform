import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';

// The bottom lines' sheet places the time under the head and fades the end labels by rules written in the sheet
// alone. This test works those rules out as a browser does, for many widths of the axis and every place of the
// head, and holds what a visitor must never see: the head's time standing on an end label that shows, or the end
// time cut letter by letter. The rules, the half width and the stops are read from the sheet; the two distances
// (whole at 14 px of gap, gone at 4 px) are the lead's order N5-TURN of 6 December and are typed here.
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
const customs=new Map<string,string|null>();
const custom=(name:string)=>{
  if(!customs.has(name)){const m=sheet.match(new RegExp(name+':([^;}]+)'));customs.set(name,m?m[1]!.trim():null)}
  return customs.get(name)!;
};

// A length the browser would work out: px, ch, a percentage of the axis, var(), calc(), clamp(), min(), + - * and brackets.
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
    const name=text.slice(i).match(/^(calc|clamp|min|var)\(/);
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
      return name[1]==='clamp'?Math.max(parts[0]!,Math.min(parts[1]!,parts[2]!)):name[1]==='min'?Math.min(...parts):parts[0]!;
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
// The end labels' mask: black where a label shows, transparent where it has given way. One gradient or several,
// laid one on another as `mask-composite` says (a sheet that names none adds them, as a browser does).
const fade=rule('.fade'),mask=declared(fade,'mask-image');
const layers=parts(mask).map(g=>parts(g.slice(g.indexOf('(')+1,g.lastIndexOf(')'))).slice(1).map(s=>{const cut=s.indexOf(' ');return {shows:s.slice(0,cut)==='#000',at:s.slice(cut+1)}}));
const optional=(name:string)=>{try{return parts(declared(fade,name))}catch{return []}};
const joins=optional('mask-composite');
/** Where every gradient's stops stand for one axis and one place of the head, none standing left of the one before it. */
const edges=(f:Frame)=>layers.map(stops=>{
  const at:number[]=[];
  for(const s of stops)at.push(Math.max(length(s.at,f),at.length?at.at(-1)!:-Infinity));
  return at;
});
/** How much one gradient shows at x. Where two stops stand at one place the gradient steps there, and x at that place is past the step. */
const layerShown=(stops:typeof layers[number],at:number[],x:number)=>{
  if(x<at[0]!)return stops[0]!.shows?1:0;
  for(let k=1;k<stops.length;k++)if(x<at[k]!){const a=stops[k-1]!.shows?1:0,b=stops[k]!.shows?1:0;return a+(b-a)*(x-at[k-1]!)/(at[k]!-at[k-1]!)}
  return stops.at(-1)!.shows?1:0;
};
/** How much of an end label shows at x: 1 whole, 0 gone. The last gradient lies lowest; each one above joins what is below it. */
const shown=(x:number,at:number[][])=>{
  let below=layerShown(layers.at(-1)!,at.at(-1)!,x);
  for(let k=layers.length-2;k>=0;k--){
    const a=layerShown(layers[k]!,at[k]!,x),how=joins[k]??'add';
    if(how==='intersect')below=a*below;else if(how==='add')below=1-(1-a)*(1-below);else throw new Error('cannot join by '+how);
  }
  return below;
};
// Every axis the labels are drawn on (the sheet draws them from 880px of line), in several sizes of digit, the head at every five-hundredth.
const frames:Frame[]=[];
for(const axis of [560,700,880,1291,1514,2400])for(const ch of [7.5,9,10.5,13]){
  for(let k=0;k<=500;k++)frames.push({axis,ch,at:k/500});
  // And the last stretch before the end, the head half a pixel on at a time.
  for(let d=0;d<=240;d++)frames.push({axis,ch,at:1-d/2/axis});
}
const half=(f:Frame)=>length(custom('--beat-half')!,f);

const clamp=(low:number,v:number,high:number)=>Math.max(low,Math.min(v,high));
// The lead's two distances, between the end of the head's time and the start of the end time.
const whole=14,gone=4;
// One step of the 255 a screen has between gone and whole.
const step=1/255;

it('reads the sheet as written: two places for the time alike, the end labels\' mask drawn twice alike',()=>{
  expect(times[0]).toBe(times[1]);
  expect(declared(fade,'-webkit-mask-image')).toBe(mask);
  expect(optional('-webkit-mask-composite').map(how=>({'source-in':'intersect','source-over':'add'})[how])).toEqual(joins);
  expect(length('calc(100% - 2*var(--beat-half) - 14px)',{axis:1000,ch:10,at:0})).toBe(931);
  expect(length('clamp(0px,calc(100% - var(--beat-at) - var(--beat-half)),calc(100% - 2*var(--beat-half)))',{axis:1000,ch:10,at:.5})).toBe(472.5);
  expect(length('min(calc(100% - 4px),30px * 2,7ch)',{axis:1000,ch:10,at:0})).toBe(60);
});

it('writes the head\'s time under the head, on to the very end of the row',()=>{
  for(const f of frames){
    const where='axis '+f.axis+' ch '+f.ch+' head at '+f.at,wide=2*half(f);
    // The words end half a longest time to the right of the head, and stop only at the row's two ends.
    expect(f.axis-length(times[0]!,f),where).toBeCloseTo(clamp(wide,f.at*f.axis+wide/2,f.axis),6);
  }
});

it('lets the end time give way whole as the head\'s time comes to it: whole at 14 px of gap, gone at 4 px, no letter before another',()=>{
  for(const f of frames){
    const where='axis '+f.axis+' ch '+f.ch+' head at '+f.at,wide=2*half(f);
    const timeEnd=f.axis-length(times[0]!,f),endStart=f.axis-wide,gap=endStart-timeEnd,at=edges(f);
    const wanted=clamp(0,(gap-gone)/(whole-gone),1);
    // The same strength from its first digit to its last, to within one step of a screen's 255: it is never cut by place.
    const across=[endStart,endStart+wide/4,endStart+wide/2,endStart+3*wide/4,f.axis].map(x=>shown(x,at));
    expect(Math.max(...across)-Math.min(...across),where).toBeLessThan(step);
    // And that strength is the gap's: straight from gone to whole, so no place of the head makes it jump.
    for(const strength of across)expect(Math.abs(strength-wanted),where+' gap '+gap).toBeLessThan(step);
    // Where the head's time stands on it, nothing of it shows.
    if(gap<=gone)expect(Math.max(...across),where).toBeLessThan(step);
  }
});

it('never stands the head\'s time on a part of the start label that shows, and shows the start label whole 14 px clear of it',()=>{
  for(const f of frames){
    const wide=2*half(f),where=()=>'axis '+f.axis+' ch '+f.ch+' head at '+f.at;
    // The start label is one digit wide and gives way where the time stands: no part of it shows inside the time's room.
    const roomStart=f.axis-length(times[0]!,f)-wide,at=edges(f);
    for(const x of [0,f.ch/4,f.ch/2,3*f.ch/4,f.ch]){
      if(x>=roomStart)expect(shown(x,at),where()+' x '+x).toBe(0);
      if(x<=roomStart-whole)expect(shown(x,at),where()+' x '+x).toBe(1);
    }
  }
});
