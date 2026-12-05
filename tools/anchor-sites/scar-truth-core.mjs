// The truth instrument for the tissue layers (Scar, Channels): the part with no browser in it.
//
// Two pictures of the same held frame are compared, one with the layer on and one with it off.
// Every pixel that changed is carried back: pixel -> the triangle of the heart's outside drawn there
// -> its place on the chart (the registration's own fromFace) -> the cell -> what that cell is.
// Every layer paints its own cells only (`layerCells`):
//   - Scar: a cell that is dead, has a place and lies over the main chamber;
//   - Channels: a cell of channel 1, 2 or 3 that has a place. The entrance is channel 1's own (the engine's channel field).
// What a cell is comes from the engine's tissue byte and from src/core/placed-cells.json (has a place; over which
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
import {createHash} from 'node:crypto';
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

/**
 * A weight of the heart file at a pixel. The file gives weights at the points of the mesh (`values`, `size`
 * a point; `part` picks one of them; `scale` turns a byte into a share). The pixel's weight is the weights of
 * the three corners of the triangle it shows, mixed as the tissue program mixes them across a triangle.
 * k => the weight, or null off the heart.
 */
export function pointWeightOf(raster,indices,values,{size=1,part=0,scale=1}={}){
  return k=>{const f=raster.face[k];if(f<0)return null;const w1=raster.b1[k],w2=raster.b2[k],v=i=>values[size*indices[3*f+i]+part]*scale;
    return (1-w1-w2)*v(0)+w1*v(1)+w2*v(2);};
}

/**
 * HOW MUCH OF THE MUSCLE SHOWS, BY WEIGHT. The heart's program (src/world/heart/tissue.ts) lays things over the
 * muscle's colour and darkens it, after the place where a layer's paint goes into the muscle. These are the terms
 * of it that are fed by the heart file's own weights, with the program's own numbers, by line of that file:
 *   59, 66  the fat: smoothstep(.12,.95, fat weight), laid over the muscle;
 *   70      the crown's first weight: smoothstep(.075,.78, r) times .88;
 *   71      the crown's second weight: smoothstep(.07,.77, g) times .86;
 *   72      the crown's third weight: darkens by .24 times b;
 *   80      the region's fourth weight: mixed over by .73 times w;
 *   81      the region's third and fourth weights: darkens by .61 times z and by .24 times w.
 * Copied numbers: scar-truth.test.mjs reads that file and holds these to it, and pins the whole stretch
 * (`programSha256`: lines 58 to 81, each trimmed, joined by a line end), so a change there fails the test.
 * LEFT OUT, a known limit: the grain the program adds to the fat weight (line 59), the vessel picture
 * (lines 67 to 69), the connective film (lines 75 to 78) and the septa (line 79). They come from made pictures
 * and are not in the heart file. So this is the show BY WEIGHT, not the show as drawn.
 * `parts`: the number is cut in this many equal parts, and the rise is judged inside each.
 */
export const SHOW={parts:5,fat:{from:.12,to:.95},crownR:{from:.075,to:.78,most:.88},crownG:{from:.07,to:.77,most:.86},crownB:.24,regionWMix:.73,regionZ:.61,regionW:.24,
  programSha256:'58ad807b7abbd40f3e245435bc05f4fc0bb43af06caf8f27e9a6809ffd470bc3'};
/**
 * The terms above as the program's text holds them: the numbers read from their own lines, how many lines the
 * stretch has from the septa's line to the colour's last line, and its pin. `text` is src/world/heart/tissue.ts.
 * A term that is not there exactly once cannot be read, and throws. The test holds the answer to SHOW.
 */
export function programTermsOf(text){
  const one=(re,what)=>{const m=[...text.matchAll(re)];if(m.length!==1)throw Error(`${what}: found ${m.length} times in the heart's program, not once`);return m[0].slice(1).map(Number);};
  const terms={
    fat:one(/float fat=smoothstep\(([\d.]+),([\d.]+),hFat\+/g,'the fat\'s two numbers'),
    crownR:one(/flesh=mix\(flesh,mix\(vec3\([\d.,]+\),vec3\([\d.,]+\),mid\),smoothstep\(([\d.]+),([\d.]+),hC\.r\)\*([\d.]+)\);/g,'crown r'),
    crownG:one(/flesh=mix\(flesh,vec3\([\d.,]+\),smoothstep\(([\d.]+),([\d.]+),hC\.g\)\*([\d.]+)\);/g,'crown g'),
    crownB:one(/flesh\*=1\.-([\d.]+)\*hC\.b;/g,'crown b'),
    regionWMix:one(/flesh=mix\(flesh,vec3\([\d.,]+\),hR\.w\*([\d.]+)\);/g,'region w, mixed over'),
    darkening:one(/diffuseColor\.rgb=flesh\*\(1\.-([\d.]+)\*hR\.z\)\*\(1\.-([\d.]+)\*hR\.w\);/g,'region z and w, darkening')};
  one(/vec3 flesh=mix\(muscle,lipid,fat\);/g,'the fat laid over the muscle');
  const L=text.split('\n'),from=L.findIndex(l=>l.trim().startsWith('float sept=')),to=L.findIndex(l=>l.trim().startsWith('diffuseColor.rgb=flesh*'));
  if(from<0||to<from)throw Error('the stretch from the septa\'s line to the colour\'s last line is not found in the heart\'s program');
  return {...terms,lines:to-from+1,sha256:createHash('sha256').update(L.slice(from,to+1).map(l=>l.trim()).join('\n')).digest('hex')};
}
const smoothstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
/** k => how much of the muscle shows at the pixel, by weight (1 all of it, 0 none), or null off the heart. `mesh` is the drawn mesh with the heart file's weights (model.mjs: fat, region, crown). */
export function muscleShowOf(raster,mesh){
  if(!mesh.fat||!mesh.region||!mesh.crown)throw Error('the heart file holds no fat weight, region or crown (_FAT, _REGION, _CROWN) for this mesh');
  const I=mesh.indices,byte={size:4,scale:1/255},fat=pointWeightOf(raster,I,mesh.fat);
  const [cr,cg,cb]=[0,1,2].map(part=>pointWeightOf(raster,I,mesh.crown,{...byte,part})),[rz,rw]=[2,3].map(part=>pointWeightOf(raster,I,mesh.region,{...byte,part}));
  return k=>raster.face[k]<0?null:
    (1-smoothstep(SHOW.fat.from,SHOW.fat.to,fat(k)))
    *(1-SHOW.crownR.most*smoothstep(SHOW.crownR.from,SHOW.crownR.to,cr(k)))
    *(1-SHOW.crownG.most*smoothstep(SHOW.crownG.from,SHOW.crownG.to,cg(k)))
    *(1-SHOW.crownB*cb(k))
    *(1-SHOW.regionWMix*rw(k))
    *(1-SHOW.regionZ*rz(k))*(1-SHOW.regionW*rw(k));
}
/** k => the pixel's class of base: which of `parts` equal parts of the number it lies in, by name; null where there is no number. */
export function showPartOf(show,parts=SHOW.parts){
  const edge=i=>+(i/parts).toFixed(6);
  return k=>{const v=show(k);if(v===null||v===undefined)return null;const i=Math.min(parts-1,Math.max(0,Math.floor(v*parts+1e-9)));return `muscle showing ${edge(i)} to ${edge(i+1)}`;};
}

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
 * `placed` is src/core/placed-cells.json: rows[v][u] is "." (no place), "M" (has a place, over the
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
 * The curves the fade may be measured by, each from 0 at a cell with no place to 1 at the fade's full width.
 * The name is the config's (look.layers.patchFadeCurve, beside patchFadeMm): "linear" is the straight line,
 * "smoothstep" the smooth step t*t*(3-2t). A curve is added here only when the lead names it.
 */
export const FADE_CURVES={linear:t=>t,smoothstep:t=>t*t*(3-2*t)};
/**
 * The fade's curve as the config of the judged build names it, and whether this instrument knows it. `layers` is
 * config.look.layers. The instrument prints `words` and stops with "cannot judge" on no key or on any other name:
 * it does not measure by a curve nobody named.
 */
export function fadeCurveOf(layers){
  const names=Object.keys(FADE_CURVES).map(n=>'"'+n+'"');
  if(!layers||!Object.hasOwn(layers,'patchFadeCurve'))
    return {name:null,known:false,words:`the config of this build names no curve for the fade (look.layers.patchFadeCurve is not there), and this instrument measures by a named curve only: ${names.join(' or ')}`};
  const name=layers.patchFadeCurve;
  return typeof name==='string'&&Object.hasOwn(FADE_CURVES,name)
    ?{name,known:true,words:`the fade's curve, by the config of this build (look.layers.patchFadeCurve): "${name}", which this instrument knows`}
    :{name,known:false,words:`the config of this build names the fade's curve ${JSON.stringify(name)} (look.layers.patchFadeCurve), and this instrument knows ${names.join(' and ')} only`};
}
/**
 * The curves a layer's rise from its own edge may be measured by, each from 0 at the edge to 1 at the edge's full
 * width. The name is the config's (look.layers.<layer>.edgeCurve, beside that layer's edgeMm): "linear" is the
 * straight line, "smoothstep" the smooth step t*t*(3-2t). A curve is added here only when the lead names it.
 */
export const EDGE_CURVES={linear:t=>t,smoothstep:t=>t*t*(3-2*t)};
/**
 * The curve of one layer's rise as the config of the judged build names it, and whether this instrument knows it.
 * `layers` is config.look.layers, `word` the layer's key there ("scar", "channels"). Only the key beside that
 * layer's own edgeMm is read. The instrument prints `words` and stops with "cannot judge" on no key or on any
 * other name: it does not measure by a curve nobody named.
 */
export function edgeCurveOf(layers,word){
  const names=Object.keys(EDGE_CURVES).map(n=>'"'+n+'"'),own=layers?.[word],key=`look.layers.${word}.edgeCurve`;
  if(!own||typeof own!=='object'||!Object.hasOwn(own,'edgeCurve'))
    return {name:null,known:false,words:`the config of this build names no curve for the rise from the edge (${key} is not there), and this instrument measures by a named curve only: ${names.join(' or ')}`};
  const name=own.edgeCurve;
  return typeof name==='string'&&Object.hasOwn(EDGE_CURVES,name)
    ?{name,known:true,words:`the curve of the rise from the edge, by the config of this build (${key}): "${name}", which this instrument knows`}
    :{name,known:false,words:`the config of this build names the curve of the rise from the edge ${JSON.stringify(name)} (${key}), and this instrument knows ${names.join(' and ')} only`};
}
/**
 * The layer's strength at a point of the chart, by this instrument's own computation.
 * 0 on every cell that is not the layer's own. Inside, it rises from the layer's own edge over `edgeMm`:
 * the edge is the border of the layer's own cells (each cell is the 1 mm square about its whole-number
 * point; a cell beyond the chart is not the layer's), and the strength is the straight distance to it over
 * edgeMm, 1 at most, put through the curve named by `edgeCurve` (EDGE_CURVES; the straight line when no name
 * is given). Then, when `fadeMm` is given, the fade where the placed cells end: the straight
 * distance to the nearest cell with no place (or beyond the chart) over fadeMm, 1 at most, put through the
 * curve named by `fadeCurve` (FADE_CURVES; the straight line when no name is given).
 * The look's amount is one number over the whole layer; it scales every pixel alike and is left out.
 */
export function strengthField(cells,given){const ramps=rampsOf(cells,given);return place=>{const r=ramps(place);return r?r.edge*r.fade:0;};}
/** The two ramps of that strength apart, at a point of the chart: {edge, fade} (fade 1 when no `fadeMm` is given), or null off the layer's own cells. A curve that is not known throws. */
export function rampsOf(cells,{edgeMm,fadeMm=null,fadeCurve='linear',edgeCurve='linear'}){
  if(typeof fadeCurve!=='string'||!Object.hasOwn(FADE_CURVES,fadeCurve))throw Error(`no curve named ${JSON.stringify(fadeCurve)} is known for the fade`);
  if(typeof edgeCurve!=='string'||!Object.hasOwn(EDGE_CURVES,edgeCurve))throw Error(`no curve named ${JSON.stringify(edgeCurve)} is known for the rise from the edge`);
  const {nx,ny,own,has}=cells,reach=Math.ceil(Math.max(edgeMm,fadeMm??0))+1,curve=FADE_CURVES[fadeCurve],rise=EDGE_CURVES[edgeCurve];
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
    if(u<0||v<0||u>=nx||v>=ny||!own[u+nx*v])return null;
    return {edge:rise(Math.min(1,away(x,y,own,edgeMm)/edgeMm)),fade:fadeMm>0?curve(Math.min(1,away(x,y,has,fadeMm)/fadeMm)):1};
  };
}

const BANDS=[[0,.25],[.25,.5],[.5,.75],[.75,1],[1,Infinity]],bandName=i=>i===4?'full (1)':`${BANDS[i][0]} to ${BANDS[i][1]}`;
/** The bands of strength, for a figure that is to stand beside the rise: their names in order, and the band a strength falls in. One list, read by the rise too. */
export const BAND_NAMES=BANDS.map((_,i)=>bandName(i)),bandIndexOf=s=>s>=1?4:Math.min(3,Math.floor(s*4));
/**
 * Does the change rise inward? Every pixel of the heart whose own centre is on one of the layer's cells is
 * put in a band by its computed strength (`strength`, of the pixel's own place on the chart), and the
 * pixel's step between the two pictures (`step`, 0 to 255; 0 where nothing changed) is averaged in each band.
 * A band is judged when it holds `least` pixels or more. The rise fails when the mean step of a judged band
 * is lower than that of a weaker judged band by more than `slack` of the largest mean (each judged band is
 * held to every weaker judged band, that is, to the largest of them), or when the
 * strongest judged band does not step more than the weakest. `top` is the largest judged mean and `fall` the
 * largest amount by which a judged band lies under a weaker judged band, both in levels of 255. With fewer than two judged bands, or with no
 * changed pixel on the layer's cells, it is not judged.
 * `under` (k => a number, 0 for none) names the pixels under a box of the page; they are left out.
 *
 * LIKE BASE. One mean a band over every pixel mixes bases: where something is laid over the muscle the same
 * paint steps less, and a band that holds more such pixels has a lower mean though the paint has not fallen.
 * `classOf` (k => the name of the pixel's class of base, or null for none) makes the measure compare like
 * with like: the same rule, with the same `least` and `slack`, is held inside each class by itself.
 * - A class is judged when a pixel of it changed and two of its bands or more hold `least` pixels.
 * - The rise fails when it fails inside any judged class (`classes[i].ok` is false; the class is named).
 * - A pixel is judged when it lies in a judged band of a judged class. No pixel is excused by its class:
 *   `unjudged` counts the own pixels that are not judged, and when their share is over `unjudgedMost` the
 *   rise is not `proven`.
 * - `pooled` is the old measure, every base together. It is kept as a figure and is not the verdict.
 * With no `classOf` the old measure is the verdict, as before, and `classes` is null.
 * With `classesDecide` false the classes are worked out and kept as figures, and the old measure is the verdict
 * still (`classesDecide` is false in the answer; nothing is unproven by them).
 * Every class carries its `share` of the own pixels beside its `top` and `fall`: the rule is by share of the
 * largest mean and has no floor in levels, so a reader must see how large a fall is.
 * `numberOf` (k => a number, or null) is for a diagnosis only: its mean is kept in every band as `number`.
 * It changes nothing in the judgment.
 */
export function riseOf(raster,carry,cells,strength,step,{least=20,slack=.15,under=null,classOf=null,classesDecide=true,unjudgedMost=.25,numberOf=null}={}){
  const fresh=()=>BANDS.map((_,i)=>({name:bandName(i),pixels:0,changed:0,sum:0,...(numberOf?{numberSum:0,numbered:0}:{})})),bands=fresh(),byClass=new Map();
  let own=0,unclassed=0;
  for(let k=0;k<raster.face.length;k++){
    if(raster.face[k]<0||(under&&under(k)))continue;const c=carry(k);if(!c.ok||!cells.isOwn(...c.cell))continue;
    const s=strength(c.uv),i=bandIndexOf(s),d=step(k);own++;
    const x=numberOf?numberOf(k):null;
    const add=b=>{b.pixels++;b.sum+=d;if(d>0)b.changed++;if(x!==null&&x!==undefined){b.numberSum+=x;b.numbered++;}};add(bands[i]);
    if(!classOf)continue;
    const name=classOf(k);if(name===null||name===undefined){unclassed++;continue;}
    if(!byClass.has(name))byClass.set(name,fresh());add(byClass.get(name)[i]);
  }
  const hold=B=>{
    for(const b of B){b.mean=b.pixels?b.sum/b.pixels:null;if(numberOf){b.number=b.numbered?b.numberSum/b.numbered:null;delete b.numberSum;delete b.numbered;}}
    // Nothing changed on these pixels: there is nothing to rise, and "not drawn" is the judge's to say.
    const held=B.filter(b=>b.pixels),most=held.length?Math.max(...held.map(b=>b.mean)):null;
    if(!B.some(b=>b.changed))return {judged:false,ok:true,bands:B,top:most,fall:null,judgedPixels:0,why:'no pixel on the layer\'s own cells changed'};
    const judged=B.filter(b=>b.pixels>=least);
    if(judged.length<2)return {judged:false,ok:true,bands:B,top:most,fall:null,judgedPixels:0,why:`fewer than two bands of strength hold ${least} pixels`};
    const top=Math.max(...judged.map(b=>b.mean));let ok=judged.at(-1).mean>judged[0].mean,fall=0,before=judged[0].mean;
    // Each judged band against the largest of the weaker judged bands.
    for(let i=1;i<judged.length;i++){const m=judged[i].mean;if(before-m>fall)fall=before-m;if(m<before-slack*top)ok=false;if(m>before)before=m;}
    return {judged:true,ok,bands:B,top,fall,judgedPixels:judged.reduce((n,b)=>n+b.pixels,0),why:null};
  };
  const {judgedPixels:_,...pooled}=hold(bands);
  if(!classOf)return {...pooled,classes:null};
  const classes=[...byClass].sort((a,b)=>String(a[0])<String(b[0])?-1:1).map(([name,B])=>{const pixels=B.reduce((n,b)=>n+b.pixels,0);return {name,pixels,share:own?pixels/own:0,...hold(B)};});
  const judgedPixels=classes.reduce((n,c)=>n+c.judgedPixels,0),left=own-judgedPixels,share=own?left/own:0;
  const unjudged={pixels:left,of:own,share,most:unjudgedMost};
  if(!classesDecide)return {...pooled,pooled,classes,classesDecide:false,unjudged,proven:true};
  // Nothing changed on the layer's cells at all: as before, the rise has nothing to say.
  if(!pooled.judged&&!bands.some(b=>b.changed))return {...pooled,pooled,classes,classesDecide:true,unjudged,proven:true};
  const judged=classes.some(c=>c.judged),ok=classes.every(c=>!c.judged||c.ok);
  return {judged,ok,bands,pooled,classes,classesDecide:true,unjudged,proven:share<=unjudgedMost,
    why:judged?null:'no class of base holds two bands of '+least+' pixels with a changed pixel'};
}

/**
 * A diagnosis, not a verdict: for each part of base and each band of strength, how many own pixels it holds,
 * the mean of the number there and the mean step. `rise` is `riseOf`'s answer, made with `classOf` and `numberOf`.
 * Every line is headed "diagnosis, not a verdict". No cut is moved by it and no verdict is taken from it.
 */
export function diagnosisLines(rise,own='the layer'){
  const head='diagnosis, not a verdict: ',all=rise?.pooled?.bands;
  if(!rise?.classes||!all||all.every(b=>b.number===undefined))throw Error('a diagnosis needs the classes and the number (riseOf with classOf and numberOf)');
  const row=(what,b)=>`${head}${what}, strength ${b.name}: ${b.pixels} own pixels`+(b.pixels?`, mean of the number ${b.number===null?'none':b.number.toFixed(3)}, mean step ${b.mean.toFixed(2)} of 255`:'');
  return [`${head}${rise.unjudged.of} own pixels of ${own}; the number is how much of the muscle shows by weight; the step is the change between the two pictures, 0 to 255`,
    ...all.map(b=>row('every part together',b)),
    ...rise.classes.flatMap(c=>c.bands.map(b=>row(`part "${c.name}"`,b))),
    `${head}no cut is moved by these figures and no verdict is taken from them`];
}

/**
 * How far inside the layer's own edge a point of the chart lies, in millimetres: the straight distance to the
 * border of the layer's own cells, by the same squares as the strength's edge ramp (each cell is the 1 mm square
 * about its whole-number point; a cell beyond the chart is not the layer's). It does not stop at the edge's width.
 * null off the layer's own cells. A diagnosis reads it; the rise does not.
 */
export function edgeDepthOf(cells){
  const {nx,ny,own}=cells,is=(u,v)=>u>=0&&v>=0&&u<nx&&v<ny&&own[u+nx*v]===1,border=[];
  // The nearest cell that is not the layer's own always touches an own cell, by a side or a corner.
  for(let v=-1;v<=ny;v++)for(let u=-1;u<=nx;u++){if(is(u,v))continue;
    let near=false;for(let b=-1;b<=1&&!near;b++)for(let a=-1;a<=1;a++)if(is(u+a,v+b)){near=true;break;}
    if(near)border.push(u,v);}
  return ([x,y])=>{
    if(!is(Math.round(x),Math.round(y)))return null;
    let best=Infinity;
    for(let i=0;i<border.length;i+=2){const d=Math.hypot(Math.max(Math.abs(x-border[i])-.5,0),Math.max(Math.abs(y-border[i+1])-.5,0));if(d<best)best=d;}
    return best;
  };
}
/**
 * The rings the full band is cut in for a diagnosis, by that depth: under 2.5 mm, 2.5 to 4 mm, 4 mm and deeper.
 * PROVISIONAL, and this tool's own choice (5 December 2026): taken from the count of the scar's cells by depth
 * alone (its deepest cell lies 7.5 mm in; 247, 157 and 69 of its cells at full strength fall in the three),
 * before any mean was read. No verdict reads them.
 */
export const RINGS={cutsMm:[2.5,4],provisional:true};
export const ringIndexOf=(mm,cuts=RINGS.cutsMm)=>mm<cuts[0]?0:mm<cuts[1]?1:2;
export const ringNames=(cuts=RINGS.cutsMm)=>[`ring 1 (under ${cuts[0]} mm inside the edge)`,`ring 2 (${cuts[0]} to ${cuts[1]} mm inside the edge)`,`ring 3 (${cuts[1]} mm inside the edge and deeper)`];
/**
 * The lightness of pixel k of a picture: CIE L*, 0 (black) to 100 (white), from the picture's own red, green and
 * blue read as sRGB (each made linear, weighed 0.2126, 0.7152, 0.0722, then the L* curve).
 */
export const lightnessOf=picture=>{
  const light=lightOf(picture);
  return k=>{const y=light(k);return y<=216/24389?y*24389/27:116*Math.cbrt(y)-16;};
};
/**
 * The light of pixel k of a picture: linear luminance, 0 (black) to 1 (white), from the picture's own red, green
 * and blue read as sRGB (each made linear, weighed 0.2126, 0.7152, 0.0722). The lightness above is made of it.
 */
export const lightOf=picture=>{
  const lin=c=>{c/=255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;};
  return k=>.2126*lin(picture[4*k])+.7152*lin(picture[4*k+1])+.0722*lin(picture[4*k+2]);
};
/**
 * The share of light: for a pixel, its light with the layer on over its light with the layer off. A light off that
 * is under the floor is too small to divide by: one step of the picture's 255 would swing the share too far. The
 * floor is the light of the grey 10 of 255. It is this tool's own choice and PROVISIONAL; it moves no verdict.
 */
export const SHARE={floorGrey:10,floor:10/255/12.92,provisional:true};
/** The middle value of a list of numbers (the mean of the two middle ones when the count is even); null of none. The list is left as it was. */
export const middleOf=values=>{
  if(!values.length)return null;const v=Float64Array.from(values).sort(),h=v.length>>1;
  return v.length%2?v[h]:(v[h-1]+v[h])/2;
};
/**
 * A diagnosis, not a verdict: the layer's own pixels by band of computed strength, the full band cut again in the
 * three rings, in every part of base and in all together. Each row holds its pixels, its mean step, and the mean
 * lightness with the layer on (`lightOn`) and off (`lightOff`), each k => a number. The pixels are the rise's own:
 * a pixel under a box of the page (`under`) is left out; one with no class is in "every part together" only.
 * Given the linear light on and off (`shareOn`, `shareOff`, each k => a number), each row also holds `share`: the
 * middle value of its pixels' light on over light off, the count of pixels it is of, and the count left out because
 * their light off is under `floor`. Without them `share` is null.
 */
export function ringsOf(raster,carry,cells,strength,depth,step,{classOf=null,under=null,lightOn,lightOff,shareOn=null,shareOff=null,floor=SHARE.floor,cuts=RINGS.cutsMm}={}){
  const names=[...BAND_NAMES,...ringNames(cuts).map(n=>'full (1), '+n)],shares=!!(shareOn&&shareOff);
  const fresh=()=>names.map(name=>({name,pixels:0,changed:0,sum:0,onSum:0,offSum:0,shares:[],left:0})),all=fresh(),byClass=new Map();
  let own=0,unclassed=0;
  for(let k=0;k<raster.face.length;k++){
    if(raster.face[k]<0||(under&&under(k)))continue;const c=carry(k);if(!c.ok||!cells.isOwn(...c.cell))continue;
    const i=bandIndexOf(strength(c.uv)),d=step(k),on=lightOn(k),off=lightOff(k),rows=i===4?[4,5+ringIndexOf(depth(c.uv),cuts)]:[i];own++;
    const ground=shares?shareOff(k):0,share=shares&&ground>=floor?shareOn(k)/ground:null;
    const add=R=>{for(const j of rows){const b=R[j];b.pixels++;b.sum+=d;if(d>0)b.changed++;b.onSum+=on;b.offSum+=off;if(share!==null)b.shares.push(share);else if(shares)b.left++;}};add(all);
    if(!classOf)continue;
    const name=classOf(k);if(name===null||name===undefined){unclassed++;continue;}
    if(!byClass.has(name))byClass.set(name,fresh());add(byClass.get(name));
  }
  const hold=R=>R.map(({name,pixels,changed,sum,onSum,offSum,shares:list,left})=>({name,pixels,changed,step:pixels?sum/pixels:null,on:pixels?onSum/pixels:null,off:pixels?offSum/pixels:null,
    share:shares?{middle:middleOf(list),pixels:list.length,left}:null}));
  return {own,unclassed,cuts,floor:shares?floor:null,parts:[{name:'every part together',rows:hold(all)},...[...byClass].sort((a,b)=>String(a[0])<String(b[0])?-1:1).map(([name,R])=>({name,rows:hold(R)}))]};
}
/** The lines of that diagnosis. Every line is headed "diagnosis, not a verdict". No cut is moved by it and no verdict is taken from it. */
export function ringLines(rings,{own='the layer',layer='the layer'}={}){
  const head='diagnosis, not a verdict: ',[a,b]=rings.cuts,signed=n=>(n>=0?'+':'')+n.toFixed(2);
  const row=(part,x)=>`${head}${part==='every part together'?part:`part "${part}"`}, strength ${x.name}: ${x.pixels} own pixels`+
    (x.pixels?`, mean step ${x.step.toFixed(2)} of 255, lightness off ${x.off.toFixed(2)}, on ${x.on.toFixed(2)} (${signed(x.on-x.off)})`+
      (x.share?`, share of light on over off: ${x.share.middle===null?'no pixel to take it from':`middle value ${x.share.middle.toFixed(3)} over ${x.share.pixels} pixels`}, ${x.share.left} left out`:''):'');
  return [`${head}${rings.own} own pixels of ${own}; the full band (computed strength 1) is cut in three rings by how far inside the layer's own edge the pixel's place lies on the chart, the straight distance: under ${a} mm, ${a} to ${b} mm, ${b} mm and deeper; these cuts are PROVISIONAL and this tool's own choice`,
    `${head}the step is the largest change of red, green or blue between the two pictures, 0 to 255; the lightness is CIE L* (0 black to 100 white) from the picture's own red, green and blue read as sRGB, averaged over the pixels, with ${layer} on and with ${layer} off; in brackets, on less off`,
    ...(rings.floor===null||rings.floor===undefined?[]:[`${head}the share is, for each pixel, the light of the picture with ${layer} on over its light with ${layer} off, the light being linear luminance from sRGB (0 black to 1 white); each row gives the middle value of its pixels' shares; a pixel whose light with ${layer} off is under ${rings.floor.toFixed(6)}${rings.floor===SHARE.floor?` (the light of the grey ${SHARE.floorGrey} of 255)`:''} is left out of the share and counted; this floor is PROVISIONAL and this tool's own choice`]),
    ...rings.parts.flatMap(p=>p.rows.map(x=>row(p.name,x))),
    `${head}no cut is moved by these figures and no verdict is taken from them`];
}

/**
 * Does the screen hold the layer at all, by the config of the judged build? The config gives every screen a state
 * (screens[].heartState, found by the screen's code) and names the states in which a layer is drawn
 * (heart.layers.<layer>.states; "a state in neither list shows the plain tissue"). This tool keeps no table of its own:
 * where the config does not say, `says` is false and `words` tell what is missing. `screen` is the page's own word
 * (data-screen), `word` the layer's key ("scar", "channels"). `text` is the config's own text, for the numbers of
 * its lines; a line that is not found there is left out of the words.
 * Ruled by the lead, 5 December 2026, 6:20 AM MT.
 */
export function layerOnScreenOf(config,screen,word,text=null){
  const not=why=>({says:false,holds:null,state:null,states:null,lines:{state:null,states:null},words:`the config of this build does not say whether this screen holds the ${word} layer: ${why}`});
  if(typeof screen!=='string'||!screen)return not('the page names no screen');
  const list=config?.screens;if(!Array.isArray(list))return not('it lists no screens');
  const entry=list.find(s=>s?.code===screen);if(!entry)return not(`it names no screen ${screen}`);
  const state=entry.heartState;if(typeof state!=='string'||!state)return not(`it gives the screen ${screen} no heartState`);
  const states=config.heart?.layers?.[word]?.states;if(!Array.isArray(states))return not(`heart.layers.${word}.states is not there`);
  const lineAt=i=>i<0?null:text.slice(0,i).split('\n').length,quote=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),lines={state:null,states:null};
  if(typeof text==='string'){
    // The screen's own entry: the braces that stand around its code, counted outside the text's quoted words
    // (an entry's "pattern" holds braces of its own). The line is named only if it gives the state the config gave.
    const code=text.search(new RegExp(`"code":\\s*${quote(JSON.stringify(screen))}`));
    if(code>=0){
      const open=[];let from=-1,to=-1,inWord=false;
      for(let i=0;i<text.length&&to<0;i++){const ch=text[i];
        if(inWord){if(ch==='\\')i++;else if(ch==='"')inWord=false;continue;}
        if(ch==='"')inWord=true;else if(ch==='{')open.push(i);
        else if(ch==='}'){const was=open.pop();if(was===from&&from>=0)to=i;}
        if(i===code)from=open[open.length-1]??-1;}
      if(from>=0&&to>from){const m=text.slice(from,to).match(new RegExp(`"heartState"\\s*:\\s*${quote(JSON.stringify(state))}`));if(m)lines.state=lineAt(from+m.index);}
    }
    // The layer's list of states: the key that opens with "states", and only when the text holds one such.
    const found=[...text.matchAll(new RegExp(`${quote(JSON.stringify(word))}:\\s*\\{\\s*"states"\\s*:`,'g'))];
    if(found.length===1)lines.states=lineAt(found[0].index+found[0][0].lastIndexOf('"states"'));
  }
  const holds=states.includes(state),file='config/showcase.json ';
  const a=lines.state===null?'':`${file}line ${lines.state}: `,b=lines.states===null?'':`${lines.state===null?file:''}line ${lines.states}: `;
  return {says:true,holds,state,states:[...states],lines,
    words:`the config of this build gives the screen ${screen} the state "${state}" (${a}screens[code ${screen}].heartState), and that state ${holds?'holds':'does not hold'} the ${word} layer (${b}heart.layers.${word}.states: ${states.join(', ')})`};
}
/** The line a run leaves with when the page marks no such layer and the config says the screen does not hold it. It is no FAIL of the product and no verdict. */
export function notOnScreenLine(onScreen,{layer,mark}){
  if(!onScreen?.says||onScreen.holds!==false)throw Error('NOT ON THIS SCREEN is said only where the config says the screen\'s state does not hold the layer');
  return `NOT ON THIS SCREEN: ${onScreen.words}; the page marks no "${layer.toLowerCase()}" (data-tissue-layers: ${mark===null||mark===undefined?'not there':'"'+mark+'"'}). Nothing was judged`;
}

/**
 * The versions of the scene's readout whose keys this instrument has read. A version is added only after its keys are read.
 * 1: src/core/scene-readout.ts as the subject carried it (2adb95e).
 * 2: the same file at the scene's 56343de (the readout is its commit 1a79755), read on 5 December 2026. Its header says
 *    "VERSION 2 keeps every key of version 1 with its meaning", and the lines that fill the keys taken here are the same
 *    lines in both: canvas.cssBox and canvas.pixelRatio; heart.outline; camera.fovDeg, azimuth and elevation; frame.index
 *    and frame.timeMs; floor.enabled, targetSize, drawn and planeDepthAtHeart. The camera of version 2 also carries
 *    depthOfField (null); the camera is only compared with itself between the two pictures, so that key changes nothing.
 *    The keys version 2 adds (frame.settled, frame.atRest, heart.depthNear, depthFar and sizeMm, scene, tissue,
 *    floor.screenBox, anchors[].visible, light, route as the scene's own record) are not taken.
 */
export const READOUT_VERSIONS=[1,2];
/** The parts of the readout the instrument takes from the page, and no other. A part is added only after it is read in every known version. */
export const READOUT_PARTS=['version','canvas','heart','camera','frame','floor'];
/**
 * The version the scene's readout says, and whether this instrument knows it. `readout` is what the page's
 * priorbeatReadout() gave. The instrument prints `words` and stops with "cannot judge" when it is not known:
 * a key may mean something else in a version nobody here has read.
 */
export function readoutVersionOf(readout){
  const v=readout?.version,only=`this instrument knows version${READOUT_VERSIONS.length>1?'s':''} ${READOUT_VERSIONS.join(', ')} only: its keys have not been read for that version`;
  if(v===undefined||v===null)return {version:null,known:false,words:`the scene's readout gives no version, and ${only}`};
  if(typeof v!=='number')return {version:v,known:false,words:`the scene's readout says version ${JSON.stringify(v)} (not a number), and ${only}`};
  return READOUT_VERSIONS.includes(v)?{version:v,known:true,words:`the scene's readout says version ${v}, which this instrument knows`}
    :{version:v,known:false,words:`the scene's readout says version ${v}, and ${only}`};
}

/** The instrument's exit code for a verdict: 0 PASS, 1 FAIL, 3 UNPROVEN (no check failed, but too much was not judged). 2 is "cannot judge", given by the instrument itself. */
export const exitCodeOf=result=>result.pass?0:result.unproven?3:1;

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
  const falls=`the ${word} ${is==='are'?'do':'does'} not rise inward from ${is==='are'?'their':'its'} own edge`;
  if(rise?.classes&&rise.classesDecide){for(const c of rise.classes)if(c.judged&&!c.ok)fails.push(`${falls} in the class "${c.name}": mean step by computed strength, ${riseWords(c)}`);}
  else if(rise?.judged&&!rise.ok)fails.push(`${falls}: mean step by computed strength, ${riseWords(rise)}`);
  // No check failed, yet too many of the layer's own pixels were not judged for the rise: not a PASS.
  const unproven=!fails.length&&!!rise?.classes&&rise.classesDecide&&changed.length>0&&rise.proven===false;
  return {pass:!fails.length&&!unproven,unproven,fails,count,byPart,byOther,reasons,cellsFromOwn:far,examples:worst,cellsChanged:cellsChanged.size,unsteady:steady.length,boxes,switched,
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
 * partly when some are. The share left out is the pixels under boxes over all the layer's own pixels in sight (those
 * under boxes among them), printed as a percent. A figure with its words; not part of the verdict, and no limit hangs on it.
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
  // The share left out: of the layer's own pixels in sight, those under boxes with them. No pixel in sight, no share.
  pixels.share=pixels.own?pixels.under/pixels.own:null;
  return {cells:count,pixels,heart,
    words:`the ${own} own cells under the page's boxes: ${count.wholly} wholly, ${count.partly} partly, of ${count.inSight} in sight; ${pixels.under} of their ${pixels.own} pixels, `+
      (pixels.share===null?'no share (none of the layer\'s own pixels is in sight)':`${(100*pixels.share).toFixed(2)}% of the layer's own pixels in sight`)+'. These are not judged.'};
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
    if(r.classes){
      const p=r.pooled,decide=r.classesDecide,figure=decide?'':' (a figure, not the verdict)';
      out.push(decide?`rise, all bases together (the old measure, not the verdict): ${riseWords(p)||'no pixels'}; it would say: ${p.judged?(p.ok?'yes':'no'):'not judged ('+p.why+')'}`
        :`rise, all bases together (the verdict): ${riseWords(p)||'no pixels'}`);
      for(const c of r.classes){
        out.push(`rise, class "${c.name}"${figure}: ${c.pixels} pixels; `+c.bands.map(b=>`${b.name}: ${b.pixels} px`+(b.pixels?`, ${b.mean.toFixed(2)}`:'')).join('; '));
        out.push(`rise, class "${c.name}"${figure}: largest step ${c.top===null?'none':c.top.toFixed(2)+' of 255'+(c.judged?'':' (over bands of any size: the class is not judged)')}; largest fall under a weaker band `+
          (c.judged?`${c.fall.toFixed(2)} of 255 (${c.top>0?(100*c.fall/c.top).toFixed(1):'0.0'}% of the largest)`:'not judged')+`; ${(100*c.share).toFixed(1)}% of the ${r.unjudged.of} own pixels`);
        out.push(`rise, class "${c.name}"${figure}: `+(c.judged?`rises inward: ${c.ok?'yes':'no'}`:`not judged: ${c.why}`));
        if(!decide&&c.judged&&!c.ok)out.push(`FINDING, not the verdict: the change does not rise inward inside the class "${c.name}"`);
      }
      const u=r.unjudged;
      out.push(`own pixels in no judged class of base: ${u.pixels} of ${u.of} (${(100*u.share).toFixed(1)}%)`+(decide?`; over ${100*u.most}% (PROVISIONAL) the verdict is UNPROVEN`:' (a figure, not the verdict)'));
    }
    out.push(r.judged?`the change rises inward from the ${own} own edge`+(r.classes&&r.classesDecide?', in every judged class of base':'')+`: ${r.ok?'yes':'no'}`:`the rise is not judged: ${r.why}`);
  }
  out.push(`pixels that differ between two pictures of ${layer} on: ${result.unsteady}`+(b?.unsteady?` (and ${b.unsteady} under the page's boxes, counted apart)`:''));
  out.push(`the page marked the ${word} as drawn before the first picture: ${result.marked?'yes':'no'}`);
  out.push(`the page says ${layer} is off after it was asked: ${result.switched?'yes':'no'}`);
  if(result.stillMarked)out.push(`the page still marks the ${word} as drawn after it was asked off: yes`);
  if(cover)for(const [t,v] of Object.entries(cover))out.push(`in sight, ${t}: ${v.cellsInSight} cells, ${v.cellsChanged} with a changed pixel; ${v.pixels} pixels, ${v.pixelsChanged} changed`);
  const u=r?.unjudged;
  out.push(result.unproven?`UNPROVEN: no check failed, but ${u.pixels} of the ${own} ${u.of} own pixels (${(100*u.share).toFixed(1)}%) fall in no judged class of base; that is over ${100*u.most}% (PROVISIONAL), so the rise is not proven`
    :result.pass?`PASS: every changed pixel `+(c.mirror?'on the heart ':'')+(b?.changed?'that is not under a box of the page ':'')+`is on ${result.ownWords}`+(r?.judged?', and the change rises inward'+(r.classes&&r.classesDecide?' in every judged class of base':''):'')+(c.mirror?`; ${c.mirror} in the heart's mirror on the floor were counted apart`:'')+
    (b?.changed?`; ${b.changed} under the page's boxes were counted apart`:''):'FAIL: '+result.fails.join('; '));
  return out;
}
