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

it('does not replace the authored resting or deliberate reading poses with a flat system-reduced pose',()=>{
  const wave=rules(band+' and (prefers-reduced-motion:reduce)',s=>s.includes('.layerWing')&&s.includes('.rightWing'));
  expect(wave.some(r=>val(r,'scale')==='none')).toBe(true);
  for(const r of wave)expect(val(r,'transform')).toBeUndefined();
  const base=rules(band,s=>s.includes('.layerWing')&&s.includes('.rightWing'));
  expect(base.some(r=>val(r,'transform')?.includes('rotateY('))).toBe(true);
  expect(base.some(r=>r.selector.includes(':hover')&&r.selector.includes(':focus-visible:not(h1,h2)')&&val(r,'transform')==='none')).toBe(true);
});
it('suppresses transition and forward lift for the product preference on a normal-motion OS, only in the wide room',()=>{
 const app=rules(band,s=>s.includes(':global(html[data-reduced-motion])')&&s.includes('.workmain[data-room]'));
 for(const side of ['.layerWing','.rightWing','.leftWing','[data-case-home] [data-room-glass="left"]']){
   expect(app.some(r=>r.selector.includes(side)&&forcedOff(r,'transition')),side+' travel').toBe(true);
 }
 expect(app.some(r=>r.selector.includes('[data-wave]')&&r.selector.includes('.layerWing')&&r.selector.includes('.rightWing')&&forcedOff(r,'scale'))).toBe(true);
 for(const r of app)expect(val(r,'transform')).toBeUndefined();
});
