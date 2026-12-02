import {describe,it,expect} from 'vitest';
import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
import {evaluate,solve,type Frame,type Placement} from './spatial';
import {auditPaint} from './paint';
const file=(name:string)=>readFileSync(new URL(name,import.meta.url));
const pack=JSON.parse(file('starter-traces.json').toString());
describe('recorded browser geometry; negative integration is retained',()=>{
 it('replays the exact scoped sampler, evaluator and configuration',()=>{
   for(const [name,hash] of Object.entries(pack.samplerFiles))expect(createHash('sha256').update(file(name)).digest('hex')).toBe(hash);
   expect(createHash('sha256').update(file('../../../config/showcase.json')).digest('hex')).toBe(pack.configSha);
   expect(pack.wholeProductLayoutcheck).toBe('incomplete');
 });
 for(const code of ['FI-4','PL-2'])for(const name of ['wide','medium','phone','short'])it(code+'/'+name+' does not infer a dot from the canvas',()=>{
   const run=pack.runs.find((r:{screen:string,name:string})=>r.screen===code&&r.name===name),read=run.read,f=read.frame as Frame,s=read.observed as Placement;
   expect(read.missing).toEqual([]);expect(read.heartReady).toBe('true');expect(read.rendered.frame).toBe(String(pack.frame));expect(read.rendered.fixture).toBeTruthy();expect(read.canvas.w).toBeGreaterThan(0);expect(read.scroll).toEqual([0,0]);expect(read.panels.every((p:{text:unknown[]})=>p.text.length>0)).toBe(true);
   expect(f.safe.h).toBe(f.viewport.h-run.insets.top-run.insets.bottom);expect(f.projection.kind).toBe('unavailable');expect(solve(f)).toEqual(run.proposal);expect(evaluate(f,s)).toEqual(run.verdict);expect(auditPaint(f,s,{kind:'unavailable',reason:'no painter evidence'})).toEqual(run.paint);
   expect(run.paint.ok).toBe(false);expect(run.paint.issues).toContain('unavailable:projected-heart-and-anchors');
 });
});
