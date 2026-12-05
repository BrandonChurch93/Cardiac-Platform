// The truth instrument for the tissue layers (Scar, Channels): the part with no browser in it.
//
// Two pictures of the same held frame are compared, one with the layer on and one with it off.
// Every pixel that changed is carried back: pixel -> the triangle of the heart's outside drawn there
// -> its place on the chart (the registration's own fromFace) -> the cell -> what that cell is.
// Every layer paints its own cells only (`layerCells`):
//   - Scar: a cell that is dead, has a place and lies over the main chamber;
//   - Channels: a cell of channel 1, 2 or 3 that has a place. The entrance is channel 1's own (the engine's channel field).
// What a cell is comes from the engine's tissue byte and from placed-cells.json (has a place; over which
// chamber), never from the scene's code. The verdict is FAIL when
//   - no pixel changed (the layer is not drawn: never a pass),
//   - a changed pixel lands on a placed cell that is not the layer's own (healthy, weak, an alive path, a dead
//     cell over the right chamber; for Scar a channel or its entrance), on tissue with no place, or off the heart,
//   - the change does not rise inward from the layer's own edge (`strengthField`, `riseOf`),
//   - the switch was not taken by the page, or two pictures of the same state differ (not steady),
//   - the page never marked the layer as drawn (data-tissue-layers) inside the time limit.
// One place off the heart does not fail: the heart's mirror on the floor. The floor draws the heart's lowest
// band again, so tissue that changes there changes in the mirror too. Changed pixels inside the heart's
// mirrored outline are counted apart and printed. Anything else off the heart fails.
//
// The pixel-to-triangle step is done here, not by the page: the outside mesh is moved by the product's own
// beat to the frame's time and drawn into a depth buffer with the camera the page's readout reports
// (src/core/SceneCore.ts, draw; src/core/scene-readout.ts). `outlineOf` gives the box of the moved vertices
// so the caller can check this camera against the page's own heart.outline before trusting a verdict.
import * as M from './model.mjs';


/** The eye and screen of the product's scene. `camera` as the readout gives it (degrees); `box` = the canvas's CSS box [left,top,width,height]. */
export function sceneView(camera,box){
  const t=Math.tan(camera.fovDeg*Math.PI/360),z=290*Math.tan(35*Math.PI/360)/t,a=camera.azimuth*Math.PI/180,e=camera.elevation*Math.PI/180,ring=z*Math.cos(e);
  const eye=[ring*Math.sin(a),z*Math.sin(e),ring*Math.cos(a)],f=M.unit(M.mul(eye,-1)),r=M.unit(M.cross(f,[0,1,0])),u=M.cross(r,f);
  const aspect=box[2]/box[3],scale=M.organScale(aspect);
  /** Heart-local millimetres -> [page x, page y, depth along the view]. */
  const toScreen=p=>{const d=M.sub(M.mul(p,scale),eye),w=M.dot(d,f);return [box[0]+(M.dot(d,r)/(w*t*aspect)+1)/2*box[2],box[1]+(1-M.dot(d,u)/(w*t))/2*box[3],w];};
  return {eye,scale,toScreen,eyeLocal:M.mul(eye,1/scale)};
}

/** Every vertex of the mesh, moved and put on the page: Float64Array of x, y, depth. */
export function screenVertices(mesh,view,move=null){
  const P=mesh.positions,n=P.length/3,S=new Float64Array(P.length);
  for(let i=0;i<n;i++){const p=[P[3*i],P[3*i+1],P[3*i+2]],q=view.toScreen(move?move(p):p);S[3*i]=q[0];S[3*i+1]=q[1];S[3*i+2]=q[2];}
  return S;
}

/** The box [left,top,right,bottom] around every moved vertex: the page's heart.outline, worked out here. */
export function outlineOf(S){
  const o=[Infinity,Infinity,-Infinity,-Infinity];
  for(let i=0;i<S.length;i+=3){o[0]=Math.min(o[0],S[i]);o[1]=Math.min(o[1],S[i+1]);o[2]=Math.max(o[2],S[i]);o[3]=Math.max(o[3],S[i+1]);}
  return o;
}

/**
 * Which triangle is drawn at the centre of each page pixel, and where in it. Front faces only (the tissue
 * material draws front faces), nearest wins. Returns face (-1 where the heart is not drawn) and the
 * triangle weights b1, b2 of its second and third corner, corrected for perspective.
 * `mirrored`: the vertices were put through a mirror, which turns every triangle over, so the faces that
 * are seen are the ones wound the other way.
 */
export function rasterFaces(mesh,S,width,height,mirrored=false){
  const I=mesh.indices,nf=I.length/3,face=new Int32Array(width*height).fill(-1),near=new Float32Array(width*height),b1=new Float32Array(width*height),b2=new Float32Array(width*height);
  for(let f=0;f<nf;f++){
    const i0=3*I[3*f],i1=3*I[3*f+1],i2=3*I[3*f+2];
    const x0=S[i0],y0=S[i0+1],w0=S[i0+2],x1=S[i1],y1=S[i1+1],w1=S[i1+2],x2=S[i2],y2=S[i2+1],w2=S[i2+2];
    if(!(w0>1&&w1>1&&w2>1))continue;
    // Page y runs down, so a triangle that faces the eye (counter-clockwise seen from outside) has a negative area here.
    const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(!(mirrored?area>0:area<0))continue;
    const xa=Math.max(0,Math.floor(Math.min(x0,x1,x2)-.5)),xb=Math.min(width-1,Math.ceil(Math.max(x0,x1,x2)-.5));
    const ya=Math.max(0,Math.floor(Math.min(y0,y1,y2)-.5)),yb=Math.min(height-1,Math.ceil(Math.max(y0,y1,y2)-.5));
    for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){
      const px=x+.5,py=y+.5;
      const l1=((px-x0)*(y2-y0)-(x2-x0)*(py-y0))/area,l2=((x1-x0)*(py-y0)-(px-x0)*(y1-y0))/area,l0=1-l1-l2;
      if(l0<0||l1<0||l2<0)continue;
      const q0=l0/w0,q1=l1/w1,q2=l2/w2,q=q0+q1+q2,k=y*width+x;
      if(q>near[k]){near[k]=q;face[k]=f;b1[k]=q1/q;b2[k]=q2/q;}
    }
  }
  return {face,b1,b2,width,height};
}

/**
 * The floor, as src/world/room/heart-floor.ts makes it (GAP, RISE, the widest tap of its nine-tap blur).
 * Copied numbers: scar-truth.test.mjs reads that file and holds these to it.
 */
export const FLOOR={gapMm:1.1,riseMm:11.0,reachTexels:2.4};

/** The floor's height in heart-local millimetres: GAP under the lowest point of the heart at rest. */
export function floorHeight(mesh){
  let tip=Infinity;for(let i=1;i<mesh.positions.length;i+=3)tip=Math.min(tip,mesh.positions[i]);
  return tip-FLOOR.gapMm;
}

/**
 * The depth, along the view, of the point where the ray from the eye through `local` (heart-local mm, moved)
 * meets the floor: the page's floor.planeDepthAtHeart when `local` is the lowest drawn point of the heart
 * (src/core/scene-readout.ts). null when the ray runs level or away from the floor.
 */
export function floorDepthThrough(view,local,planeY){
  const e=view.eyeLocal,d=M.sub(local,e),along=(planeY-e[1])/d[1];
  if(!Number.isFinite(along)||!(along>0))return null;
  return view.toScreen(M.add(e,M.mul(d,along)))[2];
}

/**
 * The heart's mirror on the floor, as a set of page pixels.
 * The floor shows, at a floor point, the tissue seen from the eye's own mirror image under the floor. That is
 * the same picture as the heart turned over about the floor and seen from the eye itself, so the mirror is
 * drawn here the way the heart is: the moved vertices are turned over about `planeY` and put on the page.
 * The floor shows only tissue that rises less than RISE above it, and it blurs: each floor pixel takes
 * nine taps up to 2.4 texels of its own target away, and each tap takes the nearest texel. `reachPx` is
 * that spread in page pixels, plus one for the picture's own averaging.
 * Returns {raster, rise, reachPx, at}: at(k) is 2 when the pixel's centre is on the mirrored tissue itself,
 * 1 when it is within the blur's reach of it, 0 when it is not in the mirror.
 */
export function floorMirror(mesh,view,move,planeY,width,height,box,targetSize){
  const turn=p=>{const q=move?move(p):p;return [q[0],2*planeY-q[1],q[2]];};
  const S=screenVertices(mesh,view,turn),raster=rasterFaces(mesh,S,width,height,true),I=mesh.indices,P=mesh.positions;
  // Height above the floor of each moved vertex, then of the point under each pixel.
  const up=new Float64Array(P.length/3);for(let i=0;i<up.length;i++){const q=move?move([P[3*i],P[3*i+1],P[3*i+2]]):[0,P[3*i+1],0];up[i]=q[1]-planeY;}
  const own=new Uint8Array(width*height);let pixels=0;
  for(let k=0;k<own.length;k++){const f=raster.face[k];if(f<0)continue;
    const w1=raster.b1[k],w2=raster.b2[k],rise=(1-w1-w2)*up[I[3*f]]+w1*up[I[3*f+1]]+w2*up[I[3*f+2]];
    if(rise>=0&&rise<FLOOR.riseMm){own[k]=1;pixels++;}}
  const texel=Math.max(box[2]/targetSize[0],box[3]/targetSize[1]),reachPx=Math.ceil((FLOOR.reachTexels+.5)*texel)+1;
  const at=k=>{
    if(own[k])return 2;
    const x=k%width,y=(k-x)/width;
    for(let Y=Math.max(0,y-reachPx);Y<=Math.min(height-1,y+reachPx);Y++)for(let X=Math.max(0,x-reachPx);X<=Math.min(width-1,x+reachPx);X++)if(own[Y*width+X])return 1;
    return 0;
  };
  return {raster,own,pixels,reachPx,at};
}

/**
 * Waits for the page's own word that the layer is in the picture: the heart element's data-tissue-layers
 * ("scar", "scar channels", or empty), written when the picture that carries it is drawn. `read` gives the
 * mark's text now. `want` true waits for the word to be there, false waits for it to be gone.
 * Returns {ok, mark, waitedMs}; ok false when the time limit ran out.
 */
export async function waitForMark(read,word,{want=true,limitMs=30000,stepMs=100,now=()=>Date.now(),sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}){
  const start=now(),has=mark=>String(mark??'').split(/\s+/).includes(word);
  for(;;){
    const mark=await read(),waitedMs=now()-start;
    if(has(mark)===want)return {ok:true,mark:mark??null,waitedMs};
    if(waitedMs>=limitMs)return {ok:false,mark:mark??null,waitedMs};
    await sleep(stepMs);
  }
}

/** Pixels (index list) where two RGBA pictures of the same size differ in red, green or blue, inside `box` [left,top,width,height]. */
export function differing(a,b,width,height,box){
  const out=[],xa=Math.max(0,Math.floor(box[0])),xb=Math.min(width,Math.ceil(box[0]+box[2])),ya=Math.max(0,Math.floor(box[1])),yb=Math.min(height,Math.ceil(box[1]+box[3]));
  for(let y=ya;y<yb;y++)for(let x=xa;x<xb;x++){const k=4*(y*width+x);if(a[k]!==b[k]||a[k+1]!==b[k+1]||a[k+2]!==b[k+2])out.push(y*width+x);}
  return out;
}

/** How far a pixel moved between two RGBA pictures: the largest of its red, green and blue steps, 0 to 255. */
export const stepOf=(a,b)=>k=>Math.max(Math.abs(a[4*k]-b[4*k]),Math.abs(a[4*k+1]-b[4*k+1]),Math.abs(a[4*k+2]-b[4*k+2]));

/** Carries a page pixel back to the chart: {face:-1} off the heart, {ok:false,reason} with no place, or {ok:true,cell:[u,v],uv,tissue}. Kept once per pixel. */
export function carrier(raster,reg,wall){
  const [nx,ny,nz]=wall.dimensions,outer=nz-1,kept=new Map();
  return k=>{
    let c=kept.get(k);if(c)return c;
    const f=raster.face[k];
    if(f<0)c={face:-1};
    else{
      const w1=raster.b1[k],w2=raster.b2[k],a=reg.fromFace(f,[Math.max(0,1-w1-w2),w1,w2]);
      if(!a.ok)c={face:f,ok:false,reason:a.reason};
      // A chart cell is the whole-number point nearest the place: the engine's cells stand on whole numbers.
      else{const u=Math.round(a.uv[0]),v=Math.round(a.uv[1]);
        c=u<0||v<0||u>=nx||v>=ny?{face:f,ok:false,reason:'beyond the chart'}:{face:f,ok:true,cell:[u,v],uv:[a.uv[0],a.uv[1]],tissue:wall.tissue[u+nx*(v+ny*outer)]};}
    }
    kept.set(k,c);return c;
  };
}

const TISSUE={0:'dead',1:'healthy',2:'weak return',3:'entrance',4:'channel 1',5:'channel 2',6:'channel 3'};
export const tissueName=t=>TISSUE[t]??(t>=7?'mixed':'tissue '+t);

/**
 * The rise the lead stated for a layer where the config does not give one yet (look.layers.<layer>.edgeMm).
 * A stated figure, printed as such; the config's own number is used as soon as it is there.
 */
export const STATED={scar:{edgeMm:1.5}};

/**
 * What every cell of the chart is to one layer.
 * `placed` is tools/anchor-sites/placed-cells.json: rows[v][u] is "." (no place), "M" (has a place, over the
 * main chamber) or "R" (has a place, over the right chamber).
 *   Scar: its own cells are dead, have a place and lie over the main chamber.
 *   Channels: its own cells are of channel 1, 2 or 3 and have a place. Which channel a cell is of comes from
 *   the engine's own channel field (inspectWall's `channel`), so the entrance is channel 1's own.
 * `channels` (Channels only) counts the own cells by channel.
 * Returns own (1 where the layer may paint), has (1 where the cell has a place), nameOf(u,v) (the words for a
 * cell, own or not), and the counts on the whole chart.
 */
export function layerCells(wall,placed,layer){
  const [nx,ny,nz]=wall.dimensions,outer=nz-1,word=layer.toLowerCase();
  if(placed.dimensions[0]!==nx||placed.dimensions[1]!==ny||placed.rows.length!==ny)throw Error('placed-cells.json is not of this chart');
  const rule={scar:(t,l)=>t===0&&l==='M',channels:(t,l,c)=>c!==0&&l!=='.'}[word];
  if(!rule)throw Error(`no rule says which cells the ${layer} layer paints`);
  const own=new Uint8Array(nx*ny),has=new Uint8Array(nx*ny),tissueAt=(u,v)=>wall.tissue[u+nx*(v+ny*outer)],channelAt=(u,v)=>wall.channel[u+nx*(v+ny*outer)],letter=(u,v)=>placed.rows[v][u],parts={},channels={};
  const nameOf=(u,v)=>{const t=tissueAt(u,v),l=letter(u,v);return l==='.'?'no place':t===0?(l==='M'?'dead, over the main chamber':'dead, over the right chamber'):
    t===3?`channel ${channelAt(u,v)}, its entrance`:tissueName(t);};
  const sorted=o=>Object.fromEntries(Object.entries(o).sort(([a],[b])=>a<b?-1:1));
  let count=0;
  for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){const k=u+nx*v;if(letter(u,v)!=='.')has[k]=1;
    if(rule(tissueAt(u,v),letter(u,v),channelAt(u,v))){own[k]=1;count++;const n=nameOf(u,v);parts[n]=(parts[n]??0)+1;
      if(word==='channels'){const c='channel '+channelAt(u,v);channels[c]=(channels[c]??0)+1;}}}
  return {layer,word,nx,ny,own,has,count,parts:sorted(parts),...(word==='channels'?{channels:sorted(channels)}:{}),nameOf,isOwn:(u,v)=>own[u+nx*v]===1,placedAt:(u,v)=>has[u+nx*v]===1,
    ownWords:word==='scar'?'a scar cell (dead, with a place, over the main chamber)':'a channel\'s own cell',
    ruleWords:word==='scar'?'dead, with a place, over the main chamber':'of channel 1, 2 or 3, its entrance with it, with a place'};
}

/**
 * The layer's strength at a point of the chart, by this instrument's own computation.
 * 0 on every cell that is not the layer's own. Inside, it rises from the layer's own edge over `edgeMm`:
 * the edge is the border of the layer's own cells (each cell is the 1 mm square about its whole-number
 * point; a cell beyond the chart is not the layer's), and the strength is the straight distance to it over
 * edgeMm, 1 at most. Then, when `fadeMm` is given, the fade where the placed cells end: the straight
 * distance to the nearest cell with no place (or beyond the chart) over fadeMm, 1 at most.
 * The look's amount is one number over the whole layer; it scales every pixel alike and is left out.
 */
export function strengthField(cells,{edgeMm,fadeMm=null}){
  const {nx,ny,own,has}=cells,reach=Math.ceil(Math.max(edgeMm,fadeMm??0))+1;
  const away=(x,y,mask,limit)=>{
    const u0=Math.round(x),v0=Math.round(y);let best=limit;
    for(let v=v0-reach;v<=v0+reach;v++)for(let u=u0-reach;u<=u0+reach;u++){
      if(u>=0&&v>=0&&u<nx&&v<ny&&mask[u+nx*v])continue;
      const d=Math.hypot(Math.max(Math.abs(x-u)-.5,0),Math.max(Math.abs(y-v)-.5,0));if(d<best)best=d;
    }
    return best;
  };
  return ([x,y])=>{
    const u=Math.round(x),v=Math.round(y);
    if(u<0||v<0||u>=nx||v>=ny||!own[u+nx*v])return 0;
    const rise=Math.min(1,away(x,y,own,edgeMm)/edgeMm);
    return fadeMm>0?rise*Math.min(1,away(x,y,has,fadeMm)/fadeMm):rise;
  };
}

const BANDS=[[0,.25],[.25,.5],[.5,.75],[.75,1],[1,Infinity]],bandName=i=>i===4?'full (1)':`${BANDS[i][0]} to ${BANDS[i][1]}`;
/**
 * Does the change rise inward? Every pixel of the heart whose own centre is on one of the layer's cells is
 * put in a band by its computed strength (`strength`, of the pixel's own place on the chart), and the
 * pixel's step between the two pictures (`step`, 0 to 255; 0 where nothing changed) is averaged in each band.
 * A band is judged when it holds `least` pixels or more. The rise fails when the mean step of a judged band
 * is lower than that of a weaker judged band by more than `slack` of the largest mean, or when the
 * strongest judged band does not step more than the weakest. With fewer than two judged bands, or with no
 * changed pixel on the layer's cells, it is not judged.
 * `under` (k => a number, 0 for none) names the pixels under a box of the page; they are left out.
 */
export function riseOf(raster,carry,cells,strength,step,{least=20,slack=.15,under=null}={}){
  const bands=BANDS.map((_,i)=>({name:bandName(i),pixels:0,changed:0,sum:0}));
  for(let k=0;k<raster.face.length;k++){
    if(raster.face[k]<0||(under&&under(k)))continue;const c=carry(k);if(!c.ok||!cells.isOwn(...c.cell))continue;
    const s=strength(c.uv),b=bands[s>=1?4:Math.min(3,Math.floor(s*4))],d=step(k);b.pixels++;b.sum+=d;if(d>0)b.changed++;
  }
  for(const b of bands)b.mean=b.pixels?b.sum/b.pixels:null;
  // Nothing changed on the layer's cells: there is nothing to rise, and "not drawn" is the judge's to say.
  if(!bands.some(b=>b.changed))return {judged:false,ok:true,bands,why:'no pixel on the layer\'s own cells changed'};
  const judged=bands.filter(b=>b.pixels>=least);
  if(judged.length<2)return {judged:false,ok:true,bands,why:`fewer than two bands of strength hold ${least} pixels`};
  const top=Math.max(...judged.map(b=>b.mean));let ok=judged.at(-1).mean>judged[0].mean;
  for(let i=1;i<judged.length;i++)if(judged[i].mean<judged[i-1].mean-slack*top)ok=false;
  return {judged:true,ok,bands,why:null};
}

const KIND={own:0,other:1,noPlace:2,off:3};

/**
 * The verdict. `changed` and `unsteady` are pixel index lists (layer on against layer off; layer on against on again).
 * `cells` is the layer's `layerCells`. `switched` says whether the page itself reported the layer off after it was asked.
 * A pixel is judged by its own centre. A pixel that fails by its centre is given to the best of its eight
 * neighbours (one pixel of grace), because the page's picture is an average of sub-samples about a pixel wide
 * (SceneCore.ts, draw): a pixel on the layer's edge or the heart's edge carries part of its neighbour.
 * `mirror` (floorMirror, with `carry` = the carrier of its raster) is the heart's mirror on the floor, or null
 * when the page draws no floor. A changed pixel that is off the heart and in the mirror is counted apart and
 * does not fail. `marked` says whether the page marked the layer as drawn before the first picture; `stillMarked`
 * whether it still marks it after it was asked off. `rise` is `riseOf`'s answer, or null when no rise is given.
 * `under` (k => a number, 0 for none; page-boxes.mjs, coverOf's `at`) names the pixels under a box of the page:
 * a label, a line, a panel laid over the canvas. There the picture shows the page and not the scene, so a
 * changed pixel there is counted apart and does not fail, on the heart or off it; neither does an unsteady one.
 * A change that is all under boxes or in the mirror is not a layer seen on the heart, and fails.
 */
export function judge({changed,unsteady,switched,carry,raster,cells,mirror=null,marked=true,stillMarked=false,markLimitMs=null,rise=null,under=null}){
  const {width,height}=raster,{nx,ny,layer,word}=cells,is=word.endsWith('s')?'are':'is';
  const kindOf=c=>c.face<0?KIND.off:!c.ok||!cells.placedAt(...c.cell)?KIND.noPlace:cells.isOwn(...c.cell)?KIND.own:KIND.other;
  const count={changed:changed.length,own:0,byNeighbour:0,other:0,noPlace:0,offHeart:0,mirror:0},byPart={},byOther={},reasons={},worst=[];
  // What the mirrored point of a pixel in the mirror is: a figure, not a judgment.
  const inMirror={own:0,other:0,noPlace:0,blurOnly:0};
  const cellsChanged=new Set();
  // How many cells a cell lies from the nearest of the layer's own cells (any direction, whole cells).
  const farFromOwn=(u,v)=>{for(let r=1;r<Math.max(nx,ny);r++)for(let y=Math.max(0,v-r);y<=Math.min(ny-1,v+r);y++)for(let x=Math.max(0,u-r);x<=Math.min(nx-1,u+r);x++)
    if(Math.max(Math.abs(x-u),Math.abs(y-v))===r&&cells.isOwn(x,y))return r;return Infinity;};
  const far={1:0,2:0,more:0};
  const boxes=under?{changed:0,onHeart:0,unsteady:0}:null,steady=under?unsteady.filter(k=>!under(k)):unsteady;
  if(boxes)boxes.unsteady=unsteady.length-steady.length;
  for(const k of changed){
    if(under&&under(k)){boxes.changed++;if(carry(k).face>=0)boxes.onHeart++;continue;}
    const x=k%width,y=(k-x)/width;let c=carry(k),kind=kindOf(c),mine=true;
    if(kind!==KIND.own)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const X=x+dx,Y=y+dy;if((!dx&&!dy)||X<0||Y<0||X>=width||Y>=height)continue;
      const n=carry(Y*width+X),nk=kindOf(n);if(nk<kind){c=n;kind=nk;mine=false;}
    }
    if(kind===KIND.own){count.own++;if(!mine)count.byNeighbour++;const n=cells.nameOf(...c.cell);byPart[n]=(byPart[n]??0)+1;cellsChanged.add(c.cell[0]+nx*c.cell[1]);continue;}
    if(kind===KIND.other){count.other++;const n=cells.nameOf(...c.cell),r=farFromOwn(...c.cell);byOther[n]=(byOther[n]??0)+1;far[r<=1?1:r<=2?2:'more']++;
      if(worst.length<3)worst.push({pixel:[x,y],cell:c.cell,what:n,cellsFromOwn:r});}
    else if(kind===KIND.noPlace){count.noPlace++;const why=c.ok?'the cell has no place':c.reason;reasons[why]=(reasons[why]??0)+1;if(worst.length<3)worst.push({pixel:[x,y],why});}
    else{
      const m=mirror?mirror.at(k):0;
      if(m){count.mirror++;const q=m===2?mirror.carry(k):null;inMirror[!q?'blurOnly':['own','other','noPlace','noPlace'][kindOf(q)]]++;}
      else{count.offHeart++;if(worst.length<3)worst.push({pixel:[x,y],why:'no heart is drawn here'});}
    }
  }
  const fails=[];
  if(!marked)fails.push(`the ${word} ${is} not drawn: the page did not mark it as drawn (data-tissue-layers holds no "${word}")`+(markLimitMs===null?'':` in ${markLimitMs/1000} s`));
  if(!switched)fails.push(`the switch was not taken: the page does not say the ${layer} layer is off after it was asked`);
  if(stillMarked)fails.push(`the switch was not taken: the page still marks the ${word} as drawn (data-tissue-layers) after it was asked off`);
  if(steady.length)fails.push(`the picture is not steady: ${steady.length} pixels differ between two pictures of the same state`);
  if(!changed.length)fails.push(`the ${word} ${is} not drawn: no pixel changed between ${layer} on and ${layer} off`);
  else if(count.mirror===changed.length)fails.push(`the ${word} ${is} not drawn on the heart: all ${count.mirror} changed pixels are in the heart's mirror on the floor`);
  else if(boxes&&count.mirror+boxes.changed===changed.length)fails.push(`the ${word} ${is} not seen on the heart: all ${changed.length} changed pixels are under the page's boxes or in the heart's mirror on the floor`);
  const bad=count.other+count.noPlace+count.offHeart;
  if(bad)fails.push(`${bad} changed pixels are not ${word}: ${count.other} on placed cells that are not the layer's own`+(count.other?` (${list(byOther)})`:'')+`, ${count.noPlace} on tissue with no place on the chart, ${count.offHeart} off the heart`);
  if(rise?.judged&&!rise.ok)fails.push(`the ${word} ${is==='are'?'do':'does'} not rise inward from ${is==='are'?'their':'its'} own edge: mean step by computed strength, ${riseWords(rise)}`);
  return {pass:!fails.length,fails,count,byPart,byOther,reasons,cellsFromOwn:far,examples:worst,cellsChanged:cellsChanged.size,unsteady:steady.length,boxes,switched,
    inMirror,floor:mirror?{pixels:mirror.pixels,reachPx:mirror.reachPx}:null,marked,stillMarked,rise,layer,word,ownWords:cells.ownWords};
}
const list=o=>Object.entries(o).map(([k,v])=>`${k} ${v}`).join(', ');
const riseWords=rise=>rise.bands.filter(b=>b.pixels).map(b=>`${b.name}: ${b.mean.toFixed(2)}`).join('; ');

/** Of the layer's own cells that can be seen in this picture, how many have a changed pixel. A figure, not part of the verdict. Pixels under a box of the page (`under`) are left out. */
export function coverage(raster,carry,changed,cells,under=null){
  const seen=new Map(),hit=new Set(changed);
  for(let k=0;k<raster.face.length;k++){if(raster.face[k]<0||(under&&under(k)))continue;const c=carry(k);if(!c.ok||!cells.isOwn(...c.cell))continue;
    const id=c.cell[0]+cells.nx*c.cell[1],s=seen.get(id)??{part:cells.nameOf(...c.cell),pixels:0,changed:0};s.pixels++;if(hit.has(k))s.changed++;seen.set(id,s);}
  const by={};
  for(const s of seen.values()){const t=by[s.part]??={cellsInSight:0,cellsChanged:0,pixels:0,pixelsChanged:0};t.cellsInSight++;if(s.changed)t.cellsChanged++;t.pixels+=s.pixels;t.pixelsChanged+=s.changed;}
  return by;
}

/**
 * The limit of what was judged: how much of the heart, and of the layer's own cells in sight, lies under the
 * page's boxes (`under`: k => a number, 0 for none). A cell is wholly under when every one of its pixels is,
 * partly when some are. A figure with its words; not part of the verdict.
 */
export function boxLimit(raster,carry,cells,under){
  const seen=new Map(),heart={pixels:0,under:0},pixels={own:0,under:0};
  for(let k=0;k<raster.face.length;k++){
    if(raster.face[k]<0)continue;const u=under(k)?1:0;heart.pixels++;heart.under+=u;
    const c=carry(k);if(!c.ok||!cells.isOwn(...c.cell))continue;
    const id=c.cell[0]+cells.nx*c.cell[1],s=seen.get(id)??{pixels:0,under:0};s.pixels++;s.under+=u;seen.set(id,s);pixels.own++;pixels.under+=u;
  }
  const count={inSight:seen.size,wholly:0,partly:0};
  for(const s of seen.values())if(s.under===s.pixels)count.wholly++;else if(s.under)count.partly++;
  const own=cells.word.endsWith('s')?cells.word+"'":cells.word+"'s";
  return {cells:count,pixels,heart,
    words:`the ${own} own cells under the page's boxes: ${count.wholly} wholly, ${count.partly} partly, of ${count.inSight} in sight; ${pixels.under} of their ${pixels.own} pixels. These are not judged.`};
}

/** The closing lines, plain words. The last line is the verdict. */
export function lines(result,cover=null){
  const c=result.count,{layer,word}=result,own=word.endsWith('s')?word+"'":word+"'s",out=[];
  out.push(`changed pixels: ${c.changed}`);
  out.push(`  on the ${own} own cells: ${c.own} (of these ${c.byNeighbour} carried by a neighbouring pixel)`+(c.own?`; ${list(result.byPart)}; cells touched: ${result.cellsChanged}`:''));
  out.push(`  on placed cells that are not the ${own} own: ${c.other}`+(c.other?` (${list(result.byOther)}) (1 cell from the nearest own cell: ${result.cellsFromOwn[1]}; 2 cells: ${result.cellsFromOwn[2]}; more: ${result.cellsFromOwn.more})`:''));
  out.push(`  on tissue with no place on the chart: ${c.noPlace}`+(c.noPlace?` (${list(result.reasons)})`:''));
  out.push(`  off the heart: ${c.offHeart}`);
  const m=result.inMirror;
  out.push(result.floor?`  in the heart's mirror on the floor, counted apart, not judged: ${c.mirror}`+(c.mirror?` (the mirrored point is on one of the ${own} own cells: ${m.own}; on a placed cell that is not: ${m.other}; on tissue with no place: ${m.noPlace}; within the mirror's blur only: ${m.blurOnly})`:'')
    :`  in the heart's mirror on the floor: the page draws no floor, so no pixel off the heart is let through`);
  const b=result.boxes;
  if(b)out.push(`  under the page's boxes, counted apart, not judged: ${b.changed}`+(b.changed?` (on the heart: ${b.onHeart}; off it: ${b.changed-b.onHeart})`:''));
  for(const e of result.examples)out.push('  example: pixel ['+e.pixel.join(',')+']'+(e.cell?` cell [${e.cell.join(',')}], ${e.what}, ${e.cellsFromOwn} cells from the nearest own cell`:' '+e.why));
  const r=result.rise;
  if(r){
    for(const b of r.bands)out.push(`rise, computed strength ${b.name}: ${b.pixels} pixels, ${b.changed} changed`+(b.pixels?`, mean step ${b.mean.toFixed(2)} of 255`:''));
    out.push(r.judged?`the change rises inward from the ${own} own edge: ${r.ok?'yes':'no'}`:`the rise is not judged: ${r.why}`);
  }
  out.push(`pixels that differ between two pictures of ${layer} on: ${result.unsteady}`+(b?.unsteady?` (and ${b.unsteady} under the page's boxes, counted apart)`:''));
  out.push(`the page marked the ${word} as drawn before the first picture: ${result.marked?'yes':'no'}`);
  out.push(`the page says ${layer} is off after it was asked: ${result.switched?'yes':'no'}`);
  if(result.stillMarked)out.push(`the page still marks the ${word} as drawn after it was asked off: yes`);
  if(cover)for(const [t,v] of Object.entries(cover))out.push(`in sight, ${t}: ${v.cellsInSight} cells, ${v.cellsChanged} with a changed pixel; ${v.pixels} pixels, ${v.pixelsChanged} changed`);
  out.push(result.pass?`PASS: every changed pixel `+(c.mirror?'on the heart ':'')+(b?.changed?'that is not under a box of the page ':'')+`is on ${result.ownWords}`+(r?.judged?', and the change rises inward':'')+(c.mirror?`; ${c.mirror} in the heart's mirror on the floor were counted apart`:'')+
    (b?.changed?`; ${b.changed} under the page's boxes were counted apart`:''):'FAIL: '+result.fails.join('; '));
  return out;
}
