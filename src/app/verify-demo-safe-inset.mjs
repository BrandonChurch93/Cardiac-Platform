// Real safe-area env via CDP, real viewport, wheel/touch/keyboard. No
// injected styles, crop, synthetic focus, scrollTo or DOM activation.
import {preview} from 'vite';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {staticFingerprint} from '../../tools/static-fingerprint.mjs';
const [mode='fixed',dir='dist']=process.argv.slice(2),out=mkdtempSync('/tmp/demo-safe-'+mode+'-'),r={bundle:staticFingerprint(dir),mode,rows:[],errors:[],external:[]};console.log(out);
const srv=await preview({logLevel:'error',build:{outDir:resolve(dir)},preview:{host:'127.0.0.1',port:0}}),base='http://127.0.0.1:'+srv.httpServer.address().port,cfg=JSON.parse(readFileSync('config/showcase.json'));
const br=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',args:['--disable-dev-shm-usage','--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{for(const [width,height]of [[375,667],[390,844]]){
 const dest=join(out,String(width));mkdirSync(dest);const c=await br.newContext({viewport:{width,height},screen:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'}),p=await c.newPage(),d=await c.newCDPSession(p);
 p.setDefaultTimeout(7500);p.on('pageerror',e=>r.errors.push(e.message));await c.route('**/*',q=>{if(!q.request().url().startsWith(base)&&!/^data:|^blob:/.test(q.request().url())){r.external.push(q.request().url());return q.abort()}return q.continue()});
 const b=name=>p.getByRole('button',{name,exact:true}),chip=b('Demo data'),dlg=p.getByRole('dialog',{name:'Demo data'}),settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 const inset=async v=>{await d.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:v,topMax:v,bottom:34,bottomMax:34,left:0,right:0}});await settle()};
 // The context row's place in the phone room is the head: `context` is the head's box, and the ring is painted inside it.
 // `row` is the head's first row, the smallest box that holds the chip and not the stage words; under it runs the
 // rule, and then the stage words or a workspace. The ring is held whole inside `row`: every ring pixel between the
 // row's upper and lower edge (and inside the window: the row's own box stops short of the head's side padding, where
 // the ring's side may stand), and the ring's four sides where the computed outline puts them (`due`), so that no
 // side is covered.
 // `due` is the box of the thing that carries the outline (the chip, or its pill where the chip's own is none),
 // grown by the outline's offset and width.
 const state=()=>chip.evaluate(e=>{const box=n=>{const b=n.getBoundingClientRect();return[b.x,b.y,b.width,b.height]},rect=box(e),rg=document.createRange();rg.selectNodeContents(e.lastChild);const st=getComputedStyle(e),ps=getComputedStyle(e,'::before'),ctx=e.closest('[data-phone-head]'),own=st.outlineStyle!=='none',by=own?parseFloat(st.outlineOffset)+parseFloat(st.outlineWidth):ps.outlineStyle!=='none'?parseFloat(ps.outlineOffset)+parseFloat(ps.outlineWidth):null,cut=own?[0,0,0,0]:[ps.left,ps.top,ps.right,ps.bottom].map(parseFloat),body=document.querySelector('[data-sheet-body]'),pa=document.querySelector('[data-wall-workspace="phone"]')?.parentElement;
  return{path:location.pathname+location.search+location.hash,scroll:scrollY,sheet:body?[body.scrollTop,body.closest('[data-phone-sheet]').dataset.sheetAt]:null,viewport:[innerWidth,innerHeight],box:rect,label:box(rg),context:box(ctx),row:box(ctx.firstElementChild),due:by===null?null:[rect[0]+cut[0]-by,rect[1]+cut[1]-by,rect[0]+rect[2]-cut[2]+by,rect[1]+rect[3]-cut[3]+by],sticky:getComputedStyle(ctx).top,pillInsets:[ps.top,ps.bottom],pillRadius:ps.borderRadius,outline:[st.outline,st.outlineOffset,st.borderRadius],pillOutline:[ps.outline,ps.outlineOffset],accent:st.getPropertyValue('--accent').trim(),sameNode:window.__invoker===e&&e===document.activeElement,visible:e.matches(':focus-visible'),pane:pa?box(pa):null,hits:[[1,1],[rect[2]-1,1],[rect[2]/2,rect[3]/2],[1,rect[3]-1],[rect[2]-1,rect[3]-1]].map(([x,y])=>e.contains(document.elementFromPoint(rect[0]+x,rect[1]+y)))};
 });
 // Where the ring-dropping tap lands: the middle of the case number in the phone head. It is text, in no link
 // and no control (the brand mark at the head's left is a link to the site's first page).
 const free=()=>p.locator('[data-head-case]').evaluate(e=>{const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2,hit=document.elementFromPoint(x,y);return{x,y,free:!!hit&&e.contains(hit)&&!hit.closest('a,button,input,select,summary,label')}});
 // The first row is the chip's own: the chip stands inside it.
 const ctx_holds=s=>s.row[1]<=s.box[1]&&s.box[1]+s.box[3]<=s.row[1]+s.row[3]&&s.row[1]+s.row[3]<=s.context[1]+s.context[3];
 const snap=async n=>{const bytes=await p.screenshot({path:join(dest,n+'.png')});return{bytes,sha:createHash('sha256').update(bytes).digest('hex')}};
 const ring=async(a,b,s)=>{const [pa,pb]=await Promise.all([a,b].map(z=>sharp(z).removeAlpha().raw().toBuffer()));const [x,y,w,h]=s.box;let pixels=0,x1=width,y1=height,x2=-1,y2=-1;const rgb=s.accent.slice(1).match(/../g).map(v=>parseInt(v,16));for(let j=Math.max(0,Math.floor(y)-8);j<Math.min(height,y+h+8);j++)for(let i=Math.max(0,Math.floor(x)-8);i<Math.min(width,x+w+8);i++){const k=(j*width+i)*3;if(rgb.every((v,n)=>pb[k+n]===v)&&rgb.some((v,n)=>pa[k+n]!==v)){pixels++;x1=Math.min(x1,i);x2=Math.max(x2,i);y1=Math.min(y1,j);y2=Math.max(y2,j)}}assert(pixels>100);return{pixels,extent:[x1,y1,x2,y2]}};
 const check=async(name,top,stood)=>{const rest=await state(),at=await free();if(stood)assert.deepEqual(rest.sheet,stood,'The sheet\'s body is not where the wheel left it in the pose '+name);assert(at.free,'The tap\'s point is not free text of the head: '+JSON.stringify(at));await p.touchscreen.tap(at.x,at.y);await settle();assert.equal(await p.evaluate(()=>location.pathname+location.search+location.hash),rest.path,'The tap left the page');const pre=await state();await chip.evaluate(n=>window.__invoker=n);await chip.tap();await dlg.waitFor();assert((await dlg.innerText()).includes(cfg.brand.footLine));await b('Close dialog').tap();await settle();const touch=await state(),a=await snap(name+'-touch');assert(touch.sameNode&&!touch.visible);
  await p.keyboard.press('Enter');await dlg.waitFor();await p.keyboard.press('Escape');await settle();const key=await state(),z=await snap(name+'-key');assert(key.sameNode&&key.visible);assert.deepEqual(key.viewport,[width,height]);assert.deepEqual(key.box,pre.box);assert.equal(key.scroll,pre.scroll);assert.deepEqual(key.sheet,pre.sheet);if(stood){assert.deepEqual(pre.sheet,stood,'The tap moved the sheet in the pose '+name);assert.deepEqual(touch.sheet,stood,'The touch pass moved the sheet in the pose '+name)}assert(key.box[3]>=44&&key.hits.every(Boolean));
  const painted=await ring(a.bytes,z.bytes,key),row={width,height,name,top,pre,touch,key,painted,touchImage:a.sha,keyImage:z.sha};r.rows.push(row);console.log(width,name,top,key.scroll,key.box,key.label,painted,'first row',[key.row[1],key.row[1]+key.row[3]]);
  if(mode==='fixed'){assert(key.box[1]>=top&&key.label[1]>=top);assert(painted.extent[1]>=top&&painted.extent[3]<key.context[1]+key.context[3]);assert(ctx_holds(key));const told=JSON.stringify({ring:painted.extent,row:[key.row[1],key.row[1]+key.row[3]],due:key.due});
   assert(painted.extent[1]>=key.row[1]&&painted.extent[3]<key.row[1]+key.row[3]&&painted.extent[0]>=0&&painted.extent[2]<key.viewport[0],'The ring is not between the first row\'s upper and lower edge, or not inside the window: '+told);
   assert(key.due&&[Math.ceil(key.due[0]),Math.ceil(key.due[1]),Math.floor(key.due[2])-1,Math.floor(key.due[3])-1].every((v,n)=>Math.abs(painted.extent[n]-v)<=1),'The ring is not drawn whole, on all four sides: '+told);if(key.pane)assert(painted.extent[3]<key.pane[1])}
 };
 try{await inset(20);await p.goto(base+cfg.routes.app+cfg.screens.find(s=>s.code==='PL-2').address+'?studyFrame=19');await p.locator('#priorbeat-heart[data-heart-ready="true"] canvas').waitFor();
  await check('ordinary-at-rest',20);
  // The page is never longer than the window (the phone room); what scrolls is the sheet's body. The wheel turns
  // over it, and the wait is on its own scrollTop: 260 further, or its end where that is nearer. Each of the four
  // scrolled poses then holds the body at that place and the sheet at rest, before its tap and after its passes.
  let stood;{const body=p.locator('[data-sheet-body]'),box=await body.boundingBox(),[from,end]=await body.evaluate(e=>[e.scrollTop,e.scrollHeight-e.clientHeight]),want=Math.min(from+260,end);assert(want>from,'The sheet\'s body cannot scroll: '+JSON.stringify([from,end]));
   await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.wheel(0,260);await p.waitForFunction(w=>document.querySelector('[data-sheet-body]').scrollTop===w,want);assert.equal(await p.evaluate(()=>scrollY),0);stood=[want,'rest']}
  for(const [name,v]of [['scrolled20',20],['scrolled0',0],['scrolled36',36],['scrolled20-again',20]]){await inset(v);await check(name,v,stood)}
  await b('Open wall chart').tap();await b('Make an editable sketch').tap();await settle();
  const fields=p.locator('#wall-endpoints input'),fit=async()=>fields.evaluateAll(ns=>ns.map(n=>{const b=n.getBoundingClientRect();return[b.x,b.y,b.width,b.height]}));
  const controls=await fit();assert.equal(controls.length,4);assert(controls.every(x=>x[1]===controls[0][1]&&x[0]>=0&&x[0]+x[2]<=width&&x[3]>=44));
  const link=await p.getByRole('link',{name:/Test this sketch/}).boundingBox();assert(link.y+link.height<=height-34&&link.height>=44);
  await check('active-chart',20);Object.assign(r.rows.at(-1),{controls,link});await b('Edit existing point').tap();await check('active-point',20);
 }finally{await c.close()}
}assert.deepEqual(r.external,[]);assert.deepEqual(r.errors,[]);r.complete=true;
}finally{writeFileSync(join(out,'audit.json'),JSON.stringify(r,null,2));await br.close();await srv.close()}
