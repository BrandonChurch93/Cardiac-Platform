export type DrawChange={apply:()=>void,presented:()=>void,failed:()=>void};
// No frame, timer or decoration promise here. Request at the real first
// sized draw. Stage the arriving data for the visitor's next ordinary draw.
export async function detailAfterLight<T>(load:()=>Promise<T>,alive:()=>boolean,
    enqueue:(v:T)=>void,failed:()=>void){
  if(!alive())return;
  try{const v=await load();if(alive())enqueue(v);}catch{if(alive())failed();}
}
export function visitorDrawStep(){
  let pending:DrawChange|null=null;
  return {
    queue(change:DrawChange){pending=change;},dirty:()=>pending!==null,
    draw(render:()=>void){
      const change=pending;pending=null;
      if(!change){render();return;}
      try{change.apply();}catch{change.failed();render();return;}
      try{render();}catch(e){change.failed();throw e;}
      change.presented();
    }
  };
}
