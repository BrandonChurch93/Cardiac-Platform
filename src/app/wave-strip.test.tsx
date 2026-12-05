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
  // Both words are there in both states; only the one that shows differs.
  expect(playing).toBe('<button aria-label="Pause wave"><span>Pause</span><span aria-hidden="true">Play</span></button>');
  expect(stopped).toBe('<button aria-label="Play wave"><span aria-hidden="true">Pause</span><span>Play</span></button>');
  // The name a screen reader says is the label, which names the one action offered.
  // The strip's three columns: the two at the ends are as wide as what they hold, and
  // the trace takes the rest. That is why a button that changed width moved the trace.
  expect(plain('.waveTransport')['grid-template-columns']).toBe('auto minmax(0,1fr) auto');
  // The two words stand in one cell of the button, which is then as wide as the longer;
  // the word not showing keeps its room, is not seen and is not read out.
  expect(plain('.transportTools button')).toMatchObject({display:'inline-grid','align-items':'center','justify-items':'center'});
  expect(plain('.transportTools button>span')).toEqual({'grid-area':'1/1'});
  expect(plain('.transportTools button>span[aria-hidden="true"]')).toEqual({visibility:'hidden'});
  // No width is written for the button anywhere: the words set it.
  for(const r of rules)if(/\.transportTools button(?![\w-])/.test(r.selector))for(const n of r.nodes)if(n.type==='decl')
    expect(n.prop,r.selector).not.toMatch(/^(?:min-|max-)?(?:width|inline-size)$|^flex(?:-basis)?$/);
});
