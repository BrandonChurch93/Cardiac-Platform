// The hairline label sites, held against the product's own model.
//
// Fails when
//   - a label's number differs from the model's value at its site by more than the tolerance,
//   - a site is off the drawn surface, or off the tissue it names,
//   - the model has changed so that sites.json is no longer what the survey measures
//     (this includes the labels the model has no place for: when one gains a place, the file must say so).
//
// The sites are read from config (cases.wren.sites) once they are there; until then from sites.json here.
// Write sites.json again from the model:  ANCHOR_SITES_WRITE=1 npx vitest run tools/anchor-sites/
import {beforeAll,describe,expect,it,vi} from 'vitest';
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {Vector3} from 'three';
import {SceneCore} from '../../src/core/SceneCore';
import {makeAtlasHeart} from '../../src/world/heart';
import cfg from '../../config/showcase.json';
import {beatSignals,deformPoint} from '../../src/world/heart/beat';
import * as M from './model.mjs';
import {labels,metricAt,sitesFile,survey,toleranceFor} from './survey.mjs';

vi.mock('three',async original=>({...await original(),WebGLRenderer:class {
  info={reset(){},render:{calls:0,triangles:0},memory:{textures:0}};
  setPixelRatio(){} setClearColor(){} setSize(){} setRenderTarget(){} clear(){} render(){} dispose(){}
}}));
const file=new URL('./sites.json',import.meta.url),write=process.env.ANCHOR_SITES_WRITE==='1';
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
  throw Error(`${site.id}: the model has no value for ${site.value}. See "unplaced" in tools/anchor-sites/sites.json.`);
}

describe('hairline label sites against the conduction model and the drawn heart',()=>{
  let s,stored;
  beforeAll(async()=>{
    s=await survey(beat);
    if(write)writeFileSync(file,JSON.stringify(sitesFile(s),null,2)+'\n');
    stored=JSON.parse(readFileSync(file,'utf8'));
  },120000);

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
    // Thinnest wall: one thickness for the whole chart in the engine; the drawn main chamber wall is thicker everywhere.
    const wall=un['wall-thinnest'];
    expect(wall.engine.thicknessMm).toBeCloseTo(wall.label,9);
    expect(new Set(s.model.wall.tissue).size).toBeGreaterThan(1); // many tissues, one thickness: thickness tells no place apart
    expect(wall.drawnHeart.mainChamber.thinnestMm-wall.label).toBeGreaterThan(wall.tolerance);
    // Nearest artery: the treatment line runs over an artery of the heart file.
    const artery=un['artery-nearest'];
    expect(Math.abs(artery.modelValue-artery.label)).toBeGreaterThan(artery.tolerance);
    // Breathing nerve: nothing to measure to.
    expect(un['nerve-breathing'].nerveMeshes).toEqual([]);
  });

  it('shows every site to the default camera at every frame of one beat, with a clear line of sight, over the main chamber',()=>{
    expect(s.sites.map(x=>x.id)).toEqual(labels.filter(l=>l.tissue!==undefined).map(l=>l.id));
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
