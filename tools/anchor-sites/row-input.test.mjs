// Tests of the second pass of the rows' survey, with input (row-input.mjs). A survey, not a check: it judges nothing.
// Ordered by the lead, 5 December 2026, 7:16 AM MT.
import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {SURVEY_CODE} from './row-sites-core.mjs';
import {changesOf,headOf,inputLines,inputOf,keyOf,pageChangeOf,restWords} from './row-input-core.mjs';

const line=(id,state='held',kind='label')=>({id,part:'line',kind,state}),dot=(id,state='held',kind='label')=>({id,part:'dot',kind,state});
const rest={address:'/app/x/?studyFrame=0',marks:[line('speed-healthy'),dot('speed-healthy'),{id:'speed-healthy',part:'label',kind:'label',state:'held'}],
  anchors:[{id:'speed-healthy',facing:true},{id:'wall-thinnest',facing:true}],focus:'body',open:0};

describe('what is read each time',()=>{
  it('is the lines and dots by id and state, the sites of the drawn event and their state, and the address: nothing else',()=>{
    expect(keyOf(rest)).toEqual({address:'/app/x/?studyFrame=0',marks:['dot speed-healthy: held','line speed-healthy: held'],sites:['speed-healthy: facing','wall-thinnest: facing']});
    // A label's words, the focus and what is open are no part of it; the order of the page is no part of it.
    expect(keyOf({...rest,marks:[...rest.marks].reverse(),focus:'a',open:3})).toEqual(keyOf(rest));
    expect(keyOf({address:'/a',marks:[],anchors:[{id:'s',facing:false}]}).sites).toEqual(['s: turned away']);
  });
  it('says what changed between two readings, in words',()=>{
    expect(changesOf(rest,rest)).toEqual([]);
    const over={...rest,marks:[...rest.marks,line('source:wall-thinnest','entering','source'),dot('source:wall-thinnest','entering','source')]};
    expect(changesOf(rest,over)).toEqual(['dot source:wall-thinnest came (entering)','line source:wall-thinnest came (entering)']);
    expect(changesOf(over,rest)).toEqual(['dot source:wall-thinnest went','line source:wall-thinnest went']);
    expect(changesOf(rest,{...rest,marks:[line('speed-healthy','leaving'),dot('speed-healthy')]})).toEqual(['line speed-healthy: held, then leaving']);
    expect(changesOf(rest,{...rest,anchors:[{id:'speed-healthy',facing:false}]})).toEqual(['site speed-healthy in the drawn event: facing, then turned away','site wall-thinnest in the drawn event went']);
    expect(changesOf(rest,{...rest,address:'/app/y/'})).toEqual(['the address: /app/x/?studyFrame=0, then /app/y/']);
  });
  it('says whether a press changed the page: the address, the focus, or something open',()=>{
    expect(pageChangeOf(rest,rest)).toEqual([]);
    expect(pageChangeOf(rest,{...rest,address:'/app/y/',focus:'a "Model limits"',open:1})).toEqual(['the address changed to /app/y/','the focus moved from body to a "Model limits"','open things: 0, then 1']);
  });
});

// Ordered by the lead, 5 December 2026, 7:41 AM MT: the tool prints its own rest reading for each screen, so the control sits inside the run.
describe('the reader\'s own control',()=>{
  const fi4={address:'/a',marks:[line('source:speed-channel-entrance','held','source'),dot('source:speed-channel-entrance','held','source'),line('speed-healthy'),dot('speed-healthy'),line('speed-channel'),dot('speed-channel'),
    {id:'speed-healthy',part:'label',kind:'label',state:'held'},{id:'speed-channel',part:'label',kind:'label',state:'held'}],anchors:[{id:'a',facing:true},{id:'b',facing:true},{id:'c',facing:false}]};
  it('says for one screen what the pass read at rest: the marks counted by part, the sites of the drawn event counted with how many face',()=>{
    expect(restWords(fi4)).toBe('at rest it read 8 marks (3 lines, 3 dots, 2 others) and 3 sites in the drawn event (2 facing)');
    expect(restWords({address:'/a',marks:[],anchors:[]})).toBe('at rest it read 0 marks and 0 sites in the drawn event');
    expect(restWords({address:'/a'})).toBe('at rest it read 0 marks and 0 sites in the drawn event');
    expect(restWords({address:'/a',marks:[line('x')],anchors:[{id:'a',facing:true}]})).toBe('at rest it read 1 marks (1 lines, 0 dots, 0 others) and 1 sites in the drawn event (1 facing)');
  });
  it('sums it over the screens in one line of the pass, and says it is the instrument\'s proof and no reading of the rows',()=>{
    const none={address:'/b',marks:[],anchors:[]},pages=[{code:'FI-4',atRest:fi4,rows:[]},{code:'FI-1',atRest:{...none,anchors:fi4.anchors},rows:[]},{code:'IN-2',atRest:none,rows:[]}];
    const r=inputOf(pages);
    expect(r.control).toEqual({screens:3,withMarks:1,marks:8,withSites:2,sites:6});
    const body=inputLines(r,{built:'5294fe8',limits:'x'}).map(l=>l.slice(headOf('5294fe8').length));
    expect(body[1]).toBe('the reader\'s own control: at rest it read marks on 1 of 3 screens (8 marks in all) and sites in the drawn event on 2 of 3 (6 in all). This is the instrument\'s proof that it can read, not a reading of the rows');
    // A pass given no rest readings says so, and does not print a zero as if it had looked.
    expect(inputLines(inputOf([{code:'X',rows:[]}]),{built:'5294fe8',limits:'x'})[1].endsWith('the reader\'s own control: no rest reading was kept for 1 of 1 screens')).toBe(true);
  });
  it('is printed by the instrument on each screen\'s line',()=>{
    const tool=readFileSync(new URL('./row-input.mjs',import.meta.url),'utf8');
    expect(tool.includes('restWords(atRest)')).toBe(true);
    expect(tool.includes('atRest,rows:[]')).toBe(true);
  });
});

describe('the pass with input',()=>{
  const row=(words,steps,more={})=>({words,value:'1',named:[],lineAtRest:false,reach:'reached',steps,...more});
  const over={...rest,marks:[...rest.marks,line('source:wall-thinnest','held','source')]};
  const pages=[{code:'FI-1',rows:[
      row('Pumping strength',{rest,over:rest,away:rest,press:rest}),
      row('Thinnest wall',{rest,over,away:rest,press:over,pressAway:rest},{named:['wall-thinnest']}),
      row('Scar',{rest,over:rest,away:rest,press:{...rest,address:'/app/z/',focus:'a "Scar"'}}),
      row('Hidden',null,{reach:'not reached: the row\'s middle [10, 2000] is outside the picture'})]},
    {code:'FI-3',rows:[row('Channel 1',{rest,over:rest,away:rest,press:rest,focus:rest},{named:['speed-channel-entrance'],takesFocus:'a "Channel 1"'})]}];
  const r=inputOf(pages);
  it('sorts the rows: those that answered, those that did nothing, those not reached',()=>{
    expect(r.counts).toEqual({screens:2,rows:5,tried:4,answered:2,nothing:2,notReached:1,pressesChangedPage:1,focused:1});
    expect(r.answered.map(a=>[a.screen,a.words])).toEqual([['FI-1','Thinnest wall'],['FI-1','Scar']]);
    expect(r.answered[0].did).toEqual(['pointer over: line source:wall-thinnest came (held)','pointer away: as at rest','press: line source:wall-thinnest came (held)','pointer away after the press: as at rest']);
    expect(r.answered[1].did).toEqual(['pointer over: nothing','pointer away: as at rest','press: the address: /app/x/?studyFrame=0, then /app/z/; the page changed: the address changed to /app/z/, the focus moved from body to a "Scar"; the screen was loaded fresh after it']);
    expect(r.notReadAtRest.map(a=>[a.screen,a.words,a.sites,a.answered])).toEqual([['FI-1','Thinnest wall',['wall-thinnest'],true],['FI-3','Channel 1',['speed-channel-entrance'],false]]);
    expect(r.notReadAtRest[1].did).toEqual(['pointer over: nothing','pointer away: as at rest','press: nothing','focus on a "Channel 1": nothing']);
  });
  it('prints a survey with the build\'s id on every line, and no verdict',()=>{
    expect(headOf('5294fe8')).toBe('survey with input, nothing judged, BUILT 5294fe8: ');
    const out=inputLines(r,{built:'5294fe8',limits:'one size, frame 0, PIN camera, software drawing'});
    for(const l of out)expect(l.startsWith('survey with input, nothing judged, BUILT 5294fe8: '),l.slice(0,70)).toBe(true);
    const body=out.map(l=>l.slice(headOf('5294fe8').length));
    expect(body[0]).toBe('limits: one size, frame 0, PIN camera, software drawing');
    expect(body).toContain('rows that answered input in any way: 2');
    expect(body).toContain('  FI-1 "Thinnest wall": pointer over: line source:wall-thinnest came (held) | pointer away: as at rest | press: line source:wall-thinnest came (held) | pointer away after the press: as at rest');
    expect(body).toContain('the rows NOT READ AT REST in the first pass (a site named, no line at rest): 2');
    expect(body).toContain('  FI-3 "Channel 1" (speed-channel-entrance): pointer over: nothing | pointer away: as at rest | press: nothing | focus on a "Channel 1": nothing');
    expect(body).toContain('rows not reached, and not tried: 1');
    expect(body).toContain('  FI-1 "Hidden": not reached: the row\'s middle [10, 2000] is outside the picture');
    expect(body.at(-1)).toBe('2 screens, 5 rows: 4 tried, 2 answered, 2 did nothing, 1 not reached; 1 presses changed the page; 1 rows took focus. No verdict is made and no check hangs on this');
    expect(SURVEY_CODE).toBe(4);
  });
  it('is run by an instrument that gives only the ordered input and leaves with the survey\'s code',()=>{
    const tool=readFileSync(new URL('./row-input.mjs',import.meta.url),'utf8');
    expect(tool.includes('process.exitCode=SURVEY_CODE')).toBe(true);
    // The pointer moves, goes down and comes up; an element is given focus. No key is pressed, nothing is typed, nothing is scrolled, no event is made up.
    for(const word of ['.click(','.hover(','keyboard.','.tap(','.fill(','.type(','dispatchEvent','mouse.wheel','scrollIntoView','scrollTo'])expect(tool.includes(word),word).toBe(false);
    for(const word of ['mouse.move(','mouse.down(','mouse.up(','.focus('])expect(tool.includes(word),word).toBe(true);
    // The first pass stays as it was: it presses nothing.
    expect(readFileSync(new URL('./row-sites.mjs',import.meta.url),'utf8').includes('mouse.')).toBe(false);
  });
});
