import React from 'react';
import {config,sections,sectionPath,screenPath,byCode,demo,word,type Section} from '../app/routes';
import {fill,record as readRecord} from '../copy/record';
import {RecordPane} from '../app/Workspace';
import {PlanExhibit} from './PlanExhibit';
import {FlowScoreFallback} from './chapter-painters/FlowScoreFallback';
import {CaseContext} from '../app/SessionPanels';
import {approvedPlan} from '../app/caseSession';
import {Arrow,DemoChip,Mark,Stage} from '../ui/chrome';
import css from '../ui/room.module.css';
import storyFrame from './story-frame.css?inline';
import {bindOpeningNav} from './opening-nav';
import {arrange,fixed,marker} from '../app/panelLayout';
import {useBand} from '../app/useBand';
import {reducedMotion,watchReducedMotion} from '../core/reduced-motion';
import {DRAWN,askForPicture} from '../core/drawn-time';

type Props={active:Section,slot:(el:HTMLElement|null)=>void,open:(invoker:HTMLButtonElement)=>void,play:()=>void,nativeOpening?:boolean};
const labels=['Introduction','Acquisition','Structure','Rhythm','Flow','Planning','Case record','Handoff'];
const links=['IN-2','TW-1','FI-9','FI-4','FI-7','PL-2','HO-2','IN-2'];
const caseSites=['s7-slices','s7-points','s7-loops','s7-lines','s7-after'] as const;
// Keep the signed-out and hydrated heading identical. Group at the space
// nearest the middle; CSS sizes the column from the wider actual text run.
function OpeningPhrases({title}:{title:string}){
  const spaces=Array.from(title.matchAll(/ /g),m=>m.index!);
  if(!spaces.length)return <span>{title}</span>;
  const mid=title.length/2,at=spaces.reduce((a,b)=>Math.abs(a-mid)<=Math.abs(b-mid)?a:b);
  return <><span>{title.slice(0,at)}</span>{' '}<span>{title.slice(at+1)}</span></>;
}
function CaseLeaders(){
  return <svg className="pb-case-leaders" aria-hidden="true" focusable="false">{caseSites.map(id=>
    <g key={id} data-case-site={id}><path/><circle r="3.2"/></g>)}</svg>;
}
type Point=[number,number];
type CasePicture={atHome:boolean;anchors:{id:string;screen:Point|null;facing:boolean;visibleThroughBeat:boolean}[]};
type TypeBox={left:number;right:number;top:number;bottom:number};
// Straight is the default. At the parked eye both type banks are on the
// same side of the organ. A small visibility graph of type-box corners
// lets a blocked hairline pass the words without drawing across them.
function typePaths(boxes:TypeBox[],top:number,bottom:number,width:number){
  const corners:Point[]=boxes.flatMap(r=>[[r.left,r.top],[r.right,r.top],[r.left,r.bottom],[r.right,r.bottom]] as Point[])
    .filter(([x,y])=>x>=0&&x<=width&&y>=top&&y<=bottom);
  const clear=([x,y]:Point,[u,v]:Point)=>!boxes.some(r=>{
    let lo=0,hi=1;
    for(const [start,d,min,max] of [[x,u-x,r.left+.01,r.right-.01],[y,v-y,r.top+.01,r.bottom-.01]]){
      if(Math.abs(d)<1e-8){if(start<min||start>max)return false;continue;}
      const a=(min-start)/d,b=(max-start)/d;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(lo>=hi)return false;
    }return true;
  });
  const length=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  // Build the static graph lazily: most pictures need only a straight line.
  let edges:number[][]|undefined;
  const routes=new Map<string,{cost:number[];prev:number[]}>();
  const join=(s:Point,p:Point):Point[]|null=>{
    if(clear(s,p))return [s,p];if(!edges)edges=corners.map((a,i)=>corners.map((b,j)=>i!==j&&clear(a,b)?length(a,b):Infinity));
    const key=s.join(',');let tree=routes.get(key);
    if(!tree){
      const cost=corners.map(c=>clear(s,c)?length(s,c):Infinity),prev=corners.map(()=>-1),done=new Set<number>();
      for(;;){let at=-1,best=Infinity;for(let i=0;i<cost.length;i++)if(!done.has(i)&&cost[i]<best){best=cost[i];at=i;}
        if(at<0)break;done.add(at);
        edges[at].forEach((n,i)=>{if(best+n<cost[i]){cost[i]=best+n;prev[i]=at;}});
      }tree={cost,prev};routes.set(key,tree);
    }
    let at=-1,best=Infinity;corners.forEach((c,i)=>{const n=tree.cost[i]+length(c,p);if(n<best&&clear(c,p)){best=n;at=i;}});
    if(at<0)return null;
    const path=[p];while(at>=0){path.unshift(corners[at]);at=tree.prev[at];}return [s,...path];
  };return join;
}
// Cache type bounds, never tissue positions. Geometry changes withdraw the
// old ink immediately; only the scene's next drawn picture can restore it.
function caseLettering(root:HTMLElement,chapter:HTMLElement){
  const groups=Array.from(chapter.querySelectorAll<HTMLElement>('.pb-case-figures > div'));
  const ink=Array.from(root.querySelectorAll<SVGGElement>('.pb-case-leaders g')).map(g=>({
    g,path:g.querySelector('path')!,dot:g.querySelector('circle')!}));
  const nav=root.querySelector('.pb-navbar')!;
  type Start={x:number;y:number};
  let starts:(Start|null)[]=[],top=0,bottom=0,width=0,phone=false;
  let scene:TypeBox|null=null;
  let route:ReturnType<typeof typePaths>|undefined;
  function hide(){for(const {g} of ink)g.removeAttribute('data-present');}
  function update(phoneFloor:number|null){
    hide();
    const r=chapter.getBoundingClientRect(),foot=root.querySelector('[data-current] .pb-chapter-foot');
    width=root.clientWidth;phone=phoneFloor!==null;
    top=nav.getBoundingClientRect().bottom;bottom=foot?.getBoundingClientRect().top??innerHeight;
    const typeTop=Math.max(top,r.top,phoneFloor??0),typeBottom=Math.min(bottom,r.bottom);
    const parked=root.hasAttribute('data-case-parked');
    const boxes:TypeBox[]=[];
    const block=(r:DOMRect,lo=typeTop,hi=typeBottom)=>{const y=Math.max(lo,r.top),b=Math.min(hi,r.bottom);
      if(b>y)boxes.push({left:r.left-3,right:r.right+3,top:y-3,bottom:b+3});};
    starts=groups.map((g,i)=>{
      const b=g.getBoundingClientRect(),whole=b.top>=typeTop&&b.bottom<=typeBottom&&b.left>=0&&b.right<=width;
      g.toggleAttribute('data-withdrawn',!whole);if(!whole||phone)return null;
      const num=g.querySelector('dd')!,words=g.querySelector('dt')!,range=document.createRange();
      range.selectNodeContents(num);const n=range.getBoundingClientRect();
      range.selectNodeContents(words);const label=range.getBoundingClientRect();
      block(n);block(label);
      const right=parked||i<3;
      const x=right?n.right+6:n.left-6,y=n.top+n.height*.63;
      return {x,y};
    });
    if(phone)return;
    const range=document.createRange();
    for(const el of chapter.querySelectorAll(':scope > div:first-child > :is(h2,p,a,div:first-child)')){
      range.selectNodeContents(el);for(const b of range.getClientRects())block(b);
    }
    if(root.dataset.activeSection!=='S-7')return;
    for(const adjacent of root.querySelectorAll<HTMLElement>('#s-6 > div:first-child,#s-8 > div:first-child')){
      const clip=getComputedStyle(adjacent).clipPath,lo=clip==='none'?top:Math.max(top,adjacent.getBoundingClientRect().top+parseFloat(clip.slice(6)));
      for(const el of adjacent.children){
        if(el.matches('.pb-preview,.pb-plan-sheet'))block(el.getBoundingClientRect(),lo,bottom);
        else{range.selectNodeContents(el);for(const rect of range.getClientRects())block(rect,lo,bottom);}
      }
    }
    route=typePaths(boxes,top,bottom,width);
    const host=root.querySelector('#priorbeat-heart'),canvas=host?.querySelector('canvas')?.getBoundingClientRect();
    const frame=root.querySelector('.pb-frame')!,clip=getComputedStyle(frame).clipPath;
    scene=canvas?{left:Math.max(0,canvas.left),right:Math.min(width,canvas.right),bottom:Math.min(bottom,canvas.bottom),
      top:Math.max(top,canvas.top,clip==='none'?top:frame.getBoundingClientRect().top+parseFloat(clip.slice(6)))}:null;
    if(host)askForPicture(host);
  }
  const draw=(event:Event)=>{
    const host=event.target,d=(event as CustomEvent<CasePicture>).detail;
    if(phone||!(host instanceof HTMLElement)||host.id!=='priorbeat-heart')return;
    const home=root.dataset.activeSection==='S-7'&&host.dataset.section==='S-7'&&!host.dataset.screen&&d?.atHome===true;
    for(const [i,{g,path,dot}] of ink.entries()){
      const s=starts[i],a=home&&Array.isArray(d.anchors)?d.anchors.find(p=>p.id===caseSites[i]):null;
      // These registered sites were proved unobstructed over the complete
      // beat at HOME only. Facing alone is not an occlusion test off home.
      const p=a?.screen;
      if(!s||!a?.facing||!a.visibleThroughBeat||!p||p.length!==2||!p.every(Number.isFinite)||!scene||
        p[0]<scene.left||p[0]>scene.right||p[1]<scene.top||p[1]>scene.bottom){
        g.removeAttribute('data-present');continue;
      }
      const [x,y]=p,start:Point=[s.x,s.y];
      const points=route?.(start,p);
      if(!points){g.removeAttribute('data-present');continue;}
      path.setAttribute('d',points.map((v,i)=>(i?'L':'M')+v.join(' ')).join(' '));
      dot.setAttribute('cx',String(x));dot.setAttribute('cy',String(y));
      g.setAttribute('data-present','');
    }
  };
  root.addEventListener(DRAWN,draw);return {update,stop:()=>{root.removeEventListener(DRAWN,draw);hide();for(const g of groups)g.removeAttribute('data-withdrawn');}};
}
function CaseFigures({section}:{section:Section}){
  // The pinned sentence is also the source of the labels, punctuation and
  // units. Split only at its clause boundaries; don't maintain another copy.
  return <dl className="pb-case-figures" aria-label="Recorded case figures">{section.line.replace(/\.$/,'').split(';').map(clause=>{
    const [token,...words]=clause.trim().split(/\s+/);
    return <div key={token}><dt>{fill(words.join(' '),section.values)}</dt><dd>{fill(token,section.values)}</dd></div>;
  })}</dl>;
}
type Slot=[left:number,top:number,width:number,height:number];
function interpolateSlot(from:Slot,to:Slot,t:number):Slot{
  return from.map((v,i)=>v+(to[i]-v)*t) as Slot;
}
function smoothProgress(n:number){const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t)}
function RecordedPlanSheet(){
  // A read-only excerpt of HO-2, not the visitor's mutable working copy.
  const sheet=readRecord('HO-2',demo);
  return <article className="pb-plan-sheet" aria-labelledby="pb-sheet-heading">
    <div className="pb-sheet-folio"><span>Recorded demo plan</span><span>{demo.id} / {approvedPlan}</span></div>
    <h3 id="pb-sheet-heading">{sheet.title}</h3>
    <p className="pb-sheet-identity">{demo.patient} · {demo.procedure}</p>
    <dl>{sheet.rows.map(r=><div key={r.key}><dt>{r.key}</dt><dd>{r.value}</dd></div>)}</dl>
    {sheet.note&&<p className="pb-sheet-signature">{sheet.note}</p>}
    <a href={screenPath('HO-2',demo)}>View plan workspace <span aria-hidden="true">→</span></a>
  </article>;
}
export function OpeningNotice(){
  return <details data-native-demo="" suppressHydrationWarning className={css.nativeDemo} onKeyDown={e=>{
    if(e.key==='Escape'&&e.currentTarget.open){e.currentTarget.open=false;e.currentTarget.querySelector('summary')?.focus({preventScroll:true});}
  }}>
    <summary className={css.demo} {...fixed('chip')}><i aria-hidden="true"/><span className={css.shortNotice}>{word('demo-data')}</span><span className={css.lightNotice}>{word('demo-data-site')}</span></summary>
    <div><p>{config.brand.footLine}</p><p>This is a screen-flow study. Panels show the demo record; they do not run a clinical simulation.</p><a className={css.creditLink} href="/credits/">Credits and licences <span aria-hidden="true">→</span></a></div>
  </details>;
}
// Round 6 wide exhibit. Centre and extent are fractions of the viewport,
// never a camera or a transform of the finished pixels. Null rows keep the
// live plan workspace and the five-point exhibit in their existing slots.
type Exhibit={x:number;y:number;width:number;height:number;words:'left'|'right'};
const wideExhibits:Record<string,Exhibit|null>={
  'S-2':{x:.43,y:.457,width:.67,height:.95,words:'right'},
  'S-3':{x:.61,y:.418,width:.67,height:1.04,words:'left'},
  'S-4':{x:.375,y:.421,width:.65,height:1.033,words:'right'},
  'S-5':{x:.615,y:.422,width:.67,height:1.03,words:'left'},
  'S-6':null,'S-7':null,
  'S-8':{x:.71,y:.50,width:.58,height:1.12,words:'left'}
};
const sheetExhibit=wideExhibits['S-8']!;
const units=(v:number,unit:string)=>Number((100*v).toFixed(4))+unit;
function exhibitStyle(row:Exhibit|null|undefined){
  return {
    '--sheet-width':units(sheetExhibit.width,'vw'),'--sheet-height':units(sheetExhibit.height,'svh'),
    '--sheet-right':units(1-sheetExhibit.x-sheetExhibit.width/2,'vw'),'--sheet-top':units(sheetExhibit.y-sheetExhibit.height/2,'svh'),
    ...(row?{'--exhibit-left':units(row.x-row.width/2,'vw'),'--exhibit-top':units(row.y-row.height/2,'svh'),
      '--exhibit-width':units(row.width,'vw'),'--exhibit-height':units(row.height,'svh')}:{}),
    // At short desktop heights the vessel rises into the fixed header on the beat.
    // Take the missing space off the top of S-3's slot. The ring sits slightly
    // inside its foot, so also reserve a little footer space in shorter rooms.
    ...(row===wideExhibits['S-3']&&row?{
      '--s3-headroom':'max(0px, 118px - 11svh)',
      '--exhibit-top':`calc(${units(row.y-row.height/2,'svh')} + var(--s3-headroom))`,
      '--exhibit-height':`calc(${units(row.height,'svh')} - var(--s3-headroom) - max(0px, 30px - 3svh))`
    }:{}),
    // Keep the wave and Flow tracer in register: fit their slots, not the overlays.
    ...(row&&(row===wideExhibits['S-4']||row===wideExhibits['S-5'])?{
      '--exhibit-top':`calc(${units(row.y-row.height/2,'svh')} + max(0px, 106px - 10svh))`,
      '--exhibit-height':`calc(${units(row.height,'svh')} - max(0px, 106px - 10svh) - max(0px, 30px - 3svh))`
    }:{})
  } as React.CSSProperties;
}
export function Story({active,slot,open,play,nativeOpening=false}:Props) {
  const index=sections.indexOf(active);
  const record=marker(arrange([{id:'record',kind:'main'}],useBand(),config.layout.panels,0).panels[0]);
  const {current}=React.useContext(CaseContext).book;
  const planAction=!current||(current.selected===approvedPlan&&current.signature==='record')?'Read the recorded plan':
    current.selected==='sketch'?'Return to your wall sketch':'Open your plan workspace';
  const actions=['Open the platform','Inspect the scan','Explore structure','Inspect the wave','Explore flow','Open plan workspace',planAction,'Open the platform'];
  const story=React.useRef<HTMLElement>(null);
  React.useLayoutEffect(()=>{if(story.current)return bindOpeningNav(story.current);},[]);
  React.useLayoutEffect(()=>{
    const root=story.current;if(!root||index<5)return;
    const frame=root.querySelector<HTMLElement>('.pb-frame')!,casePage=root.querySelector<HTMLElement>('#s-7')!;
    const caseCopy=casePage.firstElementChild as HTMLElement,planPage=root.querySelector('#s-8')!;
    const previewCopy=root.querySelector<HTMLElement>('#s-6 > div')!;
    const lettering=caseLettering(root,casePage);
    let settle=0;
    const place=()=>{
      cancelAnimationFrame(settle);
      const h=innerHeight,w=root.clientWidth,phone=innerWidth<=650;
      const guard=phone?162:Math.max(85,h*.10);
      const smallHeight=phone?h*.21:Math.max(300,h*.86);
      const caseY=casePage.getBoundingClientRect().top,planY=planPage.getBoundingClientRect().top;
      const pad=phone?0:w*(w<=1023?.05:.09),planW=phone?w*.39:(w-pad)*.56;
      const standard:Slot=[w-pad-planW,phone?guard:h*.11,planW,phone?h*.17:h*.80];
      const wide=innerWidth>=1024;
      const plan:Slot=wide?[w*(sheetExhibit.x-sheetExhibit.width/2),h*(sheetExhibit.y-sheetExhibit.height/2),w*sheetExhibit.width,h*sheetExhibit.height]:standard;
      const preview:Slot=phone?[16,guard,w-32,Math.max(guard+128,h*.46)-guard]:standard;
      const wideW=Math.min(w*.64,h*1.10),caseW=phone?w*.54:wideW;
      const exhibit:Slot=[(w-caseW)/2,phone?guard:Math.max(h*.072,guard-h*.04),caseW,smallHeight];
      const distance=h*.48-planY,parked=reducedMotion(),arriving=!parked&&distance>=0;
      const launchW=plan[2]*.63,launchH=plan[3]*.63;
      const launch:Slot=[plan[0]+plan[2]-launchW,plan[1]+(phone?4:h*.12),launchW,launchH];
      // This pose is independent of both chapter and scroll. Only content
      // moves past it. Keep the phone's badge and the plan card clear.
      const park:Slot=phone?plan:[w*.626,h*.25,w*.335,Math.min(h*.50,w*.49)];
      let slot:Slot;
      frame.toggleAttribute('data-plan-arrival',arriving);
      root.toggleAttribute('data-case-parked',parked);
      if(arriving){
        const ease=smoothProgress(distance/(h*.48));
        const scale=.63+.37*ease;
        frame.style.setProperty('--plan-scale',String(scale));
        slot=interpolateSlot(launch,plan,ease);
        frame.style.setProperty('--plan-dy',(slot[1]-plan[1])+'px');
        // Let the scale-one arrival paint, then give the stationary figure
        // back to the chapter's own rule. No measurement-only DOM toggle.
        if(wide&&index===7&&ease===1)settle=requestAnimationFrame(()=>{
          settle=requestAnimationFrame(()=>frame.removeAttribute('data-plan-arrival'));
        });
      }else{
        slot=parked?park:caseY>=0?interpolateSlot(preview,exhibit,smoothProgress(1-caseY/h)):
          interpolateSlot(exhibit,launch,smoothProgress(-caseY/(planY-caseY-h*.48)));
        for(const [n,k] of ['x','y','w','h'].entries())frame.style.setProperty('--case-'+k,slot[n]+'px');
      }
      frame.toggleAttribute('data-case-slot',!arriving);
      // While the incoming wide page is revealed, its heading stays above
      // the specimen rather than sweeping down through the live tissue.
      casePage.style.setProperty('--case-incoming',!parked&&!phone?-Math.max(0,caseY)+'px':'0px');
      casePage.style.setProperty('--case-outgoing',!parked&&!phone?Math.max(0,-caseY)+'px':'0px');
      for(const copy of [previewCopy,caseCopy]){
        const leaves=copy===caseCopy||index!==5;
        if(phone&&leaves)copy.style.clipPath='inset('+Math.max(0,slot[1]+slot[3]+4-copy.getBoundingClientRect().top)+'px 0 0)';
        else copy.style.removeProperty('clip-path');
      }
      lettering.update(phone?slot[1]+slot[3]+4:null);
    };
    place();const unwatch=watchReducedMotion(place),size=new ResizeObserver(place);
    for(const node of [root,casePage,planPage])size.observe(node);
    window.addEventListener('scroll',place,{passive:true});
    return ()=>{cancelAnimationFrame(settle);size.disconnect();unwatch();lettering.stop();window.removeEventListener('scroll',place);
      for(const attr of ['data-plan-arrival','data-case-slot'])frame.removeAttribute(attr);
      root.removeAttribute('data-case-parked');for(const prop of ['--case-incoming','--case-outgoing'])casePage.style.removeProperty(prop);
      for(const prop of ['--case-x','--case-y','--case-w','--case-h','--plan-dy','--plan-scale'])frame.style.removeProperty(prop);
      for(const copy of [previewCopy,caseCopy])copy.style.removeProperty('clip-path');};
  },[index]);
  return <main ref={story} className={css.story+' pb-story'} data-active-section={active.code} data-opening-set=""
    style={exhibitStyle(wideExhibits[active.code])} data-exhibit-words={wideExhibits[active.code]?.words}>
    {/* The native opening needs its final frame before the interactive entry loads. */}
    <style>{storyFrame}</style>
    <header className={css.siteTop+' pb-navbar'} {...fixed('chrome')}><Mark/><nav aria-label="Page chapters">{config.site.topLine.map(n=><a href={sectionPath(n.section)} key={n.section}>{n.word}</a>)}</nav><a className={css.topCta} href={screenPath('IN-2')}>{word('open-platform')} <Arrow/></a></header>
    <div className={css.storyBadge+' pb-notice'}>{nativeOpening&&index===0?<OpeningNotice/>:<DemoChip open={open}/>}</div>
    <div className={css.stickyStage+' pb-frame'}><Stage nativeHero useSlot={slot} code={active.code} state={active.heartState} caption="A three-dimensional heart with branching vessels on its outer surface."/></div>
    <div className={css.chapters}>{sections.map((s,i)=><section key={s.code} id={s.code.toLowerCase()} data-section={s.code} data-copy-side={wideExhibits[s.code]?.words} data-current={i===index?'':undefined} className={css.chapter} aria-labelledby={'title-'+s.code}>
      <div className={css.chapterCopy}><div className={css.eyebrow}><i className={css.light}/> {String(i+1).padStart(2,'0')} <b>/</b> {labels[i]}</div>
        {i===0?<h1 id={'title-'+s.code} tabIndex={-1}><OpeningPhrases title={s.headline}/></h1>:<h2 id={'title-'+s.code} tabIndex={-1}>{s.headline}</h2>}
        {s.code==='S-7'?<><CaseFigures section={s}/><p>{word('demo-data-site')}</p></>:<p>{fill(s.line,s.values)}</p>}
        {s.code==='S-5'&&<FlowScoreFallback/>}
        {s.code==='S-8'&&<RecordedPlanSheet/>}
        {s.code==='S-6'&&<><PlanExhibit active={i===index}/><div className={css.embedded+' pb-preview'}><div className="pb-preview-actions"><small>{word('live-application')}</small><button type="button" className={css.primary} onClick={play}>▷ {word('play-the-case')}</button></div><details className="pb6-record"><summary>Plan detail</summary><RecordPane screen={byCode(s.opensOn!)} patient={demo} layout={record}/></details></div></>}
        <a className={i===0||i===7?css.heroCta:css.chapterCta} href={screenPath(links[i])}>{actions[i]} <Arrow/></a>
        {i===7&&<p className={css.footline}>{config.brand.footLine}</p>}
      </div>
      <div className={css.chapterFoot+' pb-chapter-foot'} {...fixed('chrome')}><span>{config.brand.name} <b>/</b> Digital twin study</span>{i<sections.length-1?<a href={sectionPath(sections[i+1].code)}>Next chapter <span aria-hidden="true">↓</span></a>:<a href={sectionPath(sections[0].code)}>Back to top ↑</a>}</div>
    </section>)}</div>
    <CaseLeaders/>
    <nav className={css.rail} {...fixed('chrome')} aria-label="Story progress">{sections.map((s,i)=><a key={s.code} href={sectionPath(s.code)} aria-label={'Chapter '+(i+1)+': '+s.headline} aria-current={index===i?'step':undefined}><i/></a>)}</nav>
  </main>;
}
