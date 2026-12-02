"""Numerical query API for the frozen intrinsic wall chart; no plan-name API."""
import numpy as np
from mesh import SPEC,EPS,Bins,Sight,coincident
from construct import build

def cuts_sorted(ts):
    a=np.sort(np.clip(np.asarray(ts,dtype=float),0,1))
    return a[np.r_[True,np.diff(a)>1e-10]]

class Chart:
    def __init__(self):
        self.p,self.f,self.ids,self.vertices,self.lf,self.uv,self.construction=build()
        self.bins=Bins(self.uv,self.lf);self.sight=Sight(self.p,self.f)
        self.inv=np.full(len(self.f),-1,dtype=int);self.inv[self.ids]=np.arange(len(self.ids))
        signed=self.construction['vOrientation']*self.bins.den
        self.flipped=signed < -1e-10;self.singular=np.abs(signed)<=1e-10
        self.hi=np.array(SPEC['chartSize'])-1

    def _chart_face(self,uv):
        uv=np.asarray(uv,dtype=float)
        if uv.shape!=(2,) or not np.isfinite(uv).all() or (uv < -EPS).any() or (uv > self.hi+EPS).any():return 'outside-chart',None,None
        candidates=self.bins.candidate(uv)
        for i in candidates[self.singular[candidates]]:
            for a,b in zip(self.bins.tri[i],np.roll(self.bins.tri[i],-1,axis=0)):
                d=b-a;t=np.clip((uv-a)@d/max(d@d,1e-30),0,1)
                if np.linalg.norm(uv-a-t*d)<1e-7:return 'singular-pole',None,None
        ii,w=self.bins.hits(uv)
        if not len(ii):return 'outside-patch-or-hole',None,None
        if self.flipped[ii].any():return 'flipped-facet',None,None
        if self.singular[ii].any():return 'singular-pole',None,None
        if not coincident(self.lf[ii],w):return 'overlapping-uv-sheets',None,None
        return None,int(ii[0]),w[0]

    def to_surface(self,uv):
        why,i,w=self._chart_face(uv)
        if why:return {'ok':False,'reason':why}
        face=int(self.ids[i]);rest=w@self.p[self.f[face]]
        why,_,_=self.sight.visible(rest,face)
        if why:return {'ok':False,'reason':why}
        return {'ok':True,'uv':np.asarray(uv).tolist(),'face':face,'bary':w.tolist(),'rest':rest.tolist()}

    def from_face(self,face,bary):
        w=np.asarray(bary,dtype=float)
        if not isinstance(face,(int,np.integer)) or face<0 or face>=len(self.f) or w.shape!=(3,) or not np.isfinite(w).all() or w.min()< -EPS or abs(w.sum()-1)>EPS:
            return {'ok':False,'reason':'invalid-hit'}
        i=self.inv[face]
        if i<0:return {'ok':False,'reason':'not-on-patch'}
        if self.flipped[i] or self.singular[i]:return {'ok':False,'reason':'invalid-orientation'}
        uv=w@self.uv[self.lf[i]];h=self.to_surface(uv)
        if h['ok'] and np.linalg.norm(h['rest']-w@self.p[self.f[face]])>1e-5:return {'ok':False,'reason':'different-surface'}
        return h

    def from_rest(self,rest):
        p=np.asarray(rest,dtype=float)
        if p.shape!=(3,) or not np.isfinite(p).all():return {'ok':False,'reason':'invalid-rest'}
        why,_,_=self.sight.visible(p)
        if why:return {'ok':False,'reason':why}
        faces,w=self.sight.bins.hits(self.sight.basis@p)
        for j in np.flatnonzero(self.inv[faces]>=0):
            if np.linalg.norm(w[j]@self.p[self.f[faces[j]]]-p)<1e-5:
                # The tiny tolerance checks surface membership; it never
                # searches for or substitutes a nearby face.
                return self.from_face(int(faces[j]),w[j])
        return {'ok':False,'reason':'not-on-patch'}

    def _sight_cuts(self,A,B,face):
        sight=self.sight;X=sight.basis@A;Y=sight.basis@B
        ii,lo,hi,w,s=sight.bins.clipped(X,Y);z=sight.depth[self.f[ii]]
        d0=(w*z).sum(1)-A@sight.n;ds=(s*z).sum(1)-(B-A)@sight.n
        # Split whenever the projected track enters or leaves an occluding
        # triangle or passes a local-sheet depth threshold in its interior.
        ts=[0,1,*lo,*hi]
        for value in [-SPEC['localAmbiguityDepthMm'],-1e-5,0,1e-5]:
            keep=(ii!=face)&(np.abs(ds)>1e-12)
            roots=(value-d0[keep])/ds[keep];ts.extend(roots[(roots>lo[keep])&(roots<hi[keep])])
        return cuts_sorted(ts)

    def measure(self,path):
        path=np.asarray(path,dtype=float)
        if path.ndim!=2 or path.shape[1]!=2 or not (2<=len(path)<=512) or not np.isfinite(path).all() or np.max(np.abs(path))>1e6:raise ValueError('invalid wall polyline')
        chart=surface=covered=0.;reasons=set();faces=set();max_stretch=0.
        for a,b in zip(path,path[1:]):
            d=b-a;L=np.linalg.norm(d);chart+=L
            if L<1e-12:
                h=self.to_surface(a)
                if not h['ok']:reasons.add(h['reason'])
                continue
            _,lo,hi,_,_=self.bins.clipped(a,b)
            ts=[0,1,*lo,*hi]
            for ax in range(2):
                if abs(d[ax])>1e-12:ts.extend((v-a[ax])/d[ax] for v in [0,self.hi[ax]])
            ts=cuts_sorted(ts)
            for t in ts:
                h=self.to_surface(a+t*d)
                if not h['ok']:reasons.add(h['reason'])
            for t0,t1 in zip(ts,ts[1:]):
                why,i,_=self._chart_face(a+(t0+t1)*.5*d)
                if why:reasons.add(why);continue
                face=int(self.ids[i]);tri=self.p[self.f[face]]
                A=self.bins.weights(a+t0*d,i)@tri;B=self.bins.weights(a+t1*d,i)@tri
                ds=B-A;span=L*(t1-t0);R=np.linalg.norm(ds);ss=self._sight_cuts(A,B,face)
                for t in ss:
                    why,_,_=self.sight.visible(A+t*ds,face)
                    if why:reasons.add(why)
                for u,v in zip(ss,ss[1:]):
                    why,_,_=self.sight.visible(A+(u+v)*.5*ds,face)
                    if why:reasons.add(why);continue
                    covered+=span*(v-u);surface+=R*(v-u);max_stretch=max(max_stretch,R/span);faces.add(face)
        return {'complete':not reasons,'chartMm':float(chart),'coveredChartMm':float(covered),'coveredSurfaceMm':float(surface),
                'surfaceMm':None if reasons else float(surface),'deltaMm':None if reasons else float(surface-chart),
                'maxSegmentStretch':float(max_stretch),'facesTraversed':len(faces),'reasons':sorted(reasons)}

    def distortion(self):
        ii=np.flatnonzero(~(self.flipped|self.singular));U=self.uv[self.lf[ii]];P=self.p[self.f[self.ids[ii]]]
        D=np.swapaxes(U[:,1:]-U[:,:1],1,2);E=np.swapaxes(P[:,1:]-P[:,:1],1,2)
        s=np.linalg.svd(E@np.linalg.inv(D),compute_uv=False)
        area=np.linalg.norm(np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]),axis=1)*.5
        def q(values):
            order=np.argsort(values);cdf=np.cumsum(area[order])/area.sum()
            return {k:float(values[order[min(len(order)-1,np.searchsorted(cdf,t))]]) for k,t in [('p01',.01),('p50',.5),('p95',.95),('p99',.99)]}
        return {'scope':'All non-flipped nonsingular constructed triangles, physical-area weighted; before visibility filtering.',
                'flipped':int(self.flipped.sum()),'singular':int(self.singular.sum()),'surfaceMmPerChartMmMinAxis':q(s[:,1]),
                'surfaceMmPerChartMmMaxAxis':q(s[:,0]),'anisotropy':q(s[:,0]/s[:,1]),'areaScale':q(s[:,0]*s[:,1]),
                'maxStretchAnywhere':float(s.max()),'minStretchAnywhere':float(s.min())}
