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
    head:line?.querySelector('[data-follows-time=place]')?.style.left??null,seen:window.__seen?window.__seen.slice():[],
    sent:window.__sent?window.__sent.slice():null,drawn:window.__drawn?window.__drawn.slice(-600):[]};
}
// The lead's rule of 4 December, 6:51 PM: "While both play, the page's position and the
// heart's time may differ by no more than the longest gap between two drawn events in
// that look, times the speed, plus 1 ms." Tightened by the lead's order of 5 December,
// 8:48 AM MT: while the line plays, its place is EQUAL to the last drawn picture's time.
// The scrubber shows whole milliseconds, so a reading is equal when its value is the
// picture's time, as a place in the beat, rounded; the playhead's place (a share of the
// line, not rounded) must be that time to a hundredth of a millisecond. A look is a run
// of readings; its drawn events are those from the last one before its first reading to
// its last reading. The gap and the old limit are still written down, not judged.
const place=(ms,beat)=>((ms%beat)+beat)%beat;
function look(readings,speed,beat){
  const from=readings[0].now,to=readings.at(-1).now,all=readings.at(-1).drawn,before=all.filter(t=>t<=from).at(-1);
  const times=[...(before===undefined?[]:[before]),...all.filter(t=>t>from&&t<=to)];
  let gap=0;for(let i=1;i<times.length;i++)gap=Math.max(gap,times[i]-times[i-1]);
  const limit=gap*speed+1,rows=readings.map(s=>{const at=place(s.heartMs,beat),head=s.head===null?null:parseFloat(s.head)/100*beat;
    return {atMs:+(s.now-from).toFixed(0),position:s.position,heartMs:+s.heartMs.toFixed(1),apart:apart(s.heartMs,s.position,beat),
      equal:s.position===Math.round(at)&&head!==null&&Math.abs(head-at)<=.01,headMs:head===null?null:+head.toFixed(2)}});
  const most=Math.max(...rows.map(r=>r.apart));
  return {speed,drawnEvents:times.length,longestGapMs:+gap.toFixed(1),limitMs:+limit.toFixed(1),mostApartMs:most,within:rows.every(r=>r.equal),rows};
}
// The same, at every picture: what the page showed in the task that drew it (window.__seen,
// written by the init script below a moment after each drawn event, before the browser paints).
// One kind of picture is let off, by the same order ("a drawn picture older than the hand's last word never pulls the
// playhead back"): one the line spoke after, inside its own event. It was drawn before the scene had the line's word (on
// a first load, the first picture: the line answers it by saying where it is once more). They are counted.
function pictures(seen,beat){
  const older=seen.filter(s=>s.line==='playing'&&s.after>s.words),playing=seen.filter(s=>s.line==='playing'&&s.after===s.words),off=playing.filter(s=>s.value!==Math.round(place(s.ms,beat))||s.head===null||Math.abs(parseFloat(s.head)/100*beat-place(s.ms,beat))>.01);
  return {drawn:seen.length,whilePlaying:playing.length,notEqual:off.length,first:off.slice(0,3),older:older.length,olderRows:older.slice(0,3)};
}
// The heart's time against the page's position, both taken as a place in one beat.
const apart=(heartMs,position,beat)=>{const d=(((heartMs-position)%beat)+beat)%beat;return +Math.min(d,beat-d).toFixed(1)};
try{
  for(const size of ['phone','tablet']){
    const {width,height}=cfg.layout.sizes[size];
    const context=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
    await context.addInitScript(()=>{window.__sent=[];window.__drawn=[];document.addEventListener('priorbeat:controls',e=>window.__sent.push(e.detail),true);
      document.addEventListener('priorbeat:drawn',()=>window.__drawn.push(performance.now()),true);
      // Each picture's own time, taken as the event goes down; and what the line shows once the event's task
      // has run its course (a microtask asked for as the event comes back up, after the page's own writing).
      window.__times=[];window.__seen=[];
      // `words` is how many messages the line had sent when the picture's event began; `after`, how many once it was done.
      document.addEventListener('priorbeat:drawn',e=>window.__times.push({ms:e.detail?.frame?.timeMs??null,words:window.__sent.length}),true);
      document.addEventListener('priorbeat:drawn',()=>queueMicrotask(()=>{
        const line=document.querySelector('[data-beat-line]'),{ms,words}=window.__times.at(-1);if(!line||typeof ms!=='number')return;
        window.__seen.push({ms,words,after:window.__sent.length,line:line.getAttribute('data-beat-line'),value:+line.querySelector('input[type=range]').value,head:line.querySelector('[data-follows-time=place]')?.style.left??null});
      }))});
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
      if(!row.playing.within)fail.push('after arrival, playing at '+row.playing.speed+'x: the page is not at the last drawn picture\'s time: '+JSON.stringify(row.playing.rows.filter(r=>!r.equal)));
      // 3. Pause: both stand still.
      await page.getByRole('button',{name:'Pause wave'}).tap();await page.waitForTimeout(200);
      const p1=await page.evaluate(read);await page.waitForTimeout(500);const p2=await page.evaluate(read);
      row.paused={button:p2.button,line:p2.line,position:[p1.position,p2.position],heartMs:[+p1.heartMs.toFixed(1),+p2.heartMs.toFixed(1)],apart:apart(p2.heartMs,p2.position,sceneBeat)};
      if(p2.button!=='Play wave'||p1.position!==p2.position||Math.abs(p1.heartMs-p2.heartMs)>0.05)fail.push('Pause did not hold both: '+JSON.stringify(row.paused));
      // 4. Scrub, by the keyboard on the scrubber itself: End, then Home, then twelve steps right.
      const range=page.locator('[data-beat-line] input[type=range]');await range.focus();
      // One move is one message (the lead's law of 4 December, 9:57 PM): each key that moves the
      // scrubber sends the scene one transport payload, a pause at the place the scrubber then reads.
      // By the lead's ruling of 8:15 PM MT, 5 December 2026, which replaces that of 7:13 PM:
      // after each key the scrubber reads where that key sends it, read after that key: End its max, Home
      // its min, ArrowRight more than before and at most its max, by the scrubber's own step where it gives
      // one. A miss fails and names the key. A key owes one message where it changed the value, or where
      // the line was playing before it; otherwise none (End on a scrubber already at its end).
      const scrub=async(keys,name)=>{
        const before=(await page.evaluate(read)).sent.length,misses=[];let moves=0,owed=0;
        for(const [i,k] of keys.entries()){
          const was=await range.evaluate(e=>({value:+e.value,max:+e.max,min:+e.min,step:e.hasAttribute('step')&&Number.isFinite(+e.step)?+e.step:null,playing:e.closest('[data-beat-line]').getAttribute('data-beat-line')==='playing'}));
          await page.keyboard.press(k);const now=+await range.inputValue();
          if(now!==was.value)moves++;if(now!==was.value||was.playing)owed++;
          const sends=k==='End'?'its end '+was.max:k==='Home'?'its start '+was.min:k==='ArrowRight'?(was.step===null?'more than '+was.value:String(Math.min(was.max,was.value+was.step)))+', more than before and at most '+was.max:null;
          const miss=k==='End'?now!==was.max:k==='Home'?now!==was.min:k==='ArrowRight'?!(now>was.value&&now<=was.max&&(was.step===null||now===Math.min(was.max,was.value+was.step))):false;
          if(miss)misses.push('in a scrub to '+name+' key '+(i+1)+' of '+keys.length+' ('+k+') left the scrubber at '+now+' from '+was.value+'; it sends it to '+sends);
        }
        await page.waitForTimeout(250);const s=await page.evaluate(read),messages=s.sent.slice(before);
        return {to:name,position:s.position,heartMs:+s.heartMs.toFixed(1),apart:apart(s.heartMs,s.position,sceneBeat),line:s.line,keys:keys.length,moves,owed,misses,messages};
      };
      const placed=s=>fail.push(...s.misses);
      row.scrub=[await scrub(['End'],'the end'),await scrub(['Home'],'the start'),await scrub(Array(12).fill('ArrowRight'),'twelve steps')];
      // The beat's end and its start are one place in the beat.
      for(const s of row.scrub)if(s.apart>2||s.line!=='paused')fail.push('after a scrub to '+s.to+' the heart is '+s.apart+' ms from the page: '+JSON.stringify(s));
      const oneEach=s=>s.messages.length===s.owed&&s.messages.every(d=>d&&d.transport==='pause'&&Object.keys(d).sort().join(',')==='positionMs,speed,transport')&&(!s.messages.length||s.messages.at(-1).positionMs===s.position);
      for(const s of row.scrub){placed(s);if(!oneEach(s))fail.push('a scrub to '+s.to+' ('+s.keys+' keys, '+s.moves+' moves, '+s.owed+' messages owed) sent '+s.messages.length+' messages: '+JSON.stringify(s.messages))}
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
        if(!both.within)fail.push('playing at '+speed+'x: the page is not at the last drawn picture\'s time: '+JSON.stringify(both.rows.filter(r=>!r.equal)));
        if(rec.apartAfterPause>2)fail.push('after playing at '+speed+'x and pausing the heart is '+rec.apartAfterPause+' ms from the page');
      }
      // The same while the line plays: one key stops it and places it with one message, whether or not it changed the value.
      await page.getByRole('button',{name:'Play wave'}).tap();await page.waitForTimeout(300);await range.focus();
      row.scrubWhilePlaying=await scrub(['Home'],'the start while playing');
      {const s=row.scrubWhilePlaying;
        if(s.apart>2||s.line!=='paused')fail.push('after a scrub to '+s.to+' the heart is '+s.apart+' ms from the page: '+JSON.stringify(s));
        placed(s);if(!oneEach(s))fail.push('a scrub to '+s.to+' ('+s.keys+' keys, '+s.moves+' moves, '+s.owed+' messages owed) sent '+s.messages.length+' messages: '+JSON.stringify(s.messages))}
      // 6. The press and the playhead (the lead's order of 5 December, 10:08 AM MT, and ruling of 10:13 AM). The thumb's
      // width is read from the page, the property --beat-thumb on the line. The input must stand one thumb wider than
      // the scale, half at each end; a press at each end, each quarter and the middle of the scale must bring the
      // playhead to within 1 px of the press; and the thumb must be that width in fact, within 1 px, worked from how
      // far the value moves for each px across seven presses inside the scale (the three above and four between them:
      // the value is whole milliseconds, and two presses alone read the width no nearer than a pixel or two).
      // The line stands paused at the start here, so no press lands on the thumb.
      const scale=await page.evaluate(()=>{
        const line=document.querySelector('[data-beat-line]'),input=line.querySelector('input[type=range]'),axis=input.parentElement,b=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]};
        return {thumb:getComputedStyle(line).getPropertyValue('--beat-thumb').trim(),axis:b(axis),input:b(input),max:+input.max,pageWidth:document.documentElement.scrollWidth,window:innerWidth};
      });
      const thumbPx=/^\d+(\.\d+)?px$/.test(scale.thumb)?parseFloat(scale.thumb):null,[axisLeft,axisTop,axisRight,axisBottom]=scale.axis,scaleWidth=axisRight-axisLeft;
      const presses=[];
      for(const share of [1,0.25,0.75,0.5,0,0.9,0.1,0.6,0.4]){
        const x=axisLeft+scaleWidth*share;await page.touchscreen.tap(x,(axisTop+axisBottom)/2);await page.waitForTimeout(120);
        presses.push({share,pressX:+x.toFixed(2),...await page.evaluate(()=>{const line=document.querySelector('[data-beat-line]'),h=line.querySelector('[data-follows-time=place]').getBoundingClientRect();return {value:+line.querySelector('input[type=range]').value,headX:+((h.left+h.right)/2).toFixed(2),line:line.getAttribute('data-beat-line')}})});
      }
      for(const q of presses)q.apartPx=+Math.abs(q.headX-q.pressX).toFixed(2);
      // The value moves (max / the thumb's run) for each px, and the run is the input less the thumb. The slope is the
      // least-squares line through the presses inside the scale.
      const inside=presses.filter(q=>q.share>0&&q.share<1),mx=inside.reduce((n,q)=>n+q.pressX,0)/inside.length,mv=inside.reduce((n,q)=>n+q.value,0)/inside.length;
      const slope=inside.reduce((n,q)=>n+(q.pressX-mx)*(q.value-mv),0)/inside.reduce((n,q)=>n+(q.pressX-mx)**2,0);
      const thumbInFact=slope>0?+((scale.input[2]-scale.input[0])-scale.max/slope).toFixed(2):null;
      row.press={property:scale.thumb,thumbPx,thumbInFactPx:thumbInFact,axis:scale.axis.map(n=>+n.toFixed(2)),input:scale.input.map(n=>+n.toFixed(2)),presses,pageWidth:scale.pageWidth,window:scale.window};
      if(thumbPx===null)fail.push('the line carries no --beat-thumb in px: '+JSON.stringify(scale.thumb));
      else{
        if(Math.abs(scale.input[0]-(axisLeft-thumbPx/2))>0.5||Math.abs(scale.input[2]-(axisRight+thumbPx/2))>0.5)fail.push('the input is not one thumb ('+thumbPx+' px) wider than the scale, half at each end: scale '+JSON.stringify(row.press.axis)+' input '+JSON.stringify(row.press.input));
        if(thumbInFact===null||Math.abs(thumbInFact-thumbPx)>1)fail.push('the thumb is '+thumbInFact+' px wide in fact, the property says '+thumbPx);
      }
      for(const q of presses)if(!(q.apartPx<=1)||q.line!=='paused')fail.push('a press at '+q.share+' of the scale (x '+q.pressX+') left the playhead at x '+q.headX+', '+q.apartPx+' px away, the line '+q.line);
      if(scale.pageWidth>scale.window)fail.push('the page is '+scale.pageWidth+' px wide in a window of '+scale.window);
      const end=await page.evaluate(read);row.sent=end.sent;row.frozen=end.frozen;delete row.arrival.drawn;delete row.arrival.sent;delete row.arrival.seen;
      // Every picture drawn while the line played, from the load to here.
      row.pictures=pictures(end.seen,sceneBeat);
      if(!row.pictures.whilePlaying)fail.push('no picture was read while the line played');
      if(row.pictures.older>1)fail.push(row.pictures.older+' pictures were drawn before the line\'s last word; one at most is looked for, the first of a load');
      if(row.pictures.notEqual)fail.push(row.pictures.notEqual+' of '+row.pictures.whilePlaying+' pictures drawn while the line played were not at the line\'s place: '+JSON.stringify(row.pictures.first));
      // Only the four payloads of src/app/FLOW.md line 10.
      const shape=d=>Object.keys(d).sort().join(',');
      const strange=end.sent.filter(d=>!['enabled,layer','positionMs,speed,transport','positionMs','speed'].includes(shape(d)));
      if(strange.length)fail.push('payloads outside the four: '+JSON.stringify(strange));
      row.errors=errors;if(errors.length)fail.push('page errors: '+errors.join(' | '));
      row.failures=fail;receipt.rows.push(row);fail.forEach(f=>receipt.failures.push(size+' '+code+': '+f));
      console.log(size,code,'arrival: heart beating, read at',a.heartMs,'ms, frame held',a.frozen,'; heart box (the '+(a.envelope?'envelope of the whole beat':'outline at that frame')+')',JSON.stringify(heartBox),'control',JSON.stringify(a.buttonBox),'doc',a.documentHeight+'/'+height,'line',a.line,'control reads',JSON.stringify(a.button),'first event',JSON.stringify(first));
      const say=l=>l.rows.map(s=>s.position+'/'+s.heartMs).join(' ')+' | '+(l.within?'EQUAL to the last drawn picture at every reading':'NOT EQUAL')+' (playhead '+l.rows.map(s=>s.headMs).join(' ')+'; most apart '+l.mostApartMs+' ms by rounding; longest gap '+l.longestGapMs+' ms, '+l.drawnEvents+' drawn events; the old limit was '+l.limitMs+' ms)';
      console.log('  playing after arrival at '+row.playing.speed+'x (page position/heart ms):',say(row.playing));
      console.log('  paused:',JSON.stringify(row.paused));
      console.log('  scrub:',[...row.scrub,row.scrubWhilePlaying].map(s=>s.to+': page '+s.position+' heart '+s.heartMs+' apart '+s.apart+', '+s.keys+' keys '+s.moves+' moves '+s.messages.length+' messages').join(' | '));
      for(const s of row.speeds)console.log('  '+s.speed+'x over '+s.realMs+' ms: heart moved '+s.heartMovedMs+' ms (rate '+s.heartRate+' of the clock);',say(s.look),'| after pause apart',s.apartAfterPause);
      console.log('  press: --beat-thumb '+row.press.property+', in fact '+row.press.thumbInFactPx+' px; scale '+JSON.stringify(row.press.axis.filter((_,i)=>i%2===0))+' input '+JSON.stringify(row.press.input.filter((_,i)=>i%2===0))+'; share of the scale -> press x, value, playhead x, apart: '+row.press.presses.slice().sort((a,b)=>a.share-b.share).map(q=>q.share+' -> '+q.pressX+', '+q.value+', '+q.headX+', '+q.apartPx).join(' | ')+'; page '+row.press.pageWidth+' wide in '+row.press.window);
      console.log('  every picture: '+row.pictures.drawn+' drawn, '+row.pictures.whilePlaying+' while the line played, '+row.pictures.notEqual+' not at the line\'s place; '+row.pictures.older+' drawn before the line\'s last word and not taken '+JSON.stringify(row.pictures.olderRows.map(s=>[s.ms,s.value])));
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
