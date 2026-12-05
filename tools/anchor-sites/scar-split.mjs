// THE SPLIT DIAGNOSIS of the scar's step. A diagnosis, not a verdict: no cut is moved by it and no verdict is taken from it.
//
// The truth instrument (scar-truth.mjs) measures a step at every pixel of the scar and holds it to this tool's own two
// ramps (the edge ramp and the fade ramp, each by the curve the config names). The scene makes that step out of factors of its own. This module sets, band by band of the same
// strength and part by part of the same base, the mean of each of the scene's factors beside the step measured:
//   - the scene's own-cell factor, its depth factor and its patch-fade, each worked by THE SCENE'S OWN CODE
//     (src/core/tissue-term.ts `termAt`, tissue-place.ts `insideMm`, `placedVertices`, `patchFade`, tissue-wall.ts
//     `caseMap`, tissue-chart.ts `chartFrame`, `chartPlace`, `cellOf`), bundled in memory by the repo's own vite.
//     Nothing of the scene is copied here, and nothing here goes into the product;
//   - the term they make with the look's amount (config look.layers.scar.amount; the layer's level is 1 on a held page);
//   - what the later coverings leave of the muscle: by weight (scar-truth-core.mjs, SHOW: fat, crown, region) and the
//     vessel picture (src/world/heart/vascular.field, by the program's own lines, held to that file by the test).
// LEFT OUT, named in every run: the connective film (tissue.ts lines 75 to 78), the grain the program adds to the fat
// weight (line 59) and the septa (line 79). They are made from a noise volume and a second picture laid three ways.
// The scene's files are on the scene's branch. In a tree without them the run says so and diagnoses nothing.
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {inflateSync} from 'node:zlib';
import {BAND_NAMES,bandIndexOf} from './scar-truth-core.mjs';

const HEAD='diagnosis, not a verdict: ';
const smoothstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};

/**
 * Means of made figures, band by band. Every pixel of the heart whose own centre is on one of the layer's cells is put
 * in a band by its computed strength, the same bands as the rise (scar-truth-core.mjs), and `valuesOf(k)` gives its
 * figures by name (null where a figure has no value: such a pixel is left out of that figure's mean).
 * `classOf` names the pixel's part of base; `under` names the pixels under a box of the page, left out as in the verdict.
 * Returns own (the count), names, all (every part together) and classes; each band holds its name, its pixels and its means.
 */
export function splitOf(raster,carry,cells,strength,{classOf,valuesOf,under=null}){
  let names=null,own=0;
  const fresh=()=>BAND_NAMES.map(name=>({name,pixels:0,sum:{},count:{}})),all=fresh(),byClass=new Map();
  for(let k=0;k<raster.face.length;k++){
    if(raster.face[k]<0||(under&&under(k)))continue;const c=carry(k);if(!c.ok||!cells.isOwn(...c.cell))continue;
    const i=bandIndexOf(strength(c.uv)),values=valuesOf(k);names??=Object.keys(values);own++;
    const add=b=>{b.pixels++;for(const n of names){const x=values[n];if(x===null||x===undefined)continue;b.sum[n]=(b.sum[n]??0)+x;b.count[n]=(b.count[n]??0)+1;}};
    add(all[i]);
    const name=classOf(k);if(name===null||name===undefined)continue;
    if(!byClass.has(name))byClass.set(name,fresh());add(byClass.get(name)[i]);
  }
  names??=[];
  const done=B=>B.map(b=>({name:b.name,pixels:b.pixels,means:Object.fromEntries(names.map(n=>[n,b.count[n]?b.sum[n]/b.count[n]:null]))}));
  return {own,names,all:done(all),
    classes:[...byClass].sort((a,b)=>String(a[0])<String(b[0])?-1:1).map(([name,B])=>({name,pixels:B.reduce((n,b)=>n+b.pixels,0),bands:done(B)}))};
}

/** The lines of a split, every one headed "diagnosis, not a verdict". `words` names each figure; `digits` its places (3 unless said); `counts` names the figures printed as counts; `notes` are said first. */
export function splitLines(split,{layer,words,digits={},counts=[],notes=[]}){
  // A figure named in `counts` is 1 or 0 at a pixel, and is printed as the count of pixels where it is 1.
  const figure=(n,x,pixels)=>`${words[n]??n} ${x===null?'none':counts.includes(n)?Math.round(x*pixels):x.toFixed(digits[n]??3)}`;
  const row=(what,b)=>`${HEAD}${what}, strength ${b.name}: ${b.pixels} own pixels`+(b.pixels?'; '+split.names.map(n=>figure(n,b.means[n],b.pixels)).join('; '):'');
  return [`${HEAD}the split of the ${layer} layer's step, ${split.own} own pixels; each figure is the mean over the band's pixels`,
    ...notes.map(n=>HEAD+n),
    ...split.all.map(b=>row('every part together',b)),
    ...split.classes.flatMap(c=>c.bands.map(b=>row(`part "${c.name}"`,b))),
    `${HEAD}no cut is moved by these figures and no verdict is taken from them`];
}

/**
 * THE VESSEL PICTURE, by the heart's program (src/world/heart/tissue.ts), by line of that file:
 *   56  where a place at rest falls on the picture: wall = the direction from `centre` to the place; across by the
 *       angle about the upright axis, down by the height;
 *   57  the picture, faded out by smoothstep(fade) of the region's second weight;
 *   67  its blue is mixed over the muscle by `b` times it; 68 its red by `r` times it; 69 its green by `g` times it.
 * Copied numbers: scar-split.test.mjs reads that file and holds these to it (`vesselPinOf`).
 */
export const VESSEL={centre:[0,-13,0],fade:[.12,.72],b:.14,r:.53,g:.62};
/** The vessel picture's numbers as the program's text holds them. A line that is not there exactly once cannot be read, and throws. */
export function vesselPinOf(text){
  const one=(re,what)=>{const m=[...text.matchAll(re)];if(m.length!==1)throw Error(`${what}: found ${m.length} times in the heart's program, not once`);return m[0].slice(1).map(Number);};
  return {
    centre:one(/vec3 wall=normalize\(p-vec3\((-?[\d.]+),(-?[\d.]+),(-?[\d.]+)\)\);vec2 chart=vec2\(atan\(wall\.z,wall\.x\)\/6\.28318531\+\.5,asin\(clamp\(wall\.y,-1\.,1\.\)\)\/3\.14159265\+\.5\);/g,'where a place falls on the vessel picture'),
    fade:one(/vec4 vessel=texture2D\(heartTree,chart\)\*\(1\.-smoothstep\(([\d.]+),([\d.]+),hR\.y\)\);/g,'the vessel picture and its fade'),
    b:one(/flesh=mix\(flesh,vec3\([\d.,]+\),([\d.]+)\*vessel\.b\);/g,'the vessels\' blue')[0],
    r:one(/flesh=mix\(flesh,vec3\([\d.,]+\),vessel\.r\*([\d.]+)\);/g,'the vessels\' red')[0],
    g:one(/flesh=mix\(flesh,vec3\([\d.,]+\),vessel\.g\*([\d.]+)\);/g,'the vessels\' green')[0]};
}
/**
 * The vessel picture of a tree ({w,h,a}: four bytes a cell), read as the product's own src/world/heart/field-source.ts
 * reads it: two sizes, then the cells, packed by zlib. The built product carries the same picture packed another way
 * (tools/pack-heart-fields.mjs); that it unpacks to the same cells is taken from that tool's own account, not read here.
 */
export function vesselField(root){
  const bytes=readFileSync(resolve(root,'src/world/heart/vascular.field')),w=bytes.readUInt16LE(0),h=bytes.readUInt16LE(2),a=inflateSync(bytes.subarray(4));
  if(a.length!==4*w*h)throw Error('the vessel picture is not of the size it says');
  return {w,h,a};
}
/**
 * k => what the vessel picture leaves of the muscle at the pixel (1 all of it), or null off the heart.
 * The picture is read at its full size, smoothed between four cells, and it wraps. A LIMIT: the page reads a smaller
 * copy of it where the picture is small on the screen; a mean over many pixels differs little by that.
 */
export function vesselLeftOf(raster,mesh,field){
  const I=mesh.indices,P=mesh.positions,{w,h,a}=field,wrap=(i,n)=>((i%n)+n)%n;
  const read=(u,v)=>{const x=u*w-.5,y=v*h-.5,x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,at=(i,j,c)=>a[4*(wrap(j,h)*w+wrap(i,w))+c]/255;
    return [0,1,2].map(c=>(at(x0,y0,c)*(1-fx)+at(x0+1,y0,c)*fx)*(1-fy)+(at(x0,y0+1,c)*(1-fx)+at(x0+1,y0+1,c)*fx)*fy);};
  return k=>{const f=raster.face[k];if(f<0)return null;
    const w1=raster.b1[k],w2=raster.b2[k],w0=1-w1-w2,i0=I[3*f],i1=I[3*f+1],i2=I[3*f+2],mix=j=>w0*P[3*i0+j]+w1*P[3*i1+j]+w2*P[3*i2+j];
    const d=[0,1,2].map(j=>mix(j)-VESSEL.centre[j]),l=Math.hypot(...d),wall=d.map(x=>x/l);
    const [r,g,b]=read(Math.atan2(wall[2],wall[0])/(2*Math.PI)+.5,Math.asin(Math.min(1,Math.max(-1,wall[1])))/Math.PI+.5);
    const fade=1-smoothstep(VESSEL.fade[0],VESSEL.fade[1],(w0*mesh.region[4*i0+1]+w1*mesh.region[4*i1+1]+w2*mesh.region[4*i2+1])/255);
    return (1-VESSEL.b*b*fade)*(1-VESSEL.r*r*fade)*(1-VESSEL.g*g*fade);};
}

/** The scene's files this diagnosis runs. They are the scene builder's, on the scene's branch. */
export const SCENE_FILES=['src/core/tissue-term.ts','src/core/tissue-place.ts','src/core/tissue-wall.ts','src/core/tissue-chart.ts'];
/** Which of them a tree lacks. */
export const sceneFilesIn=(root,exists=existsSync)=>({missing:SCENE_FILES.filter(f=>!exists(resolve(root,f)))});
/**
 * The scene's own functions, made runnable here by the repo's own vite, in memory; null when the tree lacks a file
 * (then nothing is built). `build` is vite's; nothing is written to disk.
 */
export async function loadSceneTerm(root,{exists=existsSync,build}){
  if(sceneFilesIn(root,exists).missing.length)return null;
  // The entry is made here and is on no disk: its name is a path in the tree so that vite takes it as an entry.
  const name='scene-term.entry.js',id='\0'+name,from=f=>JSON.stringify(resolve(root,f)),entry=
    `export {termAt,linearColor} from ${from(SCENE_FILES[0])};export {insideMm,placedVertices,patchFade} from ${from(SCENE_FILES[1])};`+
    `export {caseMap} from ${from(SCENE_FILES[2])};export {chartFrame,chartPlace,cellOf} from ${from(SCENE_FILES[3])};`;
  const built=await build({configFile:false,logLevel:'silent',root,plugins:[{name:'scene-term',enforce:'pre',resolveId:i=>i===id||i.endsWith(name)?id:null,load:i=>i===id?entry:null}],
    build:{write:false,target:'es2022',minify:false,lib:{entry:name,formats:['es'],fileName:'scene-term'},rollupOptions:{external:['three']}}});
  return import('data:text/javascript;base64,'+Buffer.from((Array.isArray(built)?built[0]:built).output[0].code).toString('base64'));
}

/**
 * k => the scene's factors at a pixel, by the scene's own functions (`scene`, from `loadSceneTerm`):
 *   own    1 where the scene's chart cell under the pixel is a scar cell of the scene's own map, else 0;
 *   depth  the scene's rise from the scar's own edge there (its term with the patch-fade at 1); null where own is 0;
 *   patch  the scene's patch-fade there, from how far inside the patch the triangle's corners are;
 *   term   own times depth times patch times the look's amount: how far the muscle's colour goes to the pale;
 *   mm     how far inside the scene's patch the pixel is, in mm along the mesh's edges from the scene's rim (its `insideMm`);
 *   rim    1 where the pixel's triangle has a corner on the scene's rim or off its patch (a corner at nought), else 0.
 * The place is the pixel's place on the heart at rest, carried to the chart by the scene's own frame.
 * The product of the three is held to the scene's own term at every pixel; a term that is not their product throws.
 * `look` is the config's look.layers.
 */
export function sceneFactorsOf(scene,{raster,mesh,reg,caseId,look}){
  const map=scene.caseMap(caseId);if(!map)throw Error(`the scene makes no map for the case ${caseId}`);
  const I=mesh.indices,P=mesh.positions,frame=scene.chartFrame(),fadeMm=look.patchFadeMm,full=fadeMm>0?fadeMm:1;
  const inside=scene.insideMm(P,I,scene.placedVertices(reg,P),fadeMm),edges={scarMm:look.scar.edgeMm,channelMm:look.channels.edgeMm,patchFadeMm:fadeMm};
  return k=>{const f=raster.face[k];if(f<0)return null;
    const w1=raster.b1[k],w2=raster.b2[k],w0=1-w1-w2,i0=I[3*f],i1=I[3*f+1],i2=I[3*f+2];
    const place=scene.chartPlace(frame,[0,1,2].map(j=>w0*P[3*i0+j]+w1*P[3*i1+j]+w2*P[3*i2+j])),mm=w0*inside[i0]+w1*inside[i1]+w2*inside[i2];
    const own=map.member(0,...scene.cellOf(place))?1:0,patch=scene.patchFade(mm,fadeMm),depth=own?scene.termAt(map,place,full,edges).scar:null;
    const whole=scene.termAt(map,place,mm,edges).scar,made=own?depth*patch:0;
    if(Math.abs(whole-made)>1e-9)throw Error(`the scene's term (${whole}) is not the product of its own-cell, depth and patch-fade factors (${made}) at pixel ${k}`);
    return {own,depth,patch,term:look.scar.amount*made,mm,rim:inside[i0]>0&&inside[i1]>0&&inside[i2]>0?0:1};};
}

/**
 * How far inside this tool's patch a place of the chart is, in mm: the straight distance to the nearest cell with no
 * place (or beyond the chart), the fade ramp's own measure (scar-truth-core.mjs, `rampsOf`), `limitMm` at most.
 * null on a cell with no place and beyond the chart.
 */
export function patchDepthOf(cells,limitMm){
  const {nx,ny,has}=cells,reach=Math.ceil(limitMm)+1;
  return ([x,y])=>{
    const u0=Math.round(x),v0=Math.round(y);if(u0<0||v0<0||u0>=nx||v0>=ny||!has[u0+nx*v0])return null;
    let best=limitMm;
    for(let v=v0-reach;v<=v0+reach;v++)for(let u=u0-reach;u<=u0+reach;u++){
      if(u>=0&&v>=0&&u<nx&&v<ny&&has[u+nx*v])continue;
      const d=Math.hypot(Math.max(Math.abs(x-u)-.5,0),Math.max(Math.abs(y-v)-.5,0));if(d<best)best=d;
    }
    return best;
  };
}
const DEPTHS=[[0,1,'under 1 mm'],[1,2,'1 to 2 mm'],[2,3,'2 to 3 mm'],[3,6,'3 to 6 mm'],[6,Infinity,'6 mm or more']];
/**
 * THE SCENE'S RIM AGAINST THIS TOOL'S PLACED CELLS. A diagnosis, not a verdict.
 * The scene asks the registration of each point of the mesh whether it has a place (`placedVertices`), and its rim is
 * every point of a face that has one or two placed corners (src/core/tissue-place.ts, `insideMm`): its patch-fade is
 * nought there and rises along the mesh's edges from it. This tool's patch is the cells with a place
 * (src/core/placed-cells.json), and its fade ramp rises from where they end.
 * Each rim point is carried to the chart by the scene's own frame and asked how far inside this tool's patch it lies.
 * For the rim points with a place and for those without: how many, how many on this tool's placed cells and off them,
 * those on by depth, the least and the deepest. `reasons`: why the registration gives the rim points without a place
 * that lie on this tool's placed cells no place, by its own word.
 */
export function rimOf(scene,{mesh,reg,cells,limitMm=12}){
  const P=mesh.positions,I=mesh.indices,n=P.length/3,placed=scene.placedVertices(reg,P),frame=scene.chartFrame(),rim=new Uint8Array(n),depth=patchDepthOf(cells,limitMm);
  for(let f=0;f<I.length;f+=3){const a=I[f],b=I[f+1],c=I[f+2],count=placed[a]+placed[b]+placed[c];if(count>0&&count<3){rim[a]=1;rim[b]=1;rim[c]=1;}}
  const fresh=()=>({count:0,on:0,off:0,byDepth:DEPTHS.map(()=>0),least:null,deepest:null}),kinds={placed:fresh(),unplaced:fresh()},reasons={};
  let withPlace=0;
  for(let i=0;i<n;i++){
    withPlace+=placed[i];if(!rim[i])continue;
    const p=[P[3*i],P[3*i+1],P[3*i+2]],k=placed[i]?kinds.placed:kinds.unplaced,d=depth(scene.chartPlace(frame,p));k.count++;
    if(d===null){k.off++;continue;}
    k.on++;k.byDepth[DEPTHS.findIndex(([a,b])=>d>=a&&d<b)]++;if(k.least===null||d<k.least)k.least=d;if(k.deepest===null||d>k.deepest)k.deepest=d;
    if(!placed[i]){const a=reg.fromRest(p),why=a.ok?'outside the pin\'s box':a.reason??'no reason given';reasons[why]=(reasons[why]??0)+1;}
  }
  return {vertices:n,placed:withPlace,unplaced:n-withPlace,limitMm,rim:kinds,reasons:Object.fromEntries(Object.entries(reasons).sort(([a],[b])=>a<b?-1:1))};
}
/** The lines of that count, every one headed "diagnosis, not a verdict". */
export function rimLines(r){
  const row=(what,k)=>`${HEAD}${what}: ${k.count}; on this tool's placed cells ${k.on}, off them ${k.off}`+(k.on?`; of those on, by how far inside this tool's patch: ${DEPTHS.map(([,,name],i)=>name+' '+k.byDepth[i]).join(', ')}; least ${k.least.toFixed(2)} mm, deepest ${k.deepest.toFixed(2)} mm`:'');
  const why=Object.entries(r.reasons);
  return [`${HEAD}the scene's rim against this tool's placed cells: ${r.vertices} points of the mesh, ${r.placed} with a place by the scene, ${r.unplaced} without`,
    `${HEAD}the rim is every point of a face that has one or two placed corners; how far inside is the straight distance on the chart to the nearest cell with no place, ${r.limitMm} mm at most`,
    row('rim points with a place',r.rim.placed),row('rim points without a place',r.rim.unplaced),
    ...(why.length?[`${HEAD}why the registration gives those on this tool's placed cells no place: ${why.map(([k,v])=>k+' '+v).join(', ')}`]:[])];
}
