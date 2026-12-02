import {config} from '../app/routes';
import {flags,validEvidence,type Evidence} from '../app/intake';
import {readSliceMeshes,section,contourId,type Segment} from '../app/sliceMesh';

const atlasSha256='923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc';
const atlasBytes=5080092;
// Expected measurements are not used to construct evidence. intake-oracle.py
// independently reads original indexed triangles and crosses them with each plane.
const frozen = [
  ['A',97,'LV',89,'4b1f8c99','93890971'],
  ['B',142,'Fused epicardium and outflow walls',997,'e9a97f15','d65934f5'],
  ['C',177,'RV',108,'4d640331','b0d38521'],
  ['D',212,'Fused epicardium and outflow walls',1256,'3b051f5d','f61e3b4d']
] as const;

/** No URL, file read, synthetic pixels, app mount or GL fallback. Take only the
 * exact original atlas bytes, not a purported proof object from a caller. */
export async function deriveFilmIntakeEvidence(bytes:Uint8Array){
  if(!(bytes instanceof Uint8Array)||bytes.byteLength!==atlasBytes)throw Error('Missing or wrong-length original indexed GLB');
  // Pin an owned snapshot before await; caller cannot swap the mesh between hash and parse.
  const owned=new Uint8Array(bytes);
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',owned)),v=>v.toString(16).padStart(2,'0')).join('');
  if(digest!==atlasSha256)throw Error('Original indexed GLB hash mismatch');
  const meshes=readSliceMeshes(owned), count=config.cases.wren.scans.mri.slices.value;
  if(flags.length!==frozen.length)throw Error('Unexpected intake fixture count');
  const evidence=flags.map((f,i)=>{
    const lines=section(meshes,f.slice,count).lines[f.mesh];
    if(!lines?.length)throw Error('Missing indexed contour for '+f.id);
    const shifted=lines.map(([ax,az,bx,bz]):Segment=>[ax+f.dx,az+f.dz,bx+f.dx,bz+f.dz]);
    const e:Evidence={id:f.id,slice:f.slice,mesh:f.mesh,segments:lines.length,hash:contourId(lines),proposalHash:contourId(shifted)};
    if(!validEvidence(e)||JSON.stringify([e.id,e.slice,e.mesh,e.segments,e.hash,e.proposalHash])!==JSON.stringify(frozen[i]))
      throw Error('Changed numeric contour or proposal for '+f.id);
    return e;
  });
  return {atlasSha256:digest,evidence};
}
