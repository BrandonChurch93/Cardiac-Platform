// Standing browser QA, beside verify-laptop-room.mjs. A live, level FI-4 rest
// is mandatory. Read the scene independently and intersect the actual top
// and bottom edges from the renderer. The product cannot read this receipt.
// npm run build && npm run verify:slabs    (CARDIAC_CHROME selects Chromium.)
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright-core';
import {serveBuilt} from '../src/app/smoke-server.mjs';
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),rad=180/Math.PI;
const limit=cfg.layout.text.maxSlantDeg,[least,most]=cfg.layout.panel.farEdgeRatio;
const site=await serveBuilt();let browser;
// Keep real wide nodes across the React commit; querying only the new
// medium DOM would miss properties left on the detached echo and slab.
const owned=[
  ['[data-slab]',['--slab-hinge','--slab-lens','--slab-high','--slab-offset'],2],
  ['[data-slab-ray]',['--ray-x','--ray-y','--ray-h'],2],
  ['[data-slab-echo]',['--ex','--ey','--ew','--eh','--ea'],2]
];
async function wideMediumWide(page){
  const noFold=async()=>{const port=page.locator('#panel-findings>section');assert.equal(await port.count(),1);
    const retired=await port.evaluate(el=>['--row-trim','--before-signature','--after-signature','--before-copy'].map(k=>getComputedStyle(el).getPropertyValue(k)));
    assert.deepEqual(retired,['','','',''],'retired fold properties must remain absent')};
  const capture=async()=>await page.evaluateHandle(spec=>spec.map(([selector,names,count])=>({
    selector,names,count,nodes:[...document.querySelectorAll(selector)]})),owned);
  const state=refs=>refs.evaluate(list=>list.map(({selector,names,count,nodes})=>({
    selector,count,n:nodes.length,values:nodes.flatMap(n=>names.map(name=>[name,n.style.getPropertyValue(name)]))})));
  const required=(report,active)=>{for(const r of report){assert.equal(r.n,r.count,'missing owned node '+r.selector);
    for(const [key,value] of r.values)assert.equal(!!value,active,r.selector+' '+key+' must be '+(active?'set in wide':'removed in medium'))}};
  const old=await capture();required(await state(old),true);await noFold();
  await page.setViewportSize({width:1280,height:800});
  await page.waitForFunction(()=>!document.querySelector('[data-room-air]')&&!document.querySelector('main[data-slab-room]'));
  required(await state(old),false);await old.dispose();await noFold();
  await page.setViewportSize({width:1920,height:1080});
  await page.waitForFunction(()=>document.querySelector('[data-slab-echo="right"]')?.style.getPropertyValue('--ea'));
  const next=await capture();required(await state(next),true);await next.dispose();await noFold();
  console.log('Wide → medium → wide: all 24 live properties present, removed from the original nodes, and restored; retired fold properties absent.');
}
// Judge the BUILT first fold in the projected plane. A centre hit would
// miss a cut descender and a visible label would miss a cut link target.
async function firstFold(cdp,page){
  const expression="document.querySelector('#panel-findings>section')";
  const object=async e=>(await cdp.send('Runtime.evaluate',{expression:e})).result.objectId;
  const section=await object(expression),port=(await cdp.send('DOM.getBoxModel',{objectId:section})).model.padding;
  const line=(x,i,j)=>port[i+1]+(x-port[i])*(port[j+1]-port[i+1])/(port[j]-port[i]);
  const marks=[];
  const record=(name,q)=>{
    const bottom=[],top=[];for(let i=0;i<8;i+=2){bottom.push(line(q[i],6,4)-q[i+1]);top.push(q[i+1]-line(q[i],0,2))}
    marks.push({name,clear:Math.min(...bottom),aboveBottom:Math.max(...bottom),insideTop:Math.min(...top)});
  };
  assert.equal(await page.locator('#panel-findings>section').evaluate(s=>s.scrollTop),0,'first fold must be read before scrolling');
  const entries=(await cdp.send('Runtime.callFunctionOn',{objectId:section,functionDeclaration:`function(){
    const out=[...this.querySelectorAll('dl>div,footer,footer a,details>summary')].filter(e=>e.checkVisibility());
    const walker=document.createTreeWalker(this,NodeFilter.SHOW_TEXT);while(walker.nextNode()){
      const n=walker.currentNode;if(n.textContent.trim()&&n.parentElement.checkVisibility())out.push(n)}return out}`})).result.objectId;
  const props=(await cdp.send('Runtime.getProperties',{objectId:entries,ownProperties:true})).result.filter(p=>/^\d+$/.test(p.name));
  for(const p of props){const id=p.value.objectId;
    const {value:m}=(await cdp.send('Runtime.callFunctionOn',{objectId:id,returnByValue:true,functionDeclaration:`function(){
      return {text:this.nodeType===3,name:(this.nodeName+':'+this.textContent.trim()).slice(0,70)}}`})).result;
    if(m.text){for(const q of (await cdp.send('DOM.getContentQuads',{objectId:id})).quads)record(m.name,q)}
    else record(m.name,(await cdp.send('DOM.getBoxModel',{objectId:id})).model.border);
  }
  assert.ok(marks.some(m=>m.name==='A:Model limits')&&marks.some(m=>m.name.startsWith('FOOTER:')),'missing signature row or Model limits target');
  const inside=m=>m.clear>=-.01&&m.insideTop>=-.01;
  const data=marks.filter(m=>m.name.startsWith('DIV:'));
  assert.ok(data.length===10&&data.every(inside),'all ten data rows must stay wholly visible on the first fold');
  const signature=marks.find(m=>m.name.startsWith('FOOTER:')),link=marks.find(m=>m.name==='A:Model limits');
  if(signature.aboveBottom<=.01){
    await page.locator('#panel-findings>section').evaluate(s=>{s.scrollTop=s.querySelector('footer').offsetTop});
    for(const selector of ['footer','footer a']){
      const handle=await object(expression+'.querySelector('+JSON.stringify(selector)+')');
      record('scrolled '+selector,(await cdp.send('DOM.getBoxModel',{objectId:handle})).model.border);
      const scrolled=marks.pop();
      assert.ok(inside(scrolled),'scrolling must reveal the whole signature and full Model limits target: '+JSON.stringify(scrolled));
    }
    await page.locator('#panel-findings>section').evaluate(s=>{s.scrollTop=0});
  }
  const spacing=await page.locator('#panel-findings>section').evaluate(s=>({
    pad:parseFloat(getComputedStyle(s.querySelector('dl>div')).paddingTop),trim:s.style.getPropertyValue('--row-trim'),
    signatureGap:s.style.getPropertyValue('--before-signature'),copyGap:s.style.getPropertyValue('--before-copy')
  }));
  return {cuts:marks.filter(m=>!inside(m)&&!(m.aboveBottom<=.01)),signature,link,spacing};
}
try{
  browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',ignoreDefaultArgs:['--hide-scrollbars'],
    args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:1920,height:1080}}),cdp=await page.context().newCDPSession(page);
  const demo=cfg.cases.list.find(p=>p.id===cfg.cases.demoCase);
  await page.goto(site.base+cfg.routes.app+cfg.screens.find(s=>s.code==='FI-4').address.replace('{case}',demo.slug));
  await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({timeout:95000});
  await page.waitForFunction(()=>document.querySelector('#priorbeat-heart')?.dataset.tissueLayers?.includes('channels'));
  await page.evaluate(()=>document.fonts.ready);await page.getByRole('button',{name:'Pause wave'}).click();
  await page.locator('input[type=range]').evaluate(e=>{
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'266');
    e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));e.blur();
  });
  const foldFailures=[];
  for(const [width,height] of [[1920,1080],[1512,860],[1440,900],[1440,840],[1440,940],[1440,1200],[2560,1440]]){
    await page.setViewportSize({width,height});await page.mouse.move(width/2,36);
    await page.waitForFunction(()=>{const el=document.querySelector('#priorbeat-heart'),r=el?.priorbeatReadout?.();return r?.frame.atRest&&r.canvas.cssBox&&r.frame.timeMs!==null});
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
    const scene=await page.evaluate(()=>{
      const r=document.querySelector('#priorbeat-heart').priorbeatReadout(),p=document.getElementById('panel-findings'),row=p.parentElement;
      const b=row.getBoundingClientRect(),s=getComputedStyle(row);
      return {atRest:r.frame.atRest,elevation:r.camera.elevation,fov:r.camera.fovDeg,canvas:r.canvas.cssBox,outline:r.heart.outline,envelope:r.heart.envelope,time:r.frame.timeMs,
        row:[b.x,b.y,b.width,b.height],rowPad:[s.paddingTop,s.paddingBottom],grid:s.gridTemplateColumns,laid:[p.offsetWidth,p.offsetHeight],distance:p.style.getPropertyValue('--slab-lens')};
    });
    const window=width+'x'+height;
    const header=await page.evaluate(()=>{
      const bar=document.querySelector('header[data-room]'),nav=bar.querySelector('nav[aria-label="Findings views"]');
      const group=bar.querySelector('[data-slab-identity]'),status=group?.querySelector('[data-slab-status]');
      if(!group||!status)throw Error('case fact must live with the patient identity, not in navigation');
      const leaves=[...bar.querySelectorAll(':scope>a,nav a,[data-slab-status],[data-slab-identity] span,[data-slab-identity] button,:scope>button')]
        .filter(e=>e.getBoundingClientRect().width&&!e.closest('button span,svg')).filter(e=>!e.parentElement.closest('button'));
      const boxes=leaves.map(e=>{const b=e.getBoundingClientRect();return [e.textContent.trim(),b.left,b.right]});
      const fact=status.getBoundingClientRect(),first=[...group.querySelectorAll('small,span,button')].map(e=>e.getBoundingClientRect()).filter(b=>b.width);
      return {shown:fact.width>0,navGap:parseFloat(getComputedStyle(nav).columnGap),
        gutter:Math.min(...first.map(b=>b.left))-nav.getBoundingClientRect().right,
        minGap:Math.min(...boxes.slice(1).map((b,i)=>b[1]-boxes[i][2])),boxes};
    });
    assert.ok(header.minGap>0&&header.boxes.at(-1)[2]<=width,window+': header items touch or overflow '+JSON.stringify(header));
    assert.ok(header.gutter+.02>=header.navGap,window+': identity gutter must be at least one navigation gap '+JSON.stringify(header));
    console.log('HEADER '+JSON.stringify({window,...header}));
    assert.equal(scene.elevation,0,window+': FI-4 rest camera is no longer level; the canvas midpoint cannot be used as its world-horizontal horizon');
    const horizon=scene.canvas[1]+scene.canvas[3]/2*(1-Math.tan(scene.elevation/rad)/Math.tan(scene.fov/2/rad));
    const sides=[];
    for(const id of ['panel-layers','panel-findings']){
      const high=await page.locator('#'+id).evaluate(e=>e.style.getPropertyValue('--slab-high'));
      assert.ok(/^\d+(?:\.\d+)?px$/.test(high)&&parseFloat(high)>0,window+' '+id+': turned slab lacks a positive --slab-high');
      const handle=(await cdp.send('Runtime.evaluate',{expression:'document.getElementById('+JSON.stringify(id)+')'})).result.objectId;
      const q=(await cdp.send('DOM.getBoxModel',{objectId:handle})).model.border;
      const [x0,y0,x1,y1,x2,y2,x3,y3]=q;
      const a=(y1-y0)/(x1-x0),b=(y2-y3)/(x2-x3);
      const x=(y3-b*x3-y0+a*x0)/(a-b),y=y0+a*(x-x0);
      const heights=[Math.hypot(x3-x0,y3-y0),Math.hypot(x2-x1,y2-y1)];
      const ratio=Math.min(...heights)/Math.max(...heights);
      const slopes=[Math.atan(a)*rad,Math.atan(b)*rad],worst=Math.max(...slopes.map(Math.abs));
      assert.ok(Math.abs(y-horizon)<=.5,window+' '+id+': painted edge intersection at '+y+' differs from scene horizon '+horizon+' by more than 0.5 CSS px');
      assert.ok(Math.sign(a)===(id==='panel-layers'?1:-1)&&Math.sign(a)===-Math.sign(b),window+' '+id+': missing or wrong-handed perspective');
      assert.ok(worst<=limit,window+' '+id+': outer edge slope '+worst+' exceeds the kit text limit '+limit);
      assert.ok(ratio>=least&&ratio<=most,window+' '+id+': far-edge ratio '+ratio+' outside ['+least+', '+most+']');
      const nodes=(await cdp.send('Runtime.callFunctionOn',{objectId:handle,functionDeclaration:`function(){
        const nodes=[],walk=document.createTreeWalker(this,NodeFilter.SHOW_TEXT);
        while(walk.nextNode()){const n=walk.currentNode,e=n.parentElement;if(!n.textContent.trim()||!e.checkVisibility())continue;
          const r=document.createRange();r.selectNodeContents(n);const box=r.getBoundingClientRect();
          if(e.contains(document.elementFromPoint(box.x+box.width/2,box.y+box.height/2)))nodes.push(n)}
        return nodes}`})).result.objectId;
      const props=(await cdp.send('Runtime.getProperties',{objectId:nodes,ownProperties:true})).result.filter(p=>/^\d+$/.test(p.name));
      assert.ok(props.length,window+' '+id+': no visible text to judge');let worstVisibleText=0;
      for(const p of props){
        const {quads}=await cdp.send('DOM.getContentQuads',{objectId:p.value.objectId});
        for(const [x0,y0,x1,y1,x2,y2,x3,y3] of quads)if(x1!==x0&&x2!==x3)
          worstVisibleText=Math.max(worstVisibleText,Math.abs(Math.atan((y1-y0)/(x1-x0))*rad),Math.abs(Math.atan((y2-y3)/(x2-x3))*rad));
      }
      assert.ok(worstVisibleText>0&&worstVisibleText<=limit,window+' '+id+': greatest visible text slope '+worstVisibleText);
      sides.push({id,horizon:y,ratio,slopes,worst,worstVisibleText,left:Math.min(x0,x3)});
    }
    const fold=await firstFold(cdp,page);if(fold.cuts.length)foldFailures.push({window,cuts:fold.cuts});
    console.log(JSON.stringify({window,...scene,horizon,sides,fold,outlineGap:sides[1].left-scene.outline[2],envelopeGap:sides[1].left-scene.envelope[2]}));
  }
  assert.equal(foldFailures.length,0,'FI-4 first fold cuts a projected text line, whole row or full link target: '+JSON.stringify(foldFailures));
  await wideMediumWide(page);
  console.log('FI-4 room: seven resized windows passed the live level-camera, horizon, slant, far-edge and whole first-fold checks');
}finally{await browser?.close();await site.close()}
