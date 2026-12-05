// The config's validator (tools/validate.mjs), run as the build runs it, on copies of the config.
// (Lead, 6:03 AM MT, 5 December 2026: a curve named in look.layers is one the product knows.)
//
// Fails when
//   - the validator does not pass the config as it stands on disk,
//   - a copy of the config with one of the three curve keys set to a word that is not a curve is not refused,
//     or the refusal does not name that key and that word.
//
// The validator reads its files by paths from the folder it runs in, so each copy stands in a folder of the
// runner's own under the system's temporary folder, beside a link to the repo's references. Nothing in the repo
// is written.
import {afterAll,describe,expect,it} from 'vitest';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const repo=fileURLToPath(new URL('..',import.meta.url)),validator=join(repo,'tools/validate.mjs');
const config=()=>JSON.parse(readFileSync(join(repo,'config/showcase.json'),'utf8'));
const folders=[];
afterAll(()=>{for(const folder of folders)rmSync(folder,{recursive:true,force:true})});

/** Runs the validator in a folder that holds this config and the repo's references. */
function validate(cfg){
  const folder=mkdtempSync(join(tmpdir(),'validate-test-'));folders.push(folder);
  mkdirSync(join(folder,'config'));writeFileSync(join(folder,'config/showcase.json'),JSON.stringify(cfg,null,2));
  symlinkSync(join(repo,'references'),join(folder,'references'),'dir');
  const run=spawnSync(process.execPath,[validator],{cwd:folder,encoding:'utf8'});
  return {status:run.status,said:run.stdout+run.stderr};
}
const curves=[
  ['look.layers.patchFadeCurve',cfg=>cfg.look.layers],
  ['look.layers.scar.edgeCurve',cfg=>cfg.look.layers.scar],
  ['look.layers.channels.edgeCurve',cfg=>cfg.look.layers.channels],
];
const word='not-a-curve';

describe('the config\'s validator',()=>{
  it('passes a copy of the config as it stands',()=>{
    const run=validate(config());
    expect(run.said).toMatch(/^Config and \d+ approved hashes verified\./);
    expect(run.status).toBe(0);
  });

  it.each(curves)('refuses a word that is not a curve at %s, and names the key',(key,holder)=>{
    const cfg=config(),name=key.split('.').pop();
    expect(typeof holder(cfg)[name],'config names a curve at '+key).toBe('string');
    holder(cfg)[name]=word;
    const run=validate(cfg);
    expect(run.status).not.toBe(0);
    expect(run.said).toContain(`Unknown curve at ${key}: ${word}`);
  });
});
