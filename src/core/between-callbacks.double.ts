/** For tests of the running scene only; nothing in the product reads this file. The tasks asked for between animation callbacks
 * (between-callbacks.ts), held in a queue that the test runs by hand, so a test decides what happens between two callbacks and when.
 * A test file takes it with: vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double); */
const queue:(()=>void)[]=[];
export const double={betweenCallbacks:(run:()=>void)=>{
  let asked=false,closed=false;
  return {ask(){if(closed||asked)return;asked=true;queue.push(()=>{asked=false;if(!closed)run();});},close(){closed=true;}};
}};
/** Runs the tasks asked for, one after another, those asked for meanwhile too, as a browser does between two callbacks. Returns how
 * many ran. `most` stops work that asks again for ever on a clock that stands still. */
export function pump(most=1000):number{let ran=0;while(queue.length&&ran<most){queue.shift()!();ran++;}return ran;}
/** How many tasks are asked for and not yet run. */
export const waiting=():number=>queue.length;
/** Between two tests: nothing asked for is left over. */
export function forget():void{queue.length=0;}
