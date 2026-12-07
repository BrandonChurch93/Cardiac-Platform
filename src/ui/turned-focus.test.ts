import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

// A turned panel stands flat under the pointer, and while a focus that is shown is inside it. The heading of a
// screen takes the focus after every change of screen and never shows it (its outline is none), so a focus on a
// heading must not flatten the panel: after a change by press both panels keep their turn.
const room=readFileSync(new URL('./room.module.css',import.meta.url),'utf8');
const home=readFileSync(new URL('../app/CaseHome.module.css',import.meta.url),'utf8');
const shown=':has(:focus-visible:not(h1,h2))';

it('a heading takes the focus without showing it',()=>{
  expect(room).toContain('.product h1:focus,.product h2:focus{outline:none}');
});
it('no turned panel is flattened by a focus that is not shown',()=>{
  // Only the turned panels are bound: any other rule in these files may name :focus-within.
  // A selector list is cut at its own commas, not at those inside :is() or :has().
  const cut=(list:string)=>{const out:string[]=[];let depth=0,from=0;
    for(let i=0;i<list.length;i++){const c=list[i];if(c==='(')depth++;else if(c===')')depth--;else if(c===','&&!depth){out.push(list.slice(from,i));from=i+1}}
    return [...out,list.slice(from)]};
  const named=(css:string)=>[...css.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/([^{}]+)\{/g)].flatMap(m=>cut(m[1]))
    .filter(sel=>/\.(leftWing|layerWing|rightWing|story)(?![\w-])/.test(sel)&&sel.includes(':focus-within')).map(sel=>sel.trim());
  expect(named('.story:is(:hover,:focus-within){}.a:focus-within,.layerWing:hover{}.storyline:focus-within{}')).toEqual(['.story:is(:hover,:focus-within)']);
  expect(named(room)).toEqual([]);
  expect(named(home)).toEqual([]);
});
it('FI-4 keeps both signed turns and a shown focus; the legacy rails and story retain their reading pose',async()=>{
  const {windows,pose}=await import('../app/roomLens.contract');
  for(const w of windows)for(const side of ['left','right'] as const){
    const rest=pose(w,side);expect(rest.yaw).toBe(side==='left'?16:-16);
    expect(pose(w,side,':hover').matrix).toEqual(rest.matrix);expect(pose(w,side,shown).matrix).toEqual(rest.matrix);
  }
  expect(room).toContain('.leftWing:not([data-key-room] *):hover,.leftWing:not([data-key-room] *)'+shown+'{transform:none}');
  expect(home).toMatch(/\.story:is\(:hover,:has\(:focus-visible:not\(h1,h2\)\)\)\s*\{\s*transform:\s*none;?\s*\}/);
});
