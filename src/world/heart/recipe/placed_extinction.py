"""Numerical material ablations only: no image, renderer or display color."""
import json,sys
import numpy as np
from placed_bed import Canopy,frame,sm
from section_geometry import primary,sha
from section_flights import axes,shape,run

def build():
    c=Canopy();ax,ay,az=axes;ix=np.where((ax>2.8)&(ax<10.5))[0];iy=np.where((ay>-5.)&(ay<3.0))[0]
    x,y=np.meshgrid(ax[ix],ay[iy],indexing='ij');host,l=c.supports(x,y);s,b=frame(x,y);le=[tuple(q[...,None] for q in v) for v in l]
    depth=host[...,None]-az;S,B=s[...,None],b[...,None];a,f,*_=c.material(S,B,depth,le)
    full=np.ix_(ix,iy,np.arange(len(az)))
    def field(q):
        blob=np.zeros(shape,'f');blob[full]=q;return blob
    fields={'full':(field(f),field(a))};zero=np.zeros(shape,'f')
    fields['lipidOff']=(fields['full'][0],zero);fields['veilOff']=(zero,fields['full'][1]);fields['neutral']=(zero,zero)
    # Keep finite support and host/lumen occupancy in the numerical controls;
    # no infinite cylinder of 'material' is introduced into deep tissue.
    hlevels=np.linspace(-.04,1.66,69);depthSupport=sm((depth-.04)/.075)*sm((1.57-depth)/.20)
    for (top,bot,ok) in le:depthSupport*=np.where(ok,sm((np.maximum(top-depth,depth-bot)-.045)/.09),1.)
    plan=sm((x-3.1)/.7)*sm((9.75-x)/.7)*sm((2.1-abs(b))/.6)
    sec0,sec1,*_=c.material(S,B,np.broadcast_to(hlevels,(*x.shape,len(hlevels))),le)
    roi=(x>=4.5)&(x<=8.75)&(abs(b)<=1.30)
    # The depth-only control retains the bed's mean lipid/fiber at each
    # original depth, but removes lateral heterogeneity. Gating again only at
    # outside occupancy is intentionally explicit, not a color renormalization.
    fields['depthOnly']=tuple(field(np.interp(depth,hlevels,q[roi].mean(0),left=0,right=0)*plan[...,None]*(depthSupport>0)) for q in [sec1,sec0])
    near=c.material(s,b,np.full_like(x,.20),l)
    fields['extruded']=tuple(field(q[...,None]*depthSupport) for q in [near[1],near[0]])
    # Stronger secondary surrogate: retain the column's integrated mass but
    # remove its internal order before applying the same boundary exclusions.
    ha=(hlevels>=.05)&(hlevels<=1.25)
    fields['columnMean']=tuple(field(q[:,:,ha].mean(2)[...,None]*depthSupport) for q in [sec1,sec0])
    return c,fields
if __name__=='__main__':
    seed,batch,nb=map(int,sys.argv[1:]);c,fields=build();st=[primary()['daughter'][i] for i in [1,2,3]]
    out={}
    for j,key in enumerate(['full','depthOnly','extruded','lipidOff','veilOff','neutral','columnMean']):
        f,a=fields[key];r=[]
        for i,p in enumerate(st):
            for h,off in enumerate([-.65,0.,.65]):
                r.append(dict(s=p['s'],offsetWidths=off,**run(p,off,'native',c.host,c.lumens[0],f,a,seed+1000*j+10*i+h,batch,nb)))
        out[key]=r
    print(json.dumps(dict(seed=seed,nPerProbe=batch*nb,fullFieldsSHA256=[sha(x.astype('<f4').tobytes()) for x in fields['full']],conditions=out),separators=(',',':')))
