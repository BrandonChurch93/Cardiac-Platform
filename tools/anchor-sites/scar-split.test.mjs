// The split diagnosis of the scar's step (scar-split.mjs): what each factor of the scene's own term is, band by band.
// Pure pieces on made-up data; the scene's own code is on the scene's branch and is asked for only by the run.
import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {rampsOf,strengthField} from './scar-truth-core.mjs';
import {SCENE_FILES,VESSEL,loadSceneTerm,patchDepthOf,rimLines,rimOf,sceneFactorsOf,sceneFilesIn,splitLines,splitOf,vesselField,vesselLeftOf,vesselPinOf} from './scar-split.mjs';

const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
// Eight pixels, each its own triangle corner: pixel k shows triangle k at its first corner.
const made=n=>({face:Int32Array.from({length:n},(_,k)=>k),b1:new Float32Array(n),b2:new Float32Array(n)});

describe('the split diagnosis',()=>{
  it('averages every factor band by band, in every part and in all together',()=>{
    const raster=made(8),carry=k=>({ok:true,cell:[k,0],uv:[k,0]}),cells={isOwn:u=>u!==7};
    // Strength by pixel: 0.1, 0.1, 0.3, 0.6, 0.6, 1, 1; pixel 7 is not the layer's own.
    const s=[.1,.1,.3,.6,.6,1,1,1],strength=uv=>s[uv[0]];
    const valuesOf=k=>({a:k,b:k===1?null:2*k}),classOf=k=>k%2?'odd':'even';
    const r=splitOf(raster,carry,cells,strength,{classOf,valuesOf});
    expect(r.own).toBe(7);expect(r.names).toEqual(['a','b']);
    expect(r.all.map(b=>[b.name,b.pixels])).toEqual([['0 to 0.25',2],['0.25 to 0.5',1],['0.5 to 0.75',2],['0.75 to 1',0],['full (1)',2]]);
    expect(r.all[0].means).toEqual({a:.5,b:0});     // pixels 0 and 1; b has no value on pixel 1
    expect(r.all[2].means).toEqual({a:3.5,b:7});expect(r.all[3].means).toEqual({a:null,b:null});expect(r.all[4].means).toEqual({a:5.5,b:11});
    expect(r.classes.map(c=>[c.name,c.pixels])).toEqual([['even',4],['odd',3]]);
    expect(r.classes[1].bands[0]).toEqual({name:'0 to 0.25',pixels:1,means:{a:1,b:null}});
    expect(r.classes[0].bands[4].means).toEqual({a:6,b:12});
    // Pixels under a box of the page are left out, as in the verdict.
    expect(splitOf(raster,carry,cells,strength,{classOf,valuesOf,under:k=>k===0?1:0}).own).toBe(6);
  });

  it('gives this tool\'s two straight ramps apart, and their product is the strength',()=>{
    // A chart of 20 by 15: the layer's own cells are the eighth row; every cell has a place but those of the first column.
    const nx=20,ny=15,cells={nx,ny,own:Uint8Array.from({length:nx*ny},(_,i)=>Math.floor(i/nx)===7?1:0),has:Uint8Array.from({length:nx*ny},(_,i)=>i%nx?1:0)};
    const ramps=rampsOf(cells,{edgeMm:1.5,fadeMm:6}),strength=strengthField(cells,{edgeMm:1.5,fadeMm:6});
    // At x = 3.5 in the middle of the row: the own edge is 0.5 away; the first column ends at 0.5, 3 away.
    expect(ramps([3.5,7])).toEqual({edge:.5/1.5,fade:.5});expect(strength([3.5,7])).toBeCloseTo(.5/1.5*.5,12);
    expect(ramps([9,7.25]).fade).toBe(1);expect(ramps([9,7.25]).edge).toBeCloseTo(.25/1.5,12);
    // Off the layer's own cells there are no ramps, and the strength is nought.
    expect(ramps([3.5,5])).toBe(null);expect(strength([3.5,5])).toBe(0);
    // With no fade given the fade ramp is 1.
    expect(rampsOf(cells,{edgeMm:1.5})([3.5,7])).toEqual({edge:.5/1.5,fade:1});
  });

  it('prints every line headed as no verdict, and names what is left out',()=>{
    const raster=made(4),carry=k=>({ok:true,cell:[k,0],uv:[k,0]}),cells={isOwn:()=>true};
    const r=splitOf(raster,carry,cells,()=>1,{classOf:()=>'one',valuesOf:k=>({term:.5,step:10+k})});
    const out=splitLines(r,{layer:'Scar',words:{term:'the term',step:'step measured'},digits:{step:2},notes:['the film is not read']});
    for(const l of out)expect(l.startsWith('diagnosis, not a verdict: ')).toBe(true);
    expect(out[0]).toBe('diagnosis, not a verdict: the split of the Scar layer\'s step, 4 own pixels; each figure is the mean over the band\'s pixels');
    expect(out[1]).toBe('diagnosis, not a verdict: the film is not read');
    expect(out).toContain('diagnosis, not a verdict: part "one", strength full (1): 4 own pixels; the term 0.500; step measured 11.50');
    expect(out).toContain('diagnosis, not a verdict: every part together, strength 0 to 0.25: 0 own pixels');
    expect(out.at(-1)).toBe('diagnosis, not a verdict: no cut is moved by these figures and no verdict is taken from them');
    expect(out.length).toBe(2+5+5+1);
    // A figure named in `counts` is printed as a count of pixels: its mean times the band's pixels.
    const c=splitOf(raster,carry,cells,()=>1,{classOf:()=>'one',valuesOf:k=>({marked:k<3?1:0})});
    expect(splitLines(c,{layer:'Scar',words:{marked:'pixels marked'},counts:['marked']})).toContain('diagnosis, not a verdict: part "one", strength full (1): 4 own pixels; pixels marked 3');
  });

  it('reads what the vessel picture leaves of the muscle at a pixel, by the program\'s own lines',()=>{
    // One triangle; the pixel at its first corner, which lies straight along +x from the picture's centre: the chart's (0.5, 0.5).
    const raster=made(1),c=VESSEL.centre;
    const mesh={indices:Uint32Array.of(0,1,2),positions:Float32Array.of(c[0]+10,c[1],c[2], 0,0,0, 0,0,0),region:Uint8Array.of(0,0,0,0, 0,0,0,0, 0,0,0,0)};
    // A picture of 2 by 2, the same in every cell: red 255, green 51, blue 102.
    const field={w:2,h:2,a:Uint8Array.from({length:16},(_,i)=>[255,51,102,0][i%4])};
    expect(vesselLeftOf(raster,mesh,field)(0)).toBeCloseTo((1-.14*.4)*(1-.53*1)*(1-.62*.2),9);
    // Region y fades the vessels out: at 0.42 (half way from .12 to .72) by half; at 1 they are gone and all is left.
    const half=Uint8Array.of(0,Math.round(.42*255),0,0, 0,0,0,0, 0,0,0,0),f=1-ss(.12,.72,Math.round(.42*255)/255);
    expect(vesselLeftOf(raster,{...mesh,region:half},field)(0)).toBeCloseTo((1-.14*.4*f)*(1-.53*f)*(1-.62*.2*f),9);
    expect(vesselLeftOf(raster,{...mesh,region:Uint8Array.of(0,255,0,0, 0,0,0,0, 0,0,0,0)},field)(0)).toBe(1);
    // Between cells the picture is read smoothed, and it wraps: 4 across, 1 down, red 0, 255, 0, 0. Straight along +x is u = 0.5,
    // the line between the second and third cells: half of 255 and half of 0.
    const line={w:4,h:1,a:Uint8Array.of(0,0,0,0, 255,0,0,0, 0,0,0,0, 0,0,0,0)};
    expect(vesselLeftOf(raster,mesh,line)(0)).toBeCloseTo(1-.53*.5,9);
    // Off the heart there is nothing to read.
    expect(vesselLeftOf({face:Int32Array.of(-1),b1:new Float32Array(1),b2:new Float32Array(1)},mesh,field)(0)).toBe(null);
  });

  it('holds the vessel picture\'s lines of the heart\'s program, and fails when they change',()=>{
    const program=readFileSync(new URL('../../src/world/heart/tissue.ts',import.meta.url),'utf8');
    expect(vesselPinOf(program)).toEqual({centre:VESSEL.centre,fade:VESSEL.fade,b:VESSEL.b,r:VESSEL.r,g:VESSEL.g});
    expect(VESSEL).toEqual({centre:[0,-13,0],fade:[.12,.72],b:.14,r:.53,g:.62});
    // Bitten on made-up text: one number changed, a line gone.
    expect(vesselPinOf(program.replace('vessel.r*.53','vessel.r*.60')).r).toBe(.6);
    expect(()=>vesselPinOf(program.replace('vec3 wall=normalize(p-vec3(0.,-13.,0.));','vec3 wall=normalize(p);'))).toThrow(/found 0 times/);
    expect(()=>vesselPinOf(program.replace('atan(wall.z,wall.x)','atan(wall.x,wall.z)'))).toThrow(/found 0 times/);
  });

  it('reads the tree\'s own vessel picture: its two sizes, and four bytes a cell',()=>{
    const f=vesselField(new URL('../..',import.meta.url).pathname);
    expect([f.w,f.h,f.a.length]).toEqual([1536,768,4*1536*768]);
  });

  it('measures how far inside this tool\'s patch a place is, as the fade ramp does',()=>{
    const nx=20,ny=15,cells={nx,ny,own:new Uint8Array(nx*ny).fill(1),has:Uint8Array.from({length:nx*ny},(_,i)=>i%nx?1:0)};
    const depth=patchDepthOf(cells,12);
    expect(depth([3.5,7])).toBe(3);expect(rampsOf(cells,{edgeMm:1.5,fadeMm:6})([3.5,7]).fade).toBe(3/6);
    expect(depth([10,7])).toBe(7.5);        // the chart's own edge, above and below: the cell beyond begins 7.5 away
    expect(depth([0,7])).toBe(null);expect(depth([25,7])).toBe(null);   // on a cell with no place; beyond the chart
    expect(patchDepthOf(cells,5)([10,7])).toBe(5);
  });

  it('counts the scene\'s rim against this tool\'s placed cells',()=>{
    // A chart of 20 by 20, every cell with a place. Nine points; two have no place by the scene: the third and the seventh.
    const nx=20,cells={nx,ny:20,has:new Uint8Array(400).fill(1)};
    const at=[[10,10],[11,10],[10,11],[3,10],[2.25,10],[3,11],[30,30],[19,10],[19,11]],placed=Uint8Array.of(1,1,0,1,1,1,0,1,1);
    const mesh={positions:Float32Array.from(at.flatMap(([x,y])=>[x,y,0])),indices:Uint32Array.of(0,1,2, 3,4,5, 7,8,6)};
    const scene={placedVertices:()=>placed,chartFrame:()=>'frame',chartPlace:(f,rest)=>[rest[0],rest[1]],cellOf:p=>[Math.floor(p[0]+.5),Math.floor(p[1]+.5)]};
    const reg={fromRest:p=>p[0]===10&&p[1]===11?{ok:false,reason:'different-face'}:{ok:true}};
    const r=rimOf(scene,{mesh,reg,cells,limitMm:12});
    expect([r.vertices,r.placed,r.unplaced]).toEqual([9,7,2]);
    // The rim: every point of a face that has one or two placed corners. The second face is whole and is no rim.
    expect(r.rim.placed).toEqual({count:4,on:4,off:0,byDepth:[2,0,0,0,2],least:.5,deepest:9.5});
    expect(r.rim.unplaced).toEqual({count:2,on:1,off:1,byDepth:[0,0,0,0,1],least:8.5,deepest:8.5});
    expect(r.reasons).toEqual({'different-face':1});
    const out=rimLines(r);for(const l of out)expect(l.startsWith('diagnosis, not a verdict: ')).toBe(true);
    expect(out[0]).toBe('diagnosis, not a verdict: the scene\'s rim against this tool\'s placed cells: 9 points of the mesh, 7 with a place by the scene, 2 without');
    expect(out).toContain('diagnosis, not a verdict: rim points without a place: 2; on this tool\'s placed cells 1, off them 1; of those on, by how far inside this tool\'s patch: under 1 mm 0, 1 to 2 mm 0, 2 to 3 mm 0, 3 to 6 mm 0, 6 mm or more 1; least 8.50 mm, deepest 8.50 mm');
    expect(out).toContain('diagnosis, not a verdict: why the registration gives those on this tool\'s placed cells no place: different-face 1');
    // A rim with no point on the placed cells has no least and no deepest.
    const none=rimOf(scene,{mesh,reg,cells:{...cells,has:new Uint8Array(400)},limitMm:12});
    expect(none.rim.placed).toEqual({count:4,on:0,off:4,byDepth:[0,0,0,0,0],least:null,deepest:null});
  });

  it('says which of the scene\'s files a tree lacks, and loads nothing then',async()=>{
    expect(SCENE_FILES).toEqual(['src/core/tissue-term.ts','src/core/tissue-place.ts','src/core/tissue-wall.ts','src/core/tissue-chart.ts']);
    expect(sceneFilesIn('/made-up',p=>!p.endsWith('tissue-wall.ts'))).toEqual({missing:['src/core/tissue-wall.ts']});
    expect(sceneFilesIn('/made-up',()=>true)).toEqual({missing:[]});
    let built=0;
    expect(await loadSceneTerm('/made-up',{exists:()=>false,build:()=>{built++;}})).toBe(null);expect(built).toBe(0);
  });

  it('takes the scene\'s factors from the scene\'s own functions and holds their product to the scene\'s own term',()=>{
    // A made-up scene: the chart is x and y at rest; a map whose own cells are x >= 2, depth x - 1.5; inside is given on the points.
    const calls=[];
    const scene={
      chartFrame:()=>'frame',chartPlace:(frame,rest)=>{expect(frame).toBe('frame');return [rest[0],rest[1]];},cellOf:p=>[Math.floor(p[0]+.5),Math.floor(p[1]+.5)],
      caseMap:name=>{calls.push(name);return {member:(f,u)=>f===0&&u>=2};},
      placedVertices:()=>'placed',insideMm:(pos,ind,placed,reach)=>{expect(placed).toBe('placed');expect(reach).toBe(6);return Float32Array.of(0,3,6,6);},
      patchFade:(mm,fade)=>fade>0?ss(0,fade,mm):mm>0?1:0,
      termAt:(map,place,inside,e)=>({scar:inside>0&&map.member(0,Math.floor(place[0]+.5))?ss(0,e.scarMm,place[0]-1.5)*scene.patchFade(inside,e.patchFadeMm):0}),
    };
    const raster=made(4),mesh={indices:Uint32Array.of(0,0,0, 1,1,1, 2,2,2, 3,3,3),positions:Float32Array.of(5,0,0, 2,0,0, 2.25,0,0, 9,0,0)};
    const look={scar:{amount:.7,edgeMm:1.5},channels:{edgeMm:1},patchFadeMm:6};
    const at=sceneFactorsOf(scene,{raster,mesh,reg:{},caseId:'c-1',look});
    expect(calls).toEqual(['c-1']);
    expect(at(0)).toEqual({own:1,depth:1,patch:0,term:0,mm:0,rim:1});                       // inside is nought: on the rim, nothing is drawn
    const one=at(1);expect(one.own).toBe(1);expect(one.depth).toBeCloseTo(ss(0,1.5,.5),9);expect(one.patch).toBeCloseTo(.5,9);expect(one.term).toBeCloseTo(.7*ss(0,1.5,.5)*.5,9);
    expect(at(2).patch).toBe(1);expect(at(2).term).toBeCloseTo(.7*ss(0,1.5,.75),9);
    expect(at(3)).toEqual({own:1,depth:1,patch:1,term:.7,mm:6,rim:0});expect([at(1).mm,at(1).rim]).toEqual([3,0]);
    // A scene whose term is not the product of its factors is not split by this tool: it throws.
    const odd={...scene,termAt:(m,p,inside,e)=>({scar:scene.termAt(m,p,inside,e).scar*(inside<e.patchFadeMm?.9:1)})};
    expect(()=>sceneFactorsOf(odd,{raster,mesh,reg:{},caseId:'c-1',look})(1)).toThrow(/not the product/);
    // No map for the case: said, not guessed.
    expect(()=>sceneFactorsOf({...scene,caseMap:()=>null},{raster,mesh,reg:{},caseId:'c-1',look})).toThrow(/no map/);
  });
});
