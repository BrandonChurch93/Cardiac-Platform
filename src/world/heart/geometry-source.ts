// Self-contained/offline builds retain the original checked, embedded transport.
import embedded from './geometry.field?url&inline';
export function geometryBytes(){
  return Uint8Array.from(atob(embedded.slice(embedded.indexOf(',')+1)),c=>c.charCodeAt(0));
}
