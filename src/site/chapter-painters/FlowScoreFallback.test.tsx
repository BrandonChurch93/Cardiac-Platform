import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {patients,sections} from '../../app/routes';
import {record} from '../../copy/record';
import {Story} from '../Story';

it('provides the Osei FI-7 score in the flow chapter without requiring a 3D fixture',()=>{
  const active=sections.find(s=>s.code==='S-5')!;
  const html=renderToStaticMarkup(<Story active={active} slot={()=>{}} open={()=>{}} play={()=>{}}/>);
  const flow=html.split('id="s-5"')[1].split('</section>')[0];
  const row=record('FI-7',patients.find(p=>p.data==='osei')!).rows[0];
  expect(flow).toContain('<dt>'+row.key+'</dt>');
  expect(flow).toContain('<dd>'+row.value+'</dd>');
  expect(flow).toContain('Illustrative location');
  expect(html.match(/class="pb-flow-score-fallback"/g)).toHaveLength(1);
});
