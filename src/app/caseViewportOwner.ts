import {resolveRoute,type Route} from './routes';
import {caseCanvasClip,type ClientBox} from './caseCanvasClip';
type Owner={main:HTMLElement;heart:HTMLElement;figure:HTMLElement;route:Extract<Route,{kind:'screen'}>;caseId:string};
export type CaseViewportContext=Readonly<{route:Route;caseId:string;layoutEpoch:number;clip:ClientBox}>;

/** Opt-in at the product root BEFORE mount/next route commit. No environment
 * flag, global service, canvas creation or frame request. After a scene commit:
 *   const canvas=owner.canvas(); if(canvas) observeViewport(canvas,()=>owner.read(canvas))
 * Dispose both subscribers on teardown. A late install waits for a new scene;
 * an address or stamped DOM alone cannot establish ownership of an old frame. */
export function observeCaseViewportOwner(root:HTMLElement){
  const d=root.ownerDocument,w=d.defaultView;
  let owner:Owner|null=null,disposed=false,epoch=0,watched:Element[]=[],last:number[]|null=null;
  let ro:ResizeObserver|null=null,mo:MutationObserver|null=null;
  function invalidate(){if(epoch>=Number.MAX_SAFE_INTEGER){disposed=true;owner=null;}else epoch++;last=null;}
  function wanted(canvas?:HTMLCanvasElement){
    const o=owner;if(disposed||!o||!w||!root.isConnected||d.querySelectorAll('#product').length!==1||d.getElementById('product')!==root)return null;
    const r=resolveRoute(w.location.pathname,w.location.hash);
    if(r.kind!=='screen'||r.screen!==o.route.screen||r.patient!==o.route.patient||!o.main.isConnected||
       root.querySelectorAll('main').length!==1||root.querySelector('main')!==o.main||o.main.dataset.screen!==r.screen.code||
       d.querySelectorAll('#priorbeat-heart').length!==1||d.getElementById('priorbeat-heart')!==o.heart||
       o.main.querySelectorAll('figure[aria-label^="Heart workspace, "]').length!==1||
       o.heart.closest('main')!==o.main||o.heart.closest('figure')!==o.figure||o.heart.parentElement?.parentElement!==o.figure||
       o.heart.dataset.case!==o.caseId||o.heart.dataset.screen!==r.screen.code||o.heart.dataset.heartState!==r.screen.heartState||
       o.heart.dataset.section!==''||o.figure.getAttribute('aria-label')!=='Heart workspace, '+r.screen.heartState)return null;
    const all=o.heart.querySelectorAll('canvas'),el=all[0];
    return all.length===1&&el.parentElement===o.heart&&(!canvas||el===canvas)?el:null;
  }
  function mutations(records:MutationRecord[]){
    if(records.some(m=>watched.includes(m.target as Element)||[...m.removedNodes,...m.addedNodes].some(n=>
      watched.some(a=>n===a||n.contains(a)))))invalidate();
  }
  function scene(e:Event){
    invalidate();owner=null;if(!w||!ro||!mo)return;
    const h=e.target as HTMLElement|null,detail=(e as CustomEvent).detail,r=resolveRoute(w.location.pathname,w.location.hash);
    if(!h||h.id!=='priorbeat-heart'||!root.contains(h)||r.kind!=='screen'||!r.patient||!['FI-4','PL-2'].includes(r.screen.code)||
       detail?.screen!==r.screen.code||detail.case!==r.patient.slug||detail.section!==''||detail.state!==r.screen.heartState)return;
    const main=h.closest<HTMLElement>('main[data-screen]'),figure=h.closest<HTMLElement>('figure');
    if(main&&figure&&main.contains(figure))owner={main,figure,heart:h,route:r,caseId:detail.case};
  }
  function retire(){invalidate();owner=null;}
  // React can batch two same-task visits into one commit (including A→B→A).
  // Retire at ordinary link intent, not just when the final URL differs. If
  // the app cancels a visit without publishing a scene, staying null is safe.
  function linkIntent(e:MouseEvent){
    if(!w||e.defaultPrevented||e.button!==0||e.ctrlKey||e.altKey||e.shiftKey||e.metaKey)return;
    const a=(e.target as Element|null)?.closest?.('a[href]') as HTMLAnchorElement|null;
    if(!a||a.target||a.hasAttribute('download'))return;
    const u=new URL(a.href,w.location.href);if(u.origin===w.location.origin&&resolveRoute(u.pathname,u.hash).kind!=='unknown')retire();
  }
  if(w&&typeof w.ResizeObserver==='function'&&typeof w.MutationObserver==='function'){
    ro=new w.ResizeObserver(invalidate);mo=new w.MutationObserver(mutations);
    mo.observe(d.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['class','style','width','height','hidden','inert','aria-hidden','id','data-screen','data-section','data-case','data-heart-state','data-guided','open']});
    // Product writes scene data before dispatch. Capture before the visitor's
    // target listener, which can synchronously draw for the committed route.
    root.addEventListener('priorbeat:scene',scene,true);root.addEventListener('click',linkIntent,true);d.addEventListener('scroll',invalidate,true);w.addEventListener('scroll',invalidate);
    w.addEventListener('resize',invalidate);w.addEventListener('popstate',retire,true);w.addEventListener('pagehide',retire);
    w.visualViewport?.addEventListener('resize',invalidate);w.visualViewport?.addEventListener('scroll',invalidate);
  }
  function read(canvas:HTMLCanvasElement):CaseViewportContext|null{
    try{
      if(mo)mutations(mo.takeRecords());
      if(!wanted(canvas)){invalidate();return null;}
      const current=owner,before=epoch,layout=caseCanvasClip(canvas);
      if(mo)mutations(mo.takeRecords());
      if(!layout||current!==owner||epoch!==before||!wanted(canvas)){invalidate();return null;}
      if(watched.length!==layout.chain.length||watched.some((n,i)=>n!==layout.chain[i])){
        ro!.disconnect();watched=layout.chain;watched.forEach(n=>ro!.observe(n));invalidate();
      }
      const m=layout.metrics;if(!last||last.length!==m.length||last.some((n,i)=>n!==m[i])){invalidate();last=m;}
      return owner&&!disposed?{route:owner.route,caseId:owner.caseId,layoutEpoch:epoch,clip:layout.clip}:null;
    }catch{invalidate();return null;}
  }
  return {canvas:()=>wanted(),read,dispose(){disposed=true;owner=null;watched=[];last=null;ro?.disconnect();mo?.disconnect();
    root.removeEventListener('priorbeat:scene',scene,true);root.removeEventListener('click',linkIntent,true);d.removeEventListener('scroll',invalidate,true);w?.removeEventListener('scroll',invalidate);
    w?.removeEventListener('resize',invalidate);w?.removeEventListener('popstate',retire,true);w?.removeEventListener('pagehide',retire);
    w?.visualViewport?.removeEventListener('resize',invalidate);w?.visualViewport?.removeEventListener('scroll',invalidate);}};
}
