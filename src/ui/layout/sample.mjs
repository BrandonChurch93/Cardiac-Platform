// Standalone starter. No host routing, production imports, screenshots or
// visible mutations. An incomplete layout assessment exits nonzero by design.
import {readFileSync,writeFileSync} from 'node:fs';import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';import {chromium} from 'playwright-core';import {createServer,preview} from 'vite';
import {staticFingerprint} from '../../../tools/static-fingerprint.mjs';
const out=process.argv[2];if(!out)throw Error('Supply explicit trace JSON output path');
const cfg=JSON.parse(readFileSync('config/showcase.json')),sha=b=>createHash('sha256').update(b).digest('hex');
const sourceHead=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const metadata={appRevision:execFileSync('git',['log','-1','--format=%H','--','src/app','src/ui/room.module.css','src/ui/session.module.css','src/core','config'],{encoding:'utf8'}).trim(),dist:staticFingerprint(),configSha:sha(readFileSync('config/showcase.json')),frame:19,units:'CSS viewport px',scope:'starter geometry only',wholeProductLayoutcheck:'incomplete',runs:[]};
Object.assign(metadata,{sourceHead,samplerFiles:Object.fromEntries(['sample.mjs','runtime.ts','spatial.ts','geometry.ts','paint.ts'].map(p=>[p,sha(readFileSync(new URL(p,import.meta.url)))]))});
const loader=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error'});
let app,browser;
try{
 const {readWorkspace}=await loader.ssrLoadModule('/src/ui/layout/runtime.ts'),{evaluate,solve}=await loader.ssrLoadModule('/src/ui/layout/spatial.ts');
 const {auditPaint}=await loader.ssrLoadModule('/src/ui/layout/paint.ts');
 app=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0}});const origin='http://127.0.0.1:'+app.httpServer.address().port;
 browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});metadata.browser=browser.version();
 for(const [name,vp] of [['wide',cfg.layout.sizes.wide],['medium',cfg.layout.sizes.medium],['phone',cfg.layout.sizes.phone],['short',{width:375,height:667}]]){
   const mobile=['phone','short'].includes(name),insets={top:mobile?20:0,bottom:mobile?34:0,left:0,right:0},ctx=await browser.newContext({viewport:vp,screen:vp,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'reduce'}),page=await ctx.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));const cmd=await ctx.newCDPSession(page);await cmd.send('Emulation.setSafeAreaInsetsOverride',{insets:{...insets,topMax:insets.top,bottomMax:insets.bottom}});
   for(const screen of ['FI-4','PL-2']){
     const url=origin+cfg.routes.app+cfg.screens.find(s=>s.code===screen).address+'?studyFrame=19';
     await page.goto(url);await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor();await page.evaluate(()=>document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))));
     const read=await page.evaluate(readWorkspace,{key:[screen,name,'19',metadata.dist].join('/'),insets});if(read.screen!==screen||read.missing.length||!read.canvas||read.rendered?.frame!=='19'||!read.panels.length||errors.length)throw Error('Incomplete DOM capture '+screen+': '+JSON.stringify([read.missing,read.rendered,errors]));
     const verdict=evaluate(read.frame,read.observed),proposal=solve(read.frame);
     const paint=auditPaint(read.frame,read.observed,{kind:'unavailable',reason:'No projected panel corners or painted cap metrics were supplied by the stand-in.'});
     metadata.runs.push({name,screen,insets,read,verdict,proposal,paint});
   }await ctx.close();
 }
 writeFileSync(out,JSON.stringify(metadata,null,1)+'\n');
 console.log(JSON.stringify({output:out,bundle:metadata.dist,runs:metadata.runs.map(r=>[r.screen,r.name,r.verdict.ok,r.proposal.kind]),wholeProductLayoutcheck:metadata.wholeProductLayoutcheck}));
 if(metadata.runs.some(r=>!r.verdict.ok||!r.paint.ok))process.exitCode=2;
}finally{await browser?.close();await app?.close();await loader.close();}
