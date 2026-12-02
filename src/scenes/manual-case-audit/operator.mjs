// Interactive operator only. No case sequence, fixture, internal state access or route jumps.
// npm ci && npm run build; node src/scenes/manual-case-audit/operator.mjs phone
// Each stdin line is a JSON array: [verb,...args]. Inspect after navigation.
import {chromium} from 'playwright-core';import {preview} from 'vite';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';import {createInterface} from 'node:readline';import assert from 'node:assert/strict';import {staticFingerprint} from '../../../tools/static-fingerprint.mjs';
const pin='e296b86764d9491a31f6548abb65cf432a8618ac',bundle=staticFingerprint(),cfg=JSON.parse(readFileSync('config/showcase.json')),size=process.argv[2]||'phone',phone=size==='phone',vp=cfg.layout.sizes[size],dir=mkdtempSync(join(tmpdir(),'manual-'+size+'-')),sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(bundle,'34b5e7e5a34d82f4ca344766a4f8bd3e02e6a11acf0cfd0496fe674ff3207b5e');
const R={pin,bundle,size,viewport:vp,actions:[],routes:[],requests:[],workers:[],downloads:[],shots:[],external:[],errors:[]};
const save=()=>writeFileSync(join(dir,'journal.json'),JSON.stringify(R,null,2)+'\n');
const server=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+server.httpServer.address().port;
const br=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',args:['--disable-dev-shm-usage','--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const c=await br.newContext({viewport:vp,screen:vp,isMobile:phone,hasTouch:phone,deviceScaleFactor:1,reducedMotion:'reduce',acceptDownloads:true,serviceWorkers:'block'}),p=await c.newPage();p.setDefaultTimeout(5000);R.browser=br.version();R.emptyContext=await c.storageState();
if(phone)await(await c.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:34,bottomMax:34,top:0,left:0,right:0}});
await c.route('**/*',q=>{const a=q.request(),u=new URL(a.url());if(u.origin!==base||a.method()!=='GET'){R.external.push([a.method(),u.href]);return q.abort()}R.requests.push([a.method(),u.pathname,a.resourceType()]);return q.continue()});
p.on('pageerror',e=>R.errors.push(e.message));p.on('response',x=>{if(x.status()>=400)R.errors.push([x.status(),x.url()])});p.on('websocket',s=>R.external.push(['ws',s.url()]));p.on('worker',w=>R.workers.push(new URL(w.url()).pathname));
let downloadJob=Promise.resolve();p.on('download',d=>{downloadJob=(async()=>{const name=d.suggestedFilename(),path=join(dir,name);await d.saveAs(path);const bytes=readFileSync(path);R.downloads.push({name,bytes:bytes.length,sha256:sha(bytes),content:JSON.parse(bytes)});save()})()});
p.on('framenavigated',f=>{if(f===p.mainFrame())R.routes.push(new URL(f.url()).pathname)});
await p.goto(base+cfg.routes.app);await p.locator('main[data-screen="IN-2"]').waitFor();await p.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor();
const heart=await p.locator('#priorbeat-heart canvas').elementHandle(),act=l=>phone?l.tap():l.click();
const info=async()=>({screen:await p.locator('main').getAttribute('data-screen'),path:new URL(p.url()).pathname,text:await p.locator('main').innerText(),controls:await p.locator('a,button,summary,input,select').evaluateAll(els=>els.filter(e=>e.checkVisibility()&&e.getClientRects().length).map(e=>[e.tagName,e.getAttribute('aria-label')||e.innerText||e.closest('label')?.innerText,e.getAttribute('href')||'',e.value||'']).map(a=>a.map(x=>typeof x==='string'?x.slice(0,175):x)))});
const log=async cmd=>{let [v,a,b]=cmd,found;const candidates=async l=>{const vis=[];for(const e of await l.all())if(await e.isVisible())vis.push(e);assert(vis.length,'No visible match: '+a);return vis[0]};
 if(v==='see'){const state=await info();console.log(JSON.stringify(state));return}
 if(v==='text'){const text=await p.locator('main').innerText();console.log(text);R.actions.push({cmd,text});return}
 if(v==='button'||v==='link'){found=await candidates(p.getByRole(v,{name:a,exact:false}));await act(found)}
 else if(v==='summary'){found=await candidates(p.locator('summary').filter({hasText:a}));await act(found)}
 else if(v==='select'){await p.getByLabel(a,{exact:false}).selectOption(b)}
 else if(v==='fill'){await p.getByLabel(a,{exact:false}).fill(b)}
 else if(v==='chart'){const el=p.getByRole('img',{name:/Invented wall chart/});await el.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));const coord=await el.evaluate((e,uv)=>{const pt=new DOMPoint(...uv).matrixTransform(e.getScreenCTM());return [pt.x,pt.y]},a);if(phone)await p.touchscreen.tap(...coord);else await p.mouse.click(...coord)}
 else if(v==='wait'){await p.getByText(a,{exact:false}).first().waitFor({timeout:30000})}
 else if(v==='shot'){const el=p.getByText(b,{exact:false});const t=await candidates(el);await t.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));const file=size+'-'+a+'.png';R.shots.push({file,sha256:sha(await p.screenshot({path:join(dir,file)}))})}
 else if(v==='snapshot'){R[a]=await info()}
 else if(v==='final'){await downloadJob;R.sameHeart=await heart.evaluate(el=>el===document.querySelector('#priorbeat-heart canvas'));save();console.log('FINAL',JSON.stringify({dir,sha256:sha(readFileSync(join(dir,'journal.json'))),downloads:R.downloads.length,external:R.external,errors:R.errors,sameHeart:R.sameHeart}));return 'stop'}
 else throw Error('Unsupported '+v);
 R.actions.push({cmd,screen:await p.locator('main').getAttribute('data-screen'),downloads:R.downloads.length});console.log('OK',JSON.stringify(cmd),R.actions.at(-1).screen)};
console.log('READY',dir,JSON.stringify(await info()));save();
try{for await(const line of createInterface({input:process.stdin})){if(!line.trim())continue;try{const cmd=JSON.parse(line);if(await log(cmd)==='stop')break}catch(e){console.log('OPERATOR',String(e))}save()}}finally{await br.close();await new Promise(r=>server.httpServer.close(r))}
