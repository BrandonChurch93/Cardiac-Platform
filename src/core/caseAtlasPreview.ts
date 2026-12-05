// One immutable preview per visitor runtime. The rail never imports Three.
import {cardImgAnswered,cardImgShown,cardsPictureHandedOut,cardsStore,type CardImgAnswered,type CardImgShown} from './case-atlas-words';
// `shown` and `answered` (case-atlas-words.ts) ride on the published picture: each card's img makes its claim and gives its word.
export type AtlasPreview={state:'waiting'|'unavailable'|'ready',url?:string,shown?:CardImgShown,answered?:CardImgAnswered};
type Producer=()=>Promise<Blob>;
let preview:AtlasPreview={state:'waiting'},producer:Producer|null=null,started=false;
const listeners=new Set<()=>void>();
function publish(value:AtlasPreview){preview=value;if(value.url)cardsPictureHandedOut();for(const fn of listeners)fn()}
// What the cards are owed (case-atlas-words.ts) asks here whether a card watches, and whether the picture is still waited for.
cardsStore({watched:()=>listeners.size>0,waiting:()=>preview.state==='waiting'});
function start(){
  if(started||!listeners.size||!producer||preview.state!=='waiting')return;
  started=true;const draw=producer;
  void Promise.resolve().then(draw).then(blob=>publish({state:'ready',url:URL.createObjectURL(blob),shown:cardImgShown,answered:cardImgAnswered}),unavailableCaseAtlas);
}
export function unavailableCaseAtlas(){if(preview.state==='waiting')publish({state:'unavailable'})}
export function installCaseAtlasSource(make:Producer){producer=make;start();return()=>{if(producer===make)producer=null}}
export function readCaseAtlas(){return preview}
export function watchCaseAtlas(fn:()=>void){listeners.add(fn);start();return()=>{listeners.delete(fn)}}
