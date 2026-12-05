// PL-4, the answer first (the lead's orders of 12:13 and 12:36 AM MT, 5 December 2026): on
// arrival the first block of the pane is the result, and it is whole inside the pane without
// the visitor scrolling. With a completed calculation the result is the "After" card; with
// none it is the line "No calculation saved for this selection." Where the sitting holds a
// no-treatment baseline and a plan is selected, the line "Before · ... loops" stands
// directly above the result, inside the same block.
//
// HELD, at 1024x768, 1280x800, 1440x900, 1672x941, 1920x800 and 1920x1080, in four states
// (with and without a calculation, each with and without the Before line): the pane's first
// block is the result's holder; it holds the Before line (where one is due) and then the
// result, nothing else; the pane stands at scroll zero; the whole block's box is inside the
// pane's own box on every side, no tolerance; the holder carries no line and no space at its
// head, and the state line after it carries the holder's line with the holder's own space
// over and under it (read from src/ui/session.module.css, not written here).
// READ ONLY, not held, at 834x1194 and 390x844: what the resting sheet shows first.
//
// Each state is reached as a visitor reaches it, in the one tab: PL-3, the plan select and
// "Run local study", then the Screen index to PL-4.
//   npm run build && node src/app/verify-pl4-answer-first.mjs <new private directory>
import {serve} from './smoke-server.mjs';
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
const held=['1024x768','1280x800','1440x900','1672x941','1920x800','1920x1080'],read=['834x1194','390x844'];
const none='No calculation saved for this selection.';
// The dividing line as the study holder's own rule writes it: its width, the space over it, the space under it.
const holderRule=readFileSync('src/ui/session.module.css','utf8').match(/^\.study\{border-top:(\S+) solid [^;]+;margin-top:([^;]+);padding-top:([^;}]+)\}/m);
if(!holderRule)throw Error('The study holder\'s rule is not where this smoke reads it');
const line={width:holderRule[1],over:holderRule[2],under:holderRule[3]};
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const site=await serve(),browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const receipt={served:site.kind,held:[],read:[],failures:0};
// In the page: the pane, its first block, and what of the pane shows.
const measure=none=>{
  const box=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]};
  const pane=document.querySelector('main section[aria-label="Before and after"]');if(!pane)return {pane:null};
  const first=[...pane.children].find(e=>e.tagName!=='H2'&&!/_instrument_/.test(String(e.className))),r=pane.getBoundingClientRect();
  // The pane's own box: inside its border, where its content shows. Read from the box and the
  // border's computed widths, which keep their fractions (clientWidth is a whole number).
  const cs=getComputedStyle(pane),px=name=>parseFloat(cs.getPropertyValue(name))||0;
  const inner=[r.left+px('border-left-width'),r.top+px('border-top-width'),r.right-px('border-right-width'),r.bottom-px('border-bottom-width')];
  const card=first?.querySelector(':scope > [data-computed-study]'),line=first&&[...first.children].find(e=>e.tagName==='P'&&e.textContent.startsWith(none));
  const before=first?.querySelector(':scope > [data-guide-target="computed-before"]'),result=card??line,next=first?.nextElementSibling;
  const edge=e=>{const c=getComputedStyle(e);return {width:c.borderTopWidth,style:c.borderTopStyle,over:c.marginTop,under:c.paddingTop}};
  const lines=e=>{const range=document.createRange();range.selectNodeContents(e);return new Set([...range.getClientRects()].map(q=>Math.round(q.top))).size};
  const sheet=pane.closest('[data-phone-sheet="true"]'),shown=sheet?Math.min(innerHeight,sheet.getBoundingClientRect().bottom):inner[3];
  const visible=[...pane.querySelectorAll('h2,h3,p,dt,label,summary,[class*=_state_],[class*=_instrument_]')].filter(e=>{const b=box(e);return b[3]>b[1]&&b[1]>=inner[1]&&b[3]<=shown}).map(e=>e.textContent.trim().slice(0,60));
  return {pane:inner,scrollTop:pane.scrollTop,scrolls:[pane.scrollHeight,pane.clientHeight],first:first?box(first):null,
    firstIs:card?'card':line?'line':'other',heading:card?.querySelector('h3')?.textContent??null,rows:card?[...card.querySelectorAll('dt')].map(e=>e.textContent):[],
    result:card?box(card):line?box(line):null,block:first&&result?box(first):null,holds:first?[...first.children].map(e=>e===before?'before':e===card?'card':e===line?'line':e.tagName.toLowerCase()):[],
    before:before?{box:box(before),words:before.textContent,lines:lines(before),toResult:result.getBoundingClientRect().top-before.getBoundingClientRect().bottom}:null,
    firstInPane:first===pane.firstElementChild,head:first?edge(first):null,foot:next?{is:/_state_/.test(String(next.className))?'state':next.tagName.toLowerCase(),...edge(next)}:null,
    aboveFirst:first?first.getBoundingClientRect().top-(inner[1]+px('padding-top')):null,sheet:sheet?box(sheet):null,window:[innerWidth,innerHeight],visible};
};
try{
  for(const size of [...held,...read]){
    const [width,height]=size.split('x').map(Number),isHeld=held.includes(size);
    for(const state of ['none saved','complete','before, none saved','before, complete']){
      const context=await browser.newContext({viewport:{width,height},screen:{width,height},deviceScaleFactor:1,reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(String(e.message).slice(0,160)));
      const withBefore=state.startsWith('before'),complete=state.endsWith('complete');
      const row={size,state,failures:[]},fail=words=>{row.failures.push(words);receipt.failures++};
      try{
        if(withBefore||complete){
          await page.goto(site.base+address('PL-3'),{waitUntil:'networkidle',timeout:45000});
          const select=page.locator('main select[data-guide-target="plan-version"]').first(),run=page.locator('main [data-guide-target="run-study"]').first(),done=page.locator('main [data-computed-study]').first();
          const plan=await select.inputValue();
          if(withBefore){
            // The no-treatment baseline: no plan selected, all sites, run to the end. Then back to the plan.
            await select.selectOption('none');await run.click({timeout:15000});await done.waitFor({state:'attached',timeout:45000});
            await select.selectOption(plan);await done.waitFor({state:'detached',timeout:15000});
          }
          if(complete){await run.click({timeout:15000});await done.waitFor({state:'attached',timeout:45000})}
          await page.getByRole('button',{name:'Screen index'}).click();await page.locator('dialog a[href="'+address('PL-4')+'"]').click();
        }else await page.goto(site.base+address('PL-4'),{waitUntil:'networkidle',timeout:45000});
        await page.locator('main section[aria-label="Before and after"]').waitFor({state:'attached',timeout:30000});
        await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(800);
        Object.assign(row,await page.evaluate(measure,none));
        await page.screenshot({path:join(out,size+'-'+state.replace(/,? /g,'-')+'.png')});
        if(isHeld){
          if(!row.pane)fail('no pane named "Before and after" in the room');
          else{
            const want=complete?'card':'line',holds=(withBefore?['before',want]:[want]).join();
            if(row.firstIs!==want)fail('the first block is not the result ('+want+'): it is '+row.firstIs);
            if(row.holds.join()!==holds)fail('the first block holds '+row.holds.join()+', not '+holds);
            if(withBefore&&!/^Before · \d+ loops from \d+ sites with no treatment lines\.$/.test(row.before?.words??''))fail('the Before line does not read as it did: '+row.before?.words);
            if(!row.firstInPane)fail('something stands above the first block inside the pane');
            if(row.head&&(row.head.width!=='0px'||row.head.over!=='0px'||row.head.under!=='0px'))fail('the first block carries a line or space at its head: '+JSON.stringify(row.head));
            if(row.foot?.is!=='state')fail('the state line does not follow the first block: '+row.foot?.is);
            else if(row.foot.width!==line.width||row.foot.style!=='solid'||row.foot.over!==line.over||row.foot.under!==line.under)fail('the line over the state line is not the holder\'s: '+JSON.stringify(row.foot)+' against '+JSON.stringify(line));
            if(row.scrollTop!==0)fail('the pane arrived scrolled by '+row.scrollTop+' px');
            const b=row.block,p=row.pane;
            if(b){const over={left:p[0]-b[0],top:p[1]-b[1],right:b[2]-p[2],bottom:b[3]-p[3]};row.outside=Object.fromEntries(Object.entries(over).filter(([,v])=>v>0));
              for(const [side,v] of Object.entries(row.outside))fail('the result is not whole inside the pane: '+v+' px past its '+side+' edge');
              row.spare=p[3]-b[3];}
            if(complete&&row.rows.join()!=='Pacing,Sites tested,Loops found,Lines,Length,Points')fail('the card does not hold its six rows: '+row.rows.join());
          }
          if(errors.length)fail('page errors: '+errors.join(' | '));
        }
      }catch(e){row.error=String(e).slice(0,300);if(isHeld)fail('the visit did not finish: '+row.error)}
      row.errors=errors;(isHeld?receipt.held:receipt.read).push(row);
      console.log(size,state,isHeld?(row.failures.length?'FAIL '+row.failures.join('; '):'held: first block '+row.firstIs+', pane '+(row.pane?(row.pane[3]-row.pane[1]).toFixed(2):'none')+' px, block '+(row.block?(row.block[3]-row.block[1]).toFixed(2):'none')+' px'+(row.before?' (Before line '+row.before.lines+' line(s), '+row.before.toResult.toFixed(2)+' px to the result)':'')+', '+(row.aboveFirst??NaN).toFixed(2)+' px of its first element\'s own top margin between the pane\'s padding and it, '+(row.spare??NaN).toFixed(2)+' px to spare, scroll '+row.scrollTop)
        :'read only: sheet '+JSON.stringify(row.sheet?.map(n=>Math.round(n*100)/100)??null)+' shows first '+JSON.stringify(row.visible??row.error));
      await context.close();
    }
  }
}finally{
  writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
console.log(receipt.failures?'FAILED: '+receipt.failures+' failure(s)':'PASSED: the result is the first block and whole inside the pane on arrival, with and without a calculation, with and without the Before line, at '+held.join(', ')+' ('+receipt.served+')');
if(receipt.failures)process.exitCode=1;
