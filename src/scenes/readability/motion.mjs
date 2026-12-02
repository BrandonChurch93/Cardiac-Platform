// Optional production smoke + continuous A/B evidence. No output in public git.
// Run a built fixture on localhost, then:
// READ_LAB_URL=http://127.0.0.1:4211/ node src/scenes/readability/motion.mjs /tmp/type-motion
import {chromium} from "playwright-core";
import sharp from "sharp";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {resolve,join} from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const root=resolve(process.argv[2]||"/tmp/type-motion");
const cfg=JSON.parse(readFileSync("config/showcase.json")),url=process.env.READ_LAB_URL||"http://127.0.0.1:4210/src/scenes/readability/index.html";
mkdirSync(root,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||"/opt/pplx-chromium/chrome",headless:true,
  args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const evidence={scope:"Computed 3.2 s, 25 Hz native pixel A/B study. Cloud software Chromium, DPR 1; not film or a phone/hardware FPS claim.",
  commit:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),browser:browser.version(),viewport:cfg.layout.sizes.medium,requests:[],workers:[],blocked:[],runs:[]};
const sha=b=>createHash("sha256").update(b).digest("hex");const round=x=>+x.toFixed(4);
try{
  const ctx=await browser.newContext({viewport:evidence.viewport,deviceScaleFactor:1});
  await ctx.route("**/*",route=>{const u=new URL(route.request().url());
    if(!["blob:","data:"].includes(u.protocol)&&u.origin!==new URL(url).origin){evidence.blocked.push(u.href);return route.abort()}
    return route.continue()});
  const page=await ctx.newPage();page.on("request",r=>{if(r.url().startsWith("http"))evidence.requests.push(new URL(r.url()).pathname)});
  page.on("worker",w=>evidence.workers.push(new URL(w.url()).protocol));
  await page.goto(url);await page.waitForFunction(()=>window.readability);await page.evaluate(()=>window.readability.ready);
  await page.keyboard.press("Tab");assert.equal(await page.evaluate(()=>document.activeElement.id),"painter");
  await page.evaluate(()=>document.activeElement.blur());
  const bounds=await page.evaluate(()=>{
    const a=window.readability,ext=[];for(let t=0;t<=1600;t+=40){a.seek(t);ext.push(...a.facts().panel.corners);}
    const xs=ext.map(p=>p.x),ys=ext.map(p=>p.y);
    const x=Math.floor(Math.min(...xs))-5,y=Math.floor(Math.min(...ys))-5;
    return {x,y,width:Math.ceil((Math.max(...xs)+5-x)/2)*2,height:Math.ceil((Math.max(...ys)+5-y)/2)*2};
  });
  evidence.crop=bounds;
  for(const mode of ["DOM","SDF"]){
    const dest=join(root,mode);mkdirSync(dest,{recursive:true});await page.evaluate(m=>window.readability.setPainter(m),mode);
    const frames=[];
    for(let i=0;i<80;i++){
      const f=await page.evaluate(i=>{window.readability.seek(i*40);return window.readability.facts()},i);
      const png=await page.screenshot({clip:bounds});writeFileSync(join(dest,String(i).padStart(3,"0")+".png"),png);
      // Integrated bright ink over the leading D of Demo, normalized by the
      // local projected glyph AABB area. Not an eyesight or blur score.
      const c=f.cells.find(c=>c.text==="Demo data").first;
      const {data,info}=await sharp(png).removeAlpha().raw().toBuffer({resolveWithObject:true});
      const x0=Math.max(0,Math.floor(c.x-bounds.x)),y0=Math.max(0,Math.floor(c.y-bounds.y));
      let sum=0;for(let y=y0;y<Math.min(info.height,Math.ceil(c.y+c.h-bounds.y));y++){
        for(let x=x0;x<Math.min(info.width,Math.ceil(c.x+c.w-bounds.x));x++){
          const j=(y*info.width+x)*3,l=.2126*data[j]+.7152*data[j+1]+.0722*data[j+2];
          sum+=Math.max(0,l-65)/190;
        }
      }
      frames.push({i,t:i*40,yaw:round(f.yawDeg),demoInkPerArea:round(sum/(c.w*c.h)),sha256:sha(png)});
    }
    const ink=frames.map(x=>x.demoInkPerArea),avg=ink.reduce((a,b)=>a+b)/ink.length;
    evidence.runs.push({mode,frames:frames.length,unique:new Set(frames.map(x=>x.sha256)).size,
      minDemoInk:Math.min(...ink),maxDemoInk:Math.max(...ink),
      maxAdjacentChangePct:round(Math.max(...ink.map((x,i)=>i?Math.abs(x-ink[i-1])/avg*100:0))),
      sampleHashes:frames.filter(x=>[0,20,40,60,79].includes(x.i))});
  }
}finally{await browser.close()}
// Chromium has exited before encoding. The 25 fps lab clock is not the film clock.
const face=resolve("src/scenes/readability/font/GlassLab-Medium.ttf");
const head=(name,label)=>`[${name}:v]pad=iw:ih+38:0:38:color=0x171717,drawtext=fontfile='${face}':text='${label}':fontcolor=white:fontsize=16:x=12:y=10`;
const file=join(root,"type-lab-native-comparison.mp4");
execFileSync("ffmpeg",["-hide_banner","-loglevel","error","-y","-framerate","25","-i",join(root,"DOM","%03d.png"),
  "-framerate","25","-i",join(root,"SDF","%03d.png"),"-filter_complex",head("0","DOM  /  browser type")+"[a];"+head("1","SDF  /  3D type")+"[b];[a][b]hstack=inputs=2[out]",
  "-map","[out]","-an","-c:v","libx264","-preset","fast","-crf","15","-pix_fmt","yuv420p","-movflags","+faststart",file]);
evidence.clipSha256=sha(readFileSync(file));evidence.requests=[...new Set(evidence.requests)];
assert(!evidence.blocked.length);assert(evidence.workers.includes("blob:"));
assert(evidence.runs.every(r=>r.frames===80&&r.unique>=40&&r.minDemoInk>0));
writeFileSync(join(root,"motion-result.json"),JSON.stringify(evidence,null,2)+"\n");
console.log(JSON.stringify(evidence,null,2));
