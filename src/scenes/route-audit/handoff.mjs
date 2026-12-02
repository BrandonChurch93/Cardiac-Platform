// Independent static-dist browser witness. No clinical data, external requests or service.
// Run after npm run build; private files only, under ignored out/work/.
import {chromium} from 'playwright-core';
import {createServer} from 'node:http';
import {createReadStream,readFileSync,writeFileSync,mkdirSync,statSync,existsSync,readdirSync} from 'node:fs';
import {resolve,join,extname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const cfg=JSON.parse(readFileSync('config/showcase.json')),c=cfg.cases,w=c.wren;
const p=c.list.find(x=>x.id===c.demoCase),s=cfg.screens, v=w.versions.current.plan,old=w.versions.plan.find(x=>x.v!==v).v;
const who=c.people.find(x=>x.id===c.signedInAs).name, plan=w.plans[v], signature=id=>w.signoffs.find(a=>a.id===id);
const route=code=>cfg.routes.app+s.find(x=>x.code===code).address, root=resolve('dist');
const sha=b=>createHash('sha256').update(b).digest('hex'),rev=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const out=resolve('out/work/independent-handoff-'+rev.slice(0,7)), downloads=join(out,'browser-downloads');
mkdirSync(downloads,{recursive:true});
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.svg':'image/svg+xml','.glb':'model/gltf-binary'};
const server=createServer((req,res)=>{try{
  const u=new URL(req.url,'http://127.0.0.1');let f=resolve(root,'.'+decodeURIComponent(u.pathname));
  if((f!==root&&!f.startsWith(root+sep))||!existsSync(f)){res.writeHead(404);res.end();return;}
  if(statSync(f).isDirectory())f=join(f,'index.html');
  if(!existsSync(f)){res.writeHead(404);res.end();return;}
  res.setHeader('content-type',mime[extname(f)]??'application/octet-stream');createReadStream(f).pipe(res);
}catch{res.writeHead(400);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
// Construct independent expected bytes from showcase config and the actual
// user action. No application serializer, production output or golden import.
const signedHere={source:'this sitting',who,what:'Signed in this sitting.',when:null};
const payloadFor=recorded=>({schema:'priorbeat.demo-handoff/1',disclaimer:cfg.brand.footLine,destination:{facility:c.hospital,room:w.handoff.room.value},
  identity:{name:p.patient,caseId:p.id},twin:{version:w.versions.current.twin,signoff:recorded?{source:'recorded',...signature('twin-signed')}:signedHere},
  plan:{version:v,provenance:'recorded demo plan',lines:plan.lines.value,lengthMm:plan.length.value,points:plan.points.value,
    targets:plan.lineList.map(l=>({name:l.name,location:l.place,lengthMm:l.length.value,points:l.points.value})),approach:w.plans.approach.value,recordedResult:plan.result.value},
  demoSafety:{nearestArteryMm:w.safety.nearestArtery.value,breathingNerveMm:w.safety.breathingNerve.value,clot:w.safety.clot.value},
  approval:recorded?{source:'recorded',...signature('plan-signed')}:signedHere,
  transfer:{mode:'local demo download; no network transmission',receivedBy:w.handoff.room.value,by:who,recordedTime:recorded?w.handoff.sent.value:null}});
const expected=payloadFor(false),recordedExpected=payloadFor(true);
const report={rev,configSha256:sha(readFileSync('config/showcase.json')),started:new Date().toISOString(),passed:false,runs:[]};
let browser;
try{
  browser=await chromium.launch({executablePath:'/opt/pplx-chromium/chrome',headless:true,downloadsPath:downloads,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
  report.browser=browser.version();
  for(const size of ['phone','wide']){
    const vp=cfg.layout.sizes[size],phone=size==='phone',r={size,viewport:vp,passed:false,steps:[],errors:[],outside:[],downloads:[],negative:[],pictures:[],targets:[]};report.runs.push(r);
    const dir=join(out,size);mkdirSync(dir,{recursive:true});
    const ctx=await browser.newContext({viewport:vp,screen:vp,deviceScaleFactor:1,isMobile:phone,hasTouch:phone,acceptDownloads:true,reducedMotion:'reduce'}),page=await ctx.newPage();
    const session=await ctx.newCDPSession(page);if(phone)await session.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:34,bottomMax:34,top:0,left:0,right:0}});
    page.setDefaultTimeout(7500);
    page.on('pageerror',e=>r.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')r.errors.push(m.text());});
    page.on('response',resp=>{if(resp.status()>=400)r.errors.push('HTTP '+resp.status()+' '+new URL(resp.url()).pathname);});
    await ctx.route('**/*',req=>{const u=new URL(req.request().url());if(u.origin!==base&&!['data:','blob:','about:'].includes(u.protocol)){r.outside.push(u.origin);return req.abort();}return req.continue();});
    page.on('download',d=>r.downloads.push(d.suggestedFilename()));
    const receiptText='Received by '+w.handoff.room.value,received=()=>page.getByText(receiptText,{exact:true});
    const panel=label=>page.getByRole('region',{name:label,exact:true});
    const waitAt=async code=>{await page.locator('main[data-screen="'+code+'"]').waitFor();await page.locator('#priorbeat-heart[data-heart-ready="true"][data-fixture="phase-1-atlas-heart"] canvas').waitFor();
      assert.equal(new URL(page.url()).pathname,route(code));r.steps.push(code);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'Horizontal document overflow');};
    const act=async l=>phone?l.tap():l.click();
    const nav=async code=>{await act(page.getByRole('button',{name:'Screen index',exact:true}));await act(page.locator('dialog[open] a[href="'+route(code)+'"]'));await waitAt(code);};
    const shot=async label=>{const b=await page.screenshot({path:join(dir,label+'.png')});r.pictures.push({label,sha256:sha(b),bytes:b.length});};
    async function usable(loc,label){const b=await loc.boundingBox();assert(b&&b.width>0&&b.height>0,label+' missing');r.targets.push({label,width:b.width,height:b.height});if(phone)assert(b.width>=cfg.layout.minTouchPx-.1&&b.height>=cfg.layout.minTouchPx-.1,label+' too small');}
    try{
      await page.goto(base+route('TW-4')+'?studyFrame=19',{waitUntil:'networkidle'});await waitAt('TW-4');
      const init=await page.evaluate(()=>{window.__handoffAtlas=document.querySelector('#priorbeat-heart canvas');return {loaded:performance.timeOrigin,triangleCount:document.getElementById('priorbeat-heart').dataset.triangles};});
      r.initialAtlas=init;const twin=panel('Twin review'),review=twin.getByRole('button',{name:'Review next flagged item'}),signTwin=twin.getByRole('button',{name:'Sign off the twin'});
      for(let n=w.twinReview.toReview.value;n>0;n--){assert.equal(await twin.locator('dt').filter({hasText:'Still to review'}).locator('+ dd').innerText(),String(n));assert.equal(await signTwin.count(),0);await act(review);}
      await act(signTwin);assert(await twin.getByText('Twin signed in this sitting. '+who+'.',{exact:true}).isVisible());r.manualTwinReviewCount=w.twinReview.toReview.value;
      await nav('PL-2');const version=page.getByLabel('Working plan version');assert.equal(await version.inputValue(),'none');await version.selectOption(v);
      await usable(version,'Plan-version selector');await version.selectOption(old);await nav('PL-4');assert.equal(await version.inputValue(),old);
      assert(await page.getByText(w.plans[old].result.value,{exact:true}).isVisible());
      await page.goBack();await waitAt('PL-2');assert.equal(await version.inputValue(),old);
      const tools=page.locator('summary').filter({hasText:'Working copy'});await act(tools);
      await act(page.getByRole('button',{name:'Undo change'}));assert.equal(await version.inputValue(),v);
      await act(page.getByRole('button',{name:'Redo change'}));assert.equal(await version.inputValue(),old);
      await version.selectOption(v);r.reversible=true;
      const beforeFiles=readdirSync(downloads).length;
      await nav('HO-3');assert(await page.getByText('The plan is not signed. Review it before handoff.',{exact:true}).isVisible());
      assert.equal(await page.getByRole('button',{name:'Download demo handoff'}).count(),0);assert.equal(await received().count(),0);r.unsignedRefused=true;
      await act(page.getByRole('link',{name:'Review the plan'}));await waitAt('HO-1');
      const sign=page.getByRole('button',{name:'Sign this plan in this sitting'});await usable(sign,'Sign selected plan');await act(sign);
      const desc='Signed in this sitting. '+who+'.';assert(await page.getByText(desc,{exact:true}).isVisible());
      await nav('HO-2');const one=panel('One-page plan');assert.equal(await version.inputValue(),v);assert(await one.getByText(desc,{exact:true}).isVisible());
      assert(await one.getByText(plan.length.value+' '+plan.length.unit,{exact:true}).isVisible());
      await one.getByText(desc,{exact:true}).scrollIntoViewIfNeeded();await shot('signed-plan');
      await nav('HO-3');
      const fill=async(name,id)=>{await page.getByLabel('Confirm demo patient name').fill(name);await page.getByLabel('Confirm demo case ID').fill(id);};
      const submit=page.getByRole('button',{name:'Download demo handoff'});await usable(submit,'Download submit');await usable(page.getByLabel('Confirm demo patient name'),'Identity name');await usable(page.getByLabel('Confirm demo case ID'),'Identity ID');
      for(const field of ['name','case ID']){
        await fill(field==='name'?'Incorrect demo name':p.patient,field==='case ID'?'C-0000':p.id);await act(submit);
        const alert=page.getByRole('alert');await alert.waitFor();assert.equal(await alert.innerText(),'Name or case ID does not match the demo record. Nothing was downloaded.');
        assert.equal(await received().count(),0);assert.equal(r.downloads.length,0);assert.equal(readdirSync(downloads).length,beforeFiles);
        if(field==='case ID'){await alert.scrollIntoViewIfNeeded();await shot('rejected-id');}
        await nav('IN-4');assert(await page.getByText('No handoff downloaded in this sitting.',{exact:true}).isVisible());assert.equal(await received().count(),0);
        await page.goBack();await waitAt('HO-3');assert.equal(r.downloads.length,0);r.negative.push({field,downloadEvents:0,newBrowserFiles:0,receiptOnExport:false,receiptInFeed:false});
      }
      await fill(p.patient,p.id);
      let file;
      for(let attempt=1;attempt<=2&&!file;attempt++){
        r.validAttempts=attempt;try{[file]=await Promise.all([page.waitForEvent('download',{timeout:3500}),act(submit)]);}
        catch(e){if(attempt===2)throw e;await fill(p.patient,p.id);}
      }
      const fileName=[cfg.brand.name.toLowerCase(),p.slug,v,'demo-handoff'].join('-')+'.json';
      assert.equal(file.suggestedFilename(),fileName);assert.equal(await file.failure(),null);
      const target=join(dir,fileName);await file.saveAs(target);const body=readFileSync(target);assert.deepEqual(JSON.parse(body),expected);assert.equal(body.toString(),JSON.stringify(expected,null,2)+'\n');
      assert.equal(r.downloads.length,1);r.payload={sha256:sha(body),bytes:body.length,exactCanonicalBytes:true,filename:fileName,schema:expected.schema,lines:expected.plan.lines,lengthMm:expected.plan.lengthMm,points:expected.plan.points,targets:expected.plan.targets.length,approval:expected.approval.source,twinSignoff:expected.twin.signoff,transfer:expected.transfer};
      await received().waitFor();await received().scrollIntoViewIfNeeded();await shot('confirmed-handoff');
      await act(page.getByRole('link',{name:'Open notifications'}));await waitAt('IN-4');assert(await received().isVisible());
      await act(page.getByRole('link',{name:'Open the handoff'}));await waitAt('HO-3');assert(await received().isVisible());
      assert(await page.getByText(desc,{exact:true}).isVisible());r.notifyAndBacklink=true;
      r.sameAtlas=await page.evaluate(()=>window.__handoffAtlas===document.querySelector('#priorbeat-heart canvas')&&document.querySelector('#priorbeat-heart').dataset.heartReady==='true');
      assert(r.sameAtlas);assert.equal(await page.evaluate(()=>performance.timeOrigin),init.loaded);
      await page.goto(base+route('HO-3')+'?studyFrame=19&cold=1',{waitUntil:'networkidle'});await waitAt('HO-3');assert(await page.evaluate(()=>!window.__handoffAtlas));
      const ref=signature('plan-signed');assert(await page.getByText([ref.what,ref.who,ref.when].join('. '),{exact:true}).isVisible());assert.equal(await received().count(),0);
      await nav('IN-4');assert(await page.getByText('No handoff downloaded in this sitting.',{exact:true}).isVisible());assert.equal(r.downloads.length,1);r.coldPreset=true;
      await nav('HO-3');await fill(p.patient,p.id);const [coldFile]=await Promise.all([page.waitForEvent('download'),act(submit)]);
      assert.equal(coldFile.suggestedFilename(),fileName);assert.equal(await coldFile.failure(),null);
      const coldTarget=join(dir,'recorded-'+fileName);await coldFile.saveAs(coldTarget);const coldBytes=readFileSync(coldTarget);
      assert.deepEqual(JSON.parse(coldBytes),recordedExpected);assert.equal(coldBytes.toString(),JSON.stringify(recordedExpected,null,2)+'\n');
      assert.equal(r.downloads.length,2);await received().waitFor();r.recordedPayload={sha256:sha(coldBytes),bytes:coldBytes.length,exactCanonicalBytes:true,schema:recordedExpected.schema,twinSignoff:recordedExpected.twin.signoff,approval:recordedExpected.approval,transfer:recordedExpected.transfer};
      assert.deepEqual(r.outside,[]);assert.deepEqual(r.errors,[]);r.passed=true;
    }catch(e){r.failure=String(e.stack??e);console.log(size+' FAILED: '+r.failure);}
    finally{await ctx.close();writeFileSync(join(out,'audit.json'),JSON.stringify(report,null,2)+'\n');console.log(size+' '+(r.passed?'passed':'failed')+'; steps '+r.steps.length+'; downloads '+r.downloads.length);}
  }
  report.passed=report.runs.length===2&&report.runs.every(r=>r.passed);if(!report.passed)process.exitCode=1;
}finally{await browser?.close();await new Promise(r=>server.close(r));report.finished=new Date().toISOString();writeFileSync(join(out,'audit.json'),JSON.stringify(report,null,2)+'\n');}
