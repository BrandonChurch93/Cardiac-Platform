import {useSyncExternalStore} from 'react';
import {config} from './routes';
import {bandOf,type Band} from './panelLayout';
// The band the browser is in now, from the configured breakpoints. Without a
// browser (the first document, CPU tests) it is the wide band.
const queries=()=>[config.layout.breakpoints.wide,config.layout.breakpoints.medium].map(n=>window.matchMedia('(min-width:'+n+'px)'));
const watch=(notify:()=>void)=>{const q=queries();q.forEach(m=>m.addEventListener('change',notify));return()=>q.forEach(m=>m.removeEventListener('change',notify))};
const read=():Band=>{const [wide,medium]=queries();return wide.matches?'wide':medium.matches?'medium':'sheet'};
export const useBand=():Band=>useSyncExternalStore(watch,read,()=>bandOf(config.layout.breakpoints.wide,config.layout.breakpoints));
