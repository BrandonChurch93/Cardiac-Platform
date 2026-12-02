// Offline source witness. Reads Git objects only; mounts no components, calls no
// browser APIs, paints no pixels and writes no files. The full-file test pin
// remains a separate mandatory gate. Run from the repository root.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const base='eb60c141bbb09ff1c910f90e297d3c4ec5df2020';
const revisions=process.argv.slice(2);
if(!revisions.length)throw Error('Supply at least one full candidate Git commit');
const read=(rev,path)=>execFileSync('git',['show',rev+':src/app/'+path],{encoding:'utf8'});
const unique=(source,re,label)=>{
  const found=[...source.matchAll(re)];
  assert.equal(found.length,1,label+': expected one source match');return found[0][1]??found[0][0];
};
const sha=s=>createHash('sha256').update(s).digest('hex');
function collect(t,p){
  const buttons=[...t.matchAll(/<button\b[\s\S]*?<\/button>/g)].map(m=>m[0]);
  // Match complete actionable buttons (including guarding and dispatch), not
  // explanatory strings or how many controls happen to contain "review".
  const controls=buttons.filter(b=>/data-guide-target="(?:review-item|open-review|load-twin-record)"|dispatch\(\{type:'decide'/.test(b));
  assert.equal(controls.length,5,'review open, correct, both alternatives and sign');
  const alternatives=[...t.matchAll(/\(\[\['keep','Keep proposed outline'\],\['hold','Hold for recheck'\]\] as const\)\.map\(\(\[decision,text\]\)/g)];
  assert.equal(alternatives.length,2,'wide and dialog alternatives bind exact values');
  const manual=unique(p,/<button\b((?:(?!<button)[\s\S])*?)>Download demo handoff<\/button>/g,'manual submit button');
  assert.ok(manual.includes('type="submit"'));
  assert.doesNotMatch(manual,/\b(?:dispatch|receive|signPlan|prepareHandoff|click|submit|requestSubmit|createObjectURL)\s*\(/,
    'contact feedback may not invoke submission or mutate a case');
  return {
    // Includes no-context/missing-lines returns; real source/proposal painting
    // and contour IDs; "seen" dispatch and then onReady(true).
    sheet:unique(t,/(function Sheet\([\s\S]*?\n\})\nexport function ReviewLog/g,'section and readiness'),
    // The audit history displays actual stored decisions and selectedContour.
    history:unique(t,/(export function ReviewLog\([\s\S]*?\n\})\nexport function TwinIntake/g,'history'),
    focus:unique(t,/(<select value=\{f.id\} onChange=\{e=>dispatch\(\{type:'focusFlag',id:e.target.value\}\)\})/g,'focus'),
    bind:unique(t,/(<Sheet key=\{f.id\} index=\{f.slice\} flag=\{f\} dispatch=\{dispatch\} onReady=\{setReady\}\/>)/g,'focused section'),
    reviewed:unique(t,/(const correctionOnly=flags.every\([\s\S]*?;)/g,'four-correction gate'),
    signGate:unique(t,/(\{!s.remaining&&<>[\s\S]*?data-guide-target="load-twin-record")/g,'signoff visibility'),
    controls:controls.join('\n'),
    dispatchTypes:[...t.matchAll(/\bdispatch\(\{type:'([^']+)'/g)].map(m=>m[1]).join(','),
    // Button contact changed; form submit must still check identity/approval
    // before preparing a local download and registering its receipt.
    submit:unique(p,/(const submit=\(e:React.FormEvent\)=>\{[\s\S]*?\n  \};)/g,'manual submit'),
    form:unique(p,/(\{blocked\?<><p role="status">\{blocked\}<\/p>[\s\S]*?<form [^>]+onSubmit=\{submit\}[^>]*>)/g,'form gate')
  };
}
const t=read(base,'TwinIntake.tsx'),p=read(base,'SessionPanels.tsx'),canonical=collect(t,p);
// Negative controls run solely on strings in memory; no product mutation.
for(const changed of [
  t.replace("disabled={!ready||!s.intake.seen[f.id]}","disabled={!ready}"),
  t.replace("type:'decide',id:f.id,decision:'correct'","type:'decide',id:f.id,decision:'keep'"),
  t.replace('onReady?.(true)','onReady?.(false)')
])assert.notDeepEqual(collect(changed,p),canonical);
assert.notDeepEqual(collect(t,p.replace('prepareHandoff(s,{name,id})','prepareHandoff(s,{name,id:name})')),canonical);
assert.throws(()=>collect(t,p.replace('type="submit"','type="submit" onPointerDown={e=>e.currentTarget.form.requestSubmit()}')),/contact feedback/);
for(const rev of revisions){
  assert.match(rev,/^[0-9a-f]{40}$/);
  const twin=read(rev,'TwinIntake.tsx'),panels=read(rev,'SessionPanels.tsx');
  assert.deepEqual(collect(twin,panels),canonical,rev+': inspected source wiring differs');
  console.log(rev+'  TwinIntake '+sha(twin)+'  equivalent review/readiness/history/manual-submit source');
}
