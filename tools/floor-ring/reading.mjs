// Browser probe only. No imports from the product's ring fitting or route gate.
export function watchFloorPool(){
  const proto=WebGL2RenderingContext.prototype,draw=proto.drawElements,programs=new WeakMap(),receipts=new WeakMap();
  window.readFloorPool=canvas=>receipts.get(canvas)??null;
  proto.drawElements=function(mode,count,type,offset){
    const result=draw.call(this,mode,count,type,offset);
    if(mode!==this.TRIANGLES||count!==6)return result;
    const p=this.getParameter(this.CURRENT_PROGRAM);if(!p)return result;
    let loc=programs.get(p);
    if(loc===undefined){
      const keys=['poolRing','poolReference','tipXZ','unit','modelMatrix','viewMatrix','projectionMatrix'];
      loc=Object.fromEntries(keys.map(k=>[k,this.getUniformLocation(p,k)]));
      if(Object.values(loc).some(v=>v===null))loc=null;
      if(loc){
        // These are the two footprint constructions reconstructed below. A
        // different shader is not evidence that these uniforms mean the same thing.
        const frag=this.getAttachedShaders(p)?.find(s=>this.getShaderParameter(s,this.SHADER_TYPE)===this.FRAGMENT_SHADER);
        const shader=(frag&&this.getShaderSource(frag)||'').replace(/\s/g,'');
        if(!shader.includes('pool=(ref-poolRing.xy)/poolRing.zw;')||
           !shader.includes('vec2pool=(p-vec2(0.,3.))/vec2(34.,24.);'))loc=null;
      }
      programs.set(p,loc);
    }
    if(loc){const a={};for(const [k,l] of Object.entries(loc)){
      const v=this.getUniform(p,l);a[k]=ArrayBuffer.isView(v)?Array.from(v):v;
    }receipts.set(this.canvas,a);}
    return result;
  };
}

// Find the stage ellipse independently of the canvas host's parent. CSS box
// dimensions alone are not proof of paint: the runner also compares the
// actual border against a second capture with just that border switched off.
export function locateBorder(){
  const canvas=document.querySelector('#priorbeat-heart canvas'),r=canvas.getBoundingClientRect(),found=[];
  for(const e of document.querySelectorAll('figure, figure *')){
    if(!(e instanceof HTMLElement)||!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
    const s=getComputedStyle(e,'::after'),n=parseFloat;
    if(s.content==='none'||s.content==='normal'||s.display==='none'||s.position!=='absolute'||n(s.borderTopWidth)<=0||n(s.borderTopLeftRadius)<=0)continue;
    const plus=s.boxSizing==='border-box'?0:1,rx=(n(s.width)+plus*(n(s.paddingLeft)+n(s.paddingRight)+n(s.borderLeftWidth)+n(s.borderRightWidth)))/2,
      ry=(n(s.height)+plus*(n(s.paddingTop)+n(s.paddingBottom)+n(s.borderTopWidth)+n(s.borderBottomWidth)))/2;
    const b=e.getBoundingClientRect(),cx=b.left+e.clientLeft+n(s.left)+rx,cy=b.top+e.clientTop+e.clientHeight-n(s.bottom)-ry;
    if(![rx,ry,cx,cy].every(Number.isFinite)||rx<r.width*.15||rx<3*ry||ry<1||Math.abs(cx-(r.left+r.width/2))>r.width*.25||cy<r.top+r.height*.5||cy>r.bottom)continue;
    found.push({e,box:[cx,cy,rx,ry]});
  }
  if(found.length>1)throw Error('multiple candidate painted stage ellipses');
  if(found.length)found[0].e.setAttribute('data-floor-ring-audit','');
  return found[0]?.box??null;
}

const mul=(m,p)=>[0,1,2,3].map(i=>m[i]*p[0]+m[4+i]*p[1]+m[8+i]*p[2]+m[12+i]*p[3]);
export function projectedPool(u,box){
  if(!u||!Array.isArray(box))return null;
  const [x,y,w,h]=box,[a,b,rx,ry]=u.poolRing,[distance,kx,ky]=u.poolReference,planeY=u.modelMatrix[13];
  const project=p=>{const [cx,cy,,cw]=mul(u.projectionMatrix,mul(u.viewMatrix,[...p,1]));return[x+(1+cx/cw)*w/2,y+(1-cy/cw)*h/2];};
  const point=(ax,ay)=>{const depth=-planeY*ky/ay;return project([ax*depth/kx,planeY,distance-depth]);};
  const ring=rx>0,centre=ring?point(a,b):project([u.tipXZ[0],planeY,u.tipXZ[1]+3*u.unit]);
  const radii=ring?[Math.abs(point(a+rx,b)[0]-centre[0]),Math.abs(point(a,b+ry)[1]-centre[1])]:null;
  return [...centre,...(radii??[])].every(Number.isFinite)?{mode:ring?'ring':'tip',centre,radii}:null;
}

function* ringBand(width,height,[cx,cy,rx,ry]){
  const top=Math.max(0,Math.floor(cy-ry-3)),bottom=Math.min(height,Math.ceil(cy+ry+3));
  for(let y=top;y<bottom;y++)for(let x=Math.max(0,Math.floor(cx-rx-3));x<Math.min(width,Math.ceil(cx+rx+3));x++){
    const dx=(x+.5-cx)/rx,dy=(y+.5-cy)/ry;
    if(Math.abs(Math.hypot(dx,dy)-1)<=2.5/Math.min(rx,ry))yield [x,y,4*(y*width+x),dx];
  }
}
// No threshold: a difference of one in any channel means this pair cannot
// distinguish border paint from a moving canvas. Check the entire ring band.
export function firstBandChange(on,again,width,height,ring){
  if(on.length!==4*width*height||again.length!==on.length)throw Error('capture dimensions do not match the ring window');
  for(const [x,y,i] of ringBand(width,height,ring))
    for(let k=0;k<4;k++)if(on[i+k]!==again[i+k])return [x,y];
  return null;
}
export function paintedArcs(on,off,width,height,ring){
  let left=0,right=0;
  for(const [,,i,dx] of ringBand(width,height,ring)){
    if(Math.abs(dx)<.65)continue;
    if(Math.max(...[0,1,2].map(c=>Math.abs(on[i+c]-off[i+c])))<3)continue;
    if(dx<0)left++;else right++;
  }
  return {left,right,painted:left>=8&&right>=8};
}

const xy=p=>p?'('+p.map(x=>Number(x).toFixed(1)).join(', ')+')':'unknown';
export function judgeRing({width,height,phone,ring,arcs,pool}){
  const where='FI-4 '+width+'×'+height,paint=ring&&arcs?.painted;
  const facts='painted ring '+(paint?xy(ring.slice(0,2))+' radii '+xy(ring.slice(2)):'not found')+'; pool '+(pool?xy(pool.centre)+' ('+pool.mode+' fit)':'not observed');
  const finish=(ok,why)=>({ok,line:(ok?'PASS':'FAIL')+': '+where+' — '+why+'; '+facts});
  if(!pool)return finish(false,'no floor-pool submission was measured');
  if(!phone&&!paint)return finish(false,'wide application floor has no verified painted ring');
  if(phone&&ring)return finish(false,'phone should have no stage ellipse');
  if(phone){const [x,y]=pool.centre;return finish(pool.mode==='tip'&&x>=0&&x<width&&y>=0&&y<height,'phone requires an on-screen under-tip pool');}
  if(pool.mode!=='ring')return finish(false,'painted ring exists but the floor fell back to the tip');
  const delta=Math.max(...[...pool.centre,...pool.radii].map((x,i)=>Math.abs(x-ring[i])));
  return finish(delta<=1,'largest centre/radius error '+delta.toFixed(3)+' CSS px (limit 1)');
}
