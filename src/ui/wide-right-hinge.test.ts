import {readFileSync} from 'node:fs';
import {parse,type Rule} from 'postcss';
import {expect,it} from 'vitest';
import {config} from '../app/routes';
import {wingTurnDeg} from '../app/wingFit';

const sheet=parse(readFileSync('src/ui/room.module.css','utf8')),room=readFileSync('src/app/Workspace.tsx','utf8');
const wide='(min-width:'+config.layout.breakpoints.wide+'px) and (min-height:'+config.layout.breakpoints.wideMinHeight+'px)';
const rules:Rule[]=[];
sheet.walkRules(r=>{if(r.parent?.type==='atrule'&&r.parent.params===wide)rules.push(r)});
const val=(r:Rule,p:string)=>{const d=r.nodes.find(n=>n.type==='decl'&&n.prop===p);return d?.type==='decl'?d.value:undefined};
const right='.workmain[data-room]:not([data-screen="HO-2"])>.wings>.rightWing';

it('shares the measured Wave right hinge and its text cap, rather than inventing a second angle or guessing a width',()=>{
 const group=(s:string,p:string)=>rules.find(r=>r.selectors.includes(s)&&r.selectors.includes(right)&&val(r,p)!==undefined);
 const turn=group('.workmain[data-wave] .rightWing','transform');
 expect(turn).toBeDefined();expect(val(turn!,'transform')).toBe('perspective(calc(var(--wing-width)*var(--wing-depth))) rotateY(calc(var(--wing-side)*'+wingTurnDeg+'deg))');
 const handed=group('.workmain[data-wave] .rightWing','--wing-side');
 expect(val(handed!,'--wing-side')).toBe('-1');expect(val(handed!,'transform-origin')).toBe('right center');
 const cap=group('.workmain[data-wave][data-room]>.wings>.rightWing','max-height');expect(val(cap!,'max-height')).toBe('min(100%,var(--wing-most,100%))');
 expect(rules.some(r=>r.selectors.includes(right+':hover')&&r.selectors.includes(right+':has(:focus-visible:not(h1,h2))')&&val(r,'transform')==='none')).toBe(true);
});
it('reuses the existing pre-paint observer only where a new right wing genuinely opens; Wave and paper keep their paths',()=>{
 expect(room).toMatch(/useWingFit\(wings,wave\);\s*useWingFit\(wings,band==='wide'&&!wave&&!isList&&!\(working&&s\.code==='HO-2'\)\);/);
 for(const r of rules.filter(r=>r.selectors.some(s=>s===right||s.startsWith(right+':')))){
  for(const p of ['z-index','transform-style','scale'])expect(val(r,p)).toBeUndefined();
 }
});
it('allows for the kit’s far-edge ratio in the height of actual controls, not on the panel or the paper plan',()=>{
 const hits=rules.find(r=>r.selector==='.workmain[data-room]:not([data-wave],[data-screen="HO-2"])>.wings>.rightWing :is(a[href],button,input:not([type=hidden]),select,textarea,summary)');
 expect(hits).toBeDefined();
 expect(val(hits!,'min-height')?.replace(/\s/g,'')).toBe('calc(var(--touch)/'+String(config.layout.panel.farEdgeRatio[0]).replace(/^0\./,'.')+')');
});
it('drops the shared lens only when a newly turned right panel is present',()=>{
 const opened='.workmain[data-room]:not([data-wave],[data-screen="HO-2"])>.wings:has(>.rightWing)';
 expect(rules.some(r=>r.selector===opened&&val(r,'perspective')==='none')).toBe(true);
});
