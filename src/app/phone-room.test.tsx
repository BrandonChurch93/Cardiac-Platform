import React from 'react';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {afterEach,expect,it,vi} from 'vitest';
import {addresses,config,demo} from './routes';
import {wallBookReducer} from './wallPoint';
import {emptyBook} from './caseSession';
import {CaseContext} from './SessionPanels';
import {phoneKeys} from './phoneKeys';
import {PhoneHead} from './PhoneHead';
import {PhoneSheet} from './PhoneSheet';
import {LayerMarks} from './LayerMarks';
import {BeatLine,BeatFacts} from './BeatLine';
import {beatHeld,beatSetup,createBeat,speeds} from './beat';
import {reducedMotion} from './phoneMotion';
import {reducedMotion as sharedReducedMotion} from '../core/reduced-motion';
import {BEAT_LENGTH_MS} from '../core/beat-length';
import {layerNames,schematic} from './Wave';
import {sheetMotion,springPath,settledWithin} from './phoneMotion';

vi.mock('./useBand',()=>({useBand:()=>'sheet'}));
// The case gallery reads a store that has no server snapshot; its own smoke
// (verify-phone-lists.mjs) covers it in a browser. Here a stand-in marks its place.
vi.mock('./CaseRail',async load=>({...await load<typeof import('./CaseRail')>(),CaseRail:({list}:{list:unknown[]})=><div role="region" aria-label="Case gallery" data-cards={list.length}/>}));
const {Workspace}=await import('./Workspace');
afterEach(()=>{vi.unstubAllGlobals()});

const smoke=['FI-4','PL-2','PL-4','TW-3','HO-3','IN-1','PO-1','SY-3'];
function screen(code:string){
  const found=[...addresses.values()].find(r=>r.kind==='screen'&&r.screen.code===code&&(!r.screen.case||r.patient?.slug===demo.slug));
  if(!found||found.kind!=='screen')throw Error(code);
  const book=wallBookReducer(emptyBook(),{type:'enter',code});
  return render(<CaseContext.Provider value={{book,dispatch:()=>{}}}><Workspace screen={found.screen} patient={found.patient}
    dockedTools={false} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/></CaseContext.Provider>);
}
const count=(h:string,re:RegExp)=>[...h.matchAll(re)].length;

it('reads its numbers from config and names a key that is absent',()=>{
  const k=phoneKeys();
  expect(k).toEqual({heartTopShare:config.layout.phone.heartTopShare,sheetRestTopShare:config.layout.phone.sheetRestTopShare,
    heartAimShare:config.layout.phone.heartAimShare,heartMinShare:config.layout.phone.heartMinShare,minTouchPx:config.layout.minTouchPx});
  expect(()=>phoneKeys({layout:{phone:{heartTopShare:0.55},minTouchPx:44}})).toThrow('layout.phone.sheetRestTopShare');
  expect(()=>phoneKeys({layout:{phone:{heartTopShare:0.55,sheetRestTopShare:0.7,heartAimShare:0.4},minTouchPx:44}})).toThrow('layout.phone.heartMinShare');
  expect(()=>phoneKeys({layout:{phone:{heartTopShare:0.55,sheetRestTopShare:0.7,heartAimShare:0.4,heartMinShare:{phone:0.2}},minTouchPx:44}})).toThrow('layout.phone.heartMinShare.tablet');
});
it('takes every time and curve of the sheet from the motion table',()=>{
  const row=(n:number)=>config.motion.interactions.find(r=>r.n===n)!;
  expect(sheetMotion.rise.ms).toBe((row(1).ms as {open:number}).open);
  expect(sheetMotion.lower.ms).toBe((row(2).ms as {close:number}).close);
  expect(sheetMotion.settle.ms).toBe((row(7).ms as {settle:number}).settle);
  expect(sheetMotion.fadeMs).toBe(config.motion.reduced.fadeMs);
  expect(sheetMotion.coastHalfLifeMs).toBe(config.motion.tokens['F-coast'].halfLifeMs);
  expect(sheetMotion.lower.easing).toBe('cubic-bezier('+config.motion.tokens['E-in'].values.join(',')+')');
  expect(sheetMotion.rise.easing).toMatch(/^linear\(0,/);expect(sheetMotion.rise.easing).toMatch(/,1\)$/);
  // The panel spring: one slight bounce, then settled.
  const path=springPath(config.motion.tokens['S-panel'],200);
  expect(path[0]).toBe(0);expect(path.at(-1)).toBe(1);
  expect(Math.max(...path)).toBeGreaterThan(1);expect(Math.max(...path)).toBeLessThan(1.05);
  expect(Math.abs(path.at(-2)!-1)).toBeLessThan(settledWithin*2);
});
it('draws the head: brand, the index as a named icon, the name and age over the case number and the Demo data mark',()=>{
  const stages=['Cases','Twin','Findings','Plan','Handoff'].map(label=>({label,href:'/'+label,current:label==='Findings'}));
  const views=['Rhythm','Flow','Structure'].map(label=>({label,href:'/'+label,current:label==='Rhythm'}));
  const h=render(<PhoneHead patient={demo} stages={stages} views={views} open={()=>{}}/>);
  expect(h).toMatch(/^<header[^>]*data-layout-role="chrome"/);
  expect(h).toContain('aria-label="'+config.brand.name+' home"');
  // The index button holds a drawing and no words; its name is for screen readers.
  expect(h).toMatch(/<button type="button"[^>]*aria-haspopup="dialog" aria-label="Screen index"><svg[^>]*aria-hidden="true">.*?<\/svg><\/button>/);
  expect(h).toContain('data-head-name="true">'+demo.patient+', '+demo.age+'</span>');
  expect(h).toContain('data-head-case="true">'+config.cases.demoCase+'</span>');
  expect(h.indexOf('data-head-name')).toBeLessThan(h.indexOf('data-head-case'));
  expect(h.indexOf('data-head-case')).toBeLessThan(h.indexOf('data-layout-role="notice"'));
  expect([...h.matchAll(/<a href="\/(\w+)"( aria-current="(step|page)")?>/g)].map(m=>m[1]+(m[3]?':'+m[3]:''))).toEqual(['Cases','Twin','Findings:step','Plan','Handoff','Rhythm:page','Flow','Structure']);
  // Without a case there is no name and no case number on the page; without views, no third row.
  const bare=render(<PhoneHead stages={stages} views={[]} open={()=>{}}/>);
  expect(bare).not.toContain('data-head-name');expect(bare).not.toContain('data-head-case');expect(bare).not.toContain('Findings views');
  expect(bare).toContain('data-layout-role="notice"');
});
it('draws one mark for each layer the Layers panel lists, in its order, as controls in the room',()=>{
  const h=render(<LayerMarks layers={layerNames.map(name=>({name,icon:<svg/>}))}/>);
  expect([...h.matchAll(/<button type="button" aria-pressed="true">.*?<i aria-hidden="true"><\/i>(\w+)<\/span><\/button>/g)].map(m=>m[1])).toEqual(layerNames);
  expect(h).toMatch(/^<div[^>]*role="group" aria-label="Layers" data-layer-marks="5">/);
  expect(h).not.toContain('data-layout-role');expect(h).not.toMatch(/<h\d|<section|<aside/);
});
it('draws the bottom line in one row on one axis, with the rate only where the record has one',()=>{
  const beat=createBeat(beatSetup(demo)),w=config.cases.wren;
  const h=render(<BeatLine beat={beat} trace={schematic}/>);
  expect(h).toMatch(/^<section[^>]*aria-label="Wave playback" data-beat-line="playing" data-layout-role="chrome"/);
  expect(h).toContain('aria-label="Pause wave"');expect(h).not.toContain('Play wave');
  expect(h).toMatch(new RegExp('<input type="range" min="0" max="'+w.patient.beatLength.value+'" step="1" aria-valuetext="'+w.playhead.position.value+' of '+w.patient.beatLength.value+' ms"'));
  // The trace and the scrubber share one label box: one time axis.
  expect(h).toMatch(/<label[^>]*>(?:(?!<\/label>).)*<svg(?:(?!<\/label>).)*<input type="range"(?:(?!<\/label>).)*<\/label>/);
  expect(h).toContain('data-beat-rate="true">'+w.patient.restingRate.value+' '+w.patient.restingRate.unit+'</span>');
  expect([...h.matchAll(/<option value="([\d.]+)"/g)].map(m=>+m[1])).toEqual(speeds);expect(speeds[0]).toBe(w.playhead.speed.value);
  const other=config.cases.list.find(p=>p.data!=='wren')!,plain=createBeat(beatSetup(other));
  const bare=render(<BeatLine beat={plain} trace={schematic}/>);
  expect(bare).not.toContain('data-beat-rate');expect(bare).not.toContain('bpm');
  // One beat length (the lead's order C, 6:14 PM): the scene's own, in both branches,
  // unrounded; the page shows it in whole milliseconds.
  expect(plain.setup.duration).toBe(BEAT_LENGTH_MS);expect(beatSetup(demo).duration).toBe(BEAT_LENGTH_MS);
  expect(BEAT_LENGTH_MS).toBe(60000/config.heart.beat.restBpm);expect(Math.round(BEAT_LENGTH_MS)).toBe(w.patient.beatLength.value);
  expect(bare).toContain('max="'+w.patient.beatLength.value+'"');
  expect(readFileSync(new URL('./beat.ts',import.meta.url),'utf8')).toMatch(/import \{BEAT_LENGTH_MS\} from '\.\.\/core\/beat-length';/);
  expect(render(<BeatLine beat={createBeat(beatSetup())} trace={schematic}/>)).not.toContain('bpm');
  // What the wide transport says beside its trace stands in the sheet.
  const facts=render(<BeatFacts beat={beat}/>);
  for(const words of ['Lead II, schematic',w.playhead.position.value+' ms','0 to '+w.patient.beatLength.value+' ms','Resting rate'])expect(facts).toContain(words);
  expect(render(<BeatFacts beat={plain}/>)).not.toContain('Resting rate');
});
it('sends the scene exactly the four payloads the wave transport sends',()=>{
  const sent:unknown[]=[];
  vi.stubGlobal('document',{getElementById:(id:string)=>id==='priorbeat-heart'?{dispatchEvent:(e:CustomEvent)=>{expect(e.type).toBe('priorbeat:controls');expect(e.bubbles).toBe(true);sent.push(e.detail);return true}}:null});
  vi.stubGlobal('requestAnimationFrame',()=>1);vi.stubGlobal('cancelAnimationFrame',()=>{});
  const beat=createBeat(beatSetup(demo)),w=config.cases.wren;
  beat.play(true);beat.setSpeed(1);beat.seek(400);beat.seek(99999);beat.stop();
  expect(sent).toEqual([
    {transport:'play',positionMs:w.playhead.position.value,speed:w.playhead.speed.value},
    {speed:1},
    // One move of the scrubber is one message: the stop and the place together.
    {transport:'pause',positionMs:400,speed:1},
    {transport:'pause',positionMs:w.patient.beatLength.value,speed:1},
  ]);
  expect(beat.read()).toEqual({position:w.patient.beatLength.value,speed:1,playing:false});
});
// The lead's order of 4 December, 6:14 PM: "on an ordinary visit every screen's beat
// line starts PLAYING when it mounts. The Wren case starts from its playhead (212 ms at
// 0.25x, config playhead.position and playhead.speed); every other case from 0 at 1x.
// The app sends its play event at mount and the button reads Pause. Under ?studyFrame
// and in the film: held and silent, exactly as today."
const heartHost=(sent:unknown[],ready:boolean)=>{
  const heard:Record<string,()=>void>={};
  const host={dataset:ready?{heartReady:'true'}:{},dispatchEvent:(e:CustomEvent)=>{sent.push(e.detail);return true},
    addEventListener:(type:string,tell:()=>void)=>{heard[type]=tell},removeEventListener:(type:string)=>{delete heard[type]}};
  vi.stubGlobal('document',{getElementById:(id:string)=>id==='priorbeat-heart'?host:null});
  vi.stubGlobal('requestAnimationFrame',()=>1);vi.stubGlobal('cancelAnimationFrame',()=>{});
  return heard;
};
it('starts playing when its line mounts on an ordinary visit, and says so to the scene once',()=>{
  const sent:unknown[]=[],w=config.cases.wren;heartHost(sent,true);
  expect(beatHeld('')).toBe(false);
  const beat=createBeat(beatSetup(demo),false);
  // Before the line has mounted it already reads as running: no picture of it says Play.
  expect(beat.read()).toEqual({position:w.playhead.position.value,speed:w.playhead.speed.value,playing:true});
  const h=render(<BeatLine beat={beat} trace={schematic}/>);
  expect(h).toContain('data-beat-line="playing"');expect(h).toContain('aria-label="Pause wave"');
  expect(sent).toEqual([]);
  beat.start();beat.start();
  expect(sent).toEqual([{transport:'play',positionMs:w.playhead.position.value,speed:w.playhead.speed.value}]);
  // Every other case, and a screen with no case: from 0 at full speed.
  for(const patient of [config.cases.list.find(p=>p.data!=='wren')!,undefined]){
    const plain:unknown[]=[];heartHost(plain,true);
    const other=createBeat(beatSetup(patient),false);other.start();
    expect(plain).toEqual([{transport:'play',positionMs:0,speed:1}]);expect(other.read().playing).toBe(true);other.stop();
  }
  // The line's own code starts it when it mounts, and nothing else does.
  const source=readFileSync(new URL('./BeatLine.tsx',import.meta.url),'utf8');
  expect(source).toContain('useEffect(()=>{beat.start()},[beat]);');
  beat.stop();
});
it('says where it is once more when the heart is first drawn, if the scene was not ready at mount',()=>{
  const sent:unknown[]=[],w=config.cases.wren,heard=heartHost(sent,false);
  const beat=createBeat(beatSetup(demo),false);beat.start();
  const play={transport:'play',positionMs:w.playhead.position.value,speed:w.playhead.speed.value};
  expect(sent).toEqual([play]);expect(Object.keys(heard)).toEqual(['priorbeat:drawn']);
  // The second goes through play, with the same payload. Where a heart's host stands the
  // line has no clock of its own (the lead's order of 5 December, 8:48 AM MT): no
  // animation callback is asked for; until then (4 December, 6:35 PM) one was.
  const asked=vi.fn(()=>2);vi.stubGlobal('requestAnimationFrame',asked);
  heard['priorbeat:drawn']();
  expect(sent).toEqual([play,play]);expect(asked).not.toHaveBeenCalled();expect(beat.read().playing).toBe(true);
  // Leaving the screen stops listening.
  beat.stop();expect(Object.keys(heard)).toEqual([]);
  // A scene that is ready at mount is told once; the line hears its pictures, and nothing else.
  const once:unknown[]=[],none=heartHost(once,true);
  const ready=createBeat(beatSetup(demo),false);ready.start();
  expect(once).toEqual([play]);expect(Object.keys(none)).toEqual(['priorbeat:drawn']);ready.stop();expect(Object.keys(none)).toEqual([]);
});
// The lead's order of 5 December, 8:48 AM MT: "with a heart, the picture's time; with no heart
// drawn, the line's own clock, today's code untouched; never both on one page. ... the picture's
// time rules WHILE PLAYING. A hand on the line (press, scrub, keys) moves the playhead at once, as
// today, and the scene follows the hand; a drawn picture older than the hand's last word never
// pulls the playhead back."
// A heart's host that draws as the scene does (src/core/visitor-runtime.ts): a payload that
// carries a place is drawn at once, inside the event that brought it, when the scene listens.
const drawingHost=(ready:boolean)=>{
  type Tell=(e:{detail:unknown})=>void;
  const heard:[Tell,Tell][]=[],sent:Record<string,unknown>[]=[],scene={listens:ready};
  const drawn=(timeMs:number)=>{for(const [,tell] of [...heard])tell({detail:{version:1,frame:{index:0,frozen:false,timeMs},pictureMs:timeMs}})};
  const off=(tell:Tell)=>{const i=heard.findIndex(([own])=>own===tell);if(i>=0)heard.splice(i,1)};
  const host={dataset:ready?{heartReady:'true'}:{},
    dispatchEvent:(e:CustomEvent<Record<string,unknown>>)=>{sent.push(e.detail);if(scene.listens&&typeof e.detail.positionMs==='number')drawn(e.detail.positionMs);return true},
    addEventListener:(type:string,tell:Tell,options?:{once?:boolean})=>{if(type==='priorbeat:drawn')heard.push([tell,options?.once?e=>{off(tell);tell(e)}:tell])},
    removeEventListener:(type:string,tell:Tell)=>{if(type==='priorbeat:drawn')off(tell)}};
  vi.stubGlobal('document',{getElementById:(id:string)=>id==='priorbeat-heart'?host:null});
  const asked=vi.fn(()=>1);vi.stubGlobal('requestAnimationFrame',asked);vi.stubGlobal('cancelAnimationFrame',()=>{});
  return {sent,scene,drawn,asked,listeners:()=>heard.length};
};
it('with a heart, shows the time of the picture last drawn while it plays and keeps no clock of its own',()=>{
  const h=drawingHost(true),w=config.cases.wren,beat=createBeat(beatSetup(demo),false);beat.start();
  // No animation callback is asked for: the line has no clock of its own here.
  expect(h.asked).not.toHaveBeenCalled();expect(beat.read()).toEqual({position:w.playhead.position.value,speed:w.playhead.speed.value,playing:true});
  h.drawn(250.5);expect(beat.read().position).toBe(250.5);
  // The picture's time is not wrapped at the beat's end; the line's place is.
  h.drawn(BEAT_LENGTH_MS+10);expect(beat.read().position).toBeCloseTo(10,6);
  beat.setSpeed(1);h.drawn(300.25);expect(beat.read()).toEqual({position:300.25,speed:1,playing:true});
  // Pause holds it where the last picture left it, and says that place to the scene.
  beat.play(false);expect(h.sent.at(-1)).toEqual({transport:'pause',positionMs:300,speed:1});expect(beat.read().playing).toBe(false);
  expect(h.asked).not.toHaveBeenCalled();
  beat.stop();expect(h.listeners()).toBe(0);
  // The one way to the picture's time is the scene's own (src/core/drawn-time.ts), as the wave transport reads it.
  expect(readFileSync(new URL('./beat.ts',import.meta.url),'utf8')).toMatch(/import \{followDrawn\} from '\.\.\/core\/drawn-time';/);
});
it('moves at once under a hand, and no picture drawn before the hand\'s last word pulls it back',()=>{
  const h=drawingHost(true),beat=createBeat(beatSetup(demo),false);beat.start();
  h.drawn(260);expect(beat.read().position).toBe(260);
  // A scrub: the line is where the hand put it before any picture comes, and it is stopped.
  beat.seek(400);expect(beat.read()).toEqual({position:400,speed:config.cases.wren.playhead.speed.value,playing:false});
  expect(h.sent.at(-1)).toEqual({transport:'pause',positionMs:400,speed:config.cases.wren.playhead.speed.value});
  // A picture on a stopped line (a turn of the heart, a layer) moves nothing, whatever time it carries.
  h.drawn(123);expect(beat.read().position).toBe(400);
  // Play: from the hand's place, then the pictures' times again.
  beat.play(true);expect(beat.read()).toMatchObject({position:400,playing:true});
  h.drawn(402.5);expect(beat.read().position).toBe(402.5);
  expect(h.asked).not.toHaveBeenCalled();beat.stop();
  // A scene that was not ready at mount: its first picture was drawn before it heard the line. The line
  // says where it is once more and takes nothing from that picture; the scene's answer is the line's own place.
  const late=drawingHost(false),w=config.cases.wren,second=createBeat(beatSetup(demo),false);second.start();
  const play={transport:'play',positionMs:w.playhead.position.value,speed:w.playhead.speed.value};
  expect(late.sent).toEqual([play]);late.scene.listens=true;
  late.drawn(700.5);
  expect(late.sent).toEqual([play,play]);expect(second.read()).toEqual({position:w.playhead.position.value,speed:w.playhead.speed.value,playing:true});
  late.drawn(230.75);expect(second.read().position).toBe(230.75);
  expect(late.asked).not.toHaveBeenCalled();second.stop();expect(late.listeners()).toBe(0);
});
it('with no heart on the page, runs on its own clock as before',()=>{
  vi.stubGlobal('document',{getElementById:()=>null});
  let tick:(now:number)=>void=()=>{};const asked=vi.fn((call:(now:number)=>void)=>{tick=call;return 1});
  vi.stubGlobal('requestAnimationFrame',asked);vi.stubGlobal('cancelAnimationFrame',()=>{});
  const w=config.cases.wren,beat=createBeat(beatSetup(demo),false);beat.start();
  expect(asked).toHaveBeenCalledTimes(1);expect(beat.read().playing).toBe(true);
  // The first callback only sets the mark; from the second the line moves by the time gone times the speed.
  tick(1000);expect(beat.read().position).toBe(w.playhead.position.value);
  tick(1100);expect(beat.read().position).toBeCloseTo(w.playhead.position.value+100*w.playhead.speed.value,6);
  beat.stop();
});
it('is held and silent under a study frame and in the film',()=>{
  for(const held of ['?studyFrame=19','?studyFrame=0','?mode=capture','?fixture=atlas','?a=1&studyFrame=7'])expect(beatHeld(held),held).toBe(true);
  // As the scene reads it: a study frame that is not a number holds nothing.
  for(const free of ['','?studyFrame=abc','?mode=live','?frame=3'])expect(beatHeld(free),free).toBe(false);
  const sent:unknown[]=[],w=config.cases.wren;heartHost(sent,false);
  const beat=createBeat(beatSetup(demo),true);
  expect(beat.read()).toEqual({position:w.playhead.position.value,speed:w.playhead.speed.value,playing:false});
  beat.start();
  expect(sent).toEqual([]);expect(beat.read().playing).toBe(false);
  const h=render(<BeatLine beat={beat} trace={schematic}/>);
  expect(h).toContain('data-beat-line="paused"');expect(h).toContain('aria-label="Play wave"');
  // The visitor can still work it: then it speaks.
  beat.play(true);
  expect(sent).toEqual([{transport:'play',positionMs:w.playhead.position.value,speed:w.playhead.speed.value}]);beat.stop();
});
it('reads reduced motion from the one shared place',()=>{
  expect(reducedMotion).toBe(sharedReducedMotion);
});
it('draws the labels as the heart figure\'s next sibling, outside its mask',()=>{
  const source=readFileSync(new URL('./PhoneRoom.tsx',import.meta.url),'utf8');
  expect(source).toMatch(/<figure className=\{css\.heartBox\}[^>]*>\s*<div className=\{css\.heartSlot\} ref=\{slot\}\/>\s*<\/figure>\s*\{\/\*[^*]*\*\/\}\s*<HairlineLayer code=\{s\.code\} state=\{s\.heartState\}\/>/);
  expect(count(source,/<HairlineLayer /g)).toBe(1);
  // The mask is the figure's; the stage the labels now stand in has none.
  const rules=readFileSync(new URL('../ui/phone.module.css',import.meta.url),'utf8');
  expect(rules).toMatch(/\.heartBox\{[^}]*mask-image:/);
  for(const rule of rules.matchAll(/(?:^|\n)\.stage[^{]*\{([^}]*)\}/g))expect(rule[1]).not.toMatch(/mask/);
});
// The lead, 3:13 AM MT, 5 December 2026: below the medium breakpoint the heart's figure carries the
// stage's mark, as the wider room's figure does (chrome.tsx, a Stage handed `mark`). On the two case
// lists it carries none, as there (Workspace.tsx hands the lists' Stage no mark).
it('marks the heart\'s figure as the stage on every screen but the two case lists',()=>{
  for(const r of addresses.values()){
    if(r.kind!=='screen'||(r.screen.case&&r.patient?.slug!==demo.slug))continue;
    const code=r.screen.code,h=screen(code),list=code==='IN-2'||code==='IN-3';
    expect(count(h,/data-layout-role="stage"/g),code).toBe(list?0:1);
    expect(h,code).toMatch(list?/<figure class="[^"]*_heartBox_[^"]*" aria-label="Heart workspace, [^"]+">/
      :/<figure class="[^"]*_heartBox_[^"]*" aria-label="Heart workspace, [^"]+" data-layout-role="stage">/);
  }
});
it('draws the sheet with a handle that is a named button and says whether it is raised',()=>{
  const sheet=(at:'rest'|'raised')=>render(<PhoneSheet name="Findings" at={at} move={()=>{}} heading={<h1>Wave</h1>} foot={<p>foot</p>}><section>panel</section></PhoneSheet>);
  const rest=sheet('rest'),id=rest.match(/aria-controls="([^"]+)"/)![1];
  expect(rest).toMatch(/^<section[^>]*aria-label="Findings sheet" data-phone-sheet="true" data-sheet-at="rest"><button type="button"[^>]*aria-label="Findings sheet" aria-expanded="false"/);
  expect(rest).toContain('<div id="'+id+'"');
  expect(sheet('raised')).toMatch(/data-sheet-at="raised"><button[^>]*aria-expanded="true"/);
  // The heading stands right under the handle and above the part that scrolls (the lead, 6:59 PM MT, 5 December
  // 2026): nothing scrolls under the title. The panel, then the foot, are inside the part that scrolls.
  expect(rest).toMatch(/<\/button><header[^>]*><h1>Wave<\/h1><\/header><div[^>]*data-sheet-body="true"><div[^>]*><section>panel<\/section><\/div><footer[^>]*><p>foot<\/p><\/footer><\/div><\/section>$/);
  // What the room hands the sheet to lead its body is the first thing that scrolls.
  expect(render(<PhoneSheet name="Findings" at="rest" move={()=>{}} heading={<h1>Wave</h1>} lead={<p>place</p>} foot={<p>foot</p>}><section>panel</section></PhoneSheet>))
    .toMatch(/<\/header><div[^>]*data-sheet-body="true"><div class="[^"]*_sheetLead_[^"]*"><p>place<\/p><\/div><div[^>]*><section>panel<\/section>/);
  // The sheet itself carries no panel marker: the one open panel inside it does.
  expect(rest).not.toContain('data-layout-role');
});
// Agreed with the integrator, 4 December, 10:13 PM, and ruled by the lead at 10:20 PM:
// below the medium breakpoint the sheet is the one surface and carries the one mark;
// the room hands it down and the sheet spreads what it is handed, nothing of its own.
it('spreads the mark it is handed on the sheet itself, and none when handed none',()=>{
  const sheet=(mark?:{'data-layout-role':'sheet','data-layout-opened'?:number})=>render(<PhoneSheet name="Findings" at="rest" move={()=>{}} heading={<h1>Wave</h1>} foot={<p>foot</p>} mark={mark}><section>panel</section></PhoneSheet>);
  expect(sheet({'data-layout-role':'sheet','data-layout-opened':3})).toMatch(/^<section[^>]*data-phone-sheet="true"[^>]*data-layout-role="sheet" data-layout-opened="3"/);
  // A case list's sheet has no open panel: the role alone, no opening number.
  const list=sheet({'data-layout-role':'sheet'});
  expect(list).toMatch(/^<section[^>]*data-layout-role="sheet"/);expect(list).not.toContain('data-layout-opened');
  expect(sheet()).not.toContain('data-layout-role');
});
it('draws a strip as the sheet\'s last row, under the box that scrolls, and no row when handed none',()=>{
  const sheet=(strip?:React.ReactNode)=>render(<PhoneSheet name="Handoff" at="rest" move={()=>{}} heading={<h1>Handoff</h1>} foot={<p>foot</p>} strip={strip}><section>panel</section></PhoneSheet>);
  const h=sheet(<details><summary>Working copy</summary></details>);
  expect(h).toMatch(/<\/footer><\/div><div class="[^"]*_sheetStrip_[^"]*" data-sheet-strip="true"><details><summary>Working copy<\/summary><\/details><\/div><\/section>$/);
  expect(sheet()).not.toContain('data-sheet-strip');expect(sheet(null)).not.toContain('data-sheet-strip');
  const rules=readFileSync(new URL('../ui/phone.module.css',import.meta.url),'utf8');
  // It keeps its own height and never more than the sheet has: what does not fit scrolls inside it.
  expect(rules).toMatch(/\.sheetStrip\{flex:0 1 auto;min-height:var\(--touch\);overflow-y:auto;/);
});
it('lets the band the line stands in carry the mark: in a band the line carries none',()=>{
  const line=(inBand?:boolean)=>render(<BeatLine beat={createBeat(beatSetup(demo))} trace={schematic} inBand={inBand}/>);
  expect(line()).toMatch(/^<section[^>]*data-beat-line="playing" data-layout-role="chrome"/);
  expect(line(true)).toMatch(/^<section[^>]*data-beat-line="playing">/);expect(line(true)).not.toContain('data-layout-role');
});
// The lead's ruling of 4 December, 10:00 PM: the layer names belong to the bottom
// band; one "chrome" mark on an inner box that holds the rows that are painted (the
// line, and the layer row where there is one), not on the empty band; the line
// inside carries none.
it('marks the painted rows of the bottom band once, on the box that holds them',()=>{
  for(const code of smoke){
    const h=screen(code),band=/<div class="[^"]*_low_[^"]*"[^>]*><div class="[^"]*_band_[^"]*" data-band-rows="true" data-layout-role="chrome">([\s\S]*?<\/section>)<\/div><\/div><section/.exec(h);
    expect(band,code).not.toBeNull();
    expect(band![1],code).not.toContain('data-layout-role');
    expect(count(band![1],/data-beat-line=/g),code).toBe(1);
    expect(count(band![1],/data-layer-marks=/g),code).toBe(code==='FI-4'?1:0);
    // The band itself, which is mostly empty room, carries no mark.
    expect(h,code).not.toMatch(/<div class="[^"]*_low_[^"]*"[^>]*data-layout-role/);
  }
  const rules=readFileSync(new URL('../ui/phone.module.css',import.meta.url),'utf8');
  expect(rules).toMatch(/\.band\{display:flex;flex-direction:column;gap:8px\}/);
});
it('hands every smoke screen below the medium breakpoint to the phone room',()=>{
  for(const code of smoke){
    const h=screen(code);
    expect(count(h,/data-phone-room="rest"/g),code).toBe(1);
    expect(count(h,/<h1\b/g),code).toBe(1);
    expect(count(h,/data-phone-head=/g),code).toBe(1);expect(count(h,/data-beat-line=/g),code).toBe(1);
    expect(count(h,/data-phone-sheet="true"/g),code).toBe(1);expect(count(h,/data-layout-role="sheet"/g),code).toBe(1);
    // The old top line, context row, screen head, wide transport and foot line are absent from the page, not hidden.
    for(const gone of ['_topline_','_context_','_screenHead_','_bottomline_','_waveTransport_','_workflow_','_viewBar_'])expect(h,code+' '+gone).not.toContain(gone);
    // The head holds the three rows' content and nothing else of the old head.
    const head=h.slice(h.indexOf('<header'),h.indexOf('</header>'));
    for(const gone of [config.cases.hospital,'Model limits','VT ablation','Screen index</'])expect(head,code+' '+gone).not.toContain(gone);
    expect(head).toContain('aria-label="Screen index"');
    expect([...head.matchAll(/aria-label="Case stages">(.*?)<\/nav>/g)][0][1].replace(/<[^>]+>/g,' ').trim().split(/\s+/),code).toEqual(['Cases','Twin','Findings','Plan','Handoff']);
    expect(head.includes('Findings views'),code).toBe(code.startsWith('FI-'));
    // The sheet holds the heading block, the foot line one touch away, and the workflow links.
    const sheet=h.slice(h.indexOf('data-phone-sheet'));
    expect(sheet,code).toContain(config.cases.hospital);
    expect(sheet,code).toContain('data-foot-line="true">'+config.brand.footLine);
    expect(sheet,code).toContain('aria-label="Workflow steps"');
    expect(sheet,code).toContain('data-beat-facts="true"');
    // The layer marks stand only where the Layers panel is, and no Layers chip beside them.
    expect(count(h,/data-layer-marks=/g),code).toBe(code==='FI-4'?1:0);
    if(code==='FI-4')expect(h).not.toMatch(/Layers <span aria-hidden="true">\+<\/span>/);
    // Every chip fits the chip row; a folded panel is a chip at the stage's corner, outside the sheet.
    expect(count(h,/data-layout-role="chip"/g),code).toBeLessThanOrEqual(config.layout.chips.max);
    const stage=h.slice(h.indexOf('data-heart-stage'),h.indexOf('data-phone-sheet'));
    expect(count(stage,/<button\b[^>]*data-layout-role="chip"[^>]*data-layout-opened=/g),code).toBe(code==='FI-4'?0:1);
    expect(h,code).toContain('data-heart-stage="'+(code==='FI-4'?'clear':'chips')+'"');
    // Every control that opens a panel names the box it opens in and says whether it is open; the box has that id.
    const handle=sheet.match(/<button type="button"[^>]*aria-expanded="false" aria-controls="([^"]+)"/)!;
    expect(sheet,code).toContain('<div id="'+handle[1]+'"');
    for(const chip of stage.matchAll(/<button\b[^>]*data-layout-role="chip"[^>]*>/g)){
      const id=chip[0].match(/aria-controls="([^"]+)"/)?.[1];
      expect(id,code).toBeTruthy();expect(chip[0],code).toContain('aria-expanded="false"');
      expect(sheet,code).toContain('<div id="'+id+'"');expect(id,code).not.toBe(handle[1]);
    }
  }
});
it('puts each case list in a sheet that stays at the heart\'s line, with the bottom line above it',()=>{
  for(const code of ['IN-2','IN-3']){
    const h=screen(code),sheet=h.slice(h.indexOf('data-phone-sheet'));
    expect(h,code).toContain('data-phone-room="raised" data-room-list="true"');
    expect(count(h,/<h1\b/g),code).toBe(1);
    expect(count(h,/data-phone-head=/g),code).toBe(1);expect(count(h,/data-beat-line=/g),code).toBe(1);
    for(const gone of ['_topline_','_context_','_screenHead_','_bottomline_','_directoryStage_'])expect(h,code+' '+gone).not.toContain(gone);
    // No handle: the sheet has nowhere to go. The bottom line is not shut off under it.
    // The sheet's element carries the one "sheet" mark, with no opening number: it holds no panel.
    // Its first child is the heading, which stands above the box that scrolls (the lead, 6:59 PM MT, 5 December 2026).
    expect(sheet,code).toMatch(/^data-phone-sheet="true" data-sheet-at="raised" data-sheet-held="true" data-layout-role="sheet"><header class="[^"]*_sheetHead_[^"]*">/);
    expect(sheet,code).toMatch(/<\/header><div id=/);
    expect(h,code).not.toMatch(/<div class="[^"]*_low_[^"]*" inert/);
    expect(h,code).not.toContain('bpm');
    // The list is the sheet's content, the same component as at the other sizes.
    expect(sheet,code).toContain('data-case-board="'+code+'"');
    if(code==='IN-3')expect(count(sheet,/<a\b[^>]*class="[^"]*_caseCard_/g),code).toBe(config.cases.list.length);
    else expect(sheet,code).toContain('aria-label="Case gallery" data-cards="'+config.cases.list.filter(p=>p.group==='upcoming').length+'"');
    expect(sheet.includes('Search cases<input'),code).toBe(code==='IN-3');
    // A list has no previous and next step, no working copy strip and no folded panel.
    expect(sheet,code).not.toContain('aria-label="Workflow steps"');
    expect(h,code).toContain('data-heart-stage="clear"');
    expect(sheet,code).toContain('data-foot-line="true">'+config.brand.footLine);
  }
});
it('gives the list\'s head row to the sheet\'s heading: the day, Play the case and the count, in no row of their own',()=>{
  const playWords=config.cases.wording.find(w=>w.id==='play-the-case')!.text,upcoming=config.cases.list.filter(p=>p.group==='upcoming').length;
  for(const code of ['IN-2','IN-3']){
    const h=screen(code),sheet=h.slice(h.indexOf('data-phone-sheet')),heading=sheet.slice(sheet.indexOf('<header'),sheet.indexOf('</header>')),panel=sheet.slice(sheet.indexOf('</header>'));
    // The head row of the wider sizes (its eyebrow, its h2 and its button) is not drawn in the sheet.
    expect(sheet,code).not.toContain('_boardHead_');expect(sheet,code).not.toContain('Case directory');
    // The day stands beside the facility.
    expect(heading,code).toMatch(new RegExp('<span>'+config.cases.hospital+'</span><span>'+config.cases.today+'</span>'));
    // "Play the case" stands in the heading, beside the h1, where the list has it, and nowhere else.
    expect(count(sheet,new RegExp(playWords,'g')),code).toBe(code==='IN-2'?1:0);
    expect(count(heading,/<button type="button"[^>]*data-list-play="true"/g),code).toBe(code==='IN-2'?1:0);
    // The count: on the pressed tab in the h2's own form, or as a status at the head of the filters, in words.
    expect(count(sheet,/data-case-count="true"/g),code).toBe(1);
    if(code==='IN-2')expect(panel).toMatch(new RegExp('<button aria-pressed="true">Upcoming <sup data-case-count="true">'+String(upcoming).padStart(2,'0')+'</sup></button><button aria-pressed="false">Finished</button>'));
    else expect(panel).toMatch(new RegExp('_filters_[^"]*"><span role="status" data-case-count="true">'+config.cases.list.length+' cases</span><label>Search cases<input'));
  }
  const rules=readFileSync(new URL('../ui/phone.module.css',import.meta.url),'utf8');
  // The button is a whole touch target from the config's key, and takes the heading's second column, not a row.
  expect(rules).toMatch(/\.room \.listPlay\{grid-column:2;grid-row:1\/span 3;[^}]*min-height:var\(--touch\)/);
  // The count is out of the flow, at the right end of the filters' first line.
  expect(rules).toMatch(/span\[data-case-count\]\{position:absolute;top:0;right:0/);
  // At the medium breakpoint and wider IN-2 keeps its head row; IN-3 has none (the lead's ruling of 7:10 PM MT,
  // 5 December 2026): its title is the place's, and its count stands on the search line as it does here.
  const workspace=readFileSync(new URL('./Workspace.tsx',import.meta.url),'utf8');
  expect(workspace).toMatch(/function Cases\(\{find,play,sheet=false\}/);
  expect(count(workspace,/<Cases [^>]*\bsheet\/>/g)).toBe(1);
  expect(workspace).toMatch(/\{!sheet&&!find&&<div className=\{css\.boardHead\}>/);
});
it('rests the sheet one bottom safe inset higher and leaves the heart and the raised line alone',()=>{
  const rules=readFileSync(new URL('../ui/phone.module.css',import.meta.url),'utf8');
  expect(rules).toMatch(/@property --safe-inset\{syntax:'<length>';inherits:true;initial-value:0px\}/);
  expect(rules).toMatch(/\.room\{--room:100svh;--box:100cqh;--safe-inset:env\(safe-area-inset-bottom,0px\);/);
  // The room under the sheet at rest, the marks and bottom line, and the sheet's rest all give up one inset.
  expect(rules).toMatch(/\.main\{[^}]*padding-bottom:calc\(var\(--box\) - var\(--room\)\*var\(--sheet-rest\) \+ var\(--safe-inset\)\)\}/);
  expect(rules).toMatch(/\.low\{[^}]*height:calc\(var\(--room\)\*\(var\(--sheet-rest\) - var\(--heart-share\)\) - var\(--safe-inset\)\);/);
  expect(rules).toMatch(/\.sheet\[data-sheet-at=rest\]\{--sheet-offset:calc\(var\(--room\)\*\(var\(--sheet-rest\) - var\(--heart-share\)\) - var\(--safe-inset\)\)\}/);
  // The raised sheet's height has no inset in it: its top is the heart's line.
  expect(rules).toMatch(/\.sheet\{--sheet-offset:0px;[^}]*bottom:0;height:calc\(var\(--box\) - var\(--room\)\*var\(--heart-share\) - var\(--sheet-offset\)\);/);
  // The inset is space inside the sheet, as much of it as lies under the room.
  expect(rules).toMatch(/\.sheetBody\{[^}]*padding:0 16px calc\(16px \+ var\(--sheet-under\)\)\}/);
  // The handle reads the same length.
  const source=readFileSync(new URL('./PhoneSheet.tsx',import.meta.url),'utf8');
  expect(source).toContain("export const sheetSafeVar='--safe-inset';");
  expect(source).toMatch(/sheetBox\(el\.ownerDocument\.documentElement\.clientHeight,keys\.heartTopShare,keys\.sheetRestTopShare,Number\.isFinite\(safe\)\?safe:0\)/);
});
it('stands the head\'s stage row aside, not drawn, while a chart is open as its own workspace',()=>{
  const rules=readFileSync(new URL('../ui/phone.module.css',import.meta.url),'utf8');
  // One rule, display:none: what it names has no box, takes no focus and is not read out, and all of it is back when the chart closes.
  expect(rules).toMatch(/\.room:has\(\[data-wall-workspace=phone\]\) :is\(\.headNavs,\.stage,\.low,\.handle,\.sheetHead,\.sheetFoot\)\{display:none\}/);
});
it('stands the head below a top safe inset, once, and gives nothing up when none is reported',()=>{
  const rules=readFileSync(new URL('../ui/phone.module.css',import.meta.url),'utf8');
  // The head's own padding: the inset the browser reports, 0px where it reports none. The head's ground fills the inset.
  expect(rules).toMatch(/\.head\{[^}]*padding:env\(safe-area-inset-top,0px\) 16px 0;[^}]*background:var\(--bg\)/);
  // A chart opened as its own workspace: the page already keeps that workspace under the inset, so the head does not again.
  expect(rules).toMatch(/\.room:has\(\[data-wall-workspace=phone\]\) \.head\{padding-top:0\}/);
  // Where the head's first row starts at the head's top edge (no name above the Demo data mark), no ring is drawn above it.
  expect(rules).toMatch(/\.head:has\(\.whoCase:only-child\) \.headTop :is\(a,button\):focus-visible\{outline-offset:-2px\}/);
  // Nothing else in the room reads the top inset.
  expect(count(rules,/safe-area-inset-top/g)).toBe(1);
});
it('stands the title above the part of the sheet that scrolls on every screen, and the whole head row on a list',()=>{
  for(const code of new Set([...addresses.values()].flatMap(r=>r.kind==='screen'&&(!r.screen.case||r.patient?.slug===demo.slug)?[r.screen.code]:[]))){
    const h=screen(code),sheet=h.slice(h.indexOf('data-phone-sheet')),cut=sheet.indexOf('data-sheet-body'),above=sheet.slice(0,cut),body=sheet.slice(cut),list=code==='IN-2'||code==='IN-3';
    // One title, in the sheet's heading, before the box that scrolls; none inside that box.
    expect(count(above,/<h1 tabindex="-1">/g),code).toBe(1);expect(above,code).toMatch(/<header class="[^"]*_sheetHead_[^"]*"><div class="[^"]*_groupLine_/);
    expect(count(body,/<h1\b/g),code).toBe(0);
    // The place line: on a list it stays in the head row; elsewhere it is the first thing that scrolls.
    expect(above.includes(config.cases.hospital),code).toBe(list);
    if(list)expect(body,code).not.toContain('_sheetLead_');
    else expect(body,code).toMatch(new RegExp('^data-sheet-body="true"><div class="[^"]*_sheetLead_[^"]*"><p class="[^"]*_place_[^"]*"><span>'+config.cases.hospital+'</span>'));
  }
});
it('keeps the name, age and case number in the head and the group line and title in the sheet on the key screen',()=>{
  const h=screen('FI-4'),head=h.slice(h.indexOf('<header'),h.indexOf('</header>')),sheet=h.slice(h.indexOf('data-phone-sheet'));
  expect(head).toContain(demo.patient+', '+demo.age);expect(head).toContain('>'+demo.id+'<');
  expect(sheet).toMatch(/Findings <b>\/<\/b> rhythm<\/div><h1 tabindex="-1">Wave<\/h1>/);
  expect(sheet).toContain(demo.procedure+' · '+demo.status);
  // Model limits stays in the sheet: on this screen in the Findings panel's own foot.
  expect(count(sheet,/>Model limits<\/a>/g)).toBe(1);
  expect(count(screen('PL-4').slice(screen('PL-4').indexOf('data-phone-sheet')),/>Model limits<\/a>/g)).toBeGreaterThanOrEqual(1);
});
