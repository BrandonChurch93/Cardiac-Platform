// An optional head start, never a new gate. Keep the intact, already-verified
// body on the main thread: at the crest we can always take the ordinary path.
export function startLightPrep(packed:Uint8Array,open=()=>new Worker(new URL('../world/heart/light-unpack.worker.ts',import.meta.url),{type:'module'})){
  let worker:Worker|undefined,raw:Uint8Array|undefined,closed=false;
  const end=()=>{const w=worker;worker=undefined;if(w){w.onmessage=null;w.onerror=null;w.onmessageerror=null;w.terminate();}};
  try{
    worker=open();
    worker.onmessage=({data})=>{
      if(closed||!worker)return;
      if(data instanceof Uint8Array&&data.byteLength>=28){
        const h=new DataView(data.buffer,data.byteOffset,data.byteLength);
        if(h.getUint32(0,true)===0x46546c67&&h.getUint32(4,true)===2&&h.getUint32(8,true)===data.byteLength)raw=data;
      }
      end();
    };
    worker.onerror=e=>{e.preventDefault();end();};worker.onmessageerror=end;
    // packed is a view into the three-part light body. Never transfer its
    // underlying buffer: that would detach the real field maps and fallback.
    const copy=packed.slice();worker.postMessage(copy.buffer,[copy.buffer]);
  }catch{end();}
  return {
    take(){closed=true;end();const value=raw;raw=undefined;return value;},
    dispose(){closed=true;end();raw=undefined;}
  };
}
