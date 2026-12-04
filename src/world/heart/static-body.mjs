/** Static, same-origin startup dependency. Never follow redirects, never fetch a fallback. */
export async function readStaticBody(url,expectedBytes){
  const absolute=new URL(url,import.meta.url);
  if(absolute.origin!==location.origin)throw Error('Heart resource must be same-origin');
  const response=await fetch(absolute,{mode:'same-origin',credentials:'same-origin',redirect:'error'});
  if(!response.ok)throw Error('Heart resource unavailable: '+response.status);
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes.length!==expectedBytes)throw Error('Incomplete heart resource');
  return bytes;
}
