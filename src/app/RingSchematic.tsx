import React from 'react';
import css from './RingSchematic.module.css';

// Equal symbols in a counting grid, not positions on a heart.
export function RingSchematic({count}:{count:number|null}){
  return <figure className={css.schematic}>
    <figcaption><strong>Ring schematic</strong><span>Position on the heart is not shown.</span></figcaption>
    {count!==null&&count>0&&count<=4
      ?<svg viewBox="0 0 100 100" width="100" height="100" fill="none" stroke="currentColor"
          strokeWidth="1.5" role="img" aria-label={count===1?'1 ring outline':count+' ring outlines'} focusable="false">
        {Array.from({length:count},(_,i)=><circle key={i} r="17"
          cx={count===1||(count===3&&i===2)?50:i%2===0?28:72}
          cy={count<=2?50:i<2?28:72}/>)}
      </svg>
      :<span>{count===null?'Ring count unavailable.':count===0?'No rings recorded.':'Ring count exceeds the schematic’s display range.'}</span>}
  </figure>;
}
