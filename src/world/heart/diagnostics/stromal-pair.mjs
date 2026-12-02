// Exactly the two evidence poses; output and all sampled fields must be private.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';import {join,resolve} from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright-core';import {createServer} from 'vite';
const dir=resolve(process.argv[2]??'');assert(dir.startsWith('/tmp/'));for(const m of ['front','oblique'])assert(!existsSync(join(dir,m+'.png')));
const met=JSON.parse(readFileSync(join(dir,'measurements.json'))),sha=x=>createHash('sha256').update(x).digest('hex');
assert(met.unpairedEdges===0&&met.buriedJoinMm===0&&met.addedTriangles===0&&met.minMeasuredGeometricCoverMm>.10&&met.actualTriangleMaxFixedShiftCorrelation<.5);
for(const name of ['mesh','volume','interface'])assert.equal(sha(readFileSync(join(dir,name+'.bin'))),met[name+'SHA256']);
const cfg=JSON.parse(readFileSync('config/showcase.json'));for(const k of cfg.keys)assert.equal(sha(readFileSync(k.file)),k.sha256);
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false},plugins:[{name:'private-stromal',configureServer(s){s.middlewares.use('/__stromal',(req,res)=>{
 const name=req.url.slice(1);if(name==='page'){res.setHeader('content-type','text/html');res.end('<!doctype html><meta charset=utf-8><canvas></canvas><script type=module src="/src/world/heart/diagnostics/stromal-client.mjs"></script>');}
 else if(['mesh','volume','interface'].includes(name)){res.setHeader('content-type','application/octet-stream');res.end(readFileSync(join(dir,name+'.bin')));}else{res.statusCode=404;res.end();}});}}]});await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
try{const p=await browser.newPage({viewport:{width:552,height:408},deviceScaleFactor:1}),errors=[];p.on('pageerror',x=>errors.push(String(x)));p.on('console',x=>{if(x.type()==='error'&&!x.text().includes('404'))errors.push(x.text());});
 await p.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());await p.goto(origin+'/__stromal/page');await p.waitForFunction(()=>typeof window.proof==='function',undefined,{timeout:30000});
 for(const mode of ['front','oblique']){const start=performance.now(),{png,...r}=await p.evaluate(([d,m])=>window.proof(d,m),[met,mode]);assert.deepEqual(errors,[]);assert(r.drawCalls===1&&r.glError===0);const bytes=Buffer.from(png,'base64');writeFileSync(join(dir,mode+'.png'),bytes);
 Object.assign(r,{meshSHA256:met.meshSHA256,sha256:sha(bytes),revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),errors,seconds:(performance.now()-start)/1000});writeFileSync(join(dir,mode+'.json'),JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r));}
}finally{await browser.close();await server.close();}
