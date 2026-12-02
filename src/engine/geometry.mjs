// All editable strokes are continuous polylines, not independent point stamps.
export function checkedPaths(paths, size) {
  if (!Array.isArray(paths) || paths.length > 64) throw new RangeError('Expected up to 64 wall strokes');
  for (const path of paths) {
    if (!Array.isArray(path) || path.length < 2 || path.length > 512) throw new RangeError('Invalid stroke length');
    for (const p of path) {
      if (!Array.isArray(p) || p.length !== 2 ||
        p.some((v,i)=>!Number.isFinite(v) || v < 0 || v > size[i]-1)) throw new RangeError('Point outside demo wall');
    }
  }
  return paths;
}

export function distanceSquared(p, a, b) {
  const u=b[0]-a[0], v=b[1]-a[1], denom=u*u+v*v;
  const t=denom ? Math.max(0,Math.min(1,((p[0]-a[0])*u+(p[1]-a[1])*v)/denom)) : 0;
  return (p[0]-a[0]-t*u)**2+(p[1]-a[1]-t*v)**2;
}

export function measurePath(path, gap) {
  const ends=[0];
  for (let i=1;i<path.length;i++) ends.push(ends[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
  const lengthMm=ends.at(-1), intervals=Math.ceil(Math.max(lengthMm,Math.round(lengthMm))/gap);
  if (!intervals) return {lengthMm,points:[path[0].slice()]};
  const points=[]; let i=1;
  for (let j=0;j<=intervals;j++) {
    const s=lengthMm*j/intervals;
    while (i+1<ends.length && ends[i]<s) i++;
    const t=(s-ends[i-1])/(ends[i]-ends[i-1] || 1);
    points.push(path[i].map((v,k)=>path[i-1][k]+t*(v-path[i-1][k])));
  }
  return {lengthMm,points};
}

export function cutMask(paths, spec) {
  const [nx,ny]=spec.size, radius=spec.lineRadiusMm, mask=new Uint8Array(nx*ny);
  for(const path of paths) for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j];
    for(let y=Math.max(0,Math.ceil(Math.min(a[1],b[1])-radius));y<=Math.min(ny-1,Math.floor(Math.max(a[1],b[1])+radius));y++)
      for(let x=Math.max(0,Math.ceil(Math.min(a[0],b[0])-radius));x<=Math.min(nx-1,Math.floor(Math.max(a[0],b[0])+radius));x++)
        if(distanceSquared([x,y],a,b)<=radius*radius) mask[y*nx+x]=1;
  }
  return mask;
}
