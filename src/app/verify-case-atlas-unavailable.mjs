// No GPU rendering, screenshots, fake getContext or injected failure:
// ordinary navigation with Chromium's WebGL feature disabled at startup.
import {preview} from 'vite';import {chromium} from 'playwright-core';import assert from 'node:assert/strict';
import {writeFileSync,readFileSync} from 'node:fs';import {join} from 'node:path';import {staticFingerprint} from '../../tools/static-fingerprint.mjs';
const out=process.argv[2],cfg=JSON.parse(readFileSync('config/showcase.json')),srv=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+srv.httpServer.address().port;
const br=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',args:['--no-sandbox','--disable-webgl','--disable-webgl2']});
try{const p=await br.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/app/cases/');const key=p.locator('#case-atlas-key');await p.getByText('Atlas preview unavailable. Case details are still available.').waitFor();
 const row={bundle:staticFingerprint(),viewport:[390,844],webgl2:await p.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),key:await key.innerText(),stage:await p.locator('#priorbeat-heart').innerText(),slots:await p.locator('[data-case-atlas-slot][data-atlas-state="unavailable"]').count(),images:await p.locator('img[data-case-atlas-image]').count(),links:await p.getByRole('region',{name:'Case gallery'}).getByRole('link').count()};
 assert(!row.webgl2&&row.slots===8&&row.links===8&&row.images===0&&row.stage.includes('demo screens remain available'));
 await p.getByRole('link',{name:/Lucia Fenquell/}).tap();await p.locator('main[data-screen="HO-3"]').waitFor();assert((await p.locator('main').innerText()).includes(cfg.cases.wording.find(w=>w.id==='card-only').text));row.route=new URL(p.url()).pathname;row.errors=errors;assert.deepEqual(errors,[]);writeFileSync(join(out,'unavailable.json'),JSON.stringify(row,null,2));console.log(JSON.stringify(row));
}finally{await br.close();await srv.close()}
