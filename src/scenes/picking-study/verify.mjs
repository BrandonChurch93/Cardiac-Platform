// Local, single-Chromium diagnostic. All artifacts stay in the supplied private directory.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {resolve,join} from "node:path";
import {createHash} from "node:crypto";
import {chromium} from "playwright-core";
const root=resolve(process.argv[2]||"/tmp/cardiac-pick-study"),url=process.env.PICK_STUDY_URL||"http://127.0.0.1:4215/src/scenes/picking-study/index.html";
if(!["127.0.0.1","localhost","[::1]"].includes(new URL(url).hostname))throw Error("Local diagnostic only");
mkdirSync(root,{recursive:true});
const cfg=JSON.parse(readFileSync("config/showcase.json"));
const sha=b=>createHash("sha256").update(b).digest("hex");
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const data={scope:"Trusted Chromium mouse input; actual atlas tissue render and simultaneous GPU ID/float position attachments; CPU nearest deformed triangles. One Cloud SwiftShader browser. No product screen, geodesic length, anatomical inference, human/device or clinical validation.",
  commit:execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim(),glbSha256:sha(readFileSync("src/world/heart/cardiac-atlas.glb")),
  results:[],errors:[],external:[],passed:false};
const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME||"/opt/pplx-chromium/chrome",headless:true,
  args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
data.browser=browser.version();
try{
  for(const [layout,viewport,dpr] of [["wide",{width:960,height:850},1],["small",{width:390,height:844},2]]){
    const ctx=await browser.newContext({viewport,deviceScaleFactor:dpr}),page=await ctx.newPage();
    await ctx.route("**/*",route=>{const u=new URL(route.request().url());if(["data:","blob:"].includes(u.protocol)||u.origin===new URL(url).origin)return route.continue();
      data.external.push(u.href);return route.abort()});
    page.on("pageerror",e=>data.errors.push(String(e)));
    page.on("console",m=>{if(m.type()==="error")data.errors.push(m.text())});
    await page.goto(url);await page.waitForFunction(()=>window.pickingStudy);
    const info=await page.evaluate(()=>window.pickingStudy.info());assert.equal(info.pin.glbSha256,data.glbSha256);
    assert.deepEqual(info.sites.filter(s=>s.ok).map(s=>s.id),[14,15,18,19,22,23]);assert.equal(info.sites.filter(s=>!s.ok).length,20);
    const r={layout,viewport,dpr,info,attempts:[],images:[]};data.results.push(r);
    async function pose(frame,orbit){return page.evaluate(([f,v])=>window.pickingStudy.pose(f,v),[frame,orbit])}
    async function click(label,x,y,triangleCount=149500){
      await page.mouse.click(x,y);
      const hit=await page.evaluate(()=>window.pickingStudy.last());
      assert(hit,"No pointerdown result");assert.equal(hit.trusted,true);assert.equal(hit.pointerType,"mouse");
      assert.equal(hit.gpuCpuAgree,true,"GPU face and independent exhaustive CPU nearest disagree");
      assert.equal(hit.cpu.triangles,triangleCount);if(hit.gpu)assert(hit.gpuMirrorLocalMm<cfg.checks.beatMirrorMm,"GPU position disagrees with mirror");
      const o={label,hit};r.attempts.push(o);return o;
    }
    async function shot(label){
      const file=layout+"-"+label+".png";const png=await page.screenshot({path:join(root,file)});
      r.images.push({file,sha256:sha(png)});
    }
    async function hitKnown(label,frame,orbit,id){
      const state=await pose(frame,orbit),p=await page.evaluate(id=>window.pickingStudy.site(id),id);assert(p.ok);
      const o=await click(label,p.screen.x,p.screen.y);o.expected=p;o.signals=state.signals;o.actualUvErrorMm=dist(o.hit.chart?.uv??[1e9,1e9],p.uv);
      o.actualDeformedWorldErrorMm=dist(o.hit.visibleWorld??[1e9,1e9,1e9],p.world);
      assert.equal(o.hit.status,"accepted");assert(o.actualUvErrorMm<.5,"Input sample misses known site by >=0.5 synthetic chart mm");
      assert(o.hit.roundTrip.localMm<1e-5&&o.hit.roundTrip.inverseUvMm<1e-5&&o.hit.roundTrip.targetPixelPx<1e-5);
      return o;
    }
    // The source is not inferred from the click. It is an independently indexed
    // registered site projected into the current frame to specify the test input.
    const first=await hitKnown("known-site-14",0,0,14);
    if(layout==="wide")await shot("site-14");
    const before=await page.evaluate(()=>window.pickingStudy.projectSaved());
    await pose(6,20);
    const tracked=await page.evaluate(()=>window.pickingStudy.projectSaved());
    assert.deepEqual(tracked.uv,before.uv);assert.equal(tracked.face,before.face);assert.deepEqual(tracked.bary,before.bary);
    const re=await click("same-saved-anchor-after-beat-and-orbit",tracked.screen.x,tracked.screen.y);
    re.savedBefore=before;re.savedAfter=tracked;re.worldMovementMm=dist(before.world,tracked.world);re.reclickUvErrorMm=dist(re.hit.chart.uv,tracked.uv);
    assert(re.worldMovementMm>1&&re.reclickUvErrorMm<.5);
    await hitKnown("known-site-19",6,20,19);
    if(layout==="wide")await shot("site-19");
    if(layout==="wide")await hitKnown("known-site-22",8,32,22);
    // Stronger occlusion case: a front-facing previously accepted exterior is
    // physically covered by an actual optional native atlas mesh. Same pixel,
    // same camera, same phase. No invented occluding geometry.
    await pose(6,20);
    const branch=await page.evaluate(()=>window.pickingStudy.findBranchStimulus());
    assert(branch,"No real branch/registered exterior overlap found");assert.deepEqual(branch.pixel,[214,319]);
    const under=await click("front-facing-registered-surface-with-branch-off",branch.x,branch.y);
    under.stimulus=branch;assert.equal(under.hit.status,"accepted");assert.equal(under.hit.gpu.face,branch.expectedFace);
    const expanded=await page.evaluate(()=>window.pickingStudy.vessels(true));
    const all=expanded.visible.reduce((sum,m)=>sum+m.triangles,0);assert(all>149500);
    const over=await click("same-pixel-with-real-branch-covering",branch.x,branch.y,all);
    over.depthGapMm=under.hit.hitDistanceMm-over.hit.hitDistanceMm;over.hiddenFace=under.hit.gpu.face;over.branchVisibleTriangles=all;
    assert.equal(over.hit.status,"visible-unregistered-mesh");assert.equal(over.hit.chart,null);assert(over.depthGapMm>.05);
    assert.deepEqual(under.hit.pixel,over.hit.pixel);assert.deepEqual(under.hit.client,over.hit.client);
    if(layout==="wide")await shot("real-branch-over-mapped-face");
    await page.evaluate(()=>window.pickingStudy.vessels(false));
    // The untouched default outer sheet itself occludes this formerly visible
    // site from a reverse view. The check tests the far triangle on the SAME ray.
    await pose(10,180);const p=await page.evaluate(()=>window.pickingStudy.site(14));
    const oc=await click("near-sheet-occludes-known-site-14",p.screen.x,p.screen.y);oc.expectedHidden=p;
    oc.sameRayDepth=await page.evaluate(()=>window.pickingStudy.targetDepth(14));
    assert.equal(oc.hit.status,"visible-chart-rejected");assert.equal(oc.hit.chart,null);assert.notEqual(oc.hit.gpu.face,p.face);
    assert(oc.sameRayDepth.ok&&oc.sameRayDepth.depthGapMm>1,"Need actual same-ray covered target, not closest vertex");
    if(layout==="wide")await shot("occluded");
    const rect=await page.locator("canvas").boundingBox();assert(rect);
    const solid=await click("solid-visible-unmapped",rect.x+rect.width*.5,rect.y+rect.height*.5);
    assert.equal(solid.hit.status,"visible-chart-rejected");assert(solid.hit.engineReason);assert.equal(solid.hit.chart,null);
    const bg=await click("background",rect.x+5,rect.y+5);assert.equal(bg.hit.status,"background");assert.equal(bg.hit.gpu,null);assert.equal(bg.hit.cpu.best,null);assert.equal(bg.hit.chart,null);
    // Revisit the first exact input after other phases and a reversed camera.
    const replay=await hitKnown("reseek-site-14",0,0,14);
    assert.deepEqual(replay.hit.chart,first.hit.chart);assert.deepEqual(replay.hit.gpu,first.hit.gpu);
    await ctx.close();console.log(layout,r.attempts.map(a=>[a.label,a.hit.status,a.hit.gpu?.face,a.hit.engineReason,a.actualUvErrorMm,a.sameRayDepth?.depthGapMm]));
  }
  assert.deepEqual(data.errors,[]);assert.deepEqual(data.external,[]);data.passed=true;
}finally{await browser.close();writeFileSync(join(root,"result.json"),JSON.stringify(data,null,2)+"\n");}
