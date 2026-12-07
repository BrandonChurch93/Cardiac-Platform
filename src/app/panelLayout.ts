// One place decides which panels are open, which are folded into chips, and what
// each one is called. The components render from this result and print it as
// data-layout-role and data-layout-opened; nothing writes those by hand per screen.
// Limits "count", "depthLayers" and "smallerScreens": config layout.panels, layout.chips, layout.breakpoints.
export type Band='wide'|'medium'|'sheet';
export type Role='main'|'supporting'|'card'|'chip'|'chrome'|'sheet'|'popover'|'notice'|'stage';
export type Kind='main'|'supporting';
export type Open={id:string,kind:Kind};
export type Placed={id:string,role:Role,opened:number};
export type Caps={main:number,supporting:number};
export type Marker={'data-layout-role':Role,'data-layout-opened'?:number};

export type Breakpoints={wide:number,medium:number,wideMinHeight:number};
// Lead, 6 December 2026, 3:17 PM MT: only FI-4/Wren can stand short.
// The film input pins the whole config; the Node smoke reads this one declaration.
export const waveMinHeight=700;
// A window at least breakpoints.wide across but shorter than breakpoints.wideMinHeight takes
// the medium band (the lead's order of 10:20 PM MT, 4 December 2026). Where no height is
// known, as in the first document, the width alone decides.
export const bandOf=(width:number,breakpoints:Breakpoints,height=Infinity):Band=>
  width>=breakpoints.wide&&height>=breakpoints.wideMinHeight?'wide':width>=breakpoints.medium?'medium':'sheet';
// The same two questions as a browser is asked them. The style sheets write these conditions
// out; src/ui/short-wide.test.ts holds them to config.
export const bandQueries=(breakpoints:Breakpoints)=>({
  wide:'(min-width:'+breakpoints.wide+'px) and (min-height:'+breakpoints.wideMinHeight+'px)',
  medium:'(min-width:'+breakpoints.medium+'px)'});

// The chip row holds layout.chips.max chips at most. Chips that are always there
// (Demo data, the working-copy summary) take their places first and are never
// dropped; what is left is the room for folded panels.
export const chipRoom=(max:number,always:number)=>Math.max(0,max-always);

// open: every open panel, oldest first. Wide: the newest main panels and the newest
// supporting panels up to their caps. Medium: the newest panel alone. Below medium:
// the newest panel alone, as a sheet. Every other panel folds into a chip, oldest
// first, while there is room; with no room left the oldest folded panel closes.
export function arrange(open:Open[],band:Band,caps:Caps,room:number):{panels:Placed[],chips:Placed[],closed:Placed[]}{
  const order=open.map((p,i)=>({...p,opened:i+1}));
  const newest=(kind:Kind,n:number)=>n>0?order.filter(p=>p.kind===kind).slice(-n):[];
  const kept=new Set((band==='wide'?[...newest('main',caps.main),...newest('supporting',caps.supporting)]:order.slice(-1)).map(p=>p.id));
  const place=(p:Open&{opened:number},role:Role):Placed=>({id:p.id,role,opened:p.opened});
  const folded=order.filter(p=>!kept.has(p.id)).map(p=>place(p,'chip')),fit=Math.max(0,Math.min(folded.length,Math.floor(room)));
  return {panels:order.filter(p=>kept.has(p.id)).map(p=>place(p,band==='sheet'?'sheet':p.kind)),
    chips:folded.slice(folded.length-fit),closed:folded.slice(0,folded.length-fit)};
}
// The open list once the panels that had to close are gone.
export const settle=(open:Open[],closed:Placed[]):Open[]=>closed.length?open.filter(p=>!closed.some(c=>c.id===p.id)):open;
// Reopening a panel makes it the newest.
export const raise=(open:Open[],id:string):Open[]=>{const p=open.find(x=>x.id===id);return p?[...open.filter(x=>x!==p),p]:open};
// The place a panel stands in carries this id while the panel is open; a folded
// panel's chip names it in aria-controls.
export const placeId=(id:string)=>'panel-'+id;
// A pressed chip leaves the page with the press, so keyboard focus would fall to the
// page's body. It goes to the heading in the opened panel's place instead: every
// place has one, it takes focus without being a tab stop, and the next Tab reaches
// the panel's first control. Says whether it found the heading.
export function focusOpened(page:{getElementById(id:string):{querySelector(selector:string):unknown}|null},id:string):boolean{
  const heading=page.getElementById(placeId(id))?.querySelector('h1') as {focus(options?:{preventScroll:boolean}):void}|null|undefined;
  heading?.focus({preventScroll:true});
  return !!heading;
}
export const marker=(p:Placed):Marker=>({'data-layout-role':p.role,'data-layout-opened':p.opened});
export const fixed=(role:'card'|'chip'|'chrome'|'sheet'|'popover'|'notice'|'stage'):Marker=>({'data-layout-role':role});

// Hooks other layers rely on.
// A row that owns a line to the heart names the tissue anchor it points at, as
// data-hairline-source. The id comes from the row's own config record; a row with
// no anchor in config prints nothing. This file draws no line: the hairline layer does.
export const hairlineSource=(row:object):string|undefined=>{
  const id=(row as {anchor?:unknown}).anchor;
  return typeof id==='string'&&id?id:undefined;
};
// The classes a main or supporting panel is drawn with. Their ::after is left
// unused here so the scene can paint the edge light and the dim veil on it.
export const panelClasses=['leftWing','pane','layers','findings','panel'] as const;
