import {readFileSync} from 'node:fs';
import {parse,type Rule} from 'postcss';
import {expect,it} from 'vitest';
import {config} from '../app/routes';

const sheet=parse(readFileSync('src/ui/room.module.css','utf8')),wide=config.layout.breakpoints;
const band='(min-width:'+wide.wide+'px) and (min-height:'+wide.wideMinHeight+'px)';
const exact=(r:Rule,p:string)=>r.nodes.find(d=>d.type==='decl'&&d.prop===p);
const rules=(parent:string,select:(s:string)=>boolean)=>{
  const out:Rule[]=[];sheet.walkRules(r=>{if(r.parent?.type==='atrule'&&r.parent.params===parent&&select(r.selector))out.push(r)});return out;
};
const val=(r:Rule,p:string)=>{const d=exact(r,p);return d?.type==='decl'?d.value:undefined};
const forcedOff=(r:Rule,p:string)=>{const d=exact(r,p);return d?.type==='decl'&&d.value==='none'&&d.important};

it('system-reduced preserves the signed FI-4 pair at rest, hover and shown focus without scale travel',async()=>{
  const wave=rules(band+' and (prefers-reduced-motion:reduce)',s=>s.includes('.layerWing')&&s.includes('.rightWing'));
  expect(wave.some(r=>val(r,'scale')==='none')).toBe(true);
  for(const r of [...wave,...rules(band+' and (prefers-reduced-motion:reduce)',s=>s.includes('[data-slab'))])expect(val(r,'transform')).toBeUndefined();
  const {windows,pose}=await import('../app/roomLens.contract');
  for(const w of windows)for(const side of ['left','right'] as const){
    const rest=pose(w,side);expect(rest.yaw).toBe(side==='left'?16:-16);
    expect(pose(w,side,':hover').matrix).toEqual(rest.matrix);
    expect(pose(w,side,':has(:focus-visible:not(h1,h2))').matrix).toEqual(rest.matrix);
  }
});
it('suppresses transition and forward lift for the product preference on a normal-motion OS, only in the wide room',()=>{
 const app=rules(band,s=>s.includes(':global(html[data-reduced-motion])')&&s.includes('.workmain[data-room]'));
 for(const side of ['.layerWing','.rightWing','.leftWing','[data-case-home] [data-room-glass="left"]']){
   expect(app.some(r=>r.selector.includes(side)&&forcedOff(r,'transition')),side+' travel').toBe(true);
 }
 expect(app.some(r=>r.selector.includes('[data-wave]')&&r.selector.includes('.layerWing')&&r.selector.includes('.rightWing')&&forcedOff(r,'scale'))).toBe(true);
 for(const r of app)expect(val(r,'transform')).toBeUndefined();
});
