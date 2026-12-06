import React,{useEffect,useRef} from 'react';
import {config, word,sectionPath} from '../app/routes';
import css from './room.module.css';
import {fixed} from '../app/panelLayout';
import {HairlineLayer} from '../app/hairlines';
import {registerWingOptics} from './wing-optics';

export function Mark() {
  return <a className={css.mark} href={sectionPath('S-1')} aria-label={config.brand.name+' home'}>
    <svg aria-hidden="true" viewBox="0 0 42 32"><path d="M2 19h8l7-15v24l8-21v16l4-9h11"/></svg>
    <span>{config.brand.name}</span>
  </a>;
}
export function Arrow({back=false}:{back?:boolean}) {
  return <svg aria-hidden="true" className={css.arrow} viewBox="0 0 24 24" style={{transform:back?'rotate(180deg)':undefined}}><path d="M4 12h15m-6-6 6 6-6 6"/></svg>;
}
export function Dialog({title,close,children,describedBy,onShow}:{title:string,close:()=>void,children:React.ReactNode,describedBy?:string,onShow?:(dialog:HTMLDialogElement)=>void}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=ref.current!;el.showModal();onShow?.(el);return ()=>el.close()},[]);
  return <dialog ref={ref} className={css.dialog} {...fixed('popover')} onCancel={close} aria-label={title} aria-describedby={describedBy} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div><header><span className={css.eyebrow}>{config.brand.name} / Workspace</span><button aria-label="Close dialog" autoFocus onClick={close}>Close ×</button></header>
    <h2>{title}</h2>{children}</div>
  </dialog>;
}
export function DemoChip({open}:{open:(invoker:HTMLButtonElement)=>void}) {
  return <button className={css.demo} {...fixed('notice')} aria-haspopup="dialog" onClick={e=>open(e.currentTarget)}><i aria-hidden="true"/>{word('demo-data')}</button>;
}
// React owns the slot, never the canvas subtree. Stable across Story updates.
const imperativeChildren={__html:''};
// An index on the existing floor-ring footprint, not another ellipse. Each
// mark stands upright in the projected room; it does not point radially out
// of the image like a clock hand. Nearer graduations catch more of the key.
const graduation=Array.from({length:48},(_,i)=>{
  const a=i*Math.PI/24,x=300+299*Math.cos(a),y=30+29*Math.sin(a);
  const len=(i%4===0?6.6:3.7)*(.75+.25*Math.sin(a));
  return <path key={i} d={`M${x.toFixed(2)} ${(y+len*.28).toFixed(2)}v-${len.toFixed(2)}`}
    strokeOpacity={(i%4===0?.8:.52)*(.8+.2*Math.sin(a))} vectorEffect="non-scaling-stroke"/>;
});
// The stage paints no caption in the application: its state is in its accessible name. The site's story keeps its own.
// The Stage claims nothing by itself: a call that passes `mark` claims that this figure's box is the stage.
export function Stage({useSlot,code,state,nativeHero=false,mark=false,caption}:{useSlot:(el:HTMLElement|null)=>void,code:string,state:string,nativeHero?:boolean,mark?:boolean,caption?:string}) {
  const figure=useRef<HTMLElement>(null);
  useEffect(()=>{if(mark&&code==='FI-4'&&figure.current)return registerWingOptics(figure.current)},[mark,code]);
  return <><figure ref={figure} className={css.stage} aria-label={'Heart workspace, '+state} {...(mark?fixed('stage'):{})}>
    {nativeHero?<div className={css.stageSlot} data-first-heart-slot={css.heart} ref={useSlot} suppressHydrationWarning dangerouslySetInnerHTML={imperativeChildren}/>:<div className={css.stageSlot} ref={useSlot}>
      {mark&&/^(FI|PL)-/.test(code)&&<svg aria-hidden="true" focusable="false" className={css.dialMarks} viewBox="0 0 600 60" preserveAspectRatio="none">{graduation}</svg>}
    </div>}
    {nativeHero&&<figcaption>{caption??<><span>Scene {code}</span><span>{state} <b> / </b> stand-in</span></>}</figcaption>}
  </figure>
  <HairlineLayer code={code} state={state}/></>;
}
