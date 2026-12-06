import {layerScope} from '../core/layer-receipt';
import {REASON_CLASS,type LayerReason} from '../core/tissue-reasons';
import {config} from './routes';
import {LAYERS} from '../core/beat-controls';

export const noLayerStatus={available:'',off:'',drawn:null as string|null,loading:'',failed:'',unconfirmed:''};
export const openingLayerStatus={...noLayerStatus,loading:LAYERS.join(' ')};
export function layerStatus(d:DOMStringMap,startFailed=false):typeof noLayerStatus{
  const state=d.heartState??'',off=d.layersOff??'';
  if(startFailed)return {...noLayerStatus,off,failed:LAYERS.join(' ')};
  if(d.tissueScope!==layerScope(d.case,d.screen,state))return {...openingLayerStatus,off};
  const code=d.tissueReason as LayerReason|undefined,kind=code&&REASON_CLASS[code];
  const rules=config.heart.layers;
  const wanted=[d.screen==='FI-4'&&state==='wave'?'Wave':'',rules.scar.states.includes(state)?'Scar':'',
    rules.channels.states.includes(state)?'Channels':''].filter(Boolean);
  const present=(d.tissueLayers??'').split(' '),proved=(d.tissueProven??'').split(' '),disabled=off.split(' ');
  const available:string[]=[],loading:string[]=[],failed:string[]=[],unconfirmed:string[]=[];
  for(const name of wanted){
    const key=name.toLowerCase(),proof=proved.includes(key);
    if(proof&&code!=='no-wall'&&(kind!=='fault'||present.includes(key)))available.push(name);
    else if(kind==='fault')failed.push(name);
    // The aggregate reason may clear once the map arrives and another layer
    // has drawn. This particular requested layer's first picture is still owed.
    else if((kind==='waiting'||!code)&&!disabled.includes(name))loading.push(name);
    // Neither an off request nor a missing receipt proves this overlay absent.
    else if(code!=='no-wall'){
      unconfirmed.push(name);
      // The scene accepted an explicit off request (e.g. from a replay)
      // before its first draw. Offer an unchecked way back, not draw proof.
      if(disabled.includes(name))available.push(name);
    }
  }
  // An empty proof record is written only AFTER a picture; before it there
  // is no confirmed shell. The two fixed features are in the shell material.
  const drawn=d.tissueProven===undefined||code==='no-heart'?null:['vessels','fat',...present.filter(Boolean)].join(' ');
  if(drawn===null)(code==='no-heart'?failed:loading).push('Vessels','Fat');
  return {available:available.join(' '),off,drawn,loading:loading.join(' '),failed:failed.join(' '),unconfirmed:unconfirmed.join(' ')};
}
