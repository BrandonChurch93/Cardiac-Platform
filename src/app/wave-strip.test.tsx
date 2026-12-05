import {readFileSync} from 'node:fs';
import {parse,type Rule} from 'postcss';
import React from 'react';
import {renderToStaticMarkup as render} from 'react-dom/server';
import {beforeEach,expect,it,vi} from 'vitest';

// The wave screens' bottom strip (WaveTransport) drawn playing, as the plain address
// has it, and held, as a study frame has it. Read on the CPU from the application's
// own markup and the style sheet's own rules: no window is opened and no pixel is
// measured here. The widths are read in a browser and reported with the commit.
let held=false;
vi.mock('./beat',async original=>({...await original<typeof import('./beat')>(),beatHeld:()=>held}));
const {WaveTransport}=await import('./Wave');
const {config}=await import('./routes');
beforeEach(()=>{held=false});

const sheet=parse(readFileSync(new URL('../ui/room.module.css',import.meta.url),'utf8'));
const rules:Rule[]=[];sheet.walkRules(r=>{rules.push(r)});
// Every declaration of the rules with exactly this selector that stand in no media query.
function plain(selector:string){
  const found=rules.filter(r=>r.selector===selector&&r.parent?.type==='root');
  expect(found.length,selector).toBeGreaterThan(0);
  return Object.fromEntries(found.flatMap(r=>r.nodes.flatMap(n=>n.type==='decl'?[[n.prop,n.value]]:[])));
}
const strip=(state:'playing'|'held')=>{held=state==='held';return render(<WaveTransport/>)};
const button=(html:string)=>/<button\b[^>]*aria-label="(?:Pause|Play) wave"[^>]*>[\s\S]*?<\/button>/.exec(html)![0];

it('draws the Play and Pause button with both words in either state, so its width does not change when it is pressed',()=>{
  const playing=button(strip('playing')),stopped=button(strip('held'));
  // Both words are there in both states, unseen and not read out, to keep the room of the
  // longer; the word that shows stands in one element of its own, the same one in both states.
  expect(playing).toBe('<button aria-label="Pause wave"><span data-follows-time="words">Pause</span><span aria-hidden="true">Pause</span><span aria-hidden="true">Play</span></button>');
  expect(stopped).toBe('<button aria-label="Play wave"><span data-follows-time="words">Play</span><span aria-hidden="true">Pause</span><span aria-hidden="true">Play</span></button>');
  // The name a screen reader says is the label, which names the one action offered.
  // The strip's three columns: the two at the ends are as wide as what they hold, and
  // the trace takes the rest. That is why a button that changed width moved the trace.
  expect(plain('.waveTransport')['grid-template-columns']).toBe('auto minmax(0,1fr) auto');
  // The two words stand in one cell of the button, which is then as wide as the longer;
  // the word not showing keeps its room, is not seen and is not read out.
  expect(plain('.transportTools button')).toMatchObject({display:'inline-grid','align-items':'center','justify-items':'center'});
  expect(plain('.transportTools button>span')).toEqual({'grid-area':'1/1'});
  expect(plain('.transportTools button>span[aria-hidden="true"]')).toEqual({visibility:'hidden'});
  // The element that holds the word fills that cell, so its box is the cell's whichever word
  // it holds, and the word stands in the middle of it as before.
  expect(plain('.transportTools button>span[data-follows-time]')).toEqual({'justify-self':'stretch','text-align':'center'});
  // No width is written for the button anywhere: the words set it.
  for(const r of rules)if(/\.transportTools button(?![\w-])/.test(r.selector))for(const n of r.nodes)if(n.type==='decl')
    expect(n.prop,r.selector).not.toMatch(/^(?:min-|max-)?(?:width|inline-size)$|^flex(?:-basis)?$/);
});

// The lead's ruling of 8:39 PM MT, 4 December 2026. Two marks, each narrow:
// data-follows-time="place" for a thing with no words and one size whose place follows
// the time; data-follows-time="words" for a thing whose words follow the time and whose
// box does not. The third mark, by the lead's order of 1:16 AM MT, 5 December 2026, and the
// judge's rule (tools/layoutcheck/README.md, "elements that follow time"): the transport
// control reads "Pause" while the wave plays and "Play" on a held frame, so the element that
// holds the word itself is marked "words", and its box may not differ between the two.
it('marks the playhead "place", the time and the transport\'s word "words", and nothing else in the strip',()=>{
  const longest=config.cases.wren.patient.beatLength.value+' ms';
  for(const state of ['playing','held'] as const){
    const html=strip(state),marks=[...html.matchAll(/<(\w+)\b[^>]*data-follows-time="([^"]*)"[^>]*>/g)].map(m=>m[1]+' '+m[2]);
    expect(marks,state).toEqual(['span words','i place','span words']);
    // The transport's word: the marked element holds the word and nothing else, no child.
    expect(button(html),state).toMatch(new RegExp('^<button aria-label="[^"]*"><span data-follows-time="words">'+(state==='playing'?'Pause':'Play')+'</span>'));
    // The playhead holds nothing: no words, no child.
    expect(html,state).toMatch(/<i data-follows-time="place" style="left:[\d.]+%"><\/i>/);
    // The time: the longest time the beat can show, unseen and not read out, then the time now.
    const readout=/<span class="_readout_[^"]*" data-follows-time="words">([\s\S]*?<\/span>)<\/span>/.exec(html);
    expect(readout,state).not.toBeNull();
    expect(readout![1],state).toMatch(new RegExp('^<span aria-hidden="true">'+longest+'</span><span>\\d+ ms</span>$'));
  }
  // The scrubber stops at that longest time, so no time shown has more digits than it,
  // and the page's digits are all one width.
  expect(strip('held')).toContain('max="'+config.cases.wren.patient.beatLength.value+'"');
  expect(rules.find(r=>r.selector==='.product')!.nodes.some(n=>n.type==='decl'&&n.prop==='font-variant-numeric'&&n.value==='tabular-nums')).toBe(true);
  // Both stand in one cell of the box, each filling it, the time set against its right end.
  expect(plain('.readout')).toEqual({display:'inline-grid'});
  expect(plain('.readout>span')).toEqual({'grid-area':'1/1','text-align':'end'});
  expect(plain('.readout>span[aria-hidden="true"]')).toEqual({visibility:'hidden'});
  // The playhead's one size: a line as high as the plot, with no width of its own to change.
  expect(plain('.plot i')).toEqual({position:'absolute',height:'100%','border-left':'1px solid var(--accent)',top:'0'});
});
