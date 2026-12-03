const {test} = process.env.VITEST_WORKER_ID ? await import('vitest') : await import('node:test');
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync,
  renameSync, rmSync, symlinkSync, unlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {withDetachedScreenCase} from './test-support/screen-case.mjs';

// No evidence environment lookup, product import, native image or browser.
const name = 'phone/test.png', leaf = p => join(p,'standard',name);
async function generated(fn) {
  const tmp = mkdtempSync(join(tmpdir(),'generated-screen-cases-'));
  try {
    const seed=join(tmp,'seed'), alias=join(tmp,'selected'), cases=join(tmp,'cases');
    mkdirSync(cases);
    for (const suite of ['standard','fold']) {
      mkdirSync(join(seed,suite,'phone'),{recursive:true});
      writeFileSync(join(seed,suite,'audit.json'),JSON.stringify({rows:[{png:name}]}));
      writeFileSync(join(seed,suite,name),'inert '+suite+' bytes');
    }
    symlinkSync(seed,alias);
    await fn({tmp,seed,alias,cases});
  } finally { rmSync(tmp,{recursive:true,force:true}); }
}
const id = p => { const {dev,ino}=lstatSync(p,{bigint:true});return [dev,ino]; };
test('independent source and sibling through replace, in-place overwrite and unlink under a root alias', () => generated(async ({seed,alias,cases}) => {
  const seedId=id(leaf(seed)), before=readFileSync(leaf(seed));
  await withDetachedScreenCase(alias,cases,async first=>{
    const siblingId=id(leaf(first));
    await withDetachedScreenCase(alias,cases,second=>{
      const mutable=leaf(second);
      assert.equal(new Set([seedId,siblingId,id(mutable)].map(String)).size,3);
      assert.equal(lstatSync(mutable).nlink,1);assert.equal(lstatSync(leaf(first)).nlink,1);
      const intact=()=>{
        for(const [p,identity] of [[leaf(seed),seedId],[leaf(first),siblingId]]) {
          assert.deepEqual(id(p),identity);assert.deepEqual(readFileSync(p),before);
        }
      };
      // In-place write first, before any unlink/rename could conceal a hard link.
      writeFileSync(mutable,'in-place');intact();
      writeFileSync(mutable+'.new','replacement');renameSync(mutable+'.new',mutable);intact();
      unlinkSync(mutable);intact();
      assert.notDeepEqual(id(join(first,'fold/audit.json')),id(join(seed,'fold/audit.json')));
    });
    assert.deepEqual(readdirSync(cases),[first.split('/').at(-1)]);
  });
  assert(lstatSync(alias).isSymbolicLink());assert.deepEqual(readdirSync(cases),[]);
}));
test('a failed asynchronous case is released before the next case; reports-only has no payloads', () => generated(async ({alias,cases}) => {
  await assert.rejects(withDetachedScreenCase(alias,cases,async dir=>{
    assert(existsSync(leaf(dir)));await Promise.resolve();throw Error('intentional case failure');
  }),/intentional case failure/);
  assert.deepEqual(readdirSync(cases),[]);
  await withDetachedScreenCase(alias,cases,dir=>{
    assert.deepEqual(readdirSync(join(dir,'standard')),['audit.json']);
    assert.deepEqual(readdirSync(join(dir,'fold')),['audit.json']);
  },{reportsOnly:true});
  assert.deepEqual(readdirSync(cases),[]);
}));
test('redirected report, suite, intermediate directory and PNG never reach a negative edit', () => generated(async ({tmp,seed,alias,cases}) => {
  let edited=false;
  for(const pathname of ['standard/audit.json','standard','standard/phone','standard/'+name]){
    const original=join(seed,pathname), external=join(tmp,'elsewhere');
    renameSync(original,external);symlinkSync(external,original);
    await assert.rejects(withDetachedScreenCase(alias,cases,()=>{edited=true;}),/Redirected screen fixture input/);
    assert(!edited);assert.deepEqual(readdirSync(cases),[]);unlinkSync(original);renameSync(external,original);
  }
}));
test('missing input and path traversal in a report fail before the case runs', () => generated(async ({seed,alias,cases}) => {
  const raw=join(seed,'standard/audit.json');let edited=false;
  for(const png of ['../../outside.png','/tmp/outside.png','phone/never-present.png']){
    writeFileSync(raw,JSON.stringify({rows:[{png}]}));
    await assert.rejects(withDetachedScreenCase(alias,cases,()=>{edited=true;}),/Invalid screen fixture payload path|ENOENT/);
    assert(!edited);assert.deepEqual(readdirSync(cases),[]);
  }
}));
test('a special source entry is rejected without opening the FIFO', {skip: process.platform==='win32'}, () => generated(async ({seed,alias,cases})=>{
  unlinkSync(leaf(seed));execFileSync('mkfifo',[leaf(seed)]);
  await assert.rejects(withDetachedScreenCase(alias,cases,()=>assert.fail('reached edit')), /Expected regular screen fixture input/);
  assert.deepEqual(readdirSync(cases),[]);
}));
