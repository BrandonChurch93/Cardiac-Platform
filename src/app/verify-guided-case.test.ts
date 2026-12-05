import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
// @ts-expect-error a plain module, read by Node as the smokes read it
import {buildSteps} from './smoke-build.mjs';

// The guided-case smoke (src/app/verify-guided-case.mjs) plays the case from a bundle it
// builds into a folder of its own. On 5 December 2026 it stopped four seconds in, before any
// page was opened: "Broken initial asset / /credits/". The build had gained a step (the
// credits page) that the smoke never ran, so the page's own link to its credits pointed at
// nothing. The lead's order of 1:16 AM MT: mend its set-up; the committed script must run to
// its end at 390x844 from a clean checkout.
// A browser plays the case; this test holds the set-up: the smoke runs every step the build
// runs after the bundle is written, in the build's order.
// Since the lead's order of 2:29 AM MT the steps are run by one helper for every smoke
// (src/app/smoke-build.mjs, held by src/app/smoke-build.test.ts), which reads them from
// package.json; this test holds the same two things through it.
const smoke=()=>readFileSync('src/app/verify-guided-case.mjs','utf8');
it('runs every build step that follows the bundle, in the build\'s order',()=>{
  const steps=buildSteps() as {step:string,bundle?:boolean,tool?:string,args?:string[]}[],bundle=steps.findIndex(s=>s.bundle);
  expect(bundle).toBeGreaterThan(-1);
  expect(steps.slice(bundle+1).map(s=>[s.tool,...s.args!])).toEqual([['tools/credits.mjs'],['tools/route-files.mjs','--emit']]);
  // The smoke hands the whole of it to the helper and names no step of its own.
  expect(smoke()).toMatch(/dist=await buildInto\(out[,)]/);
  expect(smoke()).not.toMatch(/tools\/[\w-]+\.mjs/);
  expect(smoke()).not.toMatch(/\bbuild\b[^}]*\}\s*from 'vite'/);
});
it('runs those steps in its own folder, where the bundle is, and never in the checkout',()=>{
  expect(smoke()).toMatch(/const out=mkdtempSync\(/);
  // No step is run from the smoke itself, so none can run in the checkout; the helper's own
  // test holds that the steps after the bundle run in the folder it is given.
  expect(smoke()).not.toMatch(/execFileSync\(process\.execPath/);
  expect(smoke()).not.toMatch(/symlinkSync/);
});
