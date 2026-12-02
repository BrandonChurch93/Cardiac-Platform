// Offline receipt integrity and semantic checks. Does not open a browser.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const bytes=readFileSync(new URL('./flight-endpoints-native.json',import.meta.url));
const hash=createHash('sha256').update(bytes).digest('hex');
assert.equal(hash,'f8fe05cba2ece82f611c907e70c5fffdb5c211ef638f3f1b2160e8c7e3bea870');
const r=JSON.parse(bytes),eq=assert.deepStrictEqual;
assert(r.passed);assert.equal(r.pin,'e5cc656b554c5466933d2f0bf7bb491d867d1153');
assert.equal(r.bundle,'4b6387e141fbdd422a793ee9d799e6cd41f83535638068751f4e7460ebb4fa90');
eq(r.masters.map(m=>m.sha256),['076f5980a0ac13289148c25ab87590e65328e1ce4540010a31c8139ed94c1063','fab1ba64cb6ca33b7d9161cf8b81ee0e768c6d2dd5120ef74c84a45a8f1a49c3']);
eq(r.fixture,{id:'C-0417',slug:'c-0417',data:'wren',patient:'Tobias Vellquern',opensOn:'FI-1'});
const cases=[
 [[1920,1080],[74.953125,441.578125,325,221.4375],[97.0625,495.125,35,35],[237,552],[432.265625,319.78125,986.96875,565.75],[987,566]],
 [[1280,720],[50.625,383.53125,256.078125,197.5625],[65.703125,430.046875,35,35],[178,482],[48.625,278.296875,777.40625,369.6875],[777,370]]
];
assert.equal(r.runs.length,2);
for(const [j,v] of r.runs.entries()){
 const [size,card,emblem,pt,slot,bitmap]=cases[j],s=v.source,d=v.destination,href='/app/case/c-0417/findings/';
 eq([v.viewport.width,v.viewport.height],size);eq(v.errors,[]);assert(v.passed);
 for(const stage of [s,d]){
   assert.equal(stage.fonts,'loaded');assert.equal(stage.atlasReady,'true');assert(stage.stableEqualRafIntervals>=6);
   eq(stage.viewport.inner,size);eq(stage.viewport.visual,[...size,0,0,1]);eq(stage.viewport.scroll,[0,0]);assert.equal(stage.viewport.dpr,1);assert.equal(stage.allCanvases.length,1);
 }
 assert.equal(s.url,'/app/cases/');assert.equal(s.link.href,href);assert.equal(s.link.strong,r.fixture.patient);
 eq(s.boxes.card.rect,card);eq(s.boxes.card.visibleRect,card);eq(s.boxes.emblem.rect,emblem);eq(s.boxes.emblem.visibleRect,emblem);
 eq(s.boxes.rail.scroll,[0,0]);assert(!v.sourceAfterScroll);assert.equal(s.link.atlasInCard,0);
 assert(!s.link.containsDirectoryCanvas&&s.atlasDistinct);assert.equal(s.link.svgInCard.length,1);assert(s.link.svgInCard[0].includes('M4 12h15'));
 const made=v.generated.filter(g=>g.pseudo);eq(made.map(g=>g.pseudo),['before','after']);
 assert(v.generated.every(g=>g.props['clip-path']==='none'&&g.props['mask-image']==='none'));
 assert(made.every(g=>g.model.border.length===8));eq(made.map(g=>[g.props.width,g.props.height]),[['13px','13px'],['29px','1px']]);
 eq(v.click,{trusted:true,client:pt,scroll:[0,0],railLeft:0,href});assert.equal(d.url,href);
 assert(d.slotIsAtlasParent&&d.sameCanvas);for(const name of ['slot','atlas','canvas'])eq(d.boxes[name].rect,slot);eq(d.canvasBitmap,bitmap);
 assert.equal(d.boxes.figure.aria,'Heart workspace, rest');assert.equal(d.boxes.atlas.dataset.case,'c-0417');
}
console.log('PASS: original receipt SHA-256 '+hash+'; two ordinary viewports, trusted links, CSS-only emblem, distinct slot/canvas measurements. No silhouette or contact measured.');
