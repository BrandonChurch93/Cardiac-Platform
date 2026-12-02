import React,{useEffect,useRef,useState} from 'react';
import {screenPath,type Case} from './routes';
import {Arrow} from '../ui/chrome';
import css from '../ui/room.module.css';

export function CaseCard({item:p,index:j,arc=false}:{item:Case,index:number,arc?:boolean}){
  return <a href={screenPath(p.opensOn,p)} draggable={false} className={css.caseCard}><div className={css.cardMeta}><span>{p.day} · {p.time}</span><span>{String(j+1).padStart(2,'0')}</span></div>
    {arc&&<div className={css.cardEmblem} aria-hidden="true"><i/><span>{p.kind}</span></div>}
    <div className={css.cardMiddle}><i aria-hidden="true"/><strong>{p.patient}</strong></div><span className={css.cardProcedure}>{p.procedure}</span><div className={css.cardFoot}><span>{p.status}</span><Arrow/></div></a>;
}
export function CaseRail({list}:{list:Case[]}){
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
  return <><div ref={rail} role="region" aria-label="Case gallery" tabIndex={0} className={css.caseRail}
    onScroll={measure} onKeyDown={e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();advance(e.key==='ArrowRight'?1:-1)}}}
    onPointerDown={e=>{suppress.current=false;if(e.pointerType==='mouse'&&e.button===0)drag.current={x:e.clientX,left:e.currentTarget.scrollLeft,active:false}}}
    onPointerMove={e=>{const dragState=drag.current;if(!dragState||!e.buttons)return;const distance=e.clientX-dragState.x;
      if(!dragState.active&&Math.abs(distance)>6){dragState.active=true;suppress.current=true;e.currentTarget.setPointerCapture(e.pointerId)}
      if(dragState.active)e.currentTarget.scrollLeft=dragState.left-distance;
    }} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null;suppress.current=false}}
    onClickCapture={e=>{if(suppress.current){e.preventDefault();e.stopPropagation();suppress.current=false}}}
  >{list.map((p,j)=><CaseCard key={p.slug} item={p} index={j} arc/>)}</div>
    <div className={css.railControls}><span>Case gallery <b>/</b> {String(list.length).padStart(2,'0')} records</span><button aria-label="Previous cases" disabled={offset<1} onClick={()=>advance(-1)}><Arrow back/></button><button aria-label="Next cases" disabled={!canNext} onClick={()=>advance(1)}><Arrow/></button></div>
  </>;
}
