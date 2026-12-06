import React,{act,isValidElement,useLayoutEffect} from 'react';
import {createRoot} from 'react-dom/client';
import {expect,it,vi} from 'vitest';
import {BEAT_LENGTH_MS} from '../core/beat-length';
import {config,demo,screenPath,type Case} from './routes';
import {BeatVisit,useBeat} from './beat';
import {BeatLine} from './BeatLine';
import {WaveTransport} from './Wave';

// React runs the real strip hooks, effects and controls. Read the range, speed
// and button the strip would paint; no layout engine or second time source.
it('preserves both strips across a keyed remount, but not a restart, case departure, held frame or capture',async()=>{
  const host=Object.assign(new EventTarget(),{dataset:{heartReady:'true'}}),sent:unknown[]=[];
  host.addEventListener('priorbeat:controls',e=>sent.push((e as CustomEvent).detail));
  const doc=Object.assign(new EventTarget(),{nodeType:9,getElementById:()=>host});
  const box=Object.assign(new EventTarget(),{ownerDocument:doc,nodeType:1,nodeName:'DIV',tagName:'DIV',namespaceURI:'http://www.w3.org/1999/xhtml'});
  const win=Object.assign(new EventTarget(),{HTMLIFrameElement:class{}});
  vi.stubGlobal('document',doc);vi.stubGlobal('window',win);vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);vi.stubGlobal('location',{search:''});
  const root=createRoot(box as unknown as HTMLElement),other=config.cases.list.find(p=>p.slug==='c-0419')!;
  type Control={value?:number;type?:string;'aria-label'?:string;children?:React.ReactNode;onChange?:(e:{target:{value:string}})=>void};
  let mark:Control={},speed:Control={},action='';
  function read(node:React.ReactNode){
    if(!isValidElement<Control>(node))return;
    if(node.type==='input'&&node.props.type==='range')mark=node.props;
    if(node.type==='select')speed=node.props;
    if(node.type==='button'&&['Pause wave','Play wave'].includes(node.props['aria-label']??''))action=node.props['aria-label']!;
    React.Children.forEach(node.props.children,read);
  }
  function Wave(){const strip=WaveTransport();useLayoutEffect(()=>{read(strip)});return null;}
  function Slice({patient}:{patient:Case}){const beat=useBeat(patient),strip=BeatLine({beat,trace:''});useLayoutEffect(()=>{read(strip)});return null;}
  function Room({patient,view,restart}:{patient?:Case;view:string;restart:number}){
    return <BeatVisit patient={patient} restart={restart}>{patient&&(view==='wave'?<Wave key={view+patient.slug+restart}/>:<Slice key={view+patient.slug+restart} patient={patient}/>)}</BeatVisit>;
  }
  const open=(p:Case|undefined,v:string,r=0)=>act(async()=>root.render(<Room patient={p} view={v} restart={r}/>));
  const draw=(ms:number)=>act(async()=>{host.dispatchEvent(new CustomEvent('priorbeat:drawn',{detail:{frame:{timeMs:ms}}}))});
  const seed={transport:'play',positionMs:212,speed:.25},change=(field:Control,n:number)=>act(async()=>field.onChange!({target:{value:String(n)}}));
  try{
    await open(demo,'wave');expect(mark.value).toBe(212);expect(sent.splice(0)).toEqual([seed]);
    await change(speed,.5);await draw(674.3);expect(mark.value).toBe(674);sent.length=0;
    await open(demo,'slice');expect([mark.value,speed.value,action]).toEqual([674,.5,'Pause wave']);expect(sent).toEqual([]);
    await draw(710);await open(demo,'wave');expect(mark.value).toBe(710);expect(sent).toEqual([]);
    await change(mark,487);expect(sent.splice(0)).toEqual([{transport:'pause',positionMs:487,speed:.5}]);
    await open(demo,'slice');await open(demo,'wave');expect([mark.value,speed.value,action]).toEqual([487,.5,'Play wave']);expect(sent).toEqual([]);
    await open(demo,'wave',1);expect([mark.value,speed.value,action]).toEqual([212,.25,'Pause wave']);expect(sent.splice(0)).toEqual([seed]);
    await open(other,'slice',1);expect([mark.value,speed.value]).toEqual([0,1]);expect(sent.splice(0)).toEqual([{transport:'play',positionMs:0,speed:1}]);
    await change(mark,199);sent.length=0;await open(undefined,'site');await open(other,'slice');expect(mark.value).toBe(0);
    expect(sent.splice(0)).toEqual([{transport:'play',positionMs:0,speed:1}]);
    for(const search of ['?studyFrame=19','?mode=capture']){
      await open(demo,'wave');await change(mark,333);sent.length=0;location.search=search;await open(demo,'wave');
      expect([mark.value,speed.value,action]).toEqual([212,.25,'Play wave']);expect(sent).toEqual([]);location.search='';
    }
    // Nothing mounted on a new screen may cancel or duplicate the original
    // late-renderer handshake. The first draw is answered with the seed once.
    await open(undefined,'site');host.dataset.heartReady='false';sent.length=0;
    await open(demo,'wave');await open(demo,'slice');expect(sent.splice(0)).toEqual([seed]);
    await draw(0);expect(sent.splice(0)).toEqual([seed]);await draw(405);expect(mark.value).toBe(405);expect(sent).toEqual([]);
  }finally{await act(async()=>root.unmount());vi.unstubAllGlobals();}
});

type E={kind:'picture';screen:string;ms:number;raw:number;visible?:number}|{kind:'command';data:Record<string,unknown>}|{kind:'leave';screen:string};
type PageLog=Window&{transportProof:E[]};
// Run alone, against the production dist. Measure scene pictures, not DOM polls,
// and listen before the first navigation so an immediate mount seek is not missed.
it.skipIf(!process.env.BEAT_HANDOFF_URL)('keeps the drawn phase, speed and paused scrub without issuing a remount command in either direction',async()=>{
  const {chromium}=await import('playwright-core');
  const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',
    args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
    p.setDefaultTimeout(75000);
    await p.addInitScript(length=>{
      const log:E[]=[];(window as PageLog).transportProof=log;
      document.addEventListener('priorbeat:drawn',e=>{
        const host=e.target as HTMLElement,raw=(e as CustomEvent).detail?.frame?.timeMs;
        if(host.id==='priorbeat-heart'&&Number.isFinite(raw)){const rec:Extract<E,{kind:'picture'}>={kind:'picture',screen:host.dataset.screen!,ms:raw%length,raw};
          log.push(rec);const field=document.querySelector<HTMLInputElement>('[data-beat-line] input[type="range"],[aria-label="Wave playback study"] input[type="range"]');
          if(field)queueMicrotask(()=>{rec.visible=Number(field.value)});}
      });
      document.addEventListener('priorbeat:controls',e=>{const d=(e as CustomEvent).detail;
        if(d&&('transport' in d||'positionMs' in d||'speed' in d))log.push({kind:'command',data:{...d}});},true);
    },BEAT_LENGTH_MS);
    const wave=screenPath('FI-4',demo),slice=screenPath('FI-9',demo),other=screenPath('FI-7',config.cases.list.find(c=>c.slug==='c-0419')!);
    const slider=p.getByRole('slider',{name:'Scrub wave time in milliseconds'}),speed=p.getByRole('combobox',{name:'Playback speed'});
    const seek=async(ms:number)=>{await slider.evaluate((e,value)=>{
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')!.set!.call(e,String(value));
      e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));},ms);
      await p.getByRole('button',{name:'Play wave',exact:true}).waitFor();expect(await slider.inputValue()).toBe(String(ms));};
    const visit=async(path:string)=>p.evaluate(path=>{
      const h=document.getElementById('priorbeat-heart')!,log=(window as PageLog).transportProof;
      const a=[...document.querySelectorAll<HTMLAnchorElement>('a[href]')].find(a=>a.pathname===path);
      if(!a)throw Error('Missing product link '+path);
      const i=log.push({kind:'leave',screen:h.dataset.screen!})-1;a.click();return i;
    },path);
    const pictures=async(screen:string,from:number)=>{
      // On a paused heart three ordinary requests redraw the held position;
      // none carries a transport command, beat time or synthetic drawn event.
      for(let n=1;n<=3;n++){await p.evaluate(()=>document.getElementById('priorbeat-heart')!.dispatchEvent(new CustomEvent('priorbeat:picture')));
        await p.waitForFunction(([s,i,k])=>(window as PageLog).transportProof.slice(Number(i)+1).filter(e=>e.kind==='picture'&&e.screen===s).length>=Number(k),[screen,from,n]);}
    };
    const report=async(start:number,returned:number,screen:string)=>{
      const all=await p.evaluate(()=>(window as PageLog).transportProof);
      const pic=(e:E):e is Extract<E,{kind:'picture'}>=>e.kind==='picture';
      const last=all.slice(0,start).filter(pic).at(-1)!,first=all.slice(returned+1).filter(pic).filter(e=>e.screen===screen).slice(0,3);
      const end=all.indexOf(first[2]),commands=all.slice(start,end+1).filter(e=>e.kind==='command');
      return {last:last.ms,first:first.map(e=>e.ms),visible:first.map(e=>e.visible),raw:[last.raw,...first.map(e=>e.raw)],commands};
    };
    await p.goto(process.env.BEAT_HANDOFF_URL+wave+'?tier=balanced');
    await p.locator('#priorbeat-heart[data-heart-ready="true"][data-surface-detail="full"]').waitFor();
    await speed.selectOption('0.5');await seek(361);await p.getByRole('button',{name:'Play wave',exact:true}).click();
    const away=await visit(slice);await p.locator('main[data-screen="FI-9"]').waitFor();await pictures('FI-9',away);
    const back=await visit(wave);await pictures('FI-4',back);
    const moving=await report(away,back,'FI-4'),movingSpeed=await speed.inputValue();
    const again=await visit(slice);await pictures('FI-9',again);await speed.selectOption('0.5');await seek(487);
    const pausedAt=await visit(wave);await pictures('FI-4',pausedAt);
    const paused=await report(pausedAt,pausedAt,'FI-4');
    const visible={position:await slider.inputValue(),speed:await speed.inputValue(),paused:await p.getByRole('button',{name:'Play wave',exact:true}).count()};
    console.log('FI-4 / FI-9 / FI-4 playing',JSON.stringify(moving),'speed',movingSpeed);
    console.log('FI-9 / FI-4 paused',JSON.stringify(paused),'visible',JSON.stringify(visible));
    // Same tab and renderer, not a document reload: leaving the case must drop its handoff.
    const change=async(path:string)=>p.evaluate(next=>{history.pushState({},'',next);window.dispatchEvent(new PopStateEvent('popstate'));},path);
    const start=await p.evaluate(()=>(window as PageLog).transportProof.length);
    await change(other);await p.locator('main[data-screen="FI-7"]').waitFor();await p.getByRole('button',{name:'Pause wave',exact:true}).waitFor();
    const otherSpeed=await speed.inputValue();await change(wave);await p.locator('main[data-screen="FI-4"]').waitFor();await speed.waitFor();
    const seeds=(await p.evaluate(()=>(window as PageLog).transportProof)).slice(start).filter(e=>e.kind==='command').map(e=>e.data);
    expect.soft(moving.commands,'same-case commands, playing round trip').toEqual([]);
    expect.soft(moving.raw.slice(1).every((v,i)=>v>=moving.raw[i]),'scene time must not rewind').toBe(true);
    expect.soft(movingSpeed).toBe('0.5');expect.soft(paused.commands,'same-case commands, paused return').toEqual([]);
    expect.soft(moving.visible,'Wave scrubber matches the three returned pictures').toEqual(moving.first.map(Math.round));
    expect.soft(paused.first.map(Math.round)).toEqual([487,487,487]);expect.soft(visible).toEqual({position:'487',speed:'0.5',paused:1});
    expect(otherSpeed).toBe('1');expect(seeds).toContainEqual({transport:'play',positionMs:0,speed:1});
    expect(seeds).toContainEqual({transport:'play',positionMs:config.cases.wren.playhead.position.value,speed:config.cases.wren.playhead.speed.value});
  }finally{await browser.close();}
},300000);
