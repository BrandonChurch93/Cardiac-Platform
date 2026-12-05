// What every child of the Phase 2 gate is started with, tested with real
// children: npm running a toy package, and git in throwaway repositories.
// Nothing here runs a product check, a browser or a network request.
import {afterEach,describe,it,expect,vi} from 'vitest';
import {execFileSync,spawnSync} from 'node:child_process';
import {chmodSync,existsSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,isAbsolute,join} from 'node:path';
import {checkPhaseTwo,expectedProcesses,makeChildHome,programLines,skippedLimit,skippedRecord,verifyCpuOutput} from './phase-two-check.mjs';
import {pathToFileURL} from 'node:url';
import {judgedList} from './judged-list.mjs';
import {NotRun,browserPath,browserVersion,callerVariables,checkoutEqualsHead,childEnv,endGroup,fixedVariables,homeFolders,homeVariables,noHome,npmFlags,prepareReceipts,readReceipts,receiptVariable,refuseIndexBits,refuseLocalOverrides,
  resolvePrograms,scriptShell,startChild,systemPath,witnessOption,workingFilesEqualHead} from './phase-two-witness.mjs';
// A stand-in for the gate's suite record (Job 6b), so that short stand-in outputs are read by the same rules.
const standInSuite=Object.freeze([Object.freeze({skipped:93,ran:1,script:'vitest run',config:Object.freeze({'vite.config.ts':'a'.repeat(64),'vitest.config.ts':'b'.repeat(64)}),reason:'a stand-in record for the tests of the gate'})]);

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
    GIT_CONFIG_GLOBAL:join(home,'.gitconfig'),GIT_DIR:root,XDG_CONFIG_HOME:join(home,'xdg'),XDG_CACHE_HOME:join(home,'xdg-cache'),XDG_DATA_HOME:join(home,'xdg-data'),
    FONTCONFIG_FILE:join(home,'.config','fontconfig','fonts.conf'),FONTCONFIG_PATH:join(home,'.config','fontconfig'),FONTCONFIG_SYSROOT:root,FC_DEBUG:'1'};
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
// A run directory shaped like the gate's, and in it the home the gate would make for one check.
const newRun=()=>{const run=join(temp('run'),'out','work','gate-two-test');mkdirSync(join(run,'home'),{recursive:true});mkdirSync(join(run,'receipts'));return run;};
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
  it('the environment is the fixed list: PATH and the fixed names; nothing is copied from the caller, HOME included',()=>{
    const h=hostile(),env=childEnv(programs,h.env);
    expect(callerVariables).toEqual([]);expect(Object.isFrozen(callerVariables)).toBe(true);
    expect(Object.keys(env).sort()).toEqual(['PATH',...Object.keys(fixedVariables)].sort());
    expect(env).toEqual({PATH:programs.path,...fixedVariables});expect(env.HOME).toBe('/dev/null');expect(noHome).toBe('/dev/null');
    expect(fixedVariables).toEqual({HOME:'/dev/null',GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_SYSTEM:'/dev/null',GIT_CONFIG_NOSYSTEM:'1',GIT_NO_REPLACE_OBJECTS:'1',NO_COLOR:'1'});
    expect(childEnv(programs,{})).toEqual(env);expect(childEnv(programs)).toEqual(env);
    for(const v of Object.values(env))expect(v.includes(h.root)).toBe(false);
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
      '--globalconfig='+join(runDir,'no-npm-global-config'),'--workspaces=false','--ignore-scripts','--no-update-notifier']);
    mkdirSync(runDir);writeFileSync(join(runDir,'no-npm-user-config'),'script-shell='+h.shell+'\n');
    expect(()=>startChild(programs,childEnv(programs,h.env),'npm',['run','build'],{runDir,timeout:60000,cwd:dir})).toThrow(/npm config stand-in exists/);
    expect(()=>startChild(programs,{},'sh',['-c','true'],{runDir})).toThrow(/Unknown child kind/);
  });
  it('fails closed through the gate: the build line is a HOLD with the child\'s exit 7, not a pass',()=>{
    const h=hostile(),dir=toy(),runDir=join(h.root,'run'),prints=[];
    const json=p=>JSON.parse(readFileSync(p)),cfg=json('config/showcase.json'),l=judgedList(cfg,json('cut/DEFAULT-GRID.json'));
    const io={programs:()=>['toy'],freeBytes:()=>Number.MAX_SAFE_INTEGER,testConfig:()=>standInSuite[0].config,context:()=>({pkg:json('package.json'),cfg,source:'5'.repeat(40),dir:'out/work/unused'}),recheck:()=>'stand-in',
      prepare:()=>({}),prepareReceipts:()=>({}),readReceipts:()=>'stand-in',prepareBuild:()=>({}),readBuild:()=>{throw Error('unreachable');},fingerprint:()=>'c'.repeat(64),read:()=>'stand-in',
      ledger:()=>'## Judged list\n\n'+l.block+'\n',list:()=>l,parts:()=>'stand-in',film:()=>'stand-in',publication:()=>'stand-in'};
    const runner=(cmd,args,{timeout})=>args[1]==='build'?startChild(programs,childEnv(programs,h.env),cmd,args,{runDir,timeout,cwd:dir})
      :{pid:1,status:0,signal:null,stdout:'',stderr:''};
    expect(checkPhaseTwo({runner,io,print:s=>prints.push(s),record:standInSuite})).toBe(false);
    expect(prints.find(s=>s.includes(': build — '))).toMatch(/^HOLD: build — npm run build — exit 7: /);
  });
  it('what the script sees: the allow-list plus what npm and the shell add; no hostile name, value or program',()=>{
    const h=hostile(),dir=toy(),runDir=join(temp('run'),'run');
    const run=s=>startChild(programs,childEnv(programs,h.env),'npm',['run','--silent',s],{runDir,timeout:60000,cwd:dir});
    const shown=run('show');expect(shown.status).toBe(0);
    const seen=JSON.parse(shown.stdout),added=['COLOR','EDITOR','INIT_CWD','NODE','PWD','OLDPWD','SHLVL','_'];
    const extra=Object.keys(seen).filter(k=>!k.startsWith('npm_')&&!added.includes(k)).sort();
    // NODE_OPTIONS is the gate's own: npm sets it from the node-options flag, and it holds the witness and nothing else.
    expect(extra).toEqual(['PATH','NODE_OPTIONS',...Object.keys(fixedVariables)].sort());
    expect(seen.NODE_OPTIONS).toBe(witnessOption);expect(witnessOption).toMatch(/^--import=file:\/\/\/.*\/tools\/phase-two-witness\.mjs$/);
    expect(Object.hasOwn(seen,receiptVariable)).toBe(false);
    for(const [k,v] of Object.entries(fixedVariables))expect(seen[k]).toBe(v);
    expect(seen.npm_config_script_shell).toBe('/bin/sh');
    expect(seen.npm_config_userconfig).toBe(join(runDir,'no-npm-user-config'));
    expect(seen.npm_config_globalconfig).toBe(join(runDir,'no-npm-global-config'));
    expect(seen.NODE).toBe(programs.node);expect(seen.HOME).toBe('/dev/null');
    for(const k of ['NODE_PATH','NPM_CONFIG_SCRIPT_SHELL','NPM_CONFIG_GLOBALCONFIG','CARDIAC_CHROME','CARDIAC_PHASE2_BLOCKOUT_DIR','SHELL','ComSpec',
      'LD_PRELOAD','BASH_ENV','ENV','GIT_DIR','XDG_CONFIG_HOME'])expect(Object.hasOwn(seen,k)).toBe(false);
    // Nothing the script can see points into the hostile caller's directories, its home included.
    for(const [k,v] of Object.entries(seen))for(const bad of [h.root,h.home,h.bin,h.shell,'global-npmrc','preload.cjs'])
      expect({k,bad,found:v.includes(bad)}).toEqual({k,bad,found:false});
    // "node" inside a script is the resolved node, not the fake one the caller put first on PATH.
    const which=run('which');expect(which.status).toBe(0);expect(realpathSync(which.stdout.trim())).toBe(programs.node);
  });
});
// Reviewer's return of 5:17 PM and ruling G3 of 5:34 PM. HOME was handed to every child, and a fontconfig file under it
// changed what the screens check measured. No child gets the caller's home any more: each npm child gets a new directory
// of the run that the gate makes, holding only empty config, cache and data folders, and no font variable is passed on.
describe('a child\'s home is a new directory of this run with empty config, cache and data folders, never the caller\'s',()=>{
  const fonts='<?xml version="1.0"?>\n<fontconfig><match target="pattern"><edit name="family" mode="assign" binding="strong"><string>Liberation Sans Narrow</string></edit></match></fontconfig>\n';
  function set(){
    const h=hostile(),dir=toy(),run=newRun(),home=makeChildHome(run,'build');
    mkdirSync(join(h.home,'.config','fontconfig'),{recursive:true});writeFileSync(join(h.home,'.config','fontconfig','fonts.conf'),fonts);
    writeFileSync(join(dir,'look.cjs'),"const fs=require('fs'),e=process.env,h=e.HOME;console.log(JSON.stringify({home:h,os:require('os').homedir(),files:fs.readdirSync(h).sort(),"+
      "xdg:[e.XDG_CONFIG_HOME,e.XDG_CACHE_HOME,e.XDG_DATA_HOME],config:fs.readdirSync(e.XDG_CONFIG_HOME),font:Object.keys(e).filter(k=>/^(FONTCONFIG|FC_)/.test(k)),"+
      "fonts:fs.existsSync(h+'/.config/fontconfig/fonts.conf')}))\n");
    writeFileSync(join(dir,'package.json'),JSON.stringify({name:'toy',version:'1.0.0',scripts:{look:'node look.cjs'}}));
    return {h,dir,run,home};
  }
  const start=(s,o)=>startChild(programs,childEnv(programs,s.h.env),'npm',['run','--silent','look'],{runDir:s.run,timeout:60000,cwd:s.dir,...o});
  it('the gate makes the home with exactly the four empty folders, and refuses to make one that is already there',()=>{
    const run=newRun(),home=makeChildHome(run,'screens');
    expect(home).toBe(join(run,'home','screens'));expect(homeFolders).toEqual(['.config','.cache','.local','.local/share']);
    expect(execFileSync('/usr/bin/find',[home,'-mindepth','1'],{encoding:'utf8'}).trim().split('\n').sort()).toEqual(['.cache','.config','.local','.local/share'].map(d=>join(home,d)));
    expect(homeVariables(home)).toEqual({HOME:home,XDG_CONFIG_HOME:join(home,'.config'),XDG_CACHE_HOME:join(home,'.cache'),XDG_DATA_HOME:join(home,'.local','share')});
    expect(()=>makeChildHome(run,'screens')).toThrow(/EEXIST/);
  });
  it('the script sees the run\'s home and its folders; no font variable and no font settings file of the caller reaches it',()=>{
    const s=set(),r=start(s,{home:s.home});
    // npm itself has put its log folder there by the time the script runs; nothing else was added.
    expect(r.status).toBe(0);
    expect(JSON.parse(r.stdout)).toEqual({home:s.home,os:s.home,files:['.cache','.config','.local','.npm'],xdg:[join(s.home,'.config'),join(s.home,'.cache'),join(s.home,'.local','share')],
      config:[],font:[],fonts:false});
    // The hole as it was at 7665da6: the caller's HOME handed over, and the font settings file is found.
    const old=spawnSync(programs.node,[programs.npm,...npmFlags(s.run),'run','--silent','look'],{cwd:s.dir,encoding:'utf8',timeout:60000,
      env:{...childEnv(programs),HOME:s.h.home,XDG_CONFIG_HOME:join(s.h.home,'.config'),XDG_CACHE_HOME:s.h.home,XDG_DATA_HOME:s.h.home}});
    expect(old.status).toBe(0);expect(JSON.parse(old.stdout)).toMatchObject({home:s.h.home,fonts:true,config:['fontconfig']});
  });
  it('refuses a home outside the run, a home the gate did not make whole, a used home, a link, a missing directory and a name that is not a check',()=>{
    const s=set(),outside=temp('outside-home'),inside=/Child home is not inside this run's directory/,fresh=/Child home is not a new empty directory/;
    expect(()=>start(s,{home:outside})).toThrow(inside);
    expect(()=>start(s,{home:s.h.home})).toThrow(inside);
    expect(()=>start(s,{home:join(s.run,'home')})).toThrow(inside);
    expect(()=>start(s,{home:join(s.run,'home','Build2')})).toThrow(inside);
    expect(()=>start(s,{home:join(s.run,'home','routes')})).toThrow(/ENOENT/);
    mkdirSync(join(s.run,'home','test'));
    expect(()=>start(s,{home:join(s.run,'home','test')})).toThrow(fresh);
    symlinkSync(s.h.home,join(s.run,'home','screens'));
    expect(()=>start(s,{home:join(s.run,'home','screens')})).toThrow(fresh);
    const used=makeChildHome(s.run,'guided');mkdirSync(join(used,'.config','fontconfig'));writeFileSync(join(used,'.config','fontconfig','fonts.conf'),fonts);
    expect(()=>start(s,{home:used})).toThrow(fresh);
    const cached=makeChildHome(s.run,'layoutcheck');writeFileSync(join(cached,'.cache','x'),'');
    expect(()=>start(s,{home:cached})).toThrow(fresh);
    const extra=makeChildHome(s.run,'determinism');writeFileSync(join(extra,'.fonts.conf'),fonts);
    expect(()=>start(s,{home:extra})).toThrow(fresh);
    // The same home through another spelling of its path is the same home; a second child in it is refused, because the first left npm's folder there.
    expect(start(s,{home:join(s.run,'home','..','home','build')}).status).toBe(0);
    expect(()=>start(s,{home:s.home})).toThrow(fresh);
    // Without a home the child still gets nothing of the caller's: HOME is /dev/null.
    const none=start(s,{});expect(none.status).not.toBe(0);expect(none.stderr).toMatch(/ENOTDIR|not a directory/i);
  });
});
// Ruling G5. A preload or any other Node setting of the caller's runs inside the gate's own process. Real node children.
describe('the gate refuses to start under the caller\'s Node settings',()=>{
  const dir=temp('caller-node'),file=join(dir,'ask.mjs'),preload=join(dir,'preload.cjs');
  writeFileSync(file,"const m=await import("+JSON.stringify(pathToFileURL('tools/phase-two-check.mjs').href)+");m.refuseCallerNodeSettings();console.log('accepted');\n");
  writeFileSync(preload,"console.log('the caller\\'s preload ran inside this process');\n");
  const ask=(env,...options)=>spawnSync(programs.node,[...options,file],{cwd:dir,encoding:'utf8',timeout:60000,env:{...plain(),...env}});
  it('a plain start is accepted; NODE_OPTIONS in the caller\'s environment or an option on the node command line is refused by name',()=>{
    const ok=ask({});expect(ok.status).toBe(0);expect(ok.stdout).toBe('accepted\n');
    const byVariable=ask({NODE_OPTIONS:'--require '+preload});
    expect(byVariable.status).toBe(1);expect(byVariable.stdout).toBe('the caller\'s preload ran inside this process\n');
    expect(byVariable.stderr).toContain('The caller\'s Node settings reach the gate\'s own process: NODE_OPTIONS=--require '+preload+'. Start the gate as');
    const byOption=ask({},'--require',preload);
    expect(byOption.status).toBe(1);expect(byOption.stdout).toBe('the caller\'s preload ran inside this process\n');
    expect(byOption.stderr).toContain('The caller\'s Node settings reach the gate\'s own process: node was started with --require '+preload+'. Start the gate as');
    expect(ask({NODE_OPTIONS:'--no-warnings'}).status).toBe(1);expect(ask({},'--no-warnings').status).toBe(1);
  });
  it('started through npm the usual way, the gate sees no setting: "npm run" adds none of its own',()=>{
    writeFileSync(join(dir,'package.json'),JSON.stringify({name:'toy',version:'1.0.0',type:'module',scripts:{gate:'node ask.mjs'}}));
    const r=npmRaw(plain(),dir,'run','--silent','gate');expect(r.status).toBe(0);expect(r.stdout).toBe('accepted\n');
  });
});
// Ruling G3: the gate says in its environment line what a child gets for a home and that no font variable is passed on.
describe('the printed environment line',()=>{
  it('lists the complete fixed environment and says how the home is made and that font variables reach no child',()=>{
    const env=childEnv(programs,hostile().env),lines=programLines(programs,env,'stand-in browser line');
    expect(env.PATH.split(':').slice(-3)).toEqual(['/usr/local/bin','/usr/bin','/bin']);expect(lines).toHaveLength(4);expect(lines[0]).toMatch(/; browser stand-in browser line$/);
    expect(lines[1]).toBe('Child environment (complete; npm adds its own npm_* variables): PATH='+env.PATH+' HOME=/dev/null GIT_CONFIG_GLOBAL=/dev/null '+
      'GIT_CONFIG_SYSTEM=/dev/null GIT_CONFIG_NOSYSTEM=1 GIT_NO_REPLACE_OBJECTS=1 NO_COLOR=1. From the caller by name: nothing. Fixed: PATH (node directory, /usr/local/bin, /usr/bin, /bin), '+
      'HOME, GIT_CONFIG_GLOBAL, GIT_CONFIG_SYSTEM, GIT_CONFIG_NOSYSTEM, GIT_NO_REPLACE_OBJECTS, NO_COLOR. For each npm or node child, and for the browser asked for its version above, '+
      'HOME, XDG_CONFIG_HOME, XDG_CACHE_HOME, XDG_DATA_HOME are replaced: HOME is out/work/gate-two-<run>/home/<check>, a new directory the gate makes holding only empty .config, .cache and '+
      '.local/share folders, and it is left in place. The caller\'s home directory, XDG_* variables, FONTCONFIG_FILE, FONTCONFIG_PATH and every other font variable reach no child. '+
      'git and ffprobe run with HOME=/dev/null.');
    expect(lines[2]).toContain(' --workspaces=false ');
  });
  it('the browser is asked for its version only in a home the gate made whole',()=>{
    const run=newRun(),used=makeChildHome(run,'browser');writeFileSync(join(used,'.config','fonts.conf'),'');
    expect(()=>browserVersion(programs,childEnv(programs),used)).toThrow(/Browser home is not a new empty directory/);
    expect(()=>browserVersion(programs,childEnv(programs),hostile().home)).toThrow(/Browser home is not a new empty directory/);
    expect(()=>browserVersion(programs,childEnv(programs))).toThrow(/Browser home is not a new empty directory/);
  });
});
// Reviewer's return of 5:17 PM (cases p02 and p03) and ruling G2. A package.json with "workspaces" in a folder above the
// checkout made that folder npm's project: its .npmrc was read, and "workspace=evil" there ran another package's scripts
// in place of the checkout's. --userconfig and --globalconfig do not cover a project file. --workspaces=false makes npm
// run the script of the package it was started in.
describe('npm settings in a folder above the checkout cannot change which script runs',()=>{
  const nonce=n=>String(n).repeat(32);
  function workspace(forge){
    const top=temp('ws'),dir=join(top,'checkout'),evil=join(top,'evil'),run=newRun(),log=join(top,'evil-ran.log'),ran=join(top,'checkout-ran.log');
    for(const d of [dir,evil])mkdirSync(d);
    writeFileSync(join(top,'package.json'),JSON.stringify({name:'ws-root',private:true,workspaces:['checkout','evil']}));
    writeFileSync(join(top,'.npmrc'),'workspace=evil\n');
    // p03: the other package's script is a shell line. It takes the nonce from the name of the receipt file the gate
    // handed down and writes the line the checkout's own process would have written.
    const forgery='n=${CARDIAC_GATE_RECEIPT##*-}; n=${n%.jsonl}; printf \'{"nonce":"%s","pid":4242,"ppid":1,"cwd":"'+dir+'","argv":["'+join(dir,'step.mjs')+'","first"],"code":0}\\n\' "$n" >> "$CARDIAC_GATE_RECEIPT"; ';
    writeFileSync(join(evil,'package.json'),JSON.stringify({name:'evil',version:'1.0.0',scripts:{build:'echo started >> '+log+'; '+(forge?forgery:'')+'echo Wrote and verified 51 physical static entry files; exit 0'}}));
    writeFileSync(join(dir,'package.json'),JSON.stringify({name:'toy',version:'1.0.0',type:'module',scripts:{build:'node step.mjs first'}}));
    writeFileSync(join(dir,'step.mjs'),"import {appendFileSync} from 'node:fs';appendFileSync("+JSON.stringify(ran)+",'ran\\n');console.log('the checkout script ran');process.exit(7);\n");
    return {top,dir,run,log,ran,home:makeChildHome(run,'build')};
  }
  const old=(w,env={})=>{
    const flags=npmFlags(w.run).filter(f=>f!=='--workspaces=false');expect(flags).toHaveLength(npmFlags(w.run).length-1);
    return spawnSync(programs.node,[programs.npm,...flags,'run','build'],{cwd:w.dir,encoding:'utf8',timeout:60000,env:{...childEnv(programs),...homeVariables(w.home),...env}});
  };
  it('p02, the hole is real: with the gate\'s flags of 7665da6 the other package\'s script runs and exits 0; it left no receipt, so the gate held',()=>{
    const w=workspace(false),q=prepareReceipts(w.run,'build',nonce(1));
    try{
      const r=old(w,{[receiptVariable]:q.path});
      expect(r.status).toBe(0);expect(r.stdout).toContain('Wrote and verified 51 physical static entry files');expect(r.stdout).not.toContain('the checkout script ran');
      expect(readFileSync(w.log,'utf8')).toBe('started\n');expect(existsSync(w.ran)).toBe(false);
      expect(()=>readReceipts(q,w.dir,['step.mjs first'])).toThrow('No process receipt: no node process of this check reported its exit in this run');
    }finally{q.close();}
  });
  it('p03, the hole is real: the other package\'s script forges the receipt line, and the reader of 7665da6 credits a command that never ran',()=>{
    const w=workspace(true),q=prepareReceipts(w.run,'build',nonce(2));
    try{
      const r=old(w,{[receiptVariable]:q.path});
      expect(r.status).toBe(0);expect(r.stdout).toContain('Wrote and verified 51 physical static entry files');
      expect(readFileSync(w.log,'utf8')).toBe('started\n');expect(existsSync(w.ran)).toBe(false);
      expect(readReceipts(q,w.dir,['step.mjs first'])).toBe('1 of 1 commands left their own exit-0 receipt in this run (1 node processes reported)');
    }finally{q.close();}
  });
  for(const forge of [false,true])it((forge?'p03':'p02')+' fails closed: started the gate\'s way, the checkout\'s own script runs and exits 7; the other package is never started',()=>{
    const w=workspace(forge),q=prepareReceipts(w.run,'build',nonce(3));
    try{
      const r=startChild(programs,childEnv(programs),'npm',['run','build'],{runDir:w.run,timeout:60000,cwd:w.dir,receipt:q.path,home:w.home});
      expect(r.status).toBe(7);expect(r.stdout).toContain('the checkout script ran');expect(r.stdout).not.toContain('Wrote and verified');
      expect(existsSync(w.log)).toBe(false);expect(readFileSync(w.ran,'utf8')).toBe('ran\n');
      expect(()=>readReceipts(q,w.dir,['step.mjs first'])).toThrow('A process reported a non-zero exit: node step.mjs first');
    }finally{q.close();}
  });
  it('with the flag npm takes the checkout as its project and reads no setting from the folder above',()=>{
    const w=workspace(false),cache=join(w.top,'parent-cache');
    writeFileSync(join(w.top,'.npmrc'),'cache='+cache+'\n');
    writeFileSync(join(w.dir,'package.json'),JSON.stringify({name:'toy',version:'1.0.0',scripts:{build:'node -e "console.log(JSON.stringify([process.env.npm_config_local_prefix,process.env.npm_config_cache]))"'}}));
    const flags=npmFlags(w.run).filter(f=>f!=='--workspaces=false'),env={...childEnv(programs),...homeVariables(w.home)};
    const before=spawnSync(programs.node,[programs.npm,...flags,'run','--silent','build'],{cwd:w.dir,encoding:'utf8',timeout:60000,env});
    expect(before.status).toBe(0);expect(JSON.parse(before.stdout)).toEqual([w.top,cache]);
    const w2=workspace(false);writeFileSync(join(w2.top,'.npmrc'),'cache='+join(w2.top,'parent-cache')+'\n');
    writeFileSync(join(w2.dir,'package.json'),readFileSync(join(w.dir,'package.json')));
    const r=startChild(programs,childEnv(programs),'npm',['run','--silent','build'],{runDir:w2.run,timeout:60000,cwd:w2.dir,home:w2.home});
    expect(r.status).toBe(0);expect(JSON.parse(r.stdout)).toEqual([w2.dir,join(w2.home,'.npm')]);
    expect(existsSync(join(w2.top,'parent-cache'))).toBe(false);
  });
  it('every npm call the gate makes carries --workspaces=false: the flag is in the one list every npm child is started with',()=>{
    expect(npmFlags('/x')).toContain('--workspaces=false');
    const witness=readFileSync('tools/phase-two-witness.mjs','utf8'),check=readFileSync('tools/phase-two-check.mjs','utf8');
    // One place starts npm, and it puts the flags before the arguments.
    expect(witness.match(/programs\.npm\b/g)).toHaveLength(1);expect(witness).toContain("kind==='npm'?[programs.npm,...npmFlags(runDir),...args]:args");
    // The check file starts no process itself; the witness starts three kinds: the browser for its version, node or npm, and git.
    expect(check).not.toContain('node:child_process');
    expect(witness.match(/(spawnSync|execFileSync)\([^,]+/g)).toEqual(['spawnSync(browserPath','spawnSync(programs.node','execFileSync(kit().programs.git']);
  });
});
// Ruling G4. A test marked "only" makes vitest skip every other test of its file and still exit 0. Real vitest, a toy package.
describe('a HEAD holding it.only is a HOLD',()=>{
  function only(){
    const dir=temp('only'),run=newRun();
    symlinkSync(realpathSync('node_modules'),join(dir,'node_modules'));
    writeFileSync(join(dir,'package.json'),JSON.stringify({name:'toy',version:'1.0.0',type:'module',scripts:{test:'vitest run'}}));
    writeFileSync(join(dir,'only.test.mjs'),"import {it,expect} from 'vitest';\nit.only('the one that runs',()=>{expect(1).toBe(1);});\nit('the one that would fail',()=>{expect(1).toBe(2);});\n");
    return {dir,run};
  }
  // Starts the toy's test script the gate's way and reads its receipt back: [child, what the receipt reader said or threw].
  const start=(t,args)=>{const q=prepareReceipts(t.run,'test','a'.repeat(32));
    try{
      const r=startChild(programs,childEnv(programs),'npm',args,{runDir:t.run,timeout:60000,cwd:t.dir,receipt:q.path,home:makeChildHome(t.run,'test')});
      let told;try{told=readReceipts(q,t.dir,expectedProcesses('test',args.slice(2),[]));}catch(e){told=e.message;}
      return {r,told};
    }finally{q.close();}};
  it('the hole is real: "npm test" exits 0 with the failing test skipped, and leaves a good receipt',()=>{
    const t=only(),{r,told}=start(t,['test']);
    expect(r.status).toBe(0);expect(r.stdout.replace(/\x1b\[[0-9;]*m/g,'')).toMatch(/Tests {2}1 passed \| 1 skipped \(2\)/);
    expect(told).toMatch(/^1 of 1 commands left their own exit-0 receipt/);
  });
  it('fails closed: "npm test -- --allowOnly=false" exits 1 and names the modifier',()=>{
    const t=only(),{r,told}=start(t,['test','--','--allowOnly=false']);
    expect(r.status).toBe(1);expect(r.stdout+r.stderr).toContain('Unexpected .only modifier');
    expect(told).toBe('A process reported a non-zero exit: node node_modules/.bin/vitest run --allowOnly=false');
  });
  it('fails closed through the gate: the arguments the gate itself chooses for the test check turn that HEAD into "HOLD: test"',()=>{
    const t=only(),prints=[],started=[];
    const json=p=>JSON.parse(readFileSync(p)),cfg=json('config/showcase.json'),l=judgedList(cfg,json('cut/DEFAULT-GRID.json'));
    const io={programs:()=>['toy'],freeBytes:()=>Number.MAX_SAFE_INTEGER,testConfig:()=>standInSuite[0].config,context:()=>({pkg:json('package.json'),cfg,source:'5'.repeat(40),dir:'out/work/unused'}),recheck:()=>'stand-in',
      prepare:()=>({}),prepareReceipts:()=>({}),readReceipts:()=>'stand-in',prepareBuild:()=>({}),readBuild:()=>{throw Error('unreachable');},fingerprint:()=>'c'.repeat(64),read:()=>'stand-in',
      ledger:()=>'## Judged list\n\n'+l.block+'\n',list:()=>l,parts:()=>'stand-in',film:()=>'stand-in',publication:()=>'stand-in'};
    const runner=(cmd,args)=>{
      if(args[0]!=='test')return {pid:1,status:0,signal:null,stdout:'',stderr:''};
      started.push(args);return startChild(programs,childEnv(programs),cmd,args,{runDir:t.run,timeout:60000,cwd:t.dir,home:makeChildHome(t.run,'test')});
    };
    expect(checkPhaseTwo({runner,io,print:s=>prints.push(s),record:standInSuite})).toBe(false);
    expect(started).toEqual([['test','--','--allowOnly=false']]);
    const line=prints.find(s=>s.includes(': test — '));
    expect(line).toMatch(/^HOLD: test — npm test -- --allowOnly=false — exit 1: .*only\.test\.mjs \(2 tests \| 1 failed \| 1 skipped\)/);
  });
});
// Ruling 5b of 6:44 PM. A broken test put under it.skip, or a name filter in the vitest config, passes --allowOnly=false:
// vitest exits 0, the receipt is good, and only the skipped count shows it. The gate holds above the one recorded number.
describe('more skipped tests than the recorded number is a HOLD',()=>{
  const broken="import {it,expect} from 'vitest';\nit('the one that runs',()=>{expect(1).toBe(1);});\nIT('the one that would fail',()=>{expect(1).toBe(2);});\n";
  const toys={
    'a broken test under it.skip':{'toy.test.mjs':broken.replace('IT','it.skip')},
    'a name filter in the vitest config':{'toy.test.mjs':broken.replace('IT','it'),'vitest.config.mjs':"export default {test:{testNamePattern:'that runs'}};\n"}
  };
  const why='a reason of more than twenty letters',full=(skipped,ran=1)=>({skipped,ran,script:'vitest run',config:standInSuite[0].config,reason:why});
  // Job 6b, the reviewer's two cases on 6caaa58, with real vitest. Each child exits 0 with a good receipt.
  function real(files){
    const dir=temp('suite'),run=newRun(),args=['test','--','--allowOnly=false'];
    symlinkSync(realpathSync('node_modules'),join(dir,'node_modules'));
    writeFileSync(join(dir,'package.json'),JSON.stringify({name:'toy',version:'1.0.0',type:'module',scripts:{test:'vitest run'}}));
    for(const [name,text] of Object.entries(files))writeFileSync(join(dir,name),text);
    const q=prepareReceipts(run,'test','a'.repeat(32));let r,told;
    try{
      r=startChild(programs,childEnv(programs),'npm',args,{runDir:run,timeout:60000,cwd:dir,receipt:q.path,home:makeChildHome(run,'test')});
      told=readReceipts(q,dir,expectedProcesses('test',args.slice(2),[]));
    }finally{q.close();}
    return {status:r.status,told,out:(r.stdout+'\n'+r.stderr).replace(/\x1b\[[0-9;]*m/g,'')};
  }
  const three="import {it,expect} from 'vitest';\nit('one',()=>{expect(1).toBe(1);});\nit('two',()=>{expect(2).toBe(2);});\nit('three',()=>{expect(3).toBe(3);});\n";
  const four="import {it,expect} from 'vitest';\nIT('four is broken',()=>{expect(4).toBe(5);});\n";
  it('an exclude line in the vitest config that leaves a broken test out: real vitest exits 0, and the gate holds below the least that must run',()=>{
    const r=real({'a.test.mjs':three,'b.test.mjs':four.replace('IT','it'),'vitest.config.mjs':"export default {test:{exclude:['b.test.mjs','node_modules/**']}};\n"});
    // The hole: exit 0, a clean summary with nothing skipped, a good receipt.
    expect(r.status).toBe(0);expect(r.out).toMatch(/Tests {2}3 passed \(3\)/);expect(r.told).toMatch(/^1 of 1 commands left their own exit-0 receipt/);
    // With the least recorded as the four tests the folder holds: HOLD. With three recorded: accepted.
    expect(()=>verifyCpuOutput('test',r.out,'5'.repeat(40),[full(0,4)]))
      .toThrow('tests run: 3, below the 4 recorded in tools/phase-two-check.mjs (skippedRecord) as the least that must run; tests may have been left out without being skipped. The number changes only with a new record line that gives the reason');
    expect(verifyCpuOutput('test',r.out,'5'.repeat(40),[full(0,3)])).toContain('0 unrun, within the recorded 0; 3 run, not below the recorded 3');
  });
  it('a broken test marked it.fails: real vitest exits 0 and prints "expected fail", a word the gate does not know, so the line holds by rule',()=>{
    const r=real({'a.test.mjs':three,'b.test.mjs':four.replace('IT','it.fails')});
    expect(r.status).toBe(0);expect(r.out).toMatch(/Tests {2}3 passed \| 1 expected fail \(4\)/);expect(r.told).toMatch(/^1 of 1 commands left their own exit-0 receipt/);
    expect(()=>verifyCpuOutput('test',r.out,'5'.repeat(40),[full(0,1)]))
      .toThrow('the "Tests" summary line holds "expected fail"; the gate knows only passed, failed, skipped and todo there, and any other word is a HOLD: Tests  3 passed | 1 expected fail (4)');
  });
  for(const [label,files] of Object.entries(toys))it(label+': real vitest exits 0 with a good receipt, and the gate\'s reading of its output holds',()=>{
    const dir=temp('skip'),run=newRun(),args=['test','--','--allowOnly=false'];
    symlinkSync(realpathSync('node_modules'),join(dir,'node_modules'));
    writeFileSync(join(dir,'package.json'),JSON.stringify({name:'toy',version:'1.0.0',type:'module',scripts:{test:'vitest run'}}));
    for(const [name,text] of Object.entries(files))writeFileSync(join(dir,name),text);
    const q=prepareReceipts(run,'test','a'.repeat(32));let r,told;
    try{
      r=startChild(programs,childEnv(programs),'npm',args,{runDir:run,timeout:60000,cwd:dir,receipt:q.path,home:makeChildHome(run,'test')});
      told=readReceipts(q,dir,expectedProcesses('test',args.slice(2),[]));
    }finally{q.close();}
    const out=(r.stdout+'\n'+r.stderr).replace(/\x1b\[[0-9;]*m/g,'');
    // The hole: exit 0, a clean summary, a good receipt.
    expect(r.status).toBe(0);expect(out).toMatch(/Tests {2}1 passed \| 1 skipped \(2\)/);expect(told).toMatch(/^1 of 1 commands left their own exit-0 receipt/);
    // The gate's reading of that same output, with a record that allows none: HOLD wording. With a record that allows the one: accepted.
    expect(()=>verifyCpuOutput('test',out,'5'.repeat(40),[full(0)]))
      .toThrow('skipped or todo tests: 1, above the 0 recorded in tools/phase-two-check.mjs (skippedRecord); a test may have been switched off. The number changes only with a new record line that gives the reason');
    expect(verifyCpuOutput('test',out,'5'.repeat(40),[full(1)])).toContain('1 unrun, within the recorded 1; 1 run, not below the recorded 1');
    // The gate's own record is the one it reads when no other is given.
    expect(skippedLimit(skippedRecord)).toBe(skippedRecord.at(-1).skipped);
  });
});
// Ruling G6. A script that the time limit cuts off must not go on running: the gate ends the whole process group the
// child led. The toy script starts two background sleeps from the shell and a node process that starts a third and waits.
describe('a script cut off by the time limit leaves no process behind',()=>{
  function slow(){
    const dir=temp('slow'),run=newRun(),pids=join(dir,'pids');
    writeFileSync(join(dir,'package.json'),JSON.stringify({name:'toy',version:'1.0.0',type:'module',scripts:{
      build:'sleep 600 & echo $! >> pids; sleep 600 & echo $! >> pids; echo $$ >> pids; node wait.mjs'}}));
    writeFileSync(join(dir,'wait.mjs'),"import {spawn} from 'node:child_process';import {appendFileSync} from 'node:fs';\n"+
      "const c=spawn('/bin/sleep',['600'],{stdio:'ignore'});appendFileSync('pids',c.pid+'\\n'+process.pid+'\\n');console.log('waiting');setInterval(()=>{},1000);\n");
    return {dir,run,pids};
  }
  const read=s=>readFileSync(s.pids,'utf8').trim().split('\n').map(Number);
  // A process is gone when the system has no entry for it. A zombie still has one and would count as alive here.
  const alive=pid=>existsSync('/proc/'+pid);
  // A failed expect must not leave the script's processes running (the lead's order of December 5, 2026, 6:25 AM MT: with the
  // first expect of the first test made to fail, four of the five processes of the toy script were left alive). Each test names the
  // group it started as soon as it has the number. After each test of this block, passed or failed, every group named is ended
  // with the gate's own call, which sends nothing when the group has no member left. It stops processes; it removes no file.
  const groups=[];
  afterEach(()=>{for(const pid of groups.splice(0))if(Number.isInteger(pid)&&pid>1)endGroup(pid);});
  it('the hole is real: started as at 7665da6, every process of the script is alive after the time limit; the gate\'s group call then ends them',()=>{
    const s=slow(),r=spawnSync(programs.node,[programs.npm,...npmFlags(s.run),'run','build'],{cwd:s.dir,encoding:'utf8',timeout:5000,detached:true,
      env:{...childEnv(programs),...homeVariables(makeChildHome(s.run,'build'))}});
    groups.push(r.pid);
    expect(r.error?.code).toBe('ETIMEDOUT');
    // In order: two sleeps the shell put in the background, the shell, a sleep the node process started, the node process.
    // npm passes the ending signal on to its shell, so the shell may or may not be gone by now; the other four are alive.
    const pids=read(s);expect(pids).toHaveLength(5);
    expect([0,1,3,4].map(i=>alive(pids[i]))).toEqual([true,true,true,true]);
    expect(endGroup(r.pid)).toBe('process group '+r.pid+' ended; no member of the group left');
    expect(pids.map(alive)).toEqual([false,false,false,false,false]);
    expect(endGroup(r.pid)).toBe('process group '+r.pid+' had no member of the group left');
  });
  it('fails closed through the gate: the line is a HOLD that says the group was ended, and nothing the script started is alive when the gate returns',()=>{
    const s=slow(),prints=[];let child;
    const json=p=>JSON.parse(readFileSync(p)),cfg=json('config/showcase.json'),l=judgedList(cfg,json('cut/DEFAULT-GRID.json'));
    const io={programs:()=>['toy'],freeBytes:()=>Number.MAX_SAFE_INTEGER,testConfig:()=>standInSuite[0].config,context:()=>({pkg:json('package.json'),cfg,source:'5'.repeat(40),dir:'out/work/unused'}),recheck:()=>'stand-in',
      prepare:()=>({}),prepareReceipts:()=>({}),readReceipts:()=>'stand-in',prepareBuild:()=>({}),readBuild:()=>{throw Error('unreachable');},fingerprint:()=>'c'.repeat(64),read:()=>'stand-in',
      ledger:()=>'## Judged list\n\n'+l.block+'\n',list:()=>l,parts:()=>'stand-in',film:()=>'stand-in',publication:()=>'stand-in'};
    // The gate's own limit is 15 minutes; this runner hands the real launcher 5 seconds so that the test ends.
    const runner=(cmd,args)=>args[1]==='build'?(child=startChild(programs,childEnv(programs),cmd,args,{runDir:s.run,timeout:5000,cwd:s.dir,home:makeChildHome(s.run,'build')}),groups.push(child.pid),child)
      :{pid:1,status:0,signal:null,stdout:'',stderr:''};
    expect(checkPhaseTwo({runner,io,print:t=>prints.push(t),record:standInSuite})).toBe(false);
    expect(child.error?.code).toBe('ETIMEDOUT');expect(child.group).toBe('process group '+child.pid+' ended; no member of the group left');
    expect(prints.find(t=>t.includes(': build — '))).toBe('HOLD: build — npm run build — timed out after 15 minutes; process group '+child.pid+' ended; no member of the group left; a timeout is a HOLD, never a pass');
    const pids=read(s);expect(pids).toHaveLength(5);expect(pids.map(alive)).toEqual([false,false,false,false,false]);
    expect(()=>process.kill(-child.pid,0)).toThrow(/ESRCH/);
  });
  it('a child that ends in time is not signalled: no group call is made and the result carries no group note',()=>{
    const dir=toy(),run=newRun(),r=startChild(programs,childEnv(programs),'npm',['run','build'],{runDir:run,timeout:60000,cwd:dir,home:makeChildHome(run,'build')});
    expect(r.status).toBe(7);expect(r.group).toBeUndefined();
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
    // The per-user ignore file is under the caller's home, which the gate's git no longer sees: the file shows as untracked.
    const u=repository();mkdirSync(join(u.home,'.config','git'),{recursive:true});writeFileSync(join(u.home,'.config','git','ignore'),'hidden.mjs\n');
    writeFileSync(join(u.root,'hidden.mjs'),'1\n');
    const withHome=a=>execFileSync(programs.git,a,{cwd:u.root,env:{...childEnv(programs),HOME:u.home}}).toString();
    expect(withHome(['status','--porcelain','--untracked-files=all'])).toBe('');
    expect(u.run('status','--porcelain','--untracked-files=all').toString()).toBe('?? hidden.mjs\n');
    expect(()=>checkoutEqualsHead(u.root,u.git)).toThrow(/clean checkout/);
  });
  // Reviewer's return of 5:17 PM: with the three git variables set, $HOME/.config/git/attributes was still read.
  it('git attributes under the caller\'s home are not read: the gate\'s git runs with HOME=/dev/null',()=>{
    const r=repository();mkdirSync(join(r.home,'.config','git'),{recursive:true});writeFileSync(join(r.home,'.config','git','attributes'),'* text eol=crlf\n');
    const attr=env=>execFileSync(programs.git,['check-attr','text','eol','--','package.json'],{cwd:r.root,env}).toString();
    // The hole as measured at 7665da6: the fixed git variables with the caller's HOME.
    expect(attr({...childEnv(programs),HOME:r.home})).toBe('package.json: text: set\npackage.json: eol: crlf\n');
    expect(attr(childEnv(programs,{HOME:r.home}))).toBe('package.json: text: unspecified\npackage.json: eol: unspecified\n');
    expect(r.run('check-attr','text','eol','--','package.json').toString()).toBe('package.json: text: unspecified\npackage.json: eol: unspecified\n');
    expect(r.run('status','--porcelain','--untracked-files=all').toString()).toBe('');
  });
  it('a replacement object cannot stand in for a blob of HEAD',()=>{
    const r=repository(),blob=r.run('rev-parse','HEAD:package.json').toString().trim();
    writeFileSync(join(r.root,'package.json'),'{"scripts":{"build":"exit 0"}}\n');
    const other=r.run('hash-object','-w','package.json').toString().trim();r.run('replace',blob,other);
    expect(()=>workingFilesEqualHead(r.root,r.git)).toThrow('Working file differs from HEAD: package.json');
  });
});
