import pin from './pin.json' with {type:'json'};
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>a.map(v=>v/Math.hypot(...a));
const det=(x,y,X,Y)=>x*Y-y*X;
const mix3=(v,w)=>[0,1,2].map(k=>w.reduce((sum,t,i)=>sum+t*v[i][k],0));
const valid=(p,n)=>p!=null&&p.length===n&&Array.from(p).every(Number.isFinite);
const no=reason=>({ok:false,reason});
const eps=1e-8, hitMm=1e-5;
const hash=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');
export const registrationPin=Object.freeze({mesh:pin.mesh,space:pin.space,glbSha256:pin.glbSha256,
  positionsSha256:pin.positionsSha256,indicesSha256:pin.indicesSha256});

export async function registerExterior({positions,indices}){
  if(!(positions instanceof Float32Array)||positions.length!==74734*3||
     !(indices instanceof Uint32Array)||indices.length!==149500*3)
    throw Error('Unsupported indexed rest exterior');
  // Snapshot before hashing so later renderer edits cannot silently move anchors.
  const P=positions.slice(),I=indices.slice();
  const [hp,hi]=await Promise.all([hash(P),hash(I)]);
  if(hp!==pin.positionsSha256||hi!==pin.indicesSha256)throw Error('Exterior geometry hash mismatch');
  const norm=unit(pin.normalDirection),east=unit(cross([0,1,0],norm)),up=cross(norm,east);
  const angle=(pin.rollDeg??0)*Math.PI/180,u=east.map((t,i)=>Math.cos(angle)*t+Math.sin(angle)*up[i]),v=cross(norm,u);
  const project=r=>{const d=sub(r,pin.originMm);return [dot(d,u)+pin.chartOrigin[0],dot(d,v)+pin.chartOrigin[1],dot(d,norm)];};
  const vertex=i=>Array.from(P.subarray(i*3,i*3+3));
  const projected=new Float64Array(P.length);
  for(let i=0;i<P.length/3;i++)projected.set(project(vertex(i)),i*3);
  const [x0,y0,x1,y1]=pin.boundsUV,b=pin.binMm,cols=Math.floor((x1-x0)/b)+1,rows=Math.floor((y1-y0)/b)+1;
  const bins=Array.from({length:cols*rows},()=>[]);
  const binX=x=>Math.max(0,Math.min(cols-1,Math.floor((x-x0)/b)));
  const binY=y=>Math.max(0,Math.min(rows-1,Math.floor((y-y0)/b)));
  const ids=f=>Array.from(I.subarray(3*f,3*f+3));
  for(let f=0;f<I.length/3;f++){
    const [a,c,d]=ids(f).map(i=>3*i),loX=Math.min(projected[a],projected[c],projected[d]),hiX=Math.max(projected[a],projected[c],projected[d]),
      loY=Math.min(projected[a+1],projected[c+1],projected[d+1]),hiY=Math.max(projected[a+1],projected[c+1],projected[d+1]);
    if(hiX<x0||loX>x1||hiY<y0||loY>y1)continue;
    for(let y=binY(loY);y<=binY(hiY);y++)for(let x=binX(loX);x<=binX(hiX);x++)bins[y*cols+x].push(f);
  }
  const out=(x,y)=>x<x0-eps||x>x1+eps||y<y0-eps||y>y1+eps;
  const issued=new WeakSet();
  function faceHit(f,x,y){
    const indices=ids(f),[a,c,d]=indices.map(i=>3*i);
    const dx1=projected[c]-projected[a],dy1=projected[c+1]-projected[a+1],dx2=projected[d]-projected[a],dy2=projected[d+1]-projected[a+1];
    const den=det(dx1,dy1,dx2,dy2);if(Math.abs(den)<1e-12)return null;
    const dx=x-projected[a],dy=y-projected[a+1];
    const w1=det(dx,dy,dx2,dy2)/den,w2=det(dx1,dy1,dx,dy)/den,bary=[1-w1-w2,w1,w2];
    if(Math.min(...bary)<-eps)return null;
    const verts=indices.map(vertex),rest=mix3(verts,bary),n=cross(sub(verts[1],verts[0]),sub(verts[2],verts[0]));
    return {faceIndex:f,indices,bary,rest,depth:projected[a+2]*bary[0]+projected[c+2]*w1+projected[d+2]*w2,
      facing:dot(n,norm)/Math.hypot(...n)};
  }
  function resolve(uv){
    if(!valid(uv,2)||out(...uv))return no('outside-chart');
    const [x,y]=uv,hits=[];
    for(const f of bins[binY(y)*cols+binX(x)]){const h=faceHit(f,x,y);if(h)hits.push(h);}
    if(!hits.length)return no('ray-miss');
    hits.sort((a,b)=>b.depth-a.depth||a.faceIndex-b.faceIndex);
    const h=hits[0],[lo,hi]=pin.depthBoundsMm;
    if(h.depth<lo||h.depth>hi||h.rest.some((q,i)=>q<pin.xyzBoundsMm[i][0]||q>pin.xyzBoundsMm[i][1]))return no('outside-patch');
    // Closed shell: its far-side crossing is expected, but no second local
    // sheet in the actual patch slab may be silently sorted away.
    const top=hits.filter(p=>Math.abs(p.depth-h.depth)<=hitMm);
    if(hits.some(p=>p.depth>=lo&&h.depth-p.depth>hitMm))return no('ambiguous-sheet');
    const sharedOnEdge=(a,b)=>{if(a.faceIndex===b.faceIndex)return true;
      const ai=a.indices.filter((_,i)=>a.bary[i]>eps),bi=b.indices.filter((_,i)=>b.bary[i]>eps);
      return ai.length>0&&ai.length<=2&&ai.length===bi.length&&ai.every(i=>bi.includes(i));};
    if(top.some(p=>!sharedOnEdge(h,p)))return no('ambiguous-sheet');
    if(top.some(p=>p.facing<=0))return no('back-face');
    if(top.some(p=>p.facing<pin.minFacingCosine))return no('grazing-face');
    top.sort((a,b)=>a.faceIndex-b.faceIndex);
    const {faceIndex,indices,bary,rest}=top[0];
    const answer=Object.freeze({ok:true,faceIndex,indices:Object.freeze(indices),bary:Object.freeze(bary),
      rest:Object.freeze(rest),uv:Object.freeze([x,y]),equivalentFaces:Object.freeze(top.map(p=>p.faceIndex))});
    issued.add(answer);return answer;
  }
  function fromRest(p){
    if(!valid(p,3))return no('invalid-rest');
    const q=project(p),a=resolve(q.slice(0,2));if(!a.ok)return a;
    return Math.hypot(...sub(p,a.rest))<=hitMm?a:no('not-on-surface');
  }
  const isFace=f=>Number.isInteger(f)&&f>=0&&f<I.length/3;
  function fromFace(faceIndex,bary){
    if(!isFace(faceIndex)||!valid(bary,3)||Math.min(...bary)<-eps||Math.abs(bary.reduce((s,n)=>s+n,0)-1)>eps)return no('invalid-hit');
    const vs=ids(faceIndex).map(vertex),n=cross(sub(vs[1],vs[0]),sub(vs[2],vs[0]));
    if(dot(n,norm)<=0)return no('back-face');
    const a=fromRest(mix3(vs,bary));return a.ok&&!a.equivalentFaces.includes(faceIndex)?no('different-face'):a;
  }
  function fromDeformedFace(faceIndex,point,vertices,rayDirection){
    if(!isFace(faceIndex)||!valid(point,3)||!valid(rayDirection,3)||!Array.isArray(vertices)||
      vertices.length!==3||!vertices.every(p=>valid(p,3))||Math.hypot(...rayDirection)<1e-12)return no('invalid-hit');
    const [a,b,c]=vertices,e=sub(b,a),f=sub(c,a),n=cross(e,f),n2=dot(n,n);
    if(n2<=1e-20)return no('degenerate-face');
    if(dot(n,rayDirection)>=0)return no('back-face');
    const d=sub(point,a),w1=dot(cross(d,f),n)/n2,w2=dot(cross(e,d),n)/n2,bary=[1-w1-w2,w1,w2];
    if(Math.hypot(...sub(point,mix3(vertices,bary)))>hitMm)return no('not-on-surface');
    return fromFace(faceIndex,bary);
  }
  function attached(anchor,deformOrVertices){
    if(!anchor?.ok)throw Error('Expected a valid rest anchor');
    if(!issued.has(anchor))throw Error('Restore saved anchors with fromFace before using this registration');
    const ii=ids(anchor.faceIndex),vs=typeof deformOrVertices==='function'
      ? ii.map(i=>deformOrVertices(vertex(i),i)) : deformOrVertices;
    if(!Array.isArray(vs)||vs.length!==3||!vs.every(p=>valid(p,3)))throw Error('Expected three finite deformed triangle vertices');
    return mix3(vs,anchor.bary);
  }
  function measureStroke(path){
    if(!Array.isArray(path)||path.length<2||path.length>512||path.some(p=>!valid(p,2)||p.some(n=>Math.abs(n)>1e6)))throw Error('Expected a finite wall polyline');
    let chartMm=0,coveredChartMm=0,coveredSurfaceMm=0,maxLocalStretch=0;const rejected=new Set(),faces=new Set();
    for(let k=1;k<path.length;k++){
      const a=path[k-1],z=path[k],dx=z[0]-a[0],dy=z[1]-a[1],L=Math.hypot(dx,dy);chartMm+=L;
      if(!L){const h=resolve(a);if(!h.ok)rejected.add(h.reason);continue;}
      const cuts=[0,1],records=[],candidate=new Set();
      const add=t=>{if(t>0&&t<1)cuts.push(t);};
      const at=t=>[a[0]+t*dx,a[1]+t*dy];
      if(dx){add((x0-a[0])/dx);add((x1-a[0])/dx);}
      if(dy){add((y0-a[1])/dy);add((y1-a[1])/dy);}
      for(let y=binY(Math.min(a[1],z[1]));y<=binY(Math.max(a[1],z[1]));y++)
        for(let x=binX(Math.min(a[0],z[0]));x<=binX(Math.max(a[0],z[0]));x++)
          for(const f of bins[y*cols+x])candidate.add(f);
      for(const f of candidate){
        const [i,j,l]=ids(f).map(s=>s*3),ex=projected[j]-projected[i],ey=projected[j+1]-projected[i+1],
          fx=projected[l]-projected[i],fy=projected[l+1]-projected[i+1],den=det(ex,ey,fx,fy);
        if(Math.abs(den)<1e-12)continue;
        const w=t=>{const [x,y]=at(t),one=det(x-projected[i],y-projected[i+1],fx,fy)/den,
          two=det(ex,ey,x-projected[i],y-projected[i+1])/den;return [1-one-two,one,two];};
        const wa=w(0),wb=w(1);let enter=0,exit=1;
        for(let q=0;q<3;q++){const slope=wb[q]-wa[q];if(Math.abs(slope)<1e-13){if(wa[q]<-eps)exit=-1;}
          else if(slope>0)enter=Math.max(enter,-wa[q]/slope);else exit=Math.min(exit,-wa[q]/slope);}
        if(enter>exit+1e-11||exit<0||enter>1)continue;
        add(enter);add(exit);
        const zz=[i,j,l].map(id=>projected[id+2]),depth=dot(wa,zz),slope=dot(wb,zz)-depth;
        records.push({enter,exit,depth,slope});
        const limits3=pin.xyzBoundsMm.map((limits,k)=>{const axis=[i,j,l].map(id=>P[id+k]),val=dot(wa,axis);
          return [val,dot(wb,axis)-val,limits];});
        for(const [val,d,limits] of [[depth,slope,pin.depthBoundsMm],...limits3])
          if(Math.abs(d)>1e-12)for(const lim of limits){const t=(lim-val)/d;if(t>enter&&t<exit)add(t);}
      }
      // Include order swaps of overlapping projected triangles, not just
      // triangle edges. Never bridge a narrow rejected interval with a chord.
      for(let i=0;i<records.length;i++)for(let j=0;j<i;j++){
        const p=records[i],q=records[j],delta=p.slope-q.slope;
        if(Math.abs(delta)>1e-12){const t=(q.depth-p.depth)/delta;
          if(t>Math.max(q.enter,p.enter)&&t<Math.min(p.exit,q.exit))add(t);}
      }
      cuts.sort((p,q)=>p-q);
      const ts=cuts.filter((t,i)=>!i||t-cuts[i-1]>1e-10);
      for(const t of ts){const h=resolve(at(t));if(!h.ok)rejected.add(h.reason);}
      for(let j=1;j<ts.length;j++){
        const lo=ts[j-1],hi=ts[j],m=resolve(at((lo+hi)/2));if(!m.ok){rejected.add(m.reason);continue;}
        const A=faceHit(m.faceIndex,...at(lo)),B=faceHit(m.faceIndex,...at(hi));
        if(!A||!B){rejected.add('unresolved-edge');continue;}
        const length=Math.hypot(...sub(A.rest,B.rest)),span=L*(hi-lo);
        coveredChartMm+=span;coveredSurfaceMm+=length;maxLocalStretch=Math.max(maxLocalStretch,length/span);faces.add(m.faceIndex);
      }
    }
    const complete=!rejected.size;
    return {complete,chartMm,coveredChartMm,coveredSurfaceMm,surfaceMm:complete?coveredSurfaceMm:null,
      deltaMm:complete?coveredSurfaceMm-chartMm:null,maxLocalStretch,faces:faces.size,reasons:[...rejected].sort()};
  }
  return {toSurface:resolve,fromRest,fromFace,fromDeformedFace,attached,measureStroke,frame:{origin:[...pin.originMm],u:[...u],v:[...v],norm:[...norm]},
    mesh:pin.mesh,glbSha256:pin.glbSha256,boundsUV:[...pin.boundsUV]};
}
