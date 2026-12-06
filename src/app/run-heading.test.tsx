import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,describe,it,expect} from 'vitest';
import {LocalStudy} from './LocalStudy';
import {preset,type Session} from './caseSession';
import {attachResult,runKey,replaySite,runReceipts} from '../core/run-receipt';
const draw=(s:Session,code='PL-3')=>renderToStaticMarkup(<LocalStudy session={s} code={code} dispatch={()=>{}}/>);
function finished(siteId:number|null,tested:number){
  const s=preset('PL-3'),k=runKey(s,siteId),id=runReceipts.begin(k),site=replaySite(siteId);
  runReceipts.finish(id,k,site,tested,{caseId:s.caseId,width:1,height:1,tickMs:.001,data:new Uint8Array(4)});
  s.result=attachResult({caseId:s.caseId,version:'1',space:'demo',lineCount:2,lengthMm:46,pointCount:14,loops:[],tested,siteId},id);return s;
}
describe('the actual plan replay heading',()=>{
  afterEach(()=>runReceipts.cancel());
  it('distinguishes a visible Site 12 replay from the complete 26-site test',()=>{
    const s=finished(null,26);
    for(const code of ['PL-3','PL-4'])expect(draw(s,code)).toContain('<h4>Replay: Site 12; 26 sites tested</h4>');
    expect(draw(s,'PL-1')).not.toContain('aria-label="Pacing replay"');
  });
  it('uses the single chosen site and never paints a stale result or an unrun sketch',()=>{
    const s=finished(0,1);expect(draw(s)).toContain('<h4>Replay: Site 1; 1 site tested</h4>');
    expect(draw({...s,caseId:'not-the-result-case'})).not.toContain('aria-label="Pacing replay"');
    expect(draw({...s,selected:'sketch',result:null})).not.toContain('aria-label="Pacing replay"');
  });
});
