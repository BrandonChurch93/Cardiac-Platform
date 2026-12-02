/** Test-only, injected before the application's first JS. Never bundled in the product.
 * The body has no outer dependencies so Playwright can serialize it to a new document.
 * Image allocations are keyed by actual texture / face / level; redefinitions replace.
 */
export function installVisitorLedger(){
  const proto=WebGL2RenderingContext.prototype, states=new WeakMap(), records=[];
  window.__visitorLedgers=()=>records.map(s=>s.report());
  function make(gl){
    const G=gl, tier=/Live heart at (low|balanced|high|ultra) level/.exec(gl.canvas.getAttribute('aria-label')||'')?.[1];
    if(!tier)return null;
    const colorBits=['RED_BITS','GREEN_BITS','BLUE_BITS','ALPHA_BITS'].map(x=>G.getParameter(G[x]));
    const defaultBits={colorBits,depth:G.getParameter(G.DEPTH_BITS),stencil:G.getParameter(G.STENCIL_BITS),samples:G.getParameter(G.SAMPLES)};
    const ext=G.getExtension('WEBGL_debug_renderer_info'),renderer=ext?G.getParameter(ext.UNMASKED_RENDERER_WEBGL):G.getParameter(G.RENDERER);
    const live=new Map(),history=[],bindings=new Map(),fboIds=new WeakMap(),issues=new Set(), frames=[];
    let active=G.TEXTURE0,rb=null,fbo=null,current=0,peak=0,peakList=[],next=1,nextF=1,partial={};
    const flags=Object.entries({
      'R8 R8_SNORM R8I R8UI STENCIL_INDEX8 ALPHA LUMINANCE RED':1,
      'RG8 RG8_SNORM RG8I RG8UI R16F R16I R16UI RGB565 RGBA4 RGB5_A1 DEPTH_COMPONENT16 LUMINANCE_ALPHA RG':2,
      'RGB8 SRGB8 RGB8_SNORM RGB8I RGB8UI DEPTH_COMPONENT24 RGB':3,
      'RGBA8 SRGB8_ALPHA8 RGBA8_SNORM RGBA8I RGBA8UI RG16F RG16I RG16UI R32F R32I R32UI R11F_G11F_B10F RGB9_E5 RGB10_A2 RGB10_A2UI DEPTH_COMPONENT32F DEPTH24_STENCIL8 RGBA':4,
      'RGB16F RGB16I RGB16UI':6,'RGBA16F RGBA16I RGBA16UI RG32F RG32I RG32UI DEPTH32F_STENCIL8':8,
      'RGB32F RGB32I RGB32UI':12,'RGBA32F RGBA32I RGBA32UI':16
    });
    const formats=new Map();for(const [names,n] of flags)for(const k of names.split(' '))if(G[k]!==undefined)formats.set(G[k],[k,n]);
    const primitiveCount=(mode,n)=>mode===G.TRIANGLES?Math.floor(n/3):mode===G.TRIANGLE_STRIP||mode===G.TRIANGLE_FAN?Math.max(0,n-2):0;
    function fmt(format,type){
      let [name,bpp]=formats.get(format)??['unhandled:0x'+format.toString(16),0];
      if(!bpp)issues.add('Unknown internal format '+name);
      if(['RED','RG','RGB','RGBA','LUMINANCE','ALPHA','LUMINANCE_ALPHA'].includes(name)){
        if(type===G.FLOAT)bpp*=4; else if(type===G.HALF_FLOAT)bpp*=2;
        else if([G.UNSIGNED_SHORT_5_6_5,G.UNSIGNED_SHORT_4_4_4_4,G.UNSIGNED_SHORT_5_5_5_1].includes(type))bpp=2;
        else if(type!==G.UNSIGNED_BYTE)issues.add('Untracked unsized pixel type '+type+' / '+name);
      }
      return {name,bpp};
    }
    const target=(a)=>a>=G.TEXTURE_CUBE_MAP_POSITIVE_X&&a<=G.TEXTURE_CUBE_MAP_NEGATIVE_Z?G.TEXTURE_CUBE_MAP:a;
    const tname=a=>a===G.TEXTURE_3D?'3D':a===G.TEXTURE_2D_ARRAY?'2D-array':target(a)===G.TEXTURE_CUBE_MAP?'cube':'2D';
    const tex=a=>bindings.get(active+':'+target(a));
    const stored=(o,kind)=>{
      if(!o){issues.add('Storage method without tracked binding');return null;}
      let r=live.get(o);if(!r){r={id:next++,kind,levels:new Map(),bytes:0,fbo:false,immutable:false,deleted:false};live.set(o,r);history.push(r);}
      return r;
    };
    const sampleList=()=>[...live.values()].filter(r=>r.bytes).map(r=>[r.id,r.bytes]);
    function hw(){if(current>peak){peak=current;peakList=sampleList();}}
    function put(r,key,w,h,d,f,type,samples=1,explicit=null){
      if(!r)return;
      const {name,bpp}=explicit===null?fmt(f,type):{name:'compressed:0x'+f.toString(16),bpp:0};
      const bytes=explicit??w*h*d*bpp*Math.max(1,samples);
      if(!Number.isSafeInteger(bytes)||bytes<0){issues.add('Invalid image dimensions or byte count');return;}
      const old=r.levels.get(key)?.bytes??0;r.bytes+=bytes-old;current+=bytes-old;
      r.levels.set(key,{w,h,d,format:name,enum:f,type,bytes,samples});hw();
    }
    function del(o){const r=live.get(o);if(r){current-=r.bytes;r.deleted=true;live.delete(o);}}
    function fboId(f){if(!f)return 'default';if(!fboIds.has(f))fboIds.set(f,'f'+nextF++);return fboIds.get(f);}
    function trackDraw(mode,count,instances=1){
      if(mode===G.TRIANGLE_STRIP||mode===G.TRIANGLE_FAN)issues.add('Strip/fan restart not decoded');
      const k=fboId(fbo),d=partial[k]??={calls:0,triangles:0};
      d.calls++;d.triangles+=primitiveCount(mode,count)*instances;
    }
    const events={
      activeTexture:([v])=>{active=v;},bindTexture:([t,o])=>{bindings.set(active+':'+target(t),o);},
      bindRenderbuffer:([,o])=>{rb=o;},bindFramebuffer:([t,o])=>{if(t!==G.READ_FRAMEBUFFER)fbo=o;},
      framebufferTexture2D:([,,,o])=>{if(o)stored(o,'texture').fbo=true;},
      framebufferTextureLayer:([,,o])=>{if(o)stored(o,'texture').fbo=true;},
      framebufferRenderbuffer:([,,,o])=>{if(o)stored(o,'renderbuffer').fbo=true;},
      deleteTexture:([o])=>del(o),deleteRenderbuffer:([o])=>del(o),
      renderbufferStorage:([,f,w,h])=>put(stored(rb,'renderbuffer'),'0',w,h,1,f),
      renderbufferStorageMultisample:([,s,f,w,h])=>put(stored(rb,'renderbuffer'),'0',w,h,1,f,undefined,s),
      drawArrays:([m,,n])=>trackDraw(m,n),drawElements:([m,n])=>trackDraw(m,n),
      drawArraysInstanced:([m,,n,i])=>trackDraw(m,n,i),drawElementsInstanced:([m,n,,,i])=>trackDraw(m,n,i),
      readPixels:([,,w,h])=>{if(w===1&&h===1&&!fbo&&Object.keys(partial).length){
        frames.push(partial);partial={};
      }},
      copyTexImage2D:([t,l,f,,,w,h])=>put(stored(tex(t),tname(t)),t+':'+l,w,h,1,f,G.UNSIGNED_BYTE),
      texImage2D:(a)=>{const [t,l,f]=a,short=a.length===6,s=a[5],w=short?(s?.videoWidth||s?.naturalWidth||s?.width):a[3],h=short?(s?.videoHeight||s?.naturalHeight||s?.height):a[4];
        put(stored(tex(t),tname(t)),t+':'+l,w,h,1,f,short?a[4]:a[7]);},
      texImage3D:([t,l,f,w,h,d,,,type])=>put(stored(tex(t),tname(t)),t+':'+l,w,h,d,f,type),
      compressedTexImage2D:()=>issues.add('Compressed allocation encountered; no block decoder in this measured format set'),
      compressedTexImage3D:()=>issues.add('Compressed allocation encountered; no block decoder in this measured format set'),
      generateMipmap:([t])=>{
        const r=live.get(tex(t));if(!r||r.immutable)return;
        for(const [key,base] of [...r.levels]){if(!key.endsWith(':0'))continue;
          let {w,h,d}=base;const prefix=key.slice(0,-1);
          for(let l=1;w>1||h>1||t===G.TEXTURE_3D&&d>1;l++){
            w=Math.max(1,w>>1);h=Math.max(1,h>>1);if(t===G.TEXTURE_3D)d=Math.max(1,d>>1);
            put(r,prefix+l,w,h,d,base.enum,base.type);
          }
        }
      }
    };
    function immutable([t,levels,f,w,h,d=1]){
      const r=stored(tex(t),tname(t));if(!r)return;r.immutable=true;
      // WebGL's GLsizei is an integer. Three passes log2(maxDimension)+1, which is
      // fractional on NPOT fields. Account for the native conversion, not the JS input.
      levels=Math.trunc(levels);
      // The audited probe queries actual immutable levels immediately after the native
      // storage call while this exact texture is still bound. This is setup only.
      r.nativeImmutableLevels=G.getTexParameter(t,G.TEXTURE_IMMUTABLE_LEVELS);
      if(r.nativeImmutableLevels!==levels)issues.add('Native immutable level count differs from requested GLsizei');
      for(let l=0;l<levels;l++){
        for(let face=0;face<(t===G.TEXTURE_CUBE_MAP?6:1);face++)put(r,(t===G.TEXTURE_CUBE_MAP?G.TEXTURE_CUBE_MAP_POSITIVE_X+face:t)+':'+l,w,h,d,f);
        w=Math.max(1,w>>1);h=Math.max(1,h>>1);if(t===G.TEXTURE_3D)d=Math.max(1,d>>1);
      }
    }
    events.texStorage2D=events.texStorage3D=immutable;
    const table=(frame)=>Object.fromEntries(Object.entries(frame).map(([k,v])=>[k,{...v}]));
    const list=()=>history.filter(r=>r.bytes).map(r=>{const [b]=r.levels.values();return {id:r.id,kind:r.kind,attached:r.fbo,width:b.w,height:b.h,depth:b.d,samples:b.samples,format:b.format,images:r.levels.size,nativeImmutableLevels:r.nativeImmutableLevels??null,bytes:r.bytes,deleted:r.deleted};});
    return {events,issue:t=>issues.add(t),report(){
      const warm=frames.slice(1),cold=frames[0],freq=new Map();
      for(const f of warm){const key=JSON.stringify(f);freq.set(key,1+(freq.get(key)||0));}
      return {tier,width:G.canvas.width,height:G.canvas.height,renderer,defaultBits,frames:frames.length,
        cold:cold?table(cold):null,warmSignatures:[...freq].map(([key,n])=>({n,targets:JSON.parse(key)})),peakBytes:peak,peakList,resources:list(),issues:[...issues]};
    }};
  }
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(...a){
    const gl=original.apply(this,a);
    if(a[0]==='webgl2'&&gl&&!states.has(gl)){states.set(gl,null);const s=make(gl);states.set(gl,s);if(s)records.push(s);}
    return gl;
  };
  const keys=['bindFramebuffer','framebufferTexture2D','framebufferTextureLayer','framebufferRenderbuffer','activeTexture','bindTexture','bindRenderbuffer','deleteTexture','deleteRenderbuffer',
    'texStorage2D','texStorage3D','texImage2D','texImage3D','generateMipmap','copyTexImage2D','compressedTexImage2D','compressedTexImage3D','renderbufferStorage','renderbufferStorageMultisample',
    'drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','readPixels'];
  for(const name of keys){const fn=proto[name];if(!fn)continue;Object.defineProperty(proto,name,{configurable:true,writable:true,value:function(...args){
    const out=fn.apply(this,args);states.get(this)?.events[name](args);return out;
  }});}
  // Fail closed rather than silently undercounting optional draw/storage extensions.
  const get=proto.getExtension,wrapped=new WeakSet();
  proto.getExtension=function(name){const e=get.call(this,name);if(!e||wrapped.has(e)||!states.get(this))return e;
    const risky=['multiDrawArraysWEBGL','multiDrawElementsWEBGL','multiDrawArraysInstancedWEBGL','multiDrawElementsInstancedWEBGL','renderbufferStorageMultisampleEXT','framebufferTexture2DMultisampleEXT'];
    const state=states.get(this);for(const n of risky)if(typeof e[n]==='function'){
      const fn=e[n];e[n]=function(...a){state.issue('Unaccounted extension method '+n);return fn.apply(this,a);};
    }wrapped.add(e);return e;
  };
}
