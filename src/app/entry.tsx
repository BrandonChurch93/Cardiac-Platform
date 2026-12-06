import React,{useCallback,useEffect,useLayoutEffect,useReducer,useRef,useState,useSyncExternalStore} from 'react';
import {createRoot,hydrateRoot} from 'react-dom/client';
import {createPortal,flushSync} from 'react-dom';
import {config,guide,byCode,demo,resolveRoute,screens,sections,screenPath,word,type Route,type Section} from './routes';
import {Story} from '../site/Story';
import {Workspace} from './Workspace';
import {Dialog} from '../ui/chrome';
import {signed} from '../copy/record';
import {CaseContext} from './SessionPanels';
import {emptyBook,type Book} from './caseSession';
import {wallBookReducer} from './wallPoint';
import {bindReplay,planScreen,replayHeading,replayOf,runReceipts} from '../core/run-receipt';
import {caseAtlasSource,flyCaseAtlas} from './caseAtlasFlight';
import {chartScreenPoint,cuesFor,matchesGuidedChart,operate} from './guideActions';
import {guideAim} from './guideAim';
import {bringIntoView} from './aimIntoView';
import css from '../ui/room.module.css';
import {fixed} from './panelLayout';
import {heartShareVar} from './useSheetFit';
import {textFloor} from '../ui/text-floor';
import {frameFloor,frameFloorVar} from '../ui/frame-floor';
import {glassWeightVar} from '../ui/glass-text';
import {beatMotion as controlMotion} from './BeatAxis';
import './controlTips';
import {placeProductHeart,type HeartHooks} from '../core/early-hero';

export type ProductHooks=HeartHooks;
export type SceneDetail={screen:string,case:string,state:string,section:string};
type ShellDialog={kind:'index'|'demo',invoker:HTMLButtonElement};
const readRoute=()=>resolveRoute(location.pathname,location.hash);
const phoneQuery='(max-width:650px)';
const phoneSnapshot=()=>window.matchMedia(phoneQuery).matches;
const watchPhone=(notify:()=>void)=>{const m=window.matchMedia(phoneQuery);m.addEventListener('change',notify);return()=>m.removeEventListener('change',notify)};
export function Product({hooks,firstSite=false}:{hooks:ProductHooks,firstSite?:boolean}){
  const initialRoute=()=>firstSite?resolveRoute(config.routes.site,''):readRoute();
  const [book,dispatch]=useReducer(wallBookReducer,undefined,()=>{const r=initialRoute();return r.kind==='screen'&&r.patient?.slug===demo.slug?wallBookReducer(emptyBook(),{type:'enter',code:r.screen.code}):emptyBook()});
  const [route,setRoute]=useState<Route>(initialRoute),[active,setActive]=useState<Section>(()=>{const r=initialRoute();return r.kind==='site'?r.section:sections[0]}),[dialog,setDialog]=useState<ShellDialog|null>(null);
  const openDialog=(kind:ShellDialog['kind'],invoker:HTMLButtonElement)=>setDialog({kind,invoker});
  const dismissDialog=()=>{
    const invoker=dialog?.invoker;
    // Only explicit dismissal returns to the invoker. Route navigation and
    // history instead clear dialog state and focus the destination heading.
    // Remove the modal first: the real invoker is otherwise still inert.
    flushSync(()=>setDialog(null));
    if(invoker?.isConnected)invoker.focus({preventScroll:true});
  };
  const [guideIndex,setGuideIndex]=useState(-1),[playing,setPlaying]=useState(false);
  const phone=useSyncExternalStore(watchPhone,phoneSnapshot,()=>false);
  const handoffTools=phone&&route.kind==='screen'&&route.screen.code==='HO-3'&&route.patient?.slug===demo.slug?route.screen:null;
  const previousStage=useRef(''), anchor=useRef(''),initialFocus=useRef(true);
  const surface=useRef<HTMLDivElement>(null);
  const remaining=useRef({index:-1,ms:0,done:0}),origin=useRef<{book:Book,href:string}|null>(null),stepStart=useRef<Book|null>(null);
  const currentBook=useRef(book);currentBook.current=book;
  const pointer=useRef<HTMLSpanElement>(null),[issue,setIssue]=useState(''),[restart,setRestart]=useState(0);
  const heart=useRef<HTMLElement|null>(null);
  const pendingFlight=useRef<ReturnType<typeof caseAtlasSource>>(null);
  const slot=useCallback((el:HTMLElement|null)=>{
    if(!el)return;
    el.closest('#product')?.removeAttribute('data-static-site');
    heart.current=placeProductHeart(el,heart.current,hooks,css.heart,css.stamp);
  },[hooks]);
  function rememberStage(){if(route.kind==='screen'&&route.screen.group!=='SY')previousStage.current=config.groups.find(g=>g.code===route.screen.group)?.lights??''}
  const visit=(href:string,replace=false,fromGuide=false)=>{
    const url=new URL(href,location.href);rememberStage();
    if(!fromGuide){setPlaying(false);if(resolveRoute(url.pathname,url.hash).kind!=='screen')setGuideIndex(-1)}
    if(url.href!==location.href)history[replace?'replaceState':'pushState']({priorbeat:true,previousStage:previousStage.current},'',url);
    anchor.current=url.hash||'#s-1';const r=readRoute();dispatch(r.kind==='screen'&&r.patient?.slug===demo.slug?{type:'enter',code:r.screen.code}:{type:'leaveCaseScreen'});setRoute(r);setDialog(null);
  };
  const navigate=useRef(visit);navigate.current=visit;
  useEffect(()=>{
    const pop=()=>{setDialog(null);setPlaying(false);setGuideIndex(-1);previousStage.current=history.state?.previousStage??'';anchor.current=location.hash||'#s-1';const r=readRoute();dispatch(r.kind==='screen'&&r.patient?.slug===demo.slug?{type:'enter',code:r.screen.code}:{type:'leaveCaseScreen'});setRoute(r)};
    window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop);
  },[]);
  useLayoutEffect(()=>{
    if(route.kind==='site'){
      const code=(anchor.current||(firstSite&&initialFocus.current?location.hash:'')).slice(1).toLowerCase()||route.section.code.toLowerCase();
      // The signed-out document already has these native sections. A visitor
      // may have scrolled before the React bundle arrived; do not rewind them.
      const alreadyScrolled=firstSite&&initialFocus.current&&window.scrollY>0;
      const target=document.getElementById(code); if(target&&!alreadyScrolled)target.scrollIntoView({block:'start'});
      setActive(sections.find(s=>s.code.toLowerCase()===code)??route.section);
      if(!initialFocus.current)target?.querySelector<HTMLElement>('h1,h2')?.focus({preventScroll:true});
    }else {
      window.scrollTo(0,0);const pane=surface.current;pane?.scrollTo(0,0);
      if(!initialFocus.current)document.querySelector<HTMLElement>('[data-screen] h1')?.focus({preventScroll:true});
      // On very short phones the guided dock owns part of the viewport. Only
      // the automatic replay may frame its highlighted row; never scroll after
      // takeover or in response to a person inspecting the sheet.
      if(playing&&pane&&pane.clientHeight>0&&pane.scrollHeight>pane.clientHeight){
        const row=pane.querySelector('[aria-label="Wave findings"] [data-highlight="true"]');
        if(row)pane.scrollTop=Math.max(0,row.getBoundingClientRect().bottom+12-pane.getBoundingClientRect().bottom);
      }
    }
    initialFocus.current=false;anchor.current='';
  },[route]);
  useEffect(()=>{
    if(route.kind!=='site')return;
    let raf=0;
    const measure=()=>{raf=0;const top=window.innerHeight*.48;
      const match=sections.findLast(s=>{const e=document.getElementById(s.code.toLowerCase());return !!e&&e.getBoundingClientRect().top<=top})??sections[0];
      setActive(match);const hash='#'+match.code.toLowerCase();if(location.hash!==hash&&(location.hash||match!==sections[0]))history.replaceState(history.state,'',config.routes.site+hash);
    };
    const scroll=()=>{if(!raf)raf=requestAnimationFrame(measure)};
    window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',scroll);scroll();
    return()=>{cancelAnimationFrame(raf);window.removeEventListener('scroll',scroll);window.removeEventListener('resize',scroll)};
  },[route.kind]);
  useLayoutEffect(()=>{
    const siteCase=active.heartState==='flow'?byCode('FI-7').case:demo.slug;
    const scene:SceneDetail=route.kind==='screen'?{screen:route.screen.code,case:route.patient?.slug??'',state:route.screen.heartState,section:''}:{screen:route.kind==='site'&&active.opensOn?active.opensOn:'',case:route.kind==='site'?siteCase??demo.slug:'',state:active.heartState,section:active.code};
    if(heart.current){Object.assign(heart.current.dataset,{screen:scene.screen,case:scene.case,heartState:scene.state,section:scene.section});heart.current.dispatchEvent(new CustomEvent('priorbeat:scene',{detail:scene,bubbles:true}))}
    document.title=(route.kind==='screen'?route.screen.name:route.kind==='site'?active.headline:'Screen not found')+' | '+config.brand.name;
    const source=pendingFlight.current;pendingFlight.current=null;
    if(source&&heart.current)return flyCaseAtlas(source,heart.current);
  },[route,active]);
  // The host outlives the right pane (especially its phone sheet). Bind to the
  // committed book and route, not to the presence of a panel or its DOM text.
  const runVersion=useSyncExternalStore(runReceipts.listen,runReceipts.snapshot,()=>0);
  const lastStarted=useRef(0);
  const replayScreen=route.kind==='screen'?route.screen.code:'';
  const replay=planScreen(replayScreen)&&route.kind==='screen'&&route.patient?.slug===book.current?.caseId?replayOf(book.current,book.past).shown:null;
  useLayoutEffect(()=>{
    const h=heart.current;if(!h)return;
    bindReplay(h,replayScreen,replay);
    if(replay&&replay.id>lastStarted.current){lastStarted.current=replay.id;h.dispatchEvent(new CustomEvent('priorbeat:plan-start',{detail:replay.id}));}
    return ()=>{bindReplay(h,replayScreen,null);};
  },[replayScreen,replay,runVersion]);
  function play(){
    origin.current={book:currentBook.current,href:location.href};setIssue('');stepStart.current=null;
    remaining.current={index:0,ms:guide[0].ms,done:0};dispatch({type:'replay',code:guide[0].code});
    setGuideIndex(0);setPlaying(true);navigate.current(screenPath(guide[0].code,demo),false,true);
  }
  function restoreBeforeGuide(){const before=origin.current;if(!before)return;origin.current=null;stepStart.current=null;
    setPlaying(false);setGuideIndex(-1);setIssue('');dispatch({type:'restoreBook',book:before.book});navigate.current(before.href,true);
  }
  function restoreStep(){if(guideIndex<0||!stepStart.current)return;dispatch({type:'restoreBook',book:stepStart.current});
    remaining.current={index:guideIndex,ms:guide[guideIndex].ms,done:0};setIssue('');setRestart(x=>x+1);resume();}
  function resume(){if(guideIndex<0)return;const path=screenPath(guide[guideIndex].code,demo);if(location.pathname!==path)navigate.current(path,false,true);setPlaying(true)}
  useEffect(()=>{
    if(!playing||guideIndex<0)return;
    let active=true;
    const takeover=(e:Event)=>{
      const button=e.target instanceof Element&&e.target.closest('[aria-label="Guided case"] button');
      const dockActivation=button&&(e.type==='pointerdown'||e.type==='touchstart'||e instanceof KeyboardEvent&&['Enter',' '].includes(e.key));
      if(!dockActivation){active=false;setPlaying(false)}
    };
    const events=['pointerdown','keydown','wheel','touchstart'] as const;
    events.forEach(e=>window.addEventListener(e,takeover,{capture:true,passive:true}));
    if(remaining.current.index!==guideIndex){remaining.current={index:guideIndex,ms:guide[guideIndex].ms,done:0};stepStart.current=currentBook.current}
    if(!stepStart.current)stepStart.current=currentBook.current;
    const clock=remaining.current,scene=guide[guideIndex],start=performance.now(),duration=clock.ms,elapsed=scene.ms-duration;
    const timers:number[]=[];let last:Element|null=null;
    const stop=()=>{active=false;setIssue('This step changed or its calculation did not finish.');setPlaying(false)};
    const aim=(el:Element,c:ReturnType<typeof cuesFor>[number])=>{
      last?.removeAttribute('data-guide-active');last=el;el.setAttribute('data-guide-active','true');
      // On phones, a chart point is edited with its four numeric equivalents.
      // Frame their real shared bounds, not just the virtual pointer's SVG.
      const frame=el.matches('[data-guide-target="wall-chart"]')&&window.matchMedia('(max-width:650px)').matches
        ?el.closest('[data-wall-editor="editable"]')??el:el;
      frame.dispatchEvent(new CustomEvent(guideAim,{bubbles:true}));frame.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});const r=el.getBoundingClientRect();
      // A chart point outside the box that scrolls it: that box moves by the least that puts the pointer's ring whole in view, and the point is read again.
      let xy=chartScreenPoint(el,c);
      if(xy&&pointer.current&&bringIntoView(el,xy,pointer.current))xy=chartScreenPoint(el,c);
      if(pointer.current){pointer.current.style.transform='translate('+Math.round(xy?.x??r.left+Math.min(r.width*.75,r.width-12))+'px,'+Math.round(xy?.y??r.top+Math.min(r.height*.5,22))+'px)';pointer.current.style.opacity='1'}
    };
    const cues=cuesFor(guideIndex);
    for(let i=clock.done;i<cues.length;i++){const c=cues[i];
      const target=()=>surface.current?.querySelector<HTMLElement>('main[data-screen="'+scene.code+'"] '+c.selector);
      timers.push(window.setTimeout(()=>{const el=target();if(active&&el)aim(el,c)},Math.max(0,c.at-elapsed-280)));
      timers.push(window.setTimeout(()=>{if(!active)return;const el=target();const s=currentBook.current.current;
        if(!el||c.selector.includes('run-study')&&((scene.code==='PL-1'&&s?.selected!=='none')||(scene.code==='PL-3'&&(s?.selected!=='sketch'||!matchesGuidedChart(s.sketch))))||
           scene.code==='PL-4'&&(!s?.result||s.selected!=='sketch'||!matchesGuidedChart(s.sketch))){stop();return}
        aim(el,c);let ok=false;flushSync(()=>{ok=operate(el,c)});if(!ok){stop();return}clock.done=i+1;
      },Math.max(0,c.at-elapsed)));
    }
    timers.push(window.setTimeout(()=>{if(!active)return;
      if(guideIndex+1>=guide.length){setPlaying(false);setGuideIndex(-1);return}
      const next=guideIndex+1;setGuideIndex(next);navigate.current(screenPath(guide[next].code,demo),true,true);
    },duration));
    return()=>{active=false;timers.forEach(clearTimeout);clock.ms=Math.max(1,duration-(performance.now()-start));last?.removeAttribute('data-guide-active');if(pointer.current)pointer.current.style.opacity='0';events.forEach(e=>window.removeEventListener(e,takeover,true))};
  },[guideIndex,playing,restart]);
  const click=(e:React.MouseEvent)=>{if(e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.shiftKey||e.metaKey)return;
    const a=(e.target as Element).closest<HTMLAnchorElement>('a[href]');if(!a||a.target||a.hasAttribute('download'))return;
    const u=new URL(a.href);if(u.origin!==location.origin||resolveRoute(u.pathname,u.hash).kind==='unknown')return;e.preventDefault();pendingFlight.current=caseAtlasSource(a);visit(u.href);
  };
  const styles={...(route.kind==='screen'?{...controlMotion,'--control-fade':config.motion.reduced.fadeMs+'ms'}:{}),'--snap':config.motion.tokens['S-snap'].aboutMs+'ms','--ease':'cubic-bezier('+config.motion.tokens['E-out'].values.join(',')+')','--touch':config.layout.minTouchPx+'px','--text-min':textFloor(config.layout.text.minCapShare),[frameFloorVar]:frameFloor(config.layout.text.minCapShare),[glassWeightVar]:config.layout.text.weightOnGlass,[heartShareVar]:config.layout.phone.heartTopShare} as React.CSSProperties;
  return <CaseContext.Provider value={{book,dispatch,phoneChart:phone&&guideIndex<0,restoreBeforeGuide:origin.current?restoreBeforeGuide:undefined}}><div className={css.product} style={styles} onClick={click} data-guided={guideIndex>=0?'true':undefined} data-view={route.kind==='screen'?route.screen.view:active.heartState==='flow'?'flow':undefined}>
    <div ref={surface} className={css.surface}>
    {heart.current&&replay&&createPortal(<header data-plan-replay-header="" style={{position:'absolute',top:8,left:12,zIndex:1,pointerEvents:'none',color:'#f4eee5',background:'#24201fe8',padding:'5px 9px',borderRadius:3,fontSize:'max(12px,.78rem)',lineHeight:1.35}}>
      {replayHeading(replay)}<br/><small>{replay.key.selection==='none'?'No-cut baseline':'Applied plan · blue cut'}</small>
    </header>,heart.current.closest('[data-heart-stage]')??heart.current)}
    {route.kind==='site'?<Story nativeOpening={firstSite} active={active} slot={slot} open={chip=>openDialog('demo',chip)} play={play}/>:route.kind==='screen'?<Workspace key={route.screen.code+(route.patient?.slug??'')+restart} screen={route.screen} patient={route.patient} dockedTools={!!handoffTools} slot={slot} open={openDialog} play={play} previousStage={previousStage.current}/>:<main className={css.missing}><h1>Screen not found.</h1><p>This address is not part of this demo case.</p><a href={screenPath('IN-2')}>Return to cases</a></main>}
    </div>
    {guideIndex>=0&&<><span aria-hidden="true" ref={pointer} className={css.guidePointer} {...fixed('chrome')}/><aside aria-label="Guided case" className={css.guide} {...fixed('chrome')}><div className={css.guideSteps}>{config.guidedCase.steps.map(s=><i key={s.n} data-complete={s.n<=guide[guideIndex].step.n}/>)}</div><span className={css.guideWords}>{guide[guideIndex].step.caption}<small>{playing?word('take-over'):issue||'You have control.'}</small></span><button onClick={()=>playing?setPlaying(false):issue?restoreStep():resume()}>{playing?'Pause':issue?'Restore step':word('resume')}</button><button aria-label="Exit guided case" onClick={()=>{setPlaying(false);setGuideIndex(-1);setIssue('')}}>×</button></aside></>}
    {dialog&&<Dialog close={dismissDialog} title={dialog.kind==='demo'?word('demo-data'):'Screen index'}>{dialog.kind==='demo'?<><p>{config.brand.footLine}</p><p data-case-line="true">{config.cases.hospital} <b>/</b> {route.kind==='screen'&&route.patient?<>Invented case <b>/</b> {route.patient.id}</>:'Demo workspace'}</p><p>The case record is invented. Your sketch is tested for electrical loops in a simplified heart wall model. The result does not predict patient outcomes.</p><a className={css.creditLink} href="/credits/">Credits and licences <span aria-hidden="true">→</span></a></>:<><p>Jump to a screen in its featured demo case.</p><div className={css.indexGrid}>{config.groups.map(g=><section key={g.code}><h3>{g.code} / {byCode(g.code+'-1').name}</h3>{screens.filter(s=>s.group===g.code).map(s=><a href={screenPath(s.code)} key={s.code}><span>{s.code}</span> {s.name}</a>)}</section>)}</div><p data-signed-in="true">{signed.name} <b>/</b> {signed.role}</p></>}</Dialog>}
  </div></CaseContext.Provider>;
}
export function mountProduct(container:HTMLElement,hooks:ProductHooks={}) {
  if(container.hasAttribute('data-static-site')&&container.firstElementChild){
    const root=hydrateRoot(container,<Product hooks={hooks} firstSite/>);return ()=>{hooks.earlyHero?.dispose();root.unmount();};
  }
  const root=createRoot(container);root.render(<Product hooks={hooks}/>);return ()=>root.unmount();
}
