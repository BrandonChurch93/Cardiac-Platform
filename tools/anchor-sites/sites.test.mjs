// The hairline label sites, held against the product's own model.
//
// Fails when
//   - a label's number differs from the model's value at its site by more than the tolerance,
//   - a site is off the drawn surface, or off the tissue it names,
//   - the model has changed so that sites.json is no longer what the survey measures
//     (this includes the labels the model has no place for: when one gains a place, the file must say so).
//
// The sites are read from config (cases.wren.sites) once they are there; until then from sites.json here.
// Write sites.json and src/core/placed-cells.json again from the model:  ANCHOR_SITES_WRITE=1 npx vitest run tools/anchor-sites/
import {beforeAll,describe,expect,it,vi} from 'vitest';
import {existsSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Vector3} from 'three';
import {SceneCore} from '../../src/core/SceneCore';
import {makeAtlasHeart} from '../../src/world/heart';
import cfg from '../../config/showcase.json';
import {beatSignals,deformPoint} from '../../src/world/heart/visitor-beat';
import * as M from './model.mjs';
import {labels,metricAt,oldPlacedCells,placedCellsFile,placedCellsUrl,sitesFile,survey,toleranceFor} from './survey.mjs';

vi.mock('three',async original=>({...await original(),WebGLRenderer:class {
  info={reset(){},render:{calls:0,triangles:0},memory:{textures:0}};
  setPixelRatio(){} setClearColor(){} setSize(){} setRenderTarget(){} clear(){} render(){} dispose(){}
}}));
const file=new URL('./sites.json',import.meta.url),cellsFile=placedCellsUrl,write=process.env.ANCHOR_SITES_WRITE==='1';
// The product's own beat (src/world/heart/atlas-scene.ts, pointAtTime) at the resting rate and reference strength.
const beat=(p,seconds)=>deformPoint(new Vector3(...p),cfg.heart.beat,beatSignals(seconds,cfg.heart.beat)).toArray();

/** A site is on the surface when it is within this of it. The sites are written to 0.0001 mm, and a
 * thousandth of a millimetre is under a hundredth of a pixel at 1920x1080 (5.6 px to the millimetre). */
const onSurfaceMm=.001;

/** Same shape, same words, numbers equal to nine places: the file against a fresh survey. */
function differences(a,b,at='',out=[]){
  if(typeof a==='number'&&typeof b==='number'){if(Math.abs(a-b)>1e-9)out.push(`${at}: file ${a}, model ${b}`);}
  else if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))differences(a[k],b[k],at?`${at}.${k}`:k,out);}
  else if(a!==b)out.push(`${at}: file ${JSON.stringify(a)}, model ${JSON.stringify(b)}`);
  return out;
}

/** The model's value for a label at a site. A label with no rule here has no model value to stand on. */
function modelValue(model,site){
  if(site.value.startsWith('cases.wren.speeds.')){
    const [u,v]=site.chart,through=[...Array(model.nz)].map((_,layer)=>model.tissueAt(u,v,layer));
    expect(new Set(through).size,`${site.id}: the wall is one tissue through its depth at the site`).toBe(1);
    return model.speedAt(u,v); // mm/ms, the same number as m/s
  }
  if(site.value==='cases.wren.wall.thinnest'){
    // A recorded number. The engine has one thickness for the whole chart; the site is in the scar, so every layer there is dead.
    const [u,v]=site.chart;
    for(let layer=0;layer<model.nz;layer++)expect(model.tissueAt(u,v,layer),`${site.id}: dead through the wall at the site`).toBe(0);
    return model.engineWallThicknessMm;
  }
  throw Error(`${site.id}: the model has no value for ${site.value}. See "unplaced" in tools/anchor-sites/sites.json.`);
}

describe('hairline label sites against the conduction model and the drawn heart',()=>{
  let s,stored,cells;
  beforeAll(async()=>{
    s=await survey(beat);
    if(write){writeFileSync(file,JSON.stringify(sitesFile(s),null,2)+'\n');writeFileSync(cellsFile,JSON.stringify(placedCellsFile(s),null,2)+'\n');}
    stored=JSON.parse(readFileSync(file,'utf8'));cells=JSON.parse(readFileSync(cellsFile,'utf8'));
  },240000);

  it('gives every label a number equal to the model\'s value at its site, on the surface',()=>{
    const fromConfig=cfg.cases.wren.sites,sites=fromConfig??stored.config['cases.wren.sites'];
    expect(sites.mesh).toBe(M.pin.mesh);expect(sites.glbSha256).toBe(s.model.atlas.sha);
    expect(sites.list.length).toBeGreaterThan(0);
    expect(new Set(sites.list.map(x=>x.id)).size,'site ids are unique').toBe(sites.list.length);
    for(const site of sites.list){
      const metric=metricAt(site.value);
      expect(typeof metric?.value,`${site.id}: ${site.value} is a number in config`).toBe('number');
      const value=modelValue(s.model,site),tolerance=toleranceFor(metric);
      expect(Math.abs(metric.value-value),`${site.id}: label ${metric.value} ${metric.unit}, model ${value}`).toBeLessThanOrEqual(tolerance);

      // On the surface: a real triangle of the outside mesh, weights inside it, and the stated point on it.
      expect(Math.min(...site.bary)).toBeGreaterThanOrEqual(0);
      expect(site.bary.reduce((a,b)=>a+b,0)).toBeCloseTo(1,9);
      const anchor=s.model.reg.fromFace(site.face,site.bary);
      expect(anchor.ok,`${site.id}: ${anchor.reason??''}`).toBe(true);
      expect(M.dist(s.ext.at(site.face,site.bary),site.restMm),`${site.id}: restMm is the point face and bary give`).toBeLessThanOrEqual(onSurfaceMm);
      expect(s.ext.nearest(site.restMm).distance,`${site.id}: distance from the outside surface`).toBeLessThanOrEqual(onSurfaceMm);
      expect(M.dot(s.ext.faceNormal(site.face),site.normal),`${site.id}: normal`).toBeGreaterThan(.9999);

      // On the tissue it names: the chart cell lands on this point, and the same tissue surrounds it.
      const landed=s.model.reg.toSurface(site.chart);
      expect(landed.ok).toBe(true);
      expect(M.dist(landed.rest,site.restMm),`${site.id}: the chart cell lands on the site`).toBeLessThanOrEqual(onSurfaceMm);
      const [u,v]=site.chart,code=s.model.tissueAt(u,v),r=site.holdsWithinMm??0;
      for(let dv=-r;dv<=r;dv++)for(let du=-r;du<=r;du++){
        expect(s.model.tissueAt(u+du,v+dv),`${site.id}: tissue at chart ${u+du},${v+dv}`).toBe(code);
        expect(s.model.reg.toSurface([u+du,v+dv]).ok,`${site.id}: chart ${u+du},${v+dv} is on the heart`).toBe(true);
      }
    }
  });

  it('keeps sites.json equal to what the model measures today',()=>{
    expect(differences(stored,JSON.parse(JSON.stringify(sitesFile(s))))).toEqual([]);
  });

  it('places a label or says why not, and the reason still holds',()=>{
    const placed=s.sites.map(x=>x.id),un=s.unplaced;
    expect([...placed,...Object.keys(un)].sort()).toEqual(labels.map(l=>l.id).sort());
    // Thinnest wall: placed by rule in the scar. The number is recorded, not measured: the engine has one
    // thickness for the whole chart, and the drawn main chamber wall is thicker everywhere.
    const wall=s.measured['wall-thinnest'];
    expect(wall.engine.thicknessMm).toBeCloseTo(wall.label,9);
    expect(new Set(s.model.wall.tissue).size).toBeGreaterThan(1); // many tissues, one thickness: thickness tells no place apart
    expect(wall.drawnHeart.mainChamber.thinnestMm-wall.label).toBeGreaterThan(wall.tolerance);
    // Nearest artery: the treatment line runs over an artery of the heart file.
    const artery=un['artery-nearest'];
    expect(Math.abs(artery.modelValue-artery.label)).toBeGreaterThan(artery.tolerance);
    // Breathing nerve: nothing to measure to.
    expect(un['nerve-breathing'].nerveMeshes).toEqual([]);
  });

  it('publishes, for every cell, whether it has a place and which chamber it lies over',()=>{
    const {model}=s,[nx,ny]=cells.dimensions;
    expect([nx,ny]).toEqual([model.nx,model.ny]);expect(cells.glbSha256).toBe(model.atlas.sha);expect(cells.rows.length).toBe(ny);
    // The file against the model, cell by cell: a place is the registration's own answer; the chamber is the nearer shell, worked out here.
    const shell=name=>M.surface(model.atlas.meshes.find(x=>x.name===name&&x.layer==='cavity'),4),lv=shell('LV'),rv=shell('RV'),count={'.':0,M:0,R:0};
    let nearest=Infinity;
    for(let v=0;v<ny;v++){
      expect(cells.rows[v].length).toBe(nx);
      for(let u=0;u<nx;u++){
        const h=model.reg.toSurface([u,v]),letter=cells.rows[v][u];count[letter]++;
        if(!h.ok){expect(letter,`chart ${u},${v}`).toBe('.');continue;}
        const a=lv.nearest(h.rest).distance,b=rv.nearest(h.rest).distance;nearest=Math.min(nearest,Math.abs(a-b));
        expect(letter,`chart ${u},${v}: main shell ${a} mm, right shell ${b} mm`).toBe(a<b?'M':'R');
      }
    }
    // The counts, pinned: 3,035 cells have a place, 2,494 over the main chamber and 541 over the right.
    expect(count).toEqual({'.':2085,M:2494,R:541});
    expect(cells.count).toEqual({noPlace:2085,overTheMainChamber:2494,overTheRightChamber:541,placed:3035});
    // No cell stands on the line between the two: the nearest call is not a rounding matter.
    console.log(`placed cells: the closest call between the two shells is ${nearest.toFixed(4)} mm`);
    expect(nearest).toBeGreaterThan(1e-6);
  });

  it('keeps the placed cells in the product tree, one file, equal to what the tool writes',()=>{
    // A product input stands where the product's pins look; the product may not import from tools/**.
    const here=fileURLToPath(new URL('.',import.meta.url)),name='placed-cells'+'.json';
    expect(relative(resolve(here,'../..'),fileURLToPath(cellsFile)).split(sep).join('/')).toBe('src/core/'+name);
    // The file, byte for byte, is what the tool writes from the model today.
    expect(readFileSync(cellsFile,'utf8')).toBe(JSON.stringify(placedCellsFile(s),null,2)+'\n');
    // One source: no copy in this folder, and no file of this folder reads one here.
    const folder=readdirSync(here,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(e=>{
      const path=resolve(e.parentPath??e.path,e.name);
      return {name:relative(here,path).split(sep).join('/'),text:/\.(mjs|ts|js|json|md)$/.test(e.name)?readFileSync(path,'utf8'):''};});
    expect(folder.length).toBeGreaterThan(10);expect(folder.some(f=>f.name==='survey.mjs'&&f.text.length>1000)).toBe(true);
    expect(oldPlacedCells(folder)).toEqual({copies:[],readers:[]});
  });

  it('would see a copy of the placed cells in this folder, or a reader of one (made-up lists, no file made)',()=>{
    const name='placed-cells'+'.json',clean=[{name:'survey.mjs',text:"import a from '../../src/core/"+name+"';\n// the old "+name+" is gone"},{name:'sites.json',text:'{}'}];
    expect(oldPlacedCells(clean)).toEqual({copies:[],readers:[]});
    // A copy, at the top of the folder or deeper in it.
    expect(oldPlacedCells([...clean,{name,text:'{}'}])).toEqual({copies:[name],readers:[]});
    expect(oldPlacedCells([...clean,{name:'kept/'+name,text:''}]).copies).toEqual(['kept/'+name]);
    // A reader: an import, a URL, a path from the repository's top; in single or double quotes.
    const reads=text=>oldPlacedCells([{name:'x.mjs',text:'// first line\n'+text}]).readers;
    expect(reads("import placed from './"+name+"';")).toEqual(['x.mjs:2']);
    expect(reads('const u=new URL("./'+name+'",import.meta.url);')).toEqual(['x.mjs:2']);
    expect(reads("readFileSync('tools/anchor-sites/"+name+"')")).toEqual(['x.mjs:2']);
    // The new path is not a reader of the old one.
    expect(reads("import placed from '../../src/core/"+name+"';")).toEqual([]);
  });

  it('puts the thinnest wall in the scar by the rule: dead, over the main chamber, in sight, farthest from the scar\'s bounds',()=>{
    const {model}=s,site=s.sites.find(x=>x.id==='wall-thinnest'),[su,sv]=site.chart,m=s.measured['wall-thinnest'],{nx,ny}=model;
    expect(site.chart).toEqual([27,41]);
    // Worked out here again, apart from model.mjs, from the published cells: a scar cell is dead and over the main chamber.
    const scar=(u,v)=>u>=0&&v>=0&&u<nx&&v<ny&&model.tissueAt(u,v)===0&&cells.rows[v][u]==='M';
    const depth=(u,v)=>{let d=Math.min(u+1,v+1,nx-u,ny-v);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)if(!scar(x,y))d=Math.min(d,Math.hypot(x-u,y-v));return d;};
    const sight=new Map(s.scarSight.map(c=>[c.u+nx*c.v,c])),seen=(u,v)=>{const c=sight.get(u+nx*v);return c.clear[0]&&c.leastCos[0]>=.3;};
    expect(scar(su,sv)).toBe(true);expect(seen(su,sv)).toBe(true);
    const mine=depth(su,sv);expect(mine).toBeCloseTo(4,9);expect(m.place.distanceMm).toBeCloseTo(mine,4);
    let all=0,inSight=0,pu=0,pv=0,pn=0;const tied=[];
    for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
      if(model.tissueAt(u,v)===0&&cells.rows[v][u]!=='.'){pn++;pu+=u;pv+=v;}
      if(!scar(u,v))continue;all++;
      if(!seen(u,v))continue;inSight++;
      const d=depth(u,v);
      expect(d,`scar cell ${u},${v} in sight lies ${d} mm from the bounds; the site lies ${mine}`).toBeLessThanOrEqual(mine+1e-9);
      if(Math.abs(d-mine)<=1e-9)tied.push([u,v]);
    }
    pu/=pn;pv/=pn;
    // 1,533 dead cells lie over the main chamber today.
    expect(all).toBe(1533);expect(all).toBe(m.place.deadCellsOverTheMainChamber);expect(inSight).toBe(m.place.ofTheseInSightAndFacing);expect(tied.length).toBe(m.place.tiedCells);
    for(const [u,v] of tied)expect(Math.hypot(su-pu,sv-pv),`tie ${u},${v}`).toBeLessThanOrEqual(Math.hypot(u-pu,v-pv)+1e-9);
    // In sight at every frame, with a least cosine of 0.3 or more, at each of the seven turns of the product's camera.
    const t=m.productCameraTurns;
    expect(t.azimuthDeg).toEqual([0,8,16,24,32,40,48]);
    console.log(`wall-thinnest: least facing cosine at the product camera's turns ${t.azimuthDeg.map((a,i)=>a+': '+t.leastFacingCos[i]).join(', ')}`);
    for(let i=0;i<7;i++){expect(t.inSightAtEveryFrame[i],`turn ${t.azimuthDeg[i]}`).toBe(true);expect(t.leastFacingCos[i],`turn ${t.azimuthDeg[i]}`).toBeGreaterThanOrEqual(.3);}
    // The quick sight test against the plain one (surface().blocked, every triangle), at the first stand: the same answers for every site.
    for(const x of s.sites){const f=s.measured[x.id].frames,q=s.measured[x.id].productCameraTurns;
      expect(q.inSightAtEveryFrame[0],x.id).toBe(f.facesCameraAtEveryFrame&&f.clearLineOfSightFrames===f.count);expect(q.leastFacingCos[0],x.id).toBeCloseTo(f.leastFacingCos,4);}
  });

  it('shows every site to the default camera at every frame of one beat, with a clear line of sight, over the main chamber',()=>{
    expect(s.sites.map(x=>x.id)).toEqual(labels.filter(l=>l.tissue!==undefined||l.rule).map(l=>l.id));
    for(const x of s.sites){
      const m=s.measured[x.id],f=m.frames;
      console.log(`${x.id}: least facing cosine over ${f.count} frames ${f.leastFacingCos}; clear line of sight at ${f.clearLineOfSightFrames} of ${f.count}`);
      expect(f.count).toBe(Math.round(60/cfg.heart.beat.restBpm*cfg.film.fps));
      expect(f.facesCameraAtEveryFrame,`${x.id}: faces the default camera at every frame (least cosine ${f.leastFacingCos})`).toBe(true);
      expect(f.clearLineOfSightFrames,`${x.id}: clear line of sight at every frame`).toBe(f.count);
      // Nearer the main pumping chamber's shell than the right chamber's: the label speaks of the main chamber's wall.
      expect(m.nearestChamberMm.LV,`${x.id}: over the main chamber (LV ${m.nearestChamberMm.LV} mm, RV ${m.nearestChamberMm.RV} mm)`).toBeLessThan(m.nearestChamberMm.RV);
    }
  });

  it('stands the survey camera where the product scene stands its own',()=>{
    // The real scene and heart, with only the graphics device replaced (as tools/portfolio-path.test.ts does).
    const core=new SceneCore({},makeAtlasHeart),cam=M.defaultCamera();
    expect(core.azimuth).toBe(0);expect(core.camera.fov).toBe(cam.fovDeg);
    expect(M.dist(core.camera.position.toArray(),cam.position)).toBeLessThan(1e-9);
    for(const boxes of Object.values(s.view.canvas))for(const [,,w,h] of Object.values(boxes)){
      core.size(Math.round(w),Math.round(h),'visitor');
      const organ=[];core.scene.traverse(o=>{if(o.name===M.pin.mesh)organ.push(o);});
      expect(organ.length).toBe(1);organ[0].updateWorldMatrix(true,false);
      const e=organ[0].matrixWorld.elements,scale=M.organScale(Math.round(w)/Math.round(h));
      // No turn and no shift between the heart's own millimetres and the scene: only the one scale.
      expect([...e].map(x=>+x.toFixed(9))).toEqual([scale,0,0,0,0,scale,0,0,0,0,scale,0,0,0,0,1].map(x=>+x.toFixed(9)));
    }
  });
});
