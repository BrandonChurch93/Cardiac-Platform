// node preview-host/build.mjs OUTPUT-FOLDER
// The preview build: the ordinary build's steps and the repo's own vite.config.ts, with the additions of this
// folder, written to a folder outside the checkout. It changes no file of the checkout and does not touch dist.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,mkdtempSync,readdirSync,readFileSync,renameSync,rmdirSync,statSync,symlinkSync,unlinkSync,writeFileSync} from 'node:fs';
import {dirname,join,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'vite';
import {rewrites,rewriteSource,inlineRewrite,addressReads,addressWords,mayReadAddress} from './rewrites.mjs';
import {servedNames,servedPath,refused} from './served.mjs';

const here=dirname(fileURLToPath(import.meta.url)),repo=resolve(here,'..');
assert(process.argv[2],'Give the output folder: node preview-host/build.mjs OUTPUT-FOLDER');
const out=resolve(process.argv[2]);
assert.equal(process.cwd(),repo,'Run from the top of the checkout');
assert(out!==repo&&!out.startsWith(repo+sep),'The output folder must be outside the checkout');
assert(!existsSync(out)||readdirSync(out).length===0,'The output folder must be new or empty: '+out);
mkdirSync(out,{recursive:true});
const run=(cwd,...args)=>{
  const r=spawnSync(process.execPath,args,{cwd,stdio:'inherit'});
  assert.equal(r.status,0,'node '+args.join(' ')+' exited '+r.status);
};

// 1. The ordinary build's first step, as it is.
run(repo,'tools/validate.mjs');

// 2. The bundler, with the repo's own config and one plugin more.
const applied=new Map(rewrites.map(r=>[r,0]));
const checked=new Set(),addressFound=[],addressNamed=[];
const readAddress=(file,code)=>{if(checked.has(file))return;checked.add(file);const r=addressReads(file,code);addressFound.push(...r.found);addressNamed.push(...r.named);};
await build({root:repo,build:{outDir:out,emptyOutDir:false},plugins:[{name:'preview-host-rewrites',enforce:'pre',apply:'build',
  transform(code,id){
    const path=id.split('?')[0];if(!path.startsWith(repo+sep))return null;
    const file=relative(repo,path).split(sep).join('/');
    const script=/\.(?:[cm]?[jt]sx?)$/.test(file)&&!file.split('/').includes('node_modules');
    if(!rewrites.some(r=>r.file===file)){if(script)readAddress(file,code);return null;}
    const result=rewriteSource(file,code);
    for(const r of result.done)applied.set(r,applied.get(r)+1);
    if(script)readAddress(file,result.code);
    return {code:result.code,map:null};
  }}]});
for(const [r,n] of applied)assert.equal(n,1,'The rewrite of '+r.file+' was applied '+n+' times, not once: '+r.find);
// 2b. The address check: no source file of the checkout that went through the bundler reads the address, but a named line.
for(const n of mayReadAddress)if(!checked.has(n.file))addressFound.push({file:n.file,line:null,word:null,text:'the file is on the named list and did not go through the bundler: take its name off the list'});
assert.equal(addressFound.length,0,'preview-host: '+addressFound.length+' reading'+(addressFound.length===1?'':'s')+' of the address outside the table and the named list ('+addressWords.join(', ')+'):\n'
  +addressFound.map(f=>'  '+f.file+(f.line?':'+f.line:'')+(f.word?' reads '+f.word:'')+' | '+f.text).join('\n')+'\nName the line in preview-host/rewrites.mjs (a rewrite, or the named list with its reason), or mend the source.');

// 3. The ordinary build's last two steps, as they are. Both write to "dist" under the folder they run in, so
// they run in a folder of links to the checkout whose "dist" is the output folder.
const stage=mkdtempSync(join(dirname(out),'.preview-host-stage-')),links=[];
try{
  for(const name of readdirSync(repo)){
    if(name==='dist'||name==='.git')continue;
    symlinkSync(join(repo,name),join(stage,name));links.push(name);
  }
  symlinkSync(out,join(stage,'dist'));links.push('dist');
  run(stage,join(repo,'tools/credits.mjs'));
  run(stage,join(repo,'tools/route-files.mjs'),'--emit');
}finally{
  for(const name of links)unlinkSync(join(stage,name));
  rmdirSync(stage);
}

// 4. A folder the address does not serve is moved to the name it is served under. The product goes on speaking
// its own address; the shim alone knows the served one.
const moved=[];
(function walk(dir){for(const name of readdirSync(dir).sort()){
  const p=join(dir,name);if(!statSync(p).isDirectory())continue;
  if(Object.hasOwn(servedNames,name)){
    const to=join(dir,servedNames[name]);assert(!existsSync(to),'The served name is already taken: '+to);
    renameSync(p,to);moved.push(relative(out,p).split(sep).join('/'));walk(to);
  }else{assert(!Object.values(servedNames).includes(name),'A folder of the output already has a served name: '+p);walk(p);}
}})(out);

// 5. Every page: the shim first, the inline script's one read of the address, and no address from "/".
const shim=readFileSync(join(here,'shim.js'),'utf8');
assert.equal(shim.split('__PREVIEW_HOST_ROOT__').length-1,1);assert.equal(shim.split('__PREVIEW_HOST_NAMES__').length-1,1);assert(!/<\/script/i.test(shim));
const names=JSON.stringify(servedNames);assert(!/['\\<]/.test(names));
const files=[];(function walk(dir){for(const name of readdirSync(dir).sort()){const p=join(dir,name);if(statSync(p).isDirectory())walk(p);else files.push(p);}})(out);
for(const f of files)assert(!refused(relative(out,f).split(sep).join('/')),'A file is left under a folder the address does not serve: '+f);
const pages=files.filter(f=>f.endsWith('.html'));let links31=0,inline=0;
for(const page of pages){
  const up=relative(dirname(page),out),root=up?up.split(sep).join('/')+'/':'./';
  let html=readFileSync(page,'utf8');
  html=html.replace(/\b(href|src|action)="\/(?!\/)([^"]*)"/g,(_,name,rest)=>{
    const cut=rest.search(/[?#]/),path=cut<0?rest:rest.slice(0,cut),tail=cut<0?'':rest.slice(cut);
    const file=servedPath(path===''||path.endsWith('/')?path+'index.html':path);
    assert(existsSync(join(out,file)),page+': '+name+'="/'+rest+'" names no file of the output');
    links31++;return name+'="'+root+file+tail+'"';
  });
  const n=html.split(inlineRewrite.find).length-1,route=page===join(out,'index.html')||html.includes('<meta name="priorbeat-route"');
  assert.equal(n,route?1:0,page+': the inline script reads the address '+n+' times');
  if(n){html=html.replace(inlineRewrite.find,()=>inlineRewrite.put);inline++;}
  assert(!html.includes('location.pathname'),page+': the address is still read from location.pathname');
  const charset=html.match(/<meta charset="utf-8">/gi)??[];
  assert.equal(charset.length,1,page+': one <meta charset="utf-8"> is needed to place the shim');
  html=html.replace(charset[0],()=>charset[0]+'<script data-preview-host>'+shim.replace('__PREVIEW_HOST_ROOT__',root).replace('__PREVIEW_HOST_NAMES__',()=>names)+'</script>');
  assert(!/\b(?:href|src|action)="\/(?!\/)/.test(html),page+': an address from "/" is left');
  writeFileSync(page,html);
}
const bytes=files.reduce((n,f)=>n+statSync(f).size,0);
console.log('preview-host: '+files.length+' files, '+bytes+' bytes, in '+out+'. '+pages.length+' pages carry the shim; '+links31+' addresses from "/" rewritten; '
  +inline+' inline scripts rewritten; '+rewrites.length+' product lines read differently, each found once. '
  +'Address check: '+checked.size+' source files of the checkout went through the bundler; outside the table '+addressNamed.length+' line'+(addressNamed.length===1?'':'s')+' read'+(addressNamed.length===1?'s':'')
  +' the address, named ('+addressNamed.map(n=>n.file).join(', ')+'); unnamed 0. '
  +moved.length+' folders moved to the name they are served under'+(moved.length?' ('+moved.map(m=>m+' -> '+servedPath(m+'/').slice(0,-1)).join(', ')+')':'')+'.');
