// What the turned-view reading (site-turns.mjs) works with. Nothing here starts a browser, reads a file or prints.
// The reading turns the BUILT heart by the driver's own pointer, as a visitor's drag, and reads at rest what the
// scene says of each anchor site (its readout, anchors asked with {visible:true}). Beside the scene's word it
// puts way A: this tool's own model of the same word. Where the two differ both are printed. Neither is tuned.

const RAD=Math.PI/180;
/** An angle in degrees, kept above -180 and at most 180. */
export const shortWay=deg=>{const a=deg-360*Math.round(deg/360);return a<=-180?a+360:a>180?a-360:Math.abs(a)<1e-9?0:a;};

/** The radians one pixel of drag turns the heart, from the product's own source text (src/core/visitor-runtime.ts). Null when it is not there. */
export function perPxOf(text){
  const m=/export const TURN_RADIANS_PER_PX=([.\d]+);/.exec(text);
  return m&&Number(m[1])>0?Number(m[1]):null;
}

/**
 * The walk: the turns asked, in degrees, in the order they are walked. It goes one way all round from home
 * (rising angle), every `step` degrees, and ends at home again (0, the last). `fine` ({from,to,step}) adds
 * finer turns to the same walk; a turn asked twice is walked once.
 */
export function turnsOf({step,fine=null}){
  if(!(step>0)||!Number.isInteger(360/step))throw new Error(`a step of ${step} degrees does not go all round: 360 is not a whole number of them`);
  const asked=new Set();
  for(let i=1;i<=360/step;i++)asked.add(shortWay(i*step));
  if(fine){
    if(!(fine.step>0)||!(fine.to>=fine.from))throw new Error(`the finer walk goes nowhere: from ${fine.from} to ${fine.to} by ${fine.step}`);
    for(let d=fine.from;d<=fine.to+1e-9;d+=fine.step)asked.add(shortWay(d));
  }
  // Rising from home: an angle below 0 is walked as that angle plus 360; home itself comes last, as 360.
  const round=d=>d>0?d:d+360;
  return [...asked].sort((a,b)=>round(a)-round(b));
}

/**
 * One drag from the angle the page reads now to the angle asked, the short way: whole pixels (above 0: to the
 * right), and the angle it should land on. `sense` is what the page showed: 1 when a drag to the right raises the
 * readout's azimuth, -1 when it lowers it.
 */
export function dragOf(nowDeg,targetDeg,perPxRad,sense){
  const turn=shortWay(targetDeg-nowDeg),px=Math.round(turn*RAD/perPxRad)*sense;
  return {px:px===0?0:px,lands:shortWay(nowDeg+px*sense*perPxRad/RAD)};
}

/** Which way a drag of `px` to the right took the readout's azimuth: 1 up, -1 down, null when it fits neither. */
export function senseOf(beforeDeg,afterDeg,px,perPxRad,slackDeg=.01){
  if(!px)return null;
  const turned=shortWay(afterDeg-beforeDeg),told=px*perPxRad/RAD;
  return Math.abs(shortWay(turned-told))<=slackDeg?1:Math.abs(shortWay(turned+told))<=slackDeg?-1:null;
}

/** How long the pointer is held still before it is let go, ms: longer than the stretch the product takes a throw from, so nothing is thrown. */
export const HOLD_MS=150;
/** How far the pointer goes between two of its moves, px. The product draws a picture at every move it hears; the angle comes from where the pointer is, not from how it got there. */
export const STRIDE_PX=8;
/**
 * A visitor's drag by the driver's own pointer: press at `from`, move a few pixels at a time (`stride`) `px` to the
 * right (below 0: to the left) and `dy` down (below 0: up), ending on the pixel asked, hold still, let go.
 * `mouse` is the driver's (move, down, up).
 */
export async function dragBy(mouse,{from,px,dy=0,holdMs=HOLD_MS,stride=STRIDE_PX,wait}){
  await mouse.move(from[0],from[1]);await mouse.down();
  const far=Math.max(Math.abs(px),Math.abs(dy));
  for(let i=Math.min(stride,far);i>0;i=i<far?Math.min(i+stride,far):0)await mouse.move(from[0]+Math.sign(px)*Math.min(i,Math.abs(px)),from[1]+Math.sign(dy)*Math.min(i,Math.abs(dy)));
  await wait(holdMs);await mouse.up();
}

/**
 * Runs inside the page; reads only. A place to press that is on the heart's canvas itself (no box of the page
 * takes the pointer there), inside the window, with `left` pixels of canvas to its left and `right` to its right
 * (`room`: both), so that the drag ends inside the canvas. The pointer is the canvas's from the press to the
 * let-go, so only the press must be clear. Null when there is none. It must stand alone: the browser is given its text.
 */
export function findPress({room=60,left=room,right=room,canvas:selector='#priorbeat-heart canvas'}={}){
  const canvas=document.querySelector(selector)||document.querySelector('canvas');if(!canvas)return null;
  const b=canvas.getBoundingClientRect(),l=Math.max(0,b.left)+left,r=Math.min(innerWidth,b.right)-right,t=Math.max(0,b.top)+8,bottom=Math.min(innerHeight,b.bottom)-8;
  if(!(r>=l&&bottom>=t))return null;
  // From the middle outward, so that the press is as far from the canvas's edges as the page lets it be.
  const cx=Math.round((l+r)/2),cy=Math.round((t+bottom)/2);
  for(let d=0;d<=bottom-t;d+=8)for(const y of d?[cy-d,cy+d]:[cy]){
    if(y<t||y>bottom)continue;
    for(let e=0;e<=(r-l)/2+8;e+=8)for(const x of e?[cx-e,cx+e]:[cx])if(x>=l&&x<=r&&document.elementFromPoint(x,y)===canvas)return {x,y};
  }
  return null;
}

/** Rest: two reads of the readout, one after the other, that give the same azimuth and both say frame.atRest. */
export function restOf(first,second){
  if(first.atRest===undefined||second.atRest===undefined)return {atRest:false,words:'the readout gives no frame.atRest: rest cannot be read from it'};
  const still=first.azimuth===second.azimuth,said=first.atRest===true&&second.atRest===true;
  return {atRest:still&&said,words:still&&said?'at rest: two reads agree and both say atRest':!said?'not at rest: the readout says so':'not at rest: the azimuth moved between two reads'};
}

/** How far the turn reached, from the azimuths read in the order of the walk: the least, the greatest, the sum of the turns between reads, and whether that sum is all round. */
export function reachOf(azimuths){
  let sum=0;for(let i=1;i<azimuths.length;i++)sum+=shortWay(azimuths[i]-azimuths[i-1]);
  return {least:Math.min(...azimuths),greatest:Math.max(...azimuths),sum,allRound:Math.abs(sum)>=360-.5};
}

/** The paths of the leaves that differ between two readouts, in the order of the first; `ignore` names paths (and all below them) set aside. */
export function changedKeys(a,b,ignore=[]){
  const out=[],skip=p=>ignore.some(i=>p===i||p.startsWith(i+'.'));
  const walk=(x,y,path)=>{
    if(path&&skip(path))return;
    const both=x!==null&&y!==null&&typeof x==='object'&&typeof y==='object';
    if(!both){if(!Object.is(x,y)&&JSON.stringify(x)!==JSON.stringify(y))out.push(path);return;}
    for(const k of new Set([...Object.keys(x),...Object.keys(y)]))walk(x[k],y[k],path?path+'.'+k:k);
  };
  walk(a,b,'');return out;
}

/**
 * The shapes of the page that lie over a point (page-boxes.mjs, `paintedShapes`), by the rule the picture is
 * read by (`coverOf`): a box grown by `grace` pixels (one); a line by the squares along its stroke, grown the same.
 */
export function shapesOver(shapes,[x,y],grace=1){
  const inBox=([l,t,r,b])=>x>=l-grace&&x<=r+grace&&y>=t-grace&&y<=b+grace;
  return shapes.filter(s=>s.kind==='line'?s.points.some(([px,py])=>inBox([px-s.half,py-s.half,px+s.half,py+s.half])):inBox(s.rect));
}

/**
 * The shapes that paint, each with what the page gave of the element it was made from: its tag, what it
 * carries of its own (`own`) and the nearest ancestor that carries a name (`from`), as `readPage` read them.
 * `painted` is page-boxes.mjs's `paintedShapes`.
 */
export const markedShapes=(records,painted)=>records.flatMap(e=>painted([e]).map(s=>({...s,tag:e.tag,own:e.own,from:e.from})));

/** What an element carries, as the page has it: its tag, #id, every .class, and the attributes it is known by ([name="value"]). */
export const carriedWords=c=>c.tag+(c.id?'#'+c.id:'')+c.classes.map(x=>'.'+x).join('')+Object.entries(c.attrs).map(([k,v])=>` [${k}="${v}"]`).join('');

/**
 * Whose a mark of the page is, as far as the page says and no further: its tag, the name it carries of its own
 * (or that it carries none), and the nearest ancestor that carries a name with how many steps above the mark it
 * stands (or that none does). A name is an id, a class, or one of the attributes `readPage` reads for it.
 * Where the page was not read for these, that is said. No owner is worked out.
 */
export function whoseOf({tag,own,from}){
  if(!own||from===undefined)return `tag ${tag}; its name and its ancestors were not read`;
  const named=!!(own.id||own.classes.length||Object.keys(own.attrs).length);
  return `tag ${tag}, ${named?'its own name: '+carriedWords(own):'no name of its own'}; ${from?`the nearest ancestor that carries a name: ${carriedWords(from)}, ${from.above} above it`:'no ancestor of it carries a name'}`;
}

/**
 * How far a site travelled on the page under a travel of the hand ([across,down], pixels): across, down, and
 * `forOne`: its travel along the hand's own way for one pixel of the hand (1: it follows the hand one to one;
 * below 0: it goes against the hand). Null when the hand did not travel.
 */
export function travelOf([hx,hy],before,after){
  const across=after[0]-before[0],down=after[1]-before[1],far=hx*hx+hy*hy;
  return {across,down,forOne:far?(across*hx+down*hy)/far:null};
}

/** A place on the page ([x,y], or null) is off the canvas when it is outside the canvas box ([left,top,width,height]) or outside the window ([width,height]). */
export const offCanvas=(s,canvas,[ww,wh])=>!s||!(s[0]>=Math.max(0,canvas[0])&&s[0]<=Math.min(ww,canvas[0]+canvas[2])&&s[1]>=Math.max(0,canvas[1])&&s[1]<=Math.min(wh,canvas[1]+canvas[3]));

/**
 * The scene's word for one site, from one entry of the readout's anchors asked with {visible:true}:
 *   turned away    the scene's `facing` is false;
 *   behind tissue  it faces and the scene's `visible` is false (the scene tries tissue only for a site that faces: `behind` is null otherwise);
 *   off the canvas the scene's `screen` is null, or outside the canvas box ([left,top,width,height]) or the window ([width,height]): worked here from the scene's own figures;
 * `under` names every shape of the page that paints over the scene's `screen` (the page's, read here; none for a
 * site off the canvas). It is said beside the scene's word and is no part of it: `seen` and `by` are the scene's alone.
 * `marks` says of each such shape whose it is as far as the page says (`whoseOf`): its tag and its nearest named ancestor.
 * A read that did not answer `visible` is no word: known is false and nothing is guessed.
 */
export function sceneWord(anchor,{canvas,window:[ww,wh],shapes}){
  if(typeof anchor.visible!=='boolean'||typeof anchor.facing!=='boolean')return {id:anchor.id,known:false,seen:null,by:[],under:[],marks:[],facing:null,behind:null,off:null};
  const s=anchor.screen,facing=anchor.facing,behind=facing?!anchor.visible:null;
  const off=offCanvas(s,canvas,[ww,wh]);
  const over=off?[]:shapesOver(shapes,s),under=[...new Set(over.map(x=>`${x.name} (${x.kind})`))],marks=[...new Set(over.map(x=>`${x.name} (${x.kind}): ${whoseOf(x)}`))];
  const by=[!facing?'turned away':'',behind?'behind tissue':'',off?'off the canvas':''].filter(Boolean);
  return {id:anchor.id,known:true,seen:by.length===0,by,under,marks,facing,behind,off};
}

/**
 * Way A, this tool's own model, for one site and one eye: the scene's rule (src/core/anchor-sites.ts, `anchorsOf`
 * and `sitesSeen`) written again here, not called. `at` is the site moved by the beat, `normal` what stands on
 * the moved tissue there, `triangles` every drawn triangle moved by the beat (nine numbers each), all in one space
 * with `eye`. away: the tissue does not face the eye. behind: tissue on the eye's line more than `slackMm` nearer
 * than the site; null for a site turned away (not tried, as the scene does not). frontMm: how far in front of the
 * site the nearest such tissue to the eye stands, null when none. cos: of the angle between the normal and the eye.
 */
export function sightOf({eye,at,normal,triangles,slackMm}){
  const to=[at[0]-eye[0],at[1]-eye[1],at[2]-eye[2]],length=Math.hypot(to[0],to[1],to[2]),nl=Math.hypot(normal[0],normal[1],normal[2]);
  const toward=-(normal[0]*to[0]+normal[1]*to[1]+normal[2]*to[2]),cos=toward/(nl*length),away=!(toward>0);
  if(away)return {away,behind:null,cos,frontMm:null};
  const before=1-slackMm/length;let best=Infinity;
  for(let i=0;i<triangles.length;i+=9){
    const ax=triangles[i],ay=triangles[i+1],az=triangles[i+2],e1x=triangles[i+3]-ax,e1y=triangles[i+4]-ay,e1z=triangles[i+5]-az,e2x=triangles[i+6]-ax,e2y=triangles[i+7]-ay,e2z=triangles[i+8]-az;
    const px=to[1]*e2z-to[2]*e2y,py=to[2]*e2x-to[0]*e2z,pz=to[0]*e2y-to[1]*e2x,det=e1x*px+e1y*py+e1z*pz;if(Math.abs(det)<1e-12)continue;
    const inv=1/det,tx=eye[0]-ax,ty=eye[1]-ay,tz=eye[2]-az,u=(tx*px+ty*py+tz*pz)*inv;if(u<0||u>1)continue;
    const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(to[0]*qx+to[1]*qy+to[2]*qz)*inv;if(v<0||u+v>1)continue;
    const along=(e2x*qx+e2y*qy+e2z*qz)*inv;if(along>=0&&along<best)best=along;
  }
  const behind=best<before;
  return {away,behind,cos,frontMm:behind?(1-best)*length:null};
}

/** Where the scene's word and way A's differ, each with both sides. Behind tissue is compared only where both say the site faces the eye. */
export function differ(scene,model){
  if(!scene.known)return ['the scene gave no word (visible was not answered)'];
  const yn=b=>b?'yes':'no',out=[],line=(word,s,m)=>{if(s!==m)out.push(`${word}: the scene says ${yn(s)}, way A says ${yn(m)}`);};
  line('turned away',!scene.facing,model.away);
  if(scene.facing&&!model.away)line('behind tissue',scene.behind,model.behind);
  line('off the canvas',scene.off,model.off);
  return out;
}

/** Which way the seen sites moved on the page under a drag of `px` to the right (below 0: to the left), from how far each moved in x: with the hand or against it. */
export function handOf(px,dxs){
  const left=dxs.some(d=>d<0),right=dxs.some(d=>d>0),moves=left&&right?'both ways':left?'left':right?'right':'nowhere';
  if(moves==='both ways')return {moves,words:'some to the left and some to the right on the page'};
  if(moves==='nowhere')return {moves,words:'nowhere on the page'};
  return {moves,words:`to the ${moves.toUpperCase()} on the page, ${(moves==='right')===(px>0)?'WITH':'AGAINST'} the hand`};
}

/** The scene's `facing` for one site at one turn over the frames read ([{frame,facing}]): the same at each, or a flip shown frame by frame. Facing is what a label obeys today. */
export function facingOf(words){
  const flips=words.some(w=>w.facing)&&words.some(w=>!w.facing);
  return {flips,line:flips?'FACING FLIPS inside the beat: '+words.map(w=>`frame ${w.frame} ${w.facing?'facing':'not facing'}`).join(', '):words[0].facing?'facing at each frame read':'not facing at each frame read'};
}

/** One site at one turn over the frames read ([{frame,seen,by}]): whether its word flips inside the beat, and the line that shows it. */
export function flipOf(words){
  const flips=words.some(w=>w.seen)&&words.some(w=>!w.seen),one=w=>w.seen?'seen':`hidden (${w.by.join(', ')})`;
  if(flips)return {flips,line:'FLIPS inside the beat: '+words.map(w=>`frame ${w.frame} ${one(w)}`).join(', ')};
  const by=[...new Set(words.flatMap(w=>w.by))];
  return {flips,line:words[0].seen?'seen at each frame read':`hidden at each frame read (${by.join(', ')})`};
}

/** Turns in the order of the angle ([{deg,label}]), those with the same word joined: [{from,to,label}]. */
export function runsOf(rows){
  const out=[];
  for(const r of [...rows].sort((a,b)=>a.deg-b.deg)){const last=out.at(-1);if(last&&last.label===r.label)last.to=r.deg;else out.push({from:r.deg,to:r.deg,label:r.label});}
  return out;
}

/**
 * From home to the nearest hiding on either side, by the turns read ([{deg,hidden}]): the first turn read hidden
 * going that way, and the last turn read seen before it. Null on a side where no turn read is hidden. A site
 * hidden at home is said so: hidden at home, with no turn seen before it.
 */
export function nearestHiding(rows,homeDeg=0){
  const home=rows.find(r=>r.deg===homeDeg);
  if(home?.hidden)return {positive:{hidden:homeDeg,lastSeen:null},negative:{hidden:homeDeg,lastSeen:null}};
  const side=dir=>{
    const way=rows.map(r=>({...r,turn:dir*shortWay(r.deg-homeDeg)})).filter(r=>r.turn>0).sort((a,b)=>a.turn-b.turn);
    let lastSeen=homeDeg;
    for(const r of way){if(r.hidden)return {hidden:r.deg,lastSeen};lastSeen=r.deg;}
    return null;
  };
  return {positive:side(1),negative:side(-1)};
}
