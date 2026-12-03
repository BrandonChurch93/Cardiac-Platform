// CPU-only replay of one WebGL-on and one WebGL-disabled ordinary browser sitting.
// The private collector sources are authenticated as data, never executed.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync as read,readdirSync as ls,statSync,realpathSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';import {pathToFileURL} from 'node:url';
import {staticFingerprint} from './static-fingerprint.mjs';
const dist='f6bdd7aaec473265e1e5080822cf360e52bfc20cd5e1d846ce554594878db3e8';
const productPin='3cfaebd6152eb6ca86e9bc46c5a6e6d857cba702',lineage='66ee60a6591c287b9278ca79c9d6d7c40e0c97b1';
const productManifest='ead575f5c5904c9d4a0e21a66b40b1aad35a460d0eb7ad755d061303d11843a7',sourceManifest='8afac9ed9c0c9cb2c105c1176afc572a3b7e781490bd1989d5c1c859fa95156b';
const locks={standard:'baa2d06439f4f89421a4f7cdb05b9e9122dff705f519a4691626f3c6aa49849c',disabled:'09c1b8a5041aea404d2d6a95c200210f7a94a092ac286001255df3d3e6597313'};
const sha=b=>createHash('sha256').update(b).digest('hex'),eq=assert.deepEqual;
const git=(repo,...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8'}).trim();
function bytes(root,p){
 assert(p&&!p.split('/').some(s=>['','.','..'].includes(s)),'Invalid evidence path');const real=realpathSync(join(root,p));
 assert.equal(relative(root,real),p,'Redirected original: '+p);assert(statSync(real).isFile());return read(real);
}
function inventory(b){const m=new Map();for(const line of b.toString().trimEnd().split('\n')){
 const [,h,p]=/^([0-9a-f]{64})  (.+)$/.exec(line)??[];assert(h&&p&&!m.has(p),'Invalid manifest');m.set(p,h);
}return m;}
function verified(root,file,expected){const b=bytes(root,file);assert.equal(sha(b),expected,'Original SHA-256 mismatch: '+file);return b;}
const dir='/app/cases/',environ={width:390,height:844,dpr:1,touch:1,reduced:true};
function sitting(root,kind,cases){
 const disabled=kind==='disabled',im=inventory(verified(root,'ORIGINALS.sha256',locks[kind])),files=new Map();
 for(const [p,h] of im)files.set(p,verified(root,p,h));
 eq([im.get('PRODUCT.sha256'),im.get('SOURCE.sha256')],[productManifest,sourceManifest]);eq(files.get('exit-code.txt').toString().trim(),'0');eq(ls(join(root,'downloads')),[]);
 const j=p=>JSON.parse(files.get('evidence/'+p)),id=j('identity.json'),rb=j('readback.json'),raw=j(disabled?'unavailable.json':'audit.json');
 const trace=files.get('evidence/trace.ndjson').toString().trim().split('\n').map(l=>JSON.parse(l));
 const snapshots=trace.filter(x=>x.data?.env),requests=trace.filter(x=>x.type==='request'),routes=trace.filter(x=>x.type==='route').map(x=>x.data);
 const one=k=>{const a=trace.filter(x=>x.type===k);eq(a.length,1,'Missing/duplicate '+k);return a[0].data;};
 const url=p=>id.origin+p;
 eq([id.version,id.disabled,rb.kind,rb.dist,raw.bundle,rb.traceSha256],['156.0.8078.48',disabled,kind,dist,dist,im.get('evidence/trace.ndjson')]);
 assert.match(id.origin,/^http:\/\/127\.0\.0\.1:\d+$/);assert(id.pid>0&&id.paths.profile&&id.argv.includes('--user-data-dir='+id.paths.profile));
 eq(id.argv.includes('--disable-webgl'),disabled);eq(id.argv.includes('--disable-webgl2'),disabled);if(!disabled)assert(id.argv.includes('--use-angle=swiftshader'));
 assert(!trace.some(x=>['pageerror','violation','download'].includes(x.type)));eq(requests.length,10);eq(rb.requests,requests.length);
 const pm=inventory(files.get('PRODUCT.sha256'));for(const {data:q} of requests){const u=new URL(q.url);eq([u.origin,u.search,u.hash,q.method],[id.origin,'','','GET']);
   assert(['document','script','stylesheet'].includes(q.resourceType));const p=u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname;assert(pm.has('dist'+p),'Unbound local payload');}
 const native=rb.native;eq(native.length,disabled?3:5);eq(ls(join(root,'evidence')).filter(p=>p.endsWith('.png')).sort(),native.map(p=>p.name).sort());
 for(const p of native){const b=files.get('evidence/'+p.name);eq([sha(b),b.length,b.subarray(0,8).toString('hex'),b.readUInt32BE(16),b.readUInt32BE(20)],[p.sha256,p.bytes,'89504e470d0a1a0a',...p.size]);eq(p.size,p.name==='actual-shared-atlas.png'?[192,192]:[390,844]);}
 let last=[];for(const {data:s} of snapshots){eq(s.env,environ);eq(new URL(s.url).origin,id.origin);eq(s.events.slice(0,last.length),last,'Event history not continuous');last=s.events;
   eq(s.canvasCount,disabled?0:1);eq(s.encoder,disabled?[]:[[192,192]]);
   if(s.png){const p=native.find(p=>p.name===s.png.file);eq([s.png.sha256,s.png.bytes],[p.sha256,p.bytes]);}}
 const directory=(d)=>{eq([d.url,d.heading,d.screen],[url(dir),'Cases','IN-2']);eq(d.roleMatchedLinks.map(a=>a.href),cases.map(c=>url(c.path)));
   for(const [i,c] of cases.entries())assert(d.roleMatchedLinks[i].text.includes(c.patient)&&d.ariaSnapshot.includes(c.patient));
   if(disabled){eq(d.images,[]);eq(d.unavailableSlots,Array.from({length:8},()=>({text:'Atlas',descendants:['SPAN']})));
    assert(d.body.includes(raw.key)&&d.stage===raw.stage);}
   else{eq(d.unavailableSlots,[]);eq(d.images.length,8);eq(new Set(d.images.map(i=>i.url)).size,1);for(const i of d.images){eq([i.w,i.h],[192,192]);assert(i.url.startsWith('blob:'+id.origin+'/'));}}
 };
 const head=(s,h)=>{eq([s.focus.tag,s.focus.name,s.focus.href],['H1',h,null]);const e=s.events.at(-1);eq([e.kind,e.trusted,e.target,e.name,e.url],['focusin',true,'H1',h,s.url]);};
 function leg(c,d,b,from){
   const at=s=>trace.findIndex(e=>e.data===s),di=at(d),bi=at(b);
   assert(at(from)<di&&di<bi);eq(trace.slice(at(from)+1,di).filter(e=>e.type==='route').map(e=>e.data),[d.url]);
   eq(trace.slice(di+1,bi).filter(e=>e.type==='route').map(e=>e.data),[b.url]);
   eq([d.url,d.screen],[url(c.path),c.opensOn]);assert(d.body.includes(c.patient)&&d.ariaSnapshot.includes(c.patient));head(d,d.heading);directory(b);head(b,'Cases');
   const delta=d.events.slice(from.events.length),click=delta.filter(e=>e.kind==='click'&&e.target==='A'&&e.href===c.path);
   eq(click.length,1);eq([click[0].trusted,click[0].url],[true,url(dir)]);assert(click[0].name.includes(c.patient));
   eq(b.events.slice(d.events.length).map(e=>[e.kind,e.target,e.url]),[['focusin','H1',url(dir)]]);
   return delta;
 }
 const primary=cases[1];eq(primary.opensOn,'HO-3');
 if(disabled){
   eq(raw.errors,[]);eq([raw.webgl2,raw.slots,raw.images,raw.links,raw.viewport],[false,8,0,8,[390,844]]);
   assert(raw.key.includes('unavailable')&&raw.stage.includes('demo screens remain available'));
   const order=[primary,cases[0],...cases.slice(2)];eq(routes,[url(dir),...order.flatMap(c=>[url(c.path),url(dir)])]);eq(raw.routes.length,8);
   let from=one('unavailable-directory');directory(from);
   for(const [i,c] of order.entries()){
     const d=one('fallback-destination-'+c.id),b=one('fallback-back-'+c.id),delta=leg(c,d,b,from);
     eq(delta.map(e=>e.kind),['pointerdown','touchstart','pointerup','touchend','focusin','click','focusin']);
     assert(delta.every(e=>e.trusted));eq(delta[5].pointer,'touch');eq([raw.routes[i].id,raw.routes[i].url,raw.routes[i].heading,raw.routes[i].patientVisible],[c.id,d.url,d.heading,true]);from=b;
   }
   directory(one('fallback-completion'));eq(rb.observed.nativeWebGL2,false);eq(rb.observed.encoderCalls,[]);eq(rb.observed.routes,raw.routes);
   eq(trace.filter(e=>e.type==='live-webgl2-objects').length,0);
 }else{
   eq([raw.complete,raw.rows.length,raw.errors,raw.external],[true,1,[],[]]);const row=raw.rows[0];eq(row.routes.length,8);
   eq(routes,[url(dir),url(cases[0].path),url(dir),...cases.flatMap(c=>[url(c.path),url(dir)])]);directory(one('ready-directory'));
   const heap=trace.filter(e=>e.type==='live-webgl2-objects').map(e=>e.data);eq(heap,[[{onStage:true,w:358,h:117}],[{onStage:true,w:358,h:117}]]);
   eq([row.liveAtEntry,row.liveAtReturn],heap);eq(row.audit.blobs,[[192,192]]);eq(row.audit.encodeOrigins,[{url:url(dir),stage:true,w:192,h:192}]);
   eq(row.raster.sha,im.get('evidence/actual-shared-atlas.png'));eq(row.image,im.get('evidence/390-directory.png'));eq([row.source.sameURLs,row.source.sizes],[1,[192,192]]);
   const focus=one('physical-tab-focus');directory(focus);eq([focus.focus.tag,focus.focus.href,focus.focus.visible],['A',primary.path,true]);assert(focus.focus.name.includes(primary.patient));
   const focusEvents=focus.events.slice(one('card-back-0').events.length);const tab=focusEvents.at(-2),a=focusEvents.at(-1);
   eq([tab.kind,tab.key,tab.trusted,a.kind,a.trusted,a.target,a.href],['keydown','Tab',true,'focusin',true,'A',primary.path]);
   for(const [i,c] of cases.entries()){
     const d=one('card-destination-'+i),b=one('card-back-'+i),prior=i===1?focus:i===0?one('native-swipe'):one('card-back-'+(i-1));
     const delta=leg(c,d,b,prior);eq([row.routes[i].id,row.routes[i].code,row.routes[i].href,row.routes[i].expected,row.routes[i].heading],[c.id,c.opensOn,d.url,c.path,d.heading]);
     if(i===1){eq(delta.map(e=>[e.kind,e.trusted,e.target]),[['keydown',true,'A'],['click',true,'A'],['focusin',true,'H1']]);eq([delta[0].key,delta[0].href],['Enter',c.path]);eq([d.heading,b.focus.visible],['Export',true]);}
   }
   eq(rb.observed.keyboard.focusOnReturn,one('card-back-1').focus);eq(rb.observed.sharedRaster,row.raster.sha);
 }
 return {profile:id.paths.profile,pid:id.pid,origin:id.origin,trace:rb.traceSha256};
}
export function replayCurrentGallery(repo='.',root){
 repo=realpathSync(repo);root=realpathSync(resolve(repo,root??process.env.CARDIAC_CURRENT_GALLERY_ROOT??'out/work/ordinary-current-gallery'));
 const h=realpathSync(join(root,'harness')),s=realpathSync(join(root,'standard')),d=realpathSync(join(root,'disabled'));eq(new Set([h,s,d]).size,3);
 // Check that an enrolled packet exists before deciding which build it can
 // speak for. A generic summary in empty folders is not a historical packet.
 const sm=inventory(verified(h,'SOURCE.sha256',sourceManifest));
 assert.equal(git(repo,'merge-base',lineage,'HEAD'),lineage,'Wrong product lineage');
 const inputs=['config','src','package.json','package-lock.json','index.html','vite.config.ts','tools/route-files.mjs','tools/credits.mjs','tools/static-fingerprint.mjs'];
 eq(git(repo,'diff','--name-only',productPin,'--',...inputs),'','Product drift');eq(git(repo,'ls-files','--others','--exclude-standard','--',...inputs),'','Untracked product inputs');
 eq(staticFingerprint(join(repo,'dist')),dist,'Wrong gallery distribution');
 for(const [p,v] of sm)verified(h,p,v);
 const pm=inventory(verified(h,'PRODUCT.sha256',productManifest));for(const [p,v] of pm)verified(repo,p,v);
 const cfg=JSON.parse(bytes(repo,'config/showcase.json')),cases=cfg.cases.list.filter(c=>c.group==='upcoming').map(c=>({...c,path:cfg.routes.app+cfg.screens.find(s=>s.code===c.opensOn).pattern.replace('{case}',c.slug)}));eq(cases.length,8);
 const standard=sitting(s,'standard',cases),disabled=sitting(d,'disabled',cases);
 for(const k of ['profile','pid','origin','trace'])assert.notEqual(standard[k],disabled[k],'Duplicate/spliced sitting');
 return {status:'VERIFIED',dist,viewport:[390,844],motion:'reduce',enabled:{routes:8,keyboardDestination:'HO-3',backFocus:'Cases H1, not opener',sampledLiveContexts:[1,1],sharedPNG:[192,192],observedCanvasBlobEncodes:1},
  disabled:{nativeWebGL2:false,routeBackPairs:8,directorySlots:8,accessibleLinks:8,atlasImages:0,observedCanvasBlobEncodes:0},originalPNGs:8,
  limits:'Two phone-sized Chromium sittings only. Seven viewport screenshots plus one actual atlas PNG. Native getContext truth test, not a serialized context. URL-to-local-payload binding, not wire bytes. No opener-focus restoration, UI fidelity, all-device, lifetime context count or non-canvas encoder claim. Other protected journeys, manual requirements and macro approval remain separate.'};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){assert(process.argv.length===4,'PRODUCT PACKET_PARENT');console.log(JSON.stringify(replayCurrentGallery(process.argv[2],process.argv[3])));}
