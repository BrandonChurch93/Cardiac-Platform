import {expect,it,vi} from 'vitest';
import {arrival} from './opening-set';
it('samples its own independent 320 ms wall-time curve on every 60 Hz submission and never writes after settling',()=>{
  const a=arrival(),b=arrival(),v=vi.fn(),w=vi.fn();
  for(let n=0;n<=20;n++){const t=1000*n/60,u=Math.min(1,t/320);
    expect(a(true,false,450+t,v)).toBe(n===20);expect(v.mock.lastCall![0]).toBeCloseTo(u*(2-u));
    expect(b(n>=10,false,450+t,w)).toBe(false);
  }
  expect(w.mock.calls[0]).toEqual([0]);expect(w.mock.lastCall![0]).toBeCloseTo(1-(1-1000/6/320)**2);
  expect(a(true,false,7000,v)).toBe(true);expect(v).toHaveBeenCalledTimes(21);
});
it('is whole at exactly 320 ms or the very next slow submission, without a catch-up sequence',()=>{
  for(const gap of [320,1000,5000]){const a=arrival(),set=vi.fn();
    expect(a(true,false,1700,set)).toBe(false);expect(a(true,false,1700+gap,set)).toBe(true);
    expect(set.mock.calls).toEqual([[0],[1]]);
  }
});
it('does not wake missing assets; reduced or numbered frames immediately settle and can also end an in-flight reveal',()=>{
  const a=arrival(),v=vi.fn();expect(a(false,false,0,v)).toBe(false);expect(v).not.toHaveBeenCalled();
  a(true,false,10,v);a(true,false,74,v);expect(v.mock.lastCall![0]).toBeCloseTo(.36);
  expect(a(true,true,80,v)).toBe(true);expect(v.mock.lastCall![0]).toBe(1);
  const fresh=arrival(),set=vi.fn();expect(fresh(true,true,0,set)).toBe(true);expect(set).not.toHaveBeenCalled();
});
