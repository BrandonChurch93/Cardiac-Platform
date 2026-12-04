import assert from 'node:assert/strict';import {local} from './common.mjs';
// Extend the pinned free ledger's observation points; never change the page's labels,
// window size policy, GL objects, shader state, clock or framebuffer bindings.
function one(s,a,b){assert.equal(s.split(a).length,2,'unreviewed ledger drift: '+a);return s.replace(a,b);}
export async function makeScript(){
 let s=(await local('src/scenes/visitor-budget/telemetry.mjs')).installVisitorLedger.toString();
 s=one(s,'if(!tier)return null;',`if(!G.canvas.getAttribute('aria-label')?.startsWith('Atlas-derived beating heart.'))return null;
 const o=window.__floorObs,contextId=o.id(G),canvasId=o.id(G.canvas),pixel=new Uint8Array(4);let opList=[],fp=0,fpList=[],newMirror=[],submissions=[];
 function observePeak(){if(current>fp){fp=current;fpList=sampleList();}}`);
 s=one(s,'function hw(){if(current>peak)',"function hw(){observePeak();if(current>peak)");
 s=one(s,'current-=r.bytes;r.deleted=true;', "opList.push(['delete',r.id,r.kind,r.bytes]);current-=r.bytes;r.deleted=true;");
 s=one(s,'r.levels.set(key,{w,h,d,format:name,enum:f,type,bytes,samples});hw();',
 "r.levels.set(key,{w,h,d,format:name,enum:f,type,bytes,samples});opList.push(['allocate',r.id,r.kind,key,name,w,h,d,samples,bytes,old]);hw();");
 s=one(s,'d.calls++;d.triangles+=primitiveCount(mode,count)*instances;',`d.calls++;d.triangles+=primitiveCount(mode,count)*instances;
 submissions.push({fbo:k,method:o.lastMethod,mode,count,instances,indexType:o.lastMethod.startsWith('drawElements')?o.lastArgs[2]:null});
 if(count===33159&&fbo){
 const read=attachment=>{const ob=G.getFramebufferAttachmentParameter(G.DRAW_FRAMEBUFFER,attachment,G.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME),r=live.get(ob);
 return r?{id:r.id,kind:r.kind,storage:[...r.levels.values()].map(l=>[l.w,l.h,l.format,l.bytes])}:null;};
 newMirror.push({fbo:k,mode,count,instances,method:o.lastMethod,indexBuffer:o.id(G.getParameter(G.ELEMENT_ARRAY_BUFFER_BINDING)),color:read(G.COLOR_ATTACHMENT0),depth:read(G.DEPTH_ATTACHMENT)});
 }
 if(!fbo){const targets=Object.fromEntries(Object.entries(partial).map(([id,t])=>[id,{...t}]));partial={};
 G.readPixels(G.drawingBufferWidth>>1,G.drawingBufferHeight>>1,1,1,G.RGBA,G.UNSIGNED_BYTE,pixel);const err=G.getError();
 const host=G.canvas.parentElement;const rect=G.canvas.getBoundingClientRect();
 o.frames.push({n:o.frames.length,contextId,canvasId,docId:o.docId,url:location.href,viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,screen:host?.dataset.screen??null,section:host?.dataset.section??null,heartState:host?.dataset.heartState??null,buffer:[G.drawingBufferWidth,G.drawingBufferHeight],box:[rect.x,rect.y,rect.width,rect.height],
 glError:err,targets,submissions,mirror:newMirror,live:sampleList(),framePeak:fp,framePeakList:fpList,allTimePeak:peak,operations:opList,bufferPayload:[...o.bufs].map(([obj,n])=>[o.id(obj),n]),bufferOps:o.bops.splice(0),issues:[...issues],stageMarker:o.marker});
 newMirror=[];submissions=[];opList=[];fp=current;fpList=sampleList();
 }`);
 const init=()=>{const ids=new WeakMap();let seq=0;const o=window.__floorObs={id:x=>{if(!x)return null;if(!ids.has(x))ids.set(x,'native-'+(++seq));return ids.get(x)},docId:crypto.randomUUID(),frames:[],bufs:new Map(),bops:[],marker:'launch',glContexts:new Set(),encodes:0,lost:false};
 const proto=WebGL2RenderingContext.prototype,cv=HTMLCanvasElement.prototype;
 const get=cv.getContext;cv.getContext=function(...a){const g=get.apply(this,a);if(g&&a[0]==='webgl2')o.glContexts.add(g);return g};const enc=cv.toBlob;cv.toBlob=function(...a){o.encodes++;return enc.apply(this,a)};
 document.addEventListener('webglcontextlost',()=>o.lost=true,true);
 const BD=proto.bufferData,DB=proto.deleteBuffer,bindings={34962:34964,34963:34965,35345:35368,35051:35053,35052:35055,36662:36662,36663:36663,35982:35983};
 proto.bufferData=function(...a){const v=BD.apply(this,a),obj=this.getParameter(bindings[a[0]]);if(obj){const n=this.getBufferParameter(a[0],this.BUFFER_SIZE);o.bufs.set(obj,n);o.bops.push(['allocated',o.id(obj),n]);}return v;};proto.deleteBuffer=function(b){if(o.bufs.has(b)){o.bops.push(['deleted',o.id(b),o.bufs.get(b)]);o.bufs.delete(b);}return DB.call(this,b)};
 };
 // Outer method observer sets draw kind for the nested original ledger callback.
 const outer=()=>{const p=WebGL2RenderingContext.prototype;for(const k of ['drawElements','drawArrays','drawArraysInstanced','drawElementsInstanced']){const fn=p[k];p[k]=function(...a){window.__floorObs.lastMethod=k;window.__floorObs.lastArgs=a;return fn.apply(this,a)}}};
 return '('+init.toString()+')();('+s+')();('+outer.toString()+')();';
}
