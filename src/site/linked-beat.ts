// Geometry, not elapsed time, advances this one-shot. The only mount in the
// moving path follows two successive, distinct layout samples of the actual
// revealed crest. That gives it a render opportunity; it is not presentation
// telemetry. The plateau is a partial upstroke, never a completed heartbeat.
export type OpeningLink={ready(mount:()=>void):void,light():void,dispose():void};
type State='level'|'lead'|'crest'|'crest-seen'|'lighting'|'tail'|'done';
export function beatSteps(change:(phase:'lead'|'crest'|'tail')=>void,retire:()=>void){
  let state:State='level',mount:(()=>void)|undefined,witness=-Infinity,skipped=false,disposed=false;
  const start=()=>{if(!mount||disposed)return;const once=mount;mount=undefined;state='lighting';once();};
  return {
    ready(job:()=>void){if(!disposed)mount=job;},
    sample(stamp:number,x:number|null,bypass:boolean){
      if(disposed||state==='done')return;
      if(bypass)skipped=true;
      if(skipped){if(state==='tail'){state='done';retire();}else start();return;}
      if(x===null){if(state==='crest-seen')state='crest';return;}
      if(state==='level'){state='lead';change('lead');}
      else if(state==='lead'&&x>=329.5&&mount){state='crest';change('crest');}
      else if(state==='crest'&&x>=365){witness=stamp;state='crest-seen';}
      else if(state==='crest-seen'){if(x<365)state='crest';else if(stamp>witness)start();}
      else if(state==='tail'&&x>=639.9){state='done';retire();}
    },
    light(){if(disposed||state!=='lighting')return;if(skipped){state='done';retire();}else{state='tail';change('tail');}},
    dispose(){disposed=true;mount=undefined;},get state(){return state;}
  };
}
export function linkFirstBeat(line:HTMLElement|null):OpeningLink{
  const mask=line?.querySelector?.<HTMLElement>('.pb-reveal-window'),stroke=line?.querySelector?.<SVGSVGElement>('.pb-registered');
  if(!line||!mask||!stroke){
    let active=true,started=false;
    return {
      ready(job){
        if(!active||started)return;
        if(document.documentElement.hasAttribute('data-opening-skipped')||matchMedia('(prefers-reduced-motion: reduce)').matches){started=true;job();}
        else throw Error('Opening waveform unavailable');
      },
      light(){if(active&&started){document.documentElement.setAttribute('data-opening-light','');line?.remove();}},
      dispose(){active=false;line?.remove();}
    };
  }
  const ink=stroke.querySelector<SVGPathElement>('path');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0,dead=false,finished=false,ready=false,intersect:DOMRectReadOnly|undefined;
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(([entry])=>{
    intersect=entry.intersectionRect;wake();
  },{threshold:[0,330/640,366/640,.999]}):undefined;
  observer?.observe(stroke);
  const end=()=>{if(finished)return;finished=true;observer?.disconnect();removeListeners();line.remove();document.dispatchEvent(new Event('pb:first-resolved'));};
  const steps=beatSteps(phase=>{line.dataset.phase=phase;},end);
  // The actual clip right edge moves over a counter-translated, stationary
  // 640-unit stroke. Reject hidden, unregistered or offscreen geometry.
  let crest:{x:number,y:number}|undefined;
  const edge=()=>{
    if(document.hidden||!line.isConnected)return null;
    // Sample the original stroke at its actual apex, not an invisible clock
    // marker. A level/missing path cannot authorize light on the motion path.
    if(!ink||typeof ink.getPointAtLength!=='function')return null;
    if(!crest)try{crest=ink.getPointAtLength(310+Math.hypot(20,12)+Math.hypot(15,26)+Math.hypot(20,45));}catch{return null;}
    if(Math.abs(crest.x-365)>.5||Math.abs(crest.y-19)>.5)return null;
    const r=line.getBoundingClientRect(),c=mask.getBoundingClientRect(),s=stroke.getBoundingClientRect();
    const x=r.left+crest.x*r.width/640,y=r.top+crest.y*r.height/100;
    if(r.width<2||r.height<2||x<0||x>innerWidth||y<0||y>innerHeight||x<c.left||y<c.top||y>c.bottom||
      Math.abs(s.left-r.left)>1||Math.abs(s.width-r.width)>1||Math.abs(s.top-r.top)>1||Math.abs(s.height-r.height)>1)return null;
    if(steps.state==='crest'||steps.state==='crest-seen'){
      const style=getComputedStyle(ink);
      if(style.visibility!=='visible'||style.display==='none'||style.stroke==='none'||Number(style.opacity)===0||
        Number(style.strokeOpacity)===0||parseFloat(style.strokeWidth)===0)return null;
      if(observer&&(!intersect||intersect.left>x||intersect.right<x||intersect.top>y||intersect.bottom<y))return null;
    }
    return 640*(c.right-r.left)/r.width;
  };
  const frame=(t:number)=>{raf=0;if(dead)return;
    const bypass=reduce.matches||document.documentElement.hasAttribute('data-opening-skipped');
    const x=bypass?null:edge();steps.sample(t,x,bypass);
    // Park at the first slope while the body is pending; invalid/hidden geometry
    // must not busy-poll or turn into time-based permission for a mount.
    if(steps.state!=='done'&&steps.state!=='lighting'&&x!==null&&!(steps.state==='lead'&&x>=329.5&&!ready))wake();
  };
  function wake(){if(!dead&&!finished&&!raf)raf=requestAnimationFrame(frame);}
  function settled(e:TransitionEvent){
    // IO reports area bands, not the apex. A fractionally clipped row on a
    // short display can keep the final area in the previous band. At the real
    // end of the mask travel, request a fresh intersection with *all* ancestor
    // clips intact. Neither the event nor the observer callback permits mount:
    // edge() still tests the path point on two distinct frame samples.
    if(observer&&e.target===mask&&e.propertyName==='transform'&&
       (steps.state==='crest'||steps.state==='crest-seen')){
      intersect=undefined;
      observer.unobserve(stroke!);observer.observe(stroke!);
    }
    wake();
  }
  function removeListeners(){
    document.removeEventListener('pb:opening-skipped',wake);document.removeEventListener('visibilitychange',wake);
    reduce.removeEventListener?.('change',wake);line?.removeEventListener?.('transitionend',settled);
  }
  document.addEventListener('pb:opening-skipped',wake);document.addEventListener('visibilitychange',wake);
  reduce.addEventListener?.('change',wake);line.addEventListener?.('transitionend',settled);
  wake();
  return {
    ready(job){ready=true;steps.ready(job);wake();},
    light(){
      if(dead||finished||steps.state!=='lighting')return;
      document.documentElement.setAttribute('data-opening-light','');
      steps.light();wake();
    },
    dispose(){dead=true;cancelAnimationFrame(raf);steps.dispose();end();}
  };
}
