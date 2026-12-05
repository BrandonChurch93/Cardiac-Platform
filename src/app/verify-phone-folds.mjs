// A folded panel's chip pressed below the medium breakpoint, read from the built site.
// The pressed chip leaves the page with the press (its panel is now the one in the sheet), so the
// focus would fall to the page's body, on nothing a visitor can see. It goes to the sheet's handle:
// in view at every size, named after the panel that came up, and drawn with its ring by keyboard.
// It fails unless, on every screen that shows a fold chip, at the phone and the tablet size
// (layout.sizes):
//   the sheet has its handle, in view;
//   Tab reaches the first chip, with a ring; after Enter the pressed chip is gone, the focus is on
//   the handle, the handle is named after the pressed chip's panel, its ring is drawn (the
//   computed outline, and accent pixels inside the handle's box that were not there before the
//   press), and the sheet, its body and the window stand where they stood before the press;
//   after a finger's tap on the chip then shown, the focus is again on the handle, named after
//   that chip's panel, with no ring, and nothing has moved;
//   the next Tab goes on into the sheet.
// It also fails if no screen shows a fold chip, or on a page error.
//   node src/app/verify-phone-folds.mjs <private directory> [screen codes, comma separated]
import {serve} from './smoke-server.mjs';
import {chromium} from 'playwright-core';
import sharp from 'sharp';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
const out=process.argv[2],only=process.argv[3]?.split(',');
if(!out)throw Error('Provide a private evidence directory');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),sizes=['phone','tablet'].map(name=>[name,cfg.layout.sizes[name].width,cfg.layout.sizes[name].height]);
const screens=cfg.screens.filter(s=>!only||only.includes(s.code));
const site=await serve();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const receipt={served:site.kind,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:browser.version(),withChips:{},noChip:{},rows:[],failures:[]};
const chipsAt='[data-heart-stage] button[aria-controls][aria-expanded]',handleAt='[data-phone-sheet]>button';
// What has the focus, and where the visitor stands.
function read([chipsAt,handleAt]){
  const e=document.activeElement,handle=document.querySelector(handleAt),body=document.querySelector('[data-sheet-body]'),st=e?getComputedStyle(e):null,b=handle?.getBoundingClientRect();
  return {on:!e||e===document.body?'the page\'s body':e===handle?'handle':e.tagName.toLowerCase()+' '+JSON.stringify((e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,40)),
    focusVisible:!!e&&e.matches(':focus-visible'),outline:st?st.outlineStyle+' '+st.outlineWidth+' '+st.outlineOffset:null,inSheet:!!e?.closest('[data-phone-sheet]'),
    handle:handle?{name:handle.getAttribute('aria-label'),box:[b.left,b.top,b.right,b.bottom].map(n=>+n.toFixed(1)),inView:b.height>0&&b.top>=-0.5&&b.bottom<=innerHeight+0.5&&handle.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))}:null,
    chips:[...document.querySelectorAll(chipsAt)].map(c=>c.textContent.replace(/\s*\+\s*$/,'').trim()),
    place:{window:scrollY,body:body?.scrollTop??null,sheet:document.querySelector('[data-phone-sheet]')?.dataset.sheetAt??null}};
}
try{
  for(const [size,width,height] of sizes){
    receipt.withChips[size]=[];receipt.noChip[size]=[];
    const context=await browser.newContext({viewport:{width,height},screen:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'}),page=await context.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
    const settle=async()=>{await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await page.waitForTimeout(150)},now=()=>page.evaluate(read,[chipsAt,handleAt]);
    const raw=async()=>sharp(await page.screenshot()).removeAlpha().raw().toBuffer();
    for(const screen of screens){
      const name=size+' '+screen.code,fail=[];errors.length=0;
      await page.goto(site.base+cfg.routes.app+screen.address);await page.locator('[data-phone-room]').waitFor();await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await settle();
      const chips=page.locator(chipsAt),start=await now();
      if(!start.chips.length){receipt.noChip[size].push(screen.code);console.log(name+' | no fold chip');continue}
      receipt.withChips[size].push(screen.code);
      const row={name,chips:start.chips};
      if(!start.handle?.inView)fail.push('the sheet has no handle in view to take the focus: '+JSON.stringify(start.handle));
      else{
        // By keyboard: Tab from the page's start to the first chip, then Enter.
        let reached=false;for(let n=0;n<80&&!reached;n++){await page.keyboard.press('Tab');reached=await chips.first().evaluate(e=>document.activeElement===e)}
        const before=await now(),accent=await page.evaluate(()=>getComputedStyle(document.querySelector('[data-phone-room]')).getPropertyValue('--accent').trim());
        const rgb=/^#[0-9a-f]{6}$/i.test(accent)?accent.slice(1).match(/../g).map(v=>parseInt(v,16)):null;
        if(!reached||!before.focusVisible)fail.push('Tab did not reach the first fold chip with a ring: '+JSON.stringify(before.on));
        else if(!rgb)fail.push('the accent colour is not read as #rrggbb: '+JSON.stringify(accent));
        else{
          const pressed=start.chips[0],plain=await raw();
          await page.keyboard.press('Enter');await settle();
          const after=await now(),pic=await raw();await page.screenshot({path:join(out,size+'-'+screen.code+'-after-enter.png')});
          let ring=0;if(after.handle){const [l,t,r,b]=after.handle.box;for(let j=Math.max(0,Math.floor(t));j<Math.min(height,b);j++)for(let i=Math.max(0,Math.floor(l));i<Math.min(width,r);i++){const k=(j*width+i)*3;if(rgb.every((v,q)=>pic[k+q]===v)&&rgb.some((v,q)=>plain[k+q]!==v))ring++}}
          Object.assign(row,{pressed,before:before.place,afterEnter:{on:after.on,focusVisible:after.focusVisible,outline:after.outline,handle:after.handle?.name,ring,place:after.place,chips:after.chips}});
          if(after.chips.includes(pressed))fail.push('after Enter the chip '+JSON.stringify(pressed)+' is still shown');
          if(after.on!=='handle')fail.push('after Enter on the chip '+JSON.stringify(pressed)+' the focus is on '+after.on+', not on the sheet\'s handle');
          else{
            if(after.handle.name!==pressed+' sheet')fail.push('after Enter the handle is named '+JSON.stringify(after.handle.name)+', not after the pressed chip '+JSON.stringify(pressed));
            if(!after.focusVisible||after.outline.startsWith('none')||!(ring>100))fail.push('after Enter the handle\'s ring is not drawn: '+JSON.stringify({focusVisible:after.focusVisible,outline:after.outline,pixels:ring}));
          }
          if(JSON.stringify(after.place)!==JSON.stringify(before.place))fail.push('Enter on the chip moved the visitor: '+JSON.stringify(before.place)+' before, '+JSON.stringify(after.place)+' after');
          // By finger: the chip now shown (the panel that was folded by the press).
          if(after.chips.length){
            const next=after.chips[0],at=await chips.first().boundingBox();await page.touchscreen.tap(at.x+at.width/2,at.y+at.height/2);await settle();
            const tapped=await now();row.afterTap={pressed:next,on:tapped.on,focusVisible:tapped.focusVisible,handle:tapped.handle?.name,place:tapped.place,chips:tapped.chips};
            if(tapped.chips.includes(next))fail.push('after a tap the chip '+JSON.stringify(next)+' is still shown');
            if(tapped.on!=='handle')fail.push('after a tap on the chip '+JSON.stringify(next)+' the focus is on '+tapped.on+', not on the sheet\'s handle');
            else{
              if(tapped.handle.name!==next+' sheet')fail.push('after a tap the handle is named '+JSON.stringify(tapped.handle.name)+', not after the pressed chip '+JSON.stringify(next));
              if(tapped.focusVisible)fail.push('after a tap the handle is drawn with a keyboard ring');
            }
            if(JSON.stringify(tapped.place)!==JSON.stringify(before.place))fail.push('a tap on the chip moved the visitor: '+JSON.stringify(before.place)+' before, '+JSON.stringify(tapped.place)+' after');
          }
          // The next Tab goes on into the sheet.
          if((await now()).on==='handle'){await page.keyboard.press('Tab');await settle();const onward=await now();row.nextTab={on:onward.on,inSheet:onward.inSheet};
            if(!onward.inSheet||onward.on==='handle')fail.push('the next Tab went to '+onward.on+', not on into the sheet')}
        }
      }
      if(errors.length)fail.push('page errors: '+errors.join(' | '));
      receipt.rows.push({...row,failures:fail});
      console.log([name,'| chips',JSON.stringify(row.chips),'| Enter on',JSON.stringify(row.pressed??null),'-> focus on',row.afterEnter?.on??'-','named',JSON.stringify(row.afterEnter?.handle??null),'ring',row.afterEnter?.ring??'-','px, place',JSON.stringify(row.afterEnter?.place??null),'| tap on',JSON.stringify(row.afterTap?.pressed??null),'-> focus on',row.afterTap?.on??'-','ring',row.afterTap?row.afterTap.focusVisible:'-','| next Tab',row.nextTab?.on??'-'].join(' '));
      for(const f of fail){receipt.failures.push(name+': '+f);console.log('  FAIL '+name+': '+f)}
    }
    await context.close();
    if(!receipt.withChips[size].length){receipt.failures.push(size+': no screen shows a fold chip');console.log('  FAIL '+size+': no screen shows a fold chip')}
  }
}finally{
  writeFileSync(join(out,'folds-receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
for(const [size] of sizes)console.log(size+': '+(receipt.withChips[size]?.length??0)+' screens with a fold chip; none on '+((receipt.noChip[size]??[]).join(', ')||'-'));
console.log(receipt.failures.length?receipt.failures.length+' failures':'no failures');
if(receipt.failures.length)process.exitCode=1;
