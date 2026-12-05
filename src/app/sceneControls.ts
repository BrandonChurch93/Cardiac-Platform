// What a control standing in the room tells the scene. The same event the Layers
// panel and the wave transport send: priorbeat:controls on the heart's host, with
// {layer,enabled}, {transport,positionMs,speed}, {positionMs} or {speed}.
export const heartHostId='priorbeat-heart';
export function control(detail:Record<string,unknown>){
  if(typeof document==='undefined')return;
  document.getElementById(heartHostId)?.dispatchEvent(new CustomEvent('priorbeat:controls',{bubbles:true,detail}));
}
