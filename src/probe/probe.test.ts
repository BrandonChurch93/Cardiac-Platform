import {describe, expect, it} from 'vitest';
import {encodeProbeCode, decodeProbeCode} from './code.js';
import {bufferSize, probeTiers} from './measure';

describe('device-check format and dimensions', () => {
  it('round-trips near-zero and fast frames, with explicit order and no metadata', () => {
    const rates = [.123, 30, 59.97, 234.51];
    const code = encodeProbeCode(rates);
    expect(code).toMatch(/^P1-1\.300\.600\.2345-\d\d$/);
    expect(decodeProbeCode(' ' + code.toLowerCase() + ' ')).toEqual({low:.1, balanced:30, high:60, ultra:234.5});
  });
  it('rejects typos, partial runs, injected text and non-finite numbers', () => {
    const code = encodeProbeCode([11, 12, 13, 14]);
    for (const bad of [code.replace('110','111'), code.slice(0,-1), code+'x', 'P2'+code.slice(2)]) {
      expect(() => decodeProbeCode(bad)).toThrow();
    }
    for (const bad of [[30], [30, 30, 30, NaN], [0,-1,1,1]]) expect(() => encodeProbeCode(bad)).toThrow();
  });
  it('sizes backing buffers using display density clamped by the configured tier', () => {
    expect(probeTiers().map(t => bufferSize(300,200,2.5,t.pixelRatioMax).width)).toEqual([300,450,600,600]);
    expect(bufferSize(325.2, 182.3, 1, 2)).toEqual({width:325, height:182});
    expect(() => bufferSize(0, 100, 1, 1)).toThrow();
  });
});
