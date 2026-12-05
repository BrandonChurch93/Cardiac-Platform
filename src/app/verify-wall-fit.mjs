// Whole native phone frames. Only historical replay reproduces the original
// photographer's framing. A passing candidate may not use any scroll command.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {staticFingerprint} from '../../tools/static-fingerprint.mjs';
const modes=['fit','old03','old04'],[mode='fit',dir='dist']=process.argv.slice(2);
assert(modes.includes(mode));const historical=mode!=='fit',out=mkdtempSync(join(tmpdir(),'wall-fit-'+mode+'-'));
const cfg=JSON.parse(readFileSync('config/showcase.json'));
const route=k=>cfg.routes.app+cfg.screens.find(s=>s.code===k).address;
const server=await preview({logLevel:'error',build:{outDir:resolve(dir)},preview:{host:'127.0.0.1',port:0}});
const base='http://127.0.0.1:'+server.httpServer.address().port;
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report={mode,runnerCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),bundle:staticFingerprint(dir),images:{},errors:[],external:[]};
const scope='Recorded lines and editable sketches use wall-chart coordinates. They are not drawn on the 3D heart.';
console.log(out);
try{for(const [width,height] of [[375,667],[390,844]]){
 const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'}),p=await ctx.newPage(),cd=await ctx.newCDPSession(p);
 await cd.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:20,topMax:20,bottom:34,bottomMax:34,left:0,right:0}});
 p.setDefaultTimeout(7500);p.on('pageerror',e=>report.errors.push(e.message));
 await ctx.route('**/*',r=>{if(!r.request().url().startsWith(base)&&!/^data:|^blob:/.test(r.request().url())){report.external.push(r.request().url());return r.abort()}return r.continue()});
 const btn=name=>p.getByRole('button',{name,exact:true}),tap=name=>btn(name).tap(),chart=p.getByRole('img',{name:/Invented wall chart/}),version=p.getByLabel('Working plan version'),choice=p.getByRole('combobox',{name:/^Control point/});
 const settle=async()=>{await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await p.waitForTimeout(280)};
 const open=async(selection)=>{await p.goto(base+route('PL-2')+'?studyFrame=19');await p.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor();
   if(selection)await version.selectOption(selection);await tap('Open wall chart');await tap('Make an editable sketch');await settle()};
 const oldFrame=async()=>{if(historical)await chart.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))};
 const uv=async pt=>{await oldFrame();return chart.evaluate((e,pt)=>{const a=new DOMPoint(...pt).matrixTransform(e.getScreenCTM());return{x:a.x,y:a.y,hit:e.contains(document.elementFromPoint(a.x,a.y))}},pt)};
 const visit=async pt=>{const a=await uv(pt);assert(a.hit);await p.touchscreen.tap(a.x,a.y)};
 const drag=async(a,b)=>{const A=await uv(a),B=await uv(b);assert(A.hit&&B.hit);
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:A.x,y:A.y}]});
   for(const t of [.2,.4,.6,.8,1])await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:A.x+(B.x-A.x)*t,y:A.y+(B.y-A.y)*t}]});
   await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})};
 const pts=()=>chart.locator('polyline').evaluateAll(nodes=>nodes.map(e=>e.getAttribute('points')));
 const snap=async(name)=>{
   if(historical)await settle();await oldFrame();await settle();
   const data=await p.evaluate(scope=>{
     const box=r=>[r.x,r.y,r.width,r.height],rect=e=>e&&box(e.getBoundingClientRect()),screenRect=e=>{const r=e.getBoundingClientRect();return [[.5,.5],[.5,.06],[.5,.94],[.07,.5],[.93,.5]].every(([u,v])=>e.contains(document.elementFromPoint(r.x+r.width*u,r.y+r.height*v)))};
     const note=[...document.querySelectorAll('p')].find(e=>e.textContent===scope),action=[...document.links].find(e=>e.textContent==='Test this sketch →'),diagram=document.querySelector('[data-guide-target="wall-chart"]');
     const letters=e=>{if(!e)return;const t=e.firstChild;return [...t.textContent].map((s,i)=>{const r=new Range();r.setStart(t,i);r.setEnd(t,i+1);const b=r.getBoundingClientRect();return {s,rect:box(b),hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}})};
     const fields=[...document.querySelectorAll('#wall-endpoints input')].map(e=>{const label=e.closest('label'),rg=document.createRange(),tx=label.querySelector('span')||label;rg.selectNodeContents(tx);
       return{box:rect(e),label:label.textContent,rows:[...rg.getClientRects()].filter(r=>r.height>0).map(box),value:e.value,font:getComputedStyle(e).font,lineHeight:getComputedStyle(e).lineHeight,padding:getComputedStyle(e).padding,hit:screenRect(e)}});
     const chip=[...document.querySelectorAll('button')].find(e=>e.textContent==='Demo data');
     const pane=document.querySelector('[class*="chartControls"]'),targets=pane?[...pane.querySelectorAll('button,select,input,summary')].map(e=>({label:e.getAttribute('aria-label')||e.textContent,box:rect(e),hit:screenRect(e)})):[];
     return{scrollY,header:rect(chip?.parentElement),chip:chip&&screenRect(chip),note:letters(note),action:letters(action),capsule:rect(action),capsuleHit:action&&screenRect(action),radius:action&&getComputedStyle(action).borderRadius,chart:rect(diagram),chartHit:screenRect(diagram),fields,targets,focus:document.activeElement?.outerHTML.slice(0,200),outline:getComputedStyle(document.activeElement).outline,controlsScroll:pane?.scrollTop};
   },scope);
   const b=await p.screenshot({path:join(out,width+'-'+name+'.png')});report.images[width+'-'+name]={...data,paths:await pts(),sha256:createHash('sha256').update(b).digest('hex')};console.log(width,name,'scope/CTA/rails',data.note[0].rect,data.capsule,data.fields.map(x=>x.box),data.chart,data.controlsScroll);
   if(historical)return;
   assert(data.chip&&data.chartHit&&data.capsuleHit);assert.equal(data.note.map(x=>x.s).join(''),scope);assert.equal(data.action.map(x=>x.s).join(''),'Test this sketch →');
   assert(data.capsule[1]+data.capsule[3]<=height-34&&data.capsule[3]>=44&&parseFloat(data.radius)>20);
   assert(data.header[1]>=20&&data.chart[1]+data.chart[3]<=height-34);
   for(const t of data.targets)assert(t.hit&&t.box[2]>=44&&t.box[3]>=44,'Control not fully exposed: '+JSON.stringify(t));
   {const spare=await p.evaluate(()=>{const pane=document.querySelector('[class*="chartControls"]'),ends=pane?[...pane.querySelectorAll('button,select,input,summary')].map(e=>e.getBoundingClientRect().bottom):[];return ends.length?pane.getBoundingClientRect().bottom-Math.max(...ends):null});assert(spare===null||spare>=4,'The pane\'s last control ends '+spare+' px inside the pane in '+width+'x'+height+' '+name+'; at least 4 px is asked')}
   if(name==='v2-copy-keyboard-focus')assert.match(data.outline,/solid 2px|2px solid/);
   for(const glyph of [...data.note,...data.action].filter(g=>g.s.trim()))assert(glyph.hit&&glyph.rect[1]>=data.header[1]+data.header[3]&&glyph.rect[1]+glyph.rect[3]<=height-34,JSON.stringify(glyph));
   if(data.fields.length){const [f]=data.fields;assert.deepEqual(data.fields.map(v=>v.label),['Start u (mm)','Start v (mm)','End u (mm)','End v (mm)']);for(const a of data.fields){assert.equal(a.box[1],f.box[1]);assert.equal(a.box[3],44);assert(a.box[2]>=44);assert.equal(a.font,f.font);assert.equal(a.lineHeight,f.lineHeight);assert.equal(a.padding,f.padding);assert.deepEqual(a.rows.map(v=>[v[1],v[3]]),f.rows.map(v=>[v[1],v[3]]));assert(a.hit,'Endpoint field clipped');}}
 };
 try{
   const A=['42,42 42,47','13,17 21,17'],B=['42,42 49,42',A[1]];
   await open('none');for(const pt of [[42,42],[42,47],[13,17],[21,17]])await visit(pt);assert.deepEqual(await pts(),A);await snap('authored-before');
   if(mode!=='old04'){await visit([42,47]);await visit([49,42]);assert.deepEqual(await pts(),[...A,'42,47 49,42']);await snap('added-not-moved');await tap('Remove last line')}
   if(mode!=='old03'){await tap('Edit existing point');assert.equal(await choice.inputValue(),'');await drag([42,47],[49,42]);assert.equal(await choice.inputValue(),'0:1');await tap('Apply move');assert.deepEqual(await pts(),B);await snap('after-native-move');
     if(!historical){
       const first=p.getByRole('spinbutton',{name:'Start u (mm)',exact:true});await first.tap();
       for(const [i,name] of ['Start u','Start v','End u','End v'].entries()){const active=p.getByRole('spinbutton',{name:name+' (mm)',exact:true});assert(await active.evaluate(e=>e===document.activeElement));await p.keyboard.type(String(11+i));if(i<3)await p.keyboard.press('Tab')}
       await snap('end-v-filled');
     }
     await open('v2');assert.deepEqual(await pts(),['34,22 34,50','64,17 64,35']);await tap('Edit existing point');assert.equal(await choice.inputValue(),'');await drag([64,35],[64,40]);assert.equal(await choice.inputValue(),'1:1');await snap('v2-copy-drag');
     if(!historical){await p.keyboard.press('Tab');assert(await p.getByRole('spinbutton',{name:'U (mm)',exact:true}).evaluate(e=>e===document.activeElement));await snap('v2-copy-keyboard-focus');
       const a=p.getByRole('link',{name:/Test this sketch/});await a.tap();await tap('Run local study');const res=p.locator('[data-computed-study]');await res.waitFor({timeout:20000});assert.match(await res.innerText(),/46 mm/);
       await p.goBack();await tap('Open wall chart');assert.deepEqual(await pts(),['34,22 34,50','64,17 64,35']);await tap('Edit existing point');assert.equal(await choice.inputValue(),'');await drag([64,35],[64,40]);await tap('Apply move');await a.tap();await tap('Run local study');await res.waitFor({timeout:20000});assert.match(await res.innerText(),/51 mm/);
     }
   }
 }finally{await ctx.close()}
}assert.deepEqual(report.errors,[]);assert.deepEqual(report.external,[]);report.passed=true;
}finally{writeFileSync(join(out,'audit.json'),JSON.stringify(report,null,2));await browser.close();await server.close()}
