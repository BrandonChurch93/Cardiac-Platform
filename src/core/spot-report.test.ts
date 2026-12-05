import {describe,expect,it} from 'vitest';
import {PRESS,PRESS_END,type PressDetail,type PressEndDetail} from './drawn-time';
import {pointerKind,pressReport} from './spot-report';

/** The report of a press on a spot and of its letting go (lead, 8:39 PM and 9:06 PM MT, 4 December 2026). The pairing is a rule. */
const setup=()=>{
  const sent:{name:string;detail:PressDetail|PressEndDetail}[]=[];
  const report=pressReport((name,detail)=>sent.push({name,detail}));
  return {sent,report,said:()=>sent.map(s=>s.name===PRESS?`press ${s.detail.pointerId}`:`end ${s.detail.pointerId} ${(s.detail as PressEndDetail).why}`)};
};
const press=(pointerId:number,pageMs=1000,spot='sinus-node',pointer:PressDetail['pointer']='mouse')=>({pointerId,spot,pointer,pageMs});

describe('the names and what a report carries',()=>{
  it('are priorbeat:press and priorbeat:press-end',()=>{
    expect(PRESS).toBe('priorbeat:press');expect(PRESS_END).toBe('priorbeat:press-end');
  });
  it('a press carries the pointer\'s id, the spot, the kind of pointer and the down\'s time, and nothing else',()=>{
    const s=setup();s.report.begin(press(7,1234.5,'left-atrium','touch'));
    expect(s.sent).toEqual([{name:PRESS,detail:{version:1,pointerId:7,spot:'left-atrium',pointer:'touch',pageMs:1234.5}}]);
  });
  it('an end carries the same pointer, spot and kind, its own time, and why',()=>{
    const s=setup();s.report.begin(press(7,1234.5,'left-atrium','pen'));s.report.end(7,'lifted',1300);
    expect(s.sent[1]).toEqual({name:PRESS_END,detail:{version:1,pointerId:7,spot:'left-atrium',pointer:'pen',pageMs:1300,why:'lifted'}});
  });
  it('an end\'s time is never earlier than its press\'s, and a time that is not a number is the press\'s',()=>{
    const a=setup();a.report.begin(press(1,2000));a.report.end(1,'left',1500);expect(a.sent[1].detail.pageMs).toBe(2000);
    const b=setup();b.report.begin(press(1,2000));b.report.end(1,'left',Number.NaN);expect(b.sent[1].detail.pageMs).toBe(2000);
  });
  it('what is sent is a copy: changing a press that was heard changes no end',()=>{
    const s=setup();s.report.begin(press(1));(s.sent[0].detail as {spot:string}).spot='changed';s.report.end(1,'lifted',1100);
    expect(s.sent[1].detail.spot).toBe('sinus-node');
  });
  it('the kind of pointer is a finger, a pen, or a mouse for everything else',()=>{
    expect(pointerKind('touch')).toBe('touch');expect(pointerKind('pen')).toBe('pen');expect(pointerKind('mouse')).toBe('mouse');
    expect(pointerKind('')).toBe('mouse');expect(pointerKind(undefined)).toBe('mouse');
  });
});

describe('the pairing of a press and its end',()=>{
  it('every press has exactly one end: a second end for the same pointer sends nothing',()=>{
    const s=setup();s.report.begin(press(1));
    expect(s.report.end(1,'lifted',1100)).toBe(true);expect(s.report.end(1,'cancelled',1200)).toBe(false);expect(s.report.cancel(1300)).toBe(false);
    expect(s.said()).toEqual(['press 1','end 1 lifted']);expect(s.report.open()).toBeNull();
  });
  it('no end without a press: an end with nothing open, or for another pointer, sends nothing',()=>{
    const s=setup();expect(s.report.end(1,'lifted',1000)).toBe(false);expect(s.report.cancel(1000)).toBe(false);
    s.report.begin(press(1));expect(s.report.end(2,'lifted',1100)).toBe(false);
    expect(s.said()).toEqual(['press 1']);expect(s.report.open()).toBe(1);
  });
  it('never two open: a press that begins while one is open ends that one as cancelled first, at the new press\'s time',()=>{
    const s=setup();s.report.begin(press(1,1000));s.report.begin(press(2,1040));
    expect(s.said()).toEqual(['press 1','end 1 cancelled','press 2']);expect(s.sent[1].detail.pageMs).toBe(1040);expect(s.report.open()).toBe(2);
    // The same pointer again, its lift never heard: the same rule.
    s.report.begin(press(2,1090));expect(s.said().slice(3)).toEqual(['end 2 cancelled','press 2']);
  });
  it('cancel ends whatever is open as cancelled, once',()=>{
    const s=setup();s.report.begin(press(4));expect(s.report.cancel(1500)).toBe(true);expect(s.report.cancel(1600)).toBe(false);
    expect(s.said()).toEqual(['press 4','end 4 cancelled']);
  });
  it('an end is closed before it is sent: a listener that begins a press inside it does not end twice',()=>{
    const sent:string[]=[];let again=true;
    const report=pressReport((name,detail)=>{
      sent.push(`${name} ${detail.pointerId}`);
      if(name===PRESS_END&&again){again=false;expect(report.open()).toBeNull();report.begin(press(9,2000));}
    });
    report.begin(press(1));report.end(1,'lifted',1100);
    expect(sent).toEqual([`${PRESS} 1`,`${PRESS_END} 1`,`${PRESS} 9`]);expect(report.open()).toBe(9);
  });
  it('holds over 2,000 seeded steps of presses, ends and cancels on three pointers',()=>{
    let seed=20261204;const next=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2**32;};
    const s=setup();let now=1000;
    for(let i=0;i<2000;i++){
      const id=1+Math.floor(next()*3),what=next();now+=next()*40;
      if(what<.4)s.report.begin(press(id,now));
      else if(what<.8)s.report.end(id,(['lifted','turned','left','cancelled'] as const)[Math.floor(next()*4)],now);
      else s.report.cancel(now);
    }
    s.report.cancel(now);
    let open:number|null=null,presses=0,ends=0,last=-Infinity;
    for(const {name,detail} of s.sent){
      expect(detail.pageMs).toBeGreaterThanOrEqual(last);last=detail.pageMs;
      if(name===PRESS){expect(open).toBeNull();open=detail.pointerId;presses++;}
      else{expect(open).toBe(detail.pointerId);open=null;ends++;}
    }
    expect(open).toBeNull();expect(presses).toBeGreaterThan(300);expect(ends).toBe(presses);
  });
});
