import {readdirSync,readFileSync} from 'node:fs';
import {transform} from 'lightningcss';
import {expect,it} from 'vitest';

// Limit "text": digits on the product's panels have equal width. The product asks
// for that once, on its root, with font-variant-numeric: tabular-nums, and every
// other element inherits it. The build's CSS minifier (lightningcss, through Vite)
// writes a rule's `font` shorthand after the rule's other font declarations, and a
// `font` shorthand resets font-variant-numeric. So a shorthand next to the setting
// silently removes it from the built page. These tests read the product's own
// style sheets and run the same minifier over them.
const sheets=[
  ...readdirSync('src/ui').filter(f=>f.endsWith('.module.css')).map(f=>'src/ui/'+f),
  ...readdirSync('src/app').filter(f=>f.endsWith('.module.css')).map(f=>'src/app/'+f),
];
const source=(file:string)=>readFileSync(file,'utf8');
const built=(file:string,css=source(file))=>transform({filename:file,code:Buffer.from(css),minify:true}).code.toString();
// Split a minified sheet into `selector{declarations}` rules, at-rule bodies included.
const rules=(css:string)=>[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>({selector:m[1].trim(),body:m[2]}));
const declarations=(body:string)=>body.split(';').map(d=>d.trim()).filter(Boolean).map(d=>{
  const at=d.indexOf(':');return {name:d.slice(0,at).trim(),value:d.slice(at+1).trim()};
});

it('reads the product style sheets',()=>{
  expect(sheets).toContain('src/ui/room.module.css');
  expect(sheets).toContain('src/ui/session.module.css');
});

it('keeps equal-width digits on the product root in the built style sheet',()=>{
  const root=rules(built('src/ui/room.module.css')).filter(r=>r.selector==='.product');
  expect(root.length).toBeGreaterThan(0);
  // The cascade decides: within the root's rules, in order, the last declaration
  // that touches font-variant-numeric must be the tabular-nums one.
  const touching=root.flatMap(r=>declarations(r.body)).filter(d=>d.name==='font-variant-numeric'||d.name==='font-variant'||d.name==='font');
  expect(touching.at(-1)).toEqual({name:'font-variant-numeric',value:'tabular-nums'});
});

it('shows that the minifier moves a font shorthand behind the digit setting',()=>{
  // The failure this guards against, reproduced on a two-declaration rule.
  const out=built('probe.css','.a{font:500 16px/1.45 sans-serif;font-variant-numeric:tabular-nums}');
  const order=declarations(rules(out)[0].body).map(d=>d.name);
  expect(order.indexOf('font')).toBeGreaterThan(order.indexOf('font-variant-numeric'));
});

it.each(sheets)('%s: no built rule resets the digit setting',file=>{
  for(const rule of rules(built(file)))for(const d of declarations(rule.body)){
    // `font: inherit` passes the root's setting on; any other shorthand resets it.
    if(d.name==='font')expect(d.value,rule.selector).toBe('inherit');
    if(d.name==='font-variant')expect(d.value,rule.selector).toBe('inherit');
    if(d.name==='font-variant-numeric')expect(d.value,rule.selector).toMatch(/^(tabular-nums|inherit)$/);
  }
});
