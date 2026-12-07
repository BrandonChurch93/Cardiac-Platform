// Independently read the BUILT FI-4 composition. An optional existing
// private directory receives two JPEG originals; the gate writes none.
// Run alone: node src/app/verify-findings-rail.mjs [directory]
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {serveBuilt} from './smoke-server.mjs';
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),site=await serveBuilt();
const screens=[[1920,1080],[1512,860],[1440,900],[1440,840],[1440,940],[1440,1200],[2560,1440]];
const floorShare=cfg.layout.text.minCapShare,capRatio=.66,touch=cfg.layout.minTouchPx;
const expr=s=>'document.querySelector('+JSON.stringify(s)+')';
const length=(q,a,b)=>Math.hypot(q[a]-q[b],q[a+1]-q[b+1]);
const vertical=q=>Math.min(length(q,0,6),length(q,2,4)),horizontal=q=>Math.min(length(q,0,2),length(q,6,4));
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',ignoreDefaultArgs:['--hide-scrollbars'],
    args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1920,height:1080}}),cdp=await page.context().newCDPSession(page);
  const object=async expression=>(await cdp.send('Runtime.evaluate',{expression})).result.objectId;
  const quad=async id=>(await cdp.send('DOM.getBoxModel',{objectId:id})).model.border;
  const box=async s=>quad(await object(expr(s)));
  const textQuads=async id=>(await cdp.send('DOM.getContentQuads',{objectId:id})).quads;
  const painted=()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  await page.goto(site.base+'/app/case/c-0417/findings/rhythm/wave/',{waitUntil:'domcontentloaded'});
  await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({timeout:95000});
  await page.waitForFunction(()=>document.querySelector('#priorbeat-heart')?.dataset.tissueLayers?.includes('channels'));
  await page.evaluate(()=>document.fonts.ready);await page.getByRole('button',{name:'Pause wave'}).click();
  await page.locator('input[type=range]').evaluate(e=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'266');
    e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));e.blur()});
  const issues=[];
  for(const [w,h] of screens){
    const at=w+'x'+h,need=h*floorShare/capRatio,check=(ok,msg)=>{if(!ok)issues.push(at+': '+msg)};
    await page.setViewportSize({width:w,height:h});await page.mouse.move(w*.51,h*.81);
    await page.waitForFunction(()=>{const r=document.getElementById('priorbeat-heart')?.priorbeatReadout();return r?.frame.atRest&&r.frame.timeMs===266});
    await painted();
    const d=await page.evaluate(()=>{
      const root=document.querySelector('[data-wave-rail]'),port=document.querySelector('#panel-findings>section'),transport=root.parentElement;
      const r=document.getElementById('priorbeat-heart').priorbeatReadout(),f=e=>parseFloat(getComputedStyle(e).fontSize);
      const rail=[...root.querySelectorAll('a,h1,summary,summary span')].filter(e=>e.checkVisibility()),controls=transport.querySelector('[class*="transportTools"]');
      const labels=[transport.querySelector('small'),transport.querySelector('[class*="signalTitle"]>span'),...controls.querySelectorAll('button,select')];
      return {scroll:[port.clientHeight,port.scrollHeight],heading:root.querySelector('h1')?.textContent,
        nav:[...root.querySelector('[class*="workflow"]').children].map(e=>[e.tagName,e.textContent.trim()]),
        titleCount:document.querySelectorAll('h1').length,rows:port.querySelectorAll('dl>div').length,
        visibleLimits:port.querySelector('footer a').textContent,railMin:Math.min(...rail.map(f)),transportMax:Math.max(...labels.map(f)),
        atUtc:new Date().toISOString(),track:port.parentElement.offsetWidth,
        laid:[...document.querySelectorAll('main [data-slab]')].map(e=>[e.offsetWidth,e.offsetHeight]),
        grid:getComputedStyle(port.parentElement.parentElement).gridTemplateColumns,row:port.parentElement.parentElement.getBoundingClientRect().toJSON(),
        lens:port.parentElement.style.getPropertyValue('--slab-lens'),outline:r.heart.outline[2],envelope:r.heart.envelope[2],time:r.frame.timeMs,
        labels:[...document.querySelectorAll('[data-hairline-part="label"]')].map(e=>e.textContent),
        rayPaint:[...document.querySelectorAll('[data-slab-ray]')].map(e=>getComputedStyle(e).backgroundImage)};
    });
    const sides=await Promise.all(['#panel-layers','#panel-findings'].map(box));
    const rays=await Promise.all(['[data-slab-ray="left"]','[data-slab-ray="right"]'].map(box));
    const rayClear=rays.map((ray,i)=>{const s=sides[i],edge=i===0?[2,4]:[0,6];
      // Linear projected edges/rectangular strokes: endpoints bound the whole height.
      const x=y=>s[edge[0]]+(y-s[edge[0]+1])*(s[edge[1]]-s[edge[0]])/(s[edge[1]+1]-s[edge[0]+1]);
      check(vertical(ray)>0&&d.rayPaint[i]!=='none','expected a measured painted filament');
      check(ray[1]>=s[edge[0]+1]&&ray[7]<=s[edge[1]+1],'filament extends beyond the slab height');
      return Math.min(...[0,2,4,6].map(k=>i===0?ray[k]-x(ray[k+1]):x(ray[k+1])-ray[k]));});
    const rows=[];for(let i=1;i<=10;i++)rows.push(await box('#panel-findings dl>div:nth-child('+i+')'));
    const sig=await box('#panel-findings footer span'),limits=await box('#panel-findings footer a');
    const ids=await object(`(()=>{const out=[];for(const host of document.querySelectorAll('#panel-layers,#panel-findings,[data-wave-rail]')){
      const walk=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);while(walk.nextNode()){const n=walk.currentNode,e=n.parentElement;
        if(!n.textContent.trim()||!e.checkVisibility()||e.closest('svg,[aria-hidden=true],option,[class*="_sr_"]'))continue;
        const range=document.createRange();range.selectNodeContents(n);if(range.getBoundingClientRect().width)out.push(n)}
      for(const e of host.querySelectorAll('a[href],button,summary,select'))if(e.checkVisibility()&&e.getBoundingClientRect().width)out.push(e);
    }return out})()`);
    const props=(await cdp.send('Runtime.getProperties',{objectId:ids,ownProperties:true})).result.filter(x=>/^\d+$/.test(x.name));
    const texts=[],targets=[];
    for(const item of props){const id=item.value.objectId;const m=(await cdp.send('Runtime.callFunctionOn',{objectId:id,returnByValue:true,functionDeclaration:`function(){
      const text=this.nodeType===3,e=text?this.parentElement:this,b=e.getBoundingClientRect(),at=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
      return {text,slab:!!e.closest('[data-slab]'),name:this.textContent.trim().slice(0,40),font:parseFloat(getComputedStyle(e).fontSize),hit:!!at&&e.contains(at),disabled:e.getAttribute('aria-disabled')==='true'||e.disabled===true}
    }`})).result.value;
      if(m.text){texts.push({id,...m,turned:await textQuads(id)});continue}
      const q=await quad(id);targets.push({name:m.name,slab:m.slab,w:horizontal(q),h:vertical(q)});
      check(m.hit||m.disabled,'target centre obscured: '+m.name);check(q.every((v,i)=>v>=0&&v<=(i%2?h:w)),'target outside view: '+m.name);
    }
    if(process.argv[2]&&((w===1920&&h===1080)||(w===1440&&h===900)))
      await page.screenshot({path:join(process.argv[2],'k1-six-built-'+w+'.jpg'),type:'jpeg',quality:88});
    // Measure both ends of each actual text fragment against its own flat
    // rendering, not the general panel ratio or a font-size declaration.
    const flat=await page.addStyleTag({content:'main[data-slab-room] :is(#panel-layers,#panel-findings){transform:none!important;transition:none!important}'});
    await painted();
    for(const s of ['#panel-layers','#panel-findings']){
      const q=await box(s);check(Math.abs(q[1]-q[3])<.01&&Math.abs(q[5]-q[7])<.01,'flat reference is not level: '+s);}
    for(const t of texts){const qs=await textQuads(t.id);check(qs.length===t.turned.length,'text wraps differently when projected: '+t.name);
      t.px=Math.min(...t.turned.map((q,i)=>t.font*Math.min(length(q,0,6)/length(qs[i],0,6),length(q,2,4)/length(qs[i],2,4))));}
    const foot=await page.locator('#panel-findings footer').evaluate(f=>{
      const style=getComputedStyle(f),px=k=>parseFloat(style[k]),fr=f.getBoundingClientRect();
      const x0=fr.left+px('borderLeftWidth')+px('paddingLeft'),x1=fr.right-px('borderRightWidth')-px('paddingRight');
      const elements=[f.querySelector('span'),f.querySelector('a')],boxes=elements.map(e=>e.getBoundingClientRect());
      const widths=elements.map(e=>{const c=e.cloneNode(true);c.style.cssText+=';position:absolute;visibility:hidden;width:max-content;max-width:none;flex:none;margin:0';
        f.append(c);try{return c.getBoundingClientRect().width}finally{c.remove()}});
      const gap=px('columnGap'),need=widths[0]+gap+widths[1],available=x1-x0;
      return {widths,gap,need,available,fits:need<=available+.01,side:boxes[0].right+gap<=boxes[1].left+.01&&Math.min(boxes[0].bottom,boxes[1].bottom)>Math.max(boxes[0].top,boxes[1].top),
        stacked:boxes[1].top>=boxes[0].bottom-.01,contained:boxes.every(b=>b.left>=x0-.01&&b.right<=x1+.01&&b.top>=fr.top-.01&&b.bottom<=fr.bottom+.01)};
    });
    await flat.evaluate(e=>e.remove());await painted();
    check(texts.some(t=>t.slab&&t.px<t.font*.96),'projected type must differ from the actual flat control');
    const smallest=texts.reduce((a,b)=>a.px<b.px?a:b),minH=Math.min(...targets.map(t=>t.h)),minW=Math.min(...targets.map(t=>t.w));
    check(texts.every(t=>t.px>=need-.01),'under floor '+JSON.stringify(texts.filter(t=>!(t.px>=need-.01)).map(t=>[t.name,t.px])));
    check(targets.every(t=>t.w>=touch-.01&&t.h>=touch-.01),'target below '+touch+': '+JSON.stringify(targets.filter(t=>t.w<touch-.01||t.h<touch-.01)));
    check(d.scroll[0]===d.scroll[1]&&d.rows===10,'ten rows must fit without scroll');
    check(d.railMin>=Math.max(d.transportMax,need)-.01,'rail below a transport label or floor');
    check(d.titleCount===1&&JSON.stringify(d.nav)===JSON.stringify([['A','Rhythm: channels'],['H1','Wave'],['A','Rhythm: wall']]),'previous, sole current h1, next');
    check(rayClear.every(v=>v>0),'filament is not wholly on heart side');
    check(d.visibleLimits==='Model limits'&&length(sig,0,6)<vertical(limits),'signature and Model limits target must retain their hierarchy');
    check(foot.contained,'footer children overflow the content box');
    check(foot.fits?foot.side&&sig[2]<limits[0]:foot.stacked,'footer must stand side by side when it fits, otherwise stack without overlap');
    if((w===1920&&h===1080)||(w===1440&&h===840))check(foot.side,'pinned side-by-side footer');
    const pitch=(rows[9][1]-rows[0][1])/9;
    const slabText=Math.min(...texts.filter(t=>t.slab).map(t=>t.px)),slabHeight=Math.min(...targets.filter(t=>t.slab).map(t=>t.h));
    console.log(JSON.stringify({at,...d,need,minText:smallest.px,minName:smallest.name,minH,minW,slabText,slabHeight,outer:[sides[0][1],sides[0][7]],targets:targets.length,texts:texts.length,
      pitch,rayClear,foot,gap:sides[1][0]-d.outline,envelopeGap:sides[1][0]-d.envelope,widthShare:(sides[1][2]-sides[1][0])/w,
      errors:issues.filter(s=>s.startsWith(at+':'))}));
  }
  // The original disclosure remains operable from the flat strip. In the
  // shortest approved room its contents and transport must stay reachable.
  await page.setViewportSize({width:1440,height:840});
  const copy=page.locator('[data-wave-rail]>details'),summary=copy.locator('summary');
  await summary.focus();await page.keyboard.press('Enter');assert.equal(await copy.getAttribute('open'),'');
  for(const button of await copy.getByRole('button').all()){await button.scrollIntoViewIfNeeded();
    assert.ok(await button.evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}),'working-copy button not reachable');}
  await summary.focus();await page.keyboard.press('Enter');assert.equal(await copy.getAttribute('open'),null);
  assert.deepEqual(issues,[]);console.log('Seven window composition passed.');
}finally{await browser?.close();await site.close()}
