import {describe,expect,it,vi} from 'vitest';

/** kit/02-SUBJECT.md line 73: "Press the reset control or `R` to bring it back." The key is config's, read by its name
 * (`motion.interactions`, row 11, `values.resetKey`): here config names another key, and the scene's rule follows it. What the
 * running scene does with the key is heart-turn-run.test.ts. */
const OTHER='Q',ROW=11;
vi.mock('../../config/showcase.json',async original=>{
  const config=structuredClone((await original() as {default:{motion:{interactions:{n:number;values?:{resetKey?:string}}[]}}}).default);
  config.motion.interactions.find(row=>row.n===ROW)!.values!.resetKey=OTHER;
  return {default:config};
});

describe('the key that brings the heart back',()=>{
  it('is the one config names in row 11, values.resetKey: another key there is another key here',async()=>{
    const {TURN}=await import('./heart-turn');
    expect(TURN.resetKey).toBe(OTHER);
  });
});
