import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {byCode,demo,screenPath} from './routes';
import {emptyBook} from './caseSession';
import {wallBookReducer as reduce,type WallBook} from './wallPoint';
import {Workspace} from './Workspace';
import {CaseContext} from './SessionPanels';

const enter=(b:WallBook,code:string)=>reduce(b,{type:'enter',code});
const page=(book:WallBook)=>renderToStaticMarkup(
  <CaseContext.Provider value={{book,dispatch:()=>{}}}>
    <Workspace screen={byCode('PL-5')} patient={demo} dockedTools={false}
      slot={()=>{}} open={()=>{}} play={()=>{}} previousStage="Plan"/>
  </CaseContext.Provider>);
const text=(html:string)=>html.replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();

describe('visitor-facing safety workspace',()=>{
  it('identifies the model and invented case without replacing the required disclosure',()=>{
    const markup=page(enter(emptyBook(),'PL-5'));
    const name=markup.match(/<figure[^>]*aria-label="([^"]*)"/)![1];
    const foot=text(markup.match(/<footer[^>]*>(.*?)<\/footer>/)![1]);
    expect(name).toBe('Heart workspace, '+byCode('PL-5').heartState);expect(markup).not.toContain('<figcaption');expect(markup).not.toContain('Scene PL-5');
    expect(foot).toContain('Invented case / '+demo.id);
    expect(foot).not.toMatch(/Screen-flow study|Phase 01/);
    expect(markup).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*>[^<]*(?:<i[^>]*><\/i>)?Demo data<\/button>/);
    expect(markup).toContain('From the approved demo record, not a new measurement.');
  });
  it('keeps native disclosure/action order and honest sketch versus recorded state',()=>{
    let b=reduce(enter(emptyBook(),'PL-2'),{type:'editSketch',paths:[[[3,4],[8,7]]]});
    b=enter(b,'PL-5');
    function check(book:WallBook,redoDisabled:boolean){
      const m=page(book),d=m.match(/<details([^>]*)><summary>Working copy ([\s\S]*?)<\/details>/);
      expect(d).not.toBeNull();expect(d![1]).not.toMatch(/\bopen\b/);
      const buttons=[...d![2].matchAll(/<button([^>]*)>([^<]*)<\/button>/g)];
      expect(buttons.map(b=>b[2])).toEqual(['Restore starting state: Safety check','Undo change','Redo change']);
      expect(buttons.map(b=>b[1].includes('disabled'))).toEqual([false,false,redoDisabled]);
      return m;
    }
    expect(check(b,true)).toContain('No safety measurements are available for this selection.');
    b=reduce(b,{type:'restore',code:'PL-5'});expect(check(b,true)).toContain('Recorded safety distances');
    b=reduce(b,{type:'undo'});const m=check(b,false);
    expect(m).toContain('No safety measurements are available for this selection.');
    expect(m).toContain('href="'+screenPath('HO-1',demo)+'">Team review');
    expect(enter(enter(b,'HO-1'),'PL-5').current).toBe(b.current);
  });
});
