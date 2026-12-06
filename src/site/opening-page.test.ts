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
it('raises the S-1 desktop copy and gives its invitation a responsive touch target',()=>{
  const chapter='.pb-story #s-1', invitation=chapter+' > div:first-child > a';
  const wide='(min-width:651px)', phone='(max-width:650px)';
  expect(declarations(chapter,wide)).toMatchObject({padding:'14.5svh 3.9vw 8svh','align-items':'flex-start'});
  expect(declarations(chapter+' h1')).toMatchObject({'line-height':'.97','text-wrap':'balance'});
  expect(declarations(invitation,wide)).toMatchObject({width:'25.35vw',height:'8.9svh','min-height':'48px'});
  expect(declarations(chapter,phone).padding).toBe('60svh 20px 70px');
  expect(declarations(invitation,phone)['min-height']).toBe('53px');
});
