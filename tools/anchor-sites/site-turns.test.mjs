// What the turned-view reading (site-turns.mjs) rests on, held here:
//   - the walk: which turns are asked, in which order, and how many pixels a drag is for one of them;
//   - the drag: a few pixels at a time, ending on the pixel asked, held still before it is let go, so nothing is thrown;
//   - the sense of a drag, read from the page and never assumed; rest, read from the page twice;
//   - the scene's word for a site (turned away, behind tissue, off the canvas, under a box of the page);
//   - way A, this tool's own model of the same word, and where the two differ: both are printed, neither is tuned;
//   - a word that flips inside one beat shows as a flip;
//   - a mark of the page over a site is printed with its tag and the nearest ancestor that carries a name, as the page gives them: nothing is guessed;
//   - the hand's travel and each seen site's travel are printed side by side;
//   - the tool asks the product for its readout and nothing else, edits nothing, and makes no pointer event of its own.
// The browser part runs only when it is asked for by this tool's own word, ANCHOR_SITES_BROWSER=1 (as page-boxes.test.mjs):
//   ANCHOR_SITES_BROWSER=1 npx vitest run tools/anchor-sites/site-turns.test.mjs
import {describe,expect,it} from 'vitest';
import {existsSync,mkdirSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {HOLD_MS,STRIDE_PX,carriedWords,changedKeys,differ,dragBy,dragOf,facingOf,findPress,flipOf,handOf,markedShapes,nearestHiding,perPxOf,reachOf,restOf,runsOf,sceneWord,senseOf,shapesOver,shortWay,sightOf,travelOf,turnsOf,whoseOf} from './site-turns-core.mjs';
import {paintedShapes,readPage} from './page-boxes.mjs';

describe('the walk',()=>{
  it('reads the radians a pixel of drag turns from the product\'s own source, and nothing when it is not there',()=>{
    expect(perPxOf('x;\nexport const TURN_RADIANS_PER_PX=.008;\ny')).toBe(.008);
    expect(perPxOf('export const OTHER=1;')).toBe(null);
    expect(perPxOf(readFileSync(new URL('../../src/core/visitor-runtime.ts',import.meta.url),'utf8'))).toBeGreaterThan(0);
  });
  it('keeps an angle between -180 (not reached) and 180',()=>{
    expect(shortWay(190)).toBe(-170);expect(shortWay(-190)).toBe(170);expect(shortWay(180)).toBe(180);expect(shortWay(-180)).toBe(180);expect(shortWay(360)).toBe(0);expect(shortWay(-46)).toBe(-46);
  });
  it('goes all round one way from home and ends at home again',()=>{
    expect(turnsOf({step:90})).toEqual([90,180,-90,0]);
    expect(turnsOf({step:10})).toHaveLength(36);
  });
  it('takes the finer turns into the same walk, each turn once',()=>{
    expect(turnsOf({step:90,fine:{from:-4,to:2,step:2}})).toEqual([2,90,180,-90,-4,-2,0]);
    const walk=turnsOf({step:10,fine:{from:-46,to:2,step:2}});
    expect(walk).toHaveLength(56);expect(new Set(walk).size).toBe(56);expect(walk.at(-1)).toBe(0);
    for(const deg of [-46,-44,-8,-6,2,10,180,-170])expect(walk).toContain(deg);
  });
  it('refuses a step that does not go all round, and a finer walk that goes nowhere',()=>{
    expect(()=>turnsOf({step:7})).toThrow(/360/);
    expect(()=>turnsOf({step:10,fine:{from:2,to:-46,step:2}})).toThrow(/finer/);
    expect(()=>turnsOf({step:10,fine:{from:-46,to:2,step:0}})).toThrow(/finer/);
  });
  it('a drag is whole pixels, the short way, and says where it should land',()=>{
    const d=dragOf(0,10,.008,1);
    expect(d.px).toBe(22);expect(d.lands).toBeCloseTo(22*.008*180/Math.PI,9);
    expect(dragOf(0,10,.008,-1).px).toBe(-22);
    expect(dragOf(175,-175,.008,1).px).toBe(22);
    expect(dragOf(10.084,10,.008,1).px).toBe(0);
  });
});

describe('the drag',()=>{
  const fake=()=>{const log=[];return {log,mouse:{move:async(x,y)=>{log.push(['move',x,y]);},down:async()=>{log.push(['down']);},up:async()=>{log.push(['up']);}},wait:async ms=>{log.push(['wait',ms]);}};};
  it('presses, moves a few pixels at a time and ends on the pixel asked, holds still, then lets go',async()=>{
    expect(STRIDE_PX).toBe(8);
    const f=fake();await dragBy(f.mouse,{from:[100,50],px:20,wait:f.wait});
    expect(f.log).toEqual([['move',100,50],['down'],['move',108,50],['move',116,50],['move',120,50],['wait',HOLD_MS],['up']]);
    const one=fake();await dragBy(one.mouse,{from:[100,50],px:3,wait:one.wait});
    expect(one.log.filter(e=>e[0]==='move')).toEqual([['move',100,50],['move',103,50]]);
  });
  it('goes left for a negative count, and up or down when asked',async()=>{
    const f=fake();await dragBy(f.mouse,{from:[100,50],px:-10,wait:f.wait});
    expect(f.log.filter(e=>e[0]==='move')).toEqual([['move',100,50],['move',92,50],['move',90,50]]);
    const g=fake();await dragBy(g.mouse,{from:[100,50],px:0,dy:-10,wait:g.wait});
    expect(g.log.filter(e=>e[0]==='move')).toEqual([['move',100,50],['move',100,42],['move',100,40]]);
  });
  it('a drag of nothing presses and lets go where it is',async()=>{
    const f=fake();await dragBy(f.mouse,{from:[100,50],px:0,wait:f.wait});
    expect(f.log).toEqual([['move',100,50],['down'],['wait',HOLD_MS],['up']]);
  });
  it('holds still longer than the stretch the product takes a throw from (heart-turn.ts, THROW_SAMPLE_MS)',()=>{
    const sample=Number(/export const THROW_SAMPLE_MS=([\d.]+);/.exec(readFileSync(new URL('../../src/core/heart-turn.ts',import.meta.url),'utf8'))[1]);
    expect(HOLD_MS).toBeGreaterThan(sample);
  });
});

describe('what the page says of the turn',()=>{
  it('the sense of a drag is read: up, down, or neither',()=>{
    const turned=22*.008*180/Math.PI;
    expect(senseOf(0,turned,22,.008)).toBe(1);
    expect(senseOf(0,-turned,22,.008)).toBe(-1);
    expect(senseOf(175,shortWay(175+turned),22,.008)).toBe(1);
    expect(senseOf(0,0,22,.008)).toBe(null);
    expect(senseOf(0,3,22,.008)).toBe(null);
    expect(senseOf(0,0,0,.008)).toBe(null);
  });
  it('rest is two reads that agree, both saying atRest',()=>{
    expect(restOf({azimuth:10,atRest:true},{azimuth:10,atRest:true}).atRest).toBe(true);
    expect(restOf({azimuth:10,atRest:true},{azimuth:10.2,atRest:true}).atRest).toBe(false);
    expect(restOf({azimuth:10,atRest:false},{azimuth:10,atRest:true}).atRest).toBe(false);
  });
  it('a readout with no atRest is not taken for rest',()=>{
    const r=restOf({azimuth:10},{azimuth:10});
    expect(r.atRest).toBe(false);expect(r.words).toMatch(/atRest/);
  });
  it('how far the turn reaches: the least and the greatest read, the sum of the turns, and whether that is all round',()=>{
    const round=reachOf([0,90,180,-90,0]);
    expect(round).toMatchObject({least:-90,greatest:180,sum:360,allRound:true});
    const stopped=reachOf([0,30,60,60,60]);
    expect(stopped).toMatchObject({least:0,greatest:60,sum:60,allRound:false});
  });
  it('what a drag changed in the readout: the keys, by their paths, without the ones set aside',()=>{
    const a={camera:{azimuth:0,elevation:0},light:{screen:[1,2]},scene:{drawn:4},anchors:[{id:'a',screen:[5,6]}]};
    const b={camera:{azimuth:0,elevation:3},light:{screen:[1,9]},scene:{drawn:5},anchors:[{id:'a',screen:[5,7]}]};
    expect(changedKeys(a,a)).toEqual([]);
    expect(changedKeys(a,b)).toEqual(['camera.elevation','light.screen.1','scene.drawn','anchors.0.screen.1']);
    expect(changedKeys(a,b,['light','scene.drawn'])).toEqual(['camera.elevation','anchors.0.screen.1']);
  });
});

describe('with the hand or against it',()=>{
  it('the sites that are seen all move left under a drag to the right: against the hand',()=>{
    expect(handOf(20,[-8.1,-7.5,-9])).toEqual({moves:'left',words:'to the LEFT on the page, AGAINST the hand'});
    expect(handOf(-20,[8.1,7.5])).toMatchObject({moves:'right',words:'to the RIGHT on the page, AGAINST the hand'});
  });
  it('all right under a drag to the right: with the hand',()=>{
    expect(handOf(20,[8.1,7.5])).toEqual({moves:'right',words:'to the RIGHT on the page, WITH the hand'});
  });
  it('some one way and some the other, or none at all, is said as it is',()=>{
    expect(handOf(20,[8.1,-7.5]).moves).toBe('both ways');
    expect(handOf(20,[0,0]).moves).toBe('nowhere');
    expect(handOf(20,[]).moves).toBe('nowhere');
  });
});

describe('facing, which a label obeys today, beside the word',()=>{
  it('the same at each frame read, or a flip shown frame by frame',()=>{
    expect(facingOf([{frame:0,facing:true},{frame:8,facing:true}])).toEqual({flips:false,line:'facing at each frame read'});
    expect(facingOf([{frame:0,facing:false},{frame:8,facing:false}])).toEqual({flips:false,line:'not facing at each frame read'});
    expect(facingOf([{frame:0,facing:true},{frame:8,facing:false}])).toEqual({flips:true,line:'FACING FLIPS inside the beat: frame 0 facing, frame 8 not facing'});
  });
});

describe('the scene\'s word for a site',()=>{
  const view={canvas:[100,0,400,300],window:[450,280],shapes:[]},on={id:'a',screen:[200,100],facing:true,visible:true};
  it('seen: it faces the eye, nothing is nearer, and it is on the canvas',()=>{
    expect(sceneWord(on,view)).toEqual({id:'a',known:true,seen:true,by:[],under:[],marks:[],facing:true,behind:false,off:false});
  });
  it('turned away is the scene\'s facing; behind tissue is its visible, said only of a site that faces',()=>{
    expect(sceneWord({...on,facing:false,visible:false},view)).toMatchObject({seen:false,by:['turned away'],behind:null});
    expect(sceneWord({...on,visible:false},view)).toMatchObject({seen:false,by:['behind tissue'],behind:true});
  });
  it('off the canvas: no place, outside the canvas box, or outside the window',()=>{
    expect(sceneWord({...on,screen:null},view)).toMatchObject({seen:false,by:['off the canvas'],off:true});
    expect(sceneWord({...on,screen:[99,100]},view)).toMatchObject({by:['off the canvas']});
    expect(sceneWord({...on,screen:[460,100]},view)).toMatchObject({by:['off the canvas']});
    expect(sceneWord({...on,screen:[200,290]},view)).toMatchObject({by:['off the canvas']});
    expect(sceneWord({...on,screen:[450,280]},view)).toMatchObject({seen:true});
  });
  it('under a box of the page: named, with what kind of paint it is; it is the page\'s, said beside the scene\'s word and not as it',()=>{
    const shapes=[{name:'aside.panel',kind:'ground',rect:[180,80,260,160]},{name:'p.note "Scar"',kind:'words',rect:[190,90,240,110]},{name:'div.far',kind:'ground',rect:[0,0,50,50]}];
    const w=sceneWord(on,{...view,shapes});
    expect(w.seen).toBe(true);expect(w.by).toEqual([]);expect(w.under).toEqual(['aside.panel (ground)','p.note "Scar" (words)']);
  });
  it('a site off the canvas is under no box: there is no place to look',()=>{
    expect(sceneWord({...on,screen:null},{...view,shapes:[{name:'aside.panel',kind:'ground',rect:[0,0,450,280]}]}).under).toEqual([]);
  });
  it('a point is under a box by the rule the picture is read by: the box grown by one pixel; a line by its stroke',()=>{
    const box=[{name:'b',kind:'ground',rect:[10,10,20,20]}],line=[{name:'l',kind:'line',points:[[0,0],[1,1],[2,2]],half:.5}];
    expect(shapesOver(box,[21,15])).toHaveLength(1);expect(shapesOver(box,[21.5,15])).toHaveLength(0);expect(shapesOver(box,[9,9])).toHaveLength(1);
    expect(shapesOver(line,[2,3.4])).toHaveLength(1);expect(shapesOver(line,[2,4])).toHaveLength(0);
  });
  it('a read that did not ask for visible is not a word: nothing is guessed',()=>{
    expect(sceneWord({...on,visible:null},view)).toMatchObject({known:false,seen:null});
  });
  it('more than one reason is each said, in one order',()=>{
    expect(sceneWord({...on,facing:false,visible:false,screen:[99,100]},view).by).toEqual(['turned away','off the canvas']);
  });
});

describe('way A, this tool\'s own model of the same word',()=>{
  // One site at the middle, its tissue facing +z. A triangle across the eye's line at height z.
  const across=z=>[-5,-5,z, 5,-5,z, 0,5,z],site={at:[0,0,0],normal:[0,0,1]};
  it('a site that faces the eye with nothing in front is neither away nor behind',()=>{
    expect(sightOf({eye:[0,0,100],...site,triangles:new Float64Array(0),slackMm:1})).toMatchObject({away:false,behind:false,cos:1,frontMm:null});
  });
  it('turned away: the tissue faces the other way; tissue is then not tried',()=>{
    expect(sightOf({eye:[0,0,-100],...site,triangles:new Float64Array(across(-5)),slackMm:1})).toMatchObject({away:true,behind:null});
  });
  it('behind tissue: drawn tissue on the line more than the slack nearer than the site',()=>{
    const s=sightOf({eye:[0,0,100],...site,triangles:new Float64Array(across(5)),slackMm:1});
    expect(s.behind).toBe(true);expect(s.frontMm).toBeCloseTo(5,9);
  });
  it('tissue within the slack of the site does not hide it, and tissue beyond the site never does',()=>{
    expect(sightOf({eye:[0,0,100],...site,triangles:new Float64Array(across(.9)),slackMm:1}).behind).toBe(false);
    expect(sightOf({eye:[0,0,100],...site,triangles:new Float64Array(across(-5)),slackMm:1}).behind).toBe(false);
    expect(sightOf({eye:[0,0,100],...site,triangles:new Float64Array(across(.9)),slackMm:.5}).behind).toBe(true);
  });
  it('tissue beside the line hides nothing',()=>{
    expect(sightOf({eye:[0,0,100],...site,triangles:new Float64Array([20,20,5, 30,20,5, 25,30,5]),slackMm:1}).behind).toBe(false);
  });
});

describe('where the scene and way A differ',()=>{
  const scene={id:'a',known:true,facing:true,behind:false,off:false},model={away:false,behind:false,off:false};
  it('the same word: nothing to print',()=>{expect(differ(scene,model)).toEqual([]);});
  it('each difference names the word and gives both sides',()=>{
    expect(differ({...scene,behind:true},model)).toEqual(['behind tissue: the scene says yes, way A says no']);
    expect(differ({...scene,facing:false,behind:null},model)).toEqual(['turned away: the scene says yes, way A says no']);
    expect(differ(scene,{...model,off:true})).toEqual(['off the canvas: the scene says no, way A says yes']);
  });
  it('behind tissue is compared only where both say the site faces the eye',()=>{
    expect(differ({...scene,facing:false,behind:null},{away:true,behind:null,off:false})).toEqual([]);
    expect(differ({...scene,facing:false,behind:null},{away:false,behind:true,off:false})).toEqual(['turned away: the scene says yes, way A says no']);
  });
  it('a word the scene did not give is said as not given',()=>{
    expect(differ({id:'a',known:false},model)).toEqual(['the scene gave no word (visible was not answered)']);
  });
});

describe('the table',()=>{
  const word=(seen,by=[])=>({seen,by});
  it('a word that flips inside one beat shows as a flip, frame by frame',()=>{
    const f=flipOf([{frame:0,...word(true)},{frame:8,...word(false,['behind tissue'])},{frame:16,...word(true)}]);
    expect(f.flips).toBe(true);expect(f.line).toBe('FLIPS inside the beat: frame 0 seen, frame 8 hidden (behind tissue), frame 16 seen');
    const g=flipOf([{frame:0,...word(false,['turned away'])},{frame:8,...word(false,['turned away'])}]);
    expect(g.flips).toBe(false);expect(g.line).toBe('hidden at each frame read (turned away)');
    expect(flipOf([{frame:0,...word(true)},{frame:8,...word(true)}]).line).toBe('seen at each frame read');
  });
  it('turns with the same word are joined in the order of the angle',()=>{
    expect(runsOf([{deg:-10,label:'hidden'},{deg:-8,label:'hidden'},{deg:-6,label:'seen'},{deg:0,label:'seen'},{deg:10,label:'hidden'}]))
      .toEqual([{from:-10,to:-8,label:'hidden'},{from:-6,to:0,label:'seen'},{from:10,to:10,label:'hidden'}]);
  });
  it('from home to the nearest hiding on either side: the first turn read hidden, and the last read seen before it',()=>{
    const rows=[-170,-90,-10,-8,-6,0,10,20,90,180].map(deg=>({deg,hidden:deg<=-8||deg>=20}));
    expect(nearestHiding(rows,0)).toEqual({positive:{hidden:20,lastSeen:10},negative:{hidden:-8,lastSeen:-6}});
    expect(nearestHiding(rows.map(r=>({...r,hidden:false})),0)).toEqual({positive:null,negative:null});
  });
  it('a site hidden at home is said so, not measured from',()=>{
    expect(nearestHiding([{deg:0,hidden:true},{deg:10,hidden:false}],0)).toEqual({positive:{hidden:0,lastSeen:null},negative:{hidden:0,lastSeen:null}});
  });
});

describe('whose mark lies over a site: as the page gives it, nothing guessed',()=>{
  const bare={tag:'line',id:'',classes:[],attrs:{}};
  const rec={name:'line',tag:'line',rect:[0,0,2,2],opacity:1,line:{points:[[0,0],[1,1],[2,2]],half:.5},own:bare,from:{tag:'div',id:'',classes:['labels','on'],attrs:{'data-layer':'hairlines'},above:2}};
  it('what an element carries is said as the page has it: tag, id, every class, and the attributes it is known by',()=>{
    expect(carriedWords({tag:'g',id:'a',classes:['b','c'],attrs:{'data-site':'speed-channel',role:'img'}})).toBe('g#a.b.c [data-site="speed-channel"] [role="img"]');
    expect(carriedWords(bare)).toBe('line');
  });
  it('a mark with no name of its own is printed with its tag and the nearest ancestor that carries one, and how far above it',()=>{
    expect(whoseOf(rec)).toBe('tag line, no name of its own; the nearest ancestor that carries a name: div.labels.on [data-layer="hairlines"], 2 above it');
  });
  it('a mark that carries a name is printed with it',()=>{
    expect(whoseOf({...rec,own:{...bare,classes:['hairline'],attrs:{'data-site':'wall-thinnest'}}})).toMatch(/^tag line, its own name: line\.hairline \[data-site="wall-thinnest"\]; the nearest ancestor/);
  });
  it('where no ancestor carries a name that is said, and where the page was not read for it that is said: no owner is guessed',()=>{
    expect(whoseOf({...rec,from:null})).toBe('tag line, no name of its own; no ancestor of it carries a name');
    expect(whoseOf({tag:'line'})).toBe('tag line; its name and its ancestors were not read');
    // Beyond the page's own names the line holds no word for an owner.
    expect(whoseOf({...rec,from:{tag:'div',id:'',classes:['x'],attrs:{},above:1}})).toBe('tag line, no name of its own; the nearest ancestor that carries a name: div.x, 1 above it');
  });
  it('each shape keeps the tag, the name and the ancestor of the record it was made from',()=>{
    const shapes=markedShapes([rec,{...rec,name:'p.note',tag:'p',line:null,ground:1,rect:[10,10,20,20],own:{tag:'p',id:'',classes:['note'],attrs:{}},from:null,texts:[],boxShadow:'none',textShadow:'none'}],paintedShapes);
    expect(shapes.map(s=>[s.name,s.kind,s.tag,s.from?.above??null])).toEqual([['line','line','line',2],['p.note','ground','p',null]]);
    expect(shapes[0].own).toEqual(bare);
  });
  it('the scene\'s word for a site names each mark over it that way, beside the scene\'s word and no part of it',()=>{
    const view={canvas:[0,0,100,100],window:[100,100],shapes:markedShapes([rec],paintedShapes)};
    const w=sceneWord({id:'s',facing:true,visible:true,screen:[1,1]},view);
    expect(w.seen).toBe(true);expect(w.under).toEqual(['line (line)']);
    expect(w.marks).toEqual(['line (line): tag line, no name of its own; the nearest ancestor that carries a name: div.labels.on [data-layer="hairlines"], 2 above it']);
  });
});

describe('the hand\'s travel and a site\'s, side by side',()=>{
  it('how far a site travelled on the page, across and down, and how far for one pixel of the hand along the hand\'s way',()=>{
    expect(travelOf([20,0],[1123.7,500],[1080.1,500])).toEqual({across:expect.closeTo(-43.6,6),down:0,forOne:expect.closeTo(-2.18,6)});
    expect(travelOf([20,0],[100,100],[120,100]).forOne).toBe(1);
    expect(travelOf([0,-40],[100,100],[100,100])).toEqual({across:0,down:0,forOne:0});
    expect(travelOf([0,-40],[100,100],[103,60]).forOne).toBe(1);
  });
  it('a hand that did not travel gives no figure for one pixel of it',()=>{
    expect(travelOf([0,0],[1,1],[2,2]).forOne).toBe(null);
  });
  it('the tool prints the hand\'s travel beside each seen site\'s, for the drag across and for the drag up',()=>{
    const text=readFileSync(new URL('./site-turns.mjs',import.meta.url),'utf8');
    expect(text).toMatch(/a drag up: the hand travelled/);expect(text).toMatch(/a drag across: the hand travelled/);expect(text).toMatch(/travelOf\(hand,/);
  });
});

describe('what the tool asks of the product',()=>{
  const read=name=>readFileSync(new URL(name,import.meta.url),'utf8'),text=()=>read('./site-turns.mjs'),both=()=>text()+read('./site-turns-core.mjs');
  it('the readout as it is today, anchors asked with {visible:true}, and no other door',()=>{
    expect(text()).toMatch(/priorbeatReadout\(\{visible:true\}\)/);
    expect(both()).not.toMatch(/__priorbeat|\.core\b|SceneCore/);
  });
  it('the turn is the driver\'s own pointer: no event is made in the page, no key is pressed, no control is asked',()=>{
    expect(text()).toMatch(/dragBy\(page\.mouse,/);
    expect(both()).not.toMatch(/dispatchEvent|new PointerEvent|new MouseEvent|new KeyboardEvent|keyboard\.|priorbeat:controls/);
  });
  it('it writes no file and removes none',()=>{
    expect(both()).not.toMatch(/writeFile|appendFile|rmSync|unlink|rmdir|\brm\b|screenshot/);
  });
  it('every line it prints says it is a reading and not a verdict',()=>{
    expect(text()).toMatch(/const HEAD='a reading, not a verdict: '/);
    expect(text()).not.toMatch(/console\.log\((?!HEAD\+)/);
  });
});

const chrome=process.env.CARDIAC_CHROME||'/opt/pplx-chromium/chrome',asked=process.env.ANCHOR_SITES_BROWSER==='1';
const html=`<!doctype html><meta charset="utf-8"><style>
 html,body{margin:0;background:#101418}
 #priorbeat-heart{position:absolute;left:0;top:0;width:400px;height:300px}
 canvas{position:absolute;left:0;top:0;width:400px;height:300px;touch-action:none}
 #panel{position:absolute;left:150px;top:100px;width:120px;height:120px;background:#345}
</style><div id="priorbeat-heart"><canvas width="400" height="300"></canvas></div><div id="panel"></div>
<script>window.heard=[];const c=document.querySelector('canvas');
for(const t of ['pointerdown','pointermove','pointerup'])c.addEventListener(t,e=>{if(t==='pointerdown')c.setPointerCapture(e.pointerId);
  if(t!=='pointermove'||e.buttons)window.heard.push({type:t,x:e.clientX,y:e.clientY,trusted:e.isTrusted,pointer:e.pointerType,at:e.timeStamp});});</script>`;

describe('the real-browser run and its word (site-turns)',()=>{
  it('says whether the real-browser run was asked for',()=>{
    console.log(asked?`ANCHOR_SITES_BROWSER=1: the real-browser test of the drag runs, with the browser at ${chrome}`
      :'ANCHOR_SITES_BROWSER is not 1: the real-browser test of the drag is SKIPPED. This is not the merge\'s run.');
    expect(typeof asked).toBe('boolean');
  });
});

describe.skipIf(!asked)('in a real browser, on a page made here (ANCHOR_SITES_BROWSER=1): the drag',()=>{
  it('is the browser\'s own pointer on the canvas itself, a few pixels at a time, held before it is let go',async()=>{
    expect(existsSync(chrome),`ANCHOR_SITES_BROWSER=1 asks for a real browser and none is at ${chrome}`).toBe(true);
    const {chromium}=await import('playwright-core');
    // The browser keeps a profile; it is given one folder that stays, so nothing is removed when the browser closes.
    const profile=join(tmpdir(),'anchor-sites-site-turns-test-profile');mkdirSync(profile,{recursive:true});
    const browser=await chromium.launchPersistentContext(profile,{executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],viewport:{width:500,height:400},deviceScaleFactor:1});
    try{
      const page=await browser.newPage();await page.setContent(html);
      const press=await page.evaluate(findPress,{room:30});
      expect(press).not.toBe(null);
      // The press is on the canvas itself: not under the panel, and with room to both sides inside the canvas.
      expect(press.x>=150&&press.x<=270&&press.y>=100&&press.y<=220).toBe(false);
      expect(press.x-30).toBeGreaterThanOrEqual(0);expect(press.x+30).toBeLessThanOrEqual(400);
      // Room asked to one side only is kept on that side; a drag longer than the canvas has no press.
      const far=await page.evaluate(findPress,{left:8,right:300});
      expect(far.x+300).toBeLessThanOrEqual(400);expect(far.x-8).toBeGreaterThanOrEqual(0);
      expect(await page.evaluate(findPress,{left:8,right:400})).toBe(null);
      await dragBy(page.mouse,{from:[press.x,press.y],px:22,wait:ms=>page.waitForTimeout(ms)});
      const heard=await page.evaluate(()=>window.heard);
      expect(heard[0].type).toBe('pointerdown');expect(heard.at(-1).type).toBe('pointerup');
      expect(heard.every(e=>e.trusted&&e.pointer==='mouse')).toBe(true);
      const moves=heard.filter(e=>e.type==='pointermove');
      expect(moves.map(e=>e.x-press.x)).toEqual([8,16,22]);
      expect(heard.at(-1).x-heard[0].x).toBe(22);
      expect(heard.at(-1).at-moves.at(-1).at).toBeGreaterThanOrEqual(HOLD_MS-5);
    }finally{await browser.close();}
  },60000);
  it('reads, for a mark with no name, its tag and the nearest ancestor that carries a name',async()=>{
    const {chromium}=await import('playwright-core');
    const profile=join(tmpdir(),'anchor-sites-site-turns-test-profile');mkdirSync(profile,{recursive:true});
    const browser=await chromium.launchPersistentContext(profile,{executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],viewport:{width:500,height:400},deviceScaleFactor:1});
    try{
      const page=await browser.newPage();
      await page.setContent(html.replace('<div id="panel"></div>',`<div class="labels on" data-layer="hairlines" style="position:absolute;left:0;top:0"><svg width="400" height="300"><g>
        <line x1="20" y1="20" x2="120" y2="60" stroke="#fff" stroke-width="1"/><circle class="dot" data-site="wall-thinnest" cx="120" cy="60" r="3" fill="#fff"/></g></svg></div>
        <svg width="50" height="50" style="position:absolute;left:300px;top:200px"><line x1="0" y1="0" x2="40" y2="40" stroke="#fff"/></svg>`));
      const shapes=markedShapes(await page.evaluate(readPage,{within:[0,0,500,400]}),paintedShapes);
      const line=shapesOver(shapes,[70,40]),dot=shapesOver(shapes,[120,60]).filter(s=>s.kind==='shape'),lone=shapesOver(shapes,[320,220]);
      expect(line.map(whoseOf)).toEqual(['tag line, no name of its own; the nearest ancestor that carries a name: div.labels.on [data-layer="hairlines"], 3 above it']);
      expect(dot.map(whoseOf)).toEqual(['tag circle, its own name: circle.dot [data-site="wall-thinnest"]; the nearest ancestor that carries a name: div.labels.on [data-layer="hairlines"], 3 above it']);
      // A line whose ancestors carry no name, up to the top of the page: said so, and no owner is given.
      expect(lone.map(whoseOf)).toEqual(['tag line, no name of its own; no ancestor of it carries a name']);
    }finally{await browser.close();}
  },60000);
  it('finds no press where a box of the page lies over the whole canvas',async()=>{
    const {chromium}=await import('playwright-core');
    const profile=join(tmpdir(),'anchor-sites-site-turns-test-profile');mkdirSync(profile,{recursive:true});
    const browser=await chromium.launchPersistentContext(profile,{executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage'],viewport:{width:500,height:400},deviceScaleFactor:1});
    try{
      const page=await browser.newPage();await page.setContent(html.replace('left:150px;top:100px;width:120px;height:120px','left:0;top:0;width:400px;height:300px'));
      expect(await page.evaluate(findPress,{room:30})).toBe(null);
    }finally{await browser.close();}
  },60000);
});
