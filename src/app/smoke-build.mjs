// The build a smoke makes for itself: the same steps `npm run build` runs, in its order,
// with the bundle written into a folder outside the checkout (so that `dist` is not rewritten
// under another reading). The steps are read from the build line of package.json by name;
// there is no second list to fall behind. A step this helper does not know how to run, or a
// step that fails, stops the smoke before any page is opened.
//   const out=mkdtempSync(join(tmpdir(),'priorbeat-...-')),dist=await buildInto(out,{logLevel:'warn'});
// A smoke that only reads a build somebody else made uses smoke-server.mjs instead.
import {readFileSync,symlinkSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';

// [{step,tool,args}] for `node tools/<name>.mjs <args>` and {step,bundle:true} for `vite build`.
export function buildSteps(line=JSON.parse(readFileSync('package.json','utf8')).scripts.build){
  const steps=line.split('&&').map(s=>s.trim()).map(step=>{
    if(step==='vite build')return {step,bundle:true};
    const m=/^node (tools\/[\w-]+\.mjs)((?: [\w=.-]+)*)$/.exec(step);
    if(!m)throw Error('smoke-build: the build line of package.json has a step this helper does not know how to run: "'+step+'"');
    return {step,tool:m[1],args:m[2].split(' ').filter(Boolean)};
  });
  if(steps.filter(s=>s.bundle).length!==1)throw Error('smoke-build: the build line of package.json must run `vite build` once: "'+line+'"');
  return steps;
}
const runners={
  bundle:async options=>{const {build}=await import('vite');await build(options)},
  tool:(file,args,cwd)=>{execFileSync(process.execPath,[file,...args],cwd?{cwd}:{})},
};
// `options` reach the bundler (logLevel, plugins, a config changed in memory); its output folder
// is always <out>/dist. `run` is for the helper's own test. Returns the folder to serve.
export async function buildInto(out,options={},run=runners){
  const steps=buildSteps(),at=steps.findIndex(s=>s.bundle),dist=join(out,'dist');
  // Before the bundle: in the checkout, as the build runs them.
  for(const s of steps.slice(0,at))run.tool(resolve(s.tool),s.args,undefined);
  await run.bundle({...options,build:{...options.build,outDir:dist}});
  // After the bundle: in the smoke's folder. They read the config, the packages' notices and
  // two notices under src by paths relative to the folder they run in.
  for(const name of ['config','node_modules','src'])symlinkSync(resolve(name),join(out,name),'dir');
  for(const s of steps.slice(at+1))run.tool(resolve(s.tool),s.args,out);
  return dist;
}
