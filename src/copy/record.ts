import {config, type Case,word} from '../app/routes';
type Value={value:unknown,unit?:string,display?:string};
export const display=(v:Value)=>{const shown=v.display??(Array.isArray(v.value)?v.value.join(', '):String(v.value));return v.unit&&!shown.endsWith(v.unit)?shown+(v.unit==='%'?'':' ')+v.unit:shown};
export function metricAt(path:string):Value {
  let node:unknown=config;
  for(const key of path.split('.'))node=(node as Record<string,unknown>)[key];
  return node as Value;
}
export function fill(template:string, values:Record<string,string|undefined>={}) {
  return template.replace(/\{(\w+)\}/g,(_,k:string)=>String(metricAt(values[k]!).value));
}
export type Row={key:string,value:string};
const row=(key:string,value:Value|string|number):Row=>({key,value:typeof value==='object'?display(value):String(value)});
const {wren:w,osei:o,ilves:i,calloway:c,whitlock:t}=config.cases;
export function recordedRingCount(){
  const count=c.plan.rings?.value;
  return Number.isSafeInteger(count)&&count>=0?count:null;
}
const v=w.plans.v2;
const planRows=()=>[row('Lines',v.lines),row('Length',v.length),row('Points',v.points)];
export const signed=config.cases.people.find(p=>p.id===config.cases.signedInAs)!;
export function record(code:string,p?:Case):{title:string,rows:Row[],note?:string} {
  const result=(title:string,rows:Row[],note?:string)=>({title,rows,note});
  if(p?.data==='card-only') return result('Case listing',[row('Procedure',p.procedure),row('Status',p.status)],word('card-only'));
  switch(code){
    case 'IN-1':return result('Demo workspace',[row('Operator',signed.name),row('Team',config.cases.hospital)],'Enter the fictional workspace. No account is needed.');
    case 'IN-4':return result('Activity feed',[row('Twin',word('twin-ready')),row('Plan',word('needs-sign-off')),row('Room',word('received').replace('{room}',w.handoff.room.value))],'Events from the recorded case.');
    case 'TW-1':return p?.data==='whitlock'?result('CT acquisition',[row('Series',t.scan.type),row('Slices',t.scan.slices),row('Coverage',t.scan.coverage),row(word('motion-blur'),t.scan.motionBlurSlices),row('Verdict',t.scan.verdict)]):result('MRI acquisition',[row('Series',w.scans.mri.type),row('Slices',w.scans.mri.slices),row('Sharpness',w.scans.mri.sharpness),row('Slices with device glare',w.scans.mri.deviceGlareSlices)]);
    case 'TW-2':return result('Patient brief',[row('Resting rate',w.patient.restingRate),row('Pumping strength',w.patient.pumpingStrength),row('Shocks last month',w.patient.shocksLastMonth),row('Medication history',w.patient.drugs)]);
    case 'TW-3':return result('Twin assembly',[row('Source series',w.scans.mri.type),row('Source slices',w.scans.mri.slices),row('Recorded slice',w.twinBuild.slice)]);
    case 'TW-4':return result('Outline review',[row('Review slice',w.twinReview.slice),row('Accepted',w.twinReview.accepted),row('To review',w.twinReview.toReview),row('Scar confidence',w.twinReview.scarConfidence)]);
    case 'FI-1':return result('Key findings',w.keyFindings.map(k=>row(k.label,k.values.map(x=>display(metricAt(x))).join(' / '))));
    case 'FI-2':return result('Tissue composition',[row('Dense scar',w.scar.denseScar),row('Border zone',w.scar.borderZone),row('Healthy muscle',w.scar.healthyMuscle)],'Composition from the recorded demo case, not measured on this heart.');
    case 'FI-3':return result('Channel dimensions',w.channels.map(k=>row(k.name,[display(k.length),display(k.width)].join(' × '))),'Recorded channel dimensions. These rows are not registered markers on the 3D heart.');
    case 'FI-4':return result('Conduction velocity',[row('Healthy muscle',w.speeds.healthyMuscle),row(w.channels[0].name,w.speeds.channel1),row('Channel entrance',w.speeds.channel1Entrance)]);
    case 'FI-5':return result('Wall thickness',[row('Thinnest wall',w.wall.thinnest),row('Healthy wall',w.wall.healthyWall),row('Area under 3 mm',w.wall.under3mmArea)]);
    case 'FI-6':return result('Device events',w.deviceLog.map(e=>row(e.date+' · '+e.time,e.rate+' '+e.unit+' · '+e.event)));
    case 'FI-7':return p?.data==='wren'?result('Flow map',[row('Lowest score',w.flow.lowestFlowScore),row('Demo threshold',w.flow.line),row('Finding',w.flow.underTheLine)]):result('Flow map',[row('Lowest score',o.flow.score),row('Demo threshold',o.flow.line),row('Narrowings',o.narrowing.count)]);
    case 'FI-8':return result('Narrowing dimensions',[row('Narrowing',o.narrowing.percent),row('Length',o.narrowing.length),row('Narrowest width',o.narrowing.widthNarrowest),row('Plaque volume',o.plaque.total)]);
    case 'FI-9':return result('Section measurements',[row('Main chamber',w.sliceAndPeel.mainChamber),row('Dividing wall',w.sliceAndPeel.dividingWall)]);
    case 'FI-10':return result('Saved measurements',w.measurementsInProgress.map(m=>row(m.label,m)),w.pinnedNotes[0].text);
    case 'FI-11':return result('Upper chamber',[
      row('Main veins',c.veins.main),row('Small extra veins',c.veins.extra),
      row('Average wall thickness',c.wall.average),row('Thinnest wall',c.wall.thinnest),
      row('Food pipe behind back wall',c.foodPipe)]);
    case 'PL-1':return result('Pacing study',w.twinTest.loops.map(l=>row(l.name,l.ms+' '+l.unit)),w.twinTest.matchPercent.label+'.');
    case 'PL-2':return result('Treatment lines',[row('Loops',w.twinTest.loopsFound),...planRows()],word('through-the-wall'));
    case 'PL-3':return result('Test protocol',[row('Pacing points',w.twinTest.pacingPoints),...planRows()],word('through-the-wall'));
    case 'PL-4':return result('Recorded comparison',[row('First plan',w.plans.v1.result),row('Second plan',v.result),row('Test points',w.twinTest.pacingPoints)],w.result.text.value);
    case 'PL-5':return result('Safety distances',[row('Nearest artery',w.safety.nearestArtery),row('Breathing nerve',w.safety.breathingNerve),row('Demo artery rule',w.safety.arteryRule),row('Approach',w.plans.approach)],word('through-the-wall'));
    case 'PL-6':return result('Stent study',[row('Before',o.flow.score),row('With stent',o.flow.withStent),row('Diameter',o.stent.diameter),row('Length',o.stent.length)]);
    case 'PL-7':return result('Treatment rings',[
      row('Rings around the veins',recordedRingCount()??'Unavailable'),row('Points',c.plan.points),
      row('Recorded strength by wall thickness',`${display(c.plan.strengthMin)}–${display(c.plan.strengthMax)}; ${display(c.plan.nearFoodPipe)}`),
      row('Extra targets',`${display(c.plan.extraTargets)} · ${display(c.plan.extraTargetsLabel)}`),
      row('Planned time',c.plan.plannedTime)],'From the fictional plan record, not a new calculation.');
    case 'HO-1':return result('Recorded sign-offs',w.signoffs.map(s=>row(s.what,s.who+' · '+s.when)));
    case 'HO-2':return result('Plan sheet',[...planRows(),row('Approach',w.plans.approach)],w.signoffs.at(-1)!.what+'. '+w.signoffs.at(-1)!.who+'. '+w.signoffs.at(-1)!.when);
    case 'HO-3':return result('Recorded handoff',[row('Destination',w.handoff.room),row('Sent',w.handoff.sent),row('Version','Plan '+w.versions.current.plan+', Twin '+w.versions.current.twin)],'Showing the recorded transfer. No patient file is sent.');
    case 'HO-4':return result('Room preparation',[row('Approach',w.roomChecklist.approach),row('Sedation',w.roomChecklist.sedation),row('Device shocks',w.roomChecklist.deviceShocks),row('Expected length',w.roomChecklist.expectedLength)]);
    case 'HO-5':return result('Your plan',[row('Look','Your team studies the scan.'),row('Rehearse','The team tests a treatment on a twin of your heart.'),row('Prepare','The team takes a plan into the room.')]);
    case 'PO-1':return result('Room plan',[row('Room',w.handoff.room),row('Approach',w.plans.approach),...planRows()]);
    case 'PO-2':{
      const summary=(part:typeof i.planned)=>`${display(part.lines)} ${part.lines.value===1?'line':'lines'} · ${display(part.points)} ${part.points.value===1?'point':'points'} · ${display(part.length)}`;
      return result('Procedure record',[row('Planned',summary(i.planned)),row('Delivered',summary(i.delivered)),row('Room time',i.procedureTime),row('Final test',i.finalTest)]);
    }
    case 'PO-3':{
      const owner=p?.data==='ilves'&&p.id===i.patient.caseNumber.value&&p.slug===p.id.toLowerCase();
      const checks=owner&&Array.isArray(i.checks)?i.checks:[];
      const rows=checks.filter(x=>x&&Number.isSafeInteger(x.atMonths)&&x.atMonths>=0&&typeof x.text==='string')
        .sort((a,b)=>a.atMonths-b.atMonths).flatMap(x=>{
          const date=/^(\d+) months?,\s*/.exec(x.text),value=x.text.slice(date?.[0].length??0).trim();
          return value&&(!date||Number(date[1])===x.atMonths)?[row(x.atMonths+(x.atMonths===1?' month':' months'),value)]:[];
        });
      return result('Device checks',rows,rows.length?undefined:'No device checks are recorded for this case.');
    }
    case 'SY-1':return result('Model limits',[row('Scan day',w.scans.taken),row('Sharpness',w.scans.mri.sharpness),row('Glare slices',w.scans.mri.deviceGlareSlices)],fill(word('limits-first-line'),{day:'cases.wren.scans.taken'}));
    case 'SY-2':return result('Case history',config.cases.clock.map(e=>row(e.when,e.what)));
    case 'SY-3':return result('Workspace team',config.cases.people.map(o=>row(o.name,o.role)));
    case 'SY-4':return result('Workspace states',[],'Inspect the empty, loading and interrupted states.');
    default:return result('Workspace',[row('Team',config.cases.hospital)]);
  }
}
