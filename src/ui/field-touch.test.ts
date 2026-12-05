import {readdirSync,readFileSync} from 'node:fs';
import {parse,type Rule} from 'postcss';
import {expect,it} from 'vitest';

// Limit "smallerScreens", the touch size, on the search field of the case list (IN-3).
// The layout map of 5 December 2026 measured that field 43.219 px high at 1280 and at 390:
// a button, a select and a link take their least height from the touch key, a text field
// took its height from its font and padding alone. The lead's order of 1:16 AM MT: the field
// is as high as the least touch size, from the key that holds it, no number typed.
// A browser measures the box; this test holds what produces it.
const sheets=[
  ...readdirSync('src/ui').filter(f=>f.endsWith('.module.css')).map(f=>'src/ui/'+f),
  ...readdirSync('src/app').filter(f=>f.endsWith('.module.css')).map(f=>'src/app/'+f),
];
const flat=(text:string)=>text.replace(/\s+/g,' ').trim();
// Every declaration of the named properties in a rule that names the field: the filter row and an input in it.
const written=(props:string[])=>{
  const out:{file:string,selector:string,prop:string,value:string}[]=[];
  for(const file of sheets)parse(readFileSync(file,'utf8')).walkRules((rule:Rule)=>{
    for(const selector of rule.selectors.map(flat))if(/\.filters\b/.test(selector)&&/\binput\b/.test(selector))
      rule.each(d=>{if(d.type==='decl'&&props.includes(d.prop))out.push({file,selector,prop:d.prop,value:flat(d.value)})});
  });
  return out;
};

it('gives the search field of the case list its least height from the touch key',()=>{
  expect(written(['min-height'])).toEqual([{file:'src/ui/room.module.css',selector:'.filters input',prop:'min-height',value:'var(--touch)'}]);
});

it('writes no other height on that field',()=>{
  expect(written(['height','max-height','block-size','min-block-size','max-block-size'])).toEqual([]);
});

it('feeds the touch key to the style sheet from the config, and sizes boxes by their border',()=>{
  expect(readFileSync('src/app/entry.tsx','utf8')).toContain("'--touch':config.layout.minTouchPx+'px'");
  // The least height counts the field's padding and border, so it is the box on the screen.
  const room=parse(readFileSync('src/ui/room.module.css','utf8'));let sizing='';
  room.walkRules((rule:Rule)=>{if(rule.selectors.map(flat).includes('.product *'))rule.each(d=>{if(d.type==='decl'&&d.prop==='box-sizing')sizing=d.value})});
  expect(sizing).toBe('border-box');
});
