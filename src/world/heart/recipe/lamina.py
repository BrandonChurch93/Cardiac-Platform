"""Original seamless connective tissue field: rasterized streamlines, not photography."""
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
import zlib, struct
ROOT=Path(__file__).resolve().parents[1]
def pack(name,a):
    a=np.asarray(np.clip(a,0,1)*255+.5,dtype='u1')
    (ROOT/name).write_bytes(struct.pack('<HH',a.shape[1],a.shape[0])+zlib.compress(a.tobytes(),9))
def build():
    rng=np.random.default_rng(20261201);N=1024;L=27.;tau=2*np.pi
    fields=[]
    # Each fibre is an independent, finite streamline. The smooth turning
    # field has local bundles and bifurcating families, not horizontal bands.
    for mode,count in [(0,4200),(1,1250)]:
        x=rng.random(count)*L;y=rng.random(count)*L
        initial=rng.normal(0,.27,count);length=rng.uniform(.8,6.8,count)*(1. if mode==0 else .78)
        ampli=rng.uniform(.35,1.3,count);phase=rng.uniform(0,tau,count);orient=rng.choice([-1,1],count)
        buf=np.zeros((N,N));step=.037
        for i in range(int(length.max()/step)+1):
            s=i*step;active=s<length
            if not np.any(active):break
            u=tau*x/L;v=tau*y/L
            a=(.14+.62*np.sin(v+.35*np.sin(u))+.48*np.cos(u+2*v)+.26*np.sin(2*u-v)
               +.21*np.sin(2*u+3*v)+initial+.12*np.sin(s*1.72+phase))
            if mode:a=-.56*a+.85+.37*np.sin(u-v+phase*.14)
            a+=.055*np.sin(5.1*s+phase)
            x+=step*np.cos(a)*orient;y+=step*np.sin(a)*orient
            X=x*N/L;Y=y*N/L;ix=np.floor(X).astype(int);iy=np.floor(Y).astype(int);dx=X-ix;dy=Y-iy
            w=ampli*np.sin(np.pi*np.clip(s/length,0,1))**.61*active
            for h,k,m in [(0,0,(1-dx)*(1-dy)),(1,0,dx*(1-dy)),(0,1,(1-dx)*dy),(1,1,dx*dy)]:
                np.add.at(buf,((iy+k)%N,(ix+h)%N),w*m)
        b=nd.gaussian_filter(buf,.70 if mode==0 else .91,mode='wrap')
        # Open interstices; a few thicker collagen bundles sit under finer wisps.
        fields.append(1-np.exp(-(2.15 if mode==0 else 2.45)*b))
    y,x=np.mgrid[0:N,0:N]/N*L
    xx=(x+.79*np.sin(tau*y/L)+.29*np.sin(tau*(2*x+y)/L))%L
    yy=(y+.48*np.sin(tau*(x-y)/L)+.22*np.sin(tau*3*x/L))%L
    centers=rng.random((170,2))*L
    dd=cKDTree(centers,boxsize=L).query(np.stack([xx,yy],axis=-1),k=2)[0]
    sept=np.exp(-((dd[:,:,1]-dd[:,:,0])/.18)**2)
    packed=np.stack([fields[0],fields[1],sept,np.ones_like(sept)],axis=-1)
    pack('membrane.field',np.round(np.clip(packed,0,1)*37)/37)
if __name__=='__main__':build()
