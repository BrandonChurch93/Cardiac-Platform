// The bottom line and the heart on an ordinary visit (no study frame), below the
// medium breakpoint: the heart's box and the Play/Pause control stand inside one
// screen; the line plays from its mount; and Play, Pause, the scrubber and the speed
// move the heart. The heart's time is the scene's readout (frame.timeMs); the page's
// position is the scrubber's own value. The readout is read here, in the smoke, only.
//   node src/app/verify-phone-beat.mjs <private directory> [screen codes]
import {serve} from './smoke-server.mjs';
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
const site=await serve();
const chrome=process.env.CARDIAC_CHROME??(existsSync('/opt/pplx-chromium/chrome')?'/opt/pplx-chromium/chrome':homedir()+'/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const browser=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base=site.base;
const receipt={served:site.kind,revision:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),dirty:execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browser:browser.version(),rows:[],failures:[]};
// One reading, taken in one step: the page's position and the heart's time side by side.
function read(){
  const r=e=>{if(!e)return null;const b=e.getBoundingClientRect();return [+b.left.toFixed(1),+b.top.toFixed(1),+b.right.toFixed(1),+b.bottom.toFixed(1)]};
  const line=document.querySelector('[data-beat-line]'),button=line?.querySelector('button'),range=line?.querySelector('input[type=range]'),speed=line?.querySelector('select');
  const scene=document.querySelector('#priorbeat-heart')?.priorbeatReadout?.();
  return {now:performance.now(),window:[innerWidth,innerHeight],documentHeight:document.documentElement.scrollHeight,
    line:line?.getAttribute('data-beat-line')??null,button:button?.getAttribute('aria-label')??null,buttonBox:r(button),lineBox:r(line),
    position:range?+range.value:null,duration:range?+range.max:null,speed:speed?+speed.value:null,
    heartMs:scene?.frame?.timeMs??null,frozen:scene?.frame?.frozen??null,outline:scene?.heart?.outline?.map(n=>+n.toFixed(1))??null,envelope:scene?.heart?.envelope?.map(n=>+n.toFixed(1))??null,
    sent:window.__sent?window.__sent.slice():null,drawn:window.__drawn?window.__drawn.slice(-600):[]};
}
// The lead's rule of 4 December, 6:51 PM: "While both play, the page's position and the
// heart's time may differ by no more than the longest gap between two drawn events in
// that look, times the speed, plus 1 ms." A look is a run of readings; its drawn events
// are those from the last one before its first reading to its last reading.
function look(readings,speed,beat){
  const from=readings[0].now,to=readings.at(-1).now,all=readings.at(-1).drawn,before=all.filter(t=>t<=from).at(-1);
  const times=[...(before===undefined?[]:[before]),...all.filter(t=>t>from&&t<=to)];
  let gap=0;for(let i=1;i<times.length;i++)gap=Math.max(gap,times[i]-times[i-1]);
  const limit=gap*speed+1,rows=readings.map(s=>({atMs:+(s.now-from).toFixed(0),position:s.position,heartMs:+s.heartMs.toFixed(1),apart:apart(s.heartMs,s.position,beat)}));
  const most=Math.max(...rows.map(r=>r.apart));
  return {speed,drawnEvents:times.length,longestGapMs:+gap.toFixed(1),limitMs:+limit.toFixed(1),mostApartMs:most,within:most<=limit,rows};
}
// The heart's time against the page's position, both taken as a place in one beat.
const apart=(heartMs,position,beat)=>{const d=(((heartMs-position)%beat)+beat)%beat;return +Math.min(d,beat-d).toFixed(1)};
try{
  for(const size of ['phone','tablet']){
    const {width,height}=cfg.layout.sizes[size];
    const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    await context.addInitScript(()=>{window.__sent=[];window.__drawn=[];document.addEventListener('priorbeat:controls',e=>window.__sent.push(e.detail),true);
      document.addEventListener('priorbeat:drawn',()=>window.__drawn.push(performance.now()),true)});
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
      const arrived=[];for(let i=0;i<5;i++){arrived.push(await page.evaluate(read));await page.waitForTimeout(260)}
      row.playing=look(arrived,arrived[0].speed,sceneBeat);
      const moved=arrived.at(-1).heartMs-arrived[0].heartMs;
      if(!(Math.abs(moved)>1))fail.push('the heart\'s time did not move while playing');
      if(!row.playing.within)fail.push('after arrival, playing at '+row.playing.speed+'x: page and heart '+row.playing.mostApartMs+' ms apart, limit '+row.playing.limitMs+' ms (longest gap between drawn events '+row.playing.longestGapMs+' ms)');
      // 3. Pause: both stand still.
      await page.getByRole('button',{name:'Pause wave'}).tap();await page.waitForTimeout(200);
      const p1=await page.evaluate(read);await page.waitForTimeout(500);const p2=await page.evaluate(read);
      row.paused={button:p2.button,line:p2.line,position:[p1.position,p2.position],heartMs:[+p1.heartMs.toFixed(1),+p2.heartMs.toFixed(1)],apart:apart(p2.heartMs,p2.position,sceneBeat)};
      if(p2.button!=='Play wave'||p1.position!==p2.position||Math.abs(p1.heartMs-p2.heartMs)>0.05)fail.push('Pause did not hold both: '+JSON.stringify(row.paused));
      // 4. Scrub, by the keyboard on the scrubber itself: End, then Home, then twelve steps right.
      const range=page.locator('[data-beat-line] input[type=range]');await range.focus();
      // One move is one message (the lead's law of 4 December, 9:57 PM): each key sends
      // the scene one transport payload, a pause at the place the scrubber then reads.
      const scrub=async(keys,name)=>{
        const before=(await page.evaluate(read)).sent.length;
        for(const k of keys)await page.keyboard.press(k);await page.waitForTimeout(250);const s=await page.evaluate(read),messages=s.sent.slice(before);
        return {to:name,position:s.position,heartMs:+s.heartMs.toFixed(1),apart:apart(s.heartMs,s.position,sceneBeat),line:s.line,moves:keys.length,messages};
      };
      row.scrub=[await scrub(['End'],'the end'),await scrub(['Home'],'the start'),await scrub(Array(12).fill('ArrowRight'),'twelve steps')];
      // The beat's end and its start are one place in the beat.
      for(const s of row.scrub)if(s.apart>2||s.line!=='paused')fail.push('after a scrub to '+s.to+' the heart is '+s.apart+' ms from the page: '+JSON.stringify(s));
      const oneEach=s=>s.messages.length===s.moves&&s.messages.every(d=>d&&d.transport==='pause'&&Object.keys(d).sort().join(',')==='positionMs,speed,transport')&&s.messages.at(-1).positionMs===s.position;
      for(const s of row.scrub)if(!oneEach(s))fail.push('a scrub to '+s.to+' ('+s.moves+' moves) sent '+s.messages.length+' messages: '+JSON.stringify(s.messages));
      // 5. Speed: at each speed, play for a while; how far each moved against the clock.
      row.speeds=[];
      for(const speed of [1,0.5,w.playhead.speed.value]){
        await page.locator('[data-beat-line] select').selectOption(String(speed));await page.getByRole('button',{name:'Play wave'}).tap();
        // A look starts once pictures are being drawn again after the tap: two more drawn events.
        const drawnBefore=await page.evaluate(()=>window.__drawn.length);
        await page.waitForFunction(n=>window.__drawn.length>=n+2,drawnBefore,{timeout:15000}).catch(()=>fail.push('at '+speed+'x no two pictures were drawn within 15 s of Play'));
        // A long enough look that a stalled second of software drawing does not read as stillness.
        const seen=[];for(let i=0;i<4;i++){seen.push(await page.evaluate(read));await page.waitForTimeout(500)}
        const s1=seen[0],s2=seen.at(-1),both=look(seen,speed,sceneBeat);
        await page.getByRole('button',{name:'Pause wave'}).tap();await page.waitForTimeout(150);const held=await page.evaluate(read);
        const real=s2.now-s1.now,heartMoved=s2.heartMs-s1.heartMs;
        const rec={speed,realMs:+real.toFixed(0),pageFrom:s1.position,pageTo:s2.position,heartMovedMs:+heartMoved.toFixed(1),heartRate:+(heartMoved/real).toFixed(3),look:both,apartAfterPause:apart(held.heartMs,held.position,sceneBeat)};
        row.speeds.push(rec);
        // Each speed must move the heart, and a lower speed must move it less. How near
        // the heart keeps to the wall clock is the scene's and this machine's (software
        // drawing): written down, not judged.
        if(!(rec.heartMovedMs>1))fail.push('at '+speed+'x Play did not move the heart');
        if(row.speeds.length>1&&!(rec.heartRate<row.speeds.at(-2).heartRate))fail.push('at '+speed+'x the heart moved no slower than at '+row.speeds.at(-2).speed+'x');
        if(!both.within)fail.push('playing at '+speed+'x: page and heart '+both.mostApartMs+' ms apart, limit '+both.limitMs+' ms (longest gap between drawn events '+both.longestGapMs+' ms)');
        if(rec.apartAfterPause>2)fail.push('after playing at '+speed+'x and pausing the heart is '+rec.apartAfterPause+' ms from the page');
      }
      // The same while the line plays: one move stops it and places it with one message.
      await page.getByRole('button',{name:'Play wave'}).tap();await page.waitForTimeout(300);await range.focus();
      row.scrubWhilePlaying=await scrub(['Home'],'the start while playing');
      {const s=row.scrubWhilePlaying;
        if(s.apart>2||s.line!=='paused')fail.push('after a scrub to '+s.to+' the heart is '+s.apart+' ms from the page: '+JSON.stringify(s));
        if(!oneEach(s))fail.push('a scrub to '+s.to+' sent '+s.messages.length+' messages: '+JSON.stringify(s.messages))}
      const end=await page.evaluate(read);row.sent=end.sent;row.frozen=end.frozen;delete row.arrival.drawn;delete row.arrival.sent;
      // Only the four payloads of src/app/FLOW.md line 10.
      const shape=d=>Object.keys(d).sort().join(',');
      const strange=end.sent.filter(d=>!['enabled,layer','positionMs,speed,transport','positionMs','speed'].includes(shape(d)));
      if(strange.length)fail.push('payloads outside the four: '+JSON.stringify(strange));
      row.errors=errors;if(errors.length)fail.push('page errors: '+errors.join(' | '));
      row.failures=fail;receipt.rows.push(row);fail.forEach(f=>receipt.failures.push(size+' '+code+': '+f));
      console.log(size,code,'arrival: heart beating, read at',a.heartMs,'ms, frame held',a.frozen,'; heart box (the '+(a.envelope?'envelope of the whole beat':'outline at that frame')+')',JSON.stringify(heartBox),'control',JSON.stringify(a.buttonBox),'doc',a.documentHeight+'/'+height,'line',a.line,'control reads',JSON.stringify(a.button),'first event',JSON.stringify(first));
      const say=l=>l.rows.map(s=>s.position+'/'+s.heartMs).join(' ')+' | most apart '+l.mostApartMs+' ms, limit '+l.limitMs+' ms (longest gap '+l.longestGapMs+' ms x '+l.speed+' + 1; '+l.drawnEvents+' drawn events) '+(l.within?'WITHIN':'OVER');
      console.log('  playing after arrival at '+row.playing.speed+'x (page position/heart ms):',say(row.playing));
      console.log('  paused:',JSON.stringify(row.paused));
      console.log('  scrub:',[...row.scrub,row.scrubWhilePlaying].map(s=>s.to+': page '+s.position+' heart '+s.heartMs+' apart '+s.apart+', '+s.moves+' moves '+s.messages.length+' messages').join(' | '));
      for(const s of row.speeds)console.log('  '+s.speed+'x over '+s.realMs+' ms: heart moved '+s.heartMovedMs+' ms (rate '+s.heartRate+' of the clock);',say(s.look),'| after pause apart',s.apartAfterPause);
      console.log('  events sent:',end.sent.length,fail.length?'':'ok');fail.forEach(f=>console.log('  FAIL '+f));
      await page.close();
    }
    await context.close();
  }
}finally{
  writeFileSync(join(out,'beat-receipt.json'),JSON.stringify(receipt,null,1));
  await browser.close();await site.close();
}
console.log(receipt.failures.length?receipt.failures.length+' failures':'no failures');
if(receipt.failures.length)process.exitCode=1;
