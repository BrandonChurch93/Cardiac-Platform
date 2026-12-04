// S-1 only. Addendum 001 item 15: "The Demo data chip is readable at phone size
// in every interface shot, including the film." The first section shows the
// notice as details > summary (OpeningNotice in src/site/Story.tsx), not as the
// top-line button. Every other screen keeps the button test in screens.mjs.
// CPU controls: opening-notice.test.mjs. No browser is started from this file.
export const noticeSelector='details[data-native-demo] > summary';
export const noticeFault='Demo data chip is not visible';
const buttonFaults=[noticeFault,'Demo data chip is occluded'];
// Same source the product reads: word('demo-data-site') in src/app/routes.ts.
export const noticeWording=cfg=>cfg.cases.wording.find(w=>w.id==='demo-data-site').text;

// Runs inside the page (page.evaluate): self-contained, no imports or closures.
export function readOpeningNotice({selector,wording,minHeight=44}){
  const found=[...document.querySelectorAll(selector)],miss=reason=>({ok:false,count:found.length,reason});
  if(found.length!==1)return miss(found.length?'more than one notice':'no notice');
  const el=found[0],hidden=s=>s.display==='none'||s.visibility!=='visible';
  // Wording a reader gets: text nodes whose chain, the notice included, is displayed
  // and visible. A notice hidden by itself therefore reads as empty and misses.
  const shown=n=>n.nodeType===3?n.textContent:n.nodeType!==1||hidden(getComputedStyle(n))?'':[...n.childNodes].map(shown).join('');
  const text=shown(el).trim(),b=el.getBoundingClientRect(),box=[b.left,b.top,b.right,b.bottom],px=[b.right-b.left,b.bottom-b.top];
  const out=reason=>({ok:!reason,count:1,text,box,px,...(reason?{reason}:{})});
  if(text!==wording)return out('wording differs');
  if(el.checkVisibility?.({checkOpacity:true,checkVisibilityCSS:true})===false)return out('not displayed');
  for(let p=el;p;p=p.parentElement){
    const s=getComputedStyle(p);
    if(s.display==='none'||Number(s.opacity)!==1)return out('not displayed');
    if((s.clipPath??'none')!=='none')return out('clipped');
    if(p!==el&&/auto|scroll|hidden|clip/.test(s.overflowX+' '+s.overflowY)){
      const c=p.getBoundingClientRect();if(b.left<c.left||b.top<c.top||b.right>c.right||b.bottom>c.bottom)return out('clipped');
    }
  }
  if(!(px[0]>0)||b.left<0||b.top<0||b.right>innerWidth||b.bottom>innerHeight)return out('outside the viewport');
  if(!(px[1]>=minHeight))return out('under '+minHeight+' px high');
  if(!el.contains(document.elementFromPoint((b.left+b.right)/2,(b.top+b.bottom)/2)))return out('covered at its centre');
  return out();
}

// Node side. S-1: the notice result replaces the button result, one message for
// any miss. Every other screen: the button faults pass through untouched.
export function settleChip(code,faults,notice){
  if(code!=='S-1')return faults;
  const at=faults.findIndex(f=>buttonFaults.includes(f)),rest=faults.filter(f=>!buttonFaults.includes(f));
  if(notice?.ok!==true)rest.splice(at<0?rest.length:at,0,noticeFault);
  return rest;
}
