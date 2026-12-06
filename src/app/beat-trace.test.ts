import {expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {BEAT_LENGTH_MS} from '../core/beat-length';
import {beatSignals,type BeatConfig} from '../world/heart/visitor-beat';
import {beatMarks,leadAt,leadTrace,marks,tickShare,tickStepMs,traceBox,tracePath} from './beat-trace';
import {schematic} from './Wave';

// The bottom line's trace takes the places of its waves from the heart's own beat, the one the scene draws the
// heart with. Its shapes are a schematic's; where they stand is read, not typed.
const beat=config.heart.beat as BeatConfig,signals=(ms:number)=>beatSignals(ms/1000,beat);
const times=Array.from({length:Math.floor(BEAT_LENGTH_MS)},(_,ms)=>ms);

it('reads the beat\'s three moments from the beat\'s own signals',()=>{
  expect(marks.lengthMs).toBe(BEAT_LENGTH_MS);
  // The lower chambers: at rest at the moment named (a sine's zero, to the last bits), squeezing a millisecond on; and the other way at the end.
  expect(signals(marks.lowerOnMs).vent).toBeLessThan(1e-9);expect(signals(marks.lowerOnMs+1).vent).toBeGreaterThan(0);
  expect(signals(marks.lowerOffMs-1).vent).toBeGreaterThan(0);expect(signals(marks.lowerOffMs).vent).toBeLessThan(1e-9);
  // The upper chambers lead the lower by the config's own lead, to the millisecond the reading is made in.
  expect(signals(marks.upperOnMs).atrial).toBeLessThan(1e-9);expect(signals(marks.upperOnMs+1).atrial).toBeGreaterThan(0);
  const lead=((marks.lowerOnMs-marks.upperOnMs)%BEAT_LENGTH_MS+BEAT_LENGTH_MS)%BEAT_LENGTH_MS;
  expect(Math.abs(lead-beat.upperLeadMs)).toBeLessThanOrEqual(1);
  // Another beat gives other moments: nothing is held as a figure.
  const slower=beatMarks({...beat,restBpm:60,upperLeadMs:120});
  expect(slower.lengthMs).toBe(1000);expect(Math.abs(1000-slower.upperOnMs-120)).toBeLessThanOrEqual(1);expect(slower.lowerOffMs).toBeGreaterThan(marks.lowerOffMs);
});

it('draws the spike where the lower chambers begin to squeeze, the slow wave inside the squeeze, the small wave where the upper chambers begin',()=>{
  const top=times.reduce((a,b)=>leadAt(b)>leadAt(a)?b:a);
  expect(leadAt(top)).toBeGreaterThan(.95);
  expect(top).toBeGreaterThanOrEqual(marks.lowerOnMs);expect(top-marks.lowerOnMs).toBeLessThan(30);
  // The spike begins with the squeeze: the line is at rest at that moment.
  expect(Math.abs(leadAt(marks.lowerOnMs))).toBeLessThan(.02);
  // The slow wave: the highest point after the spike is inside the squeeze, and the line is at rest again when the squeeze is over.
  const after=times.filter(ms=>ms>marks.lowerOnMs+40&&ms<marks.lowerOffMs),slow=after.reduce((a,b)=>leadAt(b)>leadAt(a)?b:a);
  expect(leadAt(slow)).toBeGreaterThan(.2);expect(leadAt(slow)).toBeLessThan(.5);
  expect(Math.abs(leadAt(marks.lowerOffMs))).toBeLessThan(.02);
  // At rest from there until the upper chambers begin; then the small wave, over before the next spike.
  for(let ms=marks.lowerOffMs;ms<=marks.upperOnMs;ms+=5)expect(Math.abs(leadAt(ms)),String(ms)).toBeLessThan(.02);
  const small=times.filter(ms=>ms>marks.upperOnMs).reduce((a,b)=>leadAt(b)>leadAt(a)?b:a);
  expect(leadAt(small)).toBeGreaterThan(.1);expect(leadAt(small)).toBeLessThan(.25);expect(small).toBeLessThan(BEAT_LENGTH_MS-20);
  // One beat joins the next with no step.
  expect(leadAt(0)).toBeCloseTo(leadAt(BEAT_LENGTH_MS),9);
});

it('is the one trace of both bottom lines, drawn inside its box',()=>{
  expect(schematic).toBe(leadTrace);expect(leadTrace).toBe(tracePath());
  const points=leadTrace.slice(1).split(' L').map(p=>p.split(' ').map(Number));
  expect(points.length).toBeGreaterThan(200);
  expect(points[0]![0]).toBe(0);expect(points.at(-1)![0]).toBe(traceBox.width);
  for(const [x,y] of points){expect(Number.isFinite(x)&&Number.isFinite(y)).toBe(true);expect(y).toBeGreaterThanOrEqual(0);expect(y).toBeLessThanOrEqual(traceBox.height)}
  for(let i=1;i<points.length;i++)expect(points[i]![0]).toBeGreaterThan(points[i-1]![0]!);
  // The spike's top is the box's, and the line at rest is the box's resting line.
  expect(Math.min(...points.map(p=>p[1]!))).toBeLessThan(traceBox.spikeY+1.5);
  expect(points.filter(p=>Math.abs(p[1]!-traceBox.restY)<.2).length).toBeGreaterThan(points.length/4);
});

it('sets the axis\'s ticks a hundred milliseconds apart on the beat\'s own length',()=>{
  expect(tickStepMs).toBe(100);
  expect(tickShare(BEAT_LENGTH_MS)).toBeCloseTo(100/BEAT_LENGTH_MS,12);
  expect(tickShare(config.cases.wren.patient.beatLength.value)).toBeCloseTo(100/config.cases.wren.patient.beatLength.value,12);
});
