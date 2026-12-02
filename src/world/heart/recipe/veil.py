"""Sparse fascial fans and azimuthally stretched lipid septa, drawn from seed."""
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from lamina import pack

def build():
    rng=np.random.default_rng(20261201);N=1024;L=32.;tau=2*np.pi
    yy,xx=np.mgrid[0:N,0:N]*L/N;skin=np.zeros((N,N));yarn=np.zeros_like(skin)
    delta=lambda x:(x+L/2)%L-L/2
    # Each fan is a group of wisps spanning an elongated veil. Most of the
    # sheet has no embossed fibres. The wisps have shared attachments but do
    # not close into a homogeneous net or receive uniformly hard reflection.
    for j in range(34):
        x,y=rng.uniform(0,L,2);a=.12+.48*np.sin(y/L*tau)+rng.uniform(-.6,.6)
        c,s=np.cos(a),np.sin(a);length=rng.uniform(2.4,8.5);span=rng.uniform(.36,1.9)
        tx,ty=delta(xx-x),delta(yy-y);u=tx*c+ty*s;v=-tx*s+ty*c
        bend=rng.uniform(-1.6,1.6);v-=bend*np.cos(np.clip(u/length,-1.,1.)*np.pi/2)
        skin=np.maximum(skin,rng.uniform(.31,1.)*np.exp(-2.*(u/length)**2-1.6*(v/span)**2))
        for k in range(rng.integers(6,19)):
            T=np.linspace(0,1,int(length*N/L*2));w=np.sin(np.pi*T)
            st=rng.uniform(-.44,.15);en=rng.uniform(.42,1.);U=length*(st+(en-st)*T-.21)
            V=bend*np.cos(U/length*np.pi/2)+rng.uniform(-.8,1.)*span*w**1.25+.10*np.sin(7*T+rng.uniform(0,tau))
            X=(x+U*c-V*s)*N/L;Y=(y+U*s+V*c)*N/L
            ix=np.floor(X).astype(int);iy=np.floor(Y).astype(int);dx=X-ix;dy=Y-iy
            weight=w**.65*rng.uniform(.22,1.)
            for h,g,f in [(0,0,(1-dx)*(1-dy)),(1,0,dx*(1-dy)),(0,1,(1-dx)*dy),(1,1,dx*dy)]:
                np.add.at(yarn,((iy+g)%N,(ix+h)%N),weight*f)
    fine=nd.gaussian_filter(yarn,.90,mode='wrap');wide=nd.gaussian_filter(yarn,3.8,mode='wrap')
    # A warped cellular pair-distance is sampled only within actual adipose.
    u=(xx+1.4*np.sin(tau*yy/L)+.55*np.sin(tau*(2*xx-yy)/L))%L
    v=(yy+.83*np.sin(tau*(xx+yy)/L)+.32*np.sin(tau*(xx-3*yy)/L))%L
    d=cKDTree(rng.uniform(0,L,(97,2)),boxsize=L).query(np.stack([u,v],-1),k=2)[0]
    sept=np.exp(-((d[:,:,1]-d[:,:,0])/.19)**2)
    pack('membrane.field',np.stack([1-np.exp(-2.2*fine),np.clip(skin+.15*wide,0,1),sept,np.ones_like(sept)],-1))
if __name__=='__main__':build()
