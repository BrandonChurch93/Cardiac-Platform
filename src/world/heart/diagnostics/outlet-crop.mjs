// Cheap localized product-fixture study, not a chart, public artifact or scored round.
import {execFileSync} from 'node:child_process';import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';import {join,resolve} from 'node:path';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {createServer} from 'vite';import {chromium} from 'playwright-core';
const out=resolve(process.argv[2]??''),angle=process.argv[3]??'front';assert(out.startsWith('/tmp/')&&!existsSync(out)&&['front','oblique'].includes(angle));const sha=b=>createHash('sha256').update(b).digest('hex');
const cfg=JSON.parse(readFileSync('config/showcase.json'));for(const k of cfg.keys)assert.equal(sha(readFileSync(k.file)),k.sha256);
const model=sha(readFileSync('src/world/heart/cardiac-atlas.glb'));assert.equal(model,JSON.parse(readFileSync('src/world/heart/atlas-members.json')).derivedGlbSHA256);
const W=720,H=368,html=`<canvas id=c></canvas><script type=module>
import {SceneCore} from '/src/core/SceneCore.ts';import {makeAtlasHeart} from '/src/world/heart/index.ts';
window.take=()=>{const core=new SceneCore(c,makeAtlasHeart,false);core.setTier('review');core.size(${W},${H},'private-upper-root-crop');
const V=core.setView({center:[-1,39,7],fieldWidthMm:88,azimuth:${angle==='front'?0:.39},elevation:${angle==='front'?0:.27}});
core.draw(18);const res={view:V,info:core.info(),png:c.toDataURL('image/png').split(',')[1]};core.dispose();return res;};</script>`;
const server=await createServer({logLevel:'error',server:{host:'127.0.0.1',port:0,open:false,hmr:false},plugins:[{name:'upper-proof',configureServer(s){s.middlewares.use('/__upper',(_,res)=>{res.setHeader('content-type','text/html');res.end(html);});}}]});await server.listen();const origin='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
try{const p=await browser.newPage({viewport:{width:W,height:H},deviceScaleFactor:1}),errors=[];p.on('pageerror',m=>errors.push(String(m)));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text());});
await p.route('**/*',r=>r.request().url().startsWith(origin+'/')||r.request().url().startsWith('data:')?r.continue():r.abort());await p.goto(origin+'/__upper');await p.waitForFunction(()=>typeof window.take==='function',undefined,{timeout:30000});
const {png,...r}=await p.evaluate(()=>window.take());assert.deepEqual(errors,[]);const image=Buffer.from(png,'base64');mkdirSync(out,{mode:0o700});writeFileSync(join(out,'crop.png'),image);Object.assign(r,{scope:'upper crop only',revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),model,sha256:sha(image),angle,errors});
writeFileSync(join(out,'receipt.json'),JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify(r));}finally{await browser.close();await server.close();}
