/** Work done between animation callbacks (lead, 10:20 PM MT, 4 December 2026: "THE ENVELOPE BETWEEN CALLBACKS: YES").
 *
 * `ask()` has `run` called once, soon, in a task of its own: never inside the call that asked, never inside an animation callback, and
 * with the page given its turn before it (an animation callback that is due, a press, a key). Asking again before it has run changes
 * nothing. `run` may ask again from inside itself; that is one more task, after the page's next turn. `close()` ends it: nothing asked
 * for runs afterwards, and nothing is kept open.
 *
 * The task is a message on a MessageChannel: the browser's own way to queue a task without the 4 ms a nested timer is held back.
 * The channel is opened at the first `ask` and not before, so a page that never asks holds nothing. */
export interface Between {ask():void;close():void}
export function betweenCallbacks(run:()=>void):Between{
  let channel:MessageChannel|null=null,asked=false,closed=false;
  return {
    ask(){
      if(closed||asked)return;
      if(!channel){channel=new MessageChannel();channel.port1.onmessage=()=>{asked=false;if(!closed)run();};}
      asked=true;channel.port2.postMessage(0);
    },
    close(){closed=true;asked=false;if(channel){channel.port1.onmessage=null;channel.port1.close();channel.port2.close();channel=null;}},
  };
}
