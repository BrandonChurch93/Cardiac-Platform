// Build-only: pinned meshoptimizer, MIT, copyright 2016–2026 Arseny Kapoulkine.
import {readFileSync,writeFileSync} from 'node:fs';
import {MeshoptSimplifier as M} from 'meshoptimizer/simplifier';
const b=readFileSync(0),n=b.readUInt32LE(0),nf=b.readUInt32LE(4),target=Number(process.argv[2]);
const p=new Float32Array(b.buffer,b.byteOffset+8,n*3),idx=new Uint32Array(b.buffer,b.byteOffset+8+n*12,nf*3);
await M.ready;
const [out]=M.simplify(idx,p,3,Math.min(nf,target)*3,Number(process.argv[3]??.003),['LockBorder','Regularize']);
writeFileSync(1,Buffer.from(out.buffer,out.byteOffset,out.byteLength));
