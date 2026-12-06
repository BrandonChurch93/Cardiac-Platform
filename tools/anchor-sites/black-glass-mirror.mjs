import {rasterFaces,screenVertices} from './scar-truth-core.mjs';
import {cross,sub,unit} from './model.mjs';

// Independent model of the FI-4 shader. No threshold on tissue height, no screen-space dilation.
const taps=[[0,0],[.42,0],[-.42,0],[0,.70],[0,-.70]];
const clamp=(v,n)=>Math.max(0,Math.min(n-1,v));
// px,py are continuous texel coordinates: integer = centre of that texel.
// Return the nearest centre when occupied (so the chart can name it), -2 for
// blend-only support and -1 for no contributing texel. The texture clamps.
export function fiveTapSource(px,py,w,h,face){
  const centre=clamp(Math.floor(py+.5),h)*w+clamp(Math.floor(px+.5),w);
  if(face[centre]>=0)return centre;
  for(const [dx,dy] of taps){
    const tx=px+dx,ty=py+dy,x0=Math.floor(tx),y0=Math.floor(ty);
    for(let j=0;j<=1;j++)for(let i=0;i<=1;i++){
      if((i&&tx===x0)||(j&&ty===y0))continue; // exactly zero bilinear weight
      if(face[clamp(y0+j,h)*w+clamp(x0+i,w)]>=0)return -2;
    }
  }
  return -1;
}

// The CSS overflow edge is rectangular on the fitted screen. Refuse rather than
// implicitly approximating a curved/masked crop in the live reader.
export function blackGlassMirror({mesh,view,move,planeY,width,height,box,targetSize,clip,receiverSize=[box[2],box[3]],outputSize=[box[2],box[3]]}){
  if(!Array.isArray(targetSize)||targetSize.length!==2||!targetSize.every(v=>Number.isSafeInteger(v)&&v>0))
    throw Error('B needs the size of the actual mirror draw');
  if(!Array.isArray(clip)||clip.length!==4||!clip.every(Number.isFinite))throw Error('B needs the visible canvas clip');
  const [tw,th]=targetSize,[l,t,bw,bh]=box,P=mesh.positions;
  const [rw,rh]=receiverSize;
  if(![l,t,bw,bh,...receiverSize,...outputSize].every(Number.isInteger)||bw!==outputSize[0]||bh!==outputSize[1]||
     rw<bw||rh<bh||rw>2*bw||rh>2*bh)throw Error('B needs the settled integer-aligned, one-device-pixel output and known receiver area resolve');
  let tip=0;for(let i=3;i<P.length;i+=3)if(P[i+1]<P[tip+1])tip=i;
  const tipX=P[tip],tipZ=P[tip+2],eye=view.eyeLocal,frontLen=Math.hypot(eye[0],eye[2]);
  // The target camera is the eye reflected in the floor; its 'up' is
  // reflected too. Its horizontal image is reversed relative to the page.
  const turned=p=>{const [x,y,z]=move?move(p):p;return [x,2*planeY-y,z];};
  const S=screenVertices(mesh,view,turned);
  for(let i=0;i<S.length;i+=3){S[i]=(1-(S[i]-l)/bw)*tw;S[i+1]=(S[i+1]-t)/bh*th;}
  const raster=rasterFaces(mesh,S,tw,th),pixels=raster.face.reduce((n,f)=>n+Number(f>=0),0);

  // Invert the page's projection on the plane through the organ origin:
  // a mm along camera right/up has constant projected size on this plane.
  const forward=unit(sub([0,0,0],eye)),right=unit(cross(forward,[0,1,0])),up=cross(right,forward);
  const o=view.toScreen([0,0,0]),ex=view.toScreen(right)[0]-o[0],ey=view.toScreen(up)[1]-o[1];
  const accepts=(px,py)=>{
    if(px<0||py<0||px>=width||py>=height||px<clip[0]||py<clip[1]||px>=clip[2]||py>=clip[3])return false;
    const u=(px-l)/bw,v=(py-t)/bh;if(!(u>0&&u<1&&v>=0&&v<=1))return false;
    const a=(px-o[0])/ex,b=(py-o[1])/ey,dy=a*right[1]+b*up[1]-eye[1],s=(planeY-eye[1])/dy;
    if(!Number.isFinite(s)||!(s>0)||!(eye[1]>planeY)||!(frontLen>0))return false;
    const x=eye[0]+s*(a*right[0]+b*up[0]-eye[0]),z=eye[2]+s*(a*right[2]+b*up[2]-eye[2]);
    return Math.abs(x)<=180&&Math.abs(z)<=180&&(eye[0]*x+eye[2]*z)/frontLen<91&&Math.abs(x-tipX)<135&&tipZ-z<136;
  };
  const sourceAt=k=>{
    if(!Number.isSafeInteger(k)||k<0||k>=width*height)return -1;
    const px=k%width+.5,py=Math.floor(k/width)+.5;
    if(!accepts(px,py))return -1;
    // At full density the final visitor pass integrates just the receiver
    // cells overlapping this pixel's rectangle. Test those real fragment
    // centres only. Never expand the mirror by a post-process neighbourhood.
    const x=px-l-.5,y=py-t-.5;
    const xa=Math.floor(x*rw/bw),xb=Math.ceil((x+1)*rw/bw)-1,ya=Math.floor(y*rh/bh),yb=Math.ceil((y+1)*rh/bh)-1;
    let best=-1,nearest=Infinity,any=false;
    for(let j=ya;j<=yb;j++)for(let i=xa;i<=xb;i++){
      const u=(i+.5)/rw,v=(j+.5)/rh,sx=l+u*bw,sy=t+v*bh;
      const s=accepts(sx,sy)?fiveTapSource((1-u)*tw-.5,v*th-.5,tw,th,raster.face):-1;
      if(s!==-1)any=true;
      const d=(px-sx)**2+(py-sy)**2;
      if(d<nearest){best=s;nearest=d;}
    }
    return best>=0?best:any?-2:-1;
  };
  return {raster,pixels,sourceAt,accepts,at:k=>{const s=sourceAt(k);return s>=0?2:s===-2?1:0;}};
}
