import {registerExterior} from '../engine/registration/surface.mjs';
import {insideMm,placedVertices} from './tissue-place';
import {placeCells} from './tissue-cells';

/** Off the page's own thread: the registration is asked of each vertex in the pin's box once (about a second), each vertex it
 * places is measured on the chart against the survey's cells with no place (tissue-cells.ts), and the answer goes back as one
 * number a vertex (tissue-place.ts). The registration checks the mesh's own hashes: a mesh that is not the
 * pinned one is refused, and the answer is `failed`. No network, no renderer, no clock. */
export type PlaceAsk={positions:Float32Array;indices:Uint32Array;reachMm:number};
export type PlaceAnswer={inside:Float32Array}|{failed:string};
self.onmessage=async({data}:{data:PlaceAsk})=>{
  let answer:PlaceAnswer;
  try{
    const reg=await registerExterior({positions:data.positions,indices:data.indices});
    answer={inside:insideMm(data.positions,placedVertices(reg,data.positions),placeCells(),data.reachMm)};
  }catch(error){answer={failed:error instanceof Error?error.message:String(error)};}
  if('inside' in answer)self.postMessage(answer,{transfer:[answer.inside.buffer]});else self.postMessage(answer);
};
