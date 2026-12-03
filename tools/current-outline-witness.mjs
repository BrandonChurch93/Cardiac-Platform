// CPU-only UI-015 replay. The collection harness is evidence, never imported or run.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,readdirSync,realpathSync} from 'node:fs';
import {join,resolve,relative} from 'node:path';
import {pathToFileURL} from 'node:url';
import {inflateSync} from 'node:zlib';
import {staticFingerprint} from './static-fingerprint.mjs';
const dist='f6bdd7aaec473265e1e5080822cf360e52bfc20cd5e1d846ce554594878db3e8';
const src='baa07e1bf01e2ad12f9d3f3d59270f10661c0c11b07df279275a69de82945d19',product='b19abfdd594b8b4ca520a9d8e05e860673df2f04c8237201424cbdff7b553e7e';
const locks={small:'7597f914a18f79dd23d90fdc3395a25502befa1e7041c24fb8d7db9e24a88851',wide:'1c63a68ac2680839c23b17d19e0faf0b34b9c5b3ee39146d1a8f987aa0a7bb58',disabled:'ff475c5be2a4e8f09d31e7e09a4d0a0bb830592a55afe3dfb249309b098d2a60'};
const hash=b=>createHash('sha256').update(b).digest('hex'),eq=assert.deepStrictEqual;
function checked(root,path){assert(path&&!path.split('/').some(s=>['','.','..'].includes(s)));const p=join(root,path);assert.equal(relative(root,realpathSync(p)),path,'Redirected evidence: '+path);return p;}
function bytes(root,p,h,original=false){const f=checked(root,p),s=lstatSync(f);assert(s.isFile()&&(!original||s.nlink===1),'Expected independent regular file: '+p);const b=readFileSync(f);assert.equal(hash(b),h,'SHA-256 mismatch: '+p);return b;}
function inventory(b){const m=new Map();for(const line of b.toString().trimEnd().split('\n')){const [,h,p]=/^([0-9a-f]{64})  (.+)$/.exec(line)??[];assert(h&&p&&!m.has(p));m.set(p,h);}return m;}
function tree(root){const walk=p=>readdirSync(join(root,p),{withFileTypes:true}).flatMap(e=>{const f=join(p,e.name);assert(!e.isSymbolicLink(),'Redirected evidence: '+f);return e.isDirectory()?walk(f):[f];});return walk('').sort();}
const git=(repo,...args)=>execFileSync('git',['-C',repo,...args],{encoding:'utf8'}).trim();
// Decode only the registered noninterlaced native RGB/RGBA 8-bit PNG forms;
// SHA-256 binds all chunks and CRC bytes before entry. Never resize or recolor.
function decode(b,w,h,channels){
 eq([b.subarray(0,8).toString('hex'),b.toString('ascii',12,16),b.readUInt32BE(16),b.readUInt32BE(20),...b.subarray(24,29)],['89504e470d0a1a0a','IHDR',w,h,8,channels===3?2:6,0,0,0]);
 let pos=8;const blocks=[];while(pos<b.length){const size=b.readUInt32BE(pos),name=b.toString('ascii',pos+4,pos+8);assert(pos+12+size<=b.length);if(name==='IDAT')blocks.push(b.subarray(pos+8,pos+8+size));pos+=size+12;if(name==='IEND')break;}
 eq(pos,b.length);const stride=w*channels,n=(stride+1)*h,rows=inflateSync(Buffer.concat(blocks),{maxOutputLength:n});eq(rows.length,n);
 const out=Buffer.alloc(stride*h);for(let y=0;y<h;y++){const f=rows[y*(stride+1)];assert(f<=4);for(let x=0;x<stride;x++){
   const i=y*stride+x,a=x>=channels?out[i-channels]:0,c=y&&x>=channels?out[i-stride-channels]:0,d=y?out[i-stride]:0;
   const pa=Math.abs(d-c),pb=Math.abs(a-c),pc=Math.abs(a+d-2*c);
   const pred=f===4?(pa<=pb&&pa<=pc?a:pb<=pc?d:c):f===3?((a+d)>>1):f===2?d:f===1?a:0;
   out[i]=(rows[y*(stride+1)+x+1]+pred)&255;
 }}return out;
}
function measure(q,k,w,h,chip,label,top){
 const [x,y,cw,ch]=chip,[lx,ly,lw,lh]=label;let count=0,unsafe=0,first=h,last=-1,ink=0,inkBad=0;
 for(let j=Math.max(0,Math.floor(y)-8);j<Math.min(h,y+ch+8);j++)for(let i=Math.max(0,Math.floor(x)-8);i<Math.min(w,x+cw+8);i++){
   const p=(j*w+i)*3;const v=k.subarray(p,p+3);
   if(v[0]===231&&v[1]===188&&v[2]===119&&(v[0]!==q[p]||v[1]!==q[p+1]||v[2]!==q[p+2])){count++;if(j<top)unsafe++;first=Math.min(first,j);last=Math.max(last,j);}
   if(i>=Math.floor(lx)&&i<Math.ceil(lx+lw)&&j>=Math.floor(ly)&&j<Math.ceil(ly+lh)&&Math.abs(v[0]-243)<=65&&Math.abs(v[1]-240)<=65&&Math.abs(v[2]-233)<=65){ink++;if(j<top)inkBad++;}
 }return {count,unsafe,rows:[first,last],ink,inkBad};
}
const chipName='Demo data',closeName='Close dialog',dock='Keep/hold alternatives',actions=['Hold for recheck','Keep proposed outline'],choices=[[actions[0],'A','B'],[actions[1],'B','C']];
const cpath='/app/case/c-0417/',route=[ '/app/',...['findings/','twin/scan/','twin/brief/','twin/build/','twin/review/'].map(s=>cpath+s)];
function focus(s,name,visible){eq(s.focus,{tag:'BUTTON',name,visible});}
const signature=e=>[e.kind,e.key??e.ptr??'',e.tag,e.name];
function touch(events,label,withFocus){const names=['pointerdown','touchstart','pointerup','touchend',...(withFocus?['focusin']:[]),'click'];eq(events.map(e=>e.kind),names);for(const e of events){eq(e.name,label);if(['pointerdown','pointerup','click'].includes(e.kind))eq(e.ptr,'touch');}}
// An isolated semantic check is useful when comparing an edited test event
// sequence. Neither this nor a pixel comparison certifies a cell by itself.
export function verifyOutlineTabPath(events){
 eq(events.length,9);assert(events.every(e=>e.trusted===true));touch(events.slice(0,5),events[0].name,false);
 const [tab,f1,tab2,f2]=events.slice(5);eq([tab.kind,tab.key,tab.tag],['keydown','Tab','BODY']);
 eq([signature(f1),signature(tab2),signature(f2)],[['focusin','','A','Model limits'],['keydown','Tab','A','Model limits'],['focusin','','BUTTON',chipName]]);
 eq([f1.href,tab2.href,f2.href],[cpath+'limits/',cpath+'limits/',null]);
}
export function inspectOutlinePair(pointerPNG,keyPNG,w,h,top){
 assert((w===375&&h===667)||(w===390&&h===844));assert([20,0,36].includes(top));
 return measure(decode(pointerPNG,w,h,3),decode(keyPNG,w,h,3),w,h,[w-127.390625,top+0.5,111.390625,44],[w-102.390625,top+12.34375,74.390625,19],top);
}
function cell(repo,root,kind,pm,foot){
 const disabled=kind==='disabled',w=kind==='wide'?390:375,h=w===375?667:844,scroll=w===375?879:772,tops=disabled?[20]:[20,0,36];
 const im=inventory(bytes(root,'ORIGINALS.sha256',locks[kind],true)),files=new Map();eq(tree(root),[...im.keys(),'ORIGINALS.sha256'].sort());eq(readdirSync(checked(root,'downloads')),[]);
 for(const [p,digest] of im)files.set(p,bytes(root,p,digest,true));eq([im.get('SOURCE.sha256'),im.get('PRODUCT.sha256'),files.get('exit-code.txt').toString().trim()],[src,product,'0']);
 const json=f=>JSON.parse(files.get('evidence/'+f+'.json')),id=json('identity'),audit=json('audit'),rb=json('readback'),raw=files.get('evidence/trace.ndjson');
 const trace=raw.toString().trim().split('\n').map(l=>JSON.parse(l));const z=audit.runs[0],base=id.base,end=base+route.at(-1);
 eq([id.version,id.noGpu,id.argv.includes('--disable-webgl'),id.argv.includes('--disable-webgl2'),id.argv.includes('--use-angle=swiftshader')],['156.0.8078.48',disabled,disabled,disabled,!disabled]);assert(id.pid>0&&id.paths.profile.startsWith(id.paths.tmp+'/')&&id.argv.includes('--user-data-dir='+id.paths.profile));assert.match(base,/^http:\/\/127\.0\.0\.1:\d+$/);
 eq([audit.bundle,audit.mode,audit.gpu,audit.complete,audit.runs.length,audit.errors,audit.external,audit.downloads],[dist,'fixed',disabled?'no-gpu':'normal',true,1,[],[],0]);
 eq([rb.dist,rb.width,rb.height,rb.noGpu,rb.traceSha256,rb.observedNaturalDockScroll,rb.expectedNaturalDockScroll],[dist,w,h,disabled,hash(raw),scroll,scroll]);eq([z.width,z.height,z.dockScroll,z.poses.map(x=>x.top),rb.poses.map(x=>x.top)],[w,h,scroll,tops,tops]);
 eq(trace.filter(e=>e.kind==='route').map(e=>e.data),route.map(r=>base+r));
 const req=trace.filter(e=>e.kind==='request');eq(req.length,11);eq(new Set(req.map(e=>e.data.url)).size,11);
 for(const {data:r} of req){const u=new URL(r.url);eq([u.origin,u.hash,u.search,r.method],[base,'','','GET']);assert(['document','script','stylesheet'].includes(r.type));assert(pm.has('dist'+u.pathname+(u.pathname.endsWith('/')?'index.html':'')),'Request without bound local payload');}
 const snaps=trace.filter(e=>!['route','request'].includes(e.kind)),labels=['pointer-key','measured-pixels','keyboard-dialog-open','after-escape','touch-dialog-open','after-touch-close'];
 eq(snaps.map(e=>e.kind),['TW4-intake-review','alternatives-open','dock-return',...(disabled?['disabled-check']:[]),...tops.flatMap(()=>labels),'decisions-complete']);
 let time=-1;for(const [i,{kind:label,data:s}] of snaps.entries()){
   eq([s.screen,s.url,s.env,s.windowY,s.flag],['TW-4',end,[w,h,1,1,true],i===0?0:scroll,label==='decisions-complete'?'C':'A']);
   for(const e of s.events){assert(e.trusted===true&&e.t>=time);time=e.t;if(i>0)eq(e.url,end);}
 }
 const [entry,alt,ret]=snaps.map(e=>e.data),clicks=entry.events.filter(e=>e.kind==='click');eq(clicks.map(e=>[e.tag,e.ptr,e.href]),[['A','touch',route[1]],['A','touch',route[2]],['BUTTON','touch',null],['A','touch',route[3]],['A','touch',route[4]],['BUTTON','touch',null],['A','touch',route[5]]]);eq(clicks.map(e=>e.url),[0,1,2,2,3,4,4].map(i=>base+route[i]));
 assert(entry.aria.includes('A · Slice 97 · LV cavity" [selected]'));assert(alt.dialog.includes('Other outline decisions'));touch(alt.events.slice(0,-1),dock,true);focus(ret,dock,true);eq(ret.dockScroll,scroll);eq(ret.dialog,null);
 eq(ret.events.map(signature),[['keydown','Escape','BUTTON',closeName],['cancel','','DIALOG','Other outline decisions'],['focusin','','BUTTON',dock]]);
 if(disabled){const d=snaps[3].data;eq(d.nativeWebGL2,false);assert(d.stage.includes('could not start')&&entry.aria.includes(d.stage));}else assert(!entry.aria.includes('could not start'));
 const native=rb.native;eq(native.length,tops.length*4+1);const wanted=[...tops.flatMap(t=>['pointer','key','escaped','close-return'].map(n=>t+'-'+n+'.png'))];
 const raster=disabled?'94745af57020a79e4e38d43ef329f9183cdf33637bc3de92ed36fea392a93e14':'f771ae57501ad60cc57899509fe0835d08809de79a74e96ccc14806893082574',slice='slice-'+raster+'.png';
 eq(native.map(n=>n.name).sort(),[...wanted,slice].sort());eq(readdirSync(checked(root,'evidence/'+w)).sort(),[...wanted,slice].sort());
 const imgs=new Map();for(const n of native){const b=files.get('evidence/'+w+'/'+n.name),s=n.name===slice,dim=s?[176,176]:[w,h];eq([n.size,n.sha256,n.bytes],[dim,hash(b),b.length]);if(s){eq(n.sha256,raster);decode(b,...dim,4);}imgs.set(n.name,{png:b,sha:n.sha256});}
 const rows=[];for(const [j,t] of tops.entries()){
   const group=snaps.slice((disabled?4:3)+j*6,(disabled?4:3)+(j+1)*6).map(e=>e.data);assert(group.every(s=>s.top===t));const [p,m,k,esc,to,cl]=group;
   const chip=[w-127.390625,t+0.5,111.390625,44],label=[w-102.390625,t+12.34375,74.390625,19],a=z.poses[j],r=rb.poses[j];
   eq([p.tabs,a.tabs,r.tabs],[2,2,2]);focus(p,chipName,true);verifyOutlineTabPath(p.events);
   assert(p.aria.includes('link "Model limits"')&&p.aria.includes('button "Demo data"'));
   for(const s of [k,to]){assert(s.dialog.includes(foot)&&s.dialog.includes(chipName));}assert.equal(k.dialog,to.dialog);focus(k,closeName,true);focus(to,closeName,false);
   eq(k.events.map(signature),[['keydown','Enter','BUTTON',chipName],['click','','BUTTON',chipName],['focusin','','BUTTON',closeName]]);eq(esc.events.map(signature),[['keydown','Escape','BUTTON',closeName],['cancel','','DIALOG',chipName],['focusin','','BUTTON',chipName]]);
   eq(to.events.length,12);touch(to.events.slice(0,5),to.events[0].name,false);touch(to.events.slice(5,-1),chipName,true);eq(signature(to.events.at(-1)),['focusin','','BUTTON',closeName]);
   touch(cl.events.slice(0,-1),closeName,false);eq(signature(cl.events.at(-1)),['focusin','','BUTTON',chipName]);focus(esc,chipName,true);focus(cl,chipName,false);eq([esc.dialog,cl.dialog],[null,null]);
   eq([p.touch,p.keyboard,esc.escaped],[a.touch,a.keyboard,a.escaped]);for(const [s,name,same,visible] of [[p.touch,'pointer',false,false],[p.keyboard,'key',true,true],[esc.escaped,'escaped',true,true],[cl.closeShot,'close-return',true,false]]){
     eq([s.same,s.focusVisible,s.chip,s.label,s.hits,s.scroll,s.png,s.raster,s.slice],[same,visible,chip,label,[true,true,true,true,true],scroll,imgs.get(t+'-'+name+'.png').sha,raster,'97']);
     eq(s.pillOutline,visible?'rgb(231, 188, 119) solid 2px':'rgb(243, 240, 233) none 3px');}
   const {png,raster:rr,...after}=cl.closeShot;eq(cl.actualClose,{...after,sliceRasterSha:rr});eq([p.touch.png,p.keyboard.png],[cl.closeShot.png,esc.escaped.png]);
   const obs=inspectOutlinePair(imgs.get(t+'-pointer.png').png,imgs.get(t+'-key.png').png,w,h,t),fixed={count:disabled?433:432,unsafe:0,rows:[t+4,t+41],ink:disabled?236:229,inkBad:0};
   eq(obs,fixed,'Native ring/label measurement differs');const ring={count:obs.count,unsafe:obs.unsafe,rows:obs.rows};eq([a.ring,r.ring,m.count,m.unsafe,m.ringRows,a.ink,r.ink,m.ink,a.inkBad,r.inkBad,m.inkBad],[ring,ring,obs.count,0,obs.rows,obs.ink,obs.ink,obs.ink,0,0,0]);rows.push({top:t,...obs});
 }
 const last=snaps.at(-1).data;eq([last.actual,z.decisions,rb.decisions],[choices,choices,choices]);focus(last,dock,true);assert(last.aria.includes('C · Slice 177 · RV cavity" [selected]'));
 const clicks2=last.events.filter(e=>e.kind==='click');eq(clicks2.map(e=>e.name),[dock,actions[0],dock,actions[1]]);
 for(const [i,e] of clicks2.entries()){const idx=last.events.indexOf(e);eq([signature(last.events[idx-1]),signature(last.events[idx+1])],[['keydown','Enter','BUTTON',e.name],['focusin','','BUTTON',i%2===0?closeName:dock]]);}
 eq(last.events.some(e=>e.kind==='focusin'&&e.tag==='CANVAS'),!disabled);
 return {identity:[id.paths.profile,id.paths.tmp,id.paths.evidence,id.pid,id.base,hash(raw)],observation:{w,h,disabled,scroll,rows,native:native.length}};
}
export function replayCurrentOutline(repo='.',packet){
 repo=realpathSync(repo);const root=realpathSync(resolve(repo,packet??process.env.CARDIAC_CURRENT_OUTLINE_ROOT??'out/work/ordinary-current-outline'));
 const harness=checked(root,'harness'),s=inventory(bytes(harness,'SOURCE.sha256',src,true));eq(tree(harness),[...s.keys(),'SOURCE.sha256'].sort());for(const [p,v] of s)bytes(harness,p,v,true);
 const inputs=['src','config','package.json','package-lock.json','index.html','vite.config.ts','tools/route-files.mjs','tools/credits.mjs','tools/static-fingerprint.mjs'];
 const pin='3cfaebd6152eb6ca86e9bc46c5a6e6d857cba702';eq(git(repo,'merge-base',pin,'HEAD'),pin);eq(git(repo,'diff','--name-only',pin,'--',...inputs),'','Product drift');eq(git(repo,'ls-files','--others','--exclude-standard','--',...inputs),'','Untracked product inputs');
 eq(staticFingerprint(join(repo,'dist')),dist,'Wrong outline distribution');const pm=inventory(bytes(harness,'PRODUCT.sha256',product,true));for(const [p,v] of pm)bytes(repo,p,v);
 const foot=JSON.parse(readFileSync(checked(repo,'config/showcase.json'))).brand.footLine;
 const records=Object.keys(locks).map(k=>cell(repo,checked(root,k),k,pm,foot));for(let i=0;i<records[0].identity.length;i++)eq(new Set(records.map(r=>r.identity[i])).size,3,'Spliced outline sittings');
 return {status:'VERIFIED',dist,cells:records.map(r=>r.observation),physicalTabsPerPose:2,via:'Model limits',invoker:chipName,returnVisibility:{Escape:true,touchClose:false},localChoice:['A','B','C'],ringRGB:[231,188,119],
   scope:'TW-4 UI-015 only: seven inset poses in three reduced-motion touch Chromium emulations. Normal launch is not a native context census. Local payload hashes are not wire-byte captures. No full protected title, all-device, gallery opener, visual fidelity or macro approval.'};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){assert(process.argv.length===4,'PRODUCT PACKET_PARENT');console.log(JSON.stringify(replayCurrentOutline(process.argv[2],process.argv[3])));}
