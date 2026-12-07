/** Work done between animation callbacks (lead, 10:20 PM MT, 4 December 2026: "THE ENVELOPE BETWEEN CALLBACKS: YES").
 *
 * `ask()` has `run` called once, soon, in a task of its own: never inside the call that asked, never inside an animation callback, and
 * with the page given its turn before it (an animation callback that is due, a press, a key). Asking again before it has run changes
 * nothing. `run` may ask again from inside itself; that is one more task, after the page's next turn. `close()` ends it: nothing asked
 * for runs afterwards, and nothing is kept open.
 *
 * `ask(n)` has `run` called until n tasks stand asked for, each a task of its own (lead, 9:52 PM MT, 6 December 2026, the outline
 * ruling, A). Tasks that stand are counted in the n, not added to it; asking for fewer than stand changes nothing. Measured in the
 * built page (night 23, software drawing): a task asked for from inside the one before it comes after the browser's next frame, and
 * that frame held the thread 0.9 to 1.6 s; of tasks asked for together some come before it (of thirteen: 12 then 1, 9 then 4,
 * 10 then 3 in alternate intervals, measured at 3f75d6ae; cause unknown), a press still between any two of them.
 *
 * The task is a message on a MessageChannel: the browser's own way to queue a task without the 4 ms a nested timer is held back.
 * The channel is opened at the first `ask` and not before, so a page that never asks holds nothing. */
export interface Between {ask(tasks?:number):void;close():void}
export function betweenCallbacks(run:()=>void):Between{
  let channel:MessageChannel|null=null,asked=0,closed=false;
  return {
    ask(tasks=1){
      if(closed||asked>=tasks)return;
      if(!channel){channel=new MessageChannel();channel.port1.onmessage=()=>{if(asked>0)asked--;if(!closed)run();};}
      for(;asked<tasks;asked++)channel.port2.postMessage(0);
    },
    close(){closed=true;asked=0;if(channel){channel.port1.onmessage=null;channel.port1.close();channel.port2.close();channel=null;}},
  };
}

/** A wait, for work between callbacks that is held back until a callback has had its time to come (lead, 10:30 AM MT,
 * 5 December 2026: "The envelope works on in tasks when no callback comes").
 *
 * `wait(ms)` has `run` called once, in a task of its own, when `ms` have passed: never inside the call that asked. A wait asked for
 * while one stands takes its place. `cancel()` drops the one that stands; `close()` ends it for good. The task is a timer's, and
 * no timer is held where no wait stands. */
export interface Wait {wait(ms:number):void;cancel():void;close():void}
export function waitThen(run:()=>void):Wait{
  let timer:ReturnType<typeof setTimeout>|null=null,closed=false;
  const cancel=()=>{if(timer!==null){clearTimeout(timer);timer=null;}};
  return {
    wait(ms){if(closed)return;cancel();timer=setTimeout(()=>{timer=null;if(!closed)run();},Math.max(0,ms));},
    cancel,
    close(){closed=true;cancel();},
  };
}
