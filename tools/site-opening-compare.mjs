// Offline comparison only. Never opens a browser, inserts a frame, or infers a light heart.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';
import {readSiteTrace} from './first-download.mjs';
import {staticFingerprint} from './static-fingerprint.mjs';
import {joinSitePresentation,readPresentationTrace} from './site-presentation.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');

export function raster(rgba){
  assert(rgba.length>=4&&rgba.length%4===0);
  const [r,g,b]=rgba;let uniform=true,opaque=true;
  for(let i=0;i<rgba.length;i+=4){
    if(rgba[i]!==r||rgba[i+1]!==g||rgba[i+2]!==b)uniform=false;
    if(rgba[i+3]!==255)opaque=false;
  }
  return {rgbaSHA256:hash(rgba),opaque,solidRGB:opaque&&uniform?[r,g,b]:null};
}

async function trace(traceFile,dist,config,presentationFile){
  const network=readSiteTrace(traceFile,dist,staticFingerprint(dist),config);
  const r=JSON.parse(readFileSync(traceFile)),names=new Set(),frames=[];
  assert(Number.isFinite(r.dpr)&&r.dpr>0);
  for(const f of r.frames){
    assert(!names.has(f.file),'Duplicate frame filename');names.add(f.file);
    const {info,data}=await sharp(resolve(dirname(traceFile),f.file),{failOn:'error'})
      .toColourspace('srgb').ensureAlpha().raw({depth:'uchar'}).toBuffer({resolveWithObject:true});
    assert.deepEqual([info.width,info.height,info.channels],[...r.viewport,4]);
    const transfer=network.frameTransfers[frames.length];assert.equal(f.file,transfer.file);
    frames.push({file:f.file,pngSHA256:f.sha256,ms:f.metadata.timestamp*1000-r.document.timeOrigin,
      transfer,...raster(data)});
  }
  const presentation=presentationFile?joinSitePresentation(r,readPresentationTrace(presentationFile)):null;
  return {subject:network.subject,dist:r.dist,viewport:r.viewport,dpr:r.dpr,marks:network.marks,frames,presentation};
}

export function classify(frame,detailed){
  if(frame.ms<0)return 'Before the site navigation; not an opening frame';
  if(!frame.opaque)return 'Translucent output; visible composition unknown';
  if(frame.solidRGB)return 'Uniform image; no visible line or heart';
  if(frame.rgbaSHA256===detailed.rgbaSHA256)return 'Pixel match to the identified detailed reference';
  return 'Different visible pixels; inspect original, stage unknown';
}

export function blankChecks(frames,presentation){
  const ownership=new Map(presentation?.frames.map(f=>[f.file,f.owner]));
  const solids=frames.filter(f=>f.ms>=0&&f.solidRGB);
  return {
    noBlank:solids.length?'FAIL: a uniform image was captured during navigation (irrespective of owner)':'Not cleared: sample gaps can hide a blank',
    siteBlank:solids.some(f=>ownership.get(f.file)==='site')?'FAIL: a proven site-owned frame is uniform':
      solids.some(f=>ownership.get(f.file)!=='pre-site')?'Unknown: a uniform sample lacks surface attribution':
      'Not cleared: no sampled site-owned blank identified; samples do not cover every display'
  };
}

export async function compare(refFile,refDist,detailName,subjectFile,subjectDist,config,proof={}){
  const reference=await trace(refFile,refDist,config,proof.reference),subject=await trace(subjectFile,subjectDist,config,proof.subject);
  assert.deepEqual(subject.viewport,reference.viewport,'Mismatched viewport');
  assert.equal(subject.dpr,reference.dpr,'Mismatched device pixel ratio');
  const detailed=reference.frames.find(f=>f.file===detailName);
  assert(detailed?.ms>=0&&detailed.opaque&&!detailed.solidRGB,'Identify a genuine opaque nonuniform reference frame');
  const sequences=[reference,subject].map(v=>({
    source:v.subject,dist:v.dist,viewport:v.viewport,dpr:v.dpr,networkMarks:v.marks,
    sequence:v.frames.map(f=>({...f,observation:classify(f,detailed)})),
    ...blankChecks(v.frames,v.presentation),presentation:v.presentation,
    lightHeart:'Not decided by pixel difference or timing. Inspect original frames.',
    openingOrder:'Not scored here. Text and a level line may appear alone; inspect presented pictures for the line drawing, one beat, and the beat revealing the heart.',
    firstExactDetailedMs:v.frames.find(f=>f.ms>=0&&f.opaque&&f.rgbaSHA256===detailed.rgbaSHA256)?.ms??null
  }));
  return {identifiedReference:{source:reference.subject,file:detailed.file,pngSHA256:detailed.pngSHA256},sequences};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const args=process.argv.slice(2),proof={};
  for(const opt of args.splice(5)){
    const m=/^--(subject|reference)-trace=(.+)$/.exec(opt);
    assert(m&&!proof[m[1]],'Expected at most one --subject-trace=PATH and --reference-trace=PATH');
    proof[m[1]]=m[2];
  }
  assert.equal(args.length,5,'Usage: node tools/site-opening-compare.mjs REF_NATIVE REF_DIST DETAILED_REF_PNG CANDIDATE_NATIVE CANDIDATE_DIST [--subject-trace=TRACE.json.gz] [--reference-trace=TRACE.json.gz]');
  const config=JSON.parse(readFileSync(new URL('../config/showcase.json',import.meta.url)));
  const result=await compare(...args,config,proof);
  console.log(JSON.stringify(result,null,2));
  // This command also audits the whole navigation wait. Nonzero for a captured blank
  // must not be reported as a site-owned blank without checking the separate siteBlank result.
  if(result.sequences[1].noBlank.startsWith('FAIL:'))process.exitCode=1;
}
