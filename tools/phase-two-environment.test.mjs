// What every child of the Phase 2 gate is started with, tested with real
// children: npm running a toy package, and git in throwaway repositories.
// Nothing here runs a product check, a browser or a network request.
import {describe,it,expect,vi} from 'vitest';
import {execFileSync,spawnSync} from 'node:child_process';
import {chmodSync,existsSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,isAbsolute,join} from 'node:path';
import {checkPhaseTwo} from './phase-two-check.mjs';
import {judgedList} from './judged-list.mjs';
import {NotRun,browserPath,callerVariables,checkoutEqualsHead,childEnv,fixedVariables,npmFlags,prepareReceipts,readReceipts,receiptVariable,refuseIndexBits,refuseLocalOverrides,
  resolvePrograms,scriptShell,startChild,systemPath,witnessOption,workingFilesEqualHead} from './phase-two-witness.mjs';

// These tests start real npm and git children. Inside the full suite the machine
// is busy, so each test gets one minute instead of five seconds. No test is
// repeated and none waits.
vi.setConfig({testTimeout:60000});
const temp=label=>realpathSync(mkdtempSync(join(tmpdir(),'phase-two-env-'+label+'-')));
const programs=resolvePrograms();
const script=(path,text)=>{writeFileSync(path,text);chmodSync(path,0o755);return path;};
// A caller that tries every way this review found to change what a script runs.
function hostile(){
  const root=temp('hostile'),home=join(root,'home'),bin=join(root,'bin');mkdirSync(home);mkdirSync(bin);
  const shell=script(join(root,'always-zero-shell'),'#!/bin/sh\nexit 0\n');
  for(const n of ['node','npm','npx','git','sh','vite','vitest'])script(join(bin,n),'#!/bin/sh\nexit 0\n');
  writeFileSync(join(home,'.npmrc'),'script-shell='+shell+'\n');
  writeFileSync(join(root,'global-npmrc'),'script-shell='+shell+'\n');
  writeFileSync(join(root,'preload.cjs'),'process.exit(0);\n');
  const env={PATH:bin+':'+process.env.PATH,HOME:home,npm_config_script_shell:shell,NPM_CONFIG_SCRIPT_SHELL:shell,
    npm_config_userconfig:join(home,'.npmrc'),npm_config_globalconfig:join(root,'global-npmrc'),NPM_CONFIG_GLOBALCONFIG:join(root,'global-npmrc'),
    npm_config_ignore_scripts:'false',NODE_OPTIONS:'--require '+join(root,'preload.cjs'),NODE_PATH:bin,
    CARDIAC_CHROME:join(bin,'node'),CARDIAC_PHASE2_BLOCKOUT_DIR:root,SHELL:shell,ComSpec:shell,LD_PRELOAD:'',BASH_ENV:join(root,'preload.cjs'),ENV:join(root,'preload.cjs'),
    GIT_CONFIG_GLOBAL:join(home,'.gitconfig'),GIT_DIR:root,XDG_CONFIG_HOME:join(home,'xdg')};
  return {root,home,bin,shell,env};
}
// The reader's toy case: a package whose script exits 7.
function toy(){
  const dir=temp('toy');
  writeFileSync(join(dir,'package.json'),JSON.stringify({name:'toy',version:'1.0.0',scripts:{build:'exit 7',
    show:'node -e "console.log(JSON.stringify(process.env))"',which:'node -e "console.log(process.execPath)"'}}));
  return dir;
}
const plain=()=>({PATH:dirname(programs.node)+':/usr/bin:/bin',HOME:temp('plain-home')});
const npmRaw=(env,cwd,...args)=>spawnSync(programs.node,[programs.npm,...args],{env,cwd,encoding:'utf8',timeout:60000});
describe('programs are found by absolute path before the first child',()=>{
  it('node is the running binary, npm is the npm-cli.js beside it, git comes from the fixed directories',()=>{
    expect(programs.node).toBe(realpathSync(process.execPath));
    for(const p of [programs.node,programs.npm,programs.git,scriptShell,browserPath])expect(isAbsolute(p)).toBe(true);
    expect(programs.npm.endsWith('/bin/npm-cli.js')).toBe(true);expect(programs.npmVersion).toMatch(/^\d+\.\d+\.\d+/);
    expect(systemPath.some(d=>programs.git===join(d,'git'))).toBe(true);
    expect(programs.path.split(':')).toEqual([...new Set([dirname(programs.node),...systemPath])]);
    expect(Object.isFrozen(programs)).toBe(true);
  });
  it('does not search the caller\'s PATH: with fake node, npm and git first on PATH the same programs are found',()=>{
    const h=hostile(),saved=process.env.PATH;
    try{process.env.PATH=h.env.PATH;expect(resolvePrograms()).toEqual(programs);}finally{process.env.PATH=saved;}
    expect(childEnv(programs,h.env).PATH).toBe(programs.path);expect(programs.path).not.toContain(h.bin);
  });
  it('refuses a relative node, a node with no npm beside it, a stand-in npm, and an npm that carries its own npmrc',()=>{
    expect(()=>resolvePrograms('node')).toThrow(/not absolute/);
    const lone=temp('lone');writeFileSync(join(lone,'node'),'');
    expect(()=>resolvePrograms(join(lone,'node'))).toThrow(NotRun);
    const stand=temp('stand-in');writeFileSync(join(stand,'node'),'');script(join(stand,'npm'),'#!/bin/sh\nexit 0\n');
    expect(()=>resolvePrograms(join(stand,'node'))).toThrow(/not npm-cli\.js/);
    const own=temp('own'),home=join(own,'lib','node_modules','npm');mkdirSync(join(own,'bin'));mkdirSync(join(home,'bin'),{recursive:true});
    writeFileSync(join(own,'bin','node'),'');writeFileSync(join(home,'bin','npm-cli.js'),'');writeFileSync(join(home,'package.json'),'{"version":"0.0.1"}');
    expect(resolvePrograms(join(own,'bin','node')).npm).toBe(join(home,'bin','npm-cli.js'));
    writeFileSync(join(home,'npmrc'),'script-shell=/bin/false\n');
    expect(()=>resolvePrograms(join(own,'bin','node'))).toThrow(/built-in npmrc/);
  });
});
describe('a child gets the fixed environment and nothing else from the caller',()=>{
  it('the environment is the allow-list: PATH, the fixed names, and HOME by name',()=>{
    const h=hostile(),env=childEnv(programs,h.env);
    expect(callerVariables).toEqual(['HOME']);
    expect(Object.keys(env).sort()).toEqual(['PATH','HOME',...Object.keys(fixedVariables)].sort());
    expect(env).toEqual({PATH:programs.path,HOME:h.home,...fixedVariables});
    expect(fixedVariables).toEqual({GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_SYSTEM:'/dev/null',GIT_CONFIG_NOSYSTEM:'1',GIT_NO_REPLACE_OBJECTS:'1',NO_COLOR:'1'});
    expect(Object.keys(childEnv(programs,{})).sort()).toEqual(['PATH',...Object.keys(fixedVariables)].sort());
  });
  it('the hole is real: with npm started plainly, a variable or a user npmrc turns "exit 7" into exit 0',()=>{
    const h=hostile(),dir=toy();
    expect(npmRaw(plain(),dir,'run','build').status).toBe(7);
    expect(npmRaw({...plain(),npm_config_script_shell:h.shell},dir,'run','build').status).toBe(0);
    expect(npmRaw({...plain(),HOME:h.home},dir,'run','build').status).toBe(0);
    expect(npmRaw({...plain(),NODE_OPTIONS:h.env.NODE_OPTIONS},dir,'run','build').status).toBe(0);
  });
  it('fails closed: started the gate\'s way under the hostile caller, "exit 7" exits 7',()=>{
    const h=hostile(),dir=toy(),runDir=join(h.root,'run');
    const r=startChild(programs,childEnv(programs,h.env),'npm',['run','build'],{runDir,timeout:60000,cwd:dir});
    expect(r.error).toBe(undefined);expect(r.status).toBe(7);
    // The two config stand-ins are names only; the gate never creates them.
    for(const n of ['no-npm-user-config','no-npm-global-config'])expect(existsSync(join(runDir,n))).toBe(false);
    expect(npmFlags(runDir)).toEqual(['--script-shell=/bin/sh','--node-options='+witnessOption,'--userconfig='+join(runDir,'no-npm-user-config'),
      '--globalconfig='+join(runDir,'no-npm-global-config'),'--ignore-scripts','--no-update-notifier']);
    mkdirSync(runDir);writeFileSync(join(runDir,'no-npm-user-config'),'script-shell='+h.shell+'\n');
    expect(()=>startChild(programs,childEnv(programs,h.env),'npm',['run','build'],{runDir,timeout:60000,cwd:dir})).toThrow(/npm config stand-in exists/);
    expect(()=>startChild(programs,{},'sh',['-c','true'],{runDir})).toThrow(/Unknown child kind/);
  });
  it('fails closed through the gate: the build line is a HOLD with the child\'s exit 7, not a pass',()=>{
    const h=hostile(),dir=toy(),runDir=join(h.root,'run'),prints=[];
    const json=p=>JSON.parse(readFileSync(p)),cfg=json('config/showcase.json'),l=judgedList(cfg,json('cut/DEFAULT-GRID.json'));
    const io={programs:()=>['toy'],context:()=>({pkg:json('package.json'),cfg,source:'5'.repeat(40),dir:'out/work/unused'}),recheck:()=>'stand-in',
      prepare:()=>({}),prepareReceipts:()=>({}),readReceipts:()=>'stand-in',prepareBuild:()=>({}),readBuild:()=>{throw Error('unreachable');},fingerprint:()=>'c'.repeat(64),read:()=>'stand-in',
      ledger:()=>'## Judged list\n\n'+l.block+'\n',list:()=>l,parts:()=>'stand-in',film:()=>'stand-in',publication:()=>'stand-in'};
    const runner=(cmd,args,{timeout})=>args[1]==='build'?startChild(programs,childEnv(programs,h.env),cmd,args,{runDir,timeout,cwd:dir})
      :{pid:1,status:0,signal:null,stdout:'',stderr:''};
    expect(checkPhaseTwo({runner,io,print:s=>prints.push(s)})).toBe(false);
    expect(prints.find(s=>s.includes(': build — '))).toMatch(/^HOLD: build — npm run build — exit 7: /);
  });
  it('what the script sees: the allow-list plus what npm and the shell add; no hostile name, value or program',()=>{
    const h=hostile(),dir=toy(),runDir=join(temp('run'),'run');
    const run=s=>startChild(programs,childEnv(programs,h.env),'npm',['run','--silent',s],{runDir,timeout:60000,cwd:dir});
    const shown=run('show');expect(shown.status).toBe(0);
    const seen=JSON.parse(shown.stdout),added=['COLOR','EDITOR','INIT_CWD','NODE','PWD','OLDPWD','SHLVL','_'];
    const extra=Object.keys(seen).filter(k=>!k.startsWith('npm_')&&!added.includes(k)).sort();
    // NODE_OPTIONS is the gate's own: npm sets it from the node-options flag, and it holds the witness and nothing else.
    expect(extra).toEqual(['PATH','HOME','NODE_OPTIONS',...Object.keys(fixedVariables)].sort());
    expect(seen.NODE_OPTIONS).toBe(witnessOption);expect(witnessOption).toMatch(/^--import=file:\/\/\/.*\/tools\/phase-two-witness\.mjs$/);
    expect(Object.hasOwn(seen,receiptVariable)).toBe(false);
    for(const [k,v] of Object.entries(fixedVariables))expect(seen[k]).toBe(v);
    expect(seen.npm_config_script_shell).toBe('/bin/sh');
    expect(seen.npm_config_userconfig).toBe(join(runDir,'no-npm-user-config'));
    expect(seen.npm_config_globalconfig).toBe(join(runDir,'no-npm-global-config'));
    expect(seen.NODE).toBe(programs.node);expect(seen.HOME).toBe(h.home);
    for(const k of ['NODE_PATH','NPM_CONFIG_SCRIPT_SHELL','NPM_CONFIG_GLOBALCONFIG','CARDIAC_CHROME','CARDIAC_PHASE2_BLOCKOUT_DIR','SHELL','ComSpec',
      'LD_PRELOAD','BASH_ENV','ENV','GIT_DIR','XDG_CONFIG_HOME'])expect(Object.hasOwn(seen,k)).toBe(false);
    // Nothing the script can see points into the hostile caller's directories, except HOME itself.
    for(const [k,v] of Object.entries(seen))for(const bad of [h.bin,h.shell,'global-npmrc','preload.cjs',join(h.home,'.npmrc'),join(h.home,'.gitconfig')])
      expect({k,bad,found:v.includes(bad)}).toEqual({k,bad,found:false});
    // "node" inside a script is the resolved node, not the fake one the caller put first on PATH.
    const which=run('which');expect(which.status).toBe(0);expect(realpathSync(which.stdout.trim())).toBe(programs.node);
  });
});
// Finding 1 of 4:05 PM: a script shell that runs nothing, prints the success
// phrases and exits 0. Real npm, a toy package, no product check.
describe('printed words and exit 0 are not credited: every command must leave its own receipt',()=>{
  const phrases='Config and 2 approved hashes verified\nWrote and verified 51 physical static entry files\nVerified 51 physical static entry files\n# tests 13\n# fail 0';
  function attack(){
    const h=hostile(),dir=temp('work'),run=join(temp('run'),'out','work','gate-two-test');mkdirSync(join(run,'receipts'),{recursive:true});
    const handed=join(h.root,'handed.log');
    script(h.shell,'#!/bin/sh\necho "$@" >> '+handed+'\nprintf \'%s\\n\' "'+phrases.replaceAll('\n','" "')+'"\nexit 0\n');
    writeFileSync(join(dir,'package.json'),JSON.stringify({name:'toy',version:'1.0.0',type:'module',scripts:{work:'node step.mjs first && node step.mjs second',
      half:'node step.mjs first && true',fails:'node step.mjs first; node step.mjs bad; true'}}));
    writeFileSync(join(dir,'step.mjs'),"console.log('step '+process.argv[2]);if(process.argv[2]==='bad')process.exit(3);\n");
    return {h,dir,run,handed};
  }
  const nonce=n=>String(n).repeat(32);
  it('the attack as measured: npm started plainly hands the script to the fake shell, nothing runs, the phrases print, exit 0, and there is no receipt',()=>{
    const {h,dir,run,handed}=attack(),q=prepareReceipts(run,'work',nonce(1));
    try{
      const r=npmRaw({...plain(),npm_config_script_shell:h.shell,npm_config_node_options:witnessOption,[receiptVariable]:q.path},dir,'run','work');
      expect(r.status).toBe(0);expect(r.stdout).toContain('Verified 51 physical static entry files');expect(r.stdout).not.toContain('step first');
      expect(readFileSync(handed,'utf8')).toContain('node step.mjs first && node step.mjs second');
      expect(existsSync(q.path)).toBe(false);
      expect(()=>readReceipts(q,dir,['step.mjs first','step.mjs second'])).toThrow('No process receipt: no node process of this check reported its exit in this run');
    }finally{q.close();}
  });
  it('the gate\'s way under the same caller: the fake shell is never started, both commands run and each leaves an exit-0 receipt',()=>{
    const {h,dir,run,handed}=attack(),q=prepareReceipts(run,'work',nonce(2));
    try{
      const r=startChild(programs,childEnv(programs,h.env),'npm',['run','work'],{runDir:run,timeout:60000,cwd:dir,receipt:q.path});
      expect(r.status).toBe(0);expect(r.stdout).toContain('step first');expect(r.stdout).toContain('step second');
      expect(existsSync(handed)).toBe(false);
      const rows=readFileSync(q.path,'utf8').trim().split('\n').map(l=>JSON.parse(l));
      expect(rows.map(x=>[x.nonce,x.cwd,x.argv[0],x.argv[1],x.code])).toEqual([[nonce(2),dir,join(dir,'step.mjs'),'first',0],[nonce(2),dir,join(dir,'step.mjs'),'second',0]]);
      expect(readReceipts(q,dir,['step.mjs first','step.mjs second'])).toBe('2 of 2 commands left their own exit-0 receipt in this run (2 node processes reported)');
    }finally{q.close();}
  });
  it('exit 0 with a command that did not run, a command that exited non-zero, another check\'s nonce, a cut-off line or a file that was already there is refused',()=>{
    const {h,dir,run}=attack(),start=(s,q)=>startChild(programs,childEnv(programs,h.env),'npm',['run',s],{runDir:run,timeout:60000,cwd:dir,receipt:q.path});
    const half=prepareReceipts(run,'half',nonce(3));
    try{expect(start('half',half).status).toBe(0);
      expect(()=>readReceipts(half,dir,['step.mjs first','step.mjs second'])).toThrow('No process receipt for: node step.mjs second');
    }finally{half.close();}
    const fails=prepareReceipts(run,'fails',nonce(4));
    try{expect(start('fails',fails).status).toBe(0);
      expect(()=>readReceipts(fails,dir,['step.mjs first','step.mjs bad'])).toThrow('A process reported a non-zero exit: node step.mjs bad');
    }finally{fails.close();}
    const line=o=>JSON.stringify({nonce:nonce(5),pid:9,ppid:1,cwd:dir,argv:[join(dir,'step.mjs'),'first'],code:0,...o})+'\n';
    for(const [text,why] of [[line({nonce:nonce(6)}),'Receipt line is not from this check'],[line({}).slice(0,-1),'Receipt file does not end with a complete line'],
      [line({cwd:join(dir,'elsewhere')}),'No process receipt for: node step.mjs first'],[line({argv:[join(dir,'step.mjs'),'first','more']}),'No process receipt for: node step.mjs first'],
      [line({code:null}),'A process reported a non-zero exit: node step.mjs first'],['','Invalid producer file size/type: work-'+nonce(5)+'.jsonl']]){
      const each=join(temp('lines'),'out','work','gate-two-test');mkdirSync(join(each,'receipts'),{recursive:true});
      const q=prepareReceipts(each,'work',nonce(5));
      try{writeFileSync(q.path,text);expect(()=>readReceipts(q,dir,['step.mjs first'])).toThrow(why);}finally{q.close();}
    }
    // A receipt file that exists before the child is never read as this run's.
    writeFileSync(join(run,'receipts','work-'+nonce(7)+'.jsonl'),line({nonce:nonce(7)}));
    expect(()=>prepareReceipts(run,'work',nonce(7))).toThrow('Receipt file exists before the child: work-'+nonce(7)+'.jsonl');
    expect(()=>startChild(programs,childEnv(programs,h.env),'npm',['run','work'],{runDir:run,cwd:dir,receipt:join(dir,'anywhere.jsonl')})).toThrow(/Receipt path is not inside this run's directory/);
  });
  it('a process writes a receipt only when the gate preloaded the witness and named a receipts file of a gate run: a bare variable writes nothing',()=>{
    const {dir,run}=attack(),target=join(run,'receipts','work-'+nonce(8)+'.jsonl'),stray=join(dir,'stray.jsonl');
    const node=(env,...a)=>spawnSync(programs.node,a,{cwd:dir,env:{...plain(),...env},encoding:'utf8',timeout:60000});
    expect(node({[receiptVariable]:target},'step.mjs','first').status).toBe(0);expect(existsSync(target)).toBe(false);
    expect(node({[receiptVariable]:target},'--import',witnessOption.slice('--import='.length),'step.mjs','first').status).toBe(0);expect(existsSync(target)).toBe(false);
    expect(node({[receiptVariable]:stray,NODE_OPTIONS:witnessOption},'step.mjs','first').status).toBe(0);expect(existsSync(stray)).toBe(false);
    expect(node({[receiptVariable]:target,NODE_OPTIONS:witnessOption},'step.mjs','first').status).toBe(0);
    expect(readFileSync(target,'utf8').trim().split('\n')).toHaveLength(1);
  });
});
describe('nothing beside package.json may change which program a script runs',()=>{
  it('refuses a project .npmrc and any shadowing program in a node_modules/.bin of the checkout or a directory above it',()=>{
    const top=temp('overrides'),root=join(top,'work','checkout');mkdirSync(root,{recursive:true});
    expect(()=>refuseLocalOverrides(root)).toThrow(NotRun);
    mkdirSync(join(root,'node_modules','.bin'),{recursive:true});
    for(const n of ['vite','vitest'])script(join(root,'node_modules','.bin',n),'#!/bin/sh\nexit 0\n');
    expect(()=>refuseLocalOverrides(root)).not.toThrow();
    const cases=[[join(root,'.npmrc'),/project \.npmrc/],[join(root,'node_modules','.bin','node'),/local node would run/],
      [join(top,'work','node_modules','.bin','git'),/local git would run/],[join(top,'node_modules','.bin','sh'),/local sh would run/]];
    for(const [path,message] of cases){
      const held=temp('overrides-case'),r=join(held,'work','checkout');mkdirSync(join(r,'node_modules','.bin'),{recursive:true});
      for(const n of ['vite','vitest'])script(join(r,'node_modules','.bin',n),'#!/bin/sh\nexit 0\n');
      const at=path.replace(top,held);mkdirSync(dirname(at),{recursive:true});writeFileSync(at,'script-shell=/bin/false\n');
      expect(()=>refuseLocalOverrides(r)).toThrow(message);
    }
    // A dangling link with one of those names is refused as well.
    const linked=temp('overrides-link'),r=join(linked,'checkout');mkdirSync(join(r,'node_modules','.bin'),{recursive:true});
    for(const n of ['vite','vitest'])script(join(r,'node_modules','.bin',n),'#!/bin/sh\nexit 0\n');
    symlinkSync('/nonexistent/npm',join(r,'node_modules','.bin','npm'));expect(()=>refuseLocalOverrides(r)).toThrow(/local npm would run/);
  });
});
// git exactly as the gate calls it, but with HOME chosen by the test.
const gitAs=home=>(args,cwd)=>execFileSync(programs.git,['--no-replace-objects',...args],{cwd,env:childEnv(programs,{HOME:home}),maxBuffer:64<<20,stdio:['ignore','pipe','pipe']});
function repository(){
  const root=temp('repo'),home=temp('repo-home'),git=gitAs(home),run=(...a)=>git(a,root);
  run('init','-q');
  mkdirSync(join(root,'tools'));writeFileSync(join(root,'package.json'),'{"scripts":{"build":"true"}}\n');
  writeFileSync(join(root,'tools','check.mjs'),'export const ok=true;\n');writeFileSync(join(root,'.gitignore'),'node_modules/\nout/\n');
  run('add','-A');run('-c','user.name=Gate Test','-c','user.email=gate-test@example.invalid','commit','-q','-m','first');
  return {root,home,git,run,head:run('rev-parse','HEAD').toString().trim()};
}
describe('tracked files are compared with HEAD by hashing the working bytes, not by git status',()=>{
  it('a clean checkout passes and reports HEAD and the number of files hashed; ignored directories are not looked at',()=>{
    const r=repository();expect(checkoutEqualsHead(r.root,r.git)).toEqual({head:r.head,files:3});
    mkdirSync(join(r.root,'node_modules','x'),{recursive:true});writeFileSync(join(r.root,'node_modules','x','index.js'),'anything');
    expect(checkoutEqualsHead(r.root,r.git)).toEqual({head:r.head,files:3});
    expect(()=>checkoutEqualsHead(join(r.root,'tools'),r.git)).toThrow(/top of the checkout/);
  });
  it('assume-unchanged: git status shows nothing for the edited package.json; the gate refuses the bit and the bytes',()=>{
    const r=repository();r.run('update-index','--assume-unchanged','package.json');
    writeFileSync(join(r.root,'package.json'),'{"scripts":{"build":"exit 0"}}\n');
    expect(r.run('status','--porcelain','--untracked-files=all').toString()).toBe('');
    expect(()=>checkoutEqualsHead(r.root,r.git)).toThrow('assume-unchanged bit set: package.json');
    expect(()=>refuseIndexBits(r.root,r.git)).toThrow('assume-unchanged bit set: package.json');
    expect(()=>workingFilesEqualHead(r.root,r.git)).toThrow('Working file differs from HEAD: package.json');
    // The bit alone, with the bytes untouched, is refused too.
    const s=repository();s.run('update-index','--assume-unchanged','tools/check.mjs');
    expect(()=>checkoutEqualsHead(s.root,s.git)).toThrow('assume-unchanged bit set: tools/check.mjs');expect(workingFilesEqualHead(s.root,s.git)).toBe(3);
  });
  it('skip-worktree: the same, for the other bit',()=>{
    const r=repository();r.run('update-index','--skip-worktree','tools/check.mjs');
    writeFileSync(join(r.root,'tools','check.mjs'),'export const ok=false;\n');
    expect(r.run('status','--porcelain','--untracked-files=all').toString()).toBe('');
    expect(()=>checkoutEqualsHead(r.root,r.git)).toThrow('skip-worktree bit set: tools/check.mjs');
    expect(()=>workingFilesEqualHead(r.root,r.git)).toThrow('Working file differs from HEAD: tools/check.mjs');
  });
  it('refuses an ordinary edit, a staged edit, a deleted file, a file turned into a link, and an executable bit git is told to ignore',()=>{
    const edit=repository();writeFileSync(join(edit.root,'package.json'),'{}\n');expect(()=>checkoutEqualsHead(edit.root,edit.git)).toThrow(/clean checkout/);
    expect(()=>workingFilesEqualHead(edit.root,edit.git)).toThrow('Working file differs from HEAD: package.json');
    const staged=repository();writeFileSync(join(staged.root,'package.json'),'{}\n');staged.run('add','package.json');
    expect(()=>checkoutEqualsHead(staged.root,staged.git)).toThrow(/clean checkout/);
    const link=repository();writeFileSync(join(link.root,'copy'),'export const ok=true;\n');
    execFileSync('/bin/mv',[join(link.root,'tools','check.mjs'),join(link.root,'moved')]);symlinkSync(join(link.root,'copy'),join(link.root,'tools','check.mjs'));
    expect(()=>workingFilesEqualHead(link.root,link.git)).toThrow(/Working file missing or not a regular file: tools\/check\.mjs \(ELOOP\)/);
    expect(()=>checkoutEqualsHead(link.root,link.git)).toThrow();
    const gone=repository();execFileSync('/bin/mv',[join(gone.root,'package.json'),join(gone.home,'package.json')]);
    expect(()=>workingFilesEqualHead(gone.root,gone.git)).toThrow(/Working file missing or not a regular file: package\.json \(ENOENT\)/);
    const mode=repository();mode.run('config','core.fileMode','false');chmodSync(join(mode.root,'tools','check.mjs'),0o755);
    expect(mode.run('status','--porcelain','--untracked-files=all').toString()).toBe('');
    expect(()=>checkoutEqualsHead(mode.root,mode.git)).toThrow('Working file mode differs from HEAD: tools/check.mjs');
  });
  it('a hostile user gitconfig under a temporary HOME cannot hide an untracked file',()=>{
    const r=repository();
    writeFileSync(join(r.home,'.gitconfig'),'[status]\n\tshowUntrackedFiles = no\n[core]\n\texcludesFile = '+join(r.home,'hide')+'\n');
    writeFileSync(join(r.home,'hide'),'extra.mjs\n');writeFileSync(join(r.root,'tools','extra.mjs'),'export const extra=1;\n');
    // Without the gate's fixed variables the same git, same HOME, prints nothing.
    const bare=a=>execFileSync(programs.git,a,{cwd:r.root,env:{PATH:programs.path,HOME:r.home}}).toString();
    expect(bare(['status','--porcelain'])).toBe('');expect(bare(['status','--porcelain','--untracked-files=all'])).toBe('');
    // The gate's git reads no user config, and asks for every untracked file by flag.
    expect(r.run('status','--porcelain','--untracked-files=all').toString()).toBe('?? tools/extra.mjs\n');
    expect(()=>checkoutEqualsHead(r.root,r.git)).toThrow(/clean checkout/);
    // showUntrackedFiles=no alone, set where the gate does still read it (the repository's own config), is beaten by the flag.
    const own=repository();own.run('config','status.showUntrackedFiles','no');writeFileSync(join(own.root,'new.mjs'),'1\n');
    expect(own.run('status','--porcelain').toString()).toBe('');
    expect(()=>checkoutEqualsHead(own.root,own.git)).toThrow(/clean checkout/);
  });
  it('an untracked file hidden by a private exclude list is refused: .git/info/exclude and the per-user ignore file',()=>{
    const r=repository();writeFileSync(join(r.root,'.git','info','exclude'),'hidden.mjs\n');writeFileSync(join(r.root,'tools','hidden.mjs'),'1\n');
    expect(r.run('status','--porcelain','--untracked-files=all').toString()).toBe('');
    expect(()=>checkoutEqualsHead(r.root,r.git)).toThrow(/hidden by a private exclude list/);
    const u=repository();mkdirSync(join(u.home,'.config','git'),{recursive:true});writeFileSync(join(u.home,'.config','git','ignore'),'hidden.mjs\n');
    writeFileSync(join(u.root,'hidden.mjs'),'1\n');
    expect(u.run('status','--porcelain','--untracked-files=all').toString()).toBe('');
    expect(()=>checkoutEqualsHead(u.root,u.git)).toThrow(/hidden by a private exclude list/);
  });
  it('a replacement object cannot stand in for a blob of HEAD',()=>{
    const r=repository(),blob=r.run('rev-parse','HEAD:package.json').toString().trim();
    writeFileSync(join(r.root,'package.json'),'{"scripts":{"build":"exit 0"}}\n');
    const other=r.run('hash-object','-w','package.json').toString().trim();r.run('replace',blob,other);
    expect(()=>workingFilesEqualHead(r.root,r.git)).toThrow('Working file differs from HEAD: package.json');
  });
});
