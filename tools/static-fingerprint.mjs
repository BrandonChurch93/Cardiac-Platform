import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {join,relative,resolve} from 'node:path';

// Match the independent screenshot witness: ordered relative file names AND
// their complete contents, not a single index or an assumed matching branch.
export function staticFingerprint(dir='dist'){
  const root=resolve(dir),sha=b=>createHash('sha256').update(b).digest('hex');
  const walk=d=>readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(d,e.name)):[join(d,e.name)]);
  const entries=walk(root).sort().map(p=>[relative(root,p),sha(readFileSync(p))]);
  return sha(JSON.stringify(entries));
}
