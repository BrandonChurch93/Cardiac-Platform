import type * as Three from 'three';
type T3 = typeof Three;
const tau = Math.PI * 2;
const clamp = (x: number, a=0, b=1) => Math.min(b, Math.max(a, x));
const wrap = (i: number, n: number) => (i % n + n) % n;
const band = (x: number) => 1 / (1 + x*x*x*x);

// All surface inputs are computed here. u=.5 is the anterior meridian; v=0 is the apex.
// The expensive tier allocates unique, full-size GPU maps, not a repeated decorative tile.
function grain(x:number, y:number, seed:number) {
  let k = Math.imul(x ^ seed, 1597334677) ^ Math.imul(y, -2048144789);
  k = Math.imul(k ^ (k >>> 16), -1028477387);
  return ((k ^ (k >>> 13)) >>> 0) / 4294967296;
}
function noise(u:number, v:number, n:number, seed:number) {
  let x = u*n, y = v*n, ix = Math.floor(x), iy = Math.floor(y);
  x -= ix; y -= iy;
  x = x*x*(3-2*x); y = y*y*(3-2*y);
  const a=grain(wrap(ix,n),iy,seed), b=grain(wrap(ix+1,n),iy,seed);
  const c=grain(wrap(ix,n),iy+1,seed), d=grain(wrap(ix+1,n),iy+1,seed);
  return (a+(b-a)*x)*(1-y)+(c+(d-c)*x)*y;
}
export function seam(u:number,v:number) {
  const z = Math.cos((u-.5)*tau);
  const trunk = .557 + .037*Math.sin(v*4.3) - .056*v + .021*Math.sin(v*10);
  const cross = .655 + .098*Math.sin((u-.45)*tau*1.6) + .025*Math.cos(u*tau*5);
  const a = band((u-trunk)/( .010+.015*v)) * clamp(v*7) * clamp((.86-v)*9);
  const b = band((v-cross)/(.029+.008*Math.cos(u*11))) * clamp((z+.23)*1.8);
  return Math.max(a,b);
}
export function position(u:number,v:number) : [number,number,number] {
  const t=(u-.5)*tau, lat=(v-.5)*Math.PI;
  const c=Math.max(0,Math.cos(lat)), h=(Math.sin(lat)+1)*.5;
  const a=.73+.46*h;
  const twist=t+.27*(1-h);
  const lobe=1+.040*Math.cos(3*t+.9+2*h)+.028*Math.sin(5*t-4*h);
  const sulcus=seam(u,v)*.042;
  const x = 16.4*(1-h)*(1-h)-5.9*h + Math.sin(twist)*40.7*c*a*(lobe-sulcus);
  const z = -3*h+1.6*(1-h) + Math.cos(twist)*29.2*c*a*(lobe-sulcus);
  return [x, -60+89.5*h+2.7*c*c*Math.sin(t+.5), z];
}
export function bodyMesh(T:T3, long:number, lat:number) {
  const geo=new T.BufferGeometry(), nv=(long+1)*(lat+1);
  const p=new Float32Array(nv*3), normal=new Float32Array(nv*3), uv=new Float32Array(nv*2);
  const count=long*(lat-1)*6;
  const ix=nv>65535 ? new Uint32Array(count) : new Uint16Array(count);
  let i=0, q=0;
  for(let y=0;y<=lat;y++) for(let x=0;x<=long;x++,i++){
    const u=x/long,v=y/lat;
    p.set(position(u,v),i*3); uv[i*2]=u; uv[i*2+1]=v;
    if(x<long && y<lat){
      const a=i,b=a+1,c=a+long+1,d=c+1;
      if(y) {ix[q++]=a;ix[q++]=b;ix[q++]=c;}
      if(y<lat-1) {ix[q++]=b;ix[q++]=d;ix[q++]=c;}
    }
  }
  // Central differences on the already-baked surface. Wrap the seam; no cracks in the normals.
  for(let y=0;y<=lat;y++) for(let x=0;x<=long;x++){
    const i=y*(long+1)+x, ix1=(y*(long+1)+wrap(x+1,long))*3, ix0=(y*(long+1)+wrap(x-1,long))*3;
    const iy1=(Math.min(lat,y+1)*(long+1)+x)*3, iy0=(Math.max(0,y-1)*(long+1)+x)*3;
    const ax=p[ix1]-p[ix0],ay=p[ix1+1]-p[ix0+1],az=p[ix1+2]-p[ix0+2];
    const bx=p[iy1]-p[iy0],by=p[iy1+1]-p[iy0+1],bz=p[iy1+2]-p[iy0+2];
    let nx=ay*bz-az*by, ny=az*bx-ax*bz, nz=ax*by-ay*bx;
    if(y===0||y===lat) {nx=0;ny=y===0?-1:1;nz=0;}
    const d=Math.hypot(nx,ny,nz)||1;
    normal[i*3]=nx/d;normal[i*3+1]=ny/d;normal[i*3+2]=nz/d;
  }
  geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setAttribute('normal',new T.BufferAttribute(normal,3));geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  geo.setIndex(new T.BufferAttribute(ix,1));geo.computeBoundingSphere(); return geo;
}
export function tissueMaps(T:T3, size:number, seed:number) {
  // Bake macro colour, epicardial fat, wetness and fibre direction at ~0.23 mm.
  // Compose pixel-specific high-frequency fibres and microrelief into the final maps.
  const grid=Math.min(size,512), K=6, field=new Float32Array((grid+1)*(grid+1)*K);
  for(let y=0;y<=grid;y++) for(let x=0;x<=grid;x++){
    const u=x/grid,v=y/grid;
    const a=noise(u,v,6,seed),b=noise(u,v,19,seed+7),c=noise(u,v,47,seed+13);
    const relief=.6*a+.3*b+.1*c;
    const fat=clamp(seam(u+(b-.5)*.032,v+(c-.5)*.041)*(.51+.57*b)+.1*c-.18);
    const marbling=.37*a+.28*b+.23*c+.12*noise(u,v,110,seed+17);
    const j=(y*(grid+1)+x)*K;
    field[j]=marbling; field[j+1]=fat; field[j+2]=relief;
    field[j+3]=(.15+v*.54 + .10*Math.sin(tau*u*2) + .045*a)*tau;
    field[j+4]=.22+.43*noise(u,v,31,seed+149)+.17*fat;
    field[j+5]=b*.65+c*.35;
  }
  const atlas=new Uint8Array(size*size*4), normal=new Uint8Array(atlas.length), packed=new Uint8Array(atlas.length);
  const tabN=2048, tab=new Float32Array(tabN);
  for(let i=0;i<tabN;i++)tab[i]=Math.sin(i*tau/tabN);
  const S=(r:number)=>tab[(r|0)&2047];
  for(let y=0;y<size;y++){
    const fy=y*grid/size, gy=fy|0, wy=fy-gy;
    for(let x=0;x<size;x++){
      const fx=x*grid/size,gx=fx|0,wx=fx-gx, i=(gy*(grid+1)+gx)*K, ii=i+(grid+1)*K;
      const w0=(1-wy)*(1-wx),w1=(1-wy)*wx,w2=wy*(1-wx),w3=wy*wx;
      const get=(k:number)=>field[i+k]*w0+field[i+K+k]*w1+field[ii+k]*w2+field[ii+K+k]*w3;
      const m=get(0), fat=get(1),r=get(2),angle=get(3),wet=get(4),l=get(5);
      const micro = grain(x,y,seed+91)-.5;
      const phase=(x/size*81+y/size*52+3.1*r+2.6*S((y/size*1.35+x/size)*2048))*2048;
      const f=S(phase),fine=S(phase*3.03+1150*l), fiber=(f*.65+fine*.35)*(1-.64*fat);
      const moss=clamp((l-.51)*2) * fat;
      const d=(y*size+x)*4;
      atlas[d]=85+82*m+54*fat+7*fiber+5*micro+9*moss;
      atlas[d+1]=21+40*m+58*fat+5*fiber+3*micro+16*moss;
      atlas[d+2]=29+35*m+24*fat+4*fiber+4*(1-r)+3*micro;
      atlas[d+3]=255;
      const relief=(.65*S(phase+512)+.35*S(phase*3.03+1662+1150*l))*(1-fat*.68);
      normal[d]=128+23*relief*S(angle*326+512)+8*micro;
      normal[d+1]=128+21*relief*S(angle*326)+7*micro; normal[d+2]=252; normal[d+3]=255;
      packed[d]=205-55*m+15*fiber;
      packed[d+1]=62+99*wet+16*fiber+9*micro; packed[d+2]=37+129*fat+45*(1-r);
      packed[d+3]=153+67*wet-14*fiber;
    }
  }
  function tex(arr:Uint8Array,srgb=false){
    const t=new T.DataTexture(arr,size,size); if(srgb)t.colorSpace=T.SRGBColorSpace;
    t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.magFilter=T.LinearFilter;
    t.minFilter=T.LinearMipmapLinearFilter; t.generateMipmaps=true;t.needsUpdate=true;return t;
  }
  return {map:tex(atlas,true),normal:tex(normal),packed:tex(packed)};
}

export type Coords = [number,number,number];
// Profile tube follows a centreline. A rolled vessel has a rounded lip AND shaded inner wall,
// not a flat cap on a cylinder. All coordinates remain in rest-world space for coherent motion.
export function tube(T:T3, points:Coords[], radii:number[], rows:number, sides:number, lumen=false, phase=0){
  const c = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),false,'centripetal');
  const frames=c.computeFrenetFrames(rows,false), v=new T.Vector3(), p:number[]=[], uv:number[]=[], ix:number[]=[];
  const rings = Array.from({length:rows+1},(_,i)=>({t:i/rows, radial:1, offset:0}));
  if(lumen) rings.push({t:1,radial:.97,offset:.46},{t:1,radial:.90,offset:.66},{t:1,radial:.79,offset:.14},{t:1,radial:.76,offset:-.75},{t:.94,radial:.74,offset:0},{t:.84,radial:.69,offset:0},{t:.78,radial:.04,offset:0});
  for(let j=0;j<rings.length;j++){
    const {t,radial,offset}=rings[j];const pt=c.getPointAt(t),k=Math.min(rows,Math.round(t*rows)), d=t*(radii.length-1),lo=d|0;
    const rr=(radii[lo]+((radii[lo+1]??radii[lo])-radii[lo])*(d-lo))*radial;
    for(let i=0;i<=sides;i++){
      const a=i/sides*tau,rad=rr*(1+.049*Math.cos(3*a+phase+t*4)+.036*Math.sin(5*a+phase-t));
      v.copy(pt).addScaledVector(frames.normals[k],rad*Math.cos(a)).addScaledVector(frames.binormals[k],rad*Math.sin(a)*.89);
      v.addScaledVector(frames.tangents[k],offset+.42*Math.pow(t,6)*Math.sin(3*a+phase)*Math.min(1,rr*.2));
      p.push(v.x,v.y,v.z);uv.push(i/sides,t);
      if(j<rings.length-1&&i<sides){const a=j*(sides+1)+i,b=a+1,d=b+sides+1,c=d-1;ix.push(a,b,c,b,d,c);}
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  if(lumen){g.addGroup(0,(rows+2)*sides*6,0);g.addGroup((rows+2)*sides*6,ix.length-(rows+2)*sides*6,1);}
  return g;
}
