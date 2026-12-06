// Start only on the native site opening or an actual S-1 sample. No art
// promise gates the true beat, nor does the study schedule a frame.
type SetModule=typeof import('./opening-study');
let pending=false,ready:SetModule|undefined;
export function prepareOpeningSet(){
  if(pending)return;pending=true;
  void import('./opening-study').then(module=>{ready=module;module.prepareAssets();}).catch(()=>{});
}
export const openingSet=()=>ready;
