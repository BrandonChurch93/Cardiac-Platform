import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import * as arrive from './arrive';

// The leaving copy of a screen is shown only if every box in it stands where the old one stood. A strip of cards
// that the visitor had moved sideways stood unmoved in the copy, so the copy was dropped and the panel was gone at
// once. These hold the scroll of every box inside a panel, both ways, from the old panel to its copy.
const source=readFileSync(new URL('./arrive.ts',import.meta.url),'utf8');
type Part={scrollLeft:number,scrollTop:number,marks:Map<string,string>,getAttribute(n:string):string|null,setAttribute(n:string,v:string):void,removeAttribute(n:string):void};
const part=(scrollLeft=0,scrollTop=0):Part=>{const marks=new Map<string,string>();
  return {scrollLeft,scrollTop,marks,getAttribute:n=>marks.get(n)??null,setAttribute:(n,v)=>{marks.set(n,v)},removeAttribute:n=>{marks.delete(n)}}};
// What the page does between the two halves: the copy is a clone, and a clone carries marks but no scroll.
const carry=(live:Part[])=>{const copy=live.map(()=>part());arrive.noteScroll(live,copy);arrive.standScrolled(copy.filter(c=>c.marks.size));return copy};

describe('the leaving copy stands scrolled as the old panel stood',()=>{
  it('a strip moved sideways (measured: the case strip moved 890 px at 1512x860)',()=>{
    const copy=carry([part(),part(890,0),part()]);
    expect(copy.map(c=>[c.scrollLeft,c.scrollTop])).toEqual([[0,0],[890,0],[0,0]]);
  });
  it('a box scrolled down, as before',()=>{
    expect(carry([part(0,212)]).map(c=>[c.scrollLeft,c.scrollTop])).toEqual([[0,212]]);
  });
  it('a box scrolled both ways, a part of a px kept, and a strip that runs the other way (a negative scroll)',()=>{
    expect(carry([part(60.5,33.25),part(-120,0)]).map(c=>[c.scrollLeft,c.scrollTop])).toEqual([[60.5,33.25],[-120,0]]);
  });
  it('marks no box that was not scrolled, and leaves no mark on the copy once it stands',()=>{
    const live=[part(),part(890,0),part(0,5)],copy=live.map(()=>part());
    arrive.noteScroll(live,copy);
    expect(copy.map(c=>[...c.marks.keys()])).toEqual([[],[arrive.scrollMark],[arrive.scrollMark]]);
    arrive.standScrolled(copy);
    expect(copy.every(c=>c.marks.size===0)).toBe(true);
  });
  it('marks nothing where the copy has not the same parts as the old panel',()=>{
    const copy=[part()];arrive.noteScroll([part(890,0),part()],copy);
    expect(copy[0].marks.size).toBe(0);
  });
  it('is what the copy is made and shown with: every part of every panel, and before the boxes are compared',()=>{
    expect(source).toMatch(/live\.forEach\(\(p,i\)=>\{[^}]*noteScroll\(within\(p\),within\(g\)\)/);
    const shown=source.indexOf("standScrolled(copy.querySelectorAll('['+scrollMark+']'))"),compared=source.indexOf('const same=ghosts.length===from.stood.length');
    expect(shown).toBeGreaterThan(-1);expect(compared).toBeGreaterThan(shown);
    expect(source).not.toMatch(/if\(e\.scrollTop>0\)/);
  });
});
