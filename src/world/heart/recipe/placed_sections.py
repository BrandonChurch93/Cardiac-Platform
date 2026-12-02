"""Numerical pre-registered primary or withheld cutting planes. Text only."""
import json,sys
import numpy as np
from scipy import ndimage as nd
from placed_bed import Canopy,frame,BODIES,VEILS
from section_geometry import primary,H,HF,sha
from section_clearance import check,inside_witness,selftest

def describe(v,m=None):
    a,f,idx,raw,veil,*_=v;m=np.ones(a.shape,bool) if m is None else np.broadcast_to(m,a.shape)
    def comps(sel):
        labels,k=nd.label(sel&m);sizes=np.bincount(labels[(sel&m)]);return sorted(map(int,sizes[1:]),reverse=True)
    return dict(n=int(m.sum()),lipid35=float(np.mean(a[m]>=.35)),veil25=float(np.mean(f[m]>=.25)),bodyIDs=np.unique(idx[m&(a>=.35)]).tolist(),nLipidInteriors=len(comps(a>=.35)),lipidComponentSamples=comps(a>=.35),nVeilSections=len(comps(f>=.25)))
def transverse(c,st):
    b=np.arange(-1.3,1.301,.025);h=np.arange(.05,1.251,.025);t=np.array(st['t']);xy=np.array(st['center'][:2])+b[:,None]*[-t[1],t[0]]
    hh=np.broadcast_to(h,(len(b),len(h)));vals=c.values(xy[:,0],xy[:,1],hh,True);d=describe(vals)
    d.update(s=st['s'],nativeCover=st['nativeAxisCover'],quadrants={f'{side}/{layer}':describe(vals,ba[:,None]&ha[None,:]) for side,ba in [('negative',b<0),('positive',b>=0)] for layer,ha in [('near',h<.55),('far',h>=.55)]})
    return d
def primary_report():
    c=Canopy();src=primary();selftest()
    ax=np.arange(3.2,9.601,.045);ay=np.arange(-3.9,2.251,.045);x,y=np.meshgrid(ax,ay,indexing='ij')
    dep=np.arange(.0125,1.701,.045);h=np.broadcast_to(dep,(*x.shape,len(dep)))
    host,l=c.supports(x,y,True);s,b=frame(x,y);v=c.material(s[...,None],b[...,None],h,[tuple(a[...,None] for a in n) for n in l])
    a,f,idx,raw,veil,cover,vg,vid=v
    r2=(x>=4.5)&(x<=8.75)&(abs(b)<=1.3);roi=r2[:,:,None]&(h>=.05)&(h<=1.25)
    whole=describe(v,roi);voxel=.045**3
    whole['bodyInteriorMm3']=[float(np.sum(roi&(a>=.35)&(idx==i))*voxel) for i in range(1,len(BODIES)+1)]
    whole['veilBodyIntersections']=[np.unique(idx[roi&(vid==i)&(f>=.25)&(raw>=.35)]).tolist() for i in range(1,len(VEILS)+1)]
    whole['hostRejectedLipidRawMassFraction']=float((raw*(1-cover)).sum()/raw.sum())
    whole['lumenRejectedLipidRawMassFraction']=float((raw*cover*(1-vg)).sum()/raw.sum())
    whole['hostRejectedVeilRawMassFraction']=float((veil*(1-cover)).sum()/veil.sum())
    whole['lumenRejectedVeilRawMassFraction']=float((veil*cover*(1-vg)).sum()/veil.sum())
    tissue=(a>1e-5)|(f>1e-5);whole['minimumSampledInteriorChartCoverMm']=float(h[tissue].min())
    inside=np.zeros(h.shape,bool);gaps=[]
    for top,bot,ok in l:
        gap=np.maximum(top[...,None]-h,h-bot[...,None]);inside|=ok[...,None]&(gap<0);gaps.append(np.where(tissue&ok[...,None],gap,np.inf).min())
    whole['materialSamplesInsideLumen']=int(np.sum(tissue&inside));whole['minimumUnderFootprintVerticalGapMm']=float(min(gaps))
    # Neither closed host topology nor shading normals were edited. Report
    # directed edge orientation too; bare incidence does not guarantee winding.
    e=HF[:,[[0,1],[1,2],[2,0]]].reshape(-1,2);order=np.lexsort(np.sort(e,axis=1).T);e=e[order];assert np.array_equal(np.sort(e[::2],axis=1),np.sort(e[1::2],axis=1));same=int(np.sum((e[::2]==e[1::2]).all(1)))
    layers={str(h0):describe(c.values(x,y,np.full_like(x,h0),True),r2) for h0 in [.20,.80]}
    return dict(sourceInputs={k:src[k] for k in ['modelSHA256','indexSHA256','positionSHA256','triangles']},hostTopology=inside_witness(),sameDirectionEdgePairs=same,coveredInterval=check(4.5,8.75),addedTriangles=0,bed=whole,primaryCuts=[transverse(c,src['daughter'][i]) for i in [1,2,3]],layers=layers,bodyCount=len(BODIES),veilCount=len(VEILS),allValuesAuthored=True)
def held_out():
    c=Canopy();ay=np.arange(-3.20,1.75,.023);az=np.arange(-4.2,3.8,.023);y,z=np.meshgrid(ay,az,indexing='ij');x=7.1+.41*y+.22*z
    host,l=c.supports(x,y,True);s,b=frame(x,y);h=host-z;roi=(x>=4.5)&(x<=8.75)&(abs(b)<=1.3)&(h>=.05)&(h<=1.25)
    v=c.material(s,b,h,l);return dict(plane='x = 7.1 + 0.41*y + 0.22*z',**describe(v,roi))
if __name__=='__main__':
    sel=sys.argv[1];assert sel in ['primary','heldout'];print(json.dumps(primary_report() if sel=='primary' else held_out(),indent=2))
