import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe,expect,it} from 'vitest';
import {POINTER_IMAGE,POINTER_RING_MARK,pointerImages,pointerRules,pointerSelectors} from './pointer-image';

/** THE PAGE'S POINTER (lead, 8:54 and 10:32 AM MT, 5 December 2026). kit/02-SUBJECT.md line 41: "A small bright dot in a thin
 * ring. Never a mouse arrow, never a pen, never a hand". The images and the rules are made in pointer-image.ts from named sizes;
 * the pages carry the rules as text, so that they are there at first paint. This test reads the pages. */
const root=resolve(__dirname,'..','..');
const page=readFileSync(resolve(root,'index.html'),'utf8'),sheet=readFileSync(resolve(__dirname,'pointer-light.css'),'utf8');
/** The /credits/ page is written whole by one line of tools/credits.mjs, as text; it loads nothing of the product. Read here as
 * text, never imported. */
const credits=readFileSync(resolve(root,'tools','credits.mjs'),'utf8');
/** That page's one style element, as the tool's text carries it. */
const creditsStyle=(tool:string)=>{const from=tool.indexOf('<style>'),to=tool.indexOf('</style>',from);return from<0||to<0?'':tool.slice(from,to);};
/** The shell's own inline style (the lead's "index.html line 14"): the page's one style element whose tag stands on a line of its own. */
const SHELL_STYLE='\n<style>\n';
const shellStyle=(html:string)=>{const from=html.indexOf(SHELL_STYLE),to=html.indexOf('</style>',from);return from<0||to<0?'':html.slice(from,to);};
const svgOf=(uri:string)=>{expect(uri.startsWith('data:image/svg+xml,')).toBe(true);return decodeURIComponent(uri.slice('data:image/svg+xml,'.length));};
const circles=(svg:string)=>[...svg.matchAll(/<circle ([^>]*)\/>/g)].map(m=>Object.fromEntries([...m[1].matchAll(/([\w-]+)='([^']*)'/g)].map(a=>[a[1],a[2]])));
const count=(text:string,part:string)=>text.split(part).length-1;

/** What a selector with no comma in it weighs, as CSS counts it: [ids; classes, attributes and pseudo-classes; types and
 * pseudo-elements]. `*` and the combinators weigh nothing; `:not(x)` weighs what x weighs. It reads the forms these rules are
 * written in and throws at any other, so that a new form is weighed here before it is trusted. */
type Weight=[number,number,number];
function weight(selector:string):Weight{
  const total:Weight=[0,0,0];let rest=selector.trim();
  const forms:[RegExp,number|null][]=[[/^(\s*[>+~]\s*|\s+)/,null],[/^\*/,null],[/^#[\w-]+/,0],[/^\.[\w-]+/,1],[/^\[[^\]()]*\]/,1],[/^::[\w-]+(?![\w(-])/,2],
    [/^:(?!not\b)[\w-]+(?![\w(-])/,1],[/^[a-zA-Z][\w-]*/,2]];
  while(rest){
    if(rest.startsWith(':not(')){
      let depth=0,end=-1;
      for(let i=':not'.length;i<rest.length;i++){if(rest[i]==='(')depth++;else if(rest[i]===')'&&--depth===0){end=i;break;}}
      if(end<0)throw new Error('a :not that does not close: '+rest);
      const inner=weight(rest.slice(':not('.length,end));for(let k=0;k<total.length;k++)total[k]+=inner[k];
      rest=rest.slice(end+1);continue;
    }
    const form=forms.find(([shape])=>shape.test(rest));
    if(!form)throw new Error('a selector this test does not weigh: '+rest);
    if(form[1]!==null)total[form[1]]++;
    rest=rest.slice(rest.match(form[0])![0].length);
  }
  return total;
}
const heavier=(a:Weight,b:Weight)=>a[0]!==b[0]?a[0]>b[0]:a[1]!==b[1]?a[1]>b[1]:a[2]>b[2];

describe('the page\'s pointer: two images',()=>{
  const {sizePx,hotPx,dotRadiusPx,rimPx,ringRadiusPx,ringPx}=POINTER_IMAGE;
  it('each is a square of the named size with its middle on the hot spot',()=>{
    expect(Number.isInteger(sizePx)&&sizePx%2===1).toBe(true);
    expect(hotPx).toBe((sizePx-1)/2);
    for(const uri of [pointerImages.dotInRing,pointerImages.dotAlone]){
      const svg=svgOf(uri);
      expect(svg).toContain(`width='${sizePx}' height='${sizePx}'`);
      const drawn=circles(svg);expect(drawn.length).toBeGreaterThan(0);
      for(const c of drawn){expect(+c.cx).toBe(sizePx/2);expect(+c.cy).toBe(sizePx/2);}
      // Text a stylesheet can carry inside double quotes: nothing that ends the url or begins a fragment.
      expect(uri).not.toMatch(/["#<>\n]/);
    }
  });
  it('the dot is bright with a hair of dark rim, the same in both',()=>{
    const dots=[pointerImages.dotInRing,pointerImages.dotAlone].map(uri=>circles(svgOf(uri)).filter(c=>c.fill!=='none'));
    expect(dots[0]).toEqual(dots[1]);
    expect(dots[0].map(c=>+c.r)).toEqual([dotRadiusPx+rimPx,dotRadiusPx]);
    expect(dots[0][0].fill).toBe(POINTER_IMAGE.dark);expect(dots[0][1].fill).toBe(POINTER_IMAGE.bright);
    expect(rimPx).toBeGreaterThan(0);expect(rimPx).toBeLessThan(dotRadiusPx);
  });
  it('one carries the thin ring, drawn whole inside the image and clear of the dot; the other carries none',()=>{
    const rings=(uri:string)=>circles(svgOf(uri)).filter(c=>c.fill==='none');
    expect(rings(pointerImages.dotAlone)).toEqual([]);
    const ring=rings(pointerImages.dotInRing);expect(ring).toHaveLength(1);
    expect(+ring[0].r).toBe(ringRadiusPx);expect(+ring[0]['stroke-width']).toBe(ringPx);expect(ring[0].stroke).toBe(POINTER_IMAGE.bright);
    expect(ringRadiusPx+ringPx/2).toBeLessThanOrEqual(sizePx/2);
    expect(ringRadiusPx-ringPx/2).toBeGreaterThan(dotRadiusPx+rimPx);
    expect(ringPx).toBeLessThan(dotRadiusPx);
  });
});

describe('the page\'s pointer: two rules',()=>{
  const QUERY='@media (forced-colors:none){';
  /** The one rule inside the query. */
  const inside=(rules:string)=>rules.slice(QUERY.length,-1);
  const product=inside(pointerRules.product),mark=inside(pointerRules.mark);
  const hot=`${POINTER_IMAGE.hotPx} ${POINTER_IMAGE.hotPx}`;
  /** What the product's rule is laid on, read back from the rule: all before its one brace. */
  const TAKES_THE_DOT=product.slice(0,product.indexOf('{'));
  it('each is one line, inside the query that leaves forced colours alone',()=>{
    for(const rules of [pointerRules.product,pointerRules.mark]){
      expect(rules.startsWith(QUERY)).toBe(true);expect(rules.endsWith('}}')).toBe(true);
      expect(rules).not.toMatch(/[\n\r`]|\$\{/);
      expect(count(rules,'{')).toBe(2);expect(count(rules,'}')).toBe(2);
    }
  });
  it('the product\'s rule: every element but a typed field, the dot in its ring, ending in auto, with !important',()=>{
    expect(product).toBe(`${TAKES_THE_DOT}{cursor:url("${pointerImages.dotInRing}") ${hot},auto!important}`);
  });
  it('a typed field keeps the text bar while its text can be selected: one that is written in, and one that is read only; a disabled one takes the dot',()=>{
    const [most,disabled,...more]=TAKES_THE_DOT.split(',');
    expect(more).toHaveLength(0);
    // Every element, less the field that is written in, less the field marked read only ...
    expect(most).toBe('*:not(:read-write):not([readonly])');
    // ... and the read-only field comes back once it is disabled. A disabled field that is not read only was never left out.
    expect(disabled).toBe('[readonly]:disabled');
    // Nothing newer than a browser that reads `:read-write` reads: no `:is`, no `:where`, no list inside `:not`.
    expect(TAKES_THE_DOT).not.toMatch(/:is\(|:where\(|:not\([^)]*,/);
  });
  it('the mark\'s rule, for the canvas: the dot alone, ending in the hand the canvas has, with !important',()=>{
    expect(POINTER_RING_MARK).toBe('data-pointer-ring');
    expect(mark).toBe(`${pointerSelectors.mark}{cursor:url("${pointerImages.dotAlone}") ${hot},grab!important}`);
    expect(pointerSelectors.mark.startsWith(`[${POINTER_RING_MARK}] canvas`)).toBe(true);
  });
  // THE TWO RINGS (found on the built page of 20be5f9; lead, 12:44 PM MT, 5 December 2026: "The mark's selector built in code
  // from the product's own exclusions, so it outweighs by construction."). Both rules say `!important` and both are on the canvas
  // while the mark stands; the heavier selector wins, whatever the order of the sheets. When the product's rule took its
  // exclusions it grew heavier than the mark's, and the canvas kept the dot in its ring under the scene's ring.
  it('the weigher reads the forms these rules are written in, and throws at any other',()=>{
    expect(weight('*')).toEqual([0,0,0]);expect(weight('canvas')).toEqual([0,0,1]);expect(weight('[a] canvas')).toEqual([0,1,1]);
    expect(weight('a.b#c')).toEqual([1,1,1]);expect(weight(':not(.a)')).toEqual([0,1,0]);expect(weight('a > b + c ~ d')).toEqual([0,0,4]);
    expect(weight('*:not(:read-write):not([readonly])')).toEqual([0,2,0]);expect(weight('[readonly]:disabled')).toEqual([0,2,0]);
    expect(weight('input:not(:read-write)::placeholder')).toEqual([0,1,2]);
    for(const other of [':is(a)',':where(a)',':nth-child(2)','a,b','a{','a||b'])expect(()=>weight(other),other).toThrow();
  });
  it('the two rules are laid on the selectors the code names, each with !important',()=>{
    expect(product.startsWith(pointerSelectors.product+'{')).toBe(true);expect(mark.startsWith(pointerSelectors.mark+'{')).toBe(true);
    for(const rule of [product,mark])expect(rule.endsWith('!important}')).toBe(true);
    expect(pointerSelectors.mark).not.toContain(',');
  });
  it('the mark\'s rule outweighs every part of the product\'s: with the mark standing the canvas has the dot alone',()=>{
    const marked=weight(pointerSelectors.mark);
    for(const part of pointerSelectors.product.split(','))expect(heavier(marked,weight(part)),`${pointerSelectors.mark} against ${part}`).toBe(true);
  });
  it('by construction: the mark\'s selector is the canvas in the marked element with the product\'s own exclusions after it',()=>{
    const [most]=pointerSelectors.product.split(',');
    expect(most.startsWith('*:not(')).toBe(true);
    expect(pointerSelectors.mark).toBe(`[${POINTER_RING_MARK}] canvas${most.slice('*'.length)}`);
  });
  it('they hide no pointer and name no arrow, pen or hand of their own',()=>{
    for(const rules of [pointerRules.product,pointerRules.mark]){
      expect(rules).not.toMatch(/cursor:\s*none/);
      expect(count(rules,'cursor:')).toBe(1);
      expect(rules).not.toMatch(/default|pointer!|crosshair|text!/);
    }
  });
});

describe('the page\'s pointer: the pages carry the rules as they are made',()=>{
  it('the shell\'s inline style carries the product\'s rule once, word for word, and no other page text sets a pointer image',()=>{
    expect(count(page,SHELL_STYLE)).toBe(1);
    expect(count(shellStyle(page),pointerRules.product)).toBe(1);
    expect(count(page,pointerRules.product)).toBe(1);
    expect(count(page,'cursor:url(')).toBe(1);
  });
  it('the /credits/ page\'s style carries the same rule once, word for word, on the one line that writes the page',()=>{
    expect(count(credits,'<style>')).toBe(1);
    expect(count(creditsStyle(credits),pointerRules.product)).toBe(1);
    expect(count(credits,'cursor:')).toBe(1);
    const line=credits.split('\n').filter(l=>l.includes('<style>'));
    expect(line).toHaveLength(1);expect(count(line[0],pointerRules.product)).toBe(1);
    // The tool writes the page from a template: the rule must hold nothing a template would read.
    expect(pointerRules.product).not.toMatch(/[`\\]|\$\{/);
  });
  it('the two pages carry one and the same rule',()=>{
    const cut=(text:string)=>{const from=text.indexOf('@media (forced-colors:none){'),to=text.indexOf('!important}}',from);return from<0||to<0?null:text.slice(from,to+'!important}}'.length);};
    expect(cut(shellStyle(page))).not.toBeNull();
    expect(cut(creditsStyle(credits))).toBe(cut(shellStyle(page)));
  });
  it('the runtime\'s stylesheet carries the mark\'s rule once, word for word, and sets no other pointer',()=>{
    expect(count(sheet,pointerRules.mark)).toBe(1);
    expect(count(sheet,'cursor')).toBe(1);
  });
});
