import React from 'react';
import {config,sections,sectionPath,screenPath,byCode,demo,word,type Section} from '../app/routes';
import {display,fill,metricAt,record as readRecord} from '../copy/record';
import {RecordPane} from '../app/Workspace';
import {CaseContext} from '../app/SessionPanels';
import {approvedPlan} from '../app/caseSession';
import {Arrow,DemoChip,Mark,Stage} from '../ui/chrome';
import css from '../ui/room.module.css';
import storyFrame from './story-frame.css?inline';
import {arrange,fixed,marker} from '../app/panelLayout';
import {useBand} from '../app/useBand';

type Props={active:Section,slot:(el:HTMLElement|null)=>void,open:(invoker:HTMLButtonElement)=>void,play:()=>void,nativeOpening?:boolean};
const labels=['Introduction','Acquisition','Structure','Rhythm','Flow','Planning','Case record','Handoff'];
const links=['IN-2','TW-1','FI-9','FI-4','FI-7','PL-2','HO-2','IN-2'];
const caseFigures=[['slices','Scan slices'],['points','Test points'],['found','Loops found'],['lines','Treatment lines'],['after','Loops after treatment']] as const;
function CaseFigures({section}:{section:Section}){
  const values=section.values!;
  return <dl className="pb-case-figures" aria-label="Recorded case figures">{caseFigures.map(([key,label])=><div key={key}>
    <dt>{label}</dt><dd>{display(metricAt(values[key]!))}{key==='lines'&&<small> / {display(metricAt(values.length!))}</small>}</dd>
  </div>)}</dl>;
}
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
    const frame=root.querySelector<HTMLElement>('.pb-frame')!,figure=frame.querySelector('figure')!;
    const cases=root.querySelector('#s-7')!,caseCopy=cases.firstElementChild as HTMLElement,plan=root.querySelector('#s-8')!;
    const previewCopy=root.querySelector<HTMLElement>('#s-6 > div')!;
    const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
    const smooth=(n:number)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t)};
    const place=()=>{
      const w=root.clientWidth,h=innerHeight,phone=innerWidth<=650;
      const guard=phone?162:Math.max(85,h*.10);
      const smallHeight=phone?h*.21:Math.max(300,h*.40);
      const endRight=phone?0:w*(w<=1023?.05:.09);
      const endWidth=phone?w*.39:(w-endRight)*.56,endHeight=phone?h*.17:h*.80;
      const endTop=phone?guard:h*.11;
      const planTop=plan.getBoundingClientRect().top;
      // End the approach in exactly the first handoff pose. The remaining
      // .63 viewport of wheel grows the backing itself at its resting anchor.
      const distance=h*.63-planTop;
      const arriving=distance>=0;
      frame.toggleAttribute('data-plan-arrival',arriving);
      if(arriving){
        const ease=smooth(distance/(h*.63));
        const scale=.56+.44*ease;
        frame.style.setProperty('--plan-scale',String(scale));
        frame.style.setProperty('--plan-dy',((1-ease)*(phone?12:h*.16))+'px');
        figure.style.cssText='';
      }else{
        // [right inset, top, width, height] in physical layout pixels. The
        // active chapter is deliberately not an input to this interpolation.
        const planning=phone?[16,guard,w-32,Math.max(guard+128,h*.46)-guard]:
          [endRight,endTop,endWidth,endHeight];
        const corner=[phone?0:w*.065,phone?guard+8:guard+h*.14,phone?w*.42:w*.89*.37,smallHeight];
        const launch=[endRight,endTop+(phone?12:h*.16),endWidth*.56,endHeight*.56];
        const intoCase=smooth((h*.96-cases.getBoundingClientRect().top)/(h*.90));
        const intoPlan=smooth((h*1.03-planTop)/(h*.40));
        const [right,top,width,height]=planning.map((v,k)=>mix(mix(v,corner[k],intoCase),launch[k],intoPlan));
        Object.assign(figure.style,{position:'absolute',right:right+'px',top:top+'px',width:width+'px',height:height+'px',minHeight:'0',transform:'none'});
      }
      // A departing phone record must scroll behind the upper specimen lane,
      // too. Clipping the copy leaves both its flow size and the live pixels intact.
      for(const copy of [caseCopy,previewCopy]){
        if(phone&&(copy===caseCopy||index!==5))copy.style.clipPath='inset('+Math.max(0,figure.getBoundingClientRect().bottom+6-copy.getBoundingClientRect().top)+'px 0 0)';
        else copy.style.removeProperty('clip-path');
      }
    };
    place();const size=new ResizeObserver(place);for(const node of [root,cases,plan])size.observe(node);
    window.addEventListener('scroll',place,{passive:true});
    return ()=>{size.disconnect();window.removeEventListener('scroll',place);figure.style.cssText='';
      for(const copy of [caseCopy,previewCopy])copy.style.removeProperty('clip-path');
      frame.removeAttribute('data-plan-arrival');for(const v of ['--plan-dy','--plan-scale'])frame.style.removeProperty(v);};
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
        <p>{s.code==='S-7'?word('demo-data-site'):fill(s.line,s.values)}</p>
        {s.code==='S-7'&&<CaseFigures section={s}/>}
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
