import React from 'react';
import {Layers} from '../app/LayerPanel';
import {demo,screenPath} from '../app/routes';
import {record} from '../copy/record';
import {usePlanExhibitLens} from './plan-exhibit-lens';
import exhibitCss from './plan-exhibit.css?inline';

export function PlanExhibit({active}:{active:boolean}){
  const ref=React.useRef<HTMLDivElement>(null),[expanded,setExpanded]=React.useState(false);
  usePlanExhibitLens(ref,active);
  const {rows}=record('PL-2',demo);
  return <div ref={ref} className="pb6-floor">
    <style>{exhibitCss}</style>
    <div className="pb6-stand pb6-layer-stand"><div data-plan-wing="left">
      <button className="pb6-layer-toggle" type="button" aria-expanded={expanded} aria-controls="pb6-layer-list" onClick={()=>setExpanded(!expanded)}>Layers <span aria-hidden="true">{expanded?'−':'+'}</span></button>
      <div id="pb6-layer-list" data-expanded={expanded||undefined} className="pb6-glass"><Layers/></div>
    </div></div>
    <div className="pb6-stand pb6-plan-stand"><div data-plan-wing="right">
      <section className="pb6-glass pb6-plan" aria-labelledby="pb6-plan-title"><h3 id="pb6-plan-title">Plan</h3>
        <dl>{rows.filter(row=>['Lines','Length','Points'].includes(row.key)).map(row=><div key={row.key}><dt>{row.key==='Length'?'Planned length':row.key}</dt><dd>{row.value}</dd></div>)}</dl>
      </section>
      <a className="pb6-run" href={screenPath('PL-3',demo)}><span>Run on twin</span> <span aria-hidden="true">→</span></a>
    </div></div>
  </div>;
}
