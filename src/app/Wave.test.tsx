import React from 'react';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import config from '../../config/showcase.json';
import {BEAT_LENGTH_MS} from '../core/beat-length';
import {drawnBeatMs,followDrawn} from '../core/drawn-time';
import {WaveTransport} from './Wave';

/** One time per drawn event (lead, 8:05 PM MT, 4 December 2026): the wave transport shows the time the scene drew the heart with,
 * taken from the scene's `priorbeat:drawn` event, and keeps no clock of its own. */
const drawn=(timeMs:unknown)=>new CustomEvent('priorbeat:drawn',{detail:{version:1,frame:{index:3,frozen:false,timeMs}}});

describe('the wave transport\'s time',()=>{
  it('is the heart\'s drawn time as a place in the beat: wrapped on the beat\'s own length, never on a rounded copy',()=>{
    expect(drawnBeatMs({frame:{timeMs:0}})).toBe(0);
    expect(drawnBeatMs({frame:{timeMs:212}})).toBe(212);
    expect(drawnBeatMs({frame:{timeMs:603.4}})).toBeCloseTo(603.4,9);
    // The scene's time is not wrapped: one beat and 100 ms on is 100 ms into the next beat, and so after a thousand beats.
    expect(drawnBeatMs({frame:{timeMs:BEAT_LENGTH_MS+100}})).toBeCloseTo(100,9);
    expect(drawnBeatMs({frame:{timeMs:1000*BEAT_LENGTH_MS+100}})).toBeCloseTo(100,6);
    expect(drawnBeatMs({frame:{timeMs:833}})).toBe(833);expect(BEAT_LENGTH_MS).toBeGreaterThan(833);
  });
  it('is nothing when the event carries no time',()=>{
    for(const detail of [null,undefined,{},{frame:null},{frame:{}},{frame:{timeMs:null}},{frame:{timeMs:Number.NaN}},{frame:{timeMs:'212'}},7])expect(drawnBeatMs(detail)).toBeNull();
  });
  it('is handed over inside the drawn event itself, before the event returns, once for each event',()=>{
    const host=new EventTarget(),shown:number[]=[];
    const stop=followDrawn(host,ms=>shown.push(ms));
    host.dispatchEvent(drawn(212));expect(shown).toEqual([212]);
    host.dispatchEvent(drawn(BEAT_LENGTH_MS+50));expect(shown).toHaveLength(2);expect(shown[1]).toBeCloseTo(50,9);
    // An event with no time shows nothing new; another kind of event is not heard.
    host.dispatchEvent(drawn(null));host.dispatchEvent(new CustomEvent('priorbeat:controls',{detail:{positionMs:5}}));expect(shown).toHaveLength(2);
    stop();host.dispatchEvent(drawn(300));expect(shown).toHaveLength(2);
  });
  it('keeps no clock of its own: the file asks for no animation callback, no timer and no time of day',()=>{
    const source=readFileSync('src/app/Wave.tsx','utf8');
    expect(source).not.toMatch(/requestAnimationFrame|setInterval|setTimeout|performance\.now|Date\.now/);
    // And its one way to a new time while playing is the drawn event.
    expect(source.match(/priorbeat:drawn/g)!.length).toBeGreaterThanOrEqual(2);expect(source).toMatch(/followDrawn\(host,ms=>flushSync\(\(\)=>setPosition\(ms\)\)\)/);
    expect(source).toMatch(/import \{followDrawn\} from '\.\.\/core\/drawn-time'/);
  });
  it('the scrubber takes the place pressed from the event before it sends anything, and sends one message: the stop and the place',()=>{
    // A message that carries a place is answered by a picture inside the message, and the read above writes that picture's time to
    // the scrubber at once: a handler that sent first would read back the old place (lead, 9:19 PM MT, 4 December 2026).
    const source=readFileSync('src/app/Wave.tsx','utf8'),handler=/<input type="range"[^>]*onChange=\{e=>\{(.*?)\}\}\/>/.exec(source)![1];
    const steps=handler.split(';');
    expect(steps[0]).toBe('const value=Number(e.target.value)');
    expect(steps.slice(1).join(';')).not.toMatch(/e\.target|setPlay\(/);
    expect(handler.match(/control\(/g)).toHaveLength(1);expect(handler).toContain("control({transport:'pause',positionMs:value,speed})");
    expect(handler).toContain('setPlaying(false)');expect(handler).toContain('setPosition(value)');
    // No other control on the strip reads its value after a send.
    for(const [,other] of source.matchAll(/onChange=\{e=>\{(.*?)\}\}/g))expect(other.indexOf('e.target')).toBeLessThan(other.indexOf('control('));
  });
  it('opens on the recorded playhead, as a whole number of ms, on the number and on the scrubber',()=>{
    const start=config.cases.wren.playhead.position.value,html=renderToStaticMarkup(<WaveTransport/>);
    expect(html).toContain(`<span>${start} ms</span>`);expect(html).toMatch(new RegExp(`<input type="range" min="0" max="833" value="${start}"`));
  });
});
