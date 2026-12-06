import {config} from './routes';
import {reducedMotion} from '../core/reduced-motion';
import {freeTip,type Rect} from './tipClearance';
import css from './controlTips.module.css';

const row=config.motion.interactions.find(r=>r.n===34)!;
const ease='cubic-bezier('+config.motion.tokens['E-out'].values.join(',')+')';
const guideExit='aside[aria-label="Guided case"] button[aria-label="Exit guided case"]';
const caseArrows='main[data-screen="IN-2"] button:is([aria-label="Previous cases"],[aria-label="Next cases"])';
const icons=[':is(header[data-phone-head],header[data-room],[data-beat-line]) :is(button,a)[aria-label]',caseArrows,guideExit].join(',');
export function iconName(el:Element|null){
  if(!el)return null;
  const words=el.textContent?.trim();
  return !words||(words==='×'&&el.matches(guideExit))?el.getAttribute('aria-label')?.trim()||null:null;
}
type Box={left:number;right:number;top:number;bottom:number};
export function tipPosition(anchor:Box,width:number,height:number,viewWidth:number,viewHeight:number){
  const left=Math.max(0,Math.min((anchor.left+anchor.right-width)/2,viewWidth-width));
  const top=anchor.bottom+height<=viewHeight?anchor.bottom:Math.max(0,anchor.top-height);
  return {left,top};
}

export function tipFigures(product:HTMLElement){
    const boxes:Rect[]=[];
    for(const bar of product.querySelectorAll('[data-beat-line],section[aria-label="Wave playback study"]')){
      // Measure glyph ranges: the live time is aligned inside a full-width
      // wrapper. Treating its wrapper as the figure would block the whole bar.
      const walk=product.ownerDocument.createTreeWalker(bar,NodeFilter.SHOW_TEXT),range=product.ownerDocument.createRange();
      for(let node=walk.nextNode();node;node=walk.nextNode()){
        if(!/\d/.test(node.textContent||''))continue;
        const el=node.parentElement;if(!el||el.closest('select,svg')||el.checkVisibility?.({visibilityProperty:true,opacityProperty:true})===false)continue;
        range.selectNodeContents(node);for(const box of range.getClientRects())if(box.width&&box.height)boxes.push(box);
      }
      for(const select of bar.querySelectorAll('select'))if(select.checkVisibility?.()!==false)boxes.push(select.getBoundingClientRect());
    }
    return boxes;
}

// Pointer/focus input belongs to the current workspace. Escape also works
// before any control has focus; all listeners leave with the screen. The bubble repeats an existing accessible
// name visually; no description or second name is added to the control.
function bind(product:HTMLElement){
  let tip:HTMLDivElement|null=null,owner:HTMLElement|null=null,over:HTMLElement|null=null,focused:HTMLElement|null=null;
  let showTimer:number|undefined,hideTimer:number|undefined,suppressed:HTMLElement|null=null;
  const abort=new AbortController(),options={signal:abort.signal};
  const anchor=(t:EventTarget|null)=>t instanceof Element?t.closest<HTMLElement>(icons):null;
  let raf=0;
  function layout(){
    if(!tip||!owner)return;
    if(!owner.isConnected){clear();return}
    const name=iconName(owner);if(!name){clear();return}
    if(tip.textContent!==name)tip.textContent=name;
    const box=tip.getBoundingClientRect(),s=getComputedStyle(tip),v=window.visualViewport;
    const safe=(side:string)=>parseFloat(s.getPropertyValue('--tip-safe-'+side))||0;
    const x=v?.offsetLeft??0,y=v?.offsetTop??0;
    const inset={left:x+safe('left'),top:y+safe('top'),right:x+(v?.width??document.documentElement.clientWidth)-safe('right'),
      bottom:y+(v?.height??window.innerHeight)-safe('bottom')};
    const at=freeTip(owner.getBoundingClientRect(),box.width,box.height,inset,tipFigures(product),reducedMotion()?0:row.values.risePx!);
    tip.style.visibility=at?'':'hidden';
    if(at){tip.style.left=at.left+'px';tip.style.top=at.top+'px'}
  }
  // Only while a tip is present: the playback clock, the moving time text,
  // a wing transform or a sheet slide may change position without resizing.
  function follow(){raf=0;layout();if(tip)raf=requestAnimationFrame(follow)}
  const size=new ResizeObserver(layout),rename=new MutationObserver(layout);
  function clear(){
    cancelAnimationFrame(raf);raf=0;
    window.clearTimeout(showTimer);window.clearTimeout(hideTimer);size.disconnect();rename.disconnect();
    tip?.remove();tip=null;owner=null;
  }
  function hide(){
    window.clearTimeout(showTimer);window.clearTimeout(hideTimer);
    if(tip){tip.dataset.open='false';hideTimer=window.setTimeout(clear,reducedMotion()?config.motion.reduced.fadeMs:row.ms.out)}
  }
  function show(el:HTMLElement,byKey:boolean){
    if(el===suppressed)return;
    window.clearTimeout(showTimer);window.clearTimeout(hideTimer);
    const name=iconName(el);if(!name){hide();return}
    const reveal=()=>{
      if(!el.isConnected||!product.contains(el))return;
      if(!tip){
        tip=document.createElement('div');tip.className=css.tip;tip.setAttribute('role','tooltip');
        tip.setAttribute('aria-hidden','true');tip.dataset.open='false';
        tip.style.setProperty('--tip-in',row.ms.in+'ms');tip.style.setProperty('--tip-out',row.ms.out+'ms');
        tip.style.setProperty('--tip-rise',row.values.risePx+'px');tip.style.setProperty('--tip-ease',ease);
        tip.style.setProperty('--tip-reduced',config.motion.reduced.fadeMs+'ms');product.appendChild(tip);
      }
      owner=el;rename.disconnect();rename.observe(el,{attributes:true,attributeFilter:['aria-label']});
      size.disconnect();size.observe(product);size.observe(el);layout();
      if(tip){getComputedStyle(tip).opacity;tip.dataset.open='true';if(!raf)raf=requestAnimationFrame(follow)}
    };
    if(byKey||tip)reveal();else showTimer=window.setTimeout(reveal,row.ms.dwell);
  }
  function fallback(){if(focused&&focused!==suppressed)show(focused,true);else hide()}
  product.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch'||tip?.contains(e.target as Node))return;
    const el=anchor(e.target);if(!el||el===over)return;
    over=el;show(el,false);
  },options);
  product.addEventListener('pointerout',e=>{
    if(e.pointerType==='touch')return;
    const to=e.relatedTarget;
    if(tip&&to instanceof Node&&tip.contains(to))return;
    if(over&&to instanceof Node&&over.contains(to))return;
    if(suppressed===over)suppressed=null;
    over=null;fallback();
  },options);
  product.addEventListener('focusin',e=>{
    const el=anchor(e.target);focused=el&&el.matches(':focus-visible')?el:null;
    if(focused)show(focused,true);
  },options);
  product.addEventListener('focusout',()=>{focused=null;suppressed=null;if(over)show(over,false);else hide()},options);
  product.ownerDocument.addEventListener('keydown',e=>{if(e.key==='Escape'&&(owner||over||focused)){
    suppressed=owner??focused??over;clear();
  }},options);
  product.addEventListener('scroll',layout,{capture:true,signal:abort.signal});
  product.ownerDocument.defaultView?.addEventListener('resize',layout,options);
  product.ownerDocument.defaultView?.addEventListener('scroll',layout,options);
  return ()=>{abort.abort();clear()};
}

// Observe only the direct mount/surface child lists, not the living heart or
// its text frames. On a site route there are no input listeners or bubble.
export function watchControlTips(mount:HTMLElement){
  let screen:Element|null=null,unbind:(()=>void)|undefined;
  const tree=new MutationObserver(sync);
  function sync(){
    tree.disconnect();tree.observe(mount,{childList:true});
    const product=mount.firstElementChild as HTMLElement|null,surface=product?.firstElementChild;
    if(product)tree.observe(product,{childList:true});
    if(surface)tree.observe(surface,{childList:true});
    const next=surface?.querySelector('main[data-screen]')??null;
    if(next!==screen){unbind?.();screen=next;unbind=next&&product?bind(product):undefined}
  }
  sync();return ()=>{tree.disconnect();unbind?.()};
}
const mount=typeof document==='undefined'?null:document.getElementById?.('product');
if(mount&&typeof MutationObserver!=='undefined'){
  const stop=watchControlTips(mount);if(import.meta.hot)import.meta.hot.dispose(stop);
}
