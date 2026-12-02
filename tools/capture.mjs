import {createServer} from 'node:http';
import {createReadStream,existsSync,mkdirSync,readFileSync,statSync,statfsSync,writeFileSync} from 'node:fs';
import {resolve,sep,extname,dirname} from 'node:path';
import {tmpdir,hostname,availableParallelism} from 'node:os';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')), args=process.argv.slice(2);
const cmd=args.shift()??'still',opt=(name,fallback)=>args.find(x=>x.startsWith(`--${name}=`))?.slice(name.length+3)??fallback;
const root=resolve('dist'), dir=resolve(opt('out','out/work/proof'));
if(!existsSync(`${root}/index.html`))throw Error('Run npm run build first.');
mkdirSync(dir,{recursive:true});
const disk=statfsSync(dir);if(disk.bavail*disk.bsize/1e9<cfg.work.minFreeDiskGb)throw Error('Below minimum free disk');
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.glb':'model/gltf-binary'};
const server=createServer((req,res)=>{
 try{const u=new URL(req.url,'http://127.0.0.1');const p=resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
 if(!p.startsWith(root+sep)||!existsSync(p)||!statSync(p).isFile()){res.writeHead(404);res.end();return;}
 res.setHeader('content-type',mime[extname(p)]??'application/octet-stream');createReadStream(p).pipe(res);
 }catch{res.writeHead(400);res.end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base=`http://127.0.0.1:${server.address().port}/`,globalName=cfg.capture.global;
const executable=opt('chrome',process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome');
const fixture=opt('fixture','proof'),load=opt('load',cmd==='budget'?'film':'normal');
const frame=Number(opt('frame','19')), format=opt('format','preview'),tier=opt('tier','draft');
const h=b=>createHash('sha256').update(b).digest('hex');
let browser, state, allErrors=[];
try{
 browser=await chromium.launch({executablePath:executable,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--disable-background-networking']});
 const browserVersion=browser.version();
 const make=async(f=format,t=tier)=>{
   const page=await browser.newPage({viewport:cfg.formats[f],deviceScaleFactor:1});
   page.setDefaultTimeout(180000);page.on('pageerror',e=>allErrors.push(String(e)));
   page.on('console',m=>{if(m.type()==='error')allErrors.push(m.text());});
   await page.goto(`${base}?mode=capture&format=${f}&tier=${t}&fixture=${fixture}&load=${load}`,{waitUntil:'domcontentloaded'});
   await page.waitForFunction(g=>window[g]?.ready!==undefined,globalName);
   await page.evaluate(async g=>await window[g].ready,globalName);
   const info=await page.evaluate(g=>window[g].info(),globalName);
   if(fixture==='proof'&&String(info.fixture?.name??'').includes('Optical timing target'))throw Error('Full calibration fixture not yet installed; refusing to label timing plate as the load test.');
   return page;
 };
 const record=async(p,f,out)=>{
   const start=performance.now();
   const data=await p.evaluate(({g,f})=>{const api=window[g];api.seek(f);return api.pixels();},{g:globalName,f});
   const dataBuffer=Buffer.from(data,'base64');
   const sec=(performance.now()-start)/1000;
   if(out){mkdirSync(dirname(out),{recursive:true});writeFileSync(out,dataBuffer);}
   const raw=await sharp(dataBuffer).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   return {frame:f,seconds:sec,bytes:dataBuffer.length,pngSha256:h(dataBuffer),rgbaSha256:h(raw.data),width:raw.info.width,height:raw.info.height};
 };
 const meta={at:new Date().toISOString(),commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),distSha256:h(readFileSync(`${root}/index.html`)),host:hostname(),concurrency:availableParallelism(),browser:browserVersion,command:cmd,fixture,load,format,tier,temp:tmpdir()};
 const save=(file,data)=>{writeFileSync(`${dir}/${file}.json`,JSON.stringify(data,null,2)+'\n');console.log(JSON.stringify(data,null,2));};
 if(cmd==='caps'){
   const p=await make();state=await p.evaluate(g=>({caps:window[g].caps(),info:window[g].info()}),globalName);
   save('caps',{...meta,...state});await p.close();
 } else if(cmd==='determinism') {
   let p=await make(), a=await record(p,frame), b=await record(p,frame+23);
   // Let the browser pass wall time and at least two animation callbacks; computed pixels must not advance.
   const raw=await p.evaluate(async g=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));return window[g].pixels();},globalName);
   const hold=h(await sharp(Buffer.from(raw,'base64')).ensureAlpha().raw().toBuffer());
   const back=await record(p,frame);await p.close();p=await make();
   const fresh=await record(p,frame+23,`${dir}/independent-frame.png`);await p.close();
   const ok=a.rgbaSha256===back.rgbaSha256&&b.rgbaSha256===fresh.rgbaSha256&&b.rgbaSha256===hold&&b.rgbaSha256!==a.rgbaSha256;
   save('determinism',{...meta,ok,previous:a,forward:b,repeat:back,fresh,wallTimeHeld:hold===b.rgbaSha256});if(!ok)throw Error('Computed frame mismatch or clock did not affect pixels.');
 } else if(cmd==='budget'){
   if(load!=='film'||fixture!=='proof')throw Error('Budgets require the full heavy proof fixture.');
   const rows=[], sets=opt('only','').length?[[format,tier]]:[['preview','draft'],['review','review'],['final','final']];
   for(const [f,t] of sets){
     const p=await make(f,t);
     const info=await p.evaluate(g=>window[g].info(),globalName);
     const n=Number(opt('count',f==='final'?'2':'3')), measures=[];
     for(let i=0;i<n;i++){const m=await record(p,frame+i,`${dir}/benchmark-${f}-${t}-${frame+i}.png`);measures.push(m);console.log(`MEASURED ${f}/${t} frame ${m.frame}: ${m.seconds.toFixed(3)}s`);}
     const mean=measures.reduce((a,m)=>a+m.seconds,0)/measures.length;
     rows.push({f,t,info,measures,meanSeconds:mean,projectionHoursForOnePlanningCut:mean*cfg.film.fps*cfg.film.length.planningSeconds/3600});
     save('budget',{...meta,rows,estimateOnly:'Single-machine projection from warmed GPU readback + PNG encode/transfer, not a film render; excludes loading and final video encoding.'});await p.close();
   }
 } else if(cmd==='still'){
   const p=await make();const d=await record(p,frame,`${dir}/frame-${frame}.png`);
   state=await p.evaluate(g=>window[g].info(),globalName);save(`frame-${frame}`,{...meta,info:state,...d});await p.close();
 } else throw Error(`Unknown capture task ${cmd}`);
 if(allErrors.length)throw Error([...new Set(allErrors)].join('\n'));
}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
