// The bottom line and the heart on an ordinary visit (no study frame), below the
// medium breakpoint: the heart's box and the Play/Pause control stand inside one
// screen; the line plays from its mount; and Play, Pause, the scrubber and the speed
// move the heart. The heart's time is the scene's readout (frame.timeMs); the page's
// position is the scrubber's own value. The readout is read here, in the smoke, only.
//   node src/app/verify-phone-beat.mjs <private directory> [screen codes]
import {createServer} from 'vite';
import {chromium} from 'playwright-core';
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {homedir} from 'node:os';
import {execFileSync} from 'node:child_process';
const out=process.argv[2];
if(!out)throw Error('Provide a private evidence directory');
mkdirSync(out,{recursive:true});
const codes=(process.argv[3]??'FI-4,PL-2').split(',');
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),demo=cfg.cases.list.find(p=>p.id===cfg.cases.demoCase),w=cfg.cases.wren;
const address=code=>{const s=cfg.screens.find(x=>x.code===code);return cfg.routes.app+(s.case?s.address.replace('{case}',demo.slug):s.address)};
const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'warn'});await server.listen();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base='http://127.0.0.1:'+server.httpServer.address().port;
const receipt={revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty:execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browser:browser.version(),rows:[],failures:[]};
// One reading, taken in one step: the page's position and the heart's time side by side.
function read(){
  const r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return [+b.left.toFixed(1),+b.top.toFixed(1),+b.right.toFixed(1),+b.bottom.toFixed(1)]};
  const line=document.querySelector('[data-beat-line]'),button=line?.querySelector('button'),range=line?.querySelector('input[type=range]'),speed=line?.querySelector('select');
  const scene=document.querySelector('#priorbeat-heart')?.priorbeatReadout?.();
  return {now:performance.now(),window:[innerWidth,innerHeight],documentHeight:document.documentElement.scrollHeight,
    line:line?.getAttribute('data-beat-line')??null,button:button?.getAttribute('aria-label')??null,buttonBox:r(button),lineBox:r(line),
    position:range?+range.value:null,duration:range?+range.max:null,speed:speed?+speed.value:null,
    heartMs:scene?.frame?.timeMs??null,frozen:scene?.frame?.frozen??null,outline:scene?.heart?.outline?.map(n=>+n.toFixed(1))??null,envelope:scene?.heart?.envelope?.map(n=>+n.toFixed(1))??null,
    sent:window.__sent?window.__sent.slice():null};
}
// The heart's time against the page's position, both taken as a place in one beat.
const apart=(heartMs,position,beat)=>{const d=(((heartMs-position)%beat)+beat)%beat;return +Math.min(d,beat-d).toFixed(1)};
try{
  for(const size of ['phone','tablet']){
    const {width,height}=cfg.layout.sizes[size];
    const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    await context.addInitScript(()=>{window.__sent=[];document.addEventListener('priorbeat:controls',e=>window.__sent.push(e.detail),true)});
    for(const code of codes){
      const page=await context.newPage();page.setDefaultTimeout(20000);const errors=[],fail=[];page.on('pageerror',e=>errors.push(String(e).slice(0,300)));
      await page.goto(base+address(code));await page.locator('#priorbeat-heart[data-heart-ready="true"]').waitFor();await page.waitForTimeout(1200);
      const sceneBeat=60000/cfg.heart.beat.restBpm,row={size,code,window:[width,height]};
      // 1. On arrival: the heart's box and the control inside one screen; the line plays.
      const a=row.arrival=await page.evaluate(read);await page.screenshot({path:join(out,size+'-'+code+'-arrival.png')});
      const heartBox=a.envelope??a.outline;
      if(!heartBox)fail.push('no heart box in the readout');
      else if(heartBox[1]<-0.5||heartBox[3]>height+0.5||heartBox[0]<-0.5||heartBox[2]>width+0.5)fail.push('the heart\'s box is not inside the window: '+JSON.stringify(heartBox));
      if(!a.buttonBox||a.buttonBox[1]<-0.5||a.buttonBox[3]>height+0.5||a.buttonBox[0]<-0.5||a.buttonBox[2]>width+0.5)fail.push('the Play/Pause control is not inside the window: '+JSON.stringify(a.buttonBox));
      if(a.documentHeight>height)fail.push('the page is '+a.documentHeight+' px long');
      if(a.line!=='playing'||a.button!=='Pause wave')fail.push('on arrival the line reads '+a.line+' and the control "'+a.button+'"');
      const first=a.sent?.find(d=>d&&'transport' in d);
      if(!first||first.transport!=='play'||first.positionMs!==w.playhead.position.value||first.speed!==w.playhead.speed.value)fail.push('the first transport event is '+JSON.stringify(first));
      // 2. Playing: the heart's time beside the page's position, five readings.
      // How far apart the two stand while both run is written down, not judged: no rule
      // gives a limit for it. Each keeps its own clock between two events.
      row.playing=[];for(let i=0;i<5;i++){const s=await page.evaluate(read);row.playing.push({atMs:+(s.now-a.now).toFixed(0),position:s.position,heartMs:+s.heartMs.toFixed(1),apart:apart(s.heartMs,s.position,sceneBeat),speed:s.speed});await page.waitForTimeout(260)}
      const moved=row.playing.at(-1).heartMs-row.playing[0].heartMs;
      row.apartWhilePlaying=Math.max(...row.playing.map(s=>s.apart));
      if(!(Math.abs(moved)>1))fail.push('the heart\'s time did not move while playing');
      // 3. Pause: both stand still.
      await page.getByRole('button',{name:'Pause wave'}).tap();await page.waitForTimeout(200);
      const p1=await page.evaluate(read);await page.waitForTimeout(500);const p2=await page.evaluate(read);
      row.paused={button:p2.button,line:p2.line,position:[p1.position,p2.position],heartMs:[+p1.heartMs.toFixed(1),+p2.heartMs.toFixed(1)],apart:apart(p2.heartMs,p2.position,sceneBeat)};
      if(p2.button!=='Play wave'||p1.position!==p2.position||Math.abs(p1.heartMs-p2.heartMs)>0.05)fail.push('Pause did not hold both: '+JSON.stringify(row.paused));
      // 4. Scrub, by the keyboard on the scrubber itself: End, then Home, then twelve steps right.
      const range=page.locator('[data-beat-line] input[type=range]');await range.focus();
      const scrub=async(keys,name)=>{for(const k of keys)await page.keyboard.press(k);await page.waitForTimeout(250);const s=await page.evaluate(read);return {to:name,position:s.position,heartMs:+s.heartMs.toFixed(1),apart:apart(s.heartMs,s.position,sceneBeat),line:s.line}};
      row.scrub=[await scrub(['End'],'the end'),await scrub(['Home'],'the start'),await scrub(Array(12).fill('ArrowRight'),'twelve steps')];
      // The beat's end and its start are one place in the beat.
      for(const s of row.scrub)if(s.apart>2||s.line!=='paused')fail.push('after a scrub to '+s.to+' the heart is '+s.apart+' ms from the page: '+JSON.stringify(s));
      // 5. Speed: at each speed, play for a while; how far each moved against the clock.
      row.speeds=[];
      for(const speed of [1,0.5,w.playhead.speed.value]){
        await page.locator('[data-beat-line] select').selectOption(String(speed));await page.getByRole('button',{name:'Play wave'}).tap();await page.waitForTimeout(150);
        // A long enough look that a stalled second of software drawing does not read as stillness.
        const s1=await page.evaluate(read);await page.waitForTimeout(1500);const s2=await page.evaluate(read);
        await page.getByRole('button',{name:'Pause wave'}).tap();await page.waitForTimeout(150);const held=await page.evaluate(read);
        const real=s2.now-s1.now,heartMoved=s2.heartMs-s1.heartMs;
        const rec={speed,realMs:+real.toFixed(0),pageFrom:s1.position,pageTo:s2.position,heartMovedMs:+heartMoved.toFixed(1),heartRate:+(heartMoved/real).toFixed(3),apartAtStart:apart(s1.heartMs,s1.position,sceneBeat),apartAtEnd:apart(s2.heartMs,s2.position,sceneBeat),apartAfterPause:apart(held.heartMs,held.position,sceneBeat)};
        row.speeds.push(rec);
        // Each speed must move the heart, and a lower speed must move it less. How near
        // the heart keeps to the wall clock is the scene's and this machine's (software
        // drawing): written down, not judged.
        if(!(rec.heartMovedMs>1))fail.push('at '+speed+'x Play did not move the heart');
        if(row.speeds.length>1&&!(rec.heartRate<row.speeds.at(-2).heartRate))fail.push('at '+speed+'x the heart moved no slower than at '+row.speeds.at(-2).speed+'x');
        if(rec.apartAfterPause>2)fail.push('after playing at '+speed+'x and pausing the heart is '+rec.apartAfterPause+' ms from the page');
      }
      const end=await page.evaluate(read);row.sent=end.sent;row.frozen=end.frozen;
      // Only the four payloads of src/app/FLOW.md line 10.
      const shape=d=>Object.keys(d).sort().join(',');
      const strange=end.sent.filter(d=>!['enabled,layer','positionMs,speed,transport','positionMs','speed'].includes(shape(d)));
      if(strange.length)fail.push('payloads outside the four: '+JSON.stringify(strange));
      row.errors=errors;if(errors.length)fail.push('page errors: '+errors.join(' | '));
      row.failures=fail;receipt.rows.push(row);fail.forEach(f=>receipt.failures.push(size+' '+code+': '+f));
      console.log(size,code,'arrival: heart box',JSON.stringify(heartBox),'control',JSON.stringify(a.buttonBox),'doc',a.documentHeight+'/'+height,'line',a.line,'control reads',JSON.stringify(a.button),'first event',JSON.stringify(first));
      console.log('  playing (ms since arrival reading: page position, heart ms, apart):',row.playing.map(s=>s.atMs+': '+s.position+' '+s.heartMs+' '+s.apart).join(' | '),'| most apart',row.apartWhilePlaying);
      console.log('  paused:',JSON.stringify(row.paused));
      console.log('  scrub:',row.scrub.map(s=>s.to+': page '+s.position+' heart '+s.heartMs+' apart '+s.apart).join(' | '));
      console.log('  speed:',row.speeds.map(s=>s.speed+'x over '+s.realMs+' ms: heart moved '+s.heartMovedMs+' ms (rate '+s.heartRate+'), apart at start '+s.apartAtStart+', at end '+s.apartAtEnd+', after pause '+s.apartAfterPause).join(' | '));
      console.log('  events sent:',end.sent.length,fail.length?'':'ok');fail.forEach(f=>console.log('  FAIL '+f));
      await page.close();
    }
    await context.close();
  }
}finally{
  writeFileSync(join(out,'beat-receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await server.close();
}
console.log(receipt.failures.length?receipt.failures.length+' failures':'no failures');
if(receipt.failures.length)process.exitCode=1;
