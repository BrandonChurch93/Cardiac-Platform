// Installed by the instrument only. No product hooks or claimed look inferred from a URL.
// Match the receiver draw to the indexed source draw that populated its actual bound sampler.
export function watchMirrorDraws(){
  const proto=WebGL2RenderingContext.prototype,draw=proto.drawElements,programs=new WeakMap(),outputs=new WeakMap(),receipts=new WeakMap();
  let serial=0;
  window.__scarMirrorDraw=canvas=>receipts.get(canvas)??null;
  proto.drawElements=function(mode,count,type,offset){
    const result=draw.call(this,mode,count,type,offset);
    if(mode!==this.TRIANGLES)return result;
    const now=++serial;
    const gl=this,program=gl.getParameter(gl.CURRENT_PROGRAM);
    if(!program)return result;
    let rule=programs.get(program);
    if(rule===undefined){
      const sampler=gl.getUniformLocation(program,'heartMap');
      if(sampler){
        const shader=gl.getAttachedShaders(program)?.find(s=>gl.getShaderParameter(s,gl.SHADER_TYPE)===gl.FRAGMENT_SHADER);
        const src=(shader?gl.getShaderSource(shader):'')??'';
        const look=src.includes('vec2 d=texel*vec2(.42,.70)')&&src.includes('vec3 lacquer=')?'B':
          src.includes('vec4 returned(vec2 uv)')&&src.includes('float band=1.-smoothstep(')?'rough':'unknown';
        rule={sampler,look,texel:gl.getUniformLocation(program,'texel')};
      }else rule=null;
      programs.set(program,rule);
    }
    if(rule){
      const active=gl.getParameter(gl.ACTIVE_TEXTURE);
      let texture,linear;
      try{
        gl.activeTexture(gl.TEXTURE0+gl.getUniform(program,rule.sampler));texture=gl.getParameter(gl.TEXTURE_BINDING_2D);
        linear=gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER)===gl.LINEAR&&gl.getTexParameter(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER)===gl.LINEAR;
      }finally{gl.activeTexture(active);}
      const sample=outputs.get(texture),span=rule.texel&&gl.getUniform(program,rule.texel);
      const previous=receipts.get(gl.canvas);
      receipts.set(gl.canvas,{look:rule.look,sequence:(previous?.sequence??0)+1,linear,serial:now,freshSource:sample?.serial>(previous?.serial??0),
        receiverSize:Array.from(gl.getParameter(gl.VIEWPORT)).slice(2),outputSize:[gl.drawingBufferWidth,gl.drawingBufferHeight],
        size:span?Array.from(span,n=>Math.round(1/n)):null,sourceSize:sample?.size??null,indexCount:sample?.count??null});
    }
    if(count>6&&gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)){
      const texture=gl.getFramebufferAttachmentParameter(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.FRAMEBUFFER_ATTACHMENT_OBJECT_NAME);
      if(texture)outputs.set(texture,{count,size:Array.from(gl.getParameter(gl.VIEWPORT)).slice(2),serial:now});
    }
    return result;
  };
}

// Padding-box clipping by each overflow ancestor, separate from the page's foreground labels.
// Unknown clip shapes fail closed instead of silently turning into a rectangular permission.
export function visibleMirrorClip(){
  const canvas=document.querySelector('#priorbeat-heart canvas'),r=canvas.getBoundingClientRect();
  const bounds=[Math.max(0,r.left),Math.max(0,r.top),Math.min(innerWidth,r.right),Math.min(innerHeight,r.bottom)];
  const unsupported=[];
  for(let e=canvas;e;e=e.parentElement){
    const s=getComputedStyle(e),b=e.getBoundingClientRect();
    const x=s.overflowX!=='visible',y=s.overflowY!=='visible';
    if(s.clipPath!=='none')unsupported.push(e.tagName+' '+s.clipPath);
    if(s.maskImage&&s.maskImage!=='none'){
      const m=s.maskImage.replace(/\s+/g,'');
      // The phone's fade has positive alpha everywhere inside its border box,
      // and zero at its top/bottom edges. Pixel centres never sit on its
      // integer-aligned edges. This is coverage support, not an opacity estimate.
      if(/^linear-gradient\((tobottom,)?rgba\(0,0,0,0\),rgb\(0,0,0\)12%,rgb\(0,0,0\)88%,rgba\(0,0,0,0\)\)$/.test(m)&&
         s.maskSize==='auto'&&s.maskOrigin==='border-box'&&s.maskClip==='border-box'&&s.maskPosition==='0% 0%'){
        bounds[0]=Math.max(bounds[0],b.left);bounds[1]=Math.max(bounds[1],b.top);bounds[2]=Math.min(bounds[2],b.right);bounds[3]=Math.min(bounds[3],b.bottom);
      }else unsupported.push(e.tagName+' '+[s.maskImage,s.maskSize,s.maskOrigin,s.maskClip,s.maskPosition].join('; '));
    }
    const sx=e.offsetWidth?b.width/e.offsetWidth:1,sy=e.offsetHeight?b.height/e.offsetHeight:1;
    const l=b.left+e.clientLeft*sx,t=b.top+e.clientTop*sy;
    if(x){bounds[0]=Math.max(bounds[0],l);bounds[2]=Math.min(bounds[2],l+e.clientWidth*sx);}
    if(y){bounds[1]=Math.max(bounds[1],t);bounds[3]=Math.min(bounds[3],t+e.clientHeight*sy);}
    if((x||y)&&[s.borderTopLeftRadius,s.borderTopRightRadius,s.borderBottomLeftRadius,s.borderBottomRightRadius].some(v=>parseFloat(v)>0))
      unsupported.push(e.tagName+' curved overflow clip');
  }
  return {bounds,unsupported};
}

export function requireBlackGlass(on,off,indices){
  const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
  for(const s of [on,off]){
    const f=s.readout.floor,d=s.mirrorDraw;
    if(!d||d.look!=='B'||d.linear!==true||d.freshSource!==true||d.indexCount!==indices||!f?.enabled||f.drawn?.length!==1||
       ![d.receiverSize,d.outputSize].every(s=>Array.isArray(s)&&s.length===2&&s.every(v=>Number.isSafeInteger(v)&&v>0))||
       !same(f.targetSize,d.size)||!same(f.targetSize,d.sourceSize))throw Error('B mirror receipt disagrees with the full native draw, its target, or five-tap receiver: '+JSON.stringify(d));
  }
  if(!(off.mirrorDraw.sequence>on.mirrorDraw.sequence)||!same(on.readout.floor.targetSize,off.readout.floor.targetSize)||
     !same(on.mirrorDraw.receiverSize,off.mirrorDraw.receiverSize)||!same(on.mirrorDraw.outputSize,off.mirrorDraw.outputSize))
    throw Error('B mirror source did not redraw at one stable target size');
}
