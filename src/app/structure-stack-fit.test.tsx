import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
import {addresses} from './routes';
import {Workspace} from './Workspace';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';

vi.mock('react',async original=>{
  const react=await original<typeof import('react')>();
  return {...react,useSyncExternalStore:<T,>(sub:(cb:()=>void)=>()=>void,read:()=>T,server?:()=>T)=>
    react.useSyncExternalStore(sub,read,server??read)};
});

// Against the served production bundle, separately from the concurrent CPU suite:
// STRUCTURE_FIT_URL=http://127.0.0.1:PORT npm test -- src/app/structure-stack-fit.test.tsx
// Optional evidence directory and reference server: STRUCTURE_FIT_OUT, STRUCTURE_FIT_BEFORE.
it.skipIf(!process.env.STRUCTURE_FIT_URL)('keeps the entire caliper clear and every navigation link keyboard-visible in the five wide rooms',async()=>{
  const {chromium}=await import('playwright-core');
  const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',
    args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const out=process.env.STRUCTURE_FIT_OUT;if(out)mkdirSync(out,{recursive:true});
  const route='/app/case/c-0417/findings/structure/measure/?studyFrame=19&tier=balanced';
  const read=()=>{
    const tool=document.querySelector<HTMLElement>('[data-atlas-tool-glass]')!,nav=tool.previousElementSibling as HTMLElement;
    const list=nav.querySelector('a')!.closest('[data-structure-links]') as HTMLElement|null;
    const rect=(el:Element)=>{const r=el.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]};
    const header=rect(document.querySelector('header[data-room]')!),beat=rect(document.querySelector('[data-beat-line]')!),panel=rect(nav),card=rect(tool);
    const focused=document.activeElement,active=nav.querySelector('[aria-current="page"]')!;
    const inside=(el:Element|null)=>{if(!el||!list)return false;const a=rect(el),b=rect(list);return a[1]>=b[1]-.5&&a[3]<=b[3]+.5;};
    return {top:panel[1]-header[3],bottom:beat[1]-card[3],panel,card,beat,header,activeVisible:inside(active),focusVisible:inside(focused),
      list:list&&[list.clientHeight,list.scrollHeight,list.scrollTop],navScroll:nav.scrollTop,cardScroll:tool.scrollHeight-tool.clientHeight,
      pageScroll:document.scrollingElement?.scrollTop,roomScroll:document.querySelector('[data-room]')?.closest('[class*="_product_"]')?.scrollTop,
      focus:focused?.matches('a')?focused.textContent:null,focusRect:focused?.matches('a')&&rect(focused),listRect:list&&rect(list),
      font:[...document.fonts].some(f=>f.family.includes('Cardiac Platform UI')&&f.status==='loaded')};
  };
  try{
    for(const [name,url] of [['before',process.env.STRUCTURE_FIT_BEFORE],['after',process.env.STRUCTURE_FIT_URL]]){
      if(!url)continue;
      for(const [width,height] of [[1440,840],[1440,900],[1440,940],[1672,941],[1920,1080]]){
        const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
        try{
          await page.goto(url+route);await page.locator('#priorbeat-heart[data-heart-ready="true"][data-surface-detail="full"][data-structure="measure"]').waitFor({timeout:90000});
          await page.evaluate(()=>document.fonts.ready);
          const r=await page.evaluate(read),id=name+'-'+width+'x'+height;
          if(out){writeFileSync(join(out,id+'.json'),JSON.stringify(r));await page.screenshot({path:join(out,id+'.jpg'),quality:85});}
          expect(r.font,id).toBe(true);
          if(name==='before')continue;
          expect(r.top,id).toBeGreaterThanOrEqual(16);expect(r.bottom,id).toBeGreaterThanOrEqual(16);
          expect(r.activeVisible,id).toBe(true);expect(r.cardScroll,id).toBeLessThanOrEqual(1);
          expect([r.pageScroll,r.roomScroll,r.navScroll],id).toEqual([0,0,0]);
          if(width===1920)expect(r.list![1]-r.list![0]).toBeLessThanOrEqual(1);
          if(width!==1440||height!==840)continue;
          const port=page.locator('[data-structure-links]');
          await port.hover();await page.mouse.wheel(0,-400);
          await page.waitForFunction(()=>{const l=document.querySelector<HTMLElement>('[data-structure-links]')!;return -l.scrollTop>=l.scrollHeight-l.clientHeight-1;});
          const wheel=await page.evaluate(read);expect(wheel.card).toEqual(r.card);expect([wheel.navScroll,wheel.pageScroll,wheel.roomScroll]).toEqual([0,0,0]);
          await page.mouse.wheel(0,400);
          // A flattened wing's fractional origin can put Chromium's final scrollTop at +1.
          // Check the actual last link is wholly back in the window, not a guessed scrollTop.
          await page.waitForFunction(()=>{const l=document.querySelector<HTMLElement>('[data-structure-links]')!,a=l.querySelector('[aria-current="page"]')!.getBoundingClientRect(),b=l.getBoundingClientRect();return l.scrollTop>=0&&a.top>=b.top&&a.bottom<=b.bottom;});
          await page.mouse.move(0,0);
          const links=page.locator('[data-structure-links] a'),count=await links.count();
          // Start outside the stack. The first and last links must both be reachable by real Tab, without scripted scrolling.
          for(let k=0;k<40&&!await links.first().evaluate(e=>e===document.activeElement);k++)await page.keyboard.press('Tab');
          for(let i=0;i<count;i++){
            if(i)await page.keyboard.press('Tab');
            await page.waitForFunction(()=>!document.getAnimations().some(a=>a.playState==='running'&&a.effect?.getTiming().iterations!==Infinity));
            const s=await page.evaluate(read);expect(await links.nth(i).evaluate(e=>e===document.activeElement)).toBe(true);
            expect(s.focusVisible,JSON.stringify([s.focus,s.focusRect,s.listRect,s.list])).toBe(true);expect([s.navScroll,s.pageScroll,s.roomScroll]).toEqual([0,0,0]);expect(s.card).toEqual(r.card);
          }
          if(out)await page.screenshot({path:join(out,'last-link-keyboard.jpg'),quality:85});
          // A live resize out of the wide band and back must not leave the scroller on the medium or phone room.
          for(const [w,h] of [[1440,839],[390,844],[1440,840]]){
            await page.setViewportSize({width:w,height:h});
            await page.locator('[data-structure-stack]').waitFor({state:h===840?'visible':'detached'});
          }
          expect((await page.evaluate(read)).activeVisible).toBe(true);
        }finally{await page.close();}
      }
    }
  }finally{await browser.close();}
},300000);
it('gives only the wide measuring room a bounded stack; its end-aligned scrollport contains links alone, in the original keyboard order',()=>{
  let measured=0,other=0;
  for(const [path,r] of addresses){
    if(r.kind!=='screen'||!['FI-9','FI-10'].includes(r.screen.code))continue;
    const html=renderToStaticMarkup(<Workspace screen={r.screen} patient={r.patient} dockedTools={false}
      slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/>);
    if(r.screen.code==='FI-9'){other++;expect(html,path).not.toContain('data-structure-stack');continue;}
    measured++;
    const stack=html.split('data-structure-stack="true">')[1]?.split('</aside>');
    expect(stack,path).toBeDefined();
    const nav=stack![0].split('data-structure-links="true">');
    expect(nav[0],path).toContain('Workspace views');expect(nav.length,path).toBe(2);
    const links=[...nav[1].matchAll(/<a ([^>]+)>/g)].map(m=>m[1]);
    expect(links.length,path).toBeGreaterThan(1);expect(links.at(-1),path).toContain('aria-current="page"');
    expect(links.map(a=>a.match(/href="([^"]+)"/)![1]),path).toEqual([...addresses].filter(([,x])=>
      x.kind==='screen'&&x.patient?.slug===r.patient?.slug&&x.screen.group==='FI').map(([href])=>href));
    expect(nav[1],path).not.toContain('type="range"');
    expect(stack![1],path).toMatch(/^<div[^>]+aria-label="Atlas caliper"/);
  }
  expect(measured).toBeGreaterThan(0);expect(other).toBeGreaterThan(0);
});
