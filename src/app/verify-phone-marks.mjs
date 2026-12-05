// The layer marks and the heart's outline in short phone windows, read from the built site.
// The marks stand in the band between the heart and the resting sheet. The band's height is a
// sum of shares of the window less the bottom safe inset; in a short window with an inset that
// sum is less than the band's two rows, and the marks then stood over the heart's outline.
// It fails unless, on every screen that shows the marks, at each window, with a bottom safe
// inset of 34 and with none:
//   the heart's outline (the scene's readout) ends at or above the marks' top;
//   the marks and the bottom line are whole between the head's end and the resting sheet's top,
//   the marks above the line;
//   the outline's share of the window's height is no less than the least in config
//   (layout.phone.heartMinShare.phone);
//   the page is no longer than the window.
// The windows: the phone size (layout.sizes) and the two smaller windows that
// verify-phone-wave.mjs opens. Every screen is opened once, at 375x667 with the inset, to
// find the ones that show the marks.
//   node src/app/verify-phone-marks.mjs <private directory>
import {serve} from './smoke-server.mjs';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
const out=process.argv[2];
if(!out)throw Error('Provide a private evidence directory');
mkdirSync(out,{recursive:true});
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),phone=cfg.layout.sizes.phone,least=cfg.layout.phone.heartMinShare.phone;
const demo=cfg.cases.list.find(p=>p.id===cfg.cases.demoCase);
const address=s=>cfg.routes.app+(s.case?s.address.replace('{case}',demo.slug):s.address)+'?studyFrame=19';
const short=[[375,667],[320,568]],windows=[[phone.width,phone.height],...short],insets=[34,0];
const site=await serve();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const receipt={served:site.kind,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browser:browser.version(),least,withMarks:[],rows:[],failures:[]};
function measure(){
  const q=s=>document.querySelector(s),r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return [b.top,b.bottom].map(n=>+n.toFixed(1))};
  const read=q('#priorbeat-heart')?.priorbeatReadout?.();
  return {outline:read?.heart.outline?[read.heart.outline[1],read.heart.outline[3]].map(n=>+n.toFixed(1)):null,marks:r(q('[data-layer-marks]')),line:r(q('[data-beat-line]')),
    headEnds:r(q('[data-phone-head]'))?.[1]??null,sheetTop:r(q('[data-phone-sheet]'))?.[0]??null,sheetAt:q('[data-phone-sheet]')?.dataset.sheetAt??null,doc:document.documentElement.scrollHeight};
}
const open=async(screen,[width,height],inset)=>{
  const context=await browser.newContext({viewport:{width,height},screen:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1}),page=await context.newPage(),cdp=await context.newCDPSession(page);
  if(inset)await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:inset,bottomMax:inset,top:0,left:0,right:0}});
  const errors=[];page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
  await page.goto(site.base+address(screen));await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.waitForTimeout(700);
  const m=await page.evaluate(measure);
  if(m.marks)await page.screenshot({path:join(out,screen.code+'-'+width+'x'+height+'-inset-'+inset+'.png')});
  await context.close();return {...m,errors};
};
try{
  for(const screen of cfg.screens){
    const first=await open(screen,short[0],insets[0]);
    if(!first.marks)continue;
    receipt.withMarks.push(screen.code);
    for(const window of windows)for(const inset of insets){
      const [width,height]=window,m=window===short[0]&&inset===insets[0]?first:await open(screen,window,inset),name=screen.code+' '+width+'x'+height+' inset '+inset,fail=[];
      const share=m.outline?(m.outline[1]-m.outline[0])/height:null;
      if(m.sheetAt!=='rest')fail.push('the sheet is '+m.sheetAt+', not at rest');
      if(!m.outline)fail.push('there is no outline in the readout');
      else{
        if(!m.marks)fail.push('the marks are not drawn');
        else if(m.outline[1]>m.marks[0]+0.5)fail.push('the heart\'s outline ends at '+m.outline[1]+', '+(m.outline[1]-m.marks[0]).toFixed(1)+' px under the marks\' top at '+m.marks[0]);
        if(share<least)fail.push('the outline\'s share is '+share.toFixed(4)+', under the least, '+least);
      }
      if(m.marks&&!(m.marks[0]>=m.headEnds-0.5&&m.marks[1]<=m.line[0]+0.5&&m.line[1]<=m.sheetTop+0.5))fail.push('the marks '+JSON.stringify(m.marks)+' and the bottom line '+JSON.stringify(m.line)+' are not whole, in order, between the head\'s end at '+m.headEnds+' and the sheet\'s top at '+m.sheetTop);
      if(m.doc>height)fail.push('the page is '+m.doc+' px long in a window of '+height);
      if(m.errors.length)fail.push('page errors: '+m.errors.join(' | '));
      receipt.rows.push({name,...m,share,failures:fail});
      console.log([name,'| head ends',m.headEnds,'outline',JSON.stringify(m.outline),'share',share?.toFixed(4)??'-','marks',JSON.stringify(m.marks),'bottom line',JSON.stringify(m.line),'sheet top',m.sheetTop,'doc',m.doc+'/'+height].join(' '));
      for(const f of fail){receipt.failures.push(name+': '+f);console.log('  FAIL '+name+': '+f)}
    }
  }
  if(!receipt.withMarks.length){receipt.failures.push('no screen shows the marks');console.log('  FAIL no screen shows the marks')}
}finally{
  writeFileSync(join(out,'marks-receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
console.log('screens with the marks: '+receipt.withMarks.join(', '));
console.log(receipt.failures.length?receipt.failures.length+' failures':'no failures');
if(receipt.failures.length)process.exitCode=1;
