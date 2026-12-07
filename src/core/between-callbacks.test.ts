import {describe,expect,it} from 'vitest';
import {betweenCallbacks,waitThen} from './between-callbacks';

/** The real thing, on the real MessageChannel of the machine that runs the test. A task is waited for as a page would: by letting
 * the loop turn. */
const turn=()=>new Promise<void>(done=>setTimeout(done,0));
const turns=async(n:number)=>{for(let i=0;i<n;i++)await turn();};

describe('work between animation callbacks',()=>{
  it('runs once for one asking, later, never inside the call that asked',async()=>{
    let ran=0;const b=betweenCallbacks(()=>{ran++;});
    b.ask();expect(ran).toBe(0);
    await turns(3);expect(ran).toBe(1);
    await turns(3);expect(ran).toBe(1);
    b.close();
  });
  it('asking again before it has run changes nothing; asking after it has run is one more',async()=>{
    let ran=0;const b=betweenCallbacks(()=>{ran++;});
    b.ask();b.ask();b.ask();await turns(3);expect(ran).toBe(1);
    b.ask();await turns(3);expect(ran).toBe(2);
    b.close();
  });
  it('work that asks again from inside itself is called again later, never from inside itself',async()=>{
    let left=3,depth=0,deepest=0,ran=0;
    const b=betweenCallbacks(()=>{depth++;deepest=Math.max(deepest,depth);ran++;if(--left>0){b.ask();expect(ran).toBe(3-left);}depth--;});
    b.ask();await turns(8);
    expect(ran).toBe(3);expect(deepest).toBe(1);
    b.close();
    // That the page takes its turn between two of them (a callback that is due, a press) is the browser's doing and is measured there:
    // this machine's MessageChannel hands over all waiting messages in one go.
  });
  it('closed: nothing asked for runs, before or after, and it can be closed twice',async()=>{
    let ran=0;const b=betweenCallbacks(()=>{ran++;});
    b.ask();b.close();await turns(3);expect(ran).toBe(0);
    b.ask();await turns(3);expect(ran).toBe(0);
    b.close();
  });
  it('never asked: nothing is opened, and closing is nothing',()=>{
    const real=globalThis.MessageChannel;let opened=0;
    globalThis.MessageChannel=class extends real{constructor(){super();opened++;}};
    try{const b=betweenCallbacks(()=>{});b.close();expect(opened).toBe(0);const c=betweenCallbacks(()=>{});c.ask();expect(opened).toBe(1);c.ask();expect(opened).toBe(1);c.close();}
    finally{globalThis.MessageChannel=real;}
  });
});

/** A wait, on the machine's own timers. */
const WAIT_MS=20,LONG_MS=60;
const pass=(ms:number)=>new Promise<void>(done=>setTimeout(done,ms));
describe('a wait before work between callbacks',()=>{
  it('runs once when the time has passed, never inside the call that asked, and not before',async()=>{
    let ran=0;const w=waitThen(()=>{ran++;});
    w.wait(WAIT_MS);expect(ran).toBe(0);
    await turn();expect(ran).toBe(0);
    await pass(LONG_MS);expect(ran).toBe(1);
    await pass(LONG_MS);expect(ran).toBe(1);
    w.close();
  });
  it('a wait asked for while one stands takes its place: one run, not two',async()=>{
    let ran=0;const w=waitThen(()=>{ran++;});
    w.wait(WAIT_MS);w.wait(WAIT_MS);w.wait(WAIT_MS);
    await pass(LONG_MS);expect(ran).toBe(1);
    w.close();
  });
  it('a wait that is over, or less than nothing, still runs in a task of its own',async()=>{
    let ran=0;const w=waitThen(()=>{ran++;});
    w.wait(-WAIT_MS);expect(ran).toBe(0);
    await pass(WAIT_MS);expect(ran).toBe(1);
    w.close();
  });
  it('cancelled: the one that stood does not run, and a later one does',async()=>{
    let ran=0;const w=waitThen(()=>{ran++;});
    w.wait(WAIT_MS);w.cancel();w.cancel();
    await pass(LONG_MS);expect(ran).toBe(0);
    w.wait(WAIT_MS);await pass(LONG_MS);expect(ran).toBe(1);
    w.close();
  });
  it('closed: nothing waited for runs, before or after, and it can be closed twice',async()=>{
    let ran=0;const w=waitThen(()=>{ran++;});
    w.wait(WAIT_MS);w.close();await pass(LONG_MS);expect(ran).toBe(0);
    w.wait(WAIT_MS);await pass(LONG_MS);expect(ran).toBe(0);
    w.close();
  });
  it('holds no timer where no wait stands',()=>{
    const real=globalThis.setTimeout;let set=0;
    globalThis.setTimeout=((...a:Parameters<typeof setTimeout>)=>{set++;return real(...a);}) as typeof setTimeout;
    try{const w=waitThen(()=>{});w.cancel();w.close();expect(set).toBe(0);}
    finally{globalThis.setTimeout=real;}
  });
});

/** Tasks asked for together (lead, 9:52 PM MT, 6 December 2026, the outline ruling, A): `ask(n)` has `run` called until n tasks
 * stand asked for, each a task of its own. Measured in the built page: a task asked for from inside the one before it comes after
 * the browser's next frame; tasks asked for together at the callback come before it. */
describe('tasks asked for together',()=>{
  it('ask(n) runs n times, each later and none inside another; ask() is ask(1)',async()=>{
    let ran=0,depth=0,deepest=0;const b=betweenCallbacks(()=>{depth++;deepest=Math.max(deepest,depth);ran++;depth--;});
    b.ask(5);expect(ran).toBe(0);
    await turns(8);expect(ran).toBe(5);expect(deepest).toBe(1);
    b.ask();await turns(3);expect(ran).toBe(6);
    b.close();
  });
  it('asking for n while some stand tops them up to n; asking for fewer than stand changes nothing',async()=>{
    let ran=0;const b=betweenCallbacks(()=>{ran++;});
    b.ask(2);b.ask(5);b.ask(3);b.ask();await turns(8);expect(ran).toBe(5);
    b.close();
  });
  it('closed: none of them runs',async()=>{
    let ran=0;const b=betweenCallbacks(()=>{ran++;});
    b.ask(4);b.close();await turns(6);expect(ran).toBe(0);
  });
});
