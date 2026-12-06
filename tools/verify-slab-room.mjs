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
try{
  browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',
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
    console.log(JSON.stringify({window,...scene,horizon,sides,outlineGap:sides[1].left-scene.outline[2],envelopeGap:sides[1].left-scene.envelope[2]}));
  }
  console.log('FI-4 room: seven resized windows passed the live level-camera, horizon, slant and far-edge checks');
}finally{await browser?.close();await site.close()}
