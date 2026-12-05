import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';

// The guided-case smoke (src/app/verify-guided-case.mjs) plays the case from a bundle it
// builds into a folder of its own. On 5 December 2026 it stopped four seconds in, before any
// page was opened: "Broken initial asset / /credits/". The build had gained a step (the
// credits page) that the smoke never ran, so the page's own link to its credits pointed at
// nothing. The lead's order of 1:16 AM MT: mend its set-up; the committed script must run to
// its end at 390x844 from a clean checkout.
// A browser plays the case; this test holds the set-up: the smoke runs every step the build
// runs after the bundle is written, in the build's order.
const afterBundle=()=>{
  const steps=(JSON.parse(readFileSync('package.json','utf8')).scripts.build as string).split('&&').map(s=>s.trim());
  const bundle=steps.indexOf('vite build');
  expect(bundle).toBeGreaterThan(-1);
  return steps.slice(bundle+1).map(step=>/^node (tools\/[\w-]+\.mjs)( .+)?$/.exec(step));
};
it('runs every build step that follows the bundle, in the build\'s order',()=>{
  const steps=afterBundle();
  expect(steps.map(m=>m?.[1])).toEqual(['tools/credits.mjs','tools/route-files.mjs']);
  const smoke=readFileSync('src/app/verify-guided-case.mjs','utf8');
  let from=smoke.indexOf('await build(');
  expect(from).toBeGreaterThan(-1);
  for(const m of steps){
    const at=smoke.indexOf("'"+m![1]+"'",from);
    expect(at,m![1]+' is run after the step before it').toBeGreaterThan(from);
    for(const word of (m![2]??'').trim().split(' ').filter(Boolean))expect(smoke.slice(at,smoke.indexOf('\n',at)),m![1]+' '+word).toContain("'"+word+"'");
    from=at;
  }
});
it('runs those steps in its own folder, where the bundle is, and never in the checkout',()=>{
  const smoke=readFileSync('src/app/verify-guided-case.mjs','utf8');
  const runs=[...smoke.matchAll(/execFileSync\(process\.execPath,[^\n]*?\{cwd:(\w+)\}\)/g)].map(m=>m[1]);
  expect(runs.length).toBeGreaterThan(0);
  expect(new Set(runs)).toEqual(new Set(['out']));
  expect(smoke).toMatch(/const out=mkdtempSync\(/);
});
