// Availability alone does not say whether something is painted. An empty
// record means nothing is drawn; null means there is no confirmed view yet.
export function layerCaption(name:string,drawn:string|null){
  return drawn===null?null:drawn.split(' ').includes(name.toLowerCase())?'Always shown':'Not in this view';
}
