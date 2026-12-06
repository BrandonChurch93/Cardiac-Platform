// Working-tree optical study. This is a light distribution INSIDE the
// registered pathways, not a second propagation model. Each emitter inherits
// the corresponding valid outer-wall texture's arrival, never an authored time.
import config from '../../config/showcase.json';
import spec from '../engine/wall.json';
import type * as Three from 'three';
type XY=[number,number];
const R=3;
export function opticalStudy(T:typeof Three,raw:Uint8Array,w:number,h:number,tick:number,scar:ArrayLike<number>){
  const W=w*R,H=h*R,pixels=new Uint8Array(2*W*H);
  // Absorb scattered light through a broad neighbourhood, not at a cell edge.
  // This is optical attenuation only; it is never used to test activation.
  const absorb=new Float32Array(w*h),transmit=new Float32Array(W*H);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let total=0,dense=0;for(let j=-7;j<=7;j++)for(let i=-7;i<=7;i++){
      const a=x+i,b=y+j;if(a<0||b<0||a>=w||b>=h)continue;
      const k=Math.exp(-(i*i+j*j)/19);total+=k;if(scar[4*(a+b*w)]>0)dense+=k;
    }const t=Math.max(0,Math.min(1,dense/total/.78));absorb[x+y*w]=1-.965*t*t*(3-2*t);
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=Math.max(0,(x+.5)/R-.5),v=Math.max(0,(y+.5)/R-.5),a=Math.floor(u),b=Math.floor(v),fx=u-a,fy=v-b;
    const at=(i:number,j:number)=>absorb[Math.min(w-1,i)+w*Math.min(h-1,j)];
    transmit[x+y*W]=(1-fy)*((1-fx)*at(a,b)+fx*at(a+1,b))+fy*((1-fx)*at(a,b+1)+fx*at(a+1,b+1));
  }
  const map=new T.DataTexture(pixels,W,H,T.RGFormat,T.UnsignedByteType);
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
  const points=collectEmitters(raw,w,h,tick);
  return opticalFrames(map,pixels,W,H,transmit,points);
}

/** Place the optical samples. The arrival field is their only clock. */
export function collectEmitters(raw:Uint8Array,w:number,h:number,tick:number){
  const points:{x:number;y:number;t:number;radius:number;gain:number;scatter:number;nearReturn:number;turn:number}[]=[];
  const index=(x:number,y:number)=>x>=0&&x<w&&y>=0&&y<h?4*(x+y*w):-4;
  const put=(x:number,y:number,radius:number,gain:number,nearReturn=0,turn=0)=>{
    const u=Math.round(x),v=Math.round(y),o=index(u,v),tag=raw[o+3];if(!tag)return;
    const time=(i:number)=>tick*(raw[i]+256*raw[i+1]+65536*raw[i+2]);
    const ax=Math.abs(x-u),ay=Math.abs(y-v),xx=u+Math.sign(x-u),yy=v+Math.sign(y-v);
    const ox=index(xx,v),oy=index(u,yy),oxy=index(xx,yy),t=time(o);
    const tx=raw[ox+3]===tag?time(ox):t,ty=raw[oy+3]===tag?time(oy):t;
    const txy=raw[oxy+3]===tag&&(raw[ox+3]===tag||raw[oy+3]===tag)?time(oxy):.5*(tx+ty);
    const side=Math.max(0,Math.min(1,(x-spec.healthySlabLastX+2)/8));
    points.push({x:(x+.5)*R-.5,y:(y+.5)*R-.5,t:(1-ay)*((1-ax)*t+ax*tx)+ay*((1-ax)*ty+ax*txy),radius,gain,scatter:1-.56*side*side*(3-2*side),nearReturn,turn});
  };
  const curve=(fn:(s:number)=>XY,length:number,r:number,g:number)=>{
    const n=Math.max(2,Math.ceil(length*5));for(let i=0;i<=n;i++){const [x,y]=fn(i/n);put(x,y,r,g);}
  };
  const blend=(a:XY,b:XY,t:number):XY=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const line=(a:XY,b:XY,r:number,g:number)=>curve(s=>blend(a,b,s),Math.hypot(a[0]-b[0],a[1]-b[1]),r,g);
  const rounded=(a:XY[],r:number,g:number,shortNearReturn=false)=>{
    const add=(x:number,y:number)=>{
      let bend=1;
      if(r<.18)for(let i=1;i<a.length-1;i++){
        const dist=Math.min(1,Math.hypot(x-a[i][0],y-a[i][1])/2.9);
        bend=Math.min(bend,.25+.75*dist*dist*(3-2*dist));
      }
      // The first loop's transverse weak return is real. Only its optical
      // head is shorter: otherwise its successive arrivals read as one bar.
      // Blend into each adjacent leg through the existing rounded bend.
      const end=shortNearReturn?Math.max(0,Math.min(1,1-Math.abs(x-a[1][0])/1.35)):0;
      const turn=shortNearReturn?Math.max(0,Math.min(1,(3.25-Math.hypot(x-a[2][0],y-a[2][1]))/2.25)):0;
      put(x,y,r,g*bend,end*end*(3-2*end),turn*turn*(3-2*turn));
    };
    const segment=(fn:(s:number)=>XY,len:number)=>{const n=Math.max(2,Math.ceil(len*4));for(let i=0;i<=n;i++){const [x,y]=fn(i/n);add(x,y);}};
    const straight=(a:XY,b:XY)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
      segment(s=>{const [x,y]=blend(a,b,s),offset=r<.18?.15*Math.sin(Math.PI*s)**2*Math.sin(2*Math.PI*s):0;
        return [x-dy*offset/(l||1),y+dx*offset/(l||1)];},l);};
    let from=a[0];for(let j=1;j<a.length-1;j++){
      const b=a[j],c=a[j+1],p=a[j-1];
      const inset=(v:XY)=>blend(b,v,Math.min(.48,1.75/Math.max(.001,Math.hypot(v[0]-b[0],v[1]-b[1]))));
      const enter=inset(p),leave=inset(c);straight(from,enter);
      segment(s=>blend(blend(enter,b,s),blend(b,leave,s),s),2.6);from=leave;
    }straight(from,a[a.length-1]);
  };
  // The main healthy limb follows the middle of the *placed* low-column strip.
  const spine:XY[]=[];
  for(let y=0;y<h;y++){let lo=Infinity,hi=-Infinity;for(let x=0;x<=spec.healthySlabLastX;x++)if(raw[index(x,y)+3]===1){lo=Math.min(lo,x);hi=x;}
    if(hi-lo>=1)spine.push([lo+(hi-lo)*(.52+.20*Math.sin(y*.12)),y]);}
  if(spine.length>1)rounded(spine,.57,1);
  spec.channels.forEach((s,k)=>{
    const shape=config.cases.wren.channels[k],[x,y]=s.start,L=shape.length.value,width=shape.width.value;
    const end=x+L-1,begin=x-1,far=end+1;
    // Inside the wide part, a gently bowed line. Both ends meet the actual
    // medial row and the material itself still checks the exact valid cell.
    curve(f=>[begin+(far-begin)*f,y+.24*width*Math.sin(Math.PI*f)**2*Math.sin(Math.PI*(1.55*f+.1))],L+3,.26,1);
    const root=spine.find(p=>p[1]===y)?.[0]??spec.healthySlabLastX;
    curve(f=>[root+(begin-root)*f,y+.26*Math.sin(Math.PI*2*f)],begin-root,.20,.63);
    rounded([[begin,y],[begin-2,y],[begin-2,s.returnY],[far+2,s.returnY],[far+2,y],[far,y]],.16,.52,k===0);
  });
  return points;
}

function opticalFrames(map:Three.DataTexture,pixels:Uint8Array,W:number,H:number,transmit:Float32Array,points:ReturnType<typeof collectEmitters>){
  const lut=Float32Array.from({length:2049},(_,i)=>Math.exp(-i*8/2048));
  const gauss=(q:number)=>q>=8?0:lut[q*256|0];
  const bloom=new Float32Array(W*H),tmp=new Float32Array(W*H);
  const boxBlur=(r:number)=>{
    const scale=1/(2*r+1);
    for(let y=0;y<H;y++){const row=y*W;let v=0;for(let i=0;i<=r;i++)v+=bloom[row+i];
      for(let x=0;x<W;x++){tmp[row+x]=v*scale;if(x>=r)v-=bloom[row+x-r];if(x+r+1<W)v+=bloom[row+x+r+1];}}
    for(let x=0;x<W;x++){let v=0;for(let i=0;i<=r;i++)v+=tmp[x+i*W];
      for(let y=0;y<H;y++){bloom[x+y*W]=v*scale;if(y>=r)v-=tmp[x+(y-r)*W];if(y+r+1<H)v+=tmp[x+(y+r+1)*W];}}
  };
  let last=NaN;
  const smooth=(x:number)=>{const a=Math.max(0,Math.min(1,x));return a*a*(3-2*a);};
  return {map,draw(ms:number){if(ms===last)return;last=ms;pixels.fill(0);bloom.fill(0);
    for(const s of points){
      const age=ms-s.t;if(age<=0||age>=240)continue;
      const returnLimb=s.radius<.18;
      const healthy=s.radius>.4;
      let a=returnLimb?smooth(age/35)*(1-smooth((age-35)/49)):
        smooth(age/48)*(healthy?(.74*(1-smooth((age-48)/108))+.26*(1-smooth((age-64)/176))):(1-smooth((age-48)/108)));
      let hotGain=s.gain;
      if(s.nearReturn>0){
        const head=smooth(age/9)*(1-smooth((age-9)/15));
        a+=.94*s.nearReturn*(head-a);
        // Keep the migrating tip visible around the inscribed bend, not the
        // full trailing corner. The broad scattering seed is deliberately unchanged.
        hotGain+=(.52-s.gain)*.62*s.nearReturn*head;
      }
      if(s.turn>0){
        // The short tip must turn onto the outgoing limb before fading into
        // its slower shoulder. Never hold the entire bent trace at high gain.
        const head=smooth(age/13)*(1-smooth((age-13)/22));
        a=Math.max(a,s.turn*head);
        hotGain=Math.max(hotGain,s.gain+(.52-s.gain)*s.turn*head);
      }
      const tail=smooth(age/38)*(1-smooth((age-45)/195));
      if(tail<.004)continue;
      const core=R*s.radius*(.45+.55*Math.sqrt(a)),seed=R*.78;
      const bounds=2.8*seed,dx0=Math.max(0,Math.floor(s.x-bounds)),dx1=Math.min(W-1,Math.ceil(s.x+bounds));
      const ci=.5/(core*core),hi=.5/(seed*seed);
      for(let y=Math.max(0,Math.floor(s.y-bounds));y<=Math.min(H-1,Math.ceil(s.y+bounds));y++){
        const yy=(y-s.y)**2;for(let x=dx0;x<=dx1;x++){
          const d=yy+(x-s.x)**2,k=2*(x+y*W);
          const hot=255*a*hotGain*gauss(d*ci),warm=tail*s.gain*s.scatter*gauss(d*hi);
          if(hot>pixels[k])pixels[k]=hot;if(warm>bloom[k/2])bloom[k/2]=warm;
        }
      }
    }boxBlur(7);boxBlur(8);boxBlur(9);
    for(let i=0;i<bloom.length;i++)pixels[2*i+1]=Math.min(255,255*3.1*bloom[i]*transmit[i]);
    map.needsUpdate=true;
  },dispose(){map.dispose();}};
}
