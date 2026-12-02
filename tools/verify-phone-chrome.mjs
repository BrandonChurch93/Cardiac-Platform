// Recheck the two reported faults from original native PNGs, not from a pass flag.
// No network, page visit, screenshot or renderer; requires the private originals.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import sharp from 'sharp';
import {staticFingerprint} from './static-fingerprint.mjs';

const root=process.argv[2]??'out/work/phone-chrome/originals',sha=buf=>createHash('sha256').update(buf).digest('hex');
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const pins=read('kit/evidence/phone-chrome.json'),paths=read('src/engine/wall.json').planPaths.v2,keys=['Start u','Start v','End u','End v'];
const sides=[];
assert.equal(staticFingerprint(),pins.after.bundleSha256,'Rebuild or rerun targeted evidence on this changed bundle');
assert.equal(execFileSync('git',['diff','--name-only',pins.after.product,'--','src/app','src/ui','src/copy','src/site','src/world/heart/*.ts','src/world/heart/*.field'],{encoding:'utf8'}),'','Product input changed since native witness');
assert.equal(sha(readFileSync('src/scenes/route-audit/phone-chrome-witness.mjs')),pins.after.harnessSha256);
const pixels=(a,b)=>{assert.equal(a.length,b.length);let n=0;for(let i=0;i<a.length;i+=3)n+=+(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]);return n;};
let images=0,comparisons=0,taps=0;
for(const side of ['before','after']){
  const pin=pins[side],changed=side==='after',dir=join(root,pin.directory),file=join(dir,'audit.json');
  assert.equal(sha(readFileSync(file)),pin.rawSha256);const report=read(file);sides.push(report);
  assert(report.measured);assert.equal(report.passed,changed);assert.equal(report.rev,pin.product);
  assert.equal(report.bundleSha256,pin.bundleSha256);assert.equal(report.harnessSha256,pin.harnessSha256);
  assert.deepEqual(report.runs.map(r=>[r.size,r.viewport.width,r.viewport.height]),[['phone',390,844],['short',375,667]]);
  for(const row of report.runs){
    const box=row.chart,files=new Map();assert.equal(box.route,'PL-2');assert.equal(box.dockScrollportOverlapPx2,0);
    assert.deepEqual(row.insets,{top:20,bottom:34});assert.deepEqual(row.errors,[]);assert(row.demoControlOpened&&row.guideExited);
    assert.equal(row.faults.length,changed?0:4);assert.deepEqual(Object.keys(box.fields),keys);
    for(const pic of row.pics){
      assert.match(pic.label,/^[a-zA-Z0-9-]+$/);assert(!files.has(pic.label));
      const path=join(dir,row.size,pic.label+'.png'),buf=readFileSync(path);assert.equal(sha(buf),pic.sha256);
      const meta=await sharp(buf).metadata();assert.deepEqual([meta.width,meta.height],[row.viewport.width,row.viewport.height]);
      files.set(pic.label,buf);images++;
    }
    assert.equal(files.size,changed?12:11);
    assert.deepEqual(box.strokes.map(s=>s.points.map(p=>[p.u,p.v])),paths);
    for(const s of box.strokes){assert.equal(s.coverage.length,21);assert(s.coverage.every(p=>p.safe&&p.chartHit&&!p.dockHit));}
    for(const k of keys){
      const {label,input}=box.fields[k];assert.equal(input.clear,changed);
      if(changed){
        assert(label.clear&&input.b.b<=box.scBox.b&&box.scBox.b<=box.dock.t);assert.equal(input.samples.length,9);assert(input.samples.every(p=>p.hitOwner&&!p.hitDock));
      }else if(k.startsWith('Start')){
        assert.equal(input.samples.length,9);assert(input.samples.every(p=>p.hitDock&&!p.hitOwner));
      }
    }
    if(changed){
      assert.deepEqual(row.edits.map(e=>e.k),keys);assert.deepEqual(row.edits.map(e=>e.value),['12','13','14','15']);
      for(const e of row.edits){assert(e.focused&&e.value===e.expected);assert.equal(e.before,box.scroll);assert.equal(e.after,box.scroll);taps++;}
      assert.deepEqual(row.stepControls.before,['Pause','×']);assert.deepEqual(row.stepControls.after,['Resume','×']);
    }
    assert.deepEqual(Object.keys(row.rasters).sort(),['guide','handoff','plan']);
    for(const [surface,{A,B,measurement:m}] of Object.entries(row.rasters)){
      assert.deepEqual(A.header,B.header);assert.deepEqual(A.chip,B.chip);assert(A.chipHit&&B.chipHit);assert.equal(A.text,B.text);
      assert.equal(Math.abs(A.scroll-B.scroll),37);assert.equal(Math.abs(B.range[1]-A.range[1]),37);
      const [left,top,width,height]=A.header;
      // Same stationary interior as the independent measurement; exclude the single border row.
      const plate=suffix=>sharp(files.get(`${surface}-header-${suffix}`)).extract({left,top,width,height:height-1}).removeAlpha().raw().toBuffer();
      const [a,b,z]=await Promise.all(['A','B','A-repeat'].map(plate));
      assert.equal(pixels(a,z),0);assert.equal(m.repeatPixels,0);assert.equal(pixels(a,b),m.changedPixels);
      assert(m.ink>=16&&m.background>=16);assert.equal(m.leaks,!changed);
      if(changed){assert.equal(m.changedPixels,0);assert.equal(m.maxDelta,0);}
      else {assert(m.changedPixels>0&&m.excessGlyphContrast>1);}
      comparisons++;
    }
  }
}
assert.deepEqual(sides[0].runs.map(r=>r.chart.scroll),sides[1].runs.map(r=>r.chart.scroll));
console.log(`Verified ${images} untreated native PNGs, ${comparisons} matched header sequences and ${taps} unchanged-scroll touch edits. Before: eight failed conditions. After: eight passed, limited to two emulated phones. No new render.`);
