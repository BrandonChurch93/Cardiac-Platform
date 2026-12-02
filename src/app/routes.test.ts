import {describe,it,expect} from 'vitest';
import {addresses,config,screens,sections,patients,demo,resolveRoute,screenPath,sectionPath,guide} from './routes';
import {record,fill} from '../copy/record';
describe('screen-flow contract',()=>{
  it('resolves every canonical screen, with or without the trailing slash',()=>{
    for (const s of screens)for(const path of [screenPath(s.code),screenPath(s.code).slice(0,-1)]){
      expect(resolveRoute(path)).toMatchObject({kind:'screen',screen:{code:s.code}});
    }
    expect(new Set(screens.map(s=>s.code)).size).toBe(38);
    expect(resolveRoute(config.routes.app)).toMatchObject({screen:{code:'IN-2'}});
  });
  it('only offers cases where the record grants a screen',()=>{
    for(const p of patients)for(const s of screens.filter(s=>s.case)){
      const path=config.routes.app+s.pattern.replace('{case}',p.slug);
      if(p.screens.includes(s.code))expect(resolveRoute(path)).toMatchObject({patient:p,screen:s});
      else expect(resolveRoute(path).kind).toBe('unknown');
    }
    expect(new Set(addresses.keys()).size).toBe(addresses.size);
  });
  it('gives each permitted screen an honest, non-empty record',()=>{
    for(const r of addresses.values())if(r.kind==='screen'){
      const item=record(r.screen.code,r.patient);expect(item.title).toBeTruthy();
      expect(JSON.stringify(item)).not.toMatch(/undefined|NaN/);
      if(r.patient?.data==='card-only')expect(item.note).toMatch(/listed only/);
    }
  });
  it('resolves the eight real section anchors and their live numbers',()=>{
    expect(sections).toHaveLength(8);
    for(const s of sections){expect(resolveRoute('/',sectionPath(s.code).slice(1))).toMatchObject({kind:'site',section:s});expect(fill(s.line,s.values)).not.toMatch(/[{}]/)}
  });
  it('guides the recorded case in the specified order and duration',()=>{
    expect(guide.reduce((sum,s)=>sum+s.ms,0)).toBeCloseTo(config.guidedCase.seconds*1000);
    for(const item of guide)expect(resolveRoute(screenPath(item.code,demo))).toMatchObject({screen:{code:item.code},patient:demo});
  });
});
