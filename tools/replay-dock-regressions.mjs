// This profile is for one specific build, not a way to reuse an earlier green
// report. Raw paths below are normalized on private extraction; none go to Git.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync as read,readdirSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import sharp from 'sharp';
import {staticFingerprint} from './static-fingerprint.mjs';
const flags=process.argv.slice(2),[product='.',base='out/work/phase-2-evidence/phone-paint/dock-6bb95bd']=flags.filter(s=>!s.startsWith('--'));
const root=resolve(base),prod=resolve(product),json=p=>JSON.parse(read(p)),sha=b=>createHash('sha256').update(b).digest('hex');
const safeDisclosure=flags.includes('--safe-disclosure-targets'),firstCopy=flags.includes('--first-copy-targets'),atlasRing=flags.includes('--atlas-ring-targets'),successor=firstCopy||safeDisclosure||atlasRing;
assert([firstCopy,safeDisclosure,atlasRing].filter(Boolean).length<=1,'Choose exactly one product profile');
const profile=atlasRing?json('kit/evidence/phase-1-atlas-ring-inputs.json'):safeDisclosure?json('kit/evidence/phase-1-safe-disclosure-inputs.json'):null;
const rev=profile?.source??(firstCopy?'87ae0ac3ce50e75eca877d72ab8233b4231ef5c2':'6bb95bd6cd96046abea969e9e097a576d85ac525'),bundle=profile?.freshCapture.bundleSha256??(firstCopy?'4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90':'9e3221a9aee88fc5558854161ca3383f567f92bebc189ec64e09b644251e9455');
const cfg=json(join(prod,'config/showcase.json')),wall=json(join(prod,'src/engine/wall.json'));
assert.equal(staticFingerprint(join(prod,'dist')),bundle);
assert.equal(execFileSync('git',['-C',prod,'diff','--name-only',rev,'--','src/app','src/ui','src/core','src/copy','src/engine','src/site','src/world/heart','config/showcase.json'],{encoding:'utf8'}).trim(),'','Tested runtime inputs differ');
const safeName=s=>{assert.match(s,/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);return s;};
const checked=new Set();
async function image(dir,name,pin,w,h){
  const file=join(root,dir,safeName(name));assert(!checked.has(file),'Repeated input: '+file);checked.add(file);
  const b=read(file);assert.equal(sha(b),pin,file);const m=await sharp(b).metadata();assert.deepEqual([m.format,m.width,m.height],['png',w,h],file);return b;
}
function report(sub,pin,bound=true){
  const b=read(join(root,sub,'audit.json'));assert.equal(sha(b),pin,sub);const r=JSON.parse(b);
  assert.equal(r.rev,rev);if(bound)assert.equal(r.bundle??r.bundleSha256,bundle);assert(r.passed,sub);return r;
}
const chartDir=successor?'chart-legacy':'chart',headerDir=successor?'headers-legacy':'headers';
const chart=report(chartDir,profile?.protected.chart??(firstCopy?'6871234dd34f02d3f344212c30e11ef69893414846fb3a28b05cd036cfff6b52':'3427c4e6ace2dbab1e424a3696057abafaaf32db52d6a093e593040bdc976944'));
const header=report(headerDir,profile?.protected.headers??(firstCopy?'d69b5fd3bff42f4c2ce62f165abf7e185a2fd0c7d915b9fd9259e60b069fede9':'06faf2301bb5ed8ecdf74ea619cbfefebfc4d1c6d3db295cdc64ffa83fcfeeb4'));
assert.equal(chart.harness,'c9f0fb6ceff6d2b4c5ba5e4c2e1152ec25758cccacfb2e3de53a2cc2b93da6eb');
assert.equal(header.harnessSha256,sha(read('src/scenes/route-audit/phone-chrome-witness.mjs')));
assert.deepEqual(chart.runs.map(r=>[r.w,r.h]),[[375,667],[390,844]]);
const keys=['Start u','Start v','End u','End v'];
for(const row of chart.runs){
  const g=row.poses['fourth-point-natural-A'];assert.deepEqual(row.errors,[]);assert.deepEqual(row.faults,[]);
  assert.deepEqual(g.strokes,wall.planPaths.v2.map(p=>p.map(q=>q.join(',')).join(' ')));
  assert.equal(row.helperInk.map(l=>l.text).join(' '),'Tap the start and end on the chart, or enter both points above. Only this sketch changes.');
  for(const l of row.helperInk){
    assert(l.complete&&l.expected>0&&l.visible===l.expected&&l.stable===l.expected&&l.occluded===0);
    assert(l.letters.every(([,a,b])=>a>0&&a===b));assert(l.rect[3]<=g.dock.t&&l.rect[3]<=g.safe.b);
  }
  assert.deepEqual(row.hits.map(v=>v.label),[...keys,'Add line to sketch','Remove last line','Test this sketch']);
  for(const h of row.hits){assert(h.act&&h.allNineHits);if(keys.includes(h.label))assert(h.steps===0&&h.scroll===g.scroll);}
  for(const s of row.shots)await image(`${chartDir}/${row.w}`,s.name+'.png',s.sha,row.w,row.h);
}
assert.deepEqual(header.runs.map(r=>[r.size,r.viewport.width,r.viewport.height]),[['phone',390,844],['short',375,667]]);
for(const row of header.runs){
  assert.deepEqual(row.faults,[]);assert.deepEqual(row.errors,[]);assert(row.demoControlOpened&&row.guideExited);
  assert.deepEqual(row.edits.map(e=>e.k),keys);assert.deepEqual(row.edits.map(e=>e.value),['12','13','14','15']);
  assert(row.edits.every(e=>e.focused&&e.value===e.expected&&e.before===row.chart.scroll&&e.after===e.before));
  const dir=`${headerDir}/${row.size}`;
  for(const p of row.pics)await image(dir,p.label+'.png',p.sha256,row.viewport.width,row.viewport.height);
  assert.deepEqual(Object.keys(row.rasters).sort(),['guide','handoff','plan']);
  for(const [surface,{A,B,measurement:m}] of Object.entries(row.rasters)){
    assert.deepEqual(A.header,B.header);assert.deepEqual(A.chip,B.chip);assert(A.chipHit&&B.chipHit&&A.text===B.text);
    assert.equal(Math.abs(A.scroll-B.scroll),37);assert.equal(Math.abs(B.range[1]-A.range[1]),37);
    const [left,top,width,height]=A.header;
    const samples=await Promise.all(['A','B','A-repeat'].map(s=>sharp(join(root,dir,`${surface}-header-${s}.png`)).extract({left,top,width,height:height-1}).removeAlpha().raw().toBuffer()));
    assert(samples[0].equals(samples[1])&&samples[0].equals(samples[2]));
    assert(m.ink>=16&&m.background>=16&&!m.leaks&&m.changedPixels===0&&m.repeatPixels===0);
  }
}
const region=read(join(root,'region-derived.json'));assert.equal(sha(region),profile?.protected.regions??(firstCopy?'978e293796b2b40f0dd26fe6dcf6411bdd488ea9c8a34954352ba4139268a2ed':'73ed1a7f1f02782aab0c1f8fb547c6081c14de0f7d859305034a3ab2bc0572dd'));
assert.deepEqual(JSON.parse(execFileSync(process.execPath,['src/scenes/route-audit/outline-region-from-originals.mjs',join(root,'intake/audit.json')])),JSON.parse(region));
assert(JSON.parse(region).rows.every(x=>x.passed&&x.sampledPixels>60000&&x.changedPixels===0&&x.firstRgb===x.returnedRgb));
console.log(`Chart and fixed-header regression verified from ${checked.size} native files; 8 unchanged-scroll edits, six header comparisons. Both fixed inspection-region returns checked.`);
// In the original 60-PNG run a reference acquisition intervened before the
// returned photo. This second visit photographs the actual Close immediately.
const id=successor?'intake':'immediate';
const immed=report(id,profile?.protected.intake??(firstCopy?'04d0bace052064d5021d1602931fea5d03e7019a877fbba068fd7dd6c69b457c':'dc1bf5a2454259266eac806aa6fa73af8002a91ab84a638b2e2d0f210ae461d6')),measure=read(join(root,'immediate-return.json'));
assert.equal(sha(measure),profile?.protected.immediate??(firstCopy?'ab0e5573acdafb33ff08ab006cbf252e181ae5daa8ac1381dec4391e36549f7b':'c26f0915eb6e45e7307d5e52c1bb49c008224f16510a0c19b7da425c8217425f'));
const d=JSON.parse(measure),run=immed.runs[0],collision=run.notes.find(p=>p.pose==='collision-650');
assert.equal(immed.runs.length,successor?2:1);assert.deepEqual([run.w,run.h],[375,667]);assert.deepEqual(run.errors,[]);assert.deepEqual(run.faults,[]);
assert.deepEqual([collision.scroll,collision.openScroll,collision.dismissScroll],d.scroll);assert.deepEqual(d.scroll,[650,611,650]);
assert.equal(d.raw,sha(read(join(root,id,'audit.json'))));assert.equal(d.rev,rev);assert.equal(d.bundle,bundle);
assert.deepEqual(d.physicalTouch,run.hits.find(h=>h.label==='Touch Close collision 650'));
const h=d.physicalTouch;assert(h.act&&h.nativeModal&&h.allNineHits&&h.steps===0&&h.scroll===611);
assert.deepEqual(h.events.map(e=>e.type),['pointerdown','pointerup','click']);assert(h.events.every(e=>e.trusted&&e.target==='button[Close dialog]'));
for(const p of run.shots)await image(id+'/375',p.name+'.png',p.sha,375,667);
const buffers=await Promise.all(['closed','immediate-touch-close'].map(s=>sharp(join(root,id+'/375/note-collision-650-'+s+'.png')).removeAlpha().raw().toBuffer()));
let changed=0,x0=375,y0=667,x1=-1,y1=-1;
for(let y=0;y<667;y++)for(let x=0;x<375;x++){const i=3*(y*375+x);if([0,1,2].some(k=>buffers[0][i+k]!==buffers[1][i+k])){
  changed++;x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
  assert(x>=d.opener.l&&x<d.opener.r&&y>=d.opener.t&&y<d.opener.b);
}}
assert.equal(changed,480);assert.equal(changed,d.changed);assert.deepEqual({l:x0,r:x1,t:y0,b:y1},d.changedBoundsInclusive);
console.log(`${run.shots.length} short-phone originals: genuine Close restored scroll 650, with ${changed} changed pixels confined to the opener; not a byte-identical immediate return.`);
if(!successor&&!flags.includes('--targets')){
  const pins=json('kit/evidence/phase-1-dock-inputs.json');
  assert.equal(pins.revision,rev);assert.equal(pins.bundle,bundle);
  const broad=report('broad',pins.broad),fold=report('fold',pins.fold),guide=report('guide',pins.guide,false);
  for(const [r,dir] of [[broad,'broad'],[fold,'fold']]){
    assert(!r.provenance);assert.deepEqual(r.errors,[]);assert.equal(r.clean,r.rows.length);
    for(const row of r.rows){
      assert.deepEqual(row.faults,[]);await image(`${dir}/${safeName(row.size)}`,row.code+'.png',row.sha256,row.viewport.width,row.viewport.height);
      if(row.firstFold){
        const f=row.firstFold,k=cfg.cases.wren.channels[0];assert.deepEqual(f.faults,[]);assert.equal(f.scrollY,0);assert.equal(f.scale,1);
        assert.equal(f.term.text,k.name);assert.equal(f.definition.text,`${k.length.value} × ${k.width.value} ${k.width.unit}`);
        for(const field of [f.term,f.definition]){
          assert(field.fontPx>=15&&field.hitTest.points>0&&!field.hitTest.paintedCover);assert.deepEqual(field.blocked,[]);assert.deepEqual(field.clips,[]);
          assert(field.lines.length>0&&field.ink.length===field.lines.length&&field.ink.every(i=>i.complete&&i.ink>0));
          assert(field.lines.every(x=>x.left>=f.safe.left&&x.right<=f.safe.right&&x.top>=f.safe.top&&x.bottom<=f.safe.bottom));
        }
        assert(f.touch.openedModelLimits&&f.touch.swipes>0);assert.deepEqual(f.touch.faults,[]);
        assert.equal(new Set(f.touch.expected).size,10);assert.deepEqual([...f.touch.seen].sort(),[...f.touch.expected].sort());
      }
    }
  }
  const expected=Object.keys(cfg.layout.sizes).flatMap(s=>[...cfg.screens,...cfg.site.sections].map(x=>s+'/'+x.code)).sort();
  assert.deepEqual(broad.rows.map(r=>r.size+'/'+r.code).sort(),expected);assert.equal(new Set(broad.rows.map(r=>r.sha256)).size,expected.length);
  assert.equal(broad.rows.find(r=>r.size==='phone'&&r.code==='FI-4').sha256,pins.nominalFI4);
  assert.deepEqual(fold.rows.map(r=>[r.code,r.firstFold.layout]),[['FI-4',[390,844]],['FI-4',[375,667]]]);
  assert.deepEqual(fold.rows.map(r=>r.sha256),pins.focusedFI4);
  const o=guide.obs,g=cfg.guidedCase,steps=g.steps.flatMap(step=>step.screens);
  assert.deepEqual(o.routes.map(e=>e.code),steps);assert.deepEqual(o.captions,g.steps.map(step=>step.caption));assert.deepEqual(o.review,['4','3','2','1','0']);
  for(const e of o.routes)assert.equal(e.path,cfg.routes.app+cfg.screens.find(s=>s.code===e.code).address);
  assert(Math.abs(guide.activeMs/1000-g.seconds)<=g.toleranceSeconds&&guide.takeover.pausedMs>0&&Math.abs(guide.elapsedMs-guide.activeMs-guide.takeover.pausedMs)<2);
  assert.deepEqual(o.lines,wall.planPaths.v2);assert.deepEqual(o.pointers.map(p=>p.uv),o.lines.flat());assert(o.pointers.every(p=>p.code==='PL-2'&&p.trusted===false));
  assert.equal(guide.workers.length,2);for(const worker of guide.workers){assert.match(worker,/^\/assets\/worker-[\w-]+\.js$/);assert.equal(sha(read(join(prod,'dist',worker))),pins.worker);}
  assert.equal(o.results['PL-1'].selection,'none');assert.equal(o.results['PL-3'].selection,'sketch');assert.deepEqual(o.results['PL-3'].counts,o.results['PL-4'].counts);
  const w=cfg.cases.wren;assert.equal(+o.results['PL-1'].counts['Loops found'],w.twinTest.loopsFound.value);assert.equal(+o.results['PL-3'].counts['Loops found'],0);
  for(const code of ['PL-1','PL-3'])assert.equal(+o.results[code].counts['Sites tested'],w.twinTest.pacingPoints.value);
  assert(o.deliveryOpen&&o.submits===0&&guide.restore.sameCanvas&&guide.restore.returned==='IN-2'&&guide.restore.plan==='v1');
  for(const a of [o.seenNonempty,guide.downloads,guide.downloadFiles,guide.outside,guide.errors,guide.requestsOtherThanRead])assert.deepEqual(a,[]);
  const empty=join(root,'guide/downloads');if(existsSync(empty))assert.deepEqual(readdirSync(empty),[]);
  assert.deepEqual(guide.pictures.map(p=>p.sha256),pins.guidePictures);for(const p of guide.pictures)await image('guide',p.file,p.sha256,p.width,p.height);
  assert.equal(guide.pictures[0].sha256,sha(read(join(root,'chart/390/fourth-point-natural-A.png'))));
  console.log(`${broad.clean} fresh layouts + ${fold.clean} fresh phone folds + two guide pictures; ${steps.length} real-time guide routes, ${(guide.activeMs/1000).toFixed(4)} active seconds. Total ${checked.size} listed native files for this regression profile. The guide did not submit.`);
}
