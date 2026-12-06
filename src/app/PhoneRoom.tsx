import React,{useId,useLayoutEffect,useRef,useState} from 'react';
import {config,word,type Case,type Screen} from './routes';
import {signed} from '../copy/record';
import {Arrow} from '../ui/chrome';
import {HairlineLayer} from './hairlines';
import css from '../ui/phone.module.css';
import {fixed,type Marker} from './panelLayout';
import {phoneKeys,type PhoneKeys} from './phoneKeys';
import {PhoneHead,type HeadLink} from './PhoneHead';
import {PhoneSheet} from './PhoneSheet';
import {LayerMarks,sceneMarks,type LayerMark} from './LayerMarks';
import {useLayers} from './LayerPanel';
import {BeatLine,BeatFacts} from './BeatLine';
import {type Beat} from './beat';
import {heartAimVar,heartFillVar,heartMeasure,heartMiddleVar} from './heartFit';
import {type SheetAt} from './sheetPosition';
// The application's room below the medium breakpoint, on a phone and on a tablet.
// One box as high as the window holds, top to bottom: the head; the heart, which
// keeps the top layout.phone.heartTopShare of the screen; the layer marks, on
// screens that have the Layers panel; the bottom line in one row; and the sheet,
// whose top at rest is at layout.phone.sheetRestTopShare and which rises to the
// heart's line and no further. The page is never longer than the window: what is
// long scrolls inside the sheet.
export const sheetRestVar='--sheet-rest';
export type Step={label:string,href:string};
export type FoldChip={id:string,name:string,marker:Marker,open:()=>void};
export type PhoneRoomProps={
  screen:Screen,patient?:Case,
  // Rows 2 and 3 of the head.
  stages:HeadLink[],views:HeadLink[],
  // The sheet's heading block: the group line and the page's one h1.
  group:string,title:string,
  // The one open panel, already marked as the sheet, and its name.
  panelName:string,panel:React.ReactNode,
  // Any other folded panel, as a chip at the stage's top right corner.
  chips:FoldChip[],
  // The layers the Layers panel lists, on screens that have it.
  layers:LayerMark[],
  // The heartbeat trace's path.
  trace:string,
  // The sheet's foot.
  previous?:Step,next?:Step,limits?:string,tools:React.ReactNode,beat:Beat,
  // The sheet's one mark, made by the room that draws this one (panelLayout.ts), and
  // a last row that stays put under what scrolls. Handed neither, nothing is drawn for them.
  sheetMark?:Marker,strip?:React.ReactNode,
  // A case list: the sheet stays at the heart's line and the bottom line stands above it.
  // Its heading carries what the list's own head row carries at the wider sizes: the
  // day beside the facility and, where the list has it, "Play the case" beside the h1.
  list?:boolean,play?:()=>void,
  slot:(el:HTMLElement|null)=>void,open:(type:'index'|'demo',invoker:HTMLButtonElement)=>void,
  keys?:PhoneKeys,
};
function SceneLayerMarks({layers}:{layers:LayerMark[]}){
  const scene=useLayers();
  return <LayerMarks layers={sceneMarks(layers,scene)}/>;
}
export function PhoneRoom({screen:s,patient:p,stages,views,group,title,panelName,panel,chips,layers,trace,previous,next,limits,tools,beat,sheetMark,strip,list=false,play,slot,open,keys=phoneKeys()}:PhoneRoomProps){
  const [moved,setAt]=useState<SheetAt>('rest'),at:SheetAt=list?'raised':moved;
  const raised=at==='raised'&&!list;
  // A folded panel's chip opens its panel in the sheet's panel box: the chip names that box and says its own panel is not open.
  const panelId=useId();
  // The pressed chip leaves the page with the press, so the focus would fall to the page's body. It goes to the
  // sheet's handle instead: in view at every size, named after the panel that has come up, and drawn with its ring
  // when the press was the keyboard's; the next Tab goes on into the sheet. A focus there does not move the sheet.
  const room=useRef<HTMLDivElement>(null),pressed=useRef<string|null>(null);
  useLayoutEffect(()=>{const id=pressed.current;if(!id)return;pressed.current=null;if(!chips.some(c=>c.id===id))room.current?.querySelector<HTMLElement>('[data-phone-sheet]>button')?.focus({preventScroll:true})});
  const place=<p className={css.place}><span>{config.cases.hospital}</span>{list&&<span>{config.cases.today}</span>}{p&&<span>{p.procedure} · {p.status}</span>}</p>;
  return <div ref={room} className={css.room} data-phone-room={at} data-room-list={list?'true':undefined} style={{[sheetRestVar]:keys.sheetRestTopShare,[heartAimVar]:keys.heartAimShare,[heartFillVar]:heartMeasure.outlineOverCanvas,[heartMiddleVar]:heartMeasure.middleBelowCanvasMiddle} as React.CSSProperties}>
    <PhoneHead patient={p} stages={stages} views={views} open={open}/>
    <main className={css.main} data-screen={s.code} data-wave={layers.length?'true':undefined}>
      <div className={css.stage} data-heart-stage={chips.length?'chips':'clear'}>
        <div className={css.slot} data-heart-slot="true"/>
        <figure className={css.heartBox} aria-label={'Heart workspace, '+s.heartState} {...(list?{}:fixed('stage'))}>
          <div className={css.heartSlot} ref={slot}/>
        </figure>
        {/* The labels are the figure's next sibling, outside its mask, as at the wider sizes. */}
        <HairlineLayer code={s.code} state={s.heartState}/>
        {chips.length>0&&<div className={css.folds}>{chips.map(c=><button key={c.id} type="button" className={css.fold} {...c.marker} aria-controls={panelId} aria-expanded={false} onClick={()=>{pressed.current=c.id;c.open()}}>{c.name} <span aria-hidden="true">+</span></button>)}</div>}
      </div>
      <div className={css.low} inert={raised}>
        {/* The band's painted rows in one box, which carries the band's one mark; the line inside carries none. */}
        <div className={css.band} data-band-rows="true" {...fixed('chrome')}>
          {layers.length>0&&<SceneLayerMarks layers={layers}/>}
          <BeatLine beat={beat} trace={trace} inBand/>
        </div>
      </div>
      {/* The group line and the title stand above the sheet's scrolling box. A list keeps its whole head row
          there; elsewhere the place line is the first thing that scrolls. */}
      <PhoneSheet name={panelName} at={at} move={setAt} keys={keys} panelId={panelId} held={list} mark={sheetMark} strip={strip} lead={list?undefined:place}
        heading={<>
          <div className={css.groupLine}>{group} <b>/</b> {s.view??'Overview'}</div>
          <h1 tabIndex={-1}>{title[0].toUpperCase()+title.slice(1)}</h1>
          {list&&place}
          {play&&<button type="button" className={css.listPlay} data-list-play="true" onClick={play}><span aria-hidden="true">▷</span> {word('play-the-case')}</button>}
        </>}
        foot={<>
          {previous&&next&&<nav className={css.steps} aria-label="Workflow steps"><a className={css.stepBack} href={previous.href}><Arrow back/>{previous.label}</a><a className={css.stepOn} href={next.href}>{next.label}<Arrow/></a></nav>}
          {tools}
          <BeatFacts beat={beat}/>
          <p className={css.footLine} data-foot-line="true">{config.brand.footLine}</p>
          {limits&&<a className={css.limits} href={limits}>Model limits</a>}
          <p className={css.signedLine}><span>{p?<>Invented case <b>/</b> {p.id}</>:'Demo workspace'}</span><span>{signed.name} <b>/</b> {signed.role}</span></p>
        </>}>{panel}</PhoneSheet>
    </main>
  </div>;
}
