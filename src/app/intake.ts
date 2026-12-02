import {config} from './routes';
import {outside} from './sliceMesh';
const w=config.cases.wren,focus=w.twinReview.slice.value,build=w.twinBuild.slice.value;
// The record supplies count and two anchor slices, but no flag indices/masks.
// These four named QA fixtures are authored examples, not historical findings.
export const flags=[
  {id:'A',slice:Math.round(focus*.68),mesh:'LV',label:'LV cavity',dx:-2.5,dz:0},
  {id:'B',slice:focus,mesh:outside,label:'Exterior',dx:0,dz:2},
  {id:'C',slice:Math.round((focus+build)/2),mesh:'RV',label:'RV cavity',dx:2,dz:-1},
  {id:'D',slice:build,mesh:outside,label:'Exterior',dx:-1,dz:-2}
] as const;
export type Flag=typeof flags[number];export type Decision='correct'|'keep'|'hold';
export type Evidence={id:string,slice:number,mesh:string,hash:string,proposalHash:string,segments:number};
export type Reviewed={evidence:Evidence,decision:Decision,history:Decision[]};
export type Intake={series:'mri'|null,slice:number,flag:string,seen:Record<string,Evidence>,decisions:Record<string,Reviewed>};
export const makeIntake=(code:string):Intake=>({series:['TW-1','TW-2'].includes(code)?null:'mri',slice:build,flag:flags[0].id,seen:{},decisions:{}});
export const remainingFlags=(i:Intake)=>flags.filter(f=>!i.decisions[f.id]||i.decisions[f.id].decision==='hold');
export function validEvidence(e:Evidence){return flags.some(f=>e.id===f.id&&e.mesh===f.mesh&&e.slice===f.slice)&&e.segments>0&&Number.isInteger(e.segments)&&[e.hash,e.proposalHash].every(x=>/^[0-9a-f]{8}$/.test(x))&&e.hash!==e.proposalHash}
export const selectedContour=(r:Reviewed)=>r.decision==='correct'?r.evidence.hash:r.decision==='keep'?r.evidence.proposalHash:null;
