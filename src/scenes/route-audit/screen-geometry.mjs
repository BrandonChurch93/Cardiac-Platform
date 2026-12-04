// Runs against the real DOM immediately before its compositor screenshot. Only
// actual viewport text fragments enter overlap tests; a scroller's hidden content
// and parent/child container boxes are not considered visual overlaps.
export function geometry({target,brand,chip,siteChip}) {
  const q=(s)=>document.querySelector(s), heart=q('#priorbeat-heart'), canvas=heart?.querySelector('canvas'), faults=[];
  const clip=(a,b)=>({left:Math.max(a.left,b.left),top:Math.max(a.top,b.top),right:Math.min(a.right,b.right),bottom:Math.min(a.bottom,b.bottom)});
  const viewport={left:0,top:0,right:innerWidth,bottom:innerHeight};
  const clampBox=(el,r)=>{
    r=clip(r,viewport);
    for(let p=el;p;p=p.parentElement){const s=getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0')return null;
      if(/auto|scroll|hidden|clip/.test(s.overflowX+' '+s.overflowY))r=clip(r,p.getBoundingClientRect());}
    return r.right-r.left>1&&r.bottom-r.top>1?r:null;
  };
  const rawBox=(el)=>el&&clampBox(el,el.getBoundingClientRect());
  const heading=q(target.kind==='site'?'[data-section="'+target.code+'"] [id="title-'+target.code+'"]':'[data-screen="'+target.code+'"] h1');
  const headingText=heading?.textContent.trim(), exp=target.kind==='site'?target.name:target.name.split(': ').at(-1);
  if(headingText?.toLowerCase()!==exp.toLowerCase()||!rawBox(heading))faults.push('Missing, offscreen or incorrect visible title');
  if(document.title!==target.name+' | '+brand)faults.push('Document title: '+document.title);
  // Only the active product shell owns this indicator. Its app context bar
  // precedes main; its site badge follows the page header, outside chapters.
  const site=target.kind==='site', roots=document.querySelectorAll('#product main[data-screen], #product main[data-active-section]');
  const root=roots.length===1&&roots[0].getAttribute(site?'data-active-section':'data-screen')===target.code?roots[0]:null;
  const slot=site?root?.querySelector(':scope > header > nav[aria-label="Page chapters"]')?.parentElement.nextElementSibling:
    root?.previousElementSibling;
  const owned=slot?.matches('div')&&(site||slot.previousElementSibling?.matches('header:has(> nav[aria-label="Case stages"])'));
  const opening=site&&target.code==='S-1', selector=opening?':scope > details[data-native-demo] > summary:first-child':':scope > button[aria-haspopup="dialog"]';
  const found=owned?slot.querySelectorAll(selector):[], candidate=found.length===1?found[0]:null;
  const exposed=el=>!el.closest('[hidden],[inert],[aria-hidden="true"]')&&rawBox(el);
  let badge=null;
  if(candidate&&exposed(candidate)){
    if(opening){
      // Short and light labels coexist in the DOM. Only the displayed branch
      // may satisfy the check; hidden textContent cannot rescue a bad label.
      const labels=[...candidate.querySelectorAll(':scope > span')].filter(exposed);
      const expected=document.documentElement.hasAttribute('data-opening-light')?siteChip:chip;
      if(labels.length===1&&!labels[0].childElementCount&&labels[0].textContent.trim()===expected)badge=candidate;
    }else if([...candidate.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim()===chip)badge=candidate;
  }
  const cb=rawBox(badge);if(!cb)faults.push('Demo data chip is not visible');
  else{const e=document.elementFromPoint((cb.left+cb.right)/2,(cb.top+cb.bottom)/2);if(!badge.contains(e))faults.push('Demo data chip is occluded');}
  if(document.documentElement.scrollWidth>innerWidth+1)faults.push('Document horizontal overflow '+(document.documentElement.scrollWidth-innerWidth));
  if(heart?.dataset.heartState!==target.state)faults.push('Scene state mismatch: '+heart?.dataset.heartState);
  if((target.kind==='site'?heart?.dataset.section:heart?.dataset.screen)!==target.code)faults.push('Scene does not correspond to current route');
  const canvasBox=rawBox(canvas);
  if(!canvasBox||!canvas.width||!canvas.height)faults.push('Missing visible nonzero canvas');
  if(heart?.dataset.heartReady!=='true'||heart?.dataset.fixture!=='phase-1-atlas-heart'||!(Number(heart?.dataset.triangles)>0))faults.push('Atlas GPU ready/fixture/triangle proof missing');
  const candidates=[],walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),range=document.createRange();let n;
  while(n=walker.nextNode()){
    const el=n.parentElement,text=n.textContent.trim();if(!text||!el||el.closest('script,style,svg,[hidden],dialog:not([open])'))continue;
    // Closed disclosure bodies can retain nonzero Range boxes without painting.
    // Its visible summary passes this check. Open disclosure text stays eligible.
    if(el.closest('details:not([open])')&&el.checkVisibility?.()===false)continue;
    const elemRect=el.getBoundingClientRect();if(elemRect.bottom<0||elemRect.top>innerHeight||elemRect.right<0||elemRect.left>innerWidth)continue;
    range.selectNodeContents(n);
    for(const rr of range.getClientRects()){const box=clampBox(el,rr);if(box)candidates.push({box,text:text.slice(0,55),el});}
  }
  const collisions=[];
  for(let i=0;i<candidates.length;i++)for(let j=i+1;j<candidates.length;j++){
    const a=candidates[i],b=candidates[j];if(a.el===b.el)continue;const r=clip(a.box,b.box),w=r.right-r.left,h=r.bottom-r.top;
    if(w>3&&h>Math.min(a.box.bottom-a.box.top,b.box.bottom-b.box.top)*.5&&w*h>25)collisions.push([a.text,b.text]);
  }
  if(collisions.length)faults.push('Overlapping visible text: '+JSON.stringify(collisions.slice(0,6)));
  return {faults,heading:headingText,documentTitle:document.title,chip:!!cb,chipPx:cb?[cb.right-cb.left,cb.bottom-cb.top]:null,
    textFragments:candidates.length,collisions:collisions.length,canvasBox,atlas:{...heart?.dataset},canvasPixels:canvas?[canvas.width,canvas.height]:null};
}
