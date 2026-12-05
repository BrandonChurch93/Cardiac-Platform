// The runner of the browser smokes under src/app (the lead, 5 December 2026):
//   npm run build && npm run smokes -- [a new folder outside the checkout] [--readings] [--only name,name] [--list]
// What it does, and no more:
// - It makes NO build. A smoke that needs a build of its own makes it, in its own folder, as its author wrote; the
//   others read dist, which `npm run build` wrote. A stale dist is refused before anything runs.
// - It runs the gate list of src/app/smoke-lists.mjs IN TURN, one smoke at a time, each with its author's defaults:
//   the switches a shell may hold (the lists' SCRUBBED_ENV) are taken away, so the gate is the same gate each time.
// - It keeps every exit code, goes on after a failure, and lists every failure again at the end.
// - It says how each smoke ended: PASS (it judges; exit 0 and a named count of 0, or none read), RAN (exit 0 from a
//   smoke that judges nothing by its own exit code: counted apart, never a PASS), NAMED FAULTS (exit 0 and a named
//   count of 1 or more; the count and each named line are printed), FAIL (any other exit). A smoke with no receipt, or
//   a receipt with no named count, is classed by its exit code and the line says "no named count read".
// - Its own exit code: 1 when anything failed, 2 when nothing failed and a named fault stands, 0 otherwise. Its last line
//   gives the four counts apart and reads SMOKES PASSED only when the whole gate ran and every smoke in it is PASS.
// - --readings runs the reading list after the gate. A reading judges nothing (class READ); one that cannot run to its
//   end is a FAIL like any other.
// - --only runs a part, by the names --list prints; a part never reads as the gate passed.
// It sets NO time limit: none has been named. A smoke that never ends holds the runner; its log says how far it came.
// Every smoke's words go to <run folder>/<name>.log. What a smoke writes goes to <run folder>/<name>/ where its author
// takes a folder; a smoke that makes its own folder under the temporary folder is left to (the runner does NOT move the
// temporary folder: the browser puts a socket there and refuses a long path), and the runner prints the folders that
// appeared there while it ran and reads its receipt from them. The run folder must be new and outside the checkout (the
// hairline smokes refuse a folder inside it); with none given, one is made under the temporary folder.
import {spawn} from 'node:child_process';
import {closeSync,existsSync,lstatSync,mkdirSync,openSync,readFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {GATE,READINGS,classOf,nameOf,namedIn,scrubbed,verdict} from './smoke-lists.mjs';

/** One smoke, to its end. Resolves {exit, signal, seconds}; exit is null when a signal ended it. */
function once(file,args,env,log){
  return new Promise((done,fail)=>{
    const to=openSync(log,'w'),began=performance.now();
    const child=spawn(process.execPath,[file,...args],{env,stdio:['ignore',to,to]});
    const end=(exit,signal)=>{closeSync(to);done({exit,signal,seconds:Math.max(0.01,Math.round((performance.now()-began)/10)/100)})};
    child.on('error',error=>{closeSync(to);fail(error)});
    child.on('close',end);
  });
}

/** The folders now under the temporary folders that were not there `before`. */
const under=roots=>new Set(roots.flatMap(root=>existsSync(root)?readdirSync(root).map(name=>join(root,name)):[]));
const appeared=(roots,before)=>[...under(roots)].filter(path=>!before.has(path)&&existsSync(path)&&lstatSync(path).isDirectory()).sort();

/** Runs `gate`, then `readings`, in turn. opts: runDir (new), whole (how many the gate list holds), print, env, name,
 * tmp (the temporary folders a smoke may make its own folder under: the system's, and /tmp, which five smokes name). */
export async function run(gate,readings,{runDir,whole,print=console.log,env=process.env,name=nameOf,tmp=[...new Set([tmpdir(),'/tmp'])]}){
  if(existsSync(runDir))throw Error('The run folder exists; give a new one: '+runDir);
  mkdirSync(runDir,{recursive:true});
  const rows=[],clean=scrubbed(env);
  for(const [list,entries] of [['gate',gate],['reading',readings]])for(const entry of entries){
    const id=name(entry.file),dir=join(runDir,id),log=join(runDir,id+'.log'),own=entry.how==='own',before=own?under(tmp):null;
    if(entry.how==='made')mkdirSync(dir);
    const {exit,signal,seconds}=await once(entry.file,own?[]:[dir],clean,log);
    const folders=own?appeared(tmp,before):[dir],named={count:null,lines:[],from:[]};let unread=null;
    try{for(const folder of folders){const found=namedIn(folder);if(found.count!==null){named.count=(named.count??0)+found.count;named.lines.push(...found.lines);named.from.push(...found.from.map(f=>join(folder,f)))}}}
    catch(error){unread=error.message}
    const cls=unread?'FAIL':list==='reading'?(exit===0?'READ':'FAIL'):classOf(exit,named.count,entry.judges!==false);
    const row={name:id,file:entry.file,list,cls,exit,signal,seconds,named:named.count,lines:named.lines,judges:entry.judges!==false,why:entry.why,log,folders,unread};
    rows.push(row);print(lineOf(row));
    if(own)print('    its own folder: '+(folders.join(', ')||'none appeared'));
    if(cls==='NAMED FAULTS')for(const line of named.lines)print('    named: '+line);
  }
  const total=verdict(rows,whole),again=rows.filter(r=>r.cls==='FAIL'||r.cls==='NAMED FAULTS');
  if(again.length){print('');print('EVERY FAILURE AND EVERY NAMED FAULT, AGAIN:');
    for(const row of again){print(lineOf(row)+' | log: '+row.log);for(const line of row.cls==='NAMED FAULTS'?row.lines:[])print('    named: '+line)}}
  print('');print(total.line);
  return {rows,...total};
}

function lineOf(r){
  const count=r.unread?'the receipt was not read: '+r.unread:r.list==='reading'?'a reading, no judgement':r.named===null?'no named count read':'named count '+r.named;
  return [r.name,r.list,r.cls,r.exit===null?'ended by '+r.signal:'exit '+r.exit,r.seconds.toFixed(2)+' s',count+(r.list==='gate'&&!r.judges?'; judges nothing by its own exit code':'')].join(' | ');
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const args=process.argv.slice(2),flags=new Set(),given=[];let only=null;
  for(let i=0;i<args.length;i++){
    if(args[i]==='--only')only=(args[++i]??'').split(',').filter(Boolean);
    else if(args[i].startsWith('--'))flags.add(args[i]);
    else given.push(args[i]);
  }
  const flag=word=>flags.has(word),unknown=[...flags].filter(a=>!['--readings','--list'].includes(a));
  if(unknown.length||given.length>1||(only&&!only.length))throw Error('npm run smokes -- [a new folder outside the checkout] [--readings] [--only name,name] [--list]');
  if(!existsSync('package.json')||JSON.parse(readFileSync('package.json','utf8')).name!=='cardiac-platform')throw Error('Run from the root of the checkout: the smokes read config and dist by paths relative to it');
  if(flag('--list')){
    for(const [list,entries] of [['gate',GATE],['reading',READINGS]])for(const e of entries)console.log([nameOf(e.file),list,e.file,e.why].join(' | '));
  }else{
    const names=[...GATE,...READINGS].map(e=>nameOf(e.file)),strange=(only??[]).filter(n=>!names.includes(n));
    if(strange.length)throw Error('No smoke of that name (see --list): '+strange.join(', '));
    const pick=list=>only?list.filter(e=>only.includes(nameOf(e.file))):list;
    const gate=pick(GATE),readings=only?pick(READINGS):flag('--readings')?READINGS:[];
    const runDir=resolve(given[0]??join(tmpdir(),'priorbeat-smokes-'+new Date().toISOString().replace(/[-:.]/g,'')+'-'+process.pid));
    if((runDir+'/').startsWith(resolve('.')+'/'))throw Error('Give a new folder outside the checkout: '+runDir);
    const {builtIsStale}=await import('./smoke-server.mjs'),stale=builtIsStale();
    if(stale){console.error('SMOKES NOT RUN: the built site is stale: '+stale+'. The runner makes no build.');process.exit(1)}
    console.log('RUN FOLDER: '+runDir);
    console.log('IN TURN: '+gate.length+' of '+GATE.length+' in the gate'+(readings.length?', then '+readings.length+' reading(s)':'')+'. name | list | class | exit | seconds | named count');
    const result=await run(gate,readings,{runDir,whole:GATE.length});
    process.exitCode=result.exit;
  }
}
