import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {parse,type ChildNode,type Rule} from 'postcss';
import config from '../../config/showcase.json';

// The frame of the application. The lead's rule 18 of 4 December: "in the application
// the page is never longer than the window, at any of the four sizes. The top line and
// the bottom line are both whole inside the window on arrival. Long content scrolls
// inside its own panel or sheet." Whether a page is longer than its window can only be
// measured in a browser. What the style sheet decides, and what is held here, is the
// frame: the surface is one column, the main area takes the height the other rows
// leave, and at each size named in `held` the column is exactly as high as the window.
const sheet=parse(readFileSync(new URL('./room.module.css',import.meta.url),'utf8'));
type Found={rule:Rule;media:string[]};
const rules:Found[]=[];
const walk=(nodes:ChildNode[],media:string[])=>{for(const n of nodes){
  if(n.type==='rule')rules.push({rule:n,media});
  else if(n.type==='atrule'&&n.nodes)walk(n.nodes,n.name==='media'?[...media,n.params.replace(/\s+/g,'')]:media);
}};
walk(sheet.nodes,[]);
const decls=(r:Rule)=>Object.fromEntries(r.nodes.flatMap(n=>n.type==='decl'?[[n.prop,n.value]]:[]));
const frame='.surface:has(>.workmain)',main='.surface>.workmain';
const at=(selector:string,media:string[]=[])=>rules.filter(f=>f.rule.selectors.includes(selector)&&f.media.join('|')===media.join('|')).map(f=>decls(f.rule));

// The sizes at which the column is held to the window. A size joins this list in the
// commit that makes its contents fit; the list never shrinks.
const held:(keyof typeof config.layout.sizes)[]=['wide','medium','phone','tablet'];
// The room that is held: the main area the application marks data-room at the medium
// breakpoint and wider. A media rule reaches a size when the size is at least as wide
// as its min-width and the rule names no upper bound.
const room='.surface:has(>.workmain[data-room])',roomMain='.surface>.workmain[data-room]',foot=room+'>.bottomline';
const reaches=(media:string[],width:number)=>media.length>0&&media.every(m=>{const min=m.match(/^\(min-width:(\d+)px\)$/);return !!min&&width>=Number(min[1])});
const inRoom=(selector:string,width:number)=>rules.filter(f=>f.rule.selectors.includes(selector)&&reaches(f.media,width)).map(f=>decls(f.rule));
// Held sizes at the medium breakpoint and wider are held by this sheet; the ones below
// it are held by the phone room's own sheet (the last test here).
const heldHere=held.filter(size=>config.layout.sizes[size].width>=config.layout.breakpoints.medium);

describe('the frame of the application',()=>{
  it('is one column, at least as high as the window',()=>{
    const [d,...more]=at(frame);expect(more).toEqual([]);
    expect(d).toMatchObject({display:'flex','flex-direction':'column','min-height':'100svh'});
  });
  it('gives the main area the height the other rows leave, across the whole width',()=>{
    const [d,...more]=at(main);expect(more).toEqual([]);
    expect(d).toMatchObject({flex:'1 1 auto',width:'100%','margin-block':'0'});
  });
  it('stays the surface of a chart opened as its own phone workspace, which has its own rows',()=>{
    const first=rules.findIndex(f=>f.rule.selectors.includes(frame));
    const own=rules.findIndex(f=>f.rule.selectors.includes('.surface:has([data-wall-workspace="phone"])'));
    expect(first).toBeGreaterThanOrEqual(0);expect(own).toBeGreaterThan(first);
  });
  it.each(heldHere)('at %s is exactly as high as the window, lets the main area shrink to fit, and shows no foot row',size=>{
    const width=config.layout.sizes[size].width;
    expect(width).toBeGreaterThanOrEqual(config.layout.breakpoints.medium);
    expect(inRoom(room,width)).toEqual([{height:'100svh'}]);
    expect(inRoom(roomMain,width).map(d=>d['min-height'])).toEqual(['0']);
    expect(inRoom(foot,width)).toEqual([{display:'none'}]);
  });
  it('holds no size below the medium breakpoint from this sheet\'s wide rules',()=>{
    for(const size of ['tablet','phone'] as const){
      const width=config.layout.sizes[size].width;
      expect(inRoom(room,width)).toEqual([]);expect(inRoom(roomMain,width)).toEqual([]);
    }
  });
  it('names only sizes that config has',()=>{
    for(const size of held)expect(config.layout.sizes[size]).toBeDefined();
  });
  it('holds the sizes below the medium breakpoint in the phone room, which is the frame there',()=>{
    // Below layout.breakpoints.medium every application screen, the two case lists
    // included, is drawn by PhoneRoom.tsx. Its room is the column held to the window
    // and its main area takes the height the head leaves (src/ui/phone.module.css).
    const below=held.filter(size=>config.layout.sizes[size].width<config.layout.breakpoints.medium);
    expect(below).toEqual(['phone','tablet']);
    const own=new Map<string,Record<string,string>>();
    for(const n of parse(readFileSync(new URL('./phone.module.css',import.meta.url),'utf8')).nodes)
      if(n.type==='rule'&&!own.has(n.selector))own.set(n.selector,decls(n));
    expect(own.get('.room')).toMatchObject({height:'100svh',display:'flex','flex-direction':'column'});
    expect(own.get('.main')).toMatchObject({'min-height':'0',flex:'1 1 0'});
    const workspace=readFileSync(new URL('../app/Workspace.tsx',import.meta.url),'utf8');
    expect(workspace).toMatch(/\n  const below:boolean=band==='sheet';\n  if\(below\)\{[\s\S]*?return <PhoneRoom /);
    expect(workspace).not.toMatch(/below&&!isList/);
  });
});
