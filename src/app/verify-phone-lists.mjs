// The smoke for the two case lists (IN-2 Cases, IN-3 Find a case) below the medium
// breakpoint. Real heart, held on one beat frame as in the other phone smokes, so the outline
// read is the layout's and not the beat's; every row prints the frame it read. One local
// Chromium process, one page at a time.
//   node src/app/verify-phone-lists.mjs <a private directory for the pictures and the receipt>
import {serve} from './smoke-server.mjs';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
const out=process.argv[2];
if(!out)throw Error('Provide a private evidence directory');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8'));
const codes=(process.env.SCREENS??'IN-2,IN-3').split(',');
const sizes=['phone','tablet'].filter(n=>!process.env.SIZES||process.env.SIZES.split(',').includes(n)).map(n=>[n,cfg.layout.sizes[n]]);
// FRAME=<n> reads another frame (the outline is smaller where the heart is squeezed).
const frameNo=process.env.FRAME??'19',held='?studyFrame='+frameNo;
const address=code=>cfg.routes.app+cfg.screens.find(x=>x.code===code).address+held;
const site=await serve();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base=site.base;
const receipt={served:site.kind,failures:0,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty:execFileSync('git',['status','--short'],{encoding:'utf8'}).trim().split('\n').filter(Boolean),browser:browser.version(),rows:[]};
function measure(){
  const box=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {left:+r.left.toFixed(1),top:+r.top.toFixed(1),right:+r.right.toFixed(1),bottom:+r.bottom.toFixed(1),width:+r.width.toFixed(1),height:+r.height.toFixed(1)}};
  const q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const read=q('#priorbeat-heart')?.priorbeatReadout?.(),H=innerHeight,W=innerWidth;
  const head=q('[data-phone-head]')??q('header'),list=q('[data-sheet-body]'),beat=q('[data-beat-line]'),sheet=q('[data-phone-sheet]');
  const below=all('body *').filter(e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;
    // Inside a box that scrolls in itself, a part below the window is that box's own content.
    for(let p=e.parentElement;p;p=p.parentElement){const o=getComputedStyle(p);if(/(auto|scroll|hidden|clip)/.test(o.overflowY+o.overflowX))return false}
    return r.bottom>H+0.5}).map(e=>e.tagName.toLowerCase()+'.'+String(e.className).slice(0,30)+' '+Math.round(e.getBoundingClientRect().bottom));
  return {window:[W,H],documentHeight:document.documentElement.scrollHeight,documentWidth:document.documentElement.scrollWidth,
    headEnds:head?+head.getBoundingClientRect().bottom.toFixed(1):null,phoneHead:!!q('[data-phone-head]'),
    frame:read?.frame?{timeMs:read.frame.timeMs,frozen:read.frame.frozen}:null,
    outline:read?.heart.outline??null,outlineShare:read?.heart.outline?+((read.heart.outline[3]-read.heart.outline[1])/H).toFixed(4):null,
    list:box(list),listScroll:list?[list.scrollHeight,list.clientHeight,list.scrollWidth,list.clientWidth]:null,
    cards:all('a[class*=caseCard]').length,firstCard:box(q('a[class*=caseCard]')),
    // What the list's own head row carries at the wider sizes, and where it stands here.
    boardHead:!!q('[data-case-board] [class*=boardHead]'),play:box(q('[data-list-play]')),playWords:q('[data-list-play]')?.textContent.trim()??null,
    count:all('[data-case-count]').map(e=>{const r=e.getBoundingClientRect(),o=getComputedStyle(e);return {words:e.textContent.trim(),box:[r.left,r.top,r.right,r.bottom].map(n=>+n.toFixed(1)),fontPx:parseFloat(o.fontSize),inView:r.top>=0&&r.bottom<=H&&r.left>=0&&r.right<=W&&r.width>0,
      onTop:(()=>{const t=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);return !!t&&(t===e||e.contains(t))})()}}),
    day:q('[data-phone-sheet] [class*=place]')?.textContent??null,
    beat:box(beat),sheet:box(sheet),sheetTopShare:sheet?+(sheet.getBoundingClientRect().top/H).toFixed(4):null,handle:!!q('[data-phone-sheet]>button'),
    beatWhole:!!beat&&!!sheet&&beat.getBoundingClientRect().top>=head.getBoundingClientRect().bottom-0.5&&beat.getBoundingClientRect().bottom<=sheet.getBoundingClientRect().top+0.5,
    outlineClear:read?.heart.outline&&sheet?[+(read.heart.outline[1]-head.getBoundingClientRect().bottom).toFixed(1),+(beat.getBoundingClientRect().top-read.heart.outline[3]).toFixed(1)]:null,belowWindow:below.slice(0,8),h1:all('h1').map(e=>e.textContent),
    old:{topline:!!q('[class*=_topline_]'),context:!!q('[class*=_context_]'),bottomline:!!q('[class*=_bottomline_]')}};
}
try{
  for(const [size,{width,height}] of sizes){
    const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    for(const code of codes){
      const page=await context.newPage(),row={size,code,errors:[]};
      page.on('pageerror',e=>row.errors.push(String(e).slice(0,300)));
      await page.goto(base+address(code));
      await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.waitForTimeout(900);
      row.rest=await page.evaluate(measure);
      await page.screenshot({path:join(out,size+'-'+code+'.png')});
      const r=row.rest,fail=[];
      // The keyboard: Tab to each of the first three cards; each must be whole inside the sheet's own box and the window.
      const cards=page.locator('[data-phone-sheet] a[class*=caseCard]');row.focus=[];
      for(let i=0;i<Math.min(3,await cards.count());i++){
        const card=cards.nth(i);
        for(let n=0;n<120&&!(await card.evaluate(e=>document.activeElement===e));n++)await page.keyboard.press('Tab');
        await page.waitForTimeout(250);
        row.focus.push(await card.evaluate(e=>{const b=e.getBoundingClientRect(),body=document.querySelector('[data-sheet-body]').getBoundingClientRect(),rail=e.closest('[aria-label="Case gallery"]')?.getBoundingClientRect();
          return {focused:document.activeElement===e,ring:e.matches(':focus-visible'),box:[b.left,b.top,b.right,b.bottom].map(n=>+n.toFixed(1)),
            whole:b.top>=body.top-0.5&&b.bottom<=Math.min(body.bottom,innerHeight)+0.5&&b.left>=(rail?.left??0)-0.5&&b.right<=(rail?.right??innerWidth)+0.5,scrollY}}));
      }
      await page.screenshot({path:join(out,size+'-'+code+'-card-focused.png')});
      if(row.focus.some(f=>!f.focused||!f.whole))fail.push('a card focused by keyboard is not whole in view: '+JSON.stringify(row.focus));
      // Open the first card and come Back: the list is there again, with its cards.
      await page.locator('[data-sheet-body]').evaluate(e=>e.scrollTo(0,0));
      const before=await cards.count(),href=await cards.first().getAttribute('href');
      await cards.first().click();await page.waitForURL(u=>u.pathname===href);await page.locator('[data-phone-room]').waitFor();
      await page.goBack();await cards.first().waitFor();await page.waitForTimeout(400);
      row.back={cards:await cards.count(),firstHref:await cards.first().getAttribute('href'),documentHeight:await page.evaluate(()=>document.documentElement.scrollHeight),
        liveHeart:await page.evaluate(()=>{const i=document.querySelector('img[data-case-atlas-image]');return i?{complete:i.complete,width:i.naturalWidth}:null})};
      if(row.back.cards!==before||row.back.firstHref!==href)fail.push('Back did not restore the cards');
      if(row.back.documentHeight>height)fail.push('after Back the page is '+row.back.documentHeight+' px long');
      if(code==='IN-2'&&!(row.back.liveHeart?.complete&&row.back.liveHeart.width>0))fail.push('after Back the first card has no heart picture');
      if(!r.phoneHead||r.old.topline||r.old.context||r.old.bottomline)fail.push('the old top line, context row or foot line is in the page');
      if(!r.beatWhole)fail.push('the bottom line is not whole in view above the sheet');
      // The lead's conditions for the lists (6:42 PM MT). On the phone the first card is
      // whole in view on arrival; "Play the case" keeps a whole touch target; the count
      // of cases is in view, readable and in no row of its own.
      const touch=cfg.layout.minTouchPx,least=cfg.layout.text.minCapShare;
      if(size==='phone'&&!(r.firstCard&&r.firstCard.top>=r.list.top-0.5&&r.firstCard.bottom<=Math.min(r.list.bottom,height)+0.5&&r.firstCard.left>=-0.5&&r.firstCard.right<=width+0.5))fail.push('the first card is not whole in view on arrival: '+JSON.stringify(r.firstCard)+' in a sheet body '+JSON.stringify(r.list));
      if(r.boardHead)fail.push('the list\'s own head row is drawn in the sheet');
      if(code==='IN-2'&&!(r.play&&r.play.width>=touch-0.5&&r.play.height>=touch-0.5&&r.play.top>=0&&r.play.bottom<=height&&r.play.right<=width&&r.playWords.includes(cfg.cases.wording.find(w=>w.id==='play-the-case').text)))fail.push('"Play the case" is not a whole '+touch+' px target in view: '+JSON.stringify(r.play));
      if(code!=='IN-2'&&r.play)fail.push('"Play the case" is drawn where the list has none');
      if(r.count.length!==1||!r.count[0].inView||!r.count[0].onTop||Number(r.count[0].words.match(/\d+/)?.[0])!==r.cards)fail.push('the count of cases is not one readable number in view equal to the '+r.cards+' cards: '+JSON.stringify(r.count));
      if(!r.day?.includes(cfg.cases.today))fail.push('the day is not in the sheet\'s heading: '+r.day);
      if(r.handle)fail.push('the list sheet has a handle');
      if(Math.abs(r.sheetTopShare-cfg.layout.phone.heartTopShare)>0.002)fail.push('the sheet\'s top is at '+r.sheetTopShare);
      if(r.outlineShare<cfg.layout.phone.heartMinShare[size])fail.push('the outline is '+r.outlineShare+' of the screen height, under the least');
      if(r.outlineClear&&(r.outlineClear[0]<0||r.outlineClear[1]<0))fail.push('the outline is under the head or the bottom line: '+r.outlineClear);
      if(!r.frame?.frozen)fail.push('the heart was read while it beat: the frame is not held ('+JSON.stringify(r.frame)+')');
      if(r.h1.length!==1)fail.push('h1 count '+r.h1.length);
      if(r.documentHeight>height)fail.push('the page is '+r.documentHeight+' px long in a window of '+height);
      if(r.documentWidth>width)fail.push('the page is '+r.documentWidth+' px wide in a window of '+width);
      if(r.belowWindow.length)fail.push('below the window: '+r.belowWindow.join(', '));
      if(row.errors.length)fail.push('page errors: '+row.errors.join(' | '));
      row.failures=fail;receipt.failures+=fail.length;receipt.rows.push(row);
      console.log([size,code,'frame',frameNo,r.frame?.frozen?'held':'NOT HELD','at',r.frame?.timeMs==null?null:+r.frame.timeMs.toFixed(1),'ms','head ends',r.headEnds,'doc',r.documentHeight+'/'+height,'outline',JSON.stringify(r.outline?.map(n=>+n.toFixed(1))),'share',r.outlineShare,'sheet top',r.sheet?.top,'beat whole',r.beatWhole,'outline clear of head and line',JSON.stringify(r.outlineClear),'cards',r.cards,'first card',JSON.stringify(r.firstCard&&[r.firstCard.top,r.firstCard.bottom]),'sheet body',JSON.stringify(r.list&&[r.list.top,r.list.bottom]),'play',JSON.stringify(r.play&&[r.play.left,r.play.top,r.play.right,r.play.bottom]),'count',JSON.stringify(r.count.map(c=>[c.words,c.fontPx,...c.box])),'sheet scroll',JSON.stringify(r.listScroll?.slice(0,2)),'focus whole',row.focus.map(f=>f.whole).join(),'back',JSON.stringify(row.back)].join(' '));
      for(const f of fail)console.log('  FAIL '+f);
      await page.close();
    }
    await context.close();
  }
}finally{
  writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
console.log(receipt.failures?receipt.failures+' failures':'no failures');
if(receipt.failures)process.exitCode=1;
