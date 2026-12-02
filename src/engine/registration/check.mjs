import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import config from '../../../config/showcase.json' with {type:'json'};
import wall from '../wall.json' with {type:'json'};
import {fixturePaths,pacingSites} from '../index.mjs';
import {readPinnedExterior} from './read-atlas.mjs';
import {registerExterior,registrationPin} from './surface.mjs';

export async function inspectRegistration(includeMask=false){
  const mesh=readPinnedExterior(),reg=await registerExterior(mesh);
  const [nx,ny]=wall.size,counts={},example={},mask=new Uint8Array(nx*ny),rows=[];
  let maxChartRoundTripMm=0,maxRestRoundTripMm=0,maxTriangleErrorMm=0;
  for(let y=0;y<ny;y++){
    const spans=[];let start=null;
    for(let x=0;x<nx;x++){
      const a=reg.toSurface([x,y]),key=a.ok?'accepted':a.reason;
      counts[key]=(counts[key]??0)+1;example[key]??=[x,y];
      if(a.ok){
        mask[y*nx+x]=1;if(start===null)start=x;
        const inverse=reg.fromRest(a.rest),fromTriangle=reg.fromFace(a.faceIndex,a.bary);
        assert.ok(inverse.ok&&fromTriangle.ok);
        maxChartRoundTripMm=Math.max(maxChartRoundTripMm,Math.hypot(inverse.uv[0]-x,inverse.uv[1]-y));
        maxRestRoundTripMm=Math.max(maxRestRoundTripMm,Math.hypot(...a.rest.map((v,k)=>v-inverse.rest[k])));
        // Independently interpolate pristine GLB POSITION data in index order.
        const faceVertices=Array.from(mesh.indices.subarray(a.faceIndex*3,a.faceIndex*3+3));
        const check=[0,1,2].map(k=>faceVertices.reduce((t,v,j)=>t+a.bary[j]*mesh.positions[3*v+k],0));
        maxTriangleErrorMm=Math.max(maxTriangleErrorMm,Math.hypot(...check.map((v,k)=>v-a.rest[k])));
        assert.equal(a.faceIndex,fromTriangle.faceIndex);
      }
      if(start!==null&&(!a.ok||x===nx-1)){spans.push([start,a.ok?x:x-1]);start=null;}
    }
    rows.push(spans);
  }
  assert.ok(maxChartRoundTripMm<1e-6&&maxRestRoundTripMm<1e-6&&maxTriangleErrorMm<1e-6);
  assert.ok(counts.accepted>0&&counts.accepted<nx*ny);
  const fixtures=Object.fromEntries(['v1','v2'].map(key=>{
    const lines=fixturePaths(key).map(line=>reg.measureStroke(line));
    const complete=lines.every(l=>l.complete),chartMm=lines.reduce((t,l)=>t+l.chartMm,0);
    const surfaceMm=complete?lines.reduce((t,l)=>t+l.surfaceMm,0):null;
    return [key,{complete,chartMm,surfaceMm,deltaMm:complete?surfaceMm-chartMm:null,
      withinCaseLengthTolerance:complete&&Math.abs(surfaceMm-chartMm)<=config.checks.measureToleranceMm,lines}];
  }));
  const sites=pacingSites().map(s=>({id:s.id,hit:reg.toSurface([s.u,s.v])}));
  return {pin:registrationPin,vertices:mesh.positions.length/3,triangles:mesh.indices.length/3,frame:reg.frame,
    validated:'Integer cell centres only; fractional hits must still resolve. These are geometric, not clinical or live-view checks.',
    chartCentres:nx*ny,counts,example,maskSha256:createHash('sha256').update(mask).digest('hex'),
    ...(includeMask?{acceptedInclusiveURangesByV:rows}:{}),
    pacingSitesMapped:sites.filter(s=>s.hit.ok).map(s=>s.id),
    pacingSitesRejected:sites.filter(s=>!s.hit.ok).map(s=>({id:s.id,reason:s.hit.reason})),
    maxChartRoundTripMm,maxRestRoundTripMm,maxTriangleErrorMm,
    caseLengthToleranceMm:config.checks.measureToleranceMm,fixtures};
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{const args=process.argv.slice(2);if(args.length&&!(args.length===1&&args[0]==='--mask'))throw Error('Use check.mjs [--mask]');
    console.log(JSON.stringify(await inspectRegistration(args.length>0),null,2));}
  catch(e){console.error(e.message);process.exitCode=1;}
}
