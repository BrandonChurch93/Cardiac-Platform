import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {addresses,demo,resolveRoute,screenPath} from './routes';
import {Workspace} from './Workspace';

// Inspect ordinary route markup, not the links inside the optional screen index.
for(const [path,r] of addresses){
  if(r.kind!=='screen'||!r.patient||r.screen.code==='SY-1')continue;
  it('only offers a real same-case limits record on '+path,()=>{
    const markup=renderToStaticMarkup(<Workspace screen={r.screen} patient={r.patient}
      dockedTools={false} slot={()=>{}} open={()=>{}} play={()=>{}} previousStage=""/>);
    const links=[...markup.matchAll(/<a \b[^>]*?href="([^"]+)"[^>]*>(.*?)<\/a>/gs)]
      .filter(m=>m[2].replace(/<[^>]+>/g,'').trim()==='Model limits');
    if(!r.patient!.screens.includes('SY-1')){expect(links).toHaveLength(0);return}
    expect(links.length).toBeGreaterThan(0);
    for(const l of links){
      expect(l[1]).toBe(screenPath('SY-1',r.patient));
      expect(resolveRoute(l[1])).toMatchObject({screen:{code:'SY-1'},patient:{slug:r.patient!.slug}});
    }
    if(r.screen.code==='FI-4'&&r.patient===demo)expect(links).toHaveLength(1);
  });
}
