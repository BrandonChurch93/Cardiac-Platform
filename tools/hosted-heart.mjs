import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {packField} from './pack-heart-fields.mjs';
// Used only by the hosted Vite build, never by the self-contained device IIFE.
export function hostedHeart(){
  const root=resolve('src/world/heart'),boot='\0hosted-heart-body';
  return {name:'hosted-heart',apply:'build',enforce:'pre',
    resolveId(id){if(id===boot)return id;},
    load(id){
      if(id===root+'/geometry-source.ts')return `export {geometryBytes} from ${JSON.stringify(boot)}`;
      if(id===root+'/field-source.ts')return `import {fields} from ${JSON.stringify(boot)};
        import {unpackField} from ${JSON.stringify(root+'/field-unfilter.mjs')};
        import {unzlibSync} from 'three/addons/libs/fflate.module.js';
        export function fieldData(){return fields.map(bytes=>{
          const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
          return {w:d.getUint16(0,true),h:d.getUint16(2,true),a:unpackField(bytes,unzlibSync)};
        })}`;
      if(id!==boot)return;
      const original=name=>{const path=root+'/'+name+'.field';this.addWatchFile(path);return readFileSync(path);};
      const geo=original('geometry'),m=packField(original('membrane'),'membrane'),v=packField(original('vascular'),'vascular');
      const body=Buffer.concat([geo,m,v]),hash=createHash('sha256').update(body).digest('hex');
      const ref=this.emitFile({type:'asset',fileName:'assets/heart-'+hash+'.bin',source:body});
      return `import {readStaticBody} from ${JSON.stringify(root+'/static-body.mjs')};
        const body=await readStaticBody(import.meta.ROLLUP_FILE_URL_${ref},${body.length});
        export const geometryBytes=()=>body.subarray(0,${geo.length});
        export const fields=[body.subarray(${geo.length},${geo.length+m.length}),body.subarray(${geo.length+m.length})];`;
    }};
}
