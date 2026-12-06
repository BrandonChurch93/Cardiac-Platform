import {byCode,config,screens,screenPath,type Route} from '../routes';

type AppRoute=Extract<Route,{kind:'screen'}>;
const row=config.motion.interactions.find(x=>x.n===23)!;
const views=row.frames.filter(s=>s!=='mid-change');
const keys=row.values?.keys??[];
const primary=['FI-4','FI-7','FI-9'];
export function viewForKey(route:AppRoute,key:string){
  const i=keys.indexOf(key),p=route.patient;
  if(i<0||!p)return;
  const code=p.screens.includes(primary[i])?primary[i]:p.screens.find(c=>{
    const s=byCode(c);return s.group==='FI'&&s.view===views[i].toLowerCase();
  });
  return code?screenPath(code,p):undefined;
}
export function screenCommands(route:AppRoute){
  const p=route.patient;
  return (p?p.screens.map(byCode):screens.filter(s=>!s.case)).map(s=>({
    label:s.name,code:s.code,href:screenPath(s.code,p),current:s.code===route.screen.code,
    key:keys.find(k=>viewForKey(route,k)===screenPath(s.code,p))
  }));
}
export function matches(text:string,query:string){
  const normalized=text.toLowerCase();return query.toLowerCase().trim().split(/\s+/).every(w=>normalized.includes(w));
}
export function shortcut(e:Pick<KeyboardEvent,'key'|'ctrlKey'|'metaKey'|'shiftKey'|'altKey'|'repeat'|'isComposing'|'defaultPrevented'>){
  if(e.defaultPrevented||e.isComposing||e.repeat||e.shiftKey||e.altKey)return;
  if(e.ctrlKey||e.metaKey)return e.ctrlKey!==e.metaKey&&e.key.toLowerCase()==='k'?'commands':undefined;
  if(e.key==='/')return 'commands';
  return keys.includes(e.key)?e.key:undefined;
}
