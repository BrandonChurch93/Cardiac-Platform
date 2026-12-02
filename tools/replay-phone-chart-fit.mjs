// Read actual browser pixels. No browser, renderer, resizing or screenshot reenactment.
// node tools/replay-phone-chart-fit.mjs EXACT_PRODUCT PRIVATE_OWNER_DIR [PRIVATE_STATUS_DIR]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,copyFileSync,mkdirSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import sharp from 'sharp';
import {staticFingerprint} from './static-fingerprint.mjs';

const [product,folder,output]=process.argv.slice(2);
assert(product&&folder);
const root=resolve(folder),pinned='ecb81c4f5d29b990511d409eb3e17b521eb1ab75';
const fingerprint='b6b8b38e86b29271f3ccdd7c7088b6c6939e9726db3e419eb0d2c2d4bac23015';
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(staticFingerprint(join(resolve(product),'dist')),fingerprint);
const raw=read(join(root,'audit.json')),inkRaw=read(join(root,'glyph-ink.json'));
assert.equal(sha(raw),'0df97f23da27483982c4b3dfdaa4b2721f6afea2ce6a4890080bf7f34bc75bd3');
assert.equal(sha(inkRaw),'60d92d7477512b90cb0253c7eac17bc9d267cfa9df6a5b46938104161e756ee8');
const audit=JSON.parse(raw),witness=JSON.parse(inkRaw);
assert(audit.passed);assert.equal(audit.runnerCommit,pinned);assert.equal(audit.bundle,fingerprint);
assert.deepEqual(audit.external,[]);assert.deepEqual(audit.errors,[]);
assert.equal(witness.pin,pinned);assert.equal(witness.bundle,fingerprint);
const states=['authored-before','added-not-moved','after-native-move','end-v-filled','v2-copy-drag','v2-copy-keyboard-focus'];
const scope='Recorded lines and editable sketches use wall-chart coordinates. They are not drawn on the 3D heart.';
const action='Test this sketch →', fields=['Start u (mm)','Start v (mm)','End u (mm)','End v (mm)'];
const names=[375,390].flatMap(w=>states.map(n=>w+'-'+n));
assert.deepEqual(Object.keys(audit.images).sort(),[...names].sort());
assert.deepEqual(Object.keys(witness.frames).sort(),[...names].sort());
const owners=new Map();
for(const name of names){
  const [w,h]=name.startsWith('375-')?[375,667]:[390,844];
  const rec=audit.images[name],obs=witness.frames[name],image=read(join(root,name+'.png'));
  assert.equal(sha(image),rec.sha256,name);owners.set(name,image);
  const {data,info}=await sharp(image).removeAlpha().raw().toBuffer({resolveWithObject:true});
  assert.deepEqual([info.width,info.height,info.channels],[w,h,3]);
  assert(rec.chip&&rec.chartHit&&rec.capsuleHit);assert.equal(rec.scrollY,0);assert.equal(rec.controlsScroll,0);
  const safe=[rec.header[1]+rec.header[3],h-34];
  const fits=([x,y,b,d])=>x>=0&&x+b<=w&&y>=safe[0]&&y+d<=safe[1];
  assert(fits(rec.chart)&&fits(rec.capsule));assert.equal(rec.capsule[3],44);
  assert(rec.targets.every(t=>t.hit&&t.box[2]>=44&&t.box[3]>=44&&fits(t.box)));
  for(const [key,text] of [['note',scope],['action',action]]){
    assert.equal(rec[key].map(c=>c.s).join(''),text);
    for(const c of rec[key].filter(c=>c.s.trim())){
      assert(c.hit&&fits(c.rect),name+': covered '+c.s);
      const [x,y,b,d]=c.rect;let visible=0;
      for(let j=Math.ceil(y-.5);j<y+d-.5;j++)for(let i=Math.ceil(x-.5);i<x+b-.5;i++){
        const k=3*(j*w+i);
        // A narrow subpixel stem can be bright in green/blue but not red.
        // Compare perceived brightness on both sides: glyph sample >=110, against the
        // same column of unpainted panel above this line of text (at least 55 levels darker).
        const bg=3*((Math.floor(y)-2)*w+i),l=k=>.2126*data[k]+.7152*data[k+1]+.0722*data[k+2];
        if(l(k)>=110&&l(k)-l(bg)>=55)visible++;
      }
      assert(visible>0,name+': no native ink for '+c.s);
    }
    assert.equal(obs[key].missing,0);assert.equal(obs[key].nonspace,text.replace(/\s/g,'').length);
  }
  if(!name.includes('v2-copy')){
    assert.deepEqual(rec.fields.map(f=>f.label),fields);
    for(const f of rec.fields){
      assert(f.hit&&fits(f.box));assert.equal(f.box[1],rec.fields[0].box[1]);
      assert.equal(f.box[3],44);assert.deepEqual(f.rows.map(r=>[r[1],r[3]]),rec.fields[0].rows.map(r=>[r[1],r[3]]));
    }
  }
  if(name.endsWith('end-v-filled')){
    assert.deepEqual(rec.fields.map(f=>f.value),['11','12','13','14']);assert.match(rec.focus,/value="14"/);assert.match(rec.outline,/solid 2px/);
    const digits=rec.fields.map(({box:[x,y,b,d]})=>{
      let first=h,last=-1;for(let j=Math.ceil(y+4);j<y+d-4;j++)for(let i=Math.ceil(x+6);i<x+b-6;i++){
        const k=3*(j*w+i);if(Math.min(data[k],data[k+1],data[k+2])>145){first=Math.min(first,j);last=Math.max(last,j);}
      }assert(last>=first);return [first,last];
    });
    assert(digits.every(v=>v[0]===digits[0][0]&&v[1]===digits[0][1]));console.log(name,'actual numeric ink rows',digits);
  }
  const expected=name.endsWith('added-not-moved')?3:2;assert.equal(rec.paths.length,expected);
}
console.log('Pinned product, 12 complete native phone frames, scope, test capsule, touch bounds, fields and typed digits verified.');
if(output){
  const out=resolve(output);mkdirSync(out,{recursive:true});
  const previous=read('out/work/phase-2-evidence/point-61943f6/after-native-move.png');
  assert.equal(sha(previous),'937bb6959c85c2a52fdfd3b755dcdd698dfc7d577a0445006d964f2e250c7d52');
  const next=owners.get('375-after-native-move');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="822" height="817"><rect width="100%" height="100%" fill="#191d1b"/>
    <g font-family="DejaVu Sans,sans-serif"><text x="24" y="28" fill="#dbb784" font-size="13" letter-spacing="1.5">CARDIAC PLATFORM  /  PLAN STUDY 06</text>
    <text x="24" y="64" fill="#f2efe7" font-size="28" font-weight="bold">The instruction and test action now fit together.</text>
    <g fill="#c6cdc7" font-size="16"><text x="24" y="96">Previous phone layout</text><text x="423" y="96">Revised phone layout</text>
    <text x="24" y="803">Same point moved, same two lines. Both whole 375 × 667 browser views at native size.</text></g></g></svg>`;
  const path=join(out,'Cardiac Platform - Plan study 06 - The complete phone sketch - 822x817.png');
  await sharp(Buffer.from(svg)).composite([{input:previous,left:24,top:107},{input:next,left:423,top:107}]).png().toFile(path);
  for(const [left,input] of [[24,previous],[423,next]]){
    const after=await sharp(path).extract({left,top:107,width:375,height:667}).removeAlpha().raw().toBuffer();
    assert(after.equals(await sharp(input).removeAlpha().raw().toBuffer()),'Plate changed native pixels');
  }
  for(const [name,title] of [
    ['390-end-v-filled','Plan study 07 - Four aligned fields - 390x844'],
    ['375-v2-copy-drag','Plan study 08 - Previewing a point - 375x667']
  ])copyFileSync(join(root,name+'.png'),join(out,'Cardiac Platform - '+title+'.png'));
  const first=join(dirname(root),'workspace-visitor','workspace'),bad=join(first,'375','editable-natural.png');
  assert.equal(sha(read(join(first,'audit.json'))),'8b784dc9b971b0e85009e35bae75373d57724ff2b4c4bfc27d654dc6ed86af4f');
  assert.equal(sha(read(bad)),'5fa45cc47bba687f0d83072594cd8c0261398d13db801d12306dbb7fc4f4449a');
  assert.equal(sha(read(join(first,'390','editable-natural.png'))),'3f0aeebb1c81f9958b96dcb557cd42ac5a54e83f11546c75d4926c421cc2aa72');
  copyFileSync(bad,join(out,'Cardiac Platform - Plan study 09 - The premature field warning - 375x667.png'));
  console.log('Prepared four private studies including the failed first edit. Both comparison panels match every source RGB pixel; the other three are direct copies.');
}
