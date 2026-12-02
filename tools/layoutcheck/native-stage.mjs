// Offline adapter for one reviewed acquisition. The digest authenticates its
// full raw brackets AND the ordered tuple-to-original bindings. No caller-
// supplied fingerprint, derived report, silhouette mask or verdict is trusted.
import {lstatSync, readFileSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {isDeepStrictEqual as same} from 'node:util';
import {sha, verifyStatic} from './readers.mjs';

const originalAudit = '5bfbabfc95b3b30eca46bdc30dece30e576e81da9b8babde9fdedba8e76ac9f8';
const demand = (ok, reason) => { if (!ok) throw Error(reason); };
function regularBytes(path, maxBytes) {
  const st = lstatSync(path);
  demand(st.isFile() && st.size > 0 && st.size <= maxBytes, 'input is not a bounded regular file');
  return readFileSync(path);
}
function rect(b) {
  return b && [b.left,b.top,b.right,b.bottom,b.width,b.height].every(Number.isFinite) &&
    b.width === b.right-b.left && b.height === b.bottom-b.top && b.width > 0 && b.height > 0;
}

// Reconstruct rather than merely trusting a collector's tupleVerified/sameBox.
export function checkBracket(g, cell, screen) {
  const {width:w, height:h} = cell;
  demand(g?.pathname === cell.path && g.query === '' && g.code === cell.screen &&
    g.atlas?.screen === cell.screen && g.atlas.case === screen.case &&
    g.atlas.section === '' && g.atlas.heartState === screen.heartState &&
    g.atlas.heartReady === 'true' && g.atlas.fixture === 'phase-1-atlas-heart' &&
    Number.isSafeInteger(Number(g.atlas.triangles)) && Number(g.atlas.triangles) > 0 &&
    g.count === 1, 'wrong route, case or loaded heart');
  demand(same(g.viewport,{width:w,height:h}) && same(g.visual,{width:w,height:h,scale:1}) &&
    g.dpr === 1 && same(g.scroll,[0,0]) && g.motionReduced === false, 'wrong viewport, DPR or initial mode');
  demand(rect(g.canvas) && rect(g.visibleCanvas) && Array.isArray(g.visibleCanvas.clipAncestors),
    'invalid canvas geometry');
  let l = Math.max(0,g.canvas.left), t = Math.max(0,g.canvas.top);
  let r = Math.min(w,g.canvas.right), b = Math.min(h,g.canvas.bottom);
  for (const clip of g.visibleCanvas.clipAncestors) {
    demand(rect(clip.rect) && typeof clip.x === 'boolean' && typeof clip.y === 'boolean', 'invalid clip ancestor');
    if (clip.x) { l = Math.max(l,clip.rect.left); r = Math.min(r,clip.rect.right); }
    if (clip.y) { t = Math.max(t,clip.rect.top); b = Math.min(b,clip.rect.bottom); }
  }
  const box = g.visibleCanvas;
  demand(same([l,t,r,b],[box.left,box.top,box.right,box.bottom]), 'visible canvas does not match clipping');
}

// DPR=1 is an input contract. Sample the full native width without scaling.
// The first row whose RGB differs anywhere ends the leading background band.
export function measureBand(rgb,w,h,box) {
  demand(rect(box) && Number.isInteger(w) && Number.isInteger(h) && w > 0 && h > 0 &&
    box.left >= 0 && box.top >= 0 && box.right <= w && box.bottom <= h &&
    rgb.length === w*h*3, 'invalid RGB raster or visible box');
  const [l,t,r,b] = [box.left,box.top,box.right,box.bottom].map(Math.round);
  demand(l < r && t < b, 'empty rounded canvas');
  const at = (x,y) => 3*(y*w+x);
  const p = at(l+Math.floor((r-l)/2),t), R = rgb[p], G = rgb[p+1], B = rgb[p+2];
  const match = k => rgb[k] === R && rgb[k+1] === G && rgb[k+2] === B;
  let y = t;
  rows: for (; y < b; y++) {
    for (let k=at(l,y), end=at(r,y); k<end; k+=3) if (!match(k)) break rows;
  }
  const leading = y-t, witnessY = t+Math.min(3,Math.max(0,leading-1));
  const exactRun = leading > 0 && (l === 0 || !match(at(l-1,witnessY))) && (r === w || !match(at(r,witnessY)));
  // A completely flat/empty view is not a tissue witness. A continuing
  // background run outside the canvas does not establish its raster edge.
  return {rasterBox:[l,t,r,b],backgroundRgb:[R,G,B],leadingRows:leading,exactRun,
    pixelUpperBoundCssPx:exactRun && y < b ? b-y+2 : null};
}

async function decodeOriginal(bytes, cell, sharp) {
  const w = cell.width, h = cell.height;
  const image = sharp(bytes,{limitInputPixels:w*h,failOn:'warning',ignoreIcc:true});
  const m = await image.metadata();
  demand(m.format === 'png' && m.width === w && m.height === h && m.channels === 3 &&
    m.depth === 'uchar' && m.bitsPerSample === 8 && !m.isPalette && !m.hasAlpha && !m.hasProfile &&
    !m.orientation && (m.pages ?? 1) === 1, 'original is not a single unscaled RGB8 PNG of the requested size');
  const {data,info} = await image.raw().toBuffer({resolveWithObject:true});
  demand(info.channels === 3 && info.width === w && info.height === h, 'decode changed raster dimensions');
  return data;
}

export function heightObservation(samples, minimum) {
  const upper = Math.min(...samples.map(s => Math.min(s.canvasUpperBoundCssPx,s.pixelUpperBoundCssPx ?? Infinity)));
  demand(Number.isFinite(upper) && upper > 0 && Number.isFinite(minimum) && minimum > 0, 'invalid height bound');
  return {clause:'visible-heart-height-share',result:upper < minimum ? 'failed' : 'inconclusive',
    measure:'one or more witnessed poses; clipped canvas and full-width native background with 2 px padding',
    upperBoundCssPx:upper,minimumCssPx:minimum};
}

export async function consumeNativeStage({audit,dist,source,tree,configBlob,configBytes,config,cells}) {
  demand(audit && audit !== '-' && basename(audit) === 'audit.json', 'native stage requires the original audit.json and sibling PNGs');
  const path = resolve(audit), root = dirname(path);
  demand(lstatSync(root).isDirectory(), 'native root is not a directory');
  const bytes = regularBytes(path,1024*1024), digest = sha(bytes);
  demand(digest === originalAudit, 'unregistered native audit digest');
  const raw = JSON.parse(bytes);
  demand(raw.rev === source && raw.tree === tree, 'source or tree mismatch; historical evidence is not transferable');
  demand(raw.configBlob === configBlob && raw.config === sha(configBytes), 'config blob or bytes mismatch');
  verifyStatic(dist,raw.dist);
  demand(raw.complete === true && Array.isArray(raw.rows), 'incomplete native acquisition');
  const stages = new Map(cells.filter(c => c.limit === 'stage' &&
    (c.clauses.some(k => k.id === 'visible-heart-height-share' && k.when === 'required') || c.screen === 'FI-4'))
    .map(c => [c.screen+'/'+c.size,c]));
  const {share,tolerance} = config.checks.heartFill;
  demand(share > tolerance && tolerance >= 0 && share+tolerance <= 1, 'invalid heart share configuration');
  const {default:sharp} = await import('sharp'); // never needed by default or historical readers
  const visits = [], observations = [], seenHashes = new Set();
  for (const row of raw.rows) {
    const key = row.code+'/'+row.size, c = stages.get(key), screen = config.screens.find(s => s.code === row.code);
    demand(c && screen, 'unexpected or repeated visit');
    stages.delete(key);
    demand(row.expectedUrl === c.path && row.http === 200 && same(row.documents,[c.path]) &&
      same(row.requestedViewport,{width:c.width,height:c.height}) && same(row.errors,[]) &&
      same(row.external,[]) && row.samples?.length === 3, 'wrong visit, viewport or sample count: '+key);
    const minimum = c.height*(share-tolerance), samples = [];
    for (const [i,s] of row.samples.entries()) {
      const name = [c.size,c.screen,i+1].join('-')+'.png';
      demand(s.name === name && same(s.pngSize,[c.width,c.height]), 'PNG name or size mismatch: '+key);
      checkBracket(s.before,c,screen); checkBracket(s.after,c,screen);
      demand(s.tupleVerified === true && s.sameBox === true && same(s.before.visibleCanvas,s.after.visibleCanvas),
        'unstable capture brackets: '+name);
      const png = regularBytes(join(root,name),16*1024*1024);
      demand(sha(png) === s.sha256, 'original PNG digest mismatch: '+name);
      const box = s.before.visibleCanvas;
      const band = measureBand(await decodeOriginal(png,c,sharp),c.width,c.height,box);
      samples.push({sample:i+1,name,sha256:s.sha256,canvasUpperBoundCssPx:box.height,...band});
      seenHashes.add(s.sha256);
    }
    const applicable = c.clauses.some(k => k.id === 'visible-heart-height-share' && k.when === 'required');
    visits.push({tuple:key,path:c.path,viewport:[c.width,c.height],dpr:1,applicable,samples});
    if (applicable) observations.push([c,heightObservation(samples,minimum)]);
  }
  demand(stages.size === 0, 'missing configured visit');
  // This is a fixed complete-set adapter. A missing or corrupt last frame
  // rejects the entire acquisition without leaking partial observations.
  for (const [c,o] of observations) c.observations.push(o);
  return {reader:'native-stage',digest,source,tree,dist:raw.dist,acceptedTuples:visits.length,excludedTuples:0,
    rejectedTuples:[],originals:visits.reduce((n,v) => n+v.samples.length,0),distinctPngDigests:seenHashes.size,visits};
}
