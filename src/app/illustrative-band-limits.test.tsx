import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,expect,it,vi} from 'vitest';

const words='In the Wave view the bright band is illustrative. Its timing follows the simulated channel; its width and path on the heart are not a computed activation front.';
const paragraph='<p>'+words+'</p>';

async function limits(enabled?:boolean){
  vi.resetModules();
  vi.doUnmock('../core/illustrative-switch');
  if(enabled!==undefined)vi.doMock('../core/illustrative-switch',async importOriginal=>({
    ...await importOriginal<typeof import('../core/illustrative-switch')>(),illustrativeBandEnabled:enabled,
  }));
  const {RecordPane}=await import('./Workspace');
  const {byCode,demo}=await import('./routes');
  const {CaseContext}=await import('./SessionPanels');
  const {emptyBook}=await import('./caseSession');
  return renderToStaticMarkup(<CaseContext.Provider value={{book:emptyBook(),dispatch:()=>{}}}>
    <RecordPane screen={byCode('SY-1')} patient={demo}/>
  </CaseContext.Provider>);
}
afterEach(()=>{vi.doUnmock('../core/illustrative-switch');vi.resetModules();});
it('matches the actual build-time switch without a module override',async()=>{
  expect((await limits()).includes(paragraph)).toBe(process.env.VITE_FI4_ILLUSTRATIVE_BAND==='1');
});
it('places the exact disclosure immediately after the opening SY-1 note and before its safety reference',async()=>{
  const html=await limits(true),opening='<p>Built from scans taken Friday. The heart may have changed since.</p>';
  expect(html).toContain(opening+paragraph);
  expect(html.split(paragraph)).toHaveLength(2);
  expect(html.indexOf('<section aria-label="Safety check reference">')).toBeGreaterThan(html.indexOf(paragraph));
});
it('without the switch, preserves the original SY-1 note, readings and safety reference with no added markup',async()=>{
  const off=await limits(false),on=await limits(true);
  expect(off).not.toContain(words);
  expect(off).toContain('<p>Built from scans taken Friday. The heart may have changed since.</p><dl>');
  expect(off).toContain('<section aria-label="Safety check reference">');
  expect(on.replace(paragraph,'')).toBe(off);
});
