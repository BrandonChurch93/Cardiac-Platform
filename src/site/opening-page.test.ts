import {readFileSync} from 'node:fs';
import {parse,type AtRule} from 'postcss';
import {expect,it} from 'vitest';

const sheet=parse(readFileSync(new URL('./story-frame.css',import.meta.url),'utf8'));
const opening='.pb-story[data-active-section="S-1"]';
function declarations(selector:string,media=''){
  const found:Record<string,string>={};
  sheet.walkRules(rule=>{
    const parent=rule.parent as AtRule;
    if(!rule.selectors.includes(selector)||(parent.type==='atrule'?parent.params.replace(/\s/g,''):'')!==media)return;
    rule.walkDecls(d=>{found[d.prop]=d.value;});
  });
  return found;
}
it('drops only the opening navbar paint; its layout and controls are not overridden',()=>{
  const base=declarations('.pb-story > .pb-navbar'),first=declarations(opening+' > .pb-navbar');
  expect(base.position).toBe('fixed');expect(base.background).toContain('gradient');
  expect(first).toEqual({background:'transparent','border-bottom':'0','backdrop-filter':'none','box-shadow':'none'});
});
