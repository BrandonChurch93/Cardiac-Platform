// Targeted diagnosis only. Never alters the original screen gate or its evidence.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const cfg=JSON.parse(readFileSync('config/showcase.json')),rev=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),out=resolve('out/work/disclosure-'+rev.slice(0,7));mkdirSync(out,{recursive:true});
const path=code=>cfg.routes.app+cfg.screens.find(s=>s.code===code).address,server=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+server.httpServer.address().port;
const r={revision:rev,started:new Date().toISOString(),diagnosticOnly:true,runs:[]};let browser;
// Compute both the unmodified geometry predicate and Chromium paint evidence
// for the same text-node pairs. Visible text inside open disclosures and the
// summary of a closed disclosure remain eligible; no blanket details filter.
function measure({first,second,summary='Recorded case clock'}){
  const clip=(a,b)=>({left:Math.max(a.left,b.left),top:Math.max(a.top,b.top),right:Math.min(a.right,b.right),bottom:Math.min(a.bottom,b.bottom)});
  const box=el=>el.getBoundingClientRect().toJSON();
  function selector(el){const bits=[];for(let p=el;p&&p.tagName!=='HTML';p=p.parentElement){bits.unshift(p.tagName.toLowerCase()+':nth-child('+([...p.parentElement.children].indexOf(p)+1)+')');if(p.id){bits[0]='#'+CSS.escape(p.id);break;}}return bits.join(' > ');}
  const vis=e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true,contentVisibilityAuto:true});
  const viewport={left:0,top:0,right:innerWidth,bottom:innerHeight};
  function describe(el,n){const range=document.createRange();range.selectNodeContents(n);const ranges=[...range.getClientRects()].map(b=>b.toJSON()),d=el.closest('details'),clipped=ranges.flatMap(rect=>{
    let b=clip(rect,viewport);for(let p=el;p;p=p.parentElement){const s=getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden'||s.opacity==='0')return [];if(/auto|scroll|hidden|clip/.test(s.overflowX+' '+s.overflowY))b=clip(b,p.getBoundingClientRect());}return b.right-b.left>1&&b.bottom-b.top>1?[b]:[];
  });return {selector:selector(el),tag:el.tagName,text:n.textContent.trim(),rect:box(el),ranges,clipped,visible:vis(el),defaultCheckVisibility:el.checkVisibility(),hiddenAncestor:!!el.closest('[hidden]'),details:d?{selector:selector(d),open:d.open,inSummary:!!el.closest('summary'),contentVisibility:getComputedStyle(d,'::details-content').contentVisibility,display:getComputedStyle(el).display,visibility:getComputedStyle(el).visibility}:null};}
  const a=[],b=[],summaries=[],walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while(n=walker.nextNode()){const el=n.parentElement,t=n.textContent.trim();if(!t||!el||el.closest('script,style,svg,[hidden],dialog:not([open])'))continue;
    if(first.includes(t)&&el.closest('details'))a.push(describe(el,n));
    if(second.includes(t)&&!el.closest('details'))b.push(describe(el,n));
    if(t===summary&&el.closest('summary'))summaries.push(describe(el,n));
  }
  const overlaps=[];for(const x of a)for(const y of b)for(const cx of x.clipped)for(const cy of y.clipped){
    const z=clip(cx,cy),w=z.right-z.left,h=z.bottom-z.top;if(w>3&&h>Math.min(cx.bottom-cx.top,cy.bottom-cy.top)*.5&&w*h>25){const at=[z.left+w/2,z.top+h/2],stack=document.elementsFromPoint(...at),hit=stack[0];
      overlaps.push({texts:[x.text,y.text],selectors:[x.selector,y.selector],intersection:z,point:at,top:hit?selector(hit):null,stack:stack.map(selector),firstHit:document.querySelector(x.selector).contains(hit),secondHit:document.querySelector(y.selector).contains(hit),bothCheckVisible:x.visible&&y.visible});}
  }return {scrollY,viewport:[innerWidth,innerHeight],first:a,second:b,summaries,overlaps};
}
const args={first:['Twin v3 signed','Plan v2: 2 lines, 46 mm. 0 loops','Mon 14:30','Twin v2, 4 slices corrected'],second:['Return to cases','A. Lund','/','doctor','Model limits']};
try{
  browser=await chromium.launch({executablePath:'/opt/pplx-chromium/chrome',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking']});
  r.browser=browser.version();
  for(const [size,viewport] of Object.entries(cfg.layout.sizes)){const mobile=size==='phone',ctx=await browser.newContext({viewport,screen:viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'}),page=await ctx.newPage();page.setDefaultTimeout(7500);
    if(mobile){const cdp=await ctx.newCDPSession(page);await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:34,bottomMax:34,top:0,left:0,right:0}});}
    const item={size,viewport,states:{},errors:[]};r.runs.push(item);
    page.on('pageerror',e=>item.errors.push(e.message));await ctx.route('**/*',req=>{const u=new URL(req.request().url());if(u.origin!==base&&!['data:','blob:','about:'].includes(u.protocol)){item.errors.push('outside: '+u.origin);return req.abort();}return req.continue();});
    const act=l=>mobile?l.tap():l.click(),sum=page.locator('summary').filter({hasText:'Recorded case clock'}),button=page.getByRole('link',{name:'Return to cases',exact:true});
    await page.goto(base+path('SY-2')+'?studyFrame=19',{waitUntil:'networkidle'});await page.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor();
    for(const state of ['closedInitial','open','closedAgain']){
      if(state!=='closedInitial')await act(sum);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const m=await page.evaluate(measure,args);assert.equal(m.summaries[0].details.open,state==='open');assert.equal(m.summaries[0].visible,true);
      if(state==='open'){const target=page.locator('details[open] dd').filter({hasText:'Twin v3 signed'}).first();await target.scrollIntoViewIfNeeded();
        m.openBodyInView=await page.evaluate(measure,args);assert(m.openBodyInView.first.find(x=>x.text==='Twin v3 signed').visible);}
      const name=size+'-'+state+'.png',bytes=await page.screenshot({path:join(out,name)});m.png={name,sha256:createHash('sha256').update(bytes).digest('hex')};item.states[state]=m;
    }
    await act(button);await page.locator('main[data-screen="IN-2"]').waitFor();item.returnPath=new URL(page.url()).pathname;assert.equal(item.returnPath,path('IN-2'));assert.deepEqual(item.errors,[]);
    await ctx.close();
  }
  // Isolated fixture, not a modified app: truly painted text inside an open
  // disclosure overlaps a sibling; summary and body are checked independently.
  const ctrl=await browser.newPage({viewport:{width:600,height:400}});await ctrl.setContent('<style>body{margin:0;font:20px/30px sans-serif}#inside,#other{position:absolute;left:20px;top:80px}#other{left:25px}summary{width:180px}</style><details open><summary>Test summary</summary><span id="inside">Open painted content</span></details><div id="other">Visible sibling text</div>');
  const opts={first:['Open painted content'],second:['Visible sibling text'],summary:'Test summary'};
  const opened=await ctrl.evaluate(measure,opts);assert(opened.overlaps.some(p=>p.bothCheckVisible));await ctrl.locator('summary').click();const closed=await ctrl.evaluate(measure,opts);assert(closed.summaries[0].visible);r.isolatedControl={opened,closed};r.completed=true;
}catch(e){r.failure=String(e.stack??e);process.exitCode=1;}
finally{await browser?.close();await server.close();writeFileSync(join(out,'audit.json'),JSON.stringify(r,null,2)+'\n');console.log(JSON.stringify({completed:r.completed,failure:r.failure,runs:r.runs.map(x=>[x.size,x.states.closedInitial?.overlaps.map(y=>[...y.texts,y.bothCheckVisible,y.secondHit]),x.returnPath])}));}
