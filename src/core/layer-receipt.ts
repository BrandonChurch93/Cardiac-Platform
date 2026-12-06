import type {LayerReason} from './tissue-reasons';

/** The UI reads these narrow facts, never the expensive full geometry readout.
 * A picture in one case cannot prove a switch in another. Remember proof for
 * the lifetime of this renderer so an off switch survives a remount or revisit. */
export const layerScope=(patient?:string,screen?:string,state?:string)=>[patient,screen,state].join('/');
export function layerReceipt(d:DOMStringMap){
  const known=new Map<string,Set<string>>();
  let scope='',seen=new Set<string>(),history=new Set<string>(),last:string|undefined;
  return {
    begin(patient?:string,screen?:string,state?:string){
      const next=layerScope(patient,screen,state);if(next===scope)return;
      scope=next;history=known.get(scope)??new Set();known.set(scope,history);last=undefined;
      // On a fresh visit, an enabled overlay must draw again. Only an
      // explicitly off, previously proven switch cannot supply a new picture.
      seen=new Set((d.layersOff??'').toLowerCase().split(' ').filter(n=>history.has(n)));
      d.tissueScope=scope;delete d.tissueProven;delete d.tissueReason;
    },
    picture(names:string){
      if(last===names)return;last=names;
      for(const name of names.split(' '))if(name){seen.add(name);history.add(name)}
      const value=[...seen].join(' ');if(d.tissueProven!==value)d.tissueProven=value;
    },
    reason(code:LayerReason|null){
      if(code===null){if(d.tissueReason!==undefined)delete d.tissueReason}
      else if(d.tissueReason!==code)d.tissueReason=code;
    },
    clear(){delete d.tissueScope;delete d.tissueProven;delete d.tissueReason}
  };
}
