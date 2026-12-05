// Tests of the rows-and-their-sites survey (row-sites.mjs). A survey, not a check: it judges nothing.
// Asked by the lead, 5 December 2026, 6:51 and 6:58 AM MT.
import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {SURVEY_CODE,caseKeyOf,endWordsOf,entriesOf,lineOfRow,pictureOf,siteOfRow,sitesOf,surveyLines,surveyOf,valueEntriesOf,owedOf,sizeNameOf,viewOf} from './row-sites-core.mjs';

const config={cases:{about:'words',wren:{
  patient:{caseNumber:{value:'C-0417',label:'Case'},pumpingStrength:{value:32,unit:'%',label:'Pumping strength now'}},
  wall:{thinnest:{value:2.1,unit:'mm',label:'Thinnest wall'}},
  channels:[{name:'Channel 1',anchor:'entrance',length:{value:34,unit:'mm',label:'long'}},{name:'Channel 2',length:{value:21,unit:'mm',label:'21 by 6 mm'}}],
  speeds:{channel1:{value:.29,unit:'m/s',label:'Signal speed in the channel'},healthy:{value:.65,unit:'m/s',label:'Signal speed, healthy muscle'}},
  keyFindings:[{label:'Pumping strength',values:['cases.wren.patient.pumpingStrength']}],
  sites:{list:[{id:'speed-healthy',value:'cases.wren.speeds.healthy'},{id:'speed-channel',value:'cases.wren.speeds.channel1'},{id:'entrance',value:'cases.wren.speeds.entrance'},{id:'wall-thinnest',value:'cases.wren.wall.thinnest'}]}},
  osei:{patient:{caseNumber:{value:'C-0419'}}}}};

describe('the config\'s word on a row',()=>{
  it('finds the case by the page\'s own case number',()=>{
    expect(caseKeyOf(config,'c-0417')).toBe('wren');expect(caseKeyOf(config,'C-0419')).toBe('osei');
    expect(caseKeyOf(config,'c-9999')).toBe(null);expect(caseKeyOf(config,'')).toBe(null);expect(caseKeyOf({},'c-0417')).toBe(null);
  });
  it('finds a row\'s entries by its words as written: a name or a label, nothing else',()=>{
    expect(entriesOf(config,'wren','Channel 1')).toEqual([{path:'cases.wren.channels[0]',by:'name',anchor:'entrance',values:[]}]);
    expect(entriesOf(config,'wren',' channel  2 ')).toEqual([{path:'cases.wren.channels[1]',by:'name',anchor:null,values:[]}]);
    expect(entriesOf(config,'wren','Pumping strength')).toEqual([{path:'cases.wren.keyFindings[0]',by:'label',anchor:null,values:['cases.wren.patient.pumpingStrength']}]);
    expect(entriesOf(config,'wren','Thinnest wall')).toEqual([{path:'cases.wren.wall.thinnest',by:'label',anchor:null,values:[]}]);
    // Words the config does not carry find nothing: no near match is made.
    expect(entriesOf(config,'wren','Speed in channel')).toEqual([]);expect(entriesOf(config,'wren','')).toEqual([]);expect(entriesOf(config,null,'Channel 1')).toEqual([]);
  });
  it('finds entries by a value as written, kept apart from the words',()=>{
    expect(valueEntriesOf(config,'wren','0.29 m/s').map(e=>e.path)).toEqual(['cases.wren.speeds.channel1']);
    expect(valueEntriesOf(config,'wren','32%').map(e=>e.path)).toEqual(['cases.wren.patient.pumpingStrength']);
    expect(valueEntriesOf(config,'wren','7 furlongs')).toEqual([]);expect(valueEntriesOf(config,'wren','')).toEqual([]);
  });
  it('lists the sites of a case',()=>{
    expect(sitesOf(config,'wren').map(s=>s.id)).toEqual(['speed-healthy','speed-channel','entrance','wall-thinnest']);
    expect(sitesOf(config,'wren')[1]).toEqual({id:'speed-channel',value:'cases.wren.speeds.channel1',path:'cases.wren.sites.list[1]'});
    expect(sitesOf(config,'osei')).toEqual([]);expect(sitesOf(config,null)).toEqual([]);
  });
  it('says which site the config names for a row: by the entry\'s anchor, or by a site whose value is the entry',()=>{
    expect(siteOfRow(config,'wren',{words:'Channel 1',value:'34 × 9 mm'}).named).toEqual([{id:'entrance',by:'cases.wren.channels[0].anchor',listed:true}]);
    expect(siteOfRow(config,'wren',{words:'Thinnest wall',value:'2.1 mm'}).named).toEqual([{id:'wall-thinnest',by:'cases.wren.sites.list[3].value = cases.wren.wall.thinnest',listed:true}]);
    expect(siteOfRow(config,'wren',{words:'Channel 2',value:'21 × 6 mm'}).named).toEqual([]);
    // No entry by its words: the value's entries are given apart, and name no site for the row.
    const speed=siteOfRow(config,'wren',{words:'Speed in channel',value:'0.29 m/s'});
    expect(speed.entries).toEqual([]);expect(speed.named).toEqual([]);expect(speed.byValue).toEqual([{path:'cases.wren.speeds.channel1',sites:['speed-channel']}]);
    // A row with an entry by its words is not looked up by value.
    expect(siteOfRow(config,'wren',{words:'Channel 1',value:'0.29 m/s'}).byValue).toEqual([]);
    // An anchor that is in no list of sites is said so.
    const loose={cases:{wren:{...config.cases.wren,channels:[{name:'Channel 1',anchor:'nowhere'}]}}};
    expect(siteOfRow(loose,'wren',{words:'Channel 1'}).named).toEqual([{id:'nowhere',by:'cases.wren.channels[0].anchor',listed:false}]);
  });
});

describe('the page\'s line from a row',()=>{
  const marks=[{id:'source:entrance',part:'line',kind:'source',state:'held',x1:1182.41,y1:661.23,x2:1472.05,y2:535.98},{id:'source:entrance',part:'dot',kind:'source'},
    {id:'speed-channel',part:'line',kind:'label',x1:1,y1:2,x2:3,y2:4}];
  it('is the line the page marks with the row\'s own source',()=>{
    expect(lineOfRow({source:null},marks)).toEqual({marked:false,drawn:false});
    expect(lineOfRow({source:'wall-thinnest'},marks)).toEqual({marked:true,drawn:false});
    expect(lineOfRow({source:'entrance'},marks)).toEqual({marked:true,drawn:true,id:'source:entrance',state:'held',heartEnd:[1182.41,661.23],rowEnd:[1472.05,535.98],endBy:'the line\'s first point'});
    // A label's line is not a row's.
    expect(lineOfRow({source:'speed-channel'},marks).drawn).toBe(false);
  });
  it('takes for the heart\'s end the end nearest the site\'s point in the scene\'s drawn event',()=>{
    const l=lineOfRow({source:'entrance'},marks,[{id:'entrance',screen:[1470,536]}]);
    expect(l.heartEnd).toEqual([1472.05,535.98]);expect(l.rowEnd).toEqual([1182.41,661.23]);expect(l.endBy).toBe('the end nearest the site\'s point in the drawn event');
    expect(lineOfRow({source:'entrance'},marks,[{id:'entrance',screen:[1182,661]}]).heartEnd).toEqual([1182.41,661.23]);
  });
});

describe('where a line\'s far end lies',()=>{
  it('says on the heart\'s own pixels or off them, and on which layer\'s own cells where that can be said',()=>{
    expect(endWordsOf({px:null})).toBe('outside the picture');
    expect(endWordsOf({px:[1182,661],onHeart:false})).toBe('off the heart\'s own pixels (pixel [1182, 661])');
    expect(endWordsOf({px:[1182,661],onHeart:true,placed:false,reason:'no place on the chart'})).toBe('on the heart\'s own pixels (pixel [1182, 661]); its chart cell is not found: no place on the chart; the layer is not said');
    expect(endWordsOf({px:[1182,661],onHeart:true,placed:true,cell:[40,12],name:'channel 1, its entrance',scar:false,channels:true}))
      .toBe('on the heart\'s own pixels (pixel [1182, 661]); chart cell [40, 12], channel 1, its entrance; on the Channels layer\'s own cells, not on the Scar layer\'s');
    expect(endWordsOf({px:[5,6],onHeart:true,placed:true,cell:[1,2],name:'dead, over the main chamber',scar:true,channels:false}))
      .toBe('on the heart\'s own pixels (pixel [5, 6]); chart cell [1, 2], dead, over the main chamber; on the Scar layer\'s own cells, not on the Channels layer\'s');
    expect(endWordsOf({px:[5,6],onHeart:true,placed:true,cell:[1,2],name:'healthy',scar:false,channels:false}))
      .toBe('on the heart\'s own pixels (pixel [5, 6]); chart cell [1, 2], healthy; on neither the Scar layer\'s own cells nor the Channels layer\'s');
  });
});

describe('the survey',()=>{
  const pages=[
    {code:'FI-3',address:'case/c-0417/findings/rhythm/channels/',case:'c-0417',state:'channels',ready:true,anchors:[{id:'speed-healthy',screen:[1,1]}],marks:[],
      rows:[{words:'Channel 1',value:'34 mm × 9 mm',source:null},{words:'Channel 2',value:'21 mm × 6 mm',source:null}]},
    {code:'FI-4',address:'case/c-0417/findings/rhythm/wave/',case:'c-0417',state:'wave',ready:true,anchors:[{id:'speed-healthy',screen:[5,5]},{id:'entrance',screen:[10,10]}],
      marks:[{id:'source:entrance',part:'line',kind:'source',state:'held',x1:10,y1:10,x2:90,y2:20},{id:'source:loose',part:'line',kind:'source',state:'held',x1:30,y1:30,x2:90,y2:40},
        {id:'speed-healthy',part:'line',kind:'label',x1:5,y1:5,x2:6,y2:9}],
      rows:[{words:'Channel 1',value:'34 × 9 mm',source:'entrance'},{words:'Odd row',value:'1',source:'loose'},{words:'Thinnest wall',value:'2.1 mm',source:null},{words:'Speed in channel',value:'0.29 m/s',source:null}],
      ends:{0:'on the heart\'s own pixels; made-up words'}},
    {code:'IN-2',address:'cases/',case:'',state:'rest',ready:true,anchors:[],marks:[],rows:[]}];
  const s=surveyOf(config,pages);
  it('gives every row its site by the config and its line by the page',()=>{
    expect(s.screens.map(x=>[x.code,x.caseKey,x.rows.length])).toEqual([['FI-3','wren',2],['FI-4','wren',4],['IN-2',null,0]]);
    const [ch1,odd,wall,speed]=s.screens[1].rows;
    expect([ch1.site.named.map(n=>n.id),ch1.line.drawn,ch1.line.heartEnd,ch1.end]).toEqual([['entrance'],true,[10,10],'on the heart\'s own pixels; made-up words']);
    expect([odd.site.named,odd.line.drawn,odd.end]).toEqual([[],true,null]);
    expect([wall.site.named.map(n=>n.id),wall.line.drawn]).toEqual([['wall-thinnest'],false]);
    expect([speed.site.named,speed.site.byValue]).toEqual([[],[{path:'cases.wren.speeds.channel1',sites:['speed-channel']}]]);
  });
  it('lists the rows that draw a line with no site named, and the sites no row draws to',()=>{
    expect(s.lineNoSite).toEqual([{screen:'FI-4',words:'Odd row',source:'loose'}]);
    expect(s.sitesNoRow.map(x=>x.id)).toEqual(['speed-healthy','speed-channel','wall-thinnest']);
    // Beside each: the screens whose drawn event carries it, and the screens where a label's line goes to it.
    expect(s.sitesNoRow[0]).toEqual({id:'speed-healthy',case:'wren',carried:['FI-3','FI-4'],labelled:['FI-4']});
    expect(s.sitesNoRow[2]).toEqual({id:'wall-thinnest',case:'wren',carried:[],labelled:[]});
  });
  it('counts the rows the config names a site for and the page draws no line from at rest: NOT READ AT REST',()=>{
    expect(s.notReadAtRest).toEqual([{screen:'FI-3',words:'Channel 1',sites:['entrance']},{screen:'FI-4',words:'Thinnest wall',sites:['wall-thinnest']}]);
    expect(s.counts).toEqual({screens:3,rows:6,notDrawn:0,lines:2,named:3,notReadAtRest:2});
  });
  it('prints a survey: every line headed so, the limits named, no verdict, and its own exit code',()=>{
    const out=surveyLines(s,{limits:'one size, frame 0, PIN camera, software drawing'});
    for(const l of out)expect(l.startsWith('survey, nothing judged: '),l.slice(0,50)).toBe(true);
    expect(SURVEY_CODE).toBe(4);
    expect(out[0]).toBe('survey, nothing judged: limits: one size, frame 0, PIN camera, software drawing');
    expect(out).toContain('survey, nothing judged: FI-4, state "wave", case c-0417 (cases.wren): 4 rows; the drawn event carries: speed-healthy, entrance');
    expect(out).toContain('survey, nothing judged:   row "Channel 1" = "34 × 9 mm": config: cases.wren.channels[0] (by name); site named: entrance (cases.wren.channels[0].anchor); line at rest: yes, from [10.00, 10.00] at the heart to [90.00, 20.00] at the row (the end nearest the site\'s point in the drawn event); the heart\'s end: on the heart\'s own pixels; made-up words; where it lies at rest: not read');
    expect(out).toContain('survey, nothing judged:   row "Thinnest wall" = "2.1 mm": config: cases.wren.wall.thinnest (by label); site named: wall-thinnest (cases.wren.sites.list[3].value = cases.wren.wall.thinnest); line at rest: no; NOT READ AT REST; where it lies at rest: not read');
    expect(out).toContain('survey, nothing judged:   row "Speed in channel" = "0.29 m/s": config: no entry by these words; by its value only: cases.wren.speeds.channel1 (site speed-channel); site named: none; line at rest: no; where it lies at rest: not read');
    expect(out).toContain('survey, nothing judged:   row "Odd row" = "1": config: no entry by these words; site named: none; line at rest: yes, from [30.00, 30.00] at the heart to [90.00, 40.00] at the row (the line\'s first point); the heart\'s end: not read; where it lies at rest: not read');
    expect(out).toContain('survey, nothing judged: IN-2, state "rest", no case: 0 rows; the drawn event carries: none');
    expect(out).toContain('survey, nothing judged: rows that draw a line with no site named in the config: 1: FI-4 "Odd row" (source loose)');
    expect(out).toContain('survey, nothing judged: sites named in the config that no row draws to: 3: speed-healthy (cases.wren; drawn event on FI-3, FI-4; a label\'s line on FI-4); speed-channel (cases.wren; drawn event on no screen; a label\'s line on no screen); wall-thinnest (cases.wren; drawn event on no screen; a label\'s line on no screen)');
    expect(out).toContain('survey, nothing judged: NOT READ AT REST (the config names a site, the page at rest draws no line; nothing was pressed and no pointer moved): 2: FI-3 "Channel 1" (entrance); FI-4 "Thinnest wall" (wall-thinnest)');
    expect(out.at(-1)).toBe('survey, nothing judged: 3 screens, 6 rows drawn at rest and 0 not drawn (6 in the page), 2 lines from a row at rest, 3 rows with a site named, 2 NOT READ AT REST. No verdict is made and no check hangs on this');
  });
  it('is run by an instrument that presses nothing, moves no pointer and leaves with the survey\'s code',()=>{
    const tool=readFileSync(new URL('./row-sites.mjs',import.meta.url),'utf8');
    expect(tool.includes('process.exitCode=SURVEY_CODE')).toBe(true);
    for(const word of ['.click(','.hover(','mouse.','keyboard.','.tap(','dispatchEvent'])expect(tool.includes(word),word).toBe(false);
    expect(tool.includes("'one size, frame '+frame+', PIN camera, software drawing'")).toBe(true);
  });
});

// The row finder's mend. Ordered by the lead, 5 December 2026, 7:50 AM MT: a row that is not drawn is listed apart, with the name
// of what hides it, and is not counted as a row at rest; the count prints both numbers. The fault was this tool's: a row inside a
// closed disclosure has a box and a style, and was counted as a row at rest (14 of 132 on BUILT 5294fe8).
describe('a row that is in the page and not drawn',()=>{
  const pages=[
    {code:'PL-2',address:'case/c-0417/plan/lines/',case:'c-0417',state:'lines',ready:true,anchors:[],marks:[],
      rows:[{words:'Lines',value:'2',source:null},{words:'Thinnest wall',value:'2.1 mm',source:null}],
      notDrawn:[{words:'Channel 1',value:'34 mm',source:null,hiddenBy:'a closed disclosure ("Inspect the lines")'},{words:'Line 2',value:'21 mm',source:null,hiddenBy:'not found: the browser says it is not drawn'}]},
    {code:'IN-2',address:'cases/',case:'',state:'rest',ready:true,anchors:[],marks:[],rows:[]}];
  const s=surveyOf(config,pages),out=surveyLines(s,{limits:'x'}).map(l=>l.slice('survey, nothing judged: '.length));
  it('is listed apart with the name of what hides it, and is not counted as a row at rest',()=>{
    expect(s.screens[0].rows.map(r=>r.words)).toEqual(['Lines','Thinnest wall']);
    expect(s.screens[0].notDrawn.map(r=>[r.words,r.hiddenBy,r.site.named.map(n=>n.id)])).toEqual([['Channel 1','a closed disclosure ("Inspect the lines")',['entrance']],['Line 2','not found: the browser says it is not drawn',[]]]);
    expect(s.notDrawn).toEqual([{screen:'PL-2',words:'Channel 1',hiddenBy:'a closed disclosure ("Inspect the lines")',sites:['entrance']},{screen:'PL-2',words:'Line 2',hiddenBy:'not found: the browser says it is not drawn',sites:[]}]);
    // It is no row at rest: it is not NOT READ AT REST, it draws no line, and it is in no count of rows at rest.
    expect(s.notReadAtRest.map(x=>x.words)).toEqual(['Thinnest wall']);
    expect(s.counts).toEqual({screens:2,rows:2,notDrawn:2,lines:0,named:1,notReadAtRest:1});
  });
  it('prints both numbers: on the screen\'s line, and in the count',()=>{
    expect(out).toContain('PL-2, state "lines", case c-0417 (cases.wren): 2 rows drawn at rest and 2 not drawn; the drawn event carries: none');
    expect(out).toContain('  not drawn, and not counted as a row at rest: "Channel 1" = "34 mm": hidden by a closed disclosure ("Inspect the lines"); site named: entrance');
    expect(out).toContain('  not drawn, and not counted as a row at rest: "Line 2" = "21 mm": hidden by: not found: the browser says it is not drawn; site named: none');
    expect(out).toContain('IN-2, state "rest", no case: 0 rows; the drawn event carries: none');
    expect(out).toContain('rows in the page that are not drawn at rest (listed apart; not counted as rows at rest): 2: PL-2 "Channel 1" (a closed disclosure ("Inspect the lines"); site named: entrance); PL-2 "Line 2" (not found: the browser says it is not drawn)');
    expect(out.at(-1)).toBe('2 screens, 2 rows drawn at rest and 2 not drawn (4 in the page), 0 lines from a row at rest, 1 rows with a site named, 1 NOT READ AT REST. No verdict is made and no check hangs on this');
  });
  it('is told from a row at rest by the browser\'s own word, and what hides it is named by the closed disclosure\'s head',()=>{
    const tool=readFileSync(new URL('./row-sites.mjs',import.meta.url),'utf8');
    for(const word of ['checkVisibility','details:not([open])',':scope > summary','notDrawn'])expect(tool.includes(word),word).toBe(true);
  });
});

// Asked by the lead, 5 December 2026, 8:44 AM MT: say, at each size, whether the scene had stepped its picture down when the
// page was read (the labels are known to blink at a step). The scene's own readout says it: quality.fallbackStep and quality.log.
describe('the scene\'s picture when a screen was read',()=>{
  const none={version:2,canvas:{pixelRatio:1},quality:{tier:'full',fallbackStep:0,log:[]}};
  const two={version:2,canvas:{pixelRatio:.75},quality:{tier:'full',fallbackStep:2,log:[{step:1,kind:'reflection-size',from:1024,to:512,atFrame:181},{step:2,kind:'pixel-ratio',from:1,to:.75,atFrame:362}]}};
  it('is read from the scene\'s own readout: the steps taken, each as the scene logs it, and the pixel ratio',()=>{
    expect(pictureOf(none)).toEqual({read:true,steps:0,log:[],pixelRatio:1,tier:'full'});
    expect(pictureOf(two)).toEqual({read:true,steps:2,log:['reflection-size 1024 to 512 at frame 181','pixel-ratio 1 to 0.75 at frame 362'],pixelRatio:.75,tier:'full'});
  });
  it('is not read where the page gives no readout, or a readout that does not say: never taken for "not stepped down"',()=>{
    expect(pictureOf(null)).toEqual({read:false});
    expect(pictureOf({version:2,canvas:{pixelRatio:1}})).toEqual({read:false});
    expect(pictureOf({version:2,canvas:{pixelRatio:1},quality:{log:[]}})).toEqual({read:false});
    // The log and the count must agree, or it is not read.
    expect(pictureOf({version:2,canvas:{pixelRatio:1},quality:{fallbackStep:1,log:[]}})).toEqual({read:false});
  });
  it('is printed in one line of the survey, by screen, and changes no other line and no count',()=>{
    const page=(code,readout)=>({code,address:'x/',case:'',state:'rest',ready:true,anchors:[],marks:[],rows:[],...(readout===undefined?{}:{picture:pictureOf(readout)})});
    const pages=[page('A',none),page('B',two),page('C',null),page('D',none),page('E')];
    const s=surveyOf(config,pages),out=surveyLines(s,{limits:'x'}).map(l=>l.slice('survey, nothing judged: '.length));
    expect(s.picture).toEqual({read:3,stepped:[{screen:'B',steps:2,log:['reflection-size 1024 to 512 at frame 181','pixel-ratio 1 to 0.75 at frame 362'],pixelRatio:.75}],notStepped:['A','D'],notRead:['C','E']});
    expect(out.at(-3)).toBe('the scene\'s picture when each screen was read (the scene\'s own readout, the steps of its frame-rate fallback): stepped down on 1 of 5 screens: B (2 steps: reflection-size 1024 to 512 at frame 181, pixel-ratio 1 to 0.75 at frame 362; pixel ratio then 0.75); not stepped down on 2: A, D; not read on 2 (the page gave no readout that says): C, E');
    expect(out.at(-1)).toBe('5 screens, 0 rows drawn at rest and 0 not drawn (0 in the page), 0 lines from a row at rest, 0 rows with a site named, 0 NOT READ AT REST. No verdict is made and no check hangs on this');
    expect(out).toContain('A, state "rest", no case: 0 rows; the drawn event carries: none');
    // Ordered by the lead, 9:00 AM MT: per screen, the steps (their count, and the tier) are printed with the reading.
    const under=code=>out[out.findIndex(l=>l.startsWith(code+', state'))+1];
    expect(under('A')).toBe('  the scene\'s picture when this screen was read: 0 steps, tier "full", pixel ratio 1');
    expect(under('B')).toBe('  the scene\'s picture when this screen was read: 2 steps (reflection-size 1024 to 512 at frame 181, pixel-ratio 1 to 0.75 at frame 362), tier "full", pixel ratio 0.75');
    expect(under('C')).toBe('  the scene\'s picture when this screen was read: not read (the page gave no readout that says)');
    expect(under('E')).toBe('  the scene\'s picture when this screen was read: not read (the page gave no readout that says)');
    expect(s.screens.map(x=>x.picture.read)).toEqual([true,true,false,true,false]);
    const clean=surveyLines(surveyOf(config,[page('A',none),page('D',none)]),{limits:'x'}).map(l=>l.slice('survey, nothing judged: '.length));
    expect(clean.at(-3)).toBe('the scene\'s picture when each screen was read (the scene\'s own readout, the steps of its frame-rate fallback): stepped down on 0 of 2 screens; not stepped down on 2: A, D; not read on 0');
  });
  it('is carried from the page by the instrument: the readout\'s quality, kept with the screen',()=>{
    const tool=readFileSync(new URL('./row-sites.mjs',import.meta.url),'utf8');
    for(const word of ['quality:r.quality','picture:pictureOf(read.readout)'])expect(tool.includes(word),word).toBe(true);
  });
});

// Ordered by the lead, 5 December 2026, 9:00 AM MT: for each row drawn at rest, one of three words: in the window; in a scrolling
// box but outside what that box shows at rest; outside the window. And one count line. Why: "drawn at rest" is the browser's word
// and does not mean "in view" (on BUILT efa3a01 at 834x1194 the rows of the bottom sheet's foot lie below what the sheet shows).
describe('where a row drawn at rest lies',()=>{
  const window=[800,600],sheet={scrolls:true,box:[0,400,800,200],name:'div.sheetBody'},fixed={scrolls:false,box:[0,0,100,100],name:'div.strip'};
  const IN='in the window',BOX='in a scrolling box but outside what that box shows at rest',OUT='outside the window';
  it('is one of three words, by the middle of the row\'s own box',()=>{
    expect(viewOf({box:[10,10,100,20],window,clips:[]})).toEqual({word:IN,cut:false});
    expect(viewOf({box:[10,700,100,20],window,clips:[]})).toEqual({word:OUT,cut:false});
    expect(viewOf({box:[900,10,100,20],window,clips:[]})).toEqual({word:OUT,cut:false});
    // Inside a scrolling box, and inside what the box shows: in the window.
    expect(viewOf({box:[10,450,100,20],window,clips:[sheet]})).toEqual({word:IN,cut:false});
    // Inside a scrolling box and below what it shows. It is also below the window; the box is named first, since the box is what a visitor would move.
    expect(viewOf({box:[10,900,100,20],window,clips:[sheet]})).toEqual({word:BOX,cut:false,by:'div.sheetBody'});
    // Below what the box shows and still inside the window's own edges: the box hides it all the same.
    expect(viewOf({box:[10,300,100,20],window,clips:[sheet]})).toEqual({word:BOX,cut:false,by:'div.sheetBody'});
    // The box shows it, and the box itself hangs out of the window there.
    expect(viewOf({box:[10,650,100,20],window,clips:[{scrolls:true,box:[0,400,800,400],name:'div.tall'}]})).toEqual({word:OUT,cut:false});
    // The nearest box that hides it is named.
    expect(viewOf({box:[10,900,100,20],window,clips:[{scrolls:true,box:[0,850,800,20],name:'div.inner'},sheet]})).toEqual({word:BOX,cut:false,by:'div.inner'});
  });
  // Ordered by the lead, 9:19 AM MT: where a row is cut at an edge, its line names the box that cuts, which edge, and the px hidden.
  it('says so where an edge cuts the row, with the box that cuts, which edge and the px hidden; the word is still that of its middle',()=>{
    const win='the window';
    expect(viewOf({box:[10,590,100,20],window,clips:[]})).toEqual({word:OUT,cut:true,cuts:[{edge:'bottom',by:win,px:10,of:20,scrolls:'not read'}]});
    expect(viewOf({box:[10,585,100,20],window,clips:[]})).toEqual({word:IN,cut:true,cuts:[{edge:'bottom',by:win,px:5,of:20,scrolls:'not read'}]});
    // The sheet's lower edge and the window's are one line here: the nearest box that hides the most at that edge is named.
    expect(viewOf({box:[10,585,100,20],window,clips:[sheet]})).toEqual({word:IN,cut:true,cuts:[{edge:'bottom',by:'div.sheetBody',px:5,of:20,scrolls:'scrolls'}]});
    expect(viewOf({box:[10,595,100,20],window,clips:[sheet]})).toEqual({word:BOX,cut:true,by:'div.sheetBody',cuts:[{edge:'bottom',by:'div.sheetBody',px:15,of:20,scrolls:'scrolls'}]});
    // A box round the row hides less than the window does at the same edge: the window is named, with the larger number.
    expect(viewOf({box:[10,590,100,20],window,clips:[{scrolls:true,box:[0,400,800,205],name:'div.tall'}]})).toEqual({word:OUT,cut:true,cuts:[{edge:'bottom',by:win,px:10,of:20,scrolls:'not read'}]});
    // Two edges at once, each named: top, right, bottom, left in that order.
    expect(viewOf({box:[-10,395,100,20],window,clips:[sheet]})).toEqual({word:IN,cut:true,cuts:[{edge:'top',by:'div.sheetBody',px:5,of:20,scrolls:'scrolls'},{edge:'left',by:'div.sheetBody',px:10,of:100,scrolls:'scrolls'}]});
    // Ordered by the lead, 9:25 AM MT: the line also says of the box that cuts whether it scrolls: "scrolls", "does not scroll" or
    // "not read". The window's own scrolling is not read by this tool, and a box that does not say is not read either.
    expect(viewOf({box:[10,95,80,20],window,clips:[fixed]}).cuts).toEqual([{edge:'bottom',by:'div.strip',px:15,of:20,scrolls:'does not scroll'}]);
    expect(viewOf({box:[10,95,80,20],window,clips:[{box:[0,0,100,100],name:'div.mute'}]}).cuts).toEqual([{edge:'bottom',by:'div.mute',px:15,of:20,scrolls:'not read'}]);
    // A row that no edge cuts, or that is hidden whole, has no such list.
    expect(viewOf({box:[10,10,100,20],window,clips:[]})).toEqual({word:IN,cut:false});
    expect(viewOf({box:[10,900,100,20],window,clips:[sheet]})).toEqual({word:BOX,cut:false,by:'div.sheetBody'});
  });
  it('gives none of the three where it cannot: a box that cuts the row off and does not scroll, or no box read',()=>{
    expect(viewOf({box:[10,300,100,20],window,clips:[fixed]})).toEqual({word:'none of the three: cut off by a box that does not scroll',cut:false,by:'div.strip'});
    expect(viewOf(undefined)).toEqual({word:'not read'});
    expect(viewOf({box:[10,10,0,0],window,clips:[]})).toEqual({word:'not read'});
    expect(viewOf({box:[10,10,100,20],clips:[]})).toEqual({word:'not read'});
  });
  const at=(box,clips=[])=>({box,clips});
  const pages=[{code:'A',address:'x/',case:'',state:'rest',ready:true,anchors:[],marks:[],window,
    rows:[{words:'One',value:'1',source:null,at:at([10,10,100,20])},{words:'Two',value:'2',source:null,at:at([10,900,100,20],[sheet])},{words:'Three',value:'3',source:null,at:at([10,595,100,20],[sheet])},
      {words:'Four',value:'4',source:null,at:at([10,700,100,20])},{words:'Five',value:'5',source:null,at:at([10,300,100,20],[fixed])},{words:'Six',value:'6',source:null}],
    notDrawn:[{words:'Seven',value:'7',source:null,hiddenBy:'a closed disclosure ("Head")'}]}];
  const s=surveyOf(config,pages),out=surveyLines(s,{limits:'x'}).map(l=>l.slice('survey, nothing judged: '.length));
  it('is printed at the end of each row\'s line, with the name of the box where a box hides it',()=>{
    const tail=words=>out.find(l=>l.startsWith(`  row "${words}"`)).split('; where it lies at rest: ')[1];
    expect(['One','Two','Three','Four','Five','Six'].map(tail)).toEqual([IN,BOX+' (the box: div.sheetBody)',BOX+' (the box: div.sheetBody), cut at an edge (the bottom edge of div.sheetBody (scrolls) hides 15.0 px of its 20.0 px height)',OUT,
      'none of the three: cut off by a box that does not scroll (the box: div.strip)','not read']);
    const two=surveyLines(surveyOf(config,[{...pages[0],rows:[{words:'Wide',value:'1',source:null,at:at([-10,395,100,20],[sheet])}],notDrawn:[]}]),{limits:'x'}).find(l=>l.includes('row "Wide"'));
    expect(two.split('; where it lies at rest: ')[1]).toBe(IN+', cut at an edge (the top edge of div.sheetBody (scrolls) hides 5.0 px of its 20.0 px height; the left edge of div.sheetBody (scrolls) hides 10.0 px of its 100.0 px width)');
    const low=p=>surveyLines(surveyOf(config,[{...pages[0],rows:[{words:'Low',value:'1',source:null,at:p}],notDrawn:[]}]),{limits:'x'}).find(l=>l.includes('row "Low"')).split(', cut at an edge ')[1];
    expect(low(at([10,95,80,20],[fixed]))).toBe('(the bottom edge of div.strip (does not scroll) hides 15.0 px of its 20.0 px height)');
    expect(low(at([10,590,100,20]))).toBe('(the bottom edge of the window (scrolls: not read) hides 10.0 px of its 20.0 px height)');
    // A row that is not drawn is no row at rest and is given no such word.
    expect(out.find(l=>l.includes('"Seven"')).includes('where it lies')).toBe(false);
  });
  it('is counted in one line, and moves no other count',()=>{
    expect(s.view).toEqual({rows:6,inWindow:1,inBox:2,outside:1,none:1,notRead:1,cut:1});
    expect(out.at(-2)).toBe('where the 6 rows drawn at rest lie (each row\'s own box, its words and its value together, by its middle; what lies on top of it is not asked): 1 in the window; 2 in a scrolling box but outside what that box shows at rest; 1 outside the window; 1 none of the three; 1 not read; an edge cuts 1 of the 6');
    expect(out.at(-1)).toBe('1 screens, 6 rows drawn at rest and 1 not drawn (7 in the page), 0 lines from a row at rest, 0 rows with a site named, 0 NOT READ AT REST. No verdict is made and no check hangs on this');
    expect(s.counts).toEqual({screens:1,rows:6,notDrawn:1,lines:0,named:0,notReadAtRest:0});
  });
  it('is read by the instrument from the page as it stands: each row\'s box, the boxes round it that cut, the window; nothing is moved',()=>{
    const tool=readFileSync(new URL('./row-sites.mjs',import.meta.url),'utf8');
    for(const word of ['at:atOf(','window:read.window','overflowX','overflowY','clientWidth','clientHeight'])expect(tool.includes(word),word).toBe(true);
    for(const word of ['.click(','.hover(','mouse.','keyboard.','.tap(','dispatchEvent','scrollTo','scrollBy','scrollIntoView','scrollTop=','scrollLeft=','.wheel('])expect(tool.includes(word),word).toBe(false);
  });
});

// Ordered by the lead, 5 December 2026, 9:25 AM MT: beside each of the five rows the tool says the ruling's word, from a table in
// the tool's own data that names its source; one line counts the rows that owe a row line and draw none, and the rows that owe
// none and draw one. Exit codes stay as they are; nothing is loosened. The ruling: "A panel's row owes a line at rest only when
// it is the lit row, names a site, lies in the window at rest, and the size is wide or medium."
describe('the ruling on which rows owe a line at rest',()=>{
  const table=JSON.parse(readFileSync(new URL('./row-lines-owed.json',import.meta.url),'utf8'));
  const ROW='owes a row line',LABEL='its label owes the line',NONE='owes none at this size';
  const IN={word:'in the window',cut:false},BOX={word:'in a scrolling box but outside what that box shows at rest',cut:false,by:'div.sheetBody'};
  it('is held in the tool\'s own data, each row with a source that is named: K1, or a drawing\'s file and hash prefix',()=>{
    expect(table.rows.map(r=>[r.screen,r.words,r.owes,r.source])).toEqual([['FI-1','Thinnest wall','label','Round 6 FI-1b'],['FI-3','Channel 1','row','Round 5 FI-3'],
      ['FI-4','Channel 1','row','K1'],['FI-4','Thinnest wall','label','K1'],['FI-5','Thinnest wall','label','Round 6 FI-5']]);
    expect(table.sizes).toEqual(['wide','medium']);
    expect(table.sources.K1).toEqual({standing:'approved picture',file:'references/approved/Cardiac Platform - Round 5 K1 - 1672x941.png',sha256Prefix:'fab1ba64cb6ca33b'});
    for(const r of table.rows){const src=table.sources[r.source];expect(src.file.endsWith('.png')&&/^[0-9a-f]{16}$/.test(src.sha256Prefix)&&['approved picture','drawing'].includes(src.standing),r.source).toBe(true);}
    expect(Object.entries(table.sources).filter(([,v])=>v.standing==='approved picture').map(([k])=>k)).toEqual(['K1']);
  });
  it('names the size by the config\'s own sizes, and by nothing else',()=>{
    const sizes={wide:{width:1920,height:1080},medium:{width:1280,height:800},phone:{width:390,height:844}};
    expect([sizeNameOf(sizes,1920,1080),sizeNameOf(sizes,1280,800),sizeNameOf(sizes,390,844),sizeNameOf(sizes,1600,900),sizeNameOf(undefined,1920,1080)]).toEqual(['wide','medium','phone',null,null]);
  });
  const ask=(screen,words,more={})=>owedOf(table,{screen,words,named:true,view:IN,sizeName:'wide',sourcesOk:{},...more});
  it('gives a row the ruling\'s word: a row line only for a row the table calls a row, with a site named, in the window, at wide or medium',()=>{
    const k1='K1 (approved picture, SHA-256 prefix fab1ba64cb6ca33b)';
    expect(ask('FI-4','Channel 1')).toEqual({ruled:true,word:ROW,source:k1});
    expect(ask('FI-4','channel  1',{sizeName:'medium'}).word).toBe(ROW);
    expect(ask('FI-3','Channel 1')).toEqual({ruled:true,word:ROW,source:'Round 5 FI-3 (drawing, references/drafts/Cardiac Platform - Round 5 FI-3 - 1672x941.png, SHA-256 prefix 9b1421d1247642db)'});
    expect(ask('FI-4','Channel 1',{sizeName:'tablet'})).toEqual({ruled:true,word:NONE,why:'the size is tablet, not wide or medium',source:k1});
    expect(ask('FI-4','Channel 1',{view:BOX})).toEqual({ruled:true,word:NONE,why:'the row does not lie in the window at rest',source:k1});
    expect(ask('FI-4','Channel 1',{named:false})).toEqual({ruled:true,word:NONE,why:'the config names no site for the row',source:k1});
    // Every reason is given, in the rule's own order.
    expect(ask('FI-4','Channel 1',{named:false,view:BOX,sizeName:'phone'}).why).toBe('the config names no site for the row; the row does not lie in the window at rest; the size is phone, not wide or medium');
  });
  // Ruled by the lead, 9:41 AM MT: at wide and medium a label's row reads "its label owes the line". At tablet and phone the
  // label is not ruled yet, and the tool says no more than the ruling does: its own word, not "not said".
  const UNRULED='owes none as a row; whether its label owes a line at this size is not ruled (the lead, owed)';
  it('gives a row whose line belongs to a label its own word at wide and medium, and at tablet and phone says the label is not ruled',()=>{
    for(const [sizeName,word] of [['wide',LABEL],['medium',LABEL],['tablet',UNRULED],['phone',UNRULED],[null,'not said: the size is none of the config\'s sizes']])
      for(const [screen,src] of [['FI-1','Round 6 FI-1b'],['FI-4','K1'],['FI-5','Round 6 FI-5']]){
        const got=ask(screen,'Thinnest wall',{sizeName,view:BOX});expect([got.ruled,got.word,got.source.startsWith(src+' ('),Object.keys(got).sort()]).toEqual([true,word,true,['ruled','source','word']]);}
  });
  it('says nothing it cannot: no row in the table, a size that is none of the config\'s, a source that is not the file the tree holds',()=>{
    expect(ask('FI-2','Dense scar')).toEqual({ruled:false});
    expect(ask('FI-5','Channel 1')).toEqual({ruled:false});
    expect(ask('FI-4','Channel 1',{sizeName:null}).word).toBe('not said: the size is none of the config\'s sizes');
    expect(ask('FI-4','Channel 1',{sourcesOk:{K1:false}}).word).toBe('not said: the table\'s source is not the file this tree holds');
    expect(ask('FI-4','Thinnest wall',{sourcesOk:{K1:false}}).word).toBe('not said: the table\'s source is not the file this tree holds');
    expect(ask('FI-4','Channel 1',{sourcesOk:{K1:true}}).word).toBe(ROW);
  });
  const at=box=>({box,clips:[]}),line=(id,kind)=>({id:kind==='source'?'source:'+id:id,part:'line',kind,state:'held',x1:10,y1:10,x2:90,y2:20});
  const page=(code,rows,marks=[])=>({code,address:'x/',case:'c-0417',state:'rest',ready:true,anchors:[],marks,window:[800,600],rows});
  const pages=[
    page('FI-1',[{words:'Thinnest wall',value:'2.1 mm',source:null,at:at([10,10,100,20])}],[line('wall-thinnest','label')]),
    page('FI-3',[{words:'Channel 1',value:'34 mm × 9 mm',source:'entrance',at:at([10,10,100,20])},{words:'Channel 2',value:'21 mm × 6 mm',source:null,at:at([10,40,100,20])}]),
    page('FI-4',[{words:'Channel 1',value:'34 × 9 mm',source:'entrance',at:at([10,10,100,20])},{words:'Thinnest wall',value:'2.1 mm',source:'wall-thinnest',at:at([10,40,100,20])}],
      [line('entrance','source'),line('wall-thinnest','source')])];
  const run=(sizeName,list=pages)=>{const s=surveyOf(config,list,{owed:{table,sizeName,sourcesOk:{}}});return {s,out:surveyLines(s,{limits:'x'}).map(l=>l.slice('survey, nothing judged: '.length))};};
  it('is printed beside each row it names, with its source; a label\'s row also says whether a label\'s line goes to its site',()=>{
    const {out}=run('wide'),tail=(code,words)=>out.slice(out.findIndex(l=>l.startsWith(code+', state'))).find(l=>l.startsWith(`  row "${words}"`)).split('; the ruling: ')[1];
    expect(tail('FI-3','Channel 1')).toBe('owes a row line (source: Round 5 FI-3 (drawing, references/drafts/Cardiac Platform - Round 5 FI-3 - 1672x941.png, SHA-256 prefix 9b1421d1247642db))');
    expect(tail('FI-4','Channel 1')).toBe('owes a row line (source: K1 (approved picture, SHA-256 prefix fab1ba64cb6ca33b))');
    expect(tail('FI-4','Thinnest wall')).toBe('its label owes the line (source: K1 (approved picture, SHA-256 prefix fab1ba64cb6ca33b)); a label\'s line to wall-thinnest at rest: no');
    expect(tail('FI-1','Thinnest wall')).toBe('its label owes the line (source: Round 6 FI-1b (drawing, references/drafts/Cardiac Platform - Round 6 FI-1b - 1672x941.png, SHA-256 prefix a77f11db147e560a)); a label\'s line to wall-thinnest at rest: yes');
    // A row the table does not name carries no such words; a row with a site named and no ruling would say so.
    expect(tail('FI-3','Channel 2')).toBe(undefined);
    const stray=run('wide',[page('FI-9',[{words:'Thinnest wall',value:'2.1 mm',source:null,at:at([10,10,100,20])}])]).out;
    expect(stray.find(l=>l.startsWith('  row "Thinnest wall"')).split('; the ruling: ')[1]).toBe('none for this row');
    const tabletRows=run('tablet').out,from=tabletRows.findIndex(l=>l.startsWith('FI-4, state'));
    expect(tabletRows.slice(from).find(l=>l.startsWith('  row "Thinnest wall"')).split('; the ruling: ')[1])
      .toBe('owes none as a row; whether its label owes a line at this size is not ruled (the lead, owed) (source: K1 (approved picture, SHA-256 prefix fab1ba64cb6ca33b)); a label\'s line to wall-thinnest at rest: no');
    expect(run('tablet').out.find(l=>l.includes('row "Channel 1" = "34 × 9 mm"')).split('; the ruling: ')[1]).toBe('owes none at this size (the size is tablet, not wide or medium; source: K1 (approved picture, SHA-256 prefix fab1ba64cb6ca33b))');
  });
  it('is counted in one line: the rows that owe a row line and draw none, and the rows that owe none and draw one',()=>{
    const wide=run('wide');
    expect(wide.s.owed).toEqual({sizeName:'wide',ruledBy:'the lead, 5 December 2026, 9:25 AM MT',oweRow:2,oweRowDrawNone:[{screen:'FI-3',words:'Channel 1'}],oweNone:2,byLabel:2,bySize:0,labelNotRuled:0,
      oweNoneDrawOne:[{screen:'FI-4',words:'Thinnest wall'}],labelNoLine:[{screen:'FI-4',words:'Thinnest wall'}],notSaid:[],noRuling:[],notAtRest:[]});
    expect(wide.out.at(-2)).toBe('the ruling on which rows owe a line at rest (row-lines-owed.json: the lead, 5 December 2026, 9:25 AM MT; which row is the lit one is taken from that table and is not read on the page), at the size "wide": 2 rows owe a row line and 1 of them draws none: FI-3 "Channel 1"; '
      +'2 rows owe none as rows (2 by "its label owes the line", 0 by "owes none at this size", 0 by "whether its label owes a line at this size is not ruled") and 1 of them draws one: FI-4 "Thinnest wall"; '
      +'of the 2 rows whose label owes the line, 1 has no label\'s line drawn: FI-4 "Thinnest wall"; 0 not said; 0 rows with a site named and no ruling; 0 of the table\'s rows are not rows at rest on the screens read');
    // The line's own words say the limit: "lit" is the table's word, not a thing read on the page (the lead, 9:27 AM MT).
    expect(run('wide',pages.slice(0,1)).out.at(-2).includes('0 rows owe a row line and 0 of them draw none; 1 rows owe none as rows')).toBe(true);
    expect(surveyLines(surveyOf(config,pages,{owed:{table,sizeName:null,sourcesOk:{}}}),{limits:'x'}).at(-2).includes(', at a size that is none of the config\'s sizes: 0 rows owe a row line')).toBe(true);
    const tablet=run('tablet');
    expect([tablet.s.owed.oweRow,tablet.s.owed.oweNone,tablet.s.owed.byLabel,tablet.s.owed.bySize,tablet.s.owed.labelNotRuled,tablet.s.owed.labelNoLine,tablet.s.owed.notSaid,tablet.s.owed.oweNoneDrawOne])
      .toEqual([0,4,0,2,2,[],[],[{screen:'FI-4',words:'Channel 1'},{screen:'FI-4',words:'Thinnest wall'}]]);
    expect(tablet.out.at(-2).includes('4 rows owe none as rows (0 by "its label owes the line", 2 by "owes none at this size", 2 by "whether its label owes a line at this size is not ruled") and 2 of them draw one: FI-4 "Channel 1", FI-4 "Thinnest wall"; '
      +'of the 0 rows whose label owes the line, 0 have no label\'s line drawn; 0 not said;')).toBe(true);
    // A row of the table that is not a row at rest on a screen that was read is listed; a screen that was not read is not asked about.
    const gone=run('wide',[page('FI-4',[{words:'Channel 1',value:'34 × 9 mm',source:null,at:at([10,10,100,20])}])]);
    expect(gone.s.owed.notAtRest).toEqual([{screen:'FI-4',words:'Thinnest wall'}]);
    expect(gone.out.at(-2).endsWith('1 of the table\'s rows are not rows at rest on the screens read: FI-4 "Thinnest wall"')).toBe(true);
  });
  it('moves no other line and no count, makes no verdict, and is left out where no table is given',()=>{
    const {s,out}=run('wide'),bare=surveyOf(config,pages),plain=surveyLines(bare,{limits:'x'}).map(l=>l.slice('survey, nothing judged: '.length));
    expect(s.counts).toEqual(bare.counts);expect(bare.owed).toBe(undefined);
    expect(out.at(-1)).toBe(plain.at(-1));expect(out.length).toBe(plain.length+1);
    expect(plain.some(l=>l.includes('the ruling'))).toBe(false);
    expect(SURVEY_CODE).toBe(4);
  });
  it('is read by the instrument with its sources checked against the files of the tree it stands in',()=>{
    const tool=readFileSync(new URL('./row-sites.mjs',import.meta.url),'utf8');
    for(const word of ['row-lines-owed.json','createHash(\'sha256\')','sha256Prefix','sizeNameOf(M.config.layout.sizes,vw,vh)','owed:{table','process.exitCode=SURVEY_CODE'])expect(tool.includes(word),word).toBe(true);
    expect((tool.match(/process\.exit\(/g)??[]).length).toBe(1);
  });
});
