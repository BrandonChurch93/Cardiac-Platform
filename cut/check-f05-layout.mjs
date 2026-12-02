// stdin is the ORIGINAL independent witness JSON, not the smaller film fixture.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const original=readFileSync(0),film=JSON.parse(readFileSync(new URL('./F05-WITNESS.json',import.meta.url)));
assert.equal(createHash('sha256').update(original).digest('hex'),film.auditSHA256);
const audit=JSON.parse(original);
assert.equal(audit.pin,film.pin);assert.equal(audit.bundle,film.dist);assert.equal(audit.fixture.id,film.caseId);
assert.deepEqual(audit.runs.map(({source:s,destination:d,passed})=>{
  assert.equal(passed,true);assert.equal(s.link.href,film.href);assert.equal(d.url,film.href);
  assert.deepEqual(d.boxes.slot.rect,d.boxes.canvas.rect);assert.deepEqual(s.viewport.inner,d.viewport.inner);
  assert.deepEqual(s.boxes.emblem.visibleRect,s.boxes.emblem.rect);assert.equal(d.sameCanvas,true);
  return {view:s.viewport.inner,gallery:s.boxes.rail.rect,card:s.boxes.card.rect,emblem:s.boxes.emblem.rect,
    interior:s.boxes.emblem.clientRect,canvas:d.boxes.canvas.rect,buffer:d.canvasBitmap};
}),film.visits);
console.log('Both film layout records match the original DOM witness and backing sizes.');
