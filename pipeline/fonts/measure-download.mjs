// What the interface font adds to a visit: serve a built dist from this machine,
// open a route in Chromium with an empty cache, and list every response the
// browser received, with the font's own row and the face that painted the text.
//
//   node pipeline/fonts/measure-download.mjs <dist folder> [route] [width] [height]
//
// The server here sends files as they are, with no compression. A host that
// compresses text will send less for scripts and styles; a WOFF2 font is already
// compressed, so its bytes are the same on any host.
import {createReadStream,existsSync,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname,resolve,sep} from 'node:path';
import {chromium} from 'playwright-core';

const [dist='dist',route='/',width='1920',height='1080']=process.argv.slice(2);
const root=resolve(dist),executable=process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json',
  '.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8',
  '.wasm':'application/wasm','.glb':'model/gltf-binary','.ktx2':'image/ktx2','.bin':'application/octet-stream'};
const server=createServer((req,res)=>{
  let path=decodeURIComponent(new URL(req.url,'http://x').pathname);
  if(path.endsWith('/'))path+='index.html';
  let file=resolve(root,'.'+path);
  if(existsSync(file)&&statSync(file).isDirectory())file=resolve(file,'index.html');
  if(!file.startsWith(root+sep)||!existsSync(file)){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'content-type':mime[extname(file)]??'application/octet-stream','content-length':statSync(file).size,'cache-control':'no-store'});
  createReadStream(file).pipe(res);
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port;

const browser=await chromium.launch({executablePath:executable,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle',
  '--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking']});
try{
  const context=await browser.newContext({viewport:{width:Number(width),height:Number(height)},deviceScaleFactor:1});
  const page=await context.newPage(),cdp=await context.newCDPSession(page);
  await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
  const rows=new Map();let last=Date.now();
  cdp.on('Network.requestWillBeSent',e=>{rows.set(e.requestId,{url:e.request.url.replace(base,''),type:e.type,startS:e.timestamp});last=Date.now();});
  cdp.on('Network.responseReceived',e=>{const r=rows.get(e.requestId);if(r){r.status=e.response.status;r.fromCache=e.response.fromDiskCache;}});
  cdp.on('Network.loadingFinished',e=>{const r=rows.get(e.requestId);if(r){r.bytes=e.encodedDataLength;r.endS=e.timestamp;}last=Date.now();});
  cdp.on('Network.loadingFailed',e=>{const r=rows.get(e.requestId);if(r)r.failed=e.errorText;last=Date.now();});
  await page.goto(base+route,{waitUntil:'load'});
  // Wait until nothing has been asked for or received for three seconds, two minutes at most.
  const began=Date.now();
  while(Date.now()-last<3000&&Date.now()-began<120000)await new Promise(ok=>setTimeout(ok,250));
  const all=[...rows.values()],t0=Math.min(...all.map(r=>r.startS));
  const paint=await page.evaluate(()=>{
    const fcp=performance.getEntriesByName('first-contentful-paint')[0];
    return {firstContentfulPaintMs:fcp?Math.round(fcp.startTime):null,
      faces:[...document.fonts].map(f=>({family:f.family,weight:f.weight,status:f.status})),
      bodyFont:getComputedStyle(document.querySelector('[class*="product"]')??document.body).fontFamily};
  });
  // Which face painted the first heading or paragraph the page shows.
  await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  const {root:doc}=await cdp.send('DOM.getDocument');let painted=null;
  for(const selector of ['h1','h2','p','button','a']){
    const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:doc.nodeId,selector});
    if(!nodeId)continue;
    const {fonts}=await cdp.send('CSS.getPlatformFontsForNode',{nodeId});
    if(fonts.length){painted={selector,fonts};break;}
  }
  const done=all.filter(r=>r.bytes!==undefined),fonts=done.filter(r=>/\.(woff2?|ttf|otf)$/.test(r.url));
  const sum=list=>list.reduce((a,r)=>a+r.bytes,0),fcpS=paint.firstContentfulPaintMs===null?null:t0+paint.firstContentfulPaintMs/1000;
  console.log(JSON.stringify({dist:root,route,viewport:width+'x'+height,browser:browser.version(),
    responses:done.length,unfinished:all.length-done.length,outsideThisServer:all.filter(r=>!r.url.startsWith('/')).map(r=>r.url.slice(0,80)),
    bytesReceivedUntilQuiet:sum(done),bytesReceivedBeforeFirstContentfulPaint:fcpS===null?null:sum(done.filter(r=>r.endS<=fcpS)),
    ...paint,painted,
    fonts:fonts.map(r=>({url:r.url,bytesOnTheWire:r.bytes,fileBytes:statSync(resolve(root,'.'+r.url)).size,status:r.status,
      startedMs:Math.round((r.startS-t0)*1000),finishedMs:Math.round((r.endS-t0)*1000),
      finishedBeforeFirstContentfulPaint:fcpS===null?null:r.endS<=fcpS})),
    fontBytesOnTheWire:sum(fonts),
    all:all.map(r=>[r.url,r.bytes??('unfinished'+(r.failed?': '+r.failed:'')),Math.round((r.startS-t0)*1000)+' ms']).map(r=>r.join('  '))},null,1));
}finally{await browser.close();server.close();}
