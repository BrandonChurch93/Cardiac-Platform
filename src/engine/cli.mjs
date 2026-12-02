import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {availableParallelism,cpus} from 'node:os';
import config from '../../config/showcase.json' with {type:'json'};
import spec from './wall.json' with {type:'json'};
import {engine,caseId,space,pacingSites,fixturePaths} from './index.mjs';

const demo=config.cases.wren;
const print=o=>console.log(JSON.stringify(o,(_k,v)=>ArrayBuffer.isView(v)?Array.from(v):v,2));
const digest=o=>createHash('sha256').update(JSON.stringify(o,(_k,v)=>ArrayBuffer.isView(v)?Array.from(v):v)).digest('hex');
function check(){
  const measured=[];
  for(const name of ['baseline','v1','v2']){
    const paths=fixturePaths(name),runs=[];let first, result;
    for(let i=0;i<5;i++){
      const start=performance.now();result=engine(caseId,paths,{mapSiteId:0});
      runs.push(Number((performance.now()-start).toFixed(3)));
      const hash=digest(result);if(!i)first=hash;else assert.equal(hash,first);
    }
    assert.ok(Math.max(...runs)<config.engine.maxRunMs,'Full case exceeded runtime budget');
    assert.equal(result.tested.length,demo.twinTest.pacingPoints.value);
    if(name==='baseline'){
      assert.equal(result.loops.length,demo.twinTest.loopsFound.value);
      result.loops.forEach((l,i)=>assert.ok(Math.abs(l.durationTicks*result.tickMs-demo.twinTest.loops[i].ms)<=config.checks.loopToleranceMs));
    }else{
      const key=demo.plans[name];
      assert.equal(result.lines.length,key.lines.value);assert.equal(result.totalLengthMm,key.length.value);
      if(key.points)assert.equal(result.pointCount,key.points.value);
      if(name==='v1')assert.deepEqual(result.loops.map(l=>l.id),[2]);
      else assert.ok(result.tested.every(s=>s.sourceAlive&&!s.hits.length));
    }
    measured.push({fixture:name,sites:result.tested.length,loops:result.loops.map(l=>({id:l.id,ms:l.durationTicks*result.tickMs})),
      totalLengthMm:result.totalLengthMm,pointCount:result.pointCount,runMs:runs,canonicalResultSha256:first});
  }
  print({check:'pass',scope:'Built-in fictional wall chart only; solver time excludes serialization and worker startup.',
    caseId,space,budgetMs:config.engine.maxRunMs,node:process.version,platform:process.platform,
    arch:process.arch,logicalCpusAvailable:availableParallelism(),cpu:cpus()[0]?.model,measured});
}

function main(){
  const [cmd='check',...args]=process.argv.slice(2);
  if(cmd==='check'&&!args.length)return check();
  if(cmd==='describe'&&!args.length)return print({caseId,disclaimer:config.brand.footLine,
    caseDisplayName:demo.patient.name.value,space,spec,seed:config.seed,sites:pacingSites()});
  if(cmd!=='run')throw new Error('Use check, describe, or run [--fixture=v1 | --paths=<JSON>] [--site=0] [--map-site=0]');
  let paths=null;const options={},seen=new Set();
  for(const arg of args){
    const eq=arg.indexOf('='),key=arg.slice(0,eq),value=arg.slice(eq+1);
    if(eq<0||seen.has(key))throw new Error('Expected a unique option with a value');
    seen.add(key);
    if(key==='--fixture'||key==='--paths'){
      if(paths!==null)throw new Error('Use either a fixture or coordinate paths');
      paths=key==='--fixture'?fixturePaths(value):JSON.parse(value);
      if(!Array.isArray(paths))throw new Error('Expected an array of wall strokes');
    }else if((key==='--site'||key==='--map-site')&&/^\d+$/.test(value)){
      options[key==='--site'?'siteId':'mapSiteId']=Number(value);
    }else throw new Error('Unknown option or invalid value');
  }
  print(engine(caseId,paths??[],options));
}
try{main();}catch(e){console.error(e.message);process.exitCode=1;}
