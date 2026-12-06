// All distances are page pixels. Both directions use the same positions;
// no chapter-change animation, clock, delayed callback or second navbar.
const clear=16,fade=60;
export function openingNavAt(travel:number,height:number){
  if(travel<height+clear/2)return {compact:false,opacity:travel<height?1:0};
  return {compact:true,opacity:Math.max(0,Math.min(1,(travel-height-clear)/fade))};
}

export function bindOpeningNav(root:HTMLElement){
  const nav=root.querySelector<HTMLElement>(':scope > .pb-navbar')!;
  let height=0;
  const travel=()=>-root.getBoundingClientRect().top;
  function paint(){
    const {compact,opacity}=openingNavAt(travel(),height);
    root.toggleAttribute('data-compact-nav',compact);
    if(opacity===1){nav.style.removeProperty('opacity');nav.style.removeProperty('pointer-events');}
    else {nav.style.opacity=String(opacity);if(opacity===0)nav.style.pointerEvents='none';else nav.style.removeProperty('pointer-events');}
  }
  function measure(){
    // Measure the real opening box even on resize from a deep link. Restore
    // its actual scroll state in the same layout pass, before paint.
    root.removeAttribute('data-compact-nav');height=nav.getBoundingClientRect().height;paint();
  }
  const focus=(event:FocusEvent)=>{
    if(!(event.target instanceof HTMLElement)||!event.target.matches(':focus-visible'))return;
    const y=travel(),{compact,opacity}=openingNavAt(y,height);
    if((!compact&&y>0)||(compact&&opacity<1)){
      // On deliberate keyboard entry, expose the SAME link without an opacity
      // override or a focus transfer. This also applies under reduced motion.
      window.scrollTo({top:window.scrollY-y+(compact?height+clear+fade:0),behavior:'instant'});paint();
    }
  };
  measure();window.addEventListener('scroll',paint,{passive:true});window.addEventListener('resize',measure);
  document.fonts?.addEventListener('loadingdone',measure);nav.addEventListener('focusin',focus);
  return ()=>{
    window.removeEventListener('scroll',paint);window.removeEventListener('resize',measure);
    document.fonts?.removeEventListener('loadingdone',measure);nav.removeEventListener('focusin',focus);
    root.removeAttribute('data-compact-nav');nav.style.removeProperty('opacity');nav.style.removeProperty('pointer-events');
  };
}
