// Tests of the second pass of the rows' survey, with input (row-input.mjs). A survey, not a check: it judges nothing.
// Ordered by the lead, 5 December 2026, 7:16 AM MT.
import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {SURVEY_CODE} from './row-sites-core.mjs';
import {beforeWords,changesOf,headOf,inputLines,inputOf,keyOf,openingWords,pageChangeOf,restWords,scrollPlan} from './row-input-core.mjs';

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
    expect(r.counts).toEqual({screens:2,rows:5,notDrawn:0,tried:4,answered:2,nothing:2,notReached:1,afterScroll:0,afterOpening:0,openings:0,pressesChangedPage:1,focused:1});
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
    expect(body.at(-1)).toBe('2 screens, 5 rows (5 drawn at rest, 0 not drawn): 4 tried, 2 answered, 2 did nothing, 1 not reached; 0 tried only after their disclosure was opened by a press; 0 tried only after a scroll inside their own panel; 1 presses on a row changed the page; 1 rows took focus. No verdict is made and no check hangs on this');
    expect(SURVEY_CODE).toBe(4);
  });
  it('is run by an instrument that gives only the ordered input and leaves with the survey\'s code',()=>{
    const tool=readFileSync(new URL('./row-input.mjs',import.meta.url),'utf8');
    expect(tool.includes('process.exitCode=SURVEY_CODE')).toBe(true);
    // The pointer moves, goes down and comes up; an element is given focus. No key is pressed, nothing is typed, no event is made up.
    // A scroll is made in one way only: the row's own panel is set (scrollTop). The page is not scrolled and no other box is.
    for(const word of ['.click(','.hover(','keyboard.','.tap(','.fill(','.type(','dispatchEvent','mouse.wheel','scrollIntoView','scrollTo(','scrollBy(','scrollLeft'])expect(tool.includes(word),word).toBe(false);
    for(const word of ['mouse.move(','mouse.down(','mouse.up(','.focus(','scrollTop'])expect(tool.includes(word),word).toBe(true);
    // The first pass stays as it was: it presses nothing.
    expect(readFileSync(new URL('./row-sites.mjs',import.meta.url),'utf8').includes('mouse.')).toBe(false);
  });
});

// Ordered by the lead, 5 December 2026, 7:41 AM MT (A): for a row not reached, before anything is scrolled, print what lies on top
// at the row's middle (tag, class, first words), the row's box and its panel's box; then bring it into view inside its own panel,
// say so on its line, and try it.
describe('a row not reached at first',()=>{
  const panel={tag:'section',cls:'_pane_9 _panel_j',box:[1475,212.4,341,552],overflow:'auto',at:0,room:138};
  const before={mid:[1645.5,699.2],inside:true,top:{tag:'p',cls:'_note_1',words:'Recorded lines and editable sketches use'},rowBox:[1475,652,341,94.6],panel,closedIn:null,drawn:true};
  const hidden={...before,mid:[1646,702],top:{tag:'div',cls:'',words:'Model limitsReturn to cases'},rowBox:[1475,679,341,46],panel:{...panel,box:[1475,342,341,337],room:0},closedIn:'Recorded case clock',drawn:false};
  it('says, as it stood before any scroll: what lies on top at its middle (tag, class, first words), its box, and its panel\'s box',()=>{
    expect(beforeWords(before)).toBe('before any scroll: on top at the row\'s middle [1646, 699]: p, class "_note_1", "Recorded lines and editable sketches use"; the row\'s box [1475, 652, 341, 95]; '+
      'its panel: section, class "_pane_9 _panel_j", box [1475, 212, 341, 552], overflow-y auto, scrolled 0 of 138 px');
    expect(beforeWords({...before,mid:[1646,1247],inside:false,top:null,panel:null})).toBe('before any scroll: nothing is on top: the row\'s middle [1646, 1247] is outside the picture; the row\'s box [1475, 652, 341, 95]; '+
      'its panel: none (nothing above the row clips or scrolls up and down)');
    expect(beforeWords({...before,top:{tag:'svg',cls:'',words:''}}).startsWith('before any scroll: on top at the row\'s middle [1646, 699]: svg, no class, no words; ')).toBe(true);
    // A row that is not drawn is named as such: a box it has, a place in the picture it has not.
    expect(beforeWords(hidden).endsWith('scrolled 0 of 0 px; the row is not drawn: it sits inside a closed disclosure ("Recorded case clock")')).toBe(true);
    expect(beforeWords({...before,drawn:false}).endsWith('; the browser says the row is not drawn')).toBe(true);
  });
  it('plans the scroll inside the row\'s own panel, or says why none can bring the row into view',()=>{
    // The panel's middle is at 212 + 552 / 2 = 488; the row's middle at 699: 211 px wanted, 138 px to go.
    expect(scrollPlan(before,[1920,1080])).toEqual({by:138});
    expect(scrollPlan({...before,panel:{...panel,room:400}},[1920,1080])).toEqual({by:211});
    expect(scrollPlan({...before,mid:[1646,300],panel:{...panel,at:100,room:400}},[1920,1080])).toEqual({by:-100});
    // A panel that runs below the picture: the middle of the part of it in the picture is taken.
    expect(scrollPlan({...before,mid:[1646,1247],panel:{...panel,box:[1475,680,341,800],room:900}},[1920,1080])).toEqual({by:367});
    expect(scrollPlan(hidden,[1920,1080])).toEqual({why:'the row is not drawn: it sits inside a closed disclosure ("Recorded case clock"); no scroll can show it; nothing was scrolled'});
    expect(scrollPlan({...before,drawn:false},[1920,1080])).toEqual({why:'the browser says the row is not drawn; no scroll can show it; nothing was scrolled'});
    expect(scrollPlan({...before,panel:null},[1920,1080])).toEqual({why:'nothing above the row scrolls up and down; nothing was scrolled'});
    expect(scrollPlan({...before,panel:{...panel,overflow:'clip'}},[1920,1080])).toEqual({why:'its panel clips and does not scroll for a person (overflow-y clip); nothing was scrolled'});
    expect(scrollPlan({...before,panel:{...panel,room:0}},[1920,1080])).toEqual({why:'its panel has nothing to scroll; nothing was scrolled'});
    expect(scrollPlan({...before,panel:{...panel,at:138}},[1920,1080])).toEqual({why:'its panel can scroll no further that way; nothing was scrolled'});
  });
  const row=(words,steps,more={})=>({words,value:'1',named:[],lineAtRest:false,reach:'reached',steps,...more});
  const scrolled={...rest,marks:[...rest.marks,line('source:x','held','source')]};
  const pages=[{code:'PL-2',atRest:rest,rows:[
      row('Lines',{rest,over:rest,away:rest,press:rest}),
      row('Line 1',{rest,over:rest,away:rest,press:rest},{before,scroll:{by:138,at:138,room:138,mid:[1646,561],unscrolled:rest}}),
      row('Line 2',{rest:scrolled,over:scrolled,away:scrolled,press:scrolled},{before,scroll:{by:138,at:138,room:138,mid:[1646,644],unscrolled:rest}}),
      row('Line 3',null,{before,scroll:{by:138,at:138,room:138,mid:[1646,800],unscrolled:rest},reach:'not reached after the scroll: the row\'s middle [1646, 800] lies under something else (p "Recorded")'})]},
    {code:'SY-2',atRest:rest,rows:[row('Friday',null,{before:hidden,reach:'not reached: '+scrollPlan(hidden,[1920,1080]).why})]}];
  const r=inputOf(pages),body=inputLines(r,{built:'5294fe8',limits:'x'}).map(l=>l.slice(headOf('5294fe8').length));
  it('tries it after the scroll, says so on its line, and reads what the scroll alone did',()=>{
    expect(r.counts).toEqual({screens:2,rows:5,notDrawn:1,tried:3,answered:0,nothing:3,notReached:2,afterScroll:2,afterOpening:0,openings:0,pressesChangedPage:0,focused:0});
    expect(r.notReachedAtFirst.map(x=>[x.screen,x.words,x.tried])).toEqual([['PL-2','Line 1',true],['PL-2','Line 2',true],['PL-2','Line 3',false],['SY-2','Friday',false]]);
    expect(body).toContain('rows not reached at first: 4. For each: what stood there before any scroll, then what was done');
    expect(body).toContain('  PL-2 "Line 1": '+beforeWords(before)+' | brought into view: its panel scrolled by 138 px (to 138 of 138 px); the row\'s middle now [1646, 561] | the scroll alone: nothing | pointer over: nothing | pointer away: as at rest | press: nothing');
    // What the scroll alone did is said, and is not the row answering: the row is laid beside the reading after the scroll.
    expect(body).toContain('  PL-2 "Line 2": '+beforeWords(before)+' | brought into view: its panel scrolled by 138 px (to 138 of 138 px); the row\'s middle now [1646, 644] | the scroll alone: line source:x came (held) | pointer over: nothing | pointer away: as at rest | press: nothing');
    expect(body).toContain('  PL-2 "Line 3": '+beforeWords(before)+' | brought into view: its panel scrolled by 138 px (to 138 of 138 px); the row\'s middle now [1646, 800] | not reached after the scroll: the row\'s middle [1646, 800] lies under something else (p "Recorded")');
    expect(body).toContain('  SY-2 "Friday": '+beforeWords(hidden)+' | not reached: the row is not drawn: it sits inside a closed disclosure ("Recorded case clock"); no scroll can show it; nothing was scrolled');
  });
  it('still lists the rows not tried, and counts those tried only after a scroll',()=>{
    expect(body).toContain('rows not reached, and not tried: 2');
    expect(body).toContain('  SY-2 "Friday": not reached: the row is not drawn: it sits inside a closed disclosure ("Recorded case clock"); no scroll can show it; nothing was scrolled');
    expect(body.at(-1)).toBe('2 screens, 5 rows (4 drawn at rest, 1 not drawn): 3 tried, 0 answered, 3 did nothing, 2 not reached; 0 tried only after their disclosure was opened by a press; 2 tried only after a scroll inside their own panel; 0 presses on a row changed the page; 0 rows took focus. No verdict is made and no check hangs on this');
  });
  it('is read by an instrument that prints before it scrolls, and asks the browser whether a row is drawn',()=>{
    const tool=readFileSync(new URL('./row-input.mjs',import.meta.url),'utf8');
    for(const word of ['scrollPlan(','checkVisibility','details:not([open])','unscrolled'])expect(tool.includes(word),word).toBe(true);
  });
});

// Ruled by the lead, 5 December 2026, 7:50 AM MT: the tool may press the disclosure's head. The press is the visitor's (pointer down
// and up on the summary); nothing else outside a row is pressed. The opening is its own observation with its own line and is never
// counted as a row's answer. Each row's line says it was tried after the disclosure, by its name, was opened by a press. The screen
// is loaded fresh afterwards and the tool says so. Whether the head can take keyboard focus is said as a reading; no key is pressed.
describe('a row inside a closed disclosure',()=>{
  const panel={tag:'section',cls:'_pane_9',box:[1475,342,341,337],overflow:'auto',at:0,room:0};
  const hidden={mid:[1646,702],inside:true,top:{tag:'div',cls:'_w',words:'Model limits'},rowBox:[1475,679,341,46],panel,closedIn:'Recorded case clock',drawn:false};
  const after={mid:[1646,1247],inside:false,top:null,rowBox:[1475,1212,341,70],panel:{...panel,room:602},closedIn:null,drawn:true};
  const open={...rest,focus:'summary "Recorded case clock"',open:1},drew={...open,marks:[...rest.marks,line('source:x','held','source')]};
  const opening={name:'Recorded case clock',tabIndex:0,unopened:rest,opened:open,open:true,heard:true};
  const shown='the page showed 3 marks (1 lines, 1 dots, 1 others) and 2 sites in the drawn event (2 facing)';
  it('reads the opening as an observation of its own: before, after, what the opening alone did, the focus, and whether the head can take keyboard focus',()=>{
    expect(openingWords(opening)).toBe(`before the press: closed; ${shown} | after the press: open; ${shown} | the opening alone: no line or dot came or went, no site changed, the address stayed | `+
      'the focus after the press: summary "Recorded case clock"; things standing open: 0, then 1 | its head can take keyboard focus: yes (the browser gives it tabIndex 0); no key was pressed');
    expect(openingWords({...opening,opened:drew}).includes(' | the opening alone: line source:x came (held) | ')).toBe(true);
    expect(openingWords({...opening,tabIndex:-1}).endsWith('its head can take keyboard focus: no (the browser gives it tabIndex -1); no key was pressed')).toBe(true);
    expect(openingWords({...opening,opened:rest,open:false}).includes(' | after the press: still closed; ')).toBe(true);
  });
  const row=(words,steps,more={})=>({words,value:'1',named:[],lineAtRest:false,reach:'reached',steps,...more});
  const steps={rest:open,over:open,away:open,press:open},lit={rest:open,over:drew,away:open,press:open};
  const pages=[{code:'SY-2',atRest:rest,rows:[
      row('Shown',{rest,over:rest,away:rest,press:rest}),
      row('Friday',steps,{before:hidden,opening}),
      row('Mon 10:12',lit,{before:hidden,opening:{...opening,opened:drew}}),
      row('Thu 07:30',steps,{before:hidden,opening,after,scroll:{by:602,at:602,room:602,mid:[1646,645],unscrolled:open}}),
      row('Stuck',null,{before:hidden,opening:{...opening,opened:rest,open:false},reach:'not reached: the press on the head of its disclosure "Recorded case clock" did not open it'})]}];
  const r=inputOf(pages),body=inputLines(r,{built:'5294fe8',limits:'x'}).map(l=>l.slice(headOf('5294fe8').length));
  const said='its disclosure "Recorded case clock" was opened by a press on its head (pointer down and up); the row was tried after that';
  it('tries the row after the opening and says so on its line, by the disclosure\'s name; the screen is loaded fresh after it',()=>{
    expect(body).toContain('  SY-2 "Friday": '+beforeWords(hidden)+' | '+said+' | pointer over: nothing | pointer away: as it stood with the disclosure open | press: nothing | the screen was loaded fresh after it');
    expect(body).toContain('  SY-2 "Thu 07:30": '+beforeWords(hidden)+' | '+said+' | '+beforeWords(after,'after the opening, before any scroll: ')+
      ' | brought into view: its panel scrolled by 602 px (to 602 of 602 px); the row\'s middle now [1646, 645] | the scroll alone: nothing | pointer over: nothing | pointer away: as it stood with the disclosure open | press: nothing | the screen was loaded fresh after it');
    expect(beforeWords(after,'after the opening, before any scroll: ').startsWith('after the opening, before any scroll: nothing is on top: the row\'s middle [1646, 1247] is outside the picture; ')).toBe(true);
    expect(body).toContain('  SY-2 "Stuck": '+beforeWords(hidden)+' | not reached: the press on the head of its disclosure "Recorded case clock" did not open it | the screen was loaded fresh after it');
  });
  it('never counts the opening as a row\'s answer: a row answers only against the page as it stood with the disclosure open',()=>{
    // "Mon 10:12": the opening alone drew a line; the row is laid beside the page after the opening, and answered by its own pointer.
    expect(r.answered.map(x=>x.words)).toEqual(['Mon 10:12']);
    expect(r.answered[0].did.slice(2,5)).toEqual(['pointer over: line source:x came (held)','pointer away: as it stood with the disclosure open','press: nothing']);
    // "Friday": the opening changed the focus and what stands open; that is not the row's answer, and the row did nothing.
    expect(r.rows.find(x=>x.words==='Friday').answered).toBe(false);
    expect(r.counts).toEqual({screens:1,rows:5,notDrawn:4,tried:4,answered:1,nothing:3,notReached:1,afterScroll:1,afterOpening:3,openings:4,pressesChangedPage:0,focused:0});
  });
  it('does not count as the row\'s answer, nor as the opening\'s, the press taking the focus the opening had left on the head',()=>{
    // Seen in a real browser on BUILT 5294fe8: the press on the head leaves the focus on the head; the next press, on a row, sends it to the body.
    const left={rest:open,over:open,away:open,press:{...open,focus:'body'}};
    const one=inputOf([{code:'SY-2',atRest:rest,rows:[row('Friday',left,{before:hidden,opening}),row('Mon 10:12',{...left,press:{...open,focus:'a "Scar"'}},{before:hidden,opening})]}]);
    expect(one.rows[0].answered).toBe(false);
    expect(one.rows[0].did.at(-2)).toBe('press: nothing; the press took the focus the opening had left on the head, as a press on any thing that takes no focus does; not the row\'s answer');
    // Ruled by the lead, 5 December 2026, 8:26 AM MT: it is neither the row's answer nor the opening's.
    expect(one.rows[0].did.join(' | ')).not.toContain('that is the opening');
    // A press that sends the focus anywhere else is the row's.
    expect(one.rows[1].answered).toBe(true);
    expect(one.rows[1].did.at(-2)).toBe('press: nothing in the lines, dots, sites or address; the page changed: the focus moved from summary "Recorded case clock" to a "Scar"; the screen was loaded fresh after it');
    expect(one.counts.pressesChangedPage).toBe(1);
    // A row at rest is as it was: the focus going anywhere is a change of the page.
    const plain=inputOf([{code:'X',atRest:rest,rows:[row('A',{rest:open,over:open,away:open,press:{...open,focus:'body'}})]}]);
    expect(plain.rows[0].answered).toBe(true);
  });
  it('says when the disclosure\'s head had first to be brought into view inside its panel',()=>{
    const far={...opening,headScroll:{by:96,at:96,room:96}};
    expect(openingWords(far).startsWith('its head was first brought into view: its panel scrolled by 96 px (to 96 of 96 px) | before the press: closed; ')).toBe(true);
    const one=inputOf([{code:'HO-2',atRest:rest,rows:[row('Line 1',steps,{before:hidden,opening:far})]}]);
    expect(one.rows[0].did[1]).toBe('its disclosure "Recorded case clock" was opened by a press on its head (pointer down and up), the head first brought into view inside its panel; the row was tried after that');
  });
  it('gives the opening its own lines, one for each disclosure, and says when every press showed the same',()=>{
    const at=body.indexOf('disclosures opened by a press on their head: 1, by 4 presses, each on a fresh load, one for each row inside. An observation of its own: never counted as a row\'s answer, and nothing read after it is carried to a row at rest');
    expect(at).toBeGreaterThan(0);
    expect(body.slice(at+1,at+4)).toEqual([
      '  SY-2 "Recorded case clock", the press made for "Friday", "Thu 07:30": '+openingWords(opening),
      '  SY-2 "Recorded case clock", the press made for "Mon 10:12": '+openingWords({...opening,opened:drew}),
      '  SY-2 "Recorded case clock", the press made for "Stuck": '+openingWords({...opening,opened:rest,open:false})]);
    const same=inputLines(inputOf([{code:'PL-2',atRest:rest,rows:[row('Line 1',steps,{before:hidden,opening}),row('Line 2',steps,{before:hidden,opening})]}]),{built:'5294fe8',limits:'x'}).map(l=>l.slice(headOf('5294fe8').length));
    expect(same).toContain('  PL-2 "Recorded case clock", 2 presses, the same each time: '+openingWords(opening));
    expect(body.at(-1)).toBe('1 screens, 5 rows (1 drawn at rest, 4 not drawn): 4 tried, 1 answered, 3 did nothing, 1 not reached; 3 tried only after their disclosure was opened by a press; 1 tried only after a scroll inside their own panel; 0 presses on a row changed the page; 0 rows took focus. No verdict is made and no check hangs on this');
  });
  it('is pressed by an instrument that presses nothing else outside a row, and presses no key',()=>{
    const tool=readFileSync(new URL('./row-input.mjs',import.meta.url),'utf8');
    for(const word of ['.click(','keyboard.','dispatchEvent','.open=','setAttribute(','removeAttribute('])expect(tool.includes(word),word).toBe(false);
    for(const word of [':scope > summary','tabIndex','opening','headScroll'])expect(tool.includes(word),word).toBe(true);
    // The pointer goes down in two places and no more: on a row, and on a disclosure's head for a row inside it.
    expect(tool.split('mouse.down(').length-1).toBe(2);
  });
});
