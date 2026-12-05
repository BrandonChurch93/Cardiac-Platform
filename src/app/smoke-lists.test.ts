import {existsSync,mkdtempSync,mkdirSync,readFileSync,readdirSync,statSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {basename,join,relative,resolve} from 'node:path';
import {describe,expect,it} from 'vitest';
// @ts-expect-error a plain module, read by Node as the runner reads it
import {GATE,HELPERS,KEPT_ENV,READINGS,SCRUBBED_ENV,classOf,nameOf,namedIn,scrubbed,verdict} from './smoke-lists.mjs';
// @ts-expect-error a plain module, read by Node as the runner reads it
import {run} from './smoke-run.mjs';

/** THE TWO LISTS AND THE RUNNER (the lead, 5 December 2026).
 * "BUILD as you advise (no shared build; in turn; every exit code kept; every failure listed at the end; non-zero if any
 * failed), with the agreement test of the two lists over every browser smoke on disk under src/app, whatever its name
 * pattern, helpers named in a closed list."
 * "'Runs in the gate': it passes or fails by its own exit code on a product fault, with no human reading. 'A reading': it
 * says so in its first line. A smoke that is pass or fail by design and fails today stands in the gate list and is reported
 * failing; nothing is classed a reading to keep the runner green."
 * The classes (6:49 AM MT): "PASS: exit 0 and the receipt's named count is 0. NAMED FAULTS: exit 0 and the receipt's
 * named count is 1 or more. The runner prints the count and each named line, and its own total does not read as passed
 * while one stands. FAIL: any other exit. The smoke is not changed; it stays its author's. A smoke with no receipt, or a
 * receipt with no named count, is classed by its exit code and the runner says 'no named count read'."
 * And for a smoke that sets no exit code and asserts nothing (8:30 AM MT): "the runner does not call them PASS. Three
 * words for how a script ended: PASS (it judges, exit 0), RAN (exit 0, judges nothing by its own exit code; counted
 * apart, never in the PASS total), FAIL (any other exit). The total gives the three counts apart." */
const root=resolve(__dirname,'..','..'),app=join(root,'src','app');
const named=(path:string)=>relative(root,path).split('\\').join('/');
const files=(dir:string):string[]=>readdirSync(dir).flatMap(name=>{
  const path=join(dir,name);return statSync(path).isDirectory()?files(path):[path];});
const isTest=(path:string)=>/\.test\./.test(basename(path));
/** A script: a file Node runs by itself. Every .mjs, .cjs and .js under src/app that is no test. */
const scripts=files(app).filter(path=>/\.(mjs|cjs|js)$/.test(path)&&!isTest(path)).map(named).sort();
const text=(file:string)=>readFileSync(join(root,file),'utf8');
/** A browser smoke is known by what it does, not by its name: it starts a browser. */
const startsBrowser=(file:string)=>/\.launch\s*\(|from\s*['"](playwright|playwright-core|puppeteer|puppeteer-core)['"]/.test(text(file));
const saysReading=(file:string)=>/\breading\b/i.test(text(file).split('\n')[0]);
type Entry={file:string;how:string;why:string};
const gate=(GATE as Entry[]).map(e=>e.file),readings=(READINGS as Entry[]).map(e=>e.file),helpers=Object.keys(HELPERS as Record<string,string>);

describe('the two lists agree with what is on disk under src/app',()=>{
  it('every script under src/app stands in exactly one list, and every listed file is on disk',()=>{
    const listed=[...gate,...readings,...helpers];
    expect([...listed].sort()).toEqual(scripts);
    expect(new Set(listed).size).toBe(listed.length);
  });
  it('every script that starts a browser is in the gate or is a reading; no helper starts one',()=>{
    expect(scripts.filter(startsBrowser).sort()).toEqual([...gate,...readings].sort());
    expect(helpers.filter(startsBrowser)).toEqual([]);
  });
  it('no other code file under src/app starts a browser unlisted',()=>{
    const others=files(app).filter(path=>/\.(ts|tsx|mts|cts|jsx|py|sh)$/.test(path)&&!isTest(path)).map(named);
    expect(others.filter(startsBrowser)).toEqual([]);
  });
  it('a reading says so in its first line, and nothing in the gate does',()=>{
    expect(readings.filter(file=>!saysReading(file))).toEqual([]);
    expect(gate.filter(saysReading)).toEqual([]);
  });
  it('each listed file has one line of reason and a way to be run that the runner knows',()=>{
    for(const e of [...GATE,...READINGS] as Entry[]){
      expect(e.why.length,e.file).toBeGreaterThan(0);expect(e.why,e.file).not.toMatch(/\n/);
      expect(['new','made','own'],e.file).toContain(e.how);
    }
    for(const why of Object.values(HELPERS as Record<string,string>)){expect(why.length).toBeGreaterThan(0);expect(why).not.toMatch(/\n/)}
  });
  it('the way each is run agrees with the script: a folder is given to those that take one, and to no other',()=>{
    for(const e of [...GATE,...READINGS] as Entry[]){
      const takes=/(?:const|,)\s*out\s*=\s*(?:resolve\()?process\.argv\[2\]/.test(text(e.file));
      expect(takes?['new','made']:['own'],e.file).toContain(e.how);
    }
  });
  it('a gate smoke marked as judging nothing sets no exit code and asserts nothing, and every other does one or the other',()=>{
    const judges=(file:string)=>/process\.exitCode\s*=|process\.exit\s*\(|\bassert\s*[.(]/.test(text(file));
    for(const e of GATE as (Entry&{judges?:boolean})[])expect(judges(e.file),e.file).toBe(e.judges!==false);
    for(const e of GATE as (Entry&{judges?:boolean})[])if(e.judges===false)expect(e.why,e.file).toMatch(/prints/);
  });
  it('names each smoke once',()=>{
    const names=[...gate,...readings].map(nameOf);
    expect(new Set(names).size).toBe(names.length);
    expect(nameOf('src/app/hairlines/smoke-drag.mjs')).toBe('hairlines-smoke-drag');
    expect(nameOf('src/app/verify-flow.mjs')).toBe('verify-flow');
  });
  it('every environment name a listed smoke reads is either scrubbed or kept, in closed lists',()=>{
    const read=new Set([...gate,...readings].flatMap(file=>[...text(file).matchAll(/process\.env\.([A-Za-z_][A-Za-z0-9_]*)/g)].map(m=>m[1])));
    const known=(name:string)=>(KEPT_ENV as string[]).includes(name)||(SCRUBBED_ENV as RegExp[]).some(re=>re.test(name));
    expect([...read].filter(name=>!known(name))).toEqual([]);
    expect((KEPT_ENV as string[]).filter(name=>(SCRUBBED_ENV as RegExp[]).some(re=>re.test(name)))).toEqual([]);
    const left=scrubbed({PATH:'/bin',CARDIAC_CHROME:'/c',PRIORBEAT_SERVE:'dev',PRIORBEAT_BEFORE:'/b',SCREENS:'FI-4',SIZES:'phone',WINDOWS:'1x1',FRAME:'3',SAFE_INSET:'0',HAIRLINE_SMOKE_SIZES:'wide',HAIRLINE_FLICK_RUNS:'1'});
    expect(left).toEqual({PATH:'/bin',CARDIAC_CHROME:'/c'});
  });
});

describe('how a script ended',()=>{
  it('PASS is exit 0 from a smoke that judges, with a named count of 0 or with none read',()=>{
    expect(classOf(0,0)).toBe('PASS');
    expect(classOf(0,null)).toBe('PASS');
    expect(classOf(0,null,true)).toBe('PASS');
  });
  it('RAN is exit 0 from a smoke that judges nothing by its own exit code, and is never PASS',()=>{
    expect(classOf(0,null,false)).toBe('RAN');
    expect(classOf(0,0,false)).toBe('RAN');
    expect(classOf(0,2,false)).toBe('NAMED FAULTS');
    expect(classOf(1,null,false)).toBe('FAIL');
  });
  it('NAMED FAULTS is exit 0 with a named count of 1 or more',()=>{
    expect(classOf(0,1)).toBe('NAMED FAULTS');
    expect(classOf(0,7)).toBe('NAMED FAULTS');
  });
  it('FAIL is any other exit, whatever the receipt says, and a run ended by a signal',()=>{
    expect(classOf(1,0)).toBe('FAIL');expect(classOf(2,null)).toBe('FAIL');expect(classOf(3,4)).toBe('FAIL');
    expect(classOf(null,0)).toBe('FAIL');
  });
  it('reads the named count from the receipts in a smoke\'s own folder, and says when there is none',()=>{
    const dir=mkdtempSync(join(tmpdir(),'smoke-lists-test-'));
    expect(namedIn(join(dir,'absent'))).toEqual({count:null,lines:[],from:[]});
    expect(namedIn(dir)).toEqual({count:null,lines:[],from:[]});
    writeFileSync(join(dir,'receipt.json'),JSON.stringify({failures:[]}));
    expect(namedIn(dir).count).toBe(null);
    writeFileSync(join(dir,'guide-receipt.json'),JSON.stringify({failures:[],named:['a line','another']}));
    expect(namedIn(dir)).toEqual({count:2,lines:['a line','another'],from:['guide-receipt.json']});
    // A folder the smoke made for itself, one level down, and a count given as a number.
    mkdirSync(join(dir,'priorbeat-x'));writeFileSync(join(dir,'priorbeat-x','receipt.json'),JSON.stringify({named:0}));
    expect(namedIn(dir)).toEqual({count:2,lines:['a line','another'],from:['guide-receipt.json','priorbeat-x/receipt.json']});
    writeFileSync(join(dir,'priorbeat-x','receipt.json'),JSON.stringify({named:3}));
    expect(namedIn(dir).count).toBe(5);
    // The smoke's own build is no receipt, and a file that is not JSON is passed over.
    mkdirSync(join(dir,'dist'));writeFileSync(join(dir,'dist','x.json'),JSON.stringify({named:9}));writeFileSync(join(dir,'torn.json'),'{');
    expect(namedIn(dir).count).toBe(5);
  });
  it('a named field that is neither a count nor a list is not read as zero',()=>{
    const dir=mkdtempSync(join(tmpdir(),'smoke-lists-test-'));
    writeFileSync(join(dir,'receipt.json'),JSON.stringify({named:'two'}));
    expect(()=>namedIn(dir)).toThrow(/neither a count nor a list/);
    writeFileSync(join(dir,'receipt.json'),JSON.stringify({named:-1}));
    expect(()=>namedIn(dir)).toThrow(/neither a count nor a list/);
  });
  it('the total does not read as passed while a fault or a failure stands',()=>{
    const row=(cls:string)=>({name:'x',list:'gate',cls});
    expect(verdict([row('PASS'),row('PASS')],2)).toMatchObject({passed:true,exit:0});
    expect(verdict([row('PASS'),row('PASS')],2).line).toMatch(/^SMOKES PASSED: 2 PASS, 0 RAN/);
    expect(verdict([row('PASS'),row('NAMED FAULTS')],2)).toMatchObject({passed:false,exit:2});
    expect(verdict([row('NAMED FAULTS'),row('FAIL')],2)).toMatchObject({passed:false,exit:1});
    expect(verdict([row('NAMED FAULTS'),row('FAIL')],2).line).toMatch(/^SMOKES NOT PASSED: 0 PASS, 0 RAN.*1 NAMED FAULTS, 1 FAIL/);
    expect(verdict([],0)).toMatchObject({passed:false,exit:1});
    // A part of the gate, all of it passing, is not the gate passed.
    expect(verdict([row('PASS')],2)).toMatchObject({passed:false,exit:0,part:true});
    expect(verdict([row('PASS')],2).line).toMatch(/PART RUN/);
    expect(verdict([row('PASS'),row('PASS')],2).line).not.toMatch(/PART RUN/);
  });
  it('RAN is counted apart, is never in the PASS count, and the total does not say PASSED over it',()=>{
    const row=(cls:string)=>({name:'x',list:'gate',cls});
    const total=verdict([row('PASS'),row('RAN'),row('RAN')],3);
    expect(total).toMatchObject({passed:false,exit:0,part:false});
    expect(total.line).toMatch(/^NOTHING FAILED, AND 2 OF THE GATE ONLY RAN: 1 PASS, 2 RAN/);
    expect(total.line).not.toMatch(/PASSED/);
    expect(verdict([row('RAN'),row('FAIL')],2).line).toMatch(/^SMOKES NOT PASSED: 0 PASS, 1 RAN.*1 FAIL/);
  });
});

describe('the runner',()=>{
  it('runs each in turn, keeps every exit code, goes on after a failure and lists every failure at the end',async()=>{
    const dir=mkdtempSync(join(tmpdir(),'smoke-run-test-')),order=join(dir,'order.txt'),runDir=join(dir,'run'),temp=join(dir,'t');mkdirSync(temp);
    const script=(name:string,body:string)=>{const file=join(dir,name+'.mjs');writeFileSync(file,
      `import {appendFileSync,mkdirSync,writeFileSync,mkdtempSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';\n`+
      `appendFileSync(${JSON.stringify(order)},${JSON.stringify(name)}+' begins\\n');await new Promise(r=>setTimeout(r,40));\n${body}\n`+
      `appendFileSync(${JSON.stringify(order)},${JSON.stringify(name)}+' ends\\n');`);return file};
    const entries=[
      {file:script('clean',`const out=process.argv[2];mkdirSync(out,{recursive:true});writeFileSync(join(out,'receipt.json'),JSON.stringify({named:[]}));console.log('SERVE='+(process.env.PRIORBEAT_SERVE??'unset'));`),how:'new',why:'w'},
      {file:script('fault',`console.log('TMP='+tmpdir());const out=mkdtempSync(join(tmpdir(),'own-'));writeFileSync(join(out,'receipt.json'),JSON.stringify({named:['the sheet passes the line by 3 px']}));`),how:'own',why:'w'},
      {file:script('broken',`console.error('it broke');process.exitCode=3;`),how:'made',why:'w'},
      {file:script('silent',`console.log(process.argv[2]);`),how:'made',why:'w'},
      {file:script('prints',`console.log('NaN');`),how:'made',judges:false,why:'w'},
    ];
    const printed:string[]=[];
    const result=await run(entries,[],{runDir,whole:entries.length,print:(line:string)=>printed.push(line),env:{...process.env,PRIORBEAT_SERVE:'dev',TMPDIR:temp},tmp:[temp],name:(file:string)=>basename(file,'.mjs')});
    expect(readFileSync(order,'utf8').trim().split('\n')).toEqual(['clean begins','clean ends','fault begins','fault ends','broken begins','broken ends','silent begins','silent ends','prints begins','prints ends']);
    expect(result.rows.map((r:{name:string;exit:number;cls:string;named:number|null})=>[r.name,r.exit,r.cls,r.named])).toEqual([
      ['clean',0,'PASS',0],['fault',0,'NAMED FAULTS',1],['broken',3,'FAIL',null],['silent',0,'PASS',null],['prints',0,'RAN',null]]);
    for(const r of result.rows)expect(r.seconds).toBeGreaterThan(0);
    expect(result.exit).toBe(1);expect(result.passed).toBe(false);
    const all=printed.join('\n');
    expect(all).toMatch(/fault.*NAMED FAULTS.*1/);
    expect(all).toMatch(/the sheet passes the line by 3 px/);
    expect(all).toMatch(/silent.*no named count read/);
    expect(all).toMatch(/broken.*FAIL.*exit 3/);
    expect(all).toMatch(/prints \| gate \| RAN \| exit 0 .*judges nothing by its own exit code/);
    expect(all).not.toMatch(/prints.*PASS/);
    expect(printed.at(-1)).toMatch(/^SMOKES NOT PASSED: 2 PASS, 1 RAN .*, 1 NAMED FAULTS, 1 FAIL; 5 of 5 in the gate run$/);
    // A smoke that makes its own folder is left its temporary folder; the runner reads the folder that appeared there.
    const fault=result.rows[1];
    expect(fault.folders.length).toBe(1);expect(fault.folders[0].startsWith(join(temp,'own-'))).toBe(true);
    expect(all).toContain('    its own folder: '+fault.folders[0]);
    expect(existsSync(join(runDir,'fault'))).toBe(false);
    expect(readFileSync(join(runDir,'fault.log'),'utf8')).toContain('TMP='+temp+'\n');
    // The smoke's own words are kept in its log, and the shell's switches do not reach it.
    expect(readFileSync(join(runDir,'clean.log'),'utf8')).toMatch(/SERVE=unset/);
    expect(readFileSync(join(runDir,'broken.log'),'utf8')).toMatch(/it broke/);
    expect(readFileSync(join(runDir,'silent.log'),'utf8')).toContain(join(runDir,'silent'));
  });
  it('a reading is run after the gate, judges nothing, and still fails the run when it cannot end',async()=>{
    const dir=mkdtempSync(join(tmpdir(),'smoke-run-test-'));
    const script=(name:string,body:string)=>{const file=join(dir,name+'.mjs');writeFileSync(file,body);return file};
    const ok={file:script('ok',''),how:'made',why:'w'},reads={file:script('reads','console.log("a figure")'),how:'made',why:'w'},dies={file:script('dies','process.exitCode=1'),how:'made',why:'w'};
    const opts=(n:string)=>({runDir:join(dir,n),whole:1,print:()=>{},env:process.env,name:(file:string)=>basename(file,'.mjs')});
    const good=await run([ok],[reads],opts('a'));
    expect(good.rows.map((r:{name:string;list:string;cls:string})=>[r.name,r.list,r.cls])).toEqual([['ok','gate','PASS'],['reads','reading','READ']]);
    expect(good).toMatchObject({passed:true,exit:0});
    const bad=await run([ok],[dies],opts('b'));
    expect(bad.rows[1]).toMatchObject({name:'dies',list:'reading',cls:'FAIL',exit:1});
    expect(bad).toMatchObject({passed:false,exit:1});
  });
  it('refuses a run folder that exists, so that no run writes over another',async()=>{
    const dir=mkdtempSync(join(tmpdir(),'smoke-run-test-'));
    await expect(run([],[],{runDir:dir,whole:0,print:()=>{},env:process.env})).rejects.toThrow(/exists/);
  });
});
