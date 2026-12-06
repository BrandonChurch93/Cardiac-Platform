// The smoke for the bottom safe inset (a phone's home bar) below the medium breakpoint.
// Real heart, frozen on one beat frame; one local Chromium process, one page at a time.
//   node src/app/verify-phone-inset.mjs <a private directory for the pictures and the receipt>
// Each screen is read twice at each size: plain, and with a bottom safe inset
// (SAFE_INSET, default the 34 px the gate's phone probes set). It fails unless, with
// the inset: the page is no longer than the window; the sheet's glass reaches the
// room's bottom edge; a sheet with a handle rests one inset higher than plain and
// rises to the same line as plain; the heart's outline is where it is plain; the
// bottom line is whole in view above the sheet; the sheet's heading and, on FI-4,
// the first finding's label and value are whole above the safe line at rest; the
// sheet's last content can be brought above the safe line; the handle works by key
// and by finger. Plain, the rows must equal what verify-phone-sheets.mjs reads.
// Each screen is read a third time with a top safe inset (a notch: a fixed
// 36, the largest of the three that verify-intake-ring.mjs sets). It fails unless, with
// it: the page is no longer than the window; nothing in the head stands above the
// inset's line, and the head ends one inset lower than plain; the Demo data mark's box
// and its keyboard ring, read from the pixels of two pictures as verify-demo-safe-inset.mjs
// reads them, stand at or below that line; the sheet rests where it rests plain; the
// heart's outline is clear of the head and no smaller than the least in config; the
// bottom line is whole above the sheet; and, on PL-2 at the phone size, the head stands
// one inset lower, not two, while a chart is open as its own workspace.
import {serve} from './smoke-server.mjs';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
import sharp from 'sharp';
const out=process.argv[2];
if(!out)throw Error('Provide a private evidence directory');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8'));
const codes=(process.env.SCREENS??'FI-4,PL-2,PL-4,TW-3,HO-3,IN-1,PO-1,SY-3,IN-2,IN-3').split(',');
const sizes=['phone','tablet'].filter(n=>!process.env.SIZES||process.env.SIZES.split(',').includes(n)).map(n=>[n,cfg.layout.sizes[n]]);
const inset=Number(process.env.SAFE_INSET??34),topInset=36;
// The screens whose head has no case row: the head's first row then starts at the head's first px.
const noCase=['IN-1','SY-3','IN-2','IN-3'];
const demo=cfg.cases.list.find(p=>p.id===cfg.cases.demoCase);
const address=code=>{const s=cfg.screens.find(x=>x.code===code);return cfg.routes.app+(s.case?s.address.replace('{case}',demo.slug):s.address)+'?studyFrame=19'};
const site=await serve();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base=site.base;
const receipt={served:site.kind,failures:0,inset,topInset,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty:execFileSync('git',['status','--short'],{encoding:'utf8'}).trim().split('\n').filter(Boolean),browser:browser.version(),rows:[]};
function measure(){
  const r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(n=>+n.toFixed(1))};
  const q=s=>document.querySelector(s),H=innerHeight;
  const read=q('#priorbeat-heart')?.priorbeatReadout?.(),sheet=q('[data-phone-sheet]'),body=q('[data-sheet-body]'),head=q('[data-phone-head]'),beat=q('[data-beat-line]'),room=q('[data-phone-room]');
  const probe=document.createElement('span');probe.style.cssText='position:fixed;padding-bottom:env(safe-area-inset-bottom,0px)';document.body.append(probe);const safe=parseFloat(getComputedStyle(probe).paddingBottom);probe.remove();
  const probeTop=document.createElement('span');probeTop.style.cssText='position:fixed;padding-top:env(safe-area-inset-top,0px)';document.body.append(probeTop);const safeTop=parseFloat(getComputedStyle(probeTop).paddingTop);probeTop.remove();
  // The head's own things: every control and every box that holds text of its own. The highest of them, and the Demo data mark.
  const things=head?[...head.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().height>0&&(e.matches('a,button,svg')||[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))):[];
  const highest=things.sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top)[0],chip=head&&[...head.querySelectorAll('button[aria-haspopup=dialog]')].find(b=>!b.getAttribute('aria-label'));
  const panel=sheet?.querySelector('[class*=sheetPanel]'),dt=panel&&[...panel.querySelectorAll('dt')].filter(e=>e.getBoundingClientRect().height>0).sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top)[0];
  const leaf=panel&&[...panel.querySelectorAll('*')].find(e=>!e.children.length&&e.textContent.trim()&&e.getBoundingClientRect().height>0);
  return {window:[innerWidth,H],safe,safeTop,headBox:r(head),headHighest:highest?{what:(highest.getAttribute('aria-label')??highest.textContent.trim()).slice(0,30)||highest.tagName,top:+highest.getBoundingClientRect().top.toFixed(1)}:null,chip:r(chip),accent:chip?getComputedStyle(chip).getPropertyValue('--accent').trim():null,doc:document.documentElement.scrollHeight,headEnds:head?+head.getBoundingClientRect().bottom.toFixed(1):null,
    outline:read?.heart.outline?.map(n=>+n.toFixed(1))??null,room:r(room),sheet:r(sheet),sheetAt:sheet?.dataset.sheetAt??null,held:sheet?.dataset.sheetHeld==='true',handle:r(sheet?.querySelector(':scope>button')),
    body:r(body),bodyScroll:body?[body.scrollTop,body.scrollHeight,body.clientHeight]:null,h1:r(sheet?.querySelector('h1')),beat:r(beat),control:r(beat?.querySelector('button')),marks:r(q('[data-layer-marks]')),
    firstRow:dt?{label:dt.textContent.trim(),labelBox:r(dt),value:dt.nextElementSibling.textContent.trim(),valueBox:r(dt.nextElementSibling)}:leaf?{label:leaf.textContent.trim().slice(0,40),labelBox:r(leaf)}:null,
    last:r(body?.lastElementChild?.lastElementChild??body?.lastElementChild)};
}
const near=(a,b,by=0.6)=>Math.abs(a-b)<=by;
try{
  for(const [size,{width,height}] of sizes){
    for(const code of codes){
      const row={size,code,errors:[]},fail=[];
      for(const look of ['plain','inset','top']){
        const context=await browser.newContext({viewport:{width,height},screen:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
        const page=await context.newPage(),cdp=await context.newCDPSession(page);
        if(look==='inset')await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:inset,bottomMax:inset,top:0,left:0,right:0}});
        if(look==='top')await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:topInset,topMax:topInset,bottom:0,left:0,right:0}});
        page.on('pageerror',e=>row.errors.push(look+': '+String(e).slice(0,300)));
        await page.goto(base+address(code));
        await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.waitForTimeout(700);
        const at={rest:await page.evaluate(measure)};
        await page.screenshot({path:join(out,size+'-'+code+'-'+look+'-rest.png')});
        const handle=page.locator('[data-phone-sheet]>button');
        if(look==='top'){
          // The Demo data mark's keyboard ring, from the pixels: one picture after a finger's tap on the head's empty
          // corner (no ring), one after Tab has reached the mark (the ring). A ring pixel is one that is the accent
          // colour in the second and was not in the first, within 8 px of the mark's box.
          const chip=page.locator('[data-phone-head] button[aria-haspopup=dialog]:not([aria-label])');
          await page.touchscreen.tap(2,at.rest.headBox[3]-2);const before=await page.screenshot({path:join(out,size+'-'+code+'-top-no-ring.png')});
          // Every keyboard stop in the head on the way to the mark: where its ring starts, worked from its box and its
          // computed outline. Tab then Shift+Tab first, so that the first stop too is reached by the keyboard.
          // Under a name the mark's ring is drawn round its painted capsule (the ::before), not round its box: there
          // the stop's own outline is none, and the ring's start is worked from the capsule's place in the box.
          const stop=()=>page.evaluate(()=>{const e=document.activeElement,h=document.querySelector('[data-phone-head]');if(!e||!h?.contains(e))return null;const st=getComputedStyle(e),ps=getComputedStyle(e,'::before'),drawn=st.outlineStyle!=='none',capsule=!drawn&&ps.content!=='none'&&ps.outlineStyle!=='none',top=e.getBoundingClientRect().top;
            return{what:(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,40),visible:e.matches(':focus-visible'),top,ringOn:drawn?'box':capsule?'capsule':null,ringTop:drawn?top-parseFloat(st.outlineOffset)-parseFloat(st.outlineWidth):capsule?top+parseFloat(ps.top)-parseFloat(ps.outlineOffset)-parseFloat(ps.outlineWidth):null}});
          await page.locator('[data-phone-head] a').first().focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
          at.stops=[await stop()];
          for(let n=0;n<12&&!await chip.evaluate(e=>document.activeElement===e);n++){await page.keyboard.press('Tab');at.stops.push(await stop())}
          const focused=await chip.evaluate(e=>({active:document.activeElement===e,visible:e.matches(':focus-visible')})),after=await page.screenshot({path:join(out,size+'-'+code+'-top-ring.png')});
          const [a,b]=await Promise.all([before,after].map(z=>sharp(z).removeAlpha().raw().toBuffer())),rgb=at.rest.accent.slice(1).match(/../g).map(v=>parseInt(v,16)),[x1,y1,x2,y2]=at.rest.chip;
          let pixels=0,first=height,last=-1;
          for(let j=Math.max(0,Math.floor(y1)-8);j<Math.min(height,y2+8);j++)for(let i=Math.max(0,Math.floor(x1)-8);i<Math.min(width,x2+8);i++){const k=(j*width+i)*3;if(rgb.every((v,n)=>b[k+n]===v)&&rgb.some((v,n)=>a[k+n]!==v)){pixels++;first=Math.min(first,j);last=Math.max(last,j)}}
          at.ring={focused,pixels,rows:[first,last]};
          if(code==='PL-2'&&size==='phone'){
            // A chart opened as its own workspace: the page's own rule already keeps that workspace under the top inset.
            await handle.focus();await page.keyboard.press('Home');
            const opener=page.getByRole('button',{name:'Open wall chart'});await opener.scrollIntoViewIfNeeded();await opener.tap();
            await page.locator('[data-wall-workspace="phone"]').waitFor();await page.waitForTimeout(300);
            at.chart=await page.evaluate(measure);await page.screenshot({path:join(out,size+'-'+code+'-top-chart.png')});
          }
        }else if(at.rest.handle){
          // By key: Enter raises, End scrolls nothing but the sheet's own body is then scrolled to its end by hand.
          await handle.focus();await page.keyboard.press('Enter');await page.waitForTimeout(250);
          at.raised=await page.evaluate(measure);
          await page.locator('[data-sheet-body]').evaluate(e=>e.scrollTo(0,e.scrollHeight));await page.waitForTimeout(150);
          at.end=await page.evaluate(measure);
          await page.screenshot({path:join(out,size+'-'+code+'-'+look+'-raised-end.png')});
          await page.keyboard.press('Escape');await page.waitForTimeout(250);
          at.lowered=await page.evaluate(measure);
          // By finger: drag the handle up past half way and let go, then down again.
          const drag=async(from,to)=>{const x=Math.round(width/2);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:from}]});
            for(let j=1;j<=10;j++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:Math.round(from+(to-from)*j/10)}]});await page.waitForTimeout(30)}
            await page.waitForTimeout(250);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(900)};
          const mid=(at.lowered.handle[1]+at.lowered.handle[3])/2,travel=at.lowered.sheet[1]-at.raised.sheet[1];
          await drag(mid,mid-travel*0.8);at.dragUp=await page.evaluate(measure);
          const mid2=(at.dragUp.handle[1]+at.dragUp.handle[3])/2;
          await drag(mid2,mid2+travel*0.8);at.dragDown=await page.evaluate(measure);
        }else{
          await page.locator('[data-sheet-body]').evaluate(e=>e.scrollTo(0,e.scrollHeight));await page.waitForTimeout(150);
          at.end=await page.evaluate(measure);
          await page.screenshot({path:join(out,size+'-'+code+'-'+look+'-end.png')});
        }
        // The no-case head at the phone size, plain and with the top inset: each keyboard stop of the head's first
        // row, reached by the keyboard, and the box of its ring worked from its own box and its computed outline.
        // The ring is drawn inside the control there (phone.module.css): a ring drawn outside would start above
        // the window, or above the inset's line.
        if(size==='phone'&&noCase.includes(code)&&look!=='inset'){
          const ringed=()=>page.evaluate(()=>{const e=document.activeElement,top=document.querySelector('[data-phone-head] [class*=headTop]');if(!e||!top?.contains(e))return null;
            const st=getComputedStyle(e),b=e.getBoundingClientRect(),by=st.outlineStyle==='none'?null:parseFloat(st.outlineOffset)+parseFloat(st.outlineWidth);
            return{what:(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,40),visible:e.matches(':focus-visible'),ring:by===null?null:[b.left-by,b.top-by,b.right+by,b.bottom+by].map(n=>+n.toFixed(1))}});
          await page.locator('[data-phone-head] a').first().focus();await page.keyboard.press('Tab');await page.keyboard.press('Shift+Tab');
          at.headStops=[];
          for(let n=0;n<12;n++){const stop=await ringed();if(!stop)break;at.headStops.push(stop);if(n===0)await page.screenshot({path:join(out,size+'-'+code+'-'+look+'-first-stop-ring.png')});await page.keyboard.press('Tab')}
        }
        row[look]=at;await context.close();
      }
      const p=row.plain,i=row.inset,safeLine=height-inset;
      if(p.rest.safe!==0)fail.push('plain: the browser reports an inset of '+p.rest.safe);
      if(i.rest.safe!==inset)fail.push('with the inset the browser reports '+i.rest.safe+', not '+inset);
      for(const [name,m] of Object.entries(i))if(m.doc>height)fail.push('with the inset, '+name+': the page is '+m.doc+' px long in a window of '+height);
      for(const [name,m] of Object.entries(i))if(!near(m.sheet[3],m.room[3]))fail.push('with the inset, '+name+': the sheet ends at '+m.sheet[3]+', the room at '+m.room[3]);
      // How far the room's own box reaches below the safe line: the whole inset, or nothing where a row stands under the room.
      row.roomBelowSafeLine=+Math.max(0,i.rest.room[3]-safeLine).toFixed(1);
      if(p.rest.handle){
        if(!near(i.rest.sheet[1],p.rest.sheet[1]-inset))fail.push('with the inset the sheet rests at '+i.rest.sheet[1]+'; plain '+p.rest.sheet[1]+' less the inset is '+(p.rest.sheet[1]-inset).toFixed(1));
        if(!near(Math.min(i.rest.sheet[3],safeLine)-i.rest.sheet[1],p.rest.sheet[3]-p.rest.sheet[1]))fail.push('with the inset the sheet at rest shows '+(Math.min(i.rest.sheet[3],safeLine)-i.rest.sheet[1]).toFixed(1)+' px above the safe line, plain '+(p.rest.sheet[3]-p.rest.sheet[1]).toFixed(1));
        if(p.rest.control&&!near(i.rest.control[1],p.rest.control[1]-inset))fail.push('with the inset the control stands at '+JSON.stringify(i.rest.control)+', plain '+JSON.stringify(p.rest.control));
        if(!near(i.raised.sheet[1],p.raised.sheet[1]))fail.push('with the inset the sheet rises to '+i.raised.sheet[1]+', plain to '+p.raised.sheet[1]);
        if(!near(i.lowered.sheet[1],i.rest.sheet[1])||i.lowered.sheetAt!=='rest')fail.push('with the inset Escape lowers the sheet to '+i.lowered.sheet[1]);
        if(i.raised.sheetAt!=='raised')fail.push('with the inset Enter did not raise the sheet');
        if(!near(i.dragUp.sheet[1],i.raised.sheet[1])||!near(i.dragDown.sheet[1],i.rest.sheet[1]))fail.push('with the inset a finger leaves the sheet at '+i.dragUp.sheet[1]+' (up) and '+i.dragDown.sheet[1]+' (down)');
        if(!near(p.dragUp.sheet[1],p.raised.sheet[1])||!near(p.dragDown.sheet[1],p.rest.sheet[1]))fail.push('plain a finger leaves the sheet at '+p.dragUp.sheet[1]+' (up) and '+p.dragDown.sheet[1]+' (down)');
        if(i.rest.h1&&i.rest.h1[3]>Math.min(safeLine,i.rest.room[3])+0.5)fail.push('with the inset the sheet\'s h1 ends at '+i.rest.h1[3]+', below the safe line '+safeLine);
      }else if(!near(i.rest.sheet[1],p.rest.sheet[1]))fail.push('with the inset the held sheet\'s top is at '+i.rest.sheet[1]+', plain '+p.rest.sheet[1]);
      if(p.rest.outline&&(!i.rest.outline||i.rest.outline.some((n,k)=>!near(n,p.rest.outline[k],1))))fail.push('with the inset the heart\'s outline is '+JSON.stringify(i.rest.outline)+', plain '+JSON.stringify(p.rest.outline));
      if(i.rest.beat&&!(i.rest.beat[1]>=i.rest.headEnds-0.5&&i.rest.beat[3]<=i.rest.sheet[1]+0.5))fail.push('with the inset the bottom line '+JSON.stringify(i.rest.beat)+' is not whole above the sheet at '+i.rest.sheet[1]);
      if(i.rest.beat&&i.rest.outline&&i.rest.outline[3]>(i.rest.marks??i.rest.beat)[1]+0.5)fail.push('with the inset the heart\'s outline ends at '+i.rest.outline[3]+', under the row below it at '+(i.rest.marks??i.rest.beat)[1]);
      if(code==='FI-4'&&size==='phone'){const f=i.rest.firstRow;
        if(!(f?.valueBox&&f.labelBox[3]<=safeLine+0.5&&f.valueBox[3]<=safeLine+0.5&&f.labelBox[1]>=i.rest.body[1]-0.5))fail.push('with the inset the first finding is not whole above the safe line '+safeLine+': '+JSON.stringify(f))}
      if(i.end.last&&i.end.last[3]>Math.min(safeLine,i.end.room[3])+0.5)fail.push('with the inset the sheet\'s last content ends at '+i.end.last[3]+' when scrolled to its end, below the safe line '+safeLine);
      // The top inset.
      const t=row.top,topLine=topInset,least=cfg.layout.phone.heartMinShare[size];
      if(t.rest.safeTop!==topInset)fail.push('with the top inset the browser reports '+t.rest.safeTop+', not '+topInset);
      if(p.rest.safeTop!==0)fail.push('plain: the browser reports a top inset of '+p.rest.safeTop);
      if(t.rest.doc>height)fail.push('with the top inset the page is '+t.rest.doc+' px long in a window of '+height);
      if(!(t.rest.headHighest.top>=topLine-0.5))fail.push('with the top inset of '+topInset+' the head\'s '+JSON.stringify(t.rest.headHighest.what)+' stands at '+t.rest.headHighest.top+', above the inset\'s line');
      if(!near(t.rest.headEnds,p.rest.headEnds+topInset))fail.push('with the top inset the head ends at '+t.rest.headEnds+'; plain '+p.rest.headEnds+' and the inset is '+(p.rest.headEnds+topInset));
      if(!(t.rest.chip[1]>=topLine-0.5))fail.push('with the top inset the Demo data mark\'s box starts at '+t.rest.chip[1]+', above the inset\'s line '+topLine);
      for(const s of t.stops)if(!s||!s.visible||!(s.ringTop>=topLine-0.5))fail.push('with the top inset the keyboard stop '+JSON.stringify(s)+' has no ring, or one that starts above the inset\'s line '+topLine);
      if(!t.ring.focused.active||!t.ring.focused.visible)fail.push('with the top inset Tab did not reach the Demo data mark with a ring: '+JSON.stringify(t.ring.focused));
      else if(!(t.ring.pixels>100))fail.push('with the top inset the Demo data mark\'s ring is '+t.ring.pixels+' pixels in the pictures');
      else if(t.ring.rows[0]<topLine)fail.push('with the top inset the Demo data mark\'s ring is drawn from row '+t.ring.rows[0]+', above the inset\'s line '+topLine);
      if(!near(t.rest.sheet[1],p.rest.sheet[1]))fail.push('with the top inset the sheet rests at '+t.rest.sheet[1]+', plain at '+p.rest.sheet[1]);
      if(p.rest.outline){
        if(!t.rest.outline)fail.push('with the top inset there is no outline in the readout');
        else{
          if(t.rest.outline[1]<t.rest.headEnds-0.5)fail.push('with the top inset the heart\'s outline starts at '+t.rest.outline[1]+', under the head, which ends at '+t.rest.headEnds);
          if((t.rest.outline[3]-t.rest.outline[1])/height<least)fail.push('with the top inset the outline\'s share is '+((t.rest.outline[3]-t.rest.outline[1])/height).toFixed(4)+', under the least, '+least);
          if(t.rest.beat&&t.rest.outline[3]>(t.rest.marks??t.rest.beat)[1]+0.5)fail.push('with the top inset the heart\'s outline ends at '+t.rest.outline[3]+', under the row below it at '+(t.rest.marks??t.rest.beat)[1]);
        }
      }
      if(t.rest.beat&&!(t.rest.beat[1]>=t.rest.headEnds-0.5&&t.rest.beat[3]<=t.rest.sheet[1]+0.5))fail.push('with the top inset the bottom line '+JSON.stringify(t.rest.beat)+' is not whole above the sheet at '+t.rest.sheet[1]);
      if(t.chart){
        if(!(t.chart.headHighest.top>=topLine-0.5))fail.push('with the top inset and a chart open the head\'s '+JSON.stringify(t.chart.headHighest.what)+' stands at '+t.chart.headHighest.top+', above the inset\'s line');
        if(!near(t.chart.chip[1],p.rest.chip[1]+topInset))fail.push('with the top inset and a chart open the Demo data mark starts at '+t.chart.chip[1]+'; plain '+p.rest.chip[1]+' and the inset is '+(p.rest.chip[1]+topInset));
        if(t.chart.doc>height)fail.push('with the top inset and a chart open the page is '+t.chart.doc+' px long');
      }
      // The inside ring on the no-case head: whole inside the window and under the inset, with and without it.
      if(size==='phone'&&noCase.includes(code))for(const [look,line] of [['plain',0],['top',topInset]]){
        const stops=row[look].headStops;
        if(!stops.length)fail.push(look+': the keyboard reached no stop in the head\'s first row');
        for(const s of stops)if(!s.visible||!s.ring||!(s.ring[0]>=-0.5&&s.ring[1]>=line-0.5&&s.ring[2]<=width+0.5&&s.ring[3]<=height+0.5))fail.push(look+': the ring of the head\'s keyboard stop '+JSON.stringify(s)+' is not whole inside the window of '+width+'x'+height+' and under the line at '+line);
      }
      if(row.errors.length)fail.push('page errors: '+row.errors.join(' | '));
      row.failures=fail;receipt.failures+=fail.length;receipt.rows.push(row);
      const line=(look,m)=>[size,code,look,'doc',m.rest.doc+'/'+height,'head ends',m.rest.headEnds,'outline',JSON.stringify(m.rest.outline),'marks',JSON.stringify(m.rest.marks&&[m.rest.marks[1],m.rest.marks[3]]),'control',JSON.stringify(m.rest.control),'bottom line',JSON.stringify(m.rest.beat&&[m.rest.beat[1],m.rest.beat[3]]),
        'sheet rest',m.rest.sheet[1]+'-'+m.rest.sheet[3],'raised',m.raised?.sheet[1]??'(held)','after Escape',m.lowered?.sheet[1]??'-','finger up',m.dragUp?.sheet[1]??'-','finger down',m.dragDown?.sheet[1]??'-','h1',JSON.stringify(m.rest.h1&&[m.rest.h1[1],m.rest.h1[3]]),
        'first row',JSON.stringify(m.rest.firstRow),'last content at the end',JSON.stringify(m.end.last&&[m.end.last[1],m.end.last[3]])].join(' ');
      console.log(line('plain',p));console.log(line('inset '+inset,i));
      console.log([size,code,'top inset '+topInset,'doc',t.rest.doc+'/'+height,'head',t.rest.headBox[1]+'-'+t.rest.headEnds,'(plain ends '+p.rest.headEnds+')','highest in the head',JSON.stringify(t.rest.headHighest),'Demo data mark',JSON.stringify([t.rest.chip[1],t.rest.chip[3]]),'its ring',t.ring.pixels,'pixels, rows',JSON.stringify(t.ring.rows),'rings of the stops before it start at',JSON.stringify(t.stops.map(s=>s&&[s.what,s.ringTop])),
        'outline',JSON.stringify(t.rest.outline),'share',t.rest.outline?((t.rest.outline[3]-t.rest.outline[1])/height).toFixed(4):'-','(plain '+(p.rest.outline?((p.rest.outline[3]-p.rest.outline[1])/height).toFixed(4):'-')+')','sheet rest',t.rest.sheet[1],t.chart?'| chart open: highest '+JSON.stringify(t.chart.headHighest)+' mark '+t.chart.chip[1]:''].join(' '));
      if(p.headStops)console.log([size,code,'the head\'s first row by keyboard: plain',JSON.stringify(p.headStops.map(s=>[s.what,s.ring])),'| top inset '+topInset,JSON.stringify(t.headStops.map(s=>[s.what,s.ring]))].join(' '));
      for(const f of fail)console.log('  FAIL '+f);
    }
  }
}finally{
  writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
console.log(receipt.failures?receipt.failures+' failures':'no failures');
if(receipt.failures)process.exitCode=1;
