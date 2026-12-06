import {readFileSync} from 'node:fs';
import {parse,type AtRule,type Root} from 'postcss';
import {expect,it} from 'vitest';

// Compare the two owners, not two copies of a screenshot's numbers. A change
// to the style and its matching effect together is allowed without a new baseline.
const read=(path:string)=>readFileSync(new URL(path,import.meta.url),'utf8');
const story=parse(read('./story-frame.css')),room=parse(read('../ui/room.module.css'));
const effect=read('./Story.tsx').replace(/\s+/g,'');
const groups=(source:string,re:RegExp)=>{
  const m=source.match(re);if(!m)throw Error('Missing arrival contract expression: '+re);
  return m.slice(1).map(Number);
};
const val=(css:Root,sel:string,media:string,prop:string)=>{
  let value:string|undefined;
  css.walkRules(r=>{
    const at=r.parent as AtRule;
    if(!r.selectors.includes(sel)||(at.type==='atrule'?at.params.replace(/\s/g,''):'')!==media)return;
    r.walkDecls(prop,d=>{value=d.value.replace(/\s+/g,' ').trim()});
  });
  if(value===undefined)throw Error('Missing '+[sel,media,prop].join(' / '));return value;
};
const frame=(selector:string)=>'.pb-story'+selector+' > .pb-frame';
const caseFrame=frame('[data-active-section="S-7"]'),plan=frame('[data-active-section="S-8"]');
const arrival=frame('[data-active-section]')+'[data-plan-arrival]',fig=' > figure[class]';
const [phone]=groups(effect,/phone=innerWidth<=(\d+)/),small='(max-width:'+phone+'px)';
const scaled=(s:string)=>{const m=s.match(/^calc\(([^ ]+) \* var\(--plan-scale, 1\)\)$/);
  if(!m)throw Error('Expected plan-scale × resting dimension: '+s);return m[1]};

it('uses the case crop and true specimen height on the same side of the phone breakpoint',()=>{
  const [mobile,minimum,share]=groups(effect,/guard=phone\?([\d.]+):Math.max\(([\d.]+),h\*([\d.]+)\)/);
  const crop='max('+minimum+'px, '+share*100+'svh)';
  expect(val(story,caseFrame,'','padding').startsWith(crop+' ')).toBe(true);
  expect(val(story,caseFrame,'','clip-path')).toContain('var(--specimen-top, '+crop+')');
  expect(val(story,'.pb-story',small,'--specimen-top')).toBe(mobile+'px');
  const both=frame(':is([data-active-section="S-7"],[data-active-section="S-8"])');
  expect(val(story,both,small,'padding-top')).toBe('var(--specimen-top)');
  const [p,floor,large]=groups(effect,/smallHeight=phone\?h\*([\d.]+):Math.max\(([\d.]+),h\*([\d.]+)\)/);
  expect(val(story,caseFrame+fig,small,'height')).toBe(p*100+'svh');
  expect(val(story,caseFrame+fig,'','height')).toBe(large*100+'svh');
  expect(val(room,'.stage','','min-height')).toBe(floor+'px');
  expect(val(room,'.stickyStage .stage',small,'min-height')).toBe('0');
});

it('lands at the resting plan dimensions and padding, including the tablet band',()=>{
  for(const prop of ['width','height']){
    expect(scaled(val(story,arrival+fig,'',prop))).toBe(val(room,'.stickyStage .stage','',prop));
    expect(scaled(val(story,arrival+fig,small,prop))).toBe(val(story,plan+fig,small,prop));
  }
  expect(val(story,arrival,'','padding')).toBe(val(room,'.stickyStage','','padding'));
  const phonePad=val(story,plan,small,'padding').split(' ');
  expect(val(story,arrival,small,'padding')).toBe(['var(--specimen-top)',...phonePad.slice(1)].join(' '));
  let band='';
  story.walkRules(r=>{if(r.selectors.includes(arrival))r.walkDecls('padding-right',()=>{band=(r.parent as AtRule).params})});
  const [start,end]=groups(band,/min-width:\s*(\d+)px.*max-width:\s*(\d+)px/);
  expect(start).toBe(phone+1);
  expect(val(story,arrival,band.replace(/\s/g,''),'padding-right')).toBe(val(room,'.stickyStage','(max-width:'+end+'px)','padding-right'));
});

it('covers a positive wheel span and arrives at exactly the resting scale',()=>{
  const [span]=groups(effect,/distance\/\(h\*([\d.]+)\)/),[initial,gain]=groups(effect,/constscale=([\d.]+)\+([\d.]+)\*ease/);
  expect(span).toBeGreaterThan(0);expect(initial).toBeGreaterThan(0);expect(gain).toBeGreaterThan(0);
  expect(initial+gain).toBeCloseTo(1,12);
});
