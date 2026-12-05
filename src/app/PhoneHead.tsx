import React from 'react';
import {type Case} from './routes';
import {Mark,DemoChip} from '../ui/chrome';
import css from '../ui/phone.module.css';
import {fixed} from './panelLayout';
// The head below the medium breakpoint. Row 1: the brand; the Screen index as an
// icon with its name for screen readers; at the right the patient's name and age,
// and under them the case number beside the Demo data mark. Row 2: the five
// stage words, the lit one moving with the stage. On Findings screens the three
// view words follow: in row 2 where the row holds both whole, else in a row 3.
// Everything else that used to stand in the head is in the sheet.
export type HeadLink={label:string,href:string,current:boolean};
type Props={patient?:Case,stages:HeadLink[],views:HeadLink[],open:(type:'index'|'demo',invoker:HTMLButtonElement)=>void};
export function PhoneHead({patient:p,stages,views,open}:Props){
  return <header className={css.head} data-phone-head={views.length?'views':'stages'} {...fixed('chrome')}>
    <div className={css.headTop}>
      <Mark/>
      <button type="button" className={css.index} onClick={e=>open('index',e.currentTarget)} aria-haspopup="dialog" aria-label="Screen index">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z"/></svg>
      </button>
      <div className={css.who}>
        {p&&<span className={css.whoName} data-head-name="true">{p.patient}, {p.age}</span>}
        <span className={css.whoCase}>{p&&<span data-head-case="true">{p.id}</span>}<DemoChip open={chip=>open('demo',chip)}/></span>
      </div>
    </div>
    <div className={css.headNavs}>
      <nav aria-label="Case stages">{stages.map(l=><a key={l.label} href={l.href} aria-current={l.current?'step':undefined}>{l.label}</a>)}</nav>
      {views.length>0&&<nav aria-label="Findings views" data-head-views="true">{views.map(l=><a key={l.label} href={l.href} aria-current={l.current?'page':undefined}>{l.label}</a>)}</nav>}
    </div>
  </header>;
}
