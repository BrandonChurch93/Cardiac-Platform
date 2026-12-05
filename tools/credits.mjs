import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
const out=resolve('dist/credits');mkdirSync(out,{recursive:true});
const names=['three','react','react-dom','scheduler','gsap','troika-three-text','troika-three-utils','troika-worker-utils','bidi-js','webgl-sdf-generator'];
const pkgNotices=[];
for(const name of names){
  const root='node_modules/'+name;
  if(!existsSync(root+'/package.json'))continue;
  const file=['LICENSE','LICENSE.md','LICENSE.txt','LICENSE.TXT','LICENSE.MD','license.md','license.txt'].find(x=>existsSync(root+'/'+x));
  const version=JSON.parse(readFileSync(root+'/package.json')).version;
  if(name==='gsap'&&!file){
    const header=readFileSync(root+'/dist/gsap.js','utf8').match(/\/\*![\s\S]*?\*\//)?.[0];
    if(!header)throw Error('Packaged GSAP proprietary notice missing');
    pkgNotices.push(name+' '+version+'\n'+header+'\nStandard “No Charge” GSAP License: https://gsap.com/standard-license/');
    continue;
  }
  if(!file)throw Error('Find full notice for '+name);
  pkgNotices.push(name+' '+version+'\n'+readFileSync(root+'/'+file,'utf8'));
}
// The product now imports the fflate decoder bundled in three/examples. Its
// own MIT notice is distinct from the main three.js licence.
const bundledDecoder='src/world/heart/FFLATE-LICENSE.txt';
if(existsSync('src/world/heart/maps.ts')){
  if(!existsSync(bundledDecoder))throw Error('Missing redistribution notice for the bundled field decoder');
  pkgNotices.push(readFileSync(bundledDecoder,'utf8'));
}
writeFileSync(out+'/notices.txt',pkgNotices.join('\n\n-----------------\n\n'));
const font='src/scenes/readability/font/OFL.txt';
if(existsSync(font))writeFileSync(out+'/font-license.txt',readFileSync(font));
writeFileSync(out+'/index.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Materials and credits | Priorbeat</title><style>:root{color-scheme:dark;font:16px/1.6 system-ui,sans-serif;background:#151411;color:#eee9df}main{max-width:660px;margin:12vh auto;padding:24px}a{color:#e4bd7c}h1{font-size:clamp(34px,6vw,54px);line-height:1.04;letter-spacing:-.05em}h2{font-size:22px;margin-top:2rem}@media (forced-colors:none){*:not(:read-write):not([readonly]),[readonly]:disabled{cursor:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='25' height='25'%3E%3Ccircle cx='12.5' cy='12.5' r='9.5' fill='none' stroke='%23fff8f2' stroke-width='1'/%3E%3Ccircle cx='12.5' cy='12.5' r='3.25' fill='%230b0a09'/%3E%3Ccircle cx='12.5' cy='12.5' r='2.5' fill='%23fff8f2'/%3E%3C/svg%3E") 12 12,auto!important}}</style><main><a href="/">Priorbeat</a><h1>Materials and credits</h1><p>A design showcase. Every patient and number is invented. Not a medical device.</p><h2>The heart study</h2><p>BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. The study adapts the source polygon geometry, retains the four chamber volumes, reconstructs the outer surface and vessel ends, and adds original materials, lighting and motion. No patient scan files were used in this showcase. No endorsement by the atlas provider is implied.</p><p><a href="https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html" rel="external">Original atlas</a> · <a href="https://creativecommons.org/licenses/by/4.0/" rel="external">CC BY 4.0 terms</a></p><h2>Type</h2><p>The interface is set in Cardiac Platform UI, a modified subset of Inter Variable 4.1. Inter is Copyright (c) 2016 The Inter Project Authors, licensed under the SIL Open Font License, Version 1.1. No endorsement by the Inter authors is implied.</p><p><a href="../fonts/OFL.txt">Font licence</a> · <a href="../fonts/NOTICE.txt">What was changed</a> · <a href="https://github.com/rsms/inter" rel="external">Original font</a></p><h2>Software</h2><p><a href="./notices.txt">Open the component notices</a>.</p></main></html>`);
console.log(`Built offline credits and ${pkgNotices.length} package notices.`);
