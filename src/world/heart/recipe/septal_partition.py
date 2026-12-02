"""Original branching open septa; adipose is the carved complement, not a sum
of primitive solids. Image-free local geometry and query-time exact clipping.
"""
import numpy as np
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import spsolve
from section_geometry import Hc,HF,Hc as P,Pc,PF,Dc,DF,chart,daughter,unit
def sm(x):x=np.clip(x,0,1);return x*x*(3-2*x)
cp=chart(daughter);cp=cp[cp[:,0]<12];order=np.argsort(cp[:,0]);cp=cp[order]
def lateral(x,y):return y-np.interp(x,cp[:,0],cp[:,1])

class ExactColumns:
    """Direct barycentric intersections on the original indexed triangles at
    each requested XY. Bins accelerate candidate search; they store NO depths."""
    def __init__(self,pos,faces):
        t=pos[faces];l=t.min(1);u=t.max(1);q=(u[:,0]>=2)&(l[:,0]<=11)&(u[:,1]>=-4.6)&(l[:,1]<=2.6)&(u[:,2]>-8)
        self.tri=t[q];self.ids=np.flatnonzero(q);self.lo=self.tri[:,:,:2].min(1);self.hi=self.tri[:,:,:2].max(1);self.cache={}
    def get(self,x,y):
        sh=x.shape;X=np.asarray(x).reshape(-1);Y=np.asarray(y).reshape(-1);xy=np.c_[X,Y];keys=np.floor(xy/.4).astype(int);bins=keys[:,0]*1000+keys[:,1]+500
        layers=np.full((len(X),8),-np.inf);face=np.full(len(X),-1)
        for key in np.unique(bins):
            ii=np.flatnonzero(bins==key);lo=keys[ii[0]]*.4;hi=lo+.4
            if key not in self.cache:self.cache[key]=np.flatnonzero(((self.lo<=hi)&(self.hi>=lo)).all(1))
            ix=self.cache[key]
            if not len(ix):continue
            t=self.tri[ix];o=t[:,0];f=t[:,1]-o;e=t[:,2]-o;det=f[:,0]*e[:,1]-f[:,1]*e[:,0];det=np.where(abs(det)<1e-13,np.nan,det)
            rel=xy[ii,None,:]-o[None,:,:2];a=(rel[:,:,0]*e[:,1]-rel[:,:,1]*e[:,0])/det;b=(f[:,0]*rel[:,:,1]-f[:,1]*rel[:,:,0])/det
            z=np.where((a>=-1e-9)&(b>=-1e-9)&(a+b<=1.000000001),o[:,2]+a*f[:,2]+b*e[:,2],-np.inf)
            top=z.argmax(1);face[ii]=np.where(np.isfinite(z.max(1)),self.ids[ix[top]],-1);z=np.sort(z,axis=1)[:,::-1]
            last=np.full(len(ii),np.inf);slot=np.zeros(len(ii),int)
            for col in z.T:
                w=np.isfinite(col)&(col<last-1.e-7);assert np.all(slot[w]<8)
                layers[ii[w],slot[w]]=col[w];last[w]=col[w];slot[w]+=1
        return layers.reshape((*sh,8)),face.reshape(sh)

def ceiling(x,b):return .082+.066*sm((b+.85)/1.70)+.025*np.sin(1.8*x+.4*b)
def carve(x,y,h):
    x,y,h=np.broadcast_arrays(x,y,h);b=lateral(x,y);q=x-6.55
    # A warped root runs with the course. Side-specific main partitions end on
    # the root to create T-junctions rather than a stack of parallel pages.
    root=b-(.10+.16*np.sin(1.28*q+.23)+.33*(h-.48)+.09*(h-.48)*q)
    left=root<0
    f0=np.where(left,5.46+.47*b+.22*h+.10*np.sin(2.2*b+h),5.78-.64*b-.24*h+.09*np.cos(1.8*b-h))
    f1=np.where(left,7.20-.38*b-.35*h+.11*np.sin(1.45*b-h),7.32+.41*b+.27*h+.105*np.cos(2.3*b+h))
    slab=(x>=f0).astype(int)+(x>=f1).astype(int);idx=1+3*(~left)+slab
    # One side of the middle bay has a sloping partial shelf ending on root
    # and two forks; genuine over/under pockets in the same XY column.
    middle=(~left)&(slab==1);shelf=h-(.48+.18*b+.105*q+.07*np.sin(1.4*q+1.3*b))
    idx=np.where(middle&(shelf>0),7,idx)
    r=np.abs(root)/1.10;rr=np.minimum(abs(x-f0)/1.26,abs(x-f1)/1.19);r=np.minimum(r,rr)
    r=np.where(middle,np.minimum(r,abs(shelf)/1.08),r)
    # Open, non-parallel laminae have finite thickness; their eroded
    # complement is labeled only within a common organ-like bank.
    lft=-1.24+.12*np.sin(.91*q)-.11*h;rgt=1.30+.12*np.cos(1.37*q+.1)-.13*h
    low=ceiling(x,b)+.025*np.sin(1.12*idx);deep=1.17+.12*np.cos(.91*q-1.6*b)-.12*b+.065*np.sin(idx)
    bounds=[(x-(4.17+.13*b+.12*h))/1.08,((9.00-.12*b-.08*h)-x)/1.07,(b-lft)/1.1,(rgt-b)/1.1,h-low,deep-h]
    d=np.minimum.reduce(bounds)
    wall=.085+.035*(.5+.5*np.sin(.96*q+1.28*h+.6*b))
    # Round junction corners volumetrically, without tracing the surface.
    a=r-wall;beta=.050;dc=np.minimum(a,d)-beta*np.log1p(np.exp(-np.abs(a-d)/beta))
    lipid=sm(dc/.095)*(.84+.075*np.sin(.94*idx+.65*h+.28*q))
    stroma=sm((d+.08)/.10)*sm((wall+.06-r)/.08)
    return lipid,stroma,np.where(lipid>0,idx,0)

class Bed:
    def __init__(self):
        self.native=ExactColumns(P,HF);self.D=ExactColumns(Dc,DF);self.P=ExactColumns(Pc,PF)
        self.exterior=self.native;self.Q=P.copy();self.disp=np.zeros(len(P))
    def columns(self,x,y):
        native=self.native.get(x,y)[0][...,0];top=self.exterior.get(x,y)[0][...,0] if self.exterior is not self.native else native
        return native,top,self.D.get(x,y)[0],self.P.get(x,y)[0]
    def query(self,x,y,z,columns=None):
        # A caller may reuse exact XY intersections for multiple z values on
        # that ray; never reuse intersections from a neighboring grid point.
        n,t,d,p=self.columns(x,y) if columns is None else columns
        if z.ndim>x.ndim:
            x=x[...,None];y=y[...,None];n=n[...,None];t=t[...,None];d=d[...,None,:];p=p[...,None,:]
        a,f,i=carve(x,y,n-z);allowed=np.isfinite(n)&np.isfinite(t)&(t-z>=.035)
        for cross in [d,p]:
            # For these partially open source polygon strips, one-hit rays
            # are conservatively forbidden below their first intersection.
            above=(cross>z[...,None]).sum(-1);touch=(abs(cross-z[...,None])<=.018).any(-1)
            allowed=allowed&((above%2)==0)&~touch
        return np.where(allowed,a,0),np.where(allowed,f,0),np.where(allowed,i,0)
    def deform_host(self):
        x,y,z=P.T;b=lateral(x,y);pre=(x>3.25)&(x<9.78)&(abs(b)<2.06)&(abs(z)<5.)
        ids=np.flatnonzero(pre);cx,cy=x[ids],y[ids];col=self.columns(cx,cy);outer=abs(z[ids]-col[0])<.045;ids=ids[outer]
        cx,cy=x[ids],y[ids];col=self.columns(cx,cy);h=np.linspace(.035,1.51,44);zz=col[0][:,None]-h
        a,f,_=self.query(cx,cy,zz,col)
        # Only bulk material load drives membrane deformation. No ridge height
        # is stamped on a wall or pocket edge. Sheeted stroma restrains bulging.
        mass=np.trapezoid(a*np.exp(-h/.56),h,axis=1);stiff=np.trapezoid(f*np.exp(-h/.43),h,axis=1)
        load=.70*mass/(1.+2.8*stiff);region=np.zeros(len(P),bool);region[ids]=True
        E=np.unique(np.sort(HF[:,[[0,1],[1,2],[2,0]]],axis=2).reshape(-1,2),axis=0);E=E[region[E].any(1)]
        facePos=P[HF];area=np.linalg.norm(np.cross(facePos[:,1]-facePos[:,0],facePos[:,2]-facePos[:,0]),axis=1)/6
        ar=np.bincount(HF.ravel(),weights=np.repeat(area,3),minlength=len(P));rem=np.full(len(P),-1);rem[ids]=np.arange(len(ids))
        w=.50*(ar[E[:,0]]+ar[E[:,1]])/np.maximum(np.sum((P[E[:,1]]-P[E[:,0]])**2,axis=1),.01);j,k=rem[E].T
        L=diags(np.bincount(np.r_[j[j>=0],k[k>=0]],weights=np.r_[w[j>=0],w[k>=0]],minlength=len(ids)))
        ok=(j>=0)&(k>=0);i=np.r_[j[ok],k[ok]];n=np.r_[k[ok],j[ok]];L=L-coo_matrix((np.r_[w[ok],w[ok]],(i,n)),shape=L.shape).tocsr()
        M=diags(ar[ids]);d=spsolve((M+.33**2*L+.12**4*L@diags(1/ar[ids])@L).tocsr(),ar[ids]*load)
        taper=sm((cx-3.25)/.8)*sm((9.78-cx)/.8)*sm((2.06-abs(lateral(cx,cy)))/.78)
        self.disp[ids]=np.maximum(d,0)*taper;self.Q[:,2]+=self.disp;self.exterior=ExactColumns(self.Q,HF);return ids
