/** For tests of the running scene only; nothing in the product reads this file. The tasks asked for between animation callbacks
 * (between-callbacks.ts), held in a queue that the test runs by hand, so a test decides what happens between two callbacks and when.
 * A test file takes it with: vi.mock('./between-callbacks',async()=>(await import('./between-callbacks.double')).double); */
const queue:(()=>void)[]=[];
// The waits that stand (`waitThen`): how long each was asked for, and what it runs.
const standing:{ms:number;run:()=>void}[]=[];
export const double={betweenCallbacks:(run:()=>void)=>{
  let asked=0,closed=false;
  return {ask(tasks=1){if(closed)return;for(;asked<tasks;asked++)queue.push(()=>{asked--;if(!closed)run();});},close(){closed=true;}};
},waitThen:(run:()=>void)=>{
  let mine:{ms:number;run:()=>void}|null=null,closed=false;
  const cancel=()=>{if(mine){const at=standing.indexOf(mine);if(at>=0)standing.splice(at,1);mine=null;}};
  return {wait(ms:number){if(closed)return;cancel();mine={ms,run:()=>{mine=null;if(!closed)run();}};standing.push(mine);},cancel,close(){closed=true;cancel();}};
}};
/** Runs the tasks asked for, one after another, those asked for meanwhile too, as a browser does between two callbacks. Returns how
 * many ran. `most` stops work that asks again for ever on a clock that stands still. */
export function pump(most=1000):number{let ran=0;while(queue.length&&ran<most){queue.shift()!();ran++;}return ran;}
/** How many tasks are asked for and not yet run. */
export const waiting=():number=>queue.length;
/** The waits that stand, as the ms each was asked for. The clock is the test's: nothing here ends a wait by itself. */
export const waits=():number[]=>standing.map(w=>w.ms);
/** Ends every wait that stands, as a timer would once its time has passed: each runs what it waited for. Returns how many. */
export function elapse():number{const due=standing.splice(0);for(const w of due)w.run();return due.length;}
/** Between two tests: nothing asked for is left over. */
export function forget():void{queue.length=0;standing.length=0;}
