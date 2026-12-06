import {config,resolveRoute} from '../routes';
import {reducedMotion} from '../../core/reduced-motion';
import {matches,screenCommands,shortcut,viewForKey} from './catalog';
import './commands.css';

type Command={section:'Screens'|'Actions';label:string;detail:string;hint?:string;current?:boolean;href?:string;control?:HTMLElement};
function element<K extends keyof HTMLElementTagNameMap>(tag:K,text?:string){
  const el=document.createElement(tag);if(text!==undefined)el.textContent=text;return el;
}
const clean=(s:string)=>s.replace(/\s+/g,' ').trim();
const edit='input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox],[role=combobox],[role=spinbutton],[role=slider]';
function available(el:HTMLElement){
  return el.isConnected&&!el.matches(':disabled')&&!el.closest('[hidden],[inert],[aria-disabled=true],[aria-hidden=true]')&&
    el.getClientRects().length>0&&getComputedStyle(el).visibility==='visible';
}
function name(el:HTMLElement){
  const labelled=(el.getAttribute('aria-labelledby')??'').split(/\s+/).map(id=>document.getElementById(id)?.textContent??'').join(' ').trim();
  const native=el instanceof HTMLInputElement?(el.labels?.length?el.labels[0].innerText:['button','submit','reset'].includes(el.type)?el.value:''):'';
  return clean(labelled||el.getAttribute('aria-label')||el.innerText||native||el.title||'');
}
const mounted=new WeakMap<HTMLElement,()=>void>();
export function installCommands(root:HTMLElement){
  // Only install keyboard UI in a live, rendered document. A detached/static
  // product shell has no keyboard owner and must not acquire global listeners.
  const document=root?.ownerDocument,window=document?.defaultView;
  if(!window||!root.isConnected)return ()=>{};
  if(mounted.has(root))return mounted.get(root)!;
  let dialog:HTMLDialogElement|undefined,origin:HTMLElement|null=null,routeAtOpen='',refresh=()=>{};
  let keyPaint=0,fade:Animation|undefined;
  const main=()=>root.querySelector<HTMLElement>('main[data-screen]');
  const heading=()=>main()?.querySelector<HTMLElement>('h1');
  const active=()=>document.activeElement instanceof HTMLElement?document.activeElement:null;
  const focus=(el?:HTMLElement|null)=>el?.focus({preventScroll:true});
  const blocked=()=>!!document.querySelector('dialog[open],[aria-modal=true]:not([hidden])');
  function close(restore=true){
    if(!dialog)return;
    const d=dialog,back=origin;dialog=undefined;origin=null;refresh=()=>{};
    d.close();d.remove();
    if(restore)focus(back&&back!==document.body&&available(back)?back:heading());
  }
  function go(href:string,keyboard:boolean){
    const host=main();if(!host||blocked())return;
    if(location.pathname===href){focus(heading());return;}
    const from=resolveRoute(location.pathname),to=resolveRoute(href);
    const changesView=from.kind==='screen'&&to.kind==='screen'&&from.screen.group==='FI'&&to.screen.group==='FI'&&
      !!to.screen.view&&from.screen.view!==to.screen.view;
    fade?.cancel();cancelAnimationFrame(keyPaint);root.toggleAttribute('data-command-instant',keyboard);
    // Bubble a real link through Product's ordinary click delegation. No history
    // mutation, case reducer call or route bypass; React owns destination focus.
    const link=element('a');link.href=href;link.hidden=true;host.append(link);link.click();link.remove();
    keyPaint=requestAnimationFrame(()=>{
      if(!keyboard&&changesView&&reducedMotion()&&location.pathname===href){
        const pane=main();if(pane)fade=pane.animate([{opacity:.85},{opacity:1}],{duration:config.motion.reduced.fadeMs,
          easing:'cubic-bezier('+config.motion.tokens['E-out'].values.join(',')+')'});
      }
      keyPaint=requestAnimationFrame(()=>root.removeAttribute('data-command-instant'));
    });
  }
  function catalog():Command[]{
    const r=resolveRoute(location.pathname);if(r.kind!=='screen')return [];
    const commands:Command[]=screenCommands(r).map(s=>({section:'Screens',label:s.label,detail:s.code,hint:s.key,current:s.current,href:s.href}));
    for(const ctrl of root.querySelectorAll<HTMLElement>('button,summary,input[type=button],input[type=submit],input[type=reset],input[type=checkbox],input[type=radio]')){
      if(!available(ctrl))continue;
      const label=name(ctrl);
      if(!label)continue;
      const group=ctrl.parentElement?.closest('fieldset,section[aria-label],aside[aria-label],nav[aria-label],div[role=group]');
      const context=group?.getAttribute('aria-label')??group?.querySelector(':scope > legend')?.textContent;
      commands.push({section:'Actions',label,detail:context&&!label.includes(context)?context:'On this screen',control:ctrl});
    }
    return commands;
  }
  function open(){
    const r=resolveRoute(location.pathname);if(!main()||r.kind!=='screen'||blocked())return;
    origin=active();routeAtOpen=location.pathname;
    const d=element('dialog');dialog=d;d.className='pb-commands';d.setAttribute('aria-labelledby','pb-commands-title');d.setAttribute('aria-keyshortcuts','/ Control+K Meta+K');
    const header=element('header'),intro=element('div'),title=element('h2','Command bar');
    title.id='pb-commands-title';intro.append(element('p',r.patient?'Case '+r.patient.id:'Case workspace'),title);
    const dismiss=element('button','Esc');dismiss.type='button';dismiss.setAttribute('aria-label','Close command bar');dismiss.onclick=()=>close();header.append(intro,dismiss);
    const search=element('input');search.type='search';search.placeholder='Find a screen or action';search.setAttribute('aria-label','Find a screen or action');
    const list=element('div');list.className='pb-command-results';list.id='pb-command-results';search.setAttribute('aria-controls',list.id);
    const footer=element('footer'),count=element('span'),help=element('span','↑ ↓ to browse · Enter to run');
    count.setAttribute('role','status');footer.append(count,help);d.append(header,search,list,footer);
    function run(item:Command,keyboard:boolean){
      if(routeAtOpen!==location.pathname){close(false);return;}
      const ctrl=item.control;
      if(ctrl&&(!root.contains(ctrl)||!available(ctrl)||!catalog().some(x=>x.control===ctrl&&x.label===item.label))){refresh();focus(search);return;}
      close(false);
      if(blocked())return;
      if(item.href)go(item.href,keyboard);
      else if(ctrl){
        ctrl.focus();ctrl.click();requestAnimationFrame(()=>{
          if(!blocked()&&(!active()||active()===document.body||active()===ctrl&&!available(ctrl)))focus(heading());
        });
      }
    }
    let rows:HTMLButtonElement[]=[];
    refresh=()=>{
      const entries=catalog().filter(c=>matches(c.label+' '+c.detail+' '+c.section,search.value));
      rows=[];list.replaceChildren();let last='',group:HTMLElement|undefined;
      for(const item of entries){
        if(item.section!==last){last=item.section;group=element('section');group.append(element('h3',last==='Screens'?'Screens':'Actions on this screen'));list.append(group);}
        const b=element('button');b.type='button';b.className='pb-command-row';b.append(element('span',item.label),element('small',item.detail));
        if(item.current)b.setAttribute('aria-current','page');
        if(item.hint){const k=element('kbd',item.hint);k.title='View shortcut';b.append(k);}
        b.onclick=e=>run(item,e.detail===0);rows.push(b);group!.append(b);
      }
      count.textContent=entries.length+' '+(entries.length===1?'command':'commands');
      if(!rows.length)list.append(element('p','No matching commands.'));
    };
    search.oninput=refresh;
    d.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='Escape'||(e.key!=='/'&&shortcut(e)==='commands')){e.preventDefault();e.stopPropagation();close();return;}
      if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey&&e.key!=='Tab')return;
      const i=rows.findIndex(b=>b===active());
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){
        e.preventDefault();if(!rows.length)return;
        const next=e.key==='ArrowDown'?(i+1)%rows.length:(i<=0?rows.length-1:i-1);
        rows[next].focus();return;
      }
      if(e.key==='Enter'&&active()===search){e.preventDefault();rows[0]?.click();}
      if(e.key==='Tab'&&e.shiftKey&&active()===dismiss){e.preventDefault();(rows.at(-1)??search).focus();}
      else if(e.key==='Tab'&&!e.shiftKey&&active()===(rows.at(-1)??search)){e.preventDefault();dismiss.focus();}
    };
    d.oncancel=e=>{e.preventDefault();close();};
    document.body.append(d);refresh();d.showModal();focus(search);
  }
  const onKey=(e:KeyboardEvent)=>{
    const k=shortcut(e),target=e.target;
    if(!k||dialog||blocked()||!main()||!(target instanceof Element)||target.closest(edit))return;
    const r=resolveRoute(location.pathname);if(r.kind!=='screen')return;
    if(k==='commands'){e.preventDefault();open();return;}
    const href=viewForKey(r,k);if(href){e.preventDefault();go(href,true);}
  };
  const history=()=>close(false),scene=()=>{if(dialog&&location.pathname!==routeAtOpen)close(false);};
  document.addEventListener('keydown',onKey);window.addEventListener('popstate',history);root.addEventListener('priorbeat:scene',scene);
  const dispose=()=>{close();fade?.cancel();cancelAnimationFrame(keyPaint);root.removeAttribute('data-command-instant');document.removeEventListener('keydown',onKey);
    window.removeEventListener('popstate',history);root.removeEventListener('priorbeat:scene',scene);mounted.delete(root);};
  mounted.set(root,dispose);return dispose;
}
