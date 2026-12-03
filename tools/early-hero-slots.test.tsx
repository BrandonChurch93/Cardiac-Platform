import React from 'react';
import {renderToString} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {Product} from '../src/app/entry';
import {addresses,sections} from '../src/app/routes';
import css from '../src/ui/room.module.css';
// The gallery preview subscribes to a browser-only canvas snapshot, not an
// SSR store. Omit only the gallery rail; its Stage is a real sibling.
vi.mock('../src/app/CaseRail',async load=>({...await load<typeof import('../src/app/CaseRail')>(),CaseRail:()=>null}));
it('every actual Story/workspace component offers exactly one real slot; only Story advertises early ownership',()=>{
  try{
    for(const path of [...sections.map(s=>'/#'+s.code.toLowerCase()),...addresses.keys(),'/app/']){
      const url=new URL(path,'https://local.invalid');vi.stubGlobal('location',url);
      const html=renderToString(<Product hooks={{}}/>),native=url.pathname==='/';
      expect(html.split('class="'+css.stageSlot+'"').length-1,path).toBe(1);
      expect(html.split('data-first-heart-slot="'+css.heart+'"').length-1,path).toBe(native?1:0);
    }
    const sheet=readFileSync('src/ui/room.module.css','utf8');
    expect(sheet).toMatch(/\.stageSlot\{[^}]*position:relative/);
    expect(sheet).toMatch(/\.heart\{position:absolute;inset:0;/);
  }finally{vi.unstubAllGlobals()}
});
