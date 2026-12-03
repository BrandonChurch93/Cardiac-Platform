// The caller enters only after a real, sized first draw. Neither requesting
// nor applying the late body is a prerequisite for mounting the page.
export function detailAfterLight<T>(nextFrame:(f:()=>void)=>void,load:()=>Promise<T>,revealed:Promise<void>,
    alive:()=>boolean,applyAndDraw:(v:T)=>void,failed:()=>void){
  nextFrame(()=>nextFrame(async()=>{
    if(!alive())return;
    try{const [v]=await Promise.all([load(),revealed]);if(alive())applyAndDraw(v);}
    catch{if(alive())failed();}
  }));
}
