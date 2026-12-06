import React from 'react';
import {config,sections,sectionPath,screenPath,byCode,demo,word,type Section} from '../app/routes';
import {fill,record as readRecord} from '../copy/record';
import {RecordPane} from '../app/Workspace';
import {CaseContext} from '../app/SessionPanels';
import {approvedPlan} from '../app/caseSession';
import {Arrow,DemoChip,Mark,Stage} from '../ui/chrome';
import css from '../ui/room.module.css';
import storyFrame from './story-frame.css?inline';
import {arrange,fixed,marker} from '../app/panelLayout';
import {useBand} from '../app/useBand';
import {reducedMotion,watchReducedMotion} from '../core/reduced-motion';

type Props={active:Section,slot:(el:HTMLElement|null)=>void,open:(invoker:HTMLButtonElement)=>void,play:()=>void,nativeOpening?:boolean};
const labels=['Introduction','Acquisition','Structure','Rhythm','Flow','Planning','Case record','Handoff'];
const links=['IN-2','TW-1','FI-9','FI-4','FI-7','PL-2','HO-2','IN-2'];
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
export function Story({active,slot,open,play,nativeOpening=false}:Props) {
  const index=sections.indexOf(active);
  const record=marker(arrange([{id:'record',kind:'main'}],useBand(),config.layout.panels,0).panels[0]);
  const {current}=React.useContext(CaseContext).book;
  const planAction=!current||(current.selected===approvedPlan&&current.signature==='record')?'Read the recorded plan':
    current.selected==='sketch'?'Return to your wall sketch':'Open your plan workspace';
  const actions=['Open the platform','Inspect the scan','Explore structure','Inspect the wave','Explore flow','Open plan workspace',planAction,'Open the platform'];
  const story=React.useRef<HTMLElement>(null);
  React.useLayoutEffect(()=>{
    const root=story.current;if(!root||index<5)return;
    const frame=root.querySelector<HTMLElement>('.pb-frame')!,casePage=root.querySelector<HTMLElement>('#s-7')!;
    const caseCopy=casePage.firstElementChild as HTMLElement,planPage=root.querySelector('#s-8')!;
    const previewCopy=root.querySelector<HTMLElement>('#s-6 > div')!;
    const place=()=>{
      const h=innerHeight,w=root.clientWidth,phone=innerWidth<=650;
      const guard=phone?162:Math.max(85,h*.10);
      const smallHeight=phone?h*.21:Math.max(300,h*.86);
      const caseY=casePage.getBoundingClientRect().top,planY=planPage.getBoundingClientRect().top;
      const pad=phone?0:w*(w<=1023?.05:.09),planW=phone?w*.39:(w-pad)*.56;
      const plan:Slot=[w-pad-planW,phone?guard:h*.11,planW,phone?h*.17:h*.80];
      const preview:Slot=phone?[16,guard,w-32,Math.max(guard+128,h*.46)-guard]:plan;
      const wideW=Math.min(w*.64,h*1.10),caseW=phone?w*.54:wideW;
      const exhibit:Slot=[(w-caseW)/2,phone?guard:Math.max(h*.072,guard-h*.04),caseW,smallHeight];
      const distance=h*.48-planY,parked=reducedMotion(),arriving=!parked&&distance>=0;
      const launchW=plan[2]*.63,launchH=plan[3]*.63;
      const launch:Slot=[w-pad-launchW,plan[1]+(phone?4:h*.12),launchW,launchH];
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
    };
    place();const unwatch=watchReducedMotion(place),size=new ResizeObserver(place);
    for(const node of [root,casePage,planPage])size.observe(node);
    window.addEventListener('scroll',place,{passive:true});
    return ()=>{size.disconnect();unwatch();window.removeEventListener('scroll',place);
      for(const attr of ['data-plan-arrival','data-case-slot'])frame.removeAttribute(attr);
      root.removeAttribute('data-case-parked');for(const prop of ['--case-incoming','--case-outgoing'])casePage.style.removeProperty(prop);
      for(const prop of ['--case-x','--case-y','--case-w','--case-h','--plan-dy','--plan-scale'])frame.style.removeProperty(prop);
      for(const copy of [previewCopy,caseCopy])copy.style.removeProperty('clip-path');};
  },[index]);
  return <main ref={story} className={css.story+' pb-story'} data-active-section={active.code}>
    {/* The native opening needs its final frame before the interactive entry loads. */}
    <style>{storyFrame}</style>
    <header className={css.siteTop+' pb-navbar'} {...fixed('chrome')}><Mark/><nav aria-label="Page chapters">{config.site.topLine.map(n=><a href={sectionPath(n.section)} key={n.section}>{n.word}</a>)}</nav><a className={css.topCta} href={screenPath('IN-2')}>{word('open-platform')} <Arrow/></a></header>
    <div className={css.storyBadge+' pb-notice'}>{nativeOpening&&index===0?<OpeningNotice/>:<DemoChip open={open}/>}</div>
    <div className={css.stickyStage+' pb-frame'}><Stage nativeHero useSlot={slot} code={active.code} state={active.heartState} caption="A three-dimensional heart with branching vessels on its outer surface."/></div>
    <div className={css.chapters}>{sections.map((s,i)=><section key={s.code} id={s.code.toLowerCase()} data-section={s.code} data-current={i===index?'':undefined} className={css.chapter} aria-labelledby={'title-'+s.code}>
      <div className={css.chapterCopy}><div className={css.eyebrow}><i className={css.light}/> {String(i+1).padStart(2,'0')} <b>/</b> {labels[i]}</div>
        {i===0?<h1 id={'title-'+s.code} tabIndex={-1}>{s.headline}</h1>:<h2 id={'title-'+s.code} tabIndex={-1}>{s.headline}</h2>}
        {s.code==='S-7'?<><CaseFigures section={s}/><p>{word('demo-data-site')}</p></>:<p>{fill(s.line,s.values)}</p>}
        {s.code==='S-8'&&<RecordedPlanSheet/>}
        {s.code==='S-6'&&<div className={css.embedded+' pb-preview'}><div className="pb-preview-actions"><small>{word('live-application')}</small><button type="button" className={css.primary} onClick={play}>▷ {word('play-the-case')}</button></div><RecordPane screen={byCode(s.opensOn!)} patient={demo} layout={record}/></div>}
        <a className={i===0||i===7?css.heroCta:css.chapterCta} href={screenPath(links[i])}>{actions[i]} <Arrow/></a>
        {i===7&&<p className={css.footline}>{config.brand.footLine}</p>}
      </div>
      <div className={css.chapterFoot+' pb-chapter-foot'} {...fixed('chrome')}><span>{config.brand.name} <b>/</b> Digital twin study</span>{i<sections.length-1?<a href={sectionPath(sections[i+1].code)}>Next chapter <span aria-hidden="true">↓</span></a>:<a href={sectionPath(sections[0].code)}>Back to top ↑</a>}</div>
    </section>)}</div>
    <nav className={css.rail} {...fixed('chrome')} aria-label="Story progress">{sections.map((s,i)=><a key={s.code} href={sectionPath(s.code)} aria-label={'Chapter '+(i+1)+': '+s.headline} aria-current={index===i?'step':undefined}><i/></a>)}</nav>
  </main>;
}
