// Build-time only. Produces one private file outside the repository. No server.
import {build} from 'vite';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,mkdir,writeFile,realpath} from 'node:fs/promises';
import {dirname,relative,resolve,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'../..');
const [stillArg,outputArg]=process.argv.slice(2);
if(!stillArg||!outputArg||!outputArg.toLowerCase().endsWith('.html'))
  throw Error('Usage: node src/probe/build-offline.mjs /private/review.png /private/Cardiac-Platform-Device-Check.html');
const output=resolve(outputArg);
await mkdir(dirname(output),{recursive:true});
const outputDir=await realpath(dirname(output));
const within=relative(await realpath(root),outputDir);
if(!isAbsolute(within)&&!within.startsWith('..'+sep)&&within!=='..') throw Error('Choose a private output directory outside this repository.');
const git=(...args)=>execFileSync('git',['-C',root,...args],{encoding:'utf8'}).trim();
const pin=git('rev-parse','HEAD');
const inputs=['src/core','src/world/heart','src/probe','config/showcase.json','package-lock.json','package.json'];
if(git('status','--porcelain','--',...inputs)) throw Error('Commit the source inputs before stamping the offline probe.');
const image=await readFile(resolve(stillArg));
if(!image.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))) throw Error('Expected the supplied computed PNG still.');
const three=JSON.parse(await readFile(resolve(root,'node_modules/three/package.json'),'utf8'));
const notice='three.js '+three.version+'\n'+await readFile(resolve(root,'node_modules/three/LICENSE'),'utf8');
const built=await build({root,configFile:false,publicDir:false,logLevel:'warn',define:{
  __PROBE_STILL__:JSON.stringify('data:image/png;base64,'+image.toString('base64')),
  __PROBE_PIN__:JSON.stringify(pin),__THREE_NOTICE__:JSON.stringify(notice)
},build:{write:false,target:'es2022',sourcemap:false,minify:true,modulePreload:false,cssCodeSplit:false,reportCompressedSize:false,
  lib:{entry:resolve(root,'src/probe/offline-entry.ts'),name:'CardiacPlatformDeviceCheck',formats:['iife'],fileName:'probe'},
  rolldownOptions:{output:{inlineDynamicImports:true}}}});
const outputs=(Array.isArray(built)?built:[built]).flatMap(b=>b.output);
const scripts=outputs.filter(f=>f.type==='chunk');
const styles=outputs.filter(f=>f.type==='asset'&&f.fileName.endsWith('.css'));
if(scripts.length!==1||styles.length!==1||outputs.length!==2||scripts[0].imports.length||scripts[0].dynamicImports.length)
  throw Error('The offline bundle must contain exactly one self-contained IIFE and one stylesheet.');
const js=scripts[0].code.replace(/<\/script/gi,'<\\/script');
const css=String(styles[0].source)+'\nhtml,body{margin:0;background:#151411;color:#f3eee6}'+
  '.cp-probe p.cp-probe-offline-explainer{margin-top:10px;font-size:.81rem}.cp-probe-offline-license{white-space:pre-wrap;overflow-wrap:anywhere;font:12px/1.5 ui-monospace,monospace;color:#c0b9ae}';
if(/<\/style/i.test(css)||/@import\s|url\(\s*["']?(?!data:)/i.test(css)) throw Error('Unexpected non-inline CSS asset.');
const sha=(v,encoding='hex')=>createHash('sha256').update(v).digest(encoding);
const csp=["default-src 'none'", "script-src 'sha256-"+sha(js,'base64')+"'", "style-src 'sha256-"+sha(css,'base64')+"'",
  "img-src data:","connect-src 'none'","form-action 'none'","frame-src 'none'","object-src 'none'","base-uri 'none'",
  "worker-src 'none'","media-src 'none'","font-src 'none'"].join('; ');
const html='<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+csp+'">'+
  '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">'+
  '<meta name="color-scheme" content="dark"><link rel="icon" href="data:,"><title>Cardiac Platform | Offline device check</title>'+
  '<style>'+css+'</style></head><body><main id="probe-root"><noscript>This offline check needs JavaScript and WebGL 2. No results were generated.</noscript></main>'+
  '<script>'+js+'</script></body></html>\n';
await writeFile(output,html,{encoding:'utf8',flag:'wx'});
console.log(JSON.stringify({name:'Cardiac Platform offline device check',pin,output,bytes:Buffer.byteLength(html),sha256:sha(html),stillSha256:sha(image),scriptChunks:1,externalDependencies:0},null,2));
