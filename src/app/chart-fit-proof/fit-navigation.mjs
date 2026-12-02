import{preview}from'vite';import{chromium}from'playwright-core';import{readFileSync,writeFileSync,mkdtempSync}from'node:fs';import{join}from'node:path';import assert from'node:assert/strict';import{staticFingerprint}from'../../../tools/static-fingerprint.mjs';
const out=mkdtempSync('/tmp/fit-navigation-'),r={bundle:staticFingerprint(),rows:[]},cfg=JSON.parse(readFileSync('config/showcase.json')),path=cfg.routes.app+cfg.screens.find(s=>s.code==='PL-2').address,legend='A flat, invented wall in millimetres. Light bands mark its channels. These coordinates are not positions on the 3D heart.';console.log(out);
const srv=await preview({logLevel:'error',preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+srv.httpServer.address().port;
const br=await chromium.launch({executablePath:'/opt/pplx-chromium/chrome',args:['--disable-dev-shm-usage','--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [width,height]of [[375,667],[390,844]]){
 const ctx=await br.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'}),p=await ctx.newPage(),d=await ctx.newCDPSession(p);
 await d.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:20,topMax:20,bottom:34,bottomMax:34,left:0,right:0}});p.setDefaultTimeout(7500);const btn=name=>p.getByRole('button',{name,exact:true}),key=p.locator('summary').filter({hasText:'Chart key'});
 const settle=async()=>{await p.waitForTimeout(300);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))};
 const tab=async(e,reverse=false)=>{for(let i=0;i<100;i++){if(await e.evaluate(n=>n===document.activeElement))return;await p.keyboard.press(reverse?'Shift+Tab':'Tab')}throw Error('Not reachable by Tab: '+e)};
 const op=btn('Open wall chart'),close=btn('Close wall chart'),chip=btn('Demo data');
 for(const [method,edit]of [['touch',false],['keyboard',true],['keyboard-existing',true]]){
  await p.goto(base+path+'?studyFrame=19');await p.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await settle();
  if(method==='keyboard-existing'){await op.tap();await btn('Make an editable sketch').tap();await close.tap();await settle()}
  await op.evaluate(e=>e.addEventListener('click',ev=>{const b=e.getBoundingClientRect();window.__pre={trusted:ev.isTrusted,y:scrollY,max:document.scrollingElement.scrollHeight-document.scrollingElement.clientHeight,rect:[b.x,b.y,b.width,b.height],focus:document.activeElement===e}}, {capture:true,once:true}));
  const row={width,height,method};r.rows.push(row);if(method==='touch')await op.tap();else{await tab(op);await p.keyboard.press('Enter')}
  await settle();row.pre=await p.evaluate(()=>window.__pre);if(edit){if(method!=='keyboard-existing')await btn('Make an editable sketch').tap();await btn('Edit existing point').tap();const chooser=p.getByRole('combobox',{name:'Control point'});await tab(chooser);await p.keyboard.press('End');await p.keyboard.press('Enter');const vv=p.getByRole('spinbutton',{name:'V (mm)',exact:true});await tab(vv);await p.keyboard.press('Control+a');await p.keyboard.type('40');assert.equal(await vv.inputValue(),'40')}
  if(method==='touch')await key.tap();else{await tab(key);await p.keyboard.press('Enter')}await settle();
  const text=p.getByText(legend,{exact:true});assert.equal(await text.count(),1);
  const scan=()=>text.evaluate(el=>{const pc=el.closest('[class*="chartControls"]'),b=pc.getBoundingClientRect(),rng=new Range();rng.selectNodeContents(el);return{scroll:pc.scrollTop,port:[b.y,b.bottom],lines:[...rng.getClientRects()].filter(t=>t.width>0).map(t=>({x:t.x,y:t.y,bottom:t.bottom,hit:el.contains(document.elementFromPoint(t.x+t.width/2,t.y+t.height/2)),inside:t.top>=b.top&&t.bottom<=b.bottom}))}});
  row.keyBefore=await scan();if(!row.keyBefore.lines.every(e=>e.hit&&e.inside)){
   const pane=await p.locator('[class*="chartControls"]').boundingBox(),x=pane.x+pane.width*.8,y=pane.y+pane.height*.8;
   await d.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let i=1;i<=8;i++){await d.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-pane.height*.6*i/8}]});await p.waitForTimeout(20)}await d.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await settle();
  }row.keyAfter=await scan();row.keyText=await text.innerText();assert(row.keyAfter.lines.every(e=>e.hit&&e.inside));await p.screenshot({path:join(out,width+'-'+method+'-open-key.png')});
  if(method==='touch')await chip.tap();else{await tab(chip,true);row.chipOutline=await chip.evaluate(e=>getComputedStyle(e).outline);await p.keyboard.press('Enter')}
  const dialog=p.getByRole('dialog',{name:'Demo data'});await dialog.waitFor();row.demo=await dialog.innerText();assert(row.demo.includes(cfg.brand.footLine));await p.screenshot({path:join(out,width+'-'+method+'-demo.png')});
  if(method==='touch')await btn('Close dialog').tap();else await p.keyboard.press('Escape');await settle();row.chipAfterDialog=await chip.evaluate(e=>e===document.activeElement);row.actualFocusAfterDialog=await p.evaluate(()=>[document.activeElement.tagName,document.activeElement.getAttribute('aria-label')]);
  if(method==='touch')await close.tap();else{await tab(close);await p.keyboard.press('Enter')}await settle();
  row.post=await op.evaluate(e=>{const b=e.getBoundingClientRect();return{y:scrollY,max:document.scrollingElement.scrollHeight-document.scrollingElement.clientHeight,rect:[b.x,b.y,b.width,b.height],focus:e===document.activeElement,hit:e.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}});
  console.log(width,method,JSON.stringify(row));await p.screenshot({path:join(out,width+'-'+method+'-return.png')});
 }await ctx.close()
}r.complete=true;
}finally{writeFileSync(join(out,'audit.json'),JSON.stringify(r,null,2));await br.close();await srv.close()}
