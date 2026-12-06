import {readFileSync} from 'node:fs';
import {parse,type AtRule} from 'postcss';
import {expect,it} from 'vitest';

const sheet=parse(readFileSync(new URL('./story-frame.css',import.meta.url),'utf8'));
const opening='.pb-story[data-active-section="S-1"]';
const sheetNav='.pb-story:not([data-compact-nav]) > .pb-navbar';
function declarations(selector:string,media=''){
  const found:Record<string,string>={};
  sheet.walkRules(rule=>{
    const parent=rule.parent as AtRule;
    if(!rule.selectors.includes(selector)||(parent.type==='atrule'?parent.params.replace(/\s/g,''):'')!==media)return;
    rule.walkDecls(d=>{found[d.prop]=d.value;});
  });
  return found;
}
it('anchors the opening header to the page and retains the original fixed plate for later travel',()=>{
  const base=declarations('.pb-story > .pb-navbar'),first=declarations(sheetNav);
  expect(base.position).toBe('fixed');expect(base.background).toContain('gradient');
  expect(first).toEqual({position:'absolute',background:'transparent','border-bottom':'0','backdrop-filter':'none','box-shadow':'none'});
});
it('raises the S-1 desktop copy and gives its invitation a responsive touch target',()=>{
  const chapter='.pb-story #s-1', invitation=chapter+' > div:first-child > a';
  const wide='(min-width:651px)', phone='(max-width:650px)';
  expect(declarations(chapter,wide)).toMatchObject({padding:'14.5svh 3.9vw 8svh','align-items':'flex-start'});
  expect(declarations(chapter+' h1')).toMatchObject({'line-height':'.97','text-wrap':'balance'});
  expect(declarations(invitation)).toMatchObject({width:'max-content',height:'auto','max-width':'100%',
    'white-space':'nowrap',padding:'.58em 1.4em','font-size':'clamp(21px,2.1vw,48px)','min-height':'48px'});
  expect(declarations(chapter,phone).padding).toBe('60svh 20px 70px');
  expect(declarations(invitation,phone)['min-height']).toBe('53px');
});
it('makes the opening column follow the longer headline phrase without changing its accessible text',async()=>{
  const {firstDocument}=await import('./first-document');
  expect(firstDocument()).toMatch(/<h1[^>]*><span>The heart, before<\/span> <span>the procedure\.<\/span><\/h1>/);
  expect(declarations('.pb-story #s-1 > :first-child','(min-width:651px)').width).toBe('min-content');
});
it('reframes the existing opening figure on desktop and reserves matching flow space on phone',()=>{
  const frame=opening+' > .pb-frame', figure=frame+' > figure[class]';
  const wide='(min-width:651px)', phone='(max-width:650px)';
  expect(declarations(figure,wide)).toEqual({width:'78%',height:'110svh',transform:'translateY(-7.3svh)'});
  const mobile=declarations(frame,phone);
  expect(mobile.height).toBe('59svh');
  expect(mobile['margin-bottom']).toBe('-'+mobile.height);
  expect(mobile.padding).toBe('clamp(74px, calc(31svh - 133px), 130px) 0 0');
  expect(declarations(figure,phone)).toEqual({width:'100%',height:'62.5svh','min-height':'0'});
});
it('uses one tracking value and the unscaled typeface at both opening sizes',()=>{
  const h='.pb-story #s-1 h1';
  expect(declarations(h)['letter-spacing']).toBe('-.021em');
  for(const size of ['(min-width:651px)','(max-width:650px)']){
    const type=declarations(h,size);
    expect(type.transform).toBeUndefined();
    expect(type['letter-spacing']).toBeUndefined();
  }
});
it('outlines the keyboard-reachable opening nav action without adding a second gold invitation',()=>{
  const nav=sheetNav,action=nav+' > a:last-child';
  expect(declarations(action)).toMatchObject({border:'1px solid currentColor','border-radius':'999px',
    background:'transparent','white-space':'nowrap','min-height':'44px'});
  expect(declarations(nav+' nav a')['font-size']).toBe('clamp(14px,1.32vw,29px)');
  expect(declarations(action+':focus-visible')).toMatchObject({outline:'2px solid var(--accent)','outline-offset':'-3px'});
});
it('lets the opening story backdrop continue through the lower phone frame edge',()=>{
  expect(declarations(opening+' > .pb-frame','(max-width:650px)').background).toBe('transparent');
});
it('tapers the clipped glow to zero at the phone frame edge, not the tissue above it',()=>{
  expect(declarations(opening+' > .pb-frame','(max-width:650px)')['mask-image'])
    .toBe('linear-gradient(to bottom, black calc(100% - 6px), transparent)');
});
it('gives space back to the fixed footer on short phones without shrinking the invitation',()=>{
  expect(declarations('.pb-story #s-1 > div:first-child > a','(max-width:650px)')).toMatchObject({
    'margin-top':'clamp(.4em, calc(20svh - 120px), 20px)','min-height':'53px'});
});
