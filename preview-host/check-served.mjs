// node preview-host/check-served.mjs OUTPUT-FOLDER
// Asks the copy of the private preview address (serve-copy.mjs) for every file of an output folder, by its address,
// and says how many it serves and which it does not. No browser. Exit 1 if any file is not served.
import {readdirSync,statSync} from 'node:fs';
import {join,relative,resolve,sep} from 'node:path';
import {serveCopy} from './serve-copy.mjs';
const out=resolve(process.argv[2]),files=[];
(function walk(dir){for(const name of readdirSync(dir).sort()){const p=join(dir,name);if(statSync(p).isDirectory())walk(p);else files.push(relative(out,p).split(sep).join('/'));}})(out);
const {server,origin,mount}=await serveCopy(out),not=[];
for(const f of files){const r=await fetch(origin+mount+f);await r.arrayBuffer();if(r.status!==200)not.push(f+' : '+r.status+' '+(r.headers.get('content-type')??''));}
server.close();
console.log('files asked for by address: '+files.length+'; served: '+(files.length-not.length)+'; not served: '+not.length);
for(const n of not)console.log('  '+n);
process.exit(not.length?1:0);
