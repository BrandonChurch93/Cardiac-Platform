// Node --loader hook for the independent signed visitor at db66f15. Change
// only its chart reach: do not center a focused phone chart to tap its point.
import assert from 'node:assert/strict';
export async function load(url,context,next){const got=await next(url,context);if(!url.endsWith('/footer-witness.mjs'))return got;
 const code=String(got.source),old="await el.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));const pt=await el.evaluate";
 assert.equal(code.split(old).length,2);
 return {...got,source:code.replace(old,"if(!mobile)await el.scrollIntoViewIfNeeded();const pt=await el.evaluate").replace('if(mobile)await p.touchscreen.tap(...pt);','assert(await el.evaluate((e,pt)=>e.contains(document.elementFromPoint(...pt)),pt));if(mobile)await p.touchscreen.tap(...pt);')};}
