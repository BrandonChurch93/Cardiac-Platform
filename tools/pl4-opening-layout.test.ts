import {readFileSync} from 'node:fs';
import {parse,type Rule} from 'postcss';
import {expect,it} from 'vitest';

const sheet=parse(readFileSync(new URL('../src/ui/session.module.css',import.meta.url),'utf8'));
const base='[data-screen="PL-4"] .panel:has([data-computed-study])';
const group=base+' dl'; // recorded and calculated definition lists only
const rules:Rule[]=[];sheet.walkRules(r=>{rules.push(r)});
function declarations(selector:string){
  const r=rules.find(r=>r.selector===selector);
  return Object.fromEntries((r?.nodes??[]).flatMap(n=>n.type==='decl'?[[n.prop,n.value]]:[]));
}
it('keeps the comparison in ordinary flow and limits all overrides to a completed wide PL-4 panel',()=>{
  const local=rules.filter(r=>r.selector.startsWith(base));
  expect(local.length).toBeGreaterThan(0);
  for(const r of local){
    expect(r.parent).toMatchObject({name:'media',params:'(min-width:1800px)'});
    expect(r.selector).not.toMatch(/stage|heart|wing|body|select/i);
    for(const n of r.nodes)if(n.type==='decl'){
      expect(n.prop).not.toMatch(/overflow|^(?:(?:max-|min-)?(?:width|height)|order)$|transform|position|visibility|white-space/);
      expect(n.value).not.toMatch(/hidden|nowrap|ellipsis|absolute|fixed/);
    }
  }
  expect(declarations(group)).toMatchObject({display:'grid','grid-template-columns':'repeat(2,minmax(0,1fr))','column-gap':'18px'});
  expect(declarations(group+'>div')).toMatchObject({'grid-template-columns':'minmax(0,1fr)',gap:'2px',padding:'5px 0'});
});
it('models two recorded bands and three calculated bands below the original version selector, without measuring a child frame',()=>{
  const grid=declarations(group),cell=declarations(group+'>div'),label=declarations(group+' dt');
  const cols=grid['grid-template-columns']?.includes('repeat(2,')?2:1;
  const lineLabel=Number.parseFloat(label['font-size']??'19.776')*1.24;
  const lineValue=19.776*1.24; // pane's 1.03vw at 1920
  const band=1+2*parseFloat(cell.padding??'10')+(cols===2?lineLabel+parseFloat(cell.gap)+lineValue:lineValue);
  // Supplied 05: select bottom ~483. Allow 16px below it; 06 confirms six
  // real metric pairs. Budget 1 line of record provenance, 1 study heading,
  // 2 each for scope and Before, and 2 for After (not a font/width proof).
  const p=parseFloat(declarations(base+' p')['margin-block']??'14');
  const top=parseFloat(declarations(base+' .study')['margin-block-start']??'16');
  const [h1,h2]=(declarations(base+' .study h3')['margin-block']??'16px 7px').split(' ').map(parseFloat);
  const after=declarations(base+' [data-computed-study]>h3');
  const afterLine=Math.ceil(parseFloat(after['font-size']??'15')*parseFloat(after['line-height']??'1.45'));
  const y=499+Math.ceil(4/cols)*band+(p+24)+(top+1+4+h1+23)+(p+48)*2+(h1+afterLine*2+h2)+Math.ceil(6/cols)*band;
  console.info(JSON.stringify({model:'1920x1080 assumption, not native',cols,band,estimatedLastBandBottom:y}));
  expect(cols).toBe(2);expect(y).toBeLessThan(1064);
});
