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
const right='.workmain[data-room]:not([data-key-room],[data-screen="HO-2"])>.wings>.rightWing';

it('the legacy non-FI-4 right hinge keeps its 12° turn, text cap, hand and hover; FI-4 has its own mirrored 16° pair',async()=>{
 const legacy=right.replace(':not(',':not([data-wave],');
 const prop=(p:string)=>rules.find(r=>r.selectors.includes(legacy)&&val(r,p)!==undefined);
 expect(wingTurnDeg).toBe(12);
 expect(val(prop('transform')!,'transform')).toBe('perspective(calc(var(--wing-width)*var(--wing-depth))) rotateY(calc(var(--wing-side)*12deg))');
 expect(val(prop('--wing-side')!,'--wing-side')).toBe('-1');expect(val(prop('transform-origin')!,'transform-origin')).toBe('right center');
 expect(val(prop('max-height')!,'max-height')).toBe('min(100%,var(--wing-most,100%))');
 expect(rules.some(r=>r.selectors.includes(legacy+':hover')&&r.selectors.includes(legacy+':has(:focus-visible:not(h1,h2))')&&val(r,'transform')==='none')).toBe(true);
 const {windows,pose}=await import('../app/roomLens.contract');for(const w of windows)expect([pose(w,'left').yaw,pose(w,'right').yaw]).toEqual([16,-16]);
});
it('legacy observation measures only originally eligible right wings; dedicated FI-4 measurement leaves paper alone',()=>{
 expect(room).toMatch(/useRoomLens\(wings,standingWave\);\s*useWingFit\(wings,band==='wide'&&!keyRoom&&!wave&&!isList&&!\(working&&s\.code==='HO-2'\)\);/);
 expect(room).toContain("const standingWave=wave&&band==='wide';");
 const legacy=right.replace(':not(',':not([data-wave],');
 const eligible=rules.filter(r=>r.selectors.some(s=>s===legacy||s.startsWith(legacy+':')));
 expect(eligible.length).toBeGreaterThan(0);
 for(const r of eligible)for(const p of ['z-index','transform-style','scale'])expect(val(r,p)).toBeUndefined();
});
it('allows for the kit’s far-edge ratio in the height of actual controls, not on the panel or the paper plan',()=>{
 const hits=rules.find(r=>r.selector==='.workmain[data-room]:not([data-wave],[data-key-room],[data-screen="HO-2"])>.wings>.rightWing :is(a[href],button,input:not([type=hidden]),select,textarea,summary)');
 expect(hits).toBeDefined();
 expect(val(hits!,'min-height')?.replace(/\s/g,'')).toBe('calc(var(--touch)/'+String(config.layout.panel.farEdgeRatio[0]).replace(/^0\./,'.')+')');
});
it('drops the shared lens only when a newly turned right panel is present',()=>{
 const opened='.workmain[data-room]:not([data-wave],[data-key-room],[data-screen="HO-2"])>.wings:has(>.rightWing)';
 expect(rules.some(r=>r.selector===opened&&val(r,'perspective')==='none')).toBe(true);
});
