import React,{useCallback,useEffect,useId,useLayoutEffect,useRef} from 'react';
import css from '../ui/phone.module.css';
import {phoneKeys,type PhoneKeys} from './phoneKeys';
import {sheetMotion,reducedMotion} from './phoneMotion';
import {dragged,guideAimed,guideLeft,keyed,offsetAt,openRow,other,plainFoot,pressed,raisedRoom,released,restHolds,sheetBox,standing,stripToggled,type Line,type SheetAt} from './sheetPosition';
import {usePictureFit} from './pictureFit';
import type {Marker} from './panelLayout';
// The guide says where it is about to aim: an event on the target, sent before the guide scrolls
// to it and reads its box (entry.tsx aim; the word is guideAim.ts's). The sheet answers before the event returns.
import {guideAim} from './guideAim';
// The sheet below the medium breakpoint: flat, risen from the bottom, with a
// handle. It has two positions (sheetPosition.ts) and its height is all that
// changes between them, so no part of it ever lies below the window; what does
// not fit scrolls inside it. The handle is a button: pressed, it switches
// position; dragged, the sheet follows the hand one to one and, let go, keeps its
// speed and settles on the nearer position; by key it moves with no motion. With
// reduced motion travel becomes a fade of motion.reduced.fadeMs. Opening its last
// row raises it, and closing that row returns it to rest unless the visitor had
// raised it (sheetPosition.ts stripToggled); lowered by the visitor, it closes that row.
// While that row is open the handle stays whole in view, and so does the sheet's heading
// wherever the room under it holds the row's summary and one whole control: the row takes
// what the sheet has left below the heading and scrolls for the rest. Where that room is
// too small (a short window) the heading gives way until the row is closed (sheetPosition.ts openRow).
// At rest nothing is cut: where the resting sheet cannot hold the closed row whole under its
// heading, the row is not shown at rest; the sheet rises when the focus reaches the row, and
// the row is whole when the sheet is raised (sheetPosition.ts restHolds).
// In the guided case the sheet rises before the guide aims at a target its resting body cannot
// hold whole, stays up between the targets of one screen, and lowers when the guide ends unless
// the visitor moved it meanwhile (sheetPosition.ts guideAimed, guideLeft). A new screen draws a
// new sheet, at rest.
// A lit row (the wave's findings mark one) is whole in the resting sheet without a touch: where the
// resting body cannot show it from the top, the body stands scrolled by the least that shows it whole,
// taken on to a line's edge so that no line of text is cut under the handle (sheetPosition.ts standing).
// It stands so on arrival and each time the sheet comes back to rest, with no motion, and is back at
// the top when the sheet is raised. A body the visitor has put a hand, the wheel or a key to is the
// visitor's until the sheet next comes to rest: it is not moved under the hand. The rule acts where the
// list has brought its lit row to its own top (the phone widths, room.module.css); where the list keeps
// its order the sheet arrives at the top, as before. In the guided case, where the resting body is lower
// than the row, the sheet arrives raised, as it is for any target the guide aims at that does not fit.
export const sheetOffsetVar='--sheet-offset';
// The window's bottom safe inset, a length the style sheet registers (phone.module.css).
export const sheetSafeVar='--safe-inset';
// The height an open last row may take, where its whole content does not fit (phone.module.css reads it).
export const sheetRowVar='--sheet-row';
// Set to "away" on the sheet while its heading has given way to an open last row (phone.module.css reads it).
export const sheetHeadingAttr='data-sheet-heading';
// Set to "away" on the sheet where its closed last row is not shown at rest (phone.module.css reads it).
export const sheetRowAttr='data-sheet-row';
// The guided case is on while a box above the sheet carries this (entry.tsx).
export const guidedAttr='data-guided';
// The lit row inside the sheet's body (Wave.tsx marks it).
export const litRow='[data-highlight="true"]';
type How='rise'|'lower'|'settle'|'key'|'aim';
type By='visitor'|'row'|'guide';
type Props={name:string,at:SheetAt,move:(at:SheetAt)=>void,heading:React.ReactNode,children:React.ReactNode,foot:React.ReactNode,panelId?:string,
  // A sheet that stays at the heart's line (the case lists): it has no handle, since it has nowhere to go.
  held?:boolean,keys?:PhoneKeys,
  // The sheet is one surface and carries one mark: the one the room hands it
  // (panelLayout.ts makes it). Handed none, it carries none; it writes none of its own.
  mark?:Marker,
  // A last row that stays put under the box that scrolls (the handoff working copy on a phone).
  strip?:React.ReactNode,
  // The first thing in the box that scrolls, above the panel (the room's place line). The heading itself
  // stands above that box, right under the handle, so nothing scrolls under the title.
  lead?:React.ReactNode};
export function PhoneSheet({name,at,move,heading,children,foot,panelId,held=false,keys=phoneKeys(),mark,strip,lead}:Props){
  const sheet=useRef<HTMLElement>(null),body=useRef<HTMLDivElement|null>(null),head=useRef<HTMLElement>(null),bodyId=useId();
  // The last row, and whether opening it is what raised the sheet.
  const row=useRef<HTMLDivElement>(null),lifted=useRef(false);
  // Whether the guide is what raised the sheet, and the rise it is still drawing.
  const guided=useRef(false),rising=useRef<Animation|null>(null);
  const hand=useRef<{id:number,y:number,offset:number,now:number,lastY:number,lastNow:number,speed:number,moved:number}|null>(null),byHand=useRef(false);
  const safeInset=(el:Element=sheet.current!)=>{const safe=parseFloat(getComputedStyle(el).getPropertyValue(sheetSafeVar));return Number.isFinite(safe)?safe:0};
  const box=(el:Element=sheet.current!)=>{
    // The shares are of the window's height, as in the style sheet, also where a guide bar or strip shortens the room.
    const safe=parseFloat(getComputedStyle(el).getPropertyValue(sheetSafeVar));
    return sheetBox(el.ownerDocument.documentElement.clientHeight,keys.heartTopShare,keys.sheetRestTopShare,Number.isFinite(safe)?safe:0);
  };
  // A figure in the body is never taller than the body with the sheet raised to its highest stop (the lead,
  // 6:59 PM MT, 5 December 2026): each canvas figure is told the side its picture may take (pictureFit.ts) from
  // that room, read from the boxes as they stand and the sheet's own sum, the same wherever the sheet is, so the
  // picture does not change size as the sheet moves. A held sheet has one stop: its top is where it stands.
  // The body is given its sheet as its parent: it is mounted before the sheet's own ref is set.
  // The guide's bar takes room from the sheet's window and never from what the sheet holds (the lead, 8:34 PM MT,
  // 5 December 2026): the body's foot is taken where it stands with nothing under the sheet (plainFoot), so the
  // figure is the same size under the guide as plain, and where it is then taller than the window the body scrolls it.
  const raisedBody=(inner:HTMLElement)=>{const el=inner.parentElement!,here=el.getBoundingClientRect(),b=inner.getBoundingClientRect(),screen=el.ownerDocument.documentElement.clientHeight;
    return raisedRoom(held?here.top:box(el).raisedTop,b.top-here.top,plainFoot(b.bottom,here.bottom,screen),screen-safeInset(el))};
  const fit=usePictureFit(true,raisedBody),bodyRef=useCallback((el:HTMLDivElement|null)=>{body.current=el;fit(el)},[fit]);
  // Where the body stands for its lit row with the sheet at `to`: how far it is scrolled. 0 where there is no lit
  // row or the body shows it whole from the top; null where the body at `to` is lower than the row. All of it is
  // read from the boxes as they stand: the sheet's top at `to` is a sum (sheetBox), the handle and the heading above
  // the body keep their height, the body's foot does not move, and the body is seen down to the window's bottom safe line. The
  // lines of text are the boxes of the body's own text, line by line; text that is not drawn has none.
  // `theirs`: the visitor or the guide has moved the body, or has a hand on it, since it last came to stand.
  const stood=useRef(0),theirs=useRef(false);
  // `last`: where the body stood when it last told of a move. The browser tells of a move only when it next draws, so
  // while a focus arrives this is still the place before the browser brought the focused thing into view.
  const last=useRef(0);
  const stand=(to:SheetAt):number|null=>{
    const el=sheet.current,inner=body.current,row=inner?.querySelector(litRow);if(!el||!inner||!row||held)return 0;
    // The list has brought the row to its top: no other row of the list starts above it.
    const rowTop=row.getBoundingClientRect().top;
    if([...(row.parentElement?.children??[])].some(c=>c!==row&&c.getClientRects().length>0&&c.getBoundingClientRect().top<rowTop-0.5))return 0;
    const here=el.getBoundingClientRect(),b=inner.getBoundingClientRect(),place=box(),top=(to==='rest'?place.restTop:place.raisedTop)+(b.top-here.top);
    const edge=Math.min(b.bottom,el.ownerDocument.documentElement.clientHeight-safeInset()),from=b.top-inner.scrollTop,r=row.getBoundingClientRect();
    const lit={top:r.top-from,bottom:r.bottom-from},most=inner.scrollHeight-(b.bottom-top);
    if(lit.bottom<=edge-top)return 0;
    const lines:Line[]=[],walk=el.ownerDocument.createTreeWalker(inner,NodeFilter.SHOW_TEXT),range=el.ownerDocument.createRange();
    for(let n=walk.nextNode();n;n=walk.nextNode()){
      if(!n.nodeValue?.trim())continue;
      // Text kept for screen readers alone stands in a box of one px: it is not a line anyone sees.
      let seen=true;for(let p=n.parentElement;seen&&p&&p!==inner;p=p.parentElement)seen=p.offsetHeight>1||p.getClientRects().length>1;
      if(!seen)continue;
      range.selectNodeContents(n);
      for(const c of range.getClientRects())if(c.height>0&&c.width>0)lines.push({top:c.top-from,bottom:c.bottom-from});
    }
    return standing(lit,lines,edge-top,most);
  };
  // Closes the last row. `mind`: a focus inside it goes to its summary; where the row is not shown at
  // rest, to the sheet's handle instead, which is (the lead, 2:37 AM MT, 5 December 2026).
  const shut=(mind:boolean)=>row.current?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach(d=>{
    const had=mind&&d.contains(d.ownerDocument.activeElement);d.open=false;
    if(had)(sheet.current?.getAttribute(sheetRowAttr)==='away'?sheet.current.querySelector<HTMLElement>(':scope>button'):d.querySelector<HTMLElement>(':scope>summary'))?.focus({preventScroll:true});
  });
  function go(to:SheetAt,how:How,by:By='visitor'){
    const el=sheet.current!,from=el.getBoundingClientRect().height;let after:(()=>void)|null=null;
    // Moved by the visitor, the sheet is the visitor's: closing the last row moves it no more. Lowered
    // by the visitor, it closes that row: at rest an open row would stand cut by the window's bottom.
    // A focus that was inside the row goes to the row's summary: it is never left on a control that is not drawn.
    // Lowered by the guide's ending, it closes that row for the same reason.
    if(by!=='row'){lifted.current=false;if(to==='rest')shut(true)}
    if(by==='visitor')guided.current=false;
    el.getAnimations().forEach(a=>a.cancel());rising.current=null;
    if(how==='key'){el.style.transition='none'}
    else if(reducedMotion()){
      el.style.transition='none';
      if(to!==at||el.style.getPropertyValue(sheetOffsetVar))el.animate([{opacity:0},{opacity:1}],{duration:sheetMotion.fadeMs,easing:'linear'});
    }else if(how==='aim'){
      // The guide reads the target's box as soon as this returns, so the sheet takes its new top in
      // layout at once; the rise is drawn from the old height to the new one after the guide has read.
      el.style.transition='none';
      after=()=>{
        const height=el.getBoundingClientRect().height;
        if(el.dataset.sheetAt!==to||el.style.getPropertyValue(sheetOffsetVar)||height===from||typeof el.animate!=='function')return;
        try{rising.current=el.animate([{height:from+'px'},{height:height+'px'}],{duration:sheetMotion.rise.ms,easing:sheetMotion.rise.easing})}catch{rising.current=null}
      };
    }else{
      const {ms,easing}=sheetMotion[how];
      el.style.transition='height '+ms+'ms '+easing;
    }
    el.style.removeProperty(sheetOffsetVar);
    el.dataset.sheetAt=to;
    if(body.current){
      // At rest the body stands where its lit row is whole (0 where it has none). Raised, it is back at the
      // top, unless the visitor scrolled it meanwhile: then it is left where the visitor put it.
      if(to==='rest'){stood.current=stand('rest')??0;body.current.scrollTop=stood.current;theirs.current=false}
      else{if(stood.current&&!theirs.current)body.current.scrollTop=0;stood.current=0}
    }
    move(to);
    if(after)queueMicrotask(after);
  }
  const down=(e:React.PointerEvent<HTMLButtonElement>)=>{
    if(e.button!==0&&e.pointerType==='mouse')return;
    e.currentTarget.setPointerCapture(e.pointerId);
    hand.current={id:e.pointerId,y:e.clientY,offset:offsetAt(at,box()),now:e.timeStamp,lastY:e.clientY,lastNow:e.timeStamp,speed:0,moved:0};
  };
  const drag=(e:React.PointerEvent<HTMLButtonElement>)=>{
    const h=hand.current;if(!h||h.id!==e.pointerId)return;
    const by=e.clientY-h.y;h.moved=Math.max(h.moved,Math.abs(by));
    if(e.timeStamp>h.lastNow){h.speed=(e.clientY-h.lastY)/(e.timeStamp-h.lastNow);h.lastY=e.clientY;h.lastNow=e.timeStamp}
    // A press that has not left the handle's own touch size is not a drag yet.
    if(pressed(h.moved,keys.minTouchPx/4))return;
    const el=sheet.current!;
    el.style.transition='none';
    el.style.setProperty(sheetOffsetVar,dragged(h.offset,by,box())+'px');
  };
  const up=(e:React.PointerEvent<HTMLButtonElement>)=>{
    const h=hand.current;if(!h||h.id!==e.pointerId)return;
    hand.current=null;byHand.current=true;setTimeout(()=>{byHand.current=false});
    if(e.type==='pointercancel'){go(at,'settle');return}
    if(pressed(h.moved,keys.minTouchPx/4)){const to=other(at);go(to,to==='raised'?'rise':'lower');return}
    const b=box();
    go(released(dragged(h.offset,e.clientY-h.y,b),e.timeStamp-h.lastNow>sheetMotion.coastHalfLifeMs?0:h.speed,sheetMotion.coastHalfLifeMs,b),'settle');
  };
  // The last row opened or closed. A details' toggle event does not bubble, so it is caught on its way down.
  useEffect(()=>{
    const el=row.current;if(!el)return;
    const toggled=(e:Event)=>{
      if(!(e.target instanceof HTMLDetailsElement))return;
      const now=sheet.current!.dataset.sheetAt==='raised'?'raised':'rest',{to,lifted:did}=stripToggled(e.target.open,now,lifted.current);
      // Open, the row stands right under the heading: the box above it is at its top, and so is the row
      // (a row squeezed while closed can have scrolled a px under the tap that opens it).
      if(e.target.open){if(body.current)body.current.scrollTop=0;el.scrollTop=0}
      lifted.current=did;if(to)go(to,to==='raised'?'rise':'lower','row');
    };
    el.addEventListener('toggle',toggled,true);return ()=>el.removeEventListener('toggle',toggled,true);
  });
  // The guided case. The guide's aim: for a target inside the sheet's scrolling box that the resting
  // box cannot hold whole, the sheet is at its raised top before the event returns. A second aim while
  // that rise is still drawn reads the box where it stays, and the drawing goes on. The guide
  // ended (its mark left the page above the sheet): a sheet the guide raised goes back to rest.
  // One watcher for the sheet's whole life: a watcher made again at every drawing would drop the
  // very change it waits for when the page redraws the sheet as the guide ends.
  const moveNow=useRef(go);moveNow.current=go;
  useEffect(()=>{
    const el=sheet.current,inner=body.current;if(!el||!inner||held)return;
    const now=():SheetAt=>el.dataset.sheetAt==='raised'?'raised':'rest';
    const aimed=(e:Event)=>{
      const target=e.target;if(!(target instanceof Element)||!inner.contains(target))return;
      // The guide is about to scroll the body to its target: from here the body stands where the guide puts it.
      theirs.current=true;
      // A rise still being drawn is taken off for the read, so the guide reads the box where it stays,
      // and put back at the same moment of its time before the next frame is drawn: no jump is seen.
      const drawn=rising.current,since=drawn&&drawn.playState==='running'?drawn.currentTime:null;
      if(drawn&&since===null)rising.current=null;
      if(since!==null)drawn!.cancel();
      const {to,byGuide}=guideAimed(now(),target.getBoundingClientRect().height,inner.clientHeight,guided.current);
      if(to)moveNow.current(to,'aim','guide');
      else if(since!==null)queueMicrotask(()=>{
        if(rising.current!==drawn)return;
        try{drawn!.play();drawn!.currentTime=since}catch{rising.current=null}
      });
      guided.current=byGuide;
    };
    el.addEventListener(guideAim,aimed);
    const left=()=>{
      if(el.closest('['+guidedAttr+']'))return;
      const to=guideLeft(now(),guided.current);guided.current=false;
      if(to)moveNow.current(to,'lower','guide');
    };
    const watch=typeof MutationObserver==='function'?new MutationObserver(left):null;
    watch?.observe(el.ownerDocument.body,{attributes:true,attributeFilter:[guidedAttr],subtree:true});
    return ()=>{el.removeEventListener(guideAim,aimed);watch?.disconnect()};
  },[held]);
  // Arrival: the body stands for its lit row as soon as it is drawn, and again when the page's fonts have come
  // or the body's content changes its box (a late font moves the lines, and the browser then shifts the body by
  // itself to keep its place). A body that is theirs is not moved. In the guided case a resting body lower than
  // the row raises the sheet, the guide's doing, with no motion; the raised body then stands by the same rule.
  useLayoutEffect(()=>{
    const el=sheet.current,inner=body.current;if(!el||!inner||held)return;
    let live=true;
    const arrive=()=>{
      if(!live||theirs.current)return;
      let to:SheetAt=el.dataset.sheetAt==='raised'?'raised':'rest';
      if(to==='raised'&&!guided.current)return;
      let amount=stand(to);
      if(amount===null&&to==='rest'&&el.closest('['+guidedAttr+']')){moveNow.current(to='raised','key','guide');guided.current=true;amount=stand(to)}
      stood.current=amount??0;if(inner.scrollTop!==stood.current)inner.scrollTop=stood.current;
    };
    arrive();
    el.ownerDocument.fonts?.ready.then(arrive,()=>{});
    const hand=()=>{theirs.current=true},hands=['pointerdown','touchstart','wheel','keydown'] as const;
    hands.forEach(h=>inner.addEventListener(h,hand,{passive:true}));
    const watch=typeof ResizeObserver==='function'?new ResizeObserver(arrive):null;
    // The heading above the body too: a late font that changes its height moves the body's top.
    [...inner.children,...(head.current?[head.current]:[])].forEach(c=>watch?.observe(c));
    return ()=>{live=false;hands.forEach(h=>inner.removeEventListener(h,hand));watch?.disconnect()};
  },[held]);
  // What the sheet keeps above an open last row: from the top of its own box to the foot of its heading,
  // read from the two boxes as they stand (`under` from the sheet's top to the heading's, `keep` from there
  // to the title's foot; the heading is its own box above the one that scrolls and keeps that height by itself). And the room that leaves the open row when the sheet is raised:
  // where the row's foot would cut a control in two, the row ends above that control instead, so a control
  // is whole or it is not shown. Where that room would show the row's summary alone, the heading gives way
  // and the row takes all the sheet has under its handle. All read again whenever the head, the sheet or
  // the row changes its box.
  useLayoutEffect(()=>{
    const el=sheet.current,inner=body.current,headEl=head.current,strip=row.current;if(!el||!inner||!headEl||!strip)return;
    const measure=()=>{
      const mark=headEl.querySelector('h1')??headEl,top=headEl.getBoundingClientRect().top,keep=mark.getBoundingClientRect().bottom-top;
      if(!(Number.isFinite(keep)&&keep>0)){el.style.removeProperty(sheetRowVar);el.removeAttribute(sheetHeadingAttr);el.removeAttribute(sheetRowAttr);return}
      // The row's own box, its top line included, as it would stand whole.
      const here=el.getBoundingClientRect(),place=box(),height=here.bottom-place.raisedTop,under=top-here.top,full=strip.scrollHeight+strip.clientTop;
      if(!strip.querySelector('details[open]')){
        // Closed: does the resting sheet hold it whole under the heading? Read while it is closed; open, the answer stands.
        if(restHolds(here.bottom-place.restTop,under,keep,full))el.removeAttribute(sheetRowAttr);else el.setAttribute(sheetRowAttr,'away');
      }
      if(!strip.querySelector('details[open]')||full<=height-under-keep){el.style.removeProperty(sheetRowVar);el.removeAttribute(sheetHeadingAttr);return}
      const from=strip.getBoundingClientRect().top-strip.scrollTop;
      const controls=[...strip.querySelectorAll<HTMLElement>('summary,button,a,select,input,textarea')].filter(c=>c.getClientRects().length>0)
        .map(c=>{const r=c.getBoundingClientRect();return {top:r.top-from,bottom:r.bottom-from,summary:c.tagName==='SUMMARY'}});
      const fit=openRow(height,under,keep,controls);
      if(fit.heading)el.removeAttribute(sheetHeadingAttr);else el.setAttribute(sheetHeadingAttr,'away');
      el.style.setProperty(sheetRowVar,Math.min(fit.height,full)+'px');
    };
    measure();
    if(typeof ResizeObserver!=='function')return;
    const watch=new ResizeObserver(measure);[headEl,el,...strip.children].forEach(e=>watch.observe(e));return ()=>watch.disconnect();
  });
  // Keyboard focus inside the sheet: the focused thing is brought whole into view,
  // across (a card in the case gallery) and down. If the sheet is at rest and the
  // focus is below its heading, the sheet rises first, so the thing can be seen.
  const focus=(e:React.FocusEvent<HTMLDivElement>)=>{
    const el=e.target as HTMLElement;if(!el.matches(':focus-visible'))return;
    // The sheet's own heading stands above this box and its focus never comes here. A heading inside the panel
    // (the wall chart's own) is treated as the sheet's was: it takes a focus from the page itself with no scroll.
    if(el.tabIndex<0&&el.closest('header'))return;
    // The browser itself leaves a half-seen thing where it is; this does not.
    const show=()=>{theirs.current=true;el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})};
    // An open last row leaves the sheet's box only its heading. The focus has gone below the heading: the
    // row closes and the sheet stays where it is, the visitor's now, so the focused thing can be seen.
    if(!el.closest('header')&&row.current?.querySelector('details[open]')){lifted.current=false;shut(false)}
    // A thing that already stood whole in the resting body's view is seen: the sheet stays at rest. So closing a
    // dialog with Escape, which hands the focus back to the control that opened it, leaves the visitor where he was.
    // The browser moves the body for a thing out of view before this runs: a body that has just moved did not hold
    // the thing in view, and the sheet rises as before. A thing with no box is not seen.
    const seen=()=>{const inner=body.current;if(!inner||inner.scrollTop!==last.current)return false;const b=inner.getBoundingClientRect(),r=el.getBoundingClientRect(),edge=Math.min(b.bottom,el.ownerDocument.documentElement.clientHeight-safeInset());
      return r.height>0&&r.top>=b.top-0.5&&r.bottom<=edge+0.5&&r.left>=b.left-0.5&&r.right<=b.right+0.5};
    // The risen sheet is drawn first and the thing is shown then, if the focus is still on it: Tab pressed again
    // before that drawing has gone on, and a late showing of the thing left behind would carry the focused one away.
    if(!held&&at==='rest'&&!el.closest('header')&&!seen()){go('raised','key');requestAnimationFrame(()=>{if(el.ownerDocument.activeElement===el)show()})}else show();
  };
  // A focus on the last row while it is not shown at rest: the sheet rises, with no motion, so the focused thing is drawn.
  const rowFocus=()=>{if(!held&&at==='rest'&&sheet.current?.getAttribute(sheetRowAttr)==='away')go('raised','key')};
  // Enter and Space reach the button as a click with no pointer before it.
  const click=()=>{if(byHand.current){byHand.current=false;return}go(other(at),'key')};
  const key=(e:React.KeyboardEvent)=>{const to=keyed(e.key,at);if(to){e.preventDefault();if(to!==at)go(to,'key')}};
  return <section ref={sheet} className={css.sheet} data-pointer-glass="true" aria-label={name+' sheet'} data-phone-sheet="true" data-sheet-at={at} data-sheet-held={held?'true':undefined} {...mark}>
    {!held&&<button type="button" className={css.handle} aria-label={name+' sheet'} aria-expanded={at==='raised'} aria-controls={bodyId}
      onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onClick={click} onKeyDown={key}><i aria-hidden="true"/></button>}
    <header ref={head} className={css.sheetHead}>{heading}</header>
    <div ref={bodyRef} id={bodyId} className={css.sheetBody} data-sheet-body="true" onFocus={focus} onScroll={e=>{last.current=e.currentTarget.scrollTop}}>
      {lead&&<div className={css.sheetLead}>{lead}</div>}
      <div id={panelId} className={css.sheetPanel}>{children}</div>
      <footer className={css.sheetFoot}>{foot}</footer>
    </div>
    {strip&&<div ref={row} className={css.sheetStrip} data-sheet-strip="true" onFocus={rowFocus}>{strip}</div>}
  </section>;
}
