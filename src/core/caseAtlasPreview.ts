// One immutable preview per visitor runtime. The rail never imports Three.
export type AtlasPreview={state:'waiting'|'unavailable'|'ready',url?:string};
type Producer=()=>Promise<Blob>;
let preview:AtlasPreview={state:'waiting'},producer:Producer|null=null,started=false;
const listeners=new Set<()=>void>();
function publish(value:AtlasPreview){preview=value;for(const fn of listeners)fn()}
function start(){
  if(started||!listeners.size||!producer||preview.state!=='waiting')return;
  started=true;const draw=producer;
  void Promise.resolve().then(draw).then(blob=>publish({state:'ready',url:URL.createObjectURL(blob)}),unavailableCaseAtlas);
}
export function unavailableCaseAtlas(){if(preview.state==='waiting')publish({state:'unavailable'})}
export function installCaseAtlasSource(make:Producer){producer=make;start();return()=>{if(producer===make)producer=null}}
export function readCaseAtlas(){return preview}
export function watchCaseAtlas(fn:()=>void){listeners.add(fn);start();return()=>{listeners.delete(fn)}}
