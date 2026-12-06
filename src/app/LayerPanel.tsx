import React,{useEffect,useId,useState} from 'react';
import {LAYERS,type Layer} from '../core/beat-controls';
import {config} from './routes';
import {control,heartHostId} from './sceneControls';
import {layerCaption} from './layerCaption';
import type {Marker} from './panelLayout';
import css from '../ui/room.module.css';
import styles from './layers.module.css';

// The phone has a separate, unchanged set of five marks.
export function LayerIcon({n}:{n:number}) {
  const paths=[
    'M3 19 C10 19 13 24 20 24 S32 12 41 16 M4 17 C12 17 14 21 21 21 S32 10 40 14',
    'M6 22 C9 15 13 14 17 15 S23 11 28 13 S33 20 39 22 M8 25 Q15 18 21 21 T36 25 M12 14 L18 11 L22 13 M26 17 L32 18',
    'M3 25 C10 13 14 10 20 18 S31 30 41 16 M3 22 C10 10 16 8 22 17 S33 26 41 13',
    'M21 31 Q18 18 27 4 M20 24 L12 18 L7 18 M21 18 L31 13 L34 7 M22 14 L15 11 L12 7 M29 14 L36 14 M15 20 L11 12',
    'M6 24 Q4 18 10 16 Q8 10 15 11 Q19 5 24 10 Q30 8 33 14 Q40 16 37 22 Q39 27 31 27 Q23 30 18 26 Q11 29 6 24 Z M10 19 Q14 16 17 19 M20 14 Q24 12 26 16 M24 22 Q27 17 31 20'
  ];
  return <svg className={css.layerIcon} viewBox="0 0 44 36" aria-hidden="true"><path d={paths[n]}/></svg>;
}

// Drawn in a shared 96 × 64 field; the surface, fissures and fine branches are local SVG.
function Specimen({name}:{name:Layer}){
  const key=useId().replace(/:/g,''),id=(s:string)=>key+s,paint=(s:string)=>'url(#'+id(s)+')';
  const thread='M2 32C19 22 29 18 42 27S66 54 94 28';
  const orb='M21 32C31 33 34 21 47 28S62 42 76 33';
  const trunk='M22 60C25 49 34 42 41 35S53 17 58 5';
  const branches=[
    'M33 44Q31 34 19 29L8 28M23 31L16 22M17 29L7 33M15 27L8 21',
    'M42 35Q42 26 33 18L26 12M36 21L36 12L33 6M30 16L21 16M28 14L26 7',
    'M51 22Q63 20 72 12L80 9M65 17L66 8M72 12L75 5M68 16L80 16',
    'M39 39Q57 38 68 31L84 26M64 34L66 25M74 29L79 20M73 30L85 33',
    'M32 46Q45 44 55 48L68 55M48 46L57 43M57 49L69 48M61 52L63 59',
    'M25 51Q19 43 7 44M15 44L10 38M17 46L8 51M52 18L48 7M49 10L45 6'
  ];
  const lobes=[[27,39,12,8,-35],[32,31,11,8,-52],[41,23,12,9,-20],[51,19,10,8,7],[61,18,8,8,28],[65,25,11,8,44],[61,35,12,9,-26],[50,41,12,9,-18],[37,44,12,8,-12],[47,32,12,10,-33]];
  const fat=name==='Fat';
  return <svg className={styles.specimen} viewBox="0 0 96 64" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id={id('orb')} cx=".34" cy=".22" r=".82"><stop stopColor="#d0bb9d"/><stop offset=".23" stopColor="#84694f"/><stop offset=".52" stopColor="#3e2d24"/><stop offset=".77" stopColor="#6b4028"/><stop offset=".94" stopColor="#bd8450"/><stop offset="1" stopColor="#473226"/></radialGradient>
      <radialGradient id={id('lobe')} cx=".31" cy=".25" r=".8"><stop stopColor={fat?'#ffd293':'#dfbaaa'}/><stop offset=".29" stopColor={fat?'#e7a14b':'#c09986'}/><stop offset=".74" stopColor={fat?'#bf762f':'#9a735e'}/><stop offset="1" stopColor={fat?'#865020':'#644c40'}/></radialGradient>
      <filter id={id('bloom')} x="-40%" y="-90%" width="180%" height="280%"><feGaussianBlur stdDeviation="3"/></filter>
    </defs>
    {name==='Wave'&&<><circle cx="48" cy="31" r="27" fill={paint('orb')} stroke="#b89975" strokeWidth=".8"/><path d="M25 26Q30 11 42 10M29 22Q33 16 37 15" fill="none" stroke="#f4e3c9" strokeWidth="2.1" opacity=".8"/><path d={orb} fill="none" stroke="#ff9b42" strokeWidth="7" filter={paint('bloom')}/><path d={orb} fill="none" stroke="#ffc482" strokeWidth="2.8"/><path d={orb} fill="none" stroke="#fff1d2" strokeWidth="1.1"/><path d="M34 52Q49 59 63 48" fill="none" stroke="#dab18a" opacity=".7"/></>}
    {(name==='Scar'||fat)&&<g transform={fat?'rotate(-13 48 32)':'rotate(-5 48 32)'}>
      {lobes.map(([x,y,rx,ry,r],i)=><g key={i} transform={'rotate('+r+' '+x+' '+y+')'}><ellipse cx={x} cy={y} rx={rx} ry={ry} fill={paint('lobe')}/>{fat?<ellipse cx={x-3} cy={y-3} rx="2.1" ry="1.25" fill="#ffe1ae" opacity=".76"/>:<path d={'M'+(x-rx*.65)+' '+(y+1)+'q3 -6 8 -5t6 -2'} fill="none" stroke="#e1c0ae" strokeWidth="1.2" opacity=".7"/>}</g>)}
    </g>}
    {name==='Channels'&&<g fill="none" strokeLinecap="round"><path d={thread} stroke="#d88e42" strokeWidth="7" filter={paint('bloom')}/><path d={thread} stroke="#e99f53" strokeWidth="2.6"/><path d={thread} stroke="#ffe0a6" strokeWidth="1.2"/></g>}
    {name==='Vessels'&&<g fill="none" strokeLinecap="round" strokeLinejoin="round">{branches.map((d,i)=><path key={d} d={d} stroke={i%2?'#d7c6b8':'#e7d8ca'} strokeWidth={i%2?1.1:1.55}/>)}<path d={trunk} stroke="#b49e8c" strokeWidth="3.6"/><path d={trunk} stroke="#e8dace" strokeWidth="1.6"/></g>}
  </svg>;
}

const provenWave=new WeakSet<HTMLElement>();
export function useLayers(){
  const [snapshot,setSnapshot]=useState<{available:string,off:string,drawn:string|null}>({available:'',off:'',drawn:null});
  useEffect(()=>{
    const host=document.getElementById(heartHostId);if(!host)return;
    let readyScope:string|null=null,checkingShader=false,connected=true;
    const read=()=>{
      const d=host.dataset,state=d.heartState??'',off=d.layersOff??'',shown=(d.tissueLayers??'').split(' ');
      // A held frame lowers heartReady while it owes the next picture. Replacing
      // a known switch during that interval would steal focus before keyup.
      const scope=[d.case,d.screen,state].join('/');
      if(d.tissueFault)readyScope=null;
      else if(d.heartReady==='true')readyScope=scope;
      const ready=readyScope===scope;
      const waveRoute=d.screen==='FI-4'&&state==='wave';
      if(ready&&waveRoute&&shown.includes('wave'))provenWave.add(host);
      // The phone may have switched Wave off before this panel ever mounted.
      // With no visible wave to observe, ask the installed tissue shader for its
      // actual uniform slots. The older tissue implementation has neither.
      if(ready&&waveRoute&&off.split(' ').includes('Wave')&&!provenWave.has(host)&&!checkingShader){
        checkingShader=true;
        void import('../core/tissue-term').then(({termUniforms})=>{
          const slots=termUniforms();
          if('waveArrival' in slots&&'waveClock' in slots){provenWave.add(host);if(connected)read()}
        }).catch(()=>{/* No verified capability: leave the row informational. */});
      }
      const rules=config.heart.layers;
      const available=ready?[
        waveRoute&&provenWave.has(host)?'Wave':'',
        rules.scar.states.includes(state)?'Scar':'',
        rules.channels.states.includes(state)?'Channels':''
      ].filter(Boolean).join(' '):'';
      // The visible shell carries its own coronary crests and lipid lobules
      // (atlas-scene/tissue); tissueLayers lists only the variable overlays.
      const drawn=ready?['vessels','fat',...shown.filter(Boolean)].join(' '):null;
      setSnapshot(s=>s.available===available&&s.off===off&&s.drawn===drawn?s:{available,off,drawn});
    };
    const observer=new MutationObserver(read);
    observer.observe(host,{attributes:true,attributeFilter:['data-case','data-heart-ready','data-tissue-fault','data-screen','data-heart-state','data-tissue-layers','data-layers-off']});
    read();return ()=>{connected=false;observer.disconnect()};
  },[]);
  return snapshot;
}

export function Layers({layout}:{layout?:Marker}){
  const {available,off,drawn}=useLayers();
  const [held,setHeld]=useState<Layer|null>(null);
  return <section className={css.layers+' '+styles.panel} aria-label="Layer switches" {...layout}><div className={css.instrument}><i className={css.light}/> Display study</div><h2>Layers</h2>
    <div className={styles.rows}>{LAYERS.map(name=>{
      const live=available.split(' ').includes(name),on=!off.split(' ').includes(name);
      const caption=!live&&layerCaption(name,drawn);
      const subject=<><Specimen name={name}/><span className={styles.name}>{name}{caption&&<small>{caption}</small>}</span></>;
      return live?<button type="button" className={styles.row} key={name} role="switch" aria-checked={on} aria-label={name} data-held={held===name||undefined}
        onKeyDown={e=>{if(e.key===' '||e.key==='Enter')setHeld(name)}} onKeyUp={()=>setHeld(null)} onBlur={()=>setHeld(null)}
        onClick={()=>control({layer:name,enabled:!on})}>{subject}<span className={styles.lamp} aria-hidden="true"/></button>
        :<div className={styles.row} key={name}>{subject}</div>;
    })}</div></section>;
}
