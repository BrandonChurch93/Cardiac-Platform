// Where a smoke reads the page from. BUILT: the files `npm run build` wrote to dist,
// which is what a visitor and the layout judge get. DEV: the development server.
// The two do not always paint the same page (the order of the style files differs),
// so every reading says which it is, and px figures meant as evidence are read BUILT
// (lead, 4 December 2026, 11:08 PM MT).
//   const site=await serve();            // BUILT, or PRIORBEAT_SERVE=dev
//   site.base, site.kind ('BUILT'|'DEV'), await site.close()
import {createServer as createDev} from 'vite';
import {createServer as createHttp} from 'node:http';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {extname,join,normalize,sep} from 'node:path';
import {execFileSync} from 'node:child_process';

const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff','.glb':'model/gltf-binary','.wasm':'application/wasm','.txt':'text/plain; charset=utf-8','.ico':'image/x-icon'};
// The build is stale when any tracked source file is newer than what it wrote.
export function builtIsStale(root='dist'){
  const index=join(root,'index.html');if(!existsSync(index))return 'there is no '+index+'; run npm run build';
  const built=statSync(index).mtimeMs,files=execFileSync('git',['ls-files','src','config','index.html','vite.config.ts','vite.config.js','package.json'],{encoding:'utf8'}).split('\n').filter(Boolean);
  // Tests and the smokes themselves are not read by the build.
  const newer=files.filter(f=>!/\.test\.[a-z]+$|\/verify-[^/]+\.mjs$|\/smoke-server\.mjs$/.test(f)&&existsSync(f)&&statSync(f).mtimeMs>built);
  return newer.length?newer.length+' tracked file(s) are newer than '+index+' (first: '+newer[0]+'); run npm run build':null;
}
// `kept` names a build kept from an earlier revision (to read one build against another): it is not checked for staleness.
export async function serveBuilt(root='dist',kept=false){
  if(kept){if(!existsSync(join(root,'index.html')))throw Error('There is no '+join(root,'index.html'))}
  else{const stale=builtIsStale(root);if(stale)throw Error('The built site is stale: '+stale)}
  const server=createHttp((request,response)=>{
    const path=normalize(decodeURIComponent(new URL(request.url,'http://local').pathname));let file=join(root,path);
    if(file!==root&&!file.startsWith(root+sep)){response.writeHead(403);response.end();return}
    if(existsSync(file)&&statSync(file).isDirectory())file=join(file,'index.html');
    if(!existsSync(file)){response.writeHead(404);response.end();return}
    response.writeHead(200,{'content-type':types[extname(file)]??'application/octet-stream','cache-control':'no-store'});response.end(readFileSync(file));
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  return {kind:'BUILT',base:'http://127.0.0.1:'+server.address().port,close:()=>new Promise(done=>server.close(done))};
}
// `plugins` reach the development server only; `vite` is that server, for a smoke that loads a module through it.
export async function serveDev(plugins=[]){
  const server=await createDev({server:{host:'127.0.0.1',port:0},plugins,logLevel:'warn'});await server.listen();
  return {kind:'DEV',base:'http://127.0.0.1:'+server.httpServer.address().port,close:()=>server.close(),vite:server};
}
// Every smoke says on its first line what it reads, and writes it in its receipt (`served`).
export async function serve(kind=process.env.PRIORBEAT_SERVE??'built',plugins=[]){
  const site=String(kind).toLowerCase()==='dev'?await serveDev(plugins):await serveBuilt();
  console.log('READ FROM: '+site.kind+(site.kind==='BUILT'?' (the files npm run build wrote to dist)':' (the development server)'));
  return site;
}
