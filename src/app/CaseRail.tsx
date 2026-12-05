import React,{useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {byCode,config,screenPath,type Case} from './routes';
import {readCaseAtlas,watchCaseAtlas,type AtlasPreview} from '../core/caseAtlasPreview';
import {Arrow} from '../ui/chrome';
import css from '../ui/room.module.css';
import {fixed} from './panelLayout';
import {sentence} from '../ui/glass-text';

export function CaseCard({item:p,index:j,arc=false,atlas}:{item:Case,index:number,arc?:boolean,atlas?:AtlasPreview}){
  const stage=config.groups.find(g=>g.code===byCode(p.opensOn).group)?.lights;
  return <a href={screenPath(p.opensOn,p)} draggable={false} className={css.caseCard} {...fixed('card')}><div className={css.cardMeta}><span>{p.day} · {p.time}</span><span>{String(j+1).padStart(2,'0')}</span></div>
    {atlas?<div className={css.atlasRow}>
      <span className={css.atlasSlot} data-case-atlas-slot={p.id} data-atlas-state={atlas.state} aria-hidden="true"
        style={{'--stage-angle':(config.cases.stages.findIndex(s=>s.stage===stage)*60)+'deg'} as React.CSSProperties}>
        {atlas.url?<img src={atlas.url} draggable={false} alt="" data-case-atlas-image={p.id} ref={atlas.shown} onLoad={atlas.answered} onError={atlas.answered}/>:<span>Atlas</span>}
      </span>
      <span className={css.atlasStage}><small>{sentence(p.kind)}</small><span>Opens in {stage}</span></span>
    </div>:arc&&<div className={css.cardEmblem} aria-hidden="true"><i/><span>{sentence(p.kind)}</span></div>}
    <div className={css.cardMiddle}><i aria-hidden="true"/><strong>{p.patient}</strong></div><span className={css.cardProcedure}>{p.procedure}</span><div className={css.cardFoot}><span>{p.status}</span><Arrow/></div></a>;
}
export function CaseRail({list}:{list:Case[]}){
  const upcoming=list[0]?.group==='upcoming';
  const atlas=useSyncExternalStore(upcoming?watchCaseAtlas:ignore,readCaseAtlas);
  const rail=useRef<HTMLDivElement>(null),drag=useRef<{x:number,left:number,active:boolean}|null>(null),suppress=useRef(false);
  const [offset,setOffset]=useState(0),[canNext,setCanNext]=useState(true);
  function measure(){const el=rail.current;if(!el)return;setOffset(el.scrollLeft);setCanNext(el.scrollLeft+el.clientWidth<el.scrollWidth-1)}
  function advance(dir:number){const el=rail.current;if(el){const card=el.querySelector('a');if(card)el.scrollBy({left:dir*(card.getBoundingClientRect().width+12),behavior:'instant'})}}
  useEffect(()=>{
    const el=rail.current!,ro=new ResizeObserver(measure);ro.observe(el);measure();
    const wheel=(e:WheelEvent)=>{if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
      if((e.deltaY>0&&el.scrollLeft+el.clientWidth<el.scrollWidth-1)||(e.deltaY<0&&el.scrollLeft>1)){e.preventDefault();el.scrollLeft+=e.deltaY*(e.deltaMode===1?16:1)}
    };
    el.addEventListener('wheel',wheel,{passive:false});
    return()=>{el.removeEventListener('wheel',wheel);ro.disconnect()};
  },[]);
  return <>{upcoming&&<p id="case-atlas-key" className={css.atlasKey}>{atlas.state==='unavailable'?'Atlas preview unavailable. Case details are still available.':'One shared atlas study · not individual patient anatomy.'}</p>}<div ref={rail} role="region" aria-label="Case gallery" aria-describedby={upcoming?'case-atlas-key':undefined} tabIndex={0} className={css.caseRail}
    onScroll={measure} onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();advance(e.key==='ArrowRight'?1:-1)}}}
    onPointerDown={e=>{suppress.current=false;if(e.pointerType==='mouse'&&e.button===0)drag.current={x:e.clientX,left:e.currentTarget.scrollLeft,active:false}}}
    onPointerMove={e=>{const dragState=drag.current;if(!dragState||!e.buttons)return;const distance=e.clientX-dragState.x;
      if(!dragState.active&&Math.abs(distance)>6){dragState.active=true;suppress.current=true;e.currentTarget.setPointerCapture(e.pointerId)}
      if(dragState.active)e.currentTarget.scrollLeft=dragState.left-distance;
    }} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null;suppress.current=false}}
    onClickCapture={e=>{if(suppress.current){e.preventDefault();e.stopPropagation();suppress.current=false}}}
  >{list.map((p,j)=><CaseCard key={p.slug} item={p} index={j} arc atlas={upcoming?atlas:undefined}/>)}</div>
    <div className={css.railControls}><span>Case gallery <b>/</b> {String(list.length).padStart(2,'0')} records</span><button aria-label="Previous cases" disabled={offset<1} onClick={()=>advance(-1)}><Arrow back/></button><button aria-label="Next cases" disabled={!canNext} onClick={()=>advance(1)}><Arrow/></button></div>
  </>;
}
const ignore=()=>()=>{};
