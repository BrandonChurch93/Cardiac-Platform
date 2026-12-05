// The page over the canvas: which pixels of the page's picture show a box of the page and not the scene.
//
// The truth instrument (scar-truth.mjs) judges the heart by the page's picture. A label, a line, a panel
// laid over the canvas is in that picture too. This file finds the places such boxes paint, so that the
// instrument can count the pixels under them apart and say how much of a layer it could not see.
//
//   readPage       runs inside the page (page.evaluate(readPage,{within})). It reads, and changes nothing:
//                  every element that is not the heart's canvas nor one of the canvas's own parents, can be
//                  seen, and lies in or near `within` ([left,top,right,bottom], CSS pixels of the window).
//                  It gives one record an element, with what it could paint.
//   paintedShapes  says, from those records, what does paint: its shapes.
//   coverOf        says which pixels are under a shape: by the pixel's own centre, with one pixel of grace.
//
// What counts as painting: words (each line of them), a ground (a background colour that is not fully
// see-through), a background image, a border, an outline, a shadow, a blur of what is behind, a picture or
// a form field, a part made with ::before or ::after, a line's stroke, a filled shape.
// What does not: a box with none of these; a box that is fully see-through or hidden.
//
// What it does not work out, so it errs towards "under a box":
//   - whether a box is in front of the canvas or behind it: every box that paints is counted as over it;
//   - what a parent cuts off (overflow): a box is counted whole;
//   - where a ::before or ::after part lies: the element's own box is taken for it;
//   - a filter's reach (a drop shadow made by `filter`), a mask, a clip path, a mix with what is behind.

/** How far a shadow reaches beyond its box, in pixels, from the page's computed `box-shadow` or `text-shadow`. */
export function shadowReach(text){
  if(!text||text==='none')return 0;
  let most=0;
  for(const one of text.split(/,(?![^(]*\))/)){
    if(/\binset\b/.test(one))continue;
    const [x=0,y=0,blur=0,spread=0]=[...one.replace(/\([^)]*\)/g,'').matchAll(/(-?[\d.]+)px/g)].map(m=>Number(m[1]));
    most=Math.max(most,Math.max(Math.abs(x),Math.abs(y))+blur+spread);
  }
  return most;
}

const grown=([l,t,r,b],by)=>[l-by,t-by,r+by,b+by],sized=([l,t,r,b])=>r>l&&b>t;
/** The four strips of a ring: between `outer` and the box that lies `widths` ([top,right,bottom,left]) inside it. */
const strips=([l,t,r,b],[wt,wr,wb,wl])=>[[l,t,r,t+wt],[r-wr,t,r,b],[l,b-wb,r,b],[l,t,l+wl,b]];

/**
 * What paints, from `readPage`'s records. A shape is {name,kind,rect:[left,top,right,bottom]} or, for a
 * line's stroke, {name,kind:'line',points,half}: the points along it, a pixel apart at most, and half its width.
 */
export function paintedShapes(records){
  const out=[];
  for(const e of records){
    if(!(e.opacity>0))continue;
    if(e.line){out.push({name:e.name,kind:'line',points:e.line.points,half:e.line.half});continue;}
    if(e.fill){if(sized(e.rect))out.push({name:e.name,kind:'shape',rect:grown(e.rect,e.stroke??0)});continue;}
    const shadow=shadowReach(e.boxShadow),whole=e.ground>0?'ground':e.image?'image':e.behind?'blur behind':e.replaced?'graphic':e.pseudo?'before or after':null;
    if(sized(e.rect)){
      if(whole)out.push({name:e.name,kind:whole,rect:grown(e.rect,Math.max(shadow,e.outline??0))});
      else{
        if(shadow>0)out.push({name:e.name,kind:'shadow',rect:grown(e.rect,shadow)});
        if(e.border?.some(w=>w>0))for(const [i,rect] of strips(e.rect,e.border).entries())if(e.border[i]>0)out.push({name:e.name,kind:'border',rect});
        if(e.outline>0)for(const rect of strips(grown(e.rect,e.outline),[e.outline,e.outline,e.outline,e.outline]))out.push({name:e.name,kind:'outline',rect});
      }
    }
    const reach=shadowReach(e.textShadow);
    for(const rect of e.texts??[])if(sized(rect))out.push({name:e.name,kind:'words',rect:grown(rect,reach)});
  }
  return out;
}

/**
 * Which pixels of a width by height picture are under a shape: a pixel is under a box when its own centre
 * lies in the box grown by `grace` pixels (one, as the instrument's other rules: the picture's edges are
 * an average about a pixel wide). `at(k)` is the number of the first shape over pixel k, counted from 1,
 * or 0. `by[i]` is how many pixels shape i covers; `pixels` how many are under any.
 */
export function coverOf(shapes,width,height,{grace=1}={}){
  const index=new Uint16Array(width*height),last=new Uint16Array(width*height),by=new Array(shapes.length).fill(0);
  let pixels=0;
  const fill=(i,[l,t,r,b])=>{
    const xa=Math.max(0,Math.ceil(l-grace-.5)),xb=Math.min(width-1,Math.floor(r+grace-.5)),ya=Math.max(0,Math.ceil(t-grace-.5)),yb=Math.min(height-1,Math.floor(b+grace-.5));
    for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){const k=y*width+x;
      if(last[k]!==i+1){last[k]=i+1;by[i]++;}
      if(!index[k]){index[k]=i+1;pixels++;}}
  };
  shapes.forEach((s,i)=>{
    if(s.kind==='line')for(const [x,y] of s.points)fill(i,[x-s.half,y-s.half,x+s.half,y+s.half]);
    else fill(i,s.rect);
  });
  return {index,at:k=>index[k],pixels,by};
}

/**
 * Runs inside the page; reads only. One record for every element that can be seen, is not the heart's canvas
 * nor one of its parents, and lies in or near `within`:
 *   name (tag, #id or .class, and its own words), tag, rect [left,top,right,bottom], opacity (its own times
 *   every parent's), texts (the boxes of its own lines of words), ground (how solid its background colour is,
 *   0 to 1), image, border ([top,right,bottom,left] widths that paint), outline (its reach), boxShadow,
 *   textShadow (as computed), behind (it blurs what is behind it), replaced (a picture or a form field),
 *   pseudo (it has a ::before or ::after part), and for a drawn shape: line ({points,half}: its stroke, when
 *   it has no fill), or fill with stroke (half the stroke's width).
 *   own: what the element carries by which the page names it ({tag,id,classes,attrs}: its id, every class, and
 *   the attributes data-*, aria-label, aria-labelledby, role, title, name, each value cut at 60 letters);
 *   from: the same for the nearest ancestor that carries any of these, with `above` (1: its parent), or null
 *   when none does, up to the top of the page. Nothing is worked out from them here.
 * It must stand alone: the browser is given its text, so it can name nothing outside itself.
 */
export function readPage({within,canvas:selector='#priorbeat-heart canvas',reach=64}={}){
  const canvas=document.querySelector(selector)||document.querySelector('canvas'),parents=new Set();
  for(let e=canvas;e;e=e.parentElement)parents.add(e);
  const [x0,y0,x1,y1]=within??[0,0,innerWidth,innerHeight];
  const near=r=>r.right>=x0-reach&&r.left<=x1+reach&&r.bottom>=y0-reach&&r.top<=y1+reach;
  const box=r=>[r.left,r.top,r.right,r.bottom];
  const solid=c=>{
    if(!c||c==='transparent')return 0;
    const m=/^rgba?\(([^)]+)\)$/.exec(c);
    if(m){const p=m[1].split(/[\s,\/]+/).filter(Boolean);return p.length>3?(p[3].endsWith('%')?parseFloat(p[3])/100:Number(p[3])):1;}
    const a=/\/\s*([\d.]+%?)\s*\)$/.exec(c);return a?(a[1].endsWith('%')?parseFloat(a[1])/100:Number(a[1])):1;
  };
  const seen=new Map(),opacity=e=>{if(!e)return 1;let o=seen.get(e);if(o===undefined){o=Number(getComputedStyle(e).opacity)*opacity(e.parentElement);seen.set(e,o);}return o;};
  const hasPart=(e,which)=>{const c=getComputedStyle(e,which).content;return !!c&&c!=='none'&&c!=='normal';};
  const carried=e=>{const attrs={};
    for(const a of e.attributes)if(a.name.startsWith('data-')||['aria-label','aria-labelledby','role','title','name'].includes(a.name))attrs[a.name]=a.value.slice(0,60);
    return {tag:e.tagName.toLowerCase(),id:e.id||'',classes:(typeof e.className==='string'?e.className:e.className?.baseVal??'').trim().split(/\s+/).filter(Boolean),attrs};};
  const fromOf=e=>{let above=1;for(let p=e.parentElement;p;p=p.parentElement,above++){const c=carried(p);if(c.id||c.classes.length||Object.keys(c.attrs).length)return {...c,above};}return null;};
  const out=[];
  for(const e of document.querySelectorAll('body *')){
    if(parents.has(e))continue;
    const tag=e.tagName.toLowerCase();
    if(['script','style','template','noscript','link','meta'].includes(tag))continue;
    if(e.checkVisibility?!e.checkVisibility():e.getClientRects().length===0)continue;
    const r=e.getBoundingClientRect();if(!near(r))continue;
    const cs=getComputedStyle(e);if(cs.visibility!=='visible')continue;
    const o=opacity(e);if(!(o>0))continue;
    const words=[...e.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).map(n=>n.textContent.trim().replace(/\s+/g,' ')).join(' ');
    const cls=typeof e.className==='string'?e.className:e.className?.baseVal??'';
    const rec={name:tag+(e.id?'#'+e.id:cls.trim()?'.'+cls.trim().split(/\s+/)[0]:'')+(words?' "'+words.slice(0,40)+'"':''),tag,rect:box(r),opacity:o,texts:[],ground:0,image:false,
      border:[0,0,0,0],outline:0,boxShadow:'none',textShadow:'none',behind:false,replaced:false,pseudo:false,line:null,fill:false,stroke:0,own:carried(e),from:fromOf(e)};
    const drawn=typeof SVGElement!=='undefined'&&e instanceof SVGElement&&e.ownerSVGElement;
    if(drawn){
      if(e.closest('defs,clipPath,mask,symbol,pattern,marker'))continue;
      if(typeof SVGGeometryElement!=='undefined'&&e instanceof SVGGeometryElement){
        const sw=parseFloat(cs.strokeWidth)||0,strokes=cs.stroke!=='none'&&sw>0&&solid(cs.stroke)>0&&Number(cs.strokeOpacity)>0;
        const fills=tag!=='line'&&cs.fill!=='none'&&solid(cs.fill)>0&&Number(cs.fillOpacity)>0;
        const m=e.getScreenCTM(),size=m?Math.sqrt(Math.abs(m.a*m.d-m.b*m.c)):1,half=strokes?sw*(cs.vectorEffect==='non-scaling-stroke'?1:size)/2:0;
        if(fills){rec.fill=true;rec.stroke=half;}
        else if(strokes&&m){
          const length=e.getTotalLength(),n=Math.min(20000,Math.max(1,Math.ceil(length*size))),points=[];
          for(let i=0;i<=n;i++){const p=e.getPointAtLength(length*i/n);points.push([m.a*p.x+m.c*p.y+m.e,m.b*p.x+m.d*p.y+m.f]);}
          rec.line={points,half};
        }else continue;
      }else if(['text','image','use'].includes(tag))rec.replaced=true;
      else continue;
    }else{
      rec.ground=solid(cs.backgroundColor);rec.image=cs.backgroundImage!=='none';
      rec.border=['Top','Right','Bottom','Left'].map(s=>{const w=parseFloat(cs['border'+s+'Width'])||0;return w>0&&!['none','hidden'].includes(cs['border'+s+'Style'])&&solid(cs['border'+s+'Color'])>0?w:0;});
      rec.outline=cs.outlineStyle!=='none'&&parseFloat(cs.outlineWidth)>0&&solid(cs.outlineColor)>0?parseFloat(cs.outlineWidth)+Math.max(0,parseFloat(cs.outlineOffset)||0):0;
      rec.boxShadow=cs.boxShadow;rec.textShadow=cs.textShadow;
      rec.behind=!!(cs.backdropFilter&&cs.backdropFilter!=='none');
      rec.replaced=['img','video','canvas','iframe','object','embed','input','textarea','select','progress','meter'].includes(tag);
      rec.pseudo=hasPart(e,'::before')||hasPart(e,'::after');
      if(words&&solid(cs.color)>0)for(const n of e.childNodes){
        if(n.nodeType!==3||!n.textContent.trim())continue;
        const range=document.createRange();range.selectNodeContents(n);
        for(const t of range.getClientRects())if(t.width>0&&t.height>0)rec.texts.push(box(t));
      }
    }
    out.push(rec);
  }
  return out;
}
