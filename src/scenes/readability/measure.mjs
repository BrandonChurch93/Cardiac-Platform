// Run from repo root with Vite serving this source. Files stay outside public git.
import {chromium} from "playwright-core";
import sharp from "sharp";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {join,resolve} from "node:path";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {tmpdir} from "node:os";
import assert from "node:assert/strict";

const cfg=JSON.parse(readFileSync("config/showcase.json"));
const out=resolve(process.argv[2]||join(tmpdir(),"cardiac-type-measure"));mkdirSync(out,{recursive:true});
const url=process.env.READ_LAB_URL||"http://127.0.0.1:4210/src/scenes/readability/index.html";
const args=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-networking"];
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||"/opt/pplx-chromium/chrome",args,headless:true});
const data={class:"MEASURED",scope:"One local headless Chromium / ANGLE SwiftShader / DPR 1; synthetic tilt and sampled raster OCR. No person timed, no hardware or mobile browser tested.",
  commit:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),browser:browser.version(),
  ocr:execFileSync("tesseract",["--version"],{encoding:"utf8"}).split("\n")[0],tests:[],keyboard:[],live:[],network:{external:[],failed:[],fallback:[]},errors:[]};
const sha=b=>createHash("sha256").update(b).digest("hex");
// Keep punctuation and digits strict, ignore spacing and case; do not normalize x to ×.
const normalized=s=>s.toLowerCase().replace(/\s/g,"");
const round=n=>+n.toFixed(3);
function pixelBox(r,W,H,pad=0){
  const left=Math.max(0,Math.floor(r.x)-pad),top=Math.max(0,Math.floor(r.y)-pad);
  return {left,top,width:Math.max(1,Math.min(W,Math.ceil(r.x+r.w)+pad)-left),
    height:Math.max(1,Math.min(H,Math.ceil(r.y+r.h)+pad)-top)};
}
async function analyze(png,f){
  const {data:raw,info:{width:W,height:H}}=await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true});
  const ink=(x,y)=>{const j=(y*W+x)*3;return raw[j]*.2126+raw[j+1]*.7152+raw[j+2]*.0722};
  const caps=[];
  for(const [i,c] of f.cells.entries()){
    if(/^[A-Z]/.test(c.text)){
      const g=pixelBox(c.first,W,H);const rows=[];
      for(let y=g.top;y<g.top+g.height;y++){
        let hits=0;for(let x=g.left;x<g.left+g.width;x++){if(ink(x,y)>=112)hits++;}
        // A 1px vertical stem is still actual ink. Requiring two samples on
        // each scanline undercounts thin stems (notably T) as only its crossbar.
        if(hits>=1)rows.push(y);
      }
      caps.push({text:c.text,height:rows.length?rows.at(-1)-rows[0]+1:0});
    }
  }
  const xx=f.panel.corners.map(p=>p.x),yy=f.panel.corners.map(p=>p.y);
  const cropBox=pixelBox({x:Math.min(...xx),y:Math.min(...yy),w:Math.max(...xx)-Math.min(...xx),h:Math.max(...yy)-Math.min(...yy)},W,H,3);
  // The actual read stimulus: untouched native screenshot crop, including dark
  // glass, separators, type, button, turn and surrounding rim. No scale,
  // de-skew, contrast enhancement, dictionary hints or ground-truth glyph pixels.
  const crop=await sharp(png).extract(cropBox).png().toBuffer();
  const tsv=execFileSync("tesseract",["stdin","stdout","-l","eng","--psm","6","tsv"],{input:crop,encoding:"utf8",stdio:["pipe","pipe","ignore"],env:{...process.env,OMP_THREAD_LIMIT:"1"}});
  const texts=f.cells.map(()=>"");
  const unmatched=[];
  for(const row of tsv.trim().split("\n").slice(1)){
    const a=row.split("\t");if(a[0]!=="5")continue;
    const x=cropBox.left+(+a[6])+(+a[8])/2,y=cropBox.top+(+a[7])+(+a[9])/2;
    const i=f.cells.findIndex(c=>x>=c.x-3&&x<=c.x+c.w+3&&y>=c.y-3&&y<=c.y+c.h+3);
    if(i>=0)texts[i]+=(texts[i]?" ":"")+a[11];else unmatched.push(a[11]);
  }
  const errors=texts.flatMap((observed,i)=>normalized(observed)===normalized(f.cells[i].text)?[]:[{expected:f.cells[i].text,observed}]);
  // Second diagnostic, not a replacement for the complete-panel read: can
  // Tesseract recognize a cell if told where one line is? Identical source
  // pixels; cropping only, no enhancement and no ground-truth recognition hints.
  const targetedErrors=[];
  for(const c of f.cells){
    const b=pixelBox(c,W,H,1),buf=await sharp(png).extract(b).png().toBuffer();
    const observed=execFileSync("tesseract",["stdin","stdout","-l","eng","--psm","7"],{input:buf,encoding:"utf8",stdio:["pipe","pipe","ignore"],env:{...process.env,OMP_THREAD_LIMIT:"1"}}).trim();
    if(normalized(observed)!==normalized(c.text))targetedErrors.push({expected:c.text,observed});
  }
  return {ocr:{matched:texts.length-errors.length,total:texts.length,errors,unmatched},
    targeted:{matched:f.cells.length-targetedErrors.length,total:f.cells.length,errors:targetedErrors},
    crop,cropBox,caps,minCap:Math.min(...caps.map(c=>c.height))};
}
try{
  for(const [name,viewport] of Object.entries(cfg.layout.sizes)){
    if(process.env.READ_ONLY&&process.env.READ_ONLY!==name)continue;
    const ctx=await browser.newContext({viewport,deviceScaleFactor:1});
    await ctx.route("**/*",route=>{
      const u=new URL(route.request().url());
      if(!["blob:","data:"].includes(u.protocol)&&u.origin!==new URL(url).origin){data.network.external.push(u.href);return route.abort();}
      if(u.pathname.includes("unused-fallback"))data.network.fallback.push(u.pathname);
      return route.continue();
    });
    const page=await ctx.newPage();page.on("pageerror",err=>data.errors.push(String(err)));
    page.on("response",r=>{if(r.status()>=400)data.network.failed.push([r.status(),r.url()])});
    await page.goto(url);await page.waitForFunction(()=>window.readability);await page.evaluate(()=>window.readability.ready);
    for(const mode of ["DOM","SDF"]){
      await page.evaluate(m=>window.readability.setPainter(m),mode);
      // Start on body; Tab drives actual ordered controls. Enter toggles the semantic chip.
      await page.evaluate(()=>document.activeElement?.blur());await page.keyboard.press("Control+Home");
      await page.locator("#painter").focus();const ids=["painter"];
      await page.keyboard.press("Enter");assert.notEqual(await page.evaluate(()=>window.readability.facts().painter),mode);
      await page.keyboard.press("Space");assert.equal(await page.evaluate(()=>window.readability.facts().painter),mode);
      for(let n=0;n<3;n++){
        await page.keyboard.press("Tab");const id=await page.evaluate(()=>document.activeElement.id);ids.push(id);
        if(id==="play"){await page.keyboard.press("Enter");assert(await page.evaluate(()=>window.readability.facts().playing));await page.keyboard.press("Space");assert(!(await page.evaluate(()=>window.readability.facts().playing)));}
        if(id==="reset"){await page.keyboard.press("Enter");assert.equal(await page.evaluate(()=>window.readability.facts().time),0);await page.evaluate(m=>window.readability.setPainter(m),mode);}
      }
      assert.deepEqual(ids,["painter","play","reset","demo"]);await page.keyboard.press("Enter");
      const opened=await page.locator("dialog").isVisible();
      await page.keyboard.press("Escape");const restored=await page.evaluate(()=>document.activeElement.id==="demo");
      assert(opened&&restored);data.keyboard.push({name,mode,ids,togglePainter:true,playPause:true,reset:true,opened,escapeRestored:restored});
      await page.evaluate(()=>document.activeElement.blur());
      const visible=await page.evaluate(()=>({
        native:getComputedStyle(document.querySelector(".glyph")).opacity!=="0",
        scene:getComputedStyle(document.querySelector("canvas")).display!=="none"
      }));
      assert.deepEqual(visible,{native:mode==="DOM",scene:mode==="SDF"},"painter isolation");
      const poses=[["rest",0,false]];
      if(viewport.width>=cfg.layout.breakpoints.medium)poses.push(["half-sweep",800,false],["max-turn",1600,false]);
      if(name==="phone")poses.push(["stress-half",800,true],["stress-max",1600,true]);
      for(const [pose,t,stress] of poses){
        const f=await page.evaluate(([t,s])=>{window.readability.seek(t,s);return window.readability.facts()},[t,stress]);
        const png=await page.screenshot(),res=await analyze(png,f);const file=[name,mode,pose].join("-")+".png";
        writeFileSync(join(out,file),png);writeFileSync(join(out,file.replace(".png","-crop.png")),res.crop);const [lo,hi]=cfg.layout.panel.farEdgeRatio;
        const turnInRange=f.phoneFlat?Math.abs(f.farEdgeRatio-1)<1e-6:(f.farEdgeRatio>=lo-1e-6&&f.farEdgeRatio<=hi+1e-6);
        const r={name,mode,pose,viewport,sha256:sha(png),yaw:round(f.yawDeg),ratio:round(f.farEdgeRatio),slant:round(f.slantDeg),
          timeMs:t,crop:res.cropBox,cropSha256:sha(res.crop),inTurnRange:turnInRange,withinSlant:Math.abs(f.slantDeg)<=cfg.layout.text.maxSlantDeg,requiredCap:f.minCapPx,
          cornerErrorPx:round(f.painterCornerErrorPx),panelInsideStage:f.panelInsideStage,panelEdgeDeg:round(f.panelEdgeSlantDeg),
          minCap:res.minCap,demoCap:res.caps.find(x=>x.text==="Demo data").height,capPass:res.minCap>=f.minCapPx,
          sdfGlyphCount:f.cells.reduce((n,x)=>n+x.sdfGlyphs,0),ocr:res.ocr,targeted:res.targeted,capDetails:res.caps};
        data.tests.push(r);data.gpu=f.gpu;
        console.log(name,mode,pose,"cap",r.minCap,"/",r.requiredCap,"read",r.ocr.matched,"/",r.ocr.total,JSON.stringify(r.ocr.errors));
      }
      if(name==="wide"||name==="phone"){
        const live=await page.evaluate(async stress=>{
          const a=window.readability;a.seek(0,stress);a.play();const records=[];
          await new Promise(ok=>{function tick(){const f=a.facts();records.push([f.time,f.yawDeg]);if(f.time>=800){a.stop();ok()}else requestAnimationFrame(tick)}requestAnimationFrame(tick)});
          return {f:a.facts(),frames:records.length,yawDelta:records.at(-1)[1]-records[0][1]};
        },name==="phone");
        const png=await page.screenshot(),res=await analyze(png,live.f);writeFileSync(join(out,`${name}-${mode}-live.png`),png);
        writeFileSync(join(out,`${name}-${mode}-live-crop.png`),res.crop);
        data.live.push({name,mode,frames:live.frames,yawDelta:round(live.yawDelta),timeMs:round(live.f.time),sha256:sha(png),minCap:res.minCap,ocr:res.ocr,targeted:res.targeted});
      }
    }
    await ctx.close();
  }
}finally{await browser.close();writeFileSync(join(out,"result.json"),JSON.stringify(data,null,2)+"\n");}
