import assert from 'node:assert/strict';
const eq=assert.deepStrictEqual;
export function complete(scope,r,end){
 if(scope==='probe'){
  eq(r.rows.map(x=>[x.tier,x.frames,x.samples]),[['low',91,1],['balanced',91,1],['high',91,2],['ultra',91,4]]);
  eq(Object.keys(end).sort(),['balanced','high','low','ultra']);
  for(const row of r.rows){
   const list=end[row.tier];eq(list.length,91);eq(list[0].targets,row.cold);
   for(const [i,f] of list.entries()){eq(f.n,i);assert(Number.isSafeInteger(f.imagePeak)&&f.imagePeak>0);}
   eq(Math.max(...list.map(f=>f.imagePeak)),row.peakBytes);
   const freq=new Map();for(const f of list.slice(1)){const key=JSON.stringify(f.targets);freq.set(key,(freq.get(key)??0)+1);}
   eq([...freq].map(([key,n])=>({n,targets:JSON.parse(key)})),row.warmSignatures);
  }
 }else if(scope==='floor'){
  eq(r.frames.length,end);eq(r.frames.map(f=>f.n),Array.from({length:end},(_,i)=>i));
  assert(r.routeSteps.at(-1).end<end&&r.frames.at(-1).stageMarker==='return');
 }else{
  eq(scope,'gallery');eq(r.encodes.length,1);const seq=[...r.frames,...r.encodes].map(e=>e.seq).sort((a,b)=>a-b);
  eq(seq,Array.from({length:end},(_,i)=>i+1));assert(r.frames.every((f,i)=>i===0||f.seq>r.frames[i-1].seq));
 }
}
