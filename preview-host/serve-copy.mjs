// node preview-host/serve-copy.mjs OUTPUT-FOLDER [PORT]
// A small server that copies what the private preview address was measured to do (the lead's measures of
// December 6, 2026): the site 9 folders down; the sandbox header and access-control-allow-origin on every
// response; 404 for a folder address without a file name and for anything outside the mount; HTML never
// stored and an inline script appended after each HTML document; other files stored for four hours; and 404,
// application/json, for every path holding a folder named in served.mjs ("build"), whether or not the file is there.
import {createServer} from 'node:http';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,resolve,sep} from 'node:path';
import {refused} from './served.mjs';
export const mount='/sites/proxy/stand-in-token/web/direct-files/computer/stand-in-id/work/stand-in-folder/';
export const sandbox='sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms allow-downloads';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.json':'application/json','.txt':'text/plain; charset=utf-8','.woff2':'font/woff2','.bin':'application/octet-stream','.png':'image/png','.jpg':'image/jpeg',
  '.webp':'image/webp','.svg':'image/svg+xml','.avif':'image/avif','.mp3':'audio/mpeg','.wav':'audio/wav'};
const appended='<script data-pplx-inline-edit>/* stand-in for the script the host appends to each HTML document */window.__standInAppended=(window.__standInAppended||0)+1;</script>';
export function serveCopy(folder,port=0){
  const root=resolve(folder);
  const server=createServer((request,response)=>{
    const head={'content-security-policy':sandbox,'access-control-allow-origin':'*'};
    const refuse=()=>{response.writeHead(404,{...head,'content-type':'text/plain; charset=utf-8','cache-control':'no-store'});response.end('404');};
    let path;try{path=decodeURIComponent(new URL(request.url,'http://stand-in').pathname);}catch{return refuse();}
    if(!path.startsWith(mount)||path.endsWith('/'))return refuse();
    if(refused(path.slice(mount.length))){const body=JSON.stringify({detail:'No static asset at '+path.slice(mount.length)+' (stand-in for the host\'s answer)'});
      response.writeHead(404,{...head,'content-type':'application/json','cache-control':'no-store'});return response.end(body);}
    const file=normalize(join(root,path.slice(mount.length)));
    if(!file.startsWith(root+sep)||!existsSync(file)||!statSync(file).isFile())return refuse();
    const type=types[extname(file)]??'application/octet-stream',html=type.startsWith('text/html');
    const body=html?Buffer.concat([readFileSync(file),Buffer.from(appended)]):readFileSync(file);
    response.writeHead(200,{...head,'content-type':type,'content-length':body.length,'cache-control':html?'no-store':'public, max-age=14400'});
    response.end(request.method==='HEAD'?undefined:body);
  });
  return new Promise(done=>server.listen(port,'127.0.0.1',()=>done({server,origin:'http://127.0.0.1:'+server.address().port,mount})));
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)){
  const {origin}=await serveCopy(process.argv[2],Number(process.argv[3]??0));
  console.log(origin+mount+'index.html');
}
