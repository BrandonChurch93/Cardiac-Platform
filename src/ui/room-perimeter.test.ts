import {readFileSync} from 'node:fs';
import {parse,type Rule} from 'postcss';
import {expect,it} from 'vitest';
import {config} from '../app/routes';

const sheet=parse(readFileSync('src/ui/room.module.css','utf8'));
const room=readFileSync('src/app/Workspace.tsx','utf8'),home=readFileSync('src/app/CaseHome.tsx','utf8');
const edge='[data-room-glass',rules:Rule[]=[];
sheet.walkRules(r=>{if(r.selector.includes(edge))rules.push(r)});
const declaration=(r:Rule,p:string)=>r.nodes.find(n=>n.type==='decl'&&n.prop===p);
const value=(r:Rule,p:string)=>{const d=declaration(r,p);return d?.type==='decl'?d.value:undefined};

it('gives existing material, not the room wrapper or paper, the extra edge',()=>{
  expect(room).toMatch(/className=\{css\.caseBoard\}[^>]*data-room-glass="board"/);
  expect(room).toMatch(/data-atlas-tool-glass=\{glass\|\|undefined\}[^>]*data-room-glass=\{glass\?'left':undefined\}/);
  expect(room).toMatch(/className=\{css\.leftWing\}[^>]*data-room-glass=\{caseHome\?undefined:'left'\}/);
  expect(room).toMatch(/className=\{css\.rightWing\}[^>]*data-room-glass=\{wave\|\|caseHome\|\|\(working&&s\.code==='HO-2'\)\?undefined:'right'\}/);
  expect(home).toMatch(/className=\{style\.story\} data-room-glass="left"/);
});
it('gets the border, six inset reflections and masked bevel from the Wave reference inside the same wide gate',()=>{
 const ref=rules.find(r=>!!declaration(r,'box-shadow'));expect(ref).toBeDefined();
 expect(ref!.selector).toContain('[data-wave] .layers');expect(value(ref!,'border')).toBe('1px solid #b2a89899');
 expect(value(ref!,'box-shadow')?.match(/inset/g)).toHaveLength(6);
 const face=rules.find(r=>value(r,'mask-composite')==='exclude');expect(face?.selector).toContain('[data-wave]');
 expect(value(face!,'padding')).toBe('3px');
 expect(rules.some(r=>value(r,'display')==='none'&&r.parent?.type==='atrule'&&r.parent.params==='not (mask-composite:exclude)')).toBe(true);
 for(const r of rules){
  let a=r.parent;while(a&&a.type!=='root'&&!(a.type==='atrule'&&a.name==='media'))a=a.parent;
  expect(a?.type==='atrule'?a.params:'').toBe('(min-width:'+config.layout.breakpoints.wide+'px) and (min-height:'+config.layout.breakpoints.wideMinHeight+'px)');
 }
});
it('leaves the existing dark fill, type, geometry and turns alone and makes the extra light transparent to input',()=>{
 expect(rules.length).toBeGreaterThan(0);
 for(const r of rules){
   for(const p of ['transform','font','font-size','scale','grid-template-columns','height','width'])expect(declaration(r,p)).toBeUndefined();
   if(!r.selector.includes('::'))for(const p of ['background','background-image','padding'])expect(declaration(r,p)).toBeUndefined();
 }
 const glint=rules.find(r=>r.selector.includes('::after')&&!!declaration(r,'background'));
 expect(value(glint!,'background')).toBe('var(--edge-light)');expect(value(glint!,'pointer-events')).toBe('none');
 expect(value(glint!,'z-index')).toBe('-1');
 const right=rules.find(r=>r.selector.includes('data-room-glass="right"'));expect(value(right!,'--outer')).toBe('100%');
});
