// The laptop room. By the lead's rulings of 6 December 2026 (5:59 AM and 6:10 AM MT, given here in this file's own
// words): the new room is read by a check at a laptop size, and its sizes follow the floor: the floor and one px under
// it, the wide width and one px under it, and 1512x860 on whichever side of the floor it falls. Lead, 7:43 AM MT:
// "verify-laptop-room.mjs: show it failing on 46a86481 without the step, then passing with it; it goes in under tools/
// only with that pair shown."
//
// The wide room opens at config/showcase.json's layout.breakpoints.wide across and wideMinHeight high. This smoke reads
// both numbers from the config, and FI-4's exceptional floor from panelLayout.ts; it writes none.
// Lead, 6 December 2026, 3:17 PM MT: FI-4's standing room, and no other screen's, opens from 1440 wide and 700 high.
// Every other screen keeps the wide line at 1440 by 840. Under 700 high or under 1440 wide, FI-4 is the medium room as before.
//
// HELD, on the five case screens FI-1, FI-4, PL-4, TW-1, HO-1 and on the case list, at the original five window sizes
// plus the FI-4 floor and its one-pixel neighbours below it in each dimension:
//   wide x floor                     the wide room
//   wide x (floor-1)                 the medium room except FI-4
//   (wide-1) x floor                 the medium room
//   (wide-1) x (floor-1)             the medium room
//   1512 x 860                       whichever of the two the floor puts it in
// The general band query still uses the general floor on all six. In a standing room two panels are open, one on each
// side of the stage in three columns. The left one turns except on FI-1, where the case-home outer frame stays flat
// and the bare record's readings face the viewer. FI-4 has both marked slabs turned.
// In the medium room, on a case screen: the band query does not say wide; one panel is open, in two columns beside the
// stage; nothing is turned.
// On the case list the board is the one open panel in both rooms and carries no mark of the room, so only the band
// query and the lines below are held there.
// In both, on all six: every open panel's box is whole inside the window on every side, no tolerance; the document is
// no wider than the window and has not moved sideways; the page throws no error.
//   npm run build && node tools/verify-laptop-room.mjs <new private directory>
// LAPTOP_ROOM_KEPT=<folder> reads a build kept from another revision instead of dist (to show the smoke failing on a
// build without the step); the receipt says which.
// Lead, 6 December 2026, 5:18 PM MT: at seven wide sizes guard Wren's entrance words against its real canvas and painted ring, and its Story distance against the live key-screen left-slab lens.
import {serve,serveBuilt} from '../src/app/smoke-server.mjs';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
const out=process.argv[2];
if(!out)throw Error('Provide a new private evidence directory');
if(existsSync(out))throw Error('The directory exists; give a new one');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),demo=cfg.cases.list.find(p=>p.id===cfg.cases.demoCase);
const address=code=>{const s=cfg.screens.find(x=>x.code===code);return cfg.routes.app+(s.case?s.address.replace('{case}',demo.slug):s.address)};
const {wide,wideMinHeight:floor,medium}=cfg.layout.breakpoints;
// Stock Node 20 cannot import TypeScript. Read the one signed declaration;
// missing or ambiguous is an error, never a fallback number.
const waves=[...readFileSync('src/app/panelLayout.ts','utf8').matchAll(/^export const waveMinHeight=(\d+);$/gm)];
if(waves.length!==1)throw Error('Expected exactly one waveMinHeight declaration in panelLayout.ts');
const waveFloor=Number(waves[0][1]);
if(![wide,floor,waveFloor,medium].every(Number.isFinite))throw Error('The config does not give the room its numbers');
const isWide=(w,h)=>w>=wide&&h>=floor;
const sizes=[...new Set([[wide,floor],[wide,floor-1],[wide-1,floor],[wide-1,floor-1],[1512,860],[wide,waveFloor],[wide,waveFloor-1],[wide-1,waveFloor]].map(s=>s.join('x')))];
const screens=['FI-1','FI-4','PL-4','TW-1','HO-1','IN-2'];
const query='(min-width:'+wide+'px) and (min-height:'+floor+'px)';
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const kept=process.env.LAPTOP_ROOM_KEPT;
const site=kept?await serveBuilt(kept,true):await serve();
if(kept)console.log('READ FROM: a kept build, '+kept);
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const receipt={served:kept?'KEPT '+kept:site.kind,wide,floor,sizes,screens,visits:[],failures:0};
// In the page: the room as it stands.
const measure=query=>{
  const box=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]};
  const flat=t=>!t||t==='none'||/^matrix\(1, 0, 0, 1, 0, 0\)$/.test(t);
  const main=document.querySelector('main[data-screen]'),wings=main?.querySelector('[class*=_wings_]');
  const shown=e=>{const c=getComputedStyle(e),r=e.getBoundingClientRect();return c.display!=='none'&&c.visibility!=='hidden'&&r.width>0&&r.height>0};
  const panels=[...document.querySelectorAll('main [id^="panel-"]')].filter(shown).map(e=>({id:e.id,box:box(e),transform:getComputedStyle(e).transform,turned:!flat(getComputedStyle(e).transform)}));
  const columns=e=>e?getComputedStyle(e).gridTemplateColumns.split(' ').filter(Boolean).length:null;
  const stage=wings&&[...wings.children].find(e=>/_stage_/.test(String(e.className)));
  const record=main?.querySelector('[data-case-home]>#panel-record');
  const matrix=record?getComputedStyle(record).transform:null,m=matrix===null?null:matrix==='none'?new DOMMatrixReadOnly():new DOMMatrixReadOnly(matrix);
  const recordYaw=m?Math.atan2(-m.m13,m.m11)*180/Math.PI:null;
  return {window:[innerWidth,innerHeight],screen:main?.dataset.screen??null,says:matchMedia(query).matches,slabs:[...main.querySelectorAll('[data-slab]')].map(e=>[e.dataset.slab,!flat(getComputedStyle(e).transform)]),standing:main.hasAttribute('data-slab-room'),recordYaw,panels,columns:columns(wings),
    stage:stage&&shown(stage)?box(stage):null,doc:[document.documentElement.scrollWidth,document.documentElement.clientWidth],scroll:[scrollX,scrollY]};
};
try{
  for(const size of sizes){
    const [width,height]=size.split('x').map(Number),generalWide=isWide(width,height);
    for(const code of screens){
      const want=generalWide||(code==='FI-4'&&demo.data==='wren'&&width>=wide&&height>=waveFloor);
      const context=await browser.newContext({viewport:{width,height},screen:{width,height},deviceScaleFactor:1}),page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(String(e.message).slice(0,160)));
      const row={size,code,room:want?'wide':'medium',failures:[]},fail=words=>{row.failures.push(words);receipt.failures++};
      try{
        await page.goto(site.base+address(code),{waitUntil:'load',timeout:45000});
        await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({state:'attached',timeout:45000});
        await page.evaluate(()=>document.fonts.ready);
        // The room arrives in a movement; read it when two readings a half second apart agree.
        let m=await page.evaluate(measure,query);
        for(let i=0;i<12;i++){await page.waitForTimeout(500);const next=await page.evaluate(measure,query);const same=JSON.stringify(next)===JSON.stringify(m);m=next;if(same)break;if(i===11)fail('the room did not come to rest in 6 s')}
        Object.assign(row,m);
        await page.screenshot({path:join(out,size+'-'+code+'.png')});
        const list=code==='IN-2',turned=m.panels.filter(p=>p.turned),middle=p=>(p.box[0]+p.box[2])/2;
        const left=m.stage?m.panels.filter(p=>middle(p)<m.stage[0]):[],right=m.stage?m.panels.filter(p=>middle(p)>m.stage[2]):[];
        if(m.window[0]!==width||m.window[1]!==height)fail('the window is '+m.window.join('x')+', not '+size);
        if(m.says!==generalWide)fail('the page\'s general band query says '+(m.says?'wide':'not wide')+' where '+(generalWide?'wide':'not wide')+' is due');
        if(!m.panels.length)fail('no open panel in the room');
        if(code==='FI-4'&&(m.standing!==want||JSON.stringify(m.slabs)!==JSON.stringify(want?[['left',true],['right',true]]:[])))fail('FI-4 standing markup or the two turned slabs disagree with its floor');
        if(list){if(m.panels.length!==1)fail('the case list has '+m.panels.length+' open panels, not the board alone')}
        else if(!m.stage)fail('no stage in the room');
        else if(want){
          if(m.columns!==3)fail('the panels stand in '+m.columns+' column(s), not 3');
          if(m.panels.length!==2||left.length!==1||right.length!==1)fail('the wide room does not have one panel on each side of the stage: '+left.length+' left, '+right.length+' right, '+m.panels.length+' open');
          else if(code==='FI-1'){if(left[0].turned)fail('the case home outer frame is turned: '+left[0].transform);
            if(m.recordYaw!==0)fail('the bare case-home record must face the viewer at zero yaw, got '+m.recordYaw)}
          else if(!left[0].turned)fail('the left panel is not turned: its transform is '+left[0].transform);
        }else{
          if(m.columns!==2)fail('the panels stand in '+m.columns+' column(s), not 2');
          if(m.panels.length!==1)fail('the medium room has '+m.panels.length+' open panels, not 1');
          if(turned.length)fail('turned in the medium room: '+turned.map(p=>p.id).join(', '));
        }
        for(const p of m.panels){
          const over={left:-p.box[0],top:-p.box[1],right:p.box[2]-width,bottom:p.box[3]-height};
          for(const [side,v] of Object.entries(over))if(v>0)fail(p.id+' is not whole inside the window: '+v+' px past its '+side+' edge');
        }
        if(m.doc[0]>width)fail('the document is '+m.doc[0]+' px wide in a window of '+width);
        if(m.scroll[0]!==0)fail('the document has moved sideways by '+m.scroll[0]+' px');
        if(errors.length)fail('page errors: '+errors.join(' | '));
      }catch(e){row.error=String(e).slice(0,300);fail('the visit did not finish: '+row.error)}
      row.errors=errors;receipt.visits.push(row);
      console.log(size,code,row.room,row.failures.length?'FAIL '+row.failures.join('; '):'held: '+(row.panels??[]).map(p=>p.id.replace('panel-','')+(p.turned?' turned':' flat')+' '+p.box.map(n=>Math.round(n*100)/100).join(',')).join(' | ')+'; columns '+row.columns+'; document '+row.doc?.join('/'));
      await context.close();
    }
  }
  // Independent page readings: no lane or key-screen coordinate is copied from product arithmetic.
  receipt.wrenLane=[];
  for(const [width,height] of [[1920,1080],[1512,860],[1440,900],[1440,840],[1440,940],[1440,1200],[2560,1440]]){
    const size=width+'x'+height,context=await browser.newContext({viewport:{width,height},screen:{width,height},deviceScaleFactor:1});
    const page=await context.newPage(),row={size,failures:[]},fail=msg=>{row.failures.push(msg);receipt.failures++};
    try{
      for(const code of ['FI-1','FI-4']){
        await page.goto(site.base+address(code)+'?studyFrame=19',{waitUntil:'load',timeout:45000});
        await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor({timeout:45000});await page.evaluate(()=>document.fonts.ready);
        await page.waitForFunction(()=>document.querySelector('#priorbeat-heart').priorbeatReadout().frame.atRest,{},{timeout:45000});
        if(code==='FI-1')Object.assign(row,await page.evaluate(()=>{
          const root=document.querySelector('[data-case-home]'),story=root.querySelector('[data-room-glass="left"]'),band=root.querySelector('[data-case-entrance-band]'),canvas=root.querySelector('#priorbeat-heart canvas');
          const slot=canvas.parentElement.parentElement,ring=getComputedStyle(slot,'::after'),wordTops=[...band.querySelectorAll(':scope>a[data-finding-link]>span')].map(word=>word.getBoundingClientRect().top);
          if(ring.content==='none'||ring.display==='none'||!parseFloat(ring.height))throw Error('no painted floor-ring box');
          const slotBottom=slot.getBoundingClientRect().bottom-parseFloat(getComputedStyle(slot).borderBottomWidth);
          return{storyLens:parseFloat(getComputedStyle(story).getPropertyValue('--story-lens')),canvasBottom:canvas.getBoundingClientRect().bottom,ringBottom:slotBottom-parseFloat(ring.bottom),laneTop:band.getBoundingClientRect().top,wordTops};
        }));
        else row.keyLens=await page.locator('[data-slab="left"]').evaluate(el=>parseFloat(getComputedStyle(el).getPropertyValue('--slab-lens')));
      }
      if(row.wordTops.length!==3)fail('expected three entrance words; saw '+row.wordTops.length);
      if(![row.canvasBottom,row.ringBottom,row.laneTop,...row.wordTops].every(Number.isFinite))fail('missing a finite entrance measurement');
      if(row.wordTops.some(y=>Math.abs(y-row.canvasBottom)>1))fail('entrance word top differs from the actual canvas bottom by more than 1 px');
      if(row.laneTop<row.ringBottom-1||row.wordTops.some(y=>y<=Math.max(row.laneTop,row.ringBottom)))fail('entrance lane does not start clear of the lower rim and before each word');
      if(![row.storyLens,row.keyLens].every(Number.isFinite)||Math.abs(row.storyLens-row.keyLens)>.01)fail('Story lens does not match the live key-screen left lens within .01 px');
    }catch(error){fail('the Wren lane visit did not finish: '+String(error).slice(0,300))}
    finally{await context.close()}
    receipt.wrenLane.push(row);console.log('Wren lane',JSON.stringify(row));
  }
}finally{
  writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
console.log(receipt.failures?'FAILED: '+receipt.failures+' failure(s)':'PASSED: the wide room from '+wide+'x'+floor+' and the medium room one px under it either way, on '+screens.join(', ')+' at '+sizes.join(', ')+' ('+receipt.served+')');
if(receipt.failures)process.exitCode=1;
