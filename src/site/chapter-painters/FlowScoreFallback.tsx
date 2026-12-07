import React from 'react';
import {patients} from '../../app/routes';
import {record} from '../../copy/record';
import './FlowScoreFallback.css';

const osei=patients.find(patient=>patient.data==='osei')!;
const score=record('FI-7',osei).rows[0];

export function FlowScoreFallback(){
  return <div className="pb-flow-score-fallback">
    <dl><dt>{score.key}</dt><dd>{score.value}</dd></dl>
    <small>Illustrative location</small>
  </div>;
}
