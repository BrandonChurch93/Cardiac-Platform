import {existsSync,lstatSync,mkdtempSync,readFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {describe,expect,it} from 'vitest';
// @ts-expect-error a plain module, read by Node as the smokes read it
import {buildInto,buildSteps} from './smoke-build.mjs';

// A smoke that needs a build of its own (in a folder outside the checkout, so that `dist`
// is not rewritten under another reading) used to copy the build's steps by hand. When the
// build gained a step (the credits page), three smokes kept running the old list and
// stopped before any page was opened: "Broken initial asset / /credits/". The guided case
// was mended on 5 December 2026 (a6199c9); the handoff and the twin intake failed the same
// way until this commit. The lead's order of 2:29 AM MT: the same mend, then one helper, or
// one test over every smoke, so the next smoke cannot fail the same way unseen.
// The helper reads the build's steps from package.json by name, so there is no second list.
const buildLine=():string=>JSON.parse(readFileSync('package.json','utf8')).scripts.build;

describe('the build a smoke makes for itself',()=>{
  it('is the build line of package.json, step for step',()=>{
    expect(buildSteps().map((s:{step:string})=>s.step).join(' && ')).toBe(buildLine());
    expect(buildSteps().map((s:{step:string})=>s.step)).toEqual(['node tools/validate.mjs','vite build','node tools/credits.mjs','node tools/route-files.mjs --emit']);
    expect(buildSteps('node tools/a.mjs && vite build && node tools/b.mjs --emit --all')).toEqual([
      {step:'node tools/a.mjs',tool:'tools/a.mjs',args:[]},{step:'vite build',bundle:true},{step:'node tools/b.mjs --emit --all',tool:'tools/b.mjs',args:['--emit','--all']}]);
  });
  it('stops at a step it does not know how to run, and at a build line with no bundle or two',()=>{
    expect(()=>buildSteps('vite build && tsc -b')).toThrow(/tsc -b/);
    expect(()=>buildSteps('node tools/a.mjs')).toThrow(/vite build/);
    expect(()=>buildSteps('vite build && vite build')).toThrow(/vite build/);
  });
  it('runs the steps before the bundle in the checkout, the bundle into its folder, and the steps after it in that folder, in order',async()=>{
    const out=mkdtempSync(join(tmpdir(),'priorbeat-smoke-build-test-')),ran:string[]=[];
    const dist=await buildInto(out,{logLevel:'silent',build:{emptyOutDir:true}},{
      bundle:async(options:{logLevel:string,build:{outDir:string,emptyOutDir:boolean}})=>{ran.push('bundle into '+options.build.outDir+' '+options.logLevel+' '+options.build.emptyOutDir)},
      tool:(file:string,args:string[],cwd:string|undefined)=>{ran.push(file+' '+args.join(' ')+' in '+(cwd??'the checkout'))},
    });
    expect(dist).toBe(join(out,'dist'));
    expect(ran).toEqual([
      resolve('tools/validate.mjs')+'  in the checkout',
      'bundle into '+join(out,'dist')+' silent true',
      resolve('tools/credits.mjs')+'  in '+out,
      resolve('tools/route-files.mjs')+' --emit in '+out,
    ]);
    // The steps after the bundle read the config, the packages' notices and two notices under
    // src by paths relative to the folder they run in.
    for(const name of ['config','node_modules','src'])expect(lstatSync(join(out,name)).isSymbolicLink(),name).toBe(true);
  });
  it('stops at the first step that fails and runs none after it',async()=>{
    const out=mkdtempSync(join(tmpdir(),'priorbeat-smoke-build-test-')),ran:string[]=[];
    await expect(buildInto(out,{},{bundle:async()=>{ran.push('bundle')},tool:(file:string)=>{ran.push(file);if(file.endsWith('credits.mjs'))throw Error('credits failed')}})).rejects.toThrow('credits failed');
    expect(ran).toEqual([resolve('tools/validate.mjs'),'bundle',resolve('tools/credits.mjs')]);
  });
});

// Every smoke under src: a file named verify-*.mjs or smoke*.mjs.
const walk=(dir:string):string[]=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(dir+'/'+e.name):[dir+'/'+e.name]);
const helper='src/app/smoke-build.mjs';
const scripts=walk('src').filter(f=>f.endsWith('.mjs')&&f!==helper);
const tools=()=>buildSteps().filter((s:{tool?:string})=>s.tool).map((s:{tool:string})=>s.tool);
// It builds for itself when it runs one of the build line's tools by name, or is a smoke
// that calls the bundler.
const buildsForItself=(file:string):string|null=>{
  const text=readFileSync(file,'utf8'),tool=tools().find((t:string)=>text.includes(t));
  if(tool)return file+' runs '+tool+' by name';
  if(/\/(verify-[^/]+|smoke[^/]*)\.mjs$/.test(file)&&/import\s*\{[^}]*\bbuild\b[^}]*\}\s*from\s*'vite'/.test(text))return file+' calls the bundler';
  return null;
};
// The label layer's smokes are their builder's files and move onto one helper in his push
// (lead, 2:45 AM MT, 5 December 2026: one helper in the end, not two; which stays is the
// lead's ruling). Until that merge they are counted here, not passed over in silence.
const owed=(file:string)=>file.startsWith('src/app/hairlines/');

describe('every smoke under src',()=>{
  it('finds the smokes',()=>{
    expect(existsSync(helper)).toBe(true);
    expect(scripts.filter(f=>/\/verify-[^/]+\.mjs$/.test(f)).length).toBeGreaterThan(20);
    for(const name of ['verify-guided-case','verify-case-handoff','verify-twin-intake'])expect(scripts).toContain('src/app/'+name+'.mjs');
  });
  it('copies no step of the build by hand: a smoke that builds for itself calls the one helper',()=>{
    expect(scripts.filter(f=>!owed(f)).map(buildsForItself).filter(Boolean)).toEqual([]);
  });
  it('still owes the label layer\'s smokes; when none of them builds by hand, this allowance comes out',()=>{
    expect(scripts.filter(owed).map(buildsForItself).filter(Boolean).length,'no smoke under src/app/hairlines builds by hand any more: take `owed` out of this test').toBeGreaterThan(0);
  });
  it.each(['verify-guided-case','verify-case-handoff','verify-twin-intake'])('%s builds through the helper, into a folder of its own',name=>{
    const smoke=readFileSync('src/app/'+name+'.mjs','utf8');
    expect(smoke).toMatch(/import \{buildInto\} from '\.\/smoke-build\.mjs'/);
    expect(smoke).toMatch(/const out=mkdtempSync\(/);
    expect(smoke).toMatch(/await buildInto\(out[,)]/);
    expect(smoke).not.toMatch(/symlinkSync|process\.execPath/);
  });
});
