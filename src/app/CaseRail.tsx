import React,{useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react';
import {byCode,config,screenPath,type Case} from './routes';
import {readCaseAtlas,watchCaseAtlas,type AtlasPreview} from '../core/caseAtlasPreview';
import {followDrawn} from '../core/drawn-time';
import {beatSignals} from '../world/heart/visitor-beat';
import {heartHostId} from './sceneControls';
import {Arrow} from '../ui/chrome';
import css from '../ui/room.module.css';
import {fixed} from './panelLayout';
import {sentence} from '../ui/glass-text';
import gallery from './CaseRail.module.css';

export function CaseCard({item:p,index:j,arc=false,atlas,place=0,reading=false}:{item:Case,index:number,arc?:boolean,atlas?:AtlasPreview,place?:number,reading?:boolean}){
  const stage=config.groups.find(g=>g.code===byCode(p.opensOn).group)?.lights;
  return <a href={screenPath(p.opensOn,p)} draggable={false} className={arc?`${css.caseCard} ${gallery.card}`:css.caseCard} {...fixed('card')}
    data-reading-focus={reading||undefined} style={arc?{'--arc-y':(1-place*place)*20+'px','--arc-yaw':-place*7+'deg'} as React.CSSProperties:undefined}
    onPointerMove={arc?e=>{if(e.pointerType!=='mouse'||e.buttons)return;const el=e.currentTarget,b=el.getBoundingClientRect();
      el.style.setProperty('--pointer-turn',(e.clientX-b.left-b.width/2)*8/b.width+'deg');
      el.style.setProperty('--pointer-pitch',2+(b.top+b.height/2-e.clientY)*4/b.height+'deg');
    }:undefined}>
    <div className={`${css.cardMeta} ${arc?gallery.meta:''}`}><span>{p.day} · {p.time}</span><span>{String(j+1).padStart(2,'0')}</span></div>
    {atlas?<div className={`${css.atlasRow} ${gallery.study}`}>
      <span className={`${css.atlasSlot} ${gallery.specimen}`} data-case-atlas-slot={p.id} data-atlas-state={atlas.state} aria-hidden="true"
        style={{'--stage-angle':(config.cases.stages.findIndex(s=>s.stage===stage)*60)+'deg'} as React.CSSProperties}>
        {atlas.url?<img src={atlas.url} draggable={false} alt="" data-case-atlas-image={p.id} ref={atlas.shown} onLoad={atlas.answered} onError={atlas.answered}/>:<span>Atlas</span>}
      </span>
      <span className={`${css.atlasStage} ${gallery.stage}`}><small>{sentence(p.kind)}</small><span><span className={gallery.preposition}>Opens in </span>{stage}</span></span>
    </div>:arc&&<div className={css.cardEmblem} aria-hidden="true"><i/><span>{sentence(p.kind)}</span></div>}
    <div className={`${css.cardMiddle} ${arc?gallery.identity:''}`}><i aria-hidden="true"/><strong>{p.patient}</strong></div><span className={`${css.cardProcedure} ${arc?gallery.procedure:''}`}>{p.procedure}</span><div className={`${css.cardFoot} ${arc?gallery.foot:''}`}><span>{p.status}</span><Arrow/></div></a>;
}
export function CaseRail({list}:{list:Case[]}){
  const upcoming=list[0]?.group==='upcoming';
  const atlas=useSyncExternalStore(upcoming?watchCaseAtlas:ignore,readCaseAtlas);
  const rail=useRef<HTMLDivElement>(null),drag=useRef<{x:number,left:number,active:boolean}|null>(null),suppress=useRef(false);
  const [offset,setOffset]=useState(0),[canNext,setCanNext]=useState(true);
  const [selected,setSelected]=useState<number|null>(null),[overview,setOverview]=useState(false);
  const detail=selected!==null;
  const origin=useRef<DOMRect[]|null>(null),motion=useRef<Animation[]>([]),nextButton=useRef<HTMLButtonElement>(null);
  const wheelAt=useRef(-Infinity);
  useEffect(()=>{
    const el=rail.current,host=document.getElementById(heartHostId);
    if(!upcoming||atlas.state!=='ready'||!el||!host)return;
    // Sample the stage's ventricular signal at the time it actually drew.
    // One inherited value, used only by the shared thumbnail images: the
    // card, floor and flight machinery do not acquire a second clock.
    const media=window.matchMedia('(prefers-reduced-motion: reduce)');
    let unhear=()=>{};
    const listen=()=>{
      unhear();el.style.removeProperty('--atlas-beat-scale');
      unhear=media.matches?()=>{}:followDrawn(host,ms=>{
        const {vent}=beatSignals(ms/1000,config.heart.beat);
        const scale=(1-.05*vent).toFixed(4);
        if(el.style.getPropertyValue('--atlas-beat-scale')!==scale)el.style.setProperty('--atlas-beat-scale',scale);
      });
    };
    listen();media.addEventListener('change',listen);
    return()=>{unhear();media.removeEventListener('change',listen);el.style.removeProperty('--atlas-beat-scale')};
  },[upcoming,atlas.state]);
  const stop=()=>{motion.current.forEach(a=>a.cancel());motion.current=[]};
  function remember(el:HTMLDivElement){
    // Sample the currently painted positions, even halfway through another
    // move. Only then cancel it. No cloned cards or second set of links.
    origin.current=Array.from(el.children,c=>c.getBoundingClientRect());stop();
    if(!detail)el.style.setProperty('--reading-height',el.clientHeight+'px');
  }
  function measure(){const el=rail.current;if(!el)return;setOffset(el.scrollLeft);setCanNext(el.scrollLeft+el.clientWidth<el.scrollWidth-1);setOverview(getComputedStyle(el).getPropertyValue('--arc-overview').trim()==='1')}
  function step(el:HTMLDivElement,dir:number){
    const cards=Array.from(el.querySelectorAll('a'));
    if(cards.length<2)return;
    const origin=cards[0].offsetLeft,stops=cards.map(link=>link.offsetLeft-origin);
    const to=dir>0?stops.find(x=>x>el.scrollLeft+1):stops.reverse().find(x=>x<el.scrollLeft-1);
    if(to!==undefined)el.scrollTo({left:to,behavior:'instant'});
  }
  function advance(dir:number){
    const el=rail.current;if(!el)return;
    if(overview&&list.length>1){
      const current=selected??Math.max(0,Array.from(el.children).indexOf(document.activeElement as Element));
      const next=Math.min(list.length-1,Math.max(0,current+dir));
      if(detail&&selected===next)return;
      remember(el);setSelected(next);return;
    }
    step(el,dir);
  }
  function showAll(){
    const el=rail.current;if(!el||selected===null)return;
    remember(el);setSelected(null);
  }
  useLayoutEffect(()=>{
    const el=rail.current;if(!el)return;
    const from=origin.current;
    if(from){
      const cards=Array.from(el.children) as HTMLAnchorElement[];
      const count=Math.min(5,cards.length),start=Math.min(selected??0,cards.length-count);
      el.scrollTo({left:cards[start].offsetLeft-cards[0].offsetLeft,behavior:'instant'});
      (selected===null?nextButton.current:cards[selected])?.focus({preventScroll:true});
      const ends=cards.map(c=>c.getBoundingClientRect());
      const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
      const snap=config.motion.tokens['S-snap'].aboutMs,easing=getComputedStyle(el).getPropertyValue('--ease').trim();
      motion.current=cards.map((c,i)=>{
        const a=from[i],b=ends[i],dx=a.x+a.width/2-b.x-b.width/2,dy=a.y+a.height/2-b.y-b.height/2;
        const frames=reduced?[{opacity:.72},{opacity:1}]:[
          {translate:dx+'px '+dy+'px',scale:a.width/b.width+' '+a.height/b.height},{translate:'0px 0px',scale:'1 1'}];
        return c.animate(frames,{duration:reduced?snap/2:config.motion.tokens['S-panel'].aboutMs,easing});
      });
      origin.current=null;
    }
    measure();
  },[selected]);
  useEffect(()=>stop,[]);
  useEffect(()=>{if(!overview&&detail){stop();setSelected(null)}},[overview,detail]);
  // The wheel listener must be non-passive; keep it bound only once while its
  // actions always see the current selection and viewport.
  const inspectWheel=useRef<(e:WheelEvent)=>boolean>(()=>false);
  useLayoutEffect(()=>{inspectWheel.current=e=>{
    if(!overview||e.ctrlKey)return false;
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    if(delta===0)return false;
    const now=performance.now(),dir=Math.sign(delta);
    if((dir<0&&(selected??0)===0)||(dir>0&&(selected??0)===list.length-1))return false;
    e.preventDefault();
    if(now-wheelAt.current>=config.motion.tokens['S-snap'].aboutMs)advance(dir);
    wheelAt.current=now;return true;
  }});
  useEffect(()=>{
    const el=rail.current!,ro=new ResizeObserver(measure);ro.observe(el);measure();
    const wheel=(e:WheelEvent)=>{if(inspectWheel.current(e)||e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
      if((e.deltaY>0&&el.scrollLeft+el.clientWidth<el.scrollWidth-1)||(e.deltaY<0&&el.scrollLeft>1)){e.preventDefault();el.scrollLeft+=e.deltaY*(e.deltaMode===1?16:1)}
    };
    el.addEventListener('wheel',wheel,{passive:false});
    return()=>{el.removeEventListener('wheel',wheel);ro.disconnect()};
  },[]);
  return <>{upcoming&&<p id="case-atlas-key" className={css.atlasKey}>{atlas.state==='unavailable'?'Atlas preview unavailable. Case details are still available.':'One shared atlas study · not individual patient anatomy.'}</p>}<div ref={rail} role="region" aria-label="Case gallery" aria-describedby={upcoming?'case-atlas-key':undefined} tabIndex={0} className={`${css.caseRail} ${gallery.rail}`}
    data-reading={detail||undefined} style={{'--arc-count':list.length,'--reader-count':Math.min(5,list.length)} as React.CSSProperties}
    onScroll={measure} onKeyDown={e=>{if(e.key==='Escape'&&detail){e.preventDefault();showAll()}else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();advance(e.key==='ArrowRight'?1:-1)}}}
    onPointerDown={e=>{suppress.current=false;if(e.pointerType==='mouse'&&e.button===0)drag.current={x:e.clientX,left:e.currentTarget.scrollLeft,active:false}}}
    onPointerMove={e=>{const dragState=drag.current;if(!dragState||!e.buttons)return;const distance=e.clientX-dragState.x;
      if(!dragState.active&&Math.abs(distance)>6){dragState.active=true;suppress.current=true;e.currentTarget.setPointerCapture(e.pointerId)}
      if(dragState.active&&!overview)e.currentTarget.scrollLeft=dragState.left-distance;
    }} onPointerUp={e=>{const d=drag.current;drag.current=null;if(d?.active&&overview)advance(e.clientX<d.x?1:-1)}} onPointerCancel={()=>{drag.current=null;suppress.current=false}}
    onClickCapture={e=>{if(suppress.current){e.preventDefault();e.stopPropagation();suppress.current=false}}}
  >{list.map((p,j)=><CaseCard key={p.slug} item={p} index={j} arc reading={selected===j} place={list.length>1?2*j/(list.length-1)-1:0} atlas={upcoming?atlas:undefined}/>)}</div>
    <div className={`${css.railControls} ${gallery.controls}`} onKeyDown={e=>{if(e.key==='Escape'&&detail){e.preventDefault();showAll()}}}><span>Case gallery <b>/</b> {String(list.length).padStart(2,'0')} records</span>{detail&&overview&&<button className={gallery.reset} onClick={showAll}>Show all cases</button>}<button aria-label="Previous cases" disabled={overview?(selected??0)===0:offset<1} onClick={()=>advance(-1)}><Arrow back/></button><button ref={nextButton} aria-label="Next cases" disabled={overview?(selected??0)>=list.length-1:!canNext} onClick={()=>advance(1)}><Arrow/></button></div>
  </>;
}
const ignore=()=>()=>{};
