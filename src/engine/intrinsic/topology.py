"""Continuous 2D triangle audit; independent of integer centre and pacing samples."""
import numpy as np
from mesh import cross2

def clip(poly,a,b,sign=1):
    if not len(poly):return poly
    dist=sign*cross2(b-a,poly-a);out=[]
    prev=poly[-1];pd=dist[-1]
    for cur,cd in zip(poly,dist):
        if (cd>=0)!=(pd>=0):
            t=pd/(pd-cd);out.append(prev+t*(cur-prev))
        if cd>=0:out.append(cur)
        prev,pd=cur,cd
    return np.asarray(out)

def area(poly):
    return abs(cross2(poly-poly[0],np.roll(poly,-1,axis=0)-poly[0]).sum())*.5 if len(poly)>2 else 0.

def audit(c):
    tri=c.bins.tri;low=tri.min(1);high=tri.max(1);threshold=1e-8
    hi=c.hi;rect=np.array([[0,0],[hi[0],0],hi,[0,hi[1]]]);mass=0.;pairs=0;total_overlap=0.;max_overlap=0.;witness=None
    # First measure the chart area of every triangle clipped to the rectangle.
    # Counting overlaps multiply makes this a strict upper bound on coverage.
    for q,lo,up in zip(tri,low,high):
        if (lo>hi).any() or (up<0).any():continue
        if (lo>=0).all() and (up<=hi).all():mass+=area(q);continue
        for a,b in zip(rect,np.roll(rect,-1,axis=0)):q=clip(q,a,b)
        mass+=area(q)
    for i,A in enumerate(tri):
        cand=c.bins.candidate(low[i],high[i])
        cand=cand[(cand>i)&np.all(high[cand]>low[i]+1e-10,axis=1)&np.all(high[i]>low[cand]+1e-10,axis=1)]
        if not len(cand):continue
        # Two nonflipped triangles sharing an edge cannot overlap in their
        # interiors; retain single-vertex and disconnected-face pairs.
        nshared=np.any(c.lf[cand,:,None]==c.lf[i][None,None,:],axis=2).sum(1)
        cand=cand[(nshared<2)|c.flipped[cand]|c.flipped[i]]
        if not len(cand):continue
        sign=np.sign(c.bins.den[i]);other=np.sign(c.bins.den[cand])
        tt=tri[cand];live=np.ones(len(cand),dtype=bool)
        for j in range(3):
            k=(j+1)%3
            live &= (sign*cross2(A[k]-A[j],tt-A[j])).max(1)>1e-12
            live &= (other[:,None]*cross2((tt[:,k]-tt[:,j])[:,None,:],A[None,:,:]-tt[:,j,None,:])).max(1)>1e-12
        for j in cand[live]:
            poly=A
            for a,b in zip(tri[j],np.roll(tri[j],-1,axis=0)):poly=clip(poly,a,b,np.sign(c.bins.den[j]))
            overlap=area(poly)
            if overlap>threshold:
                pairs+=1;total_overlap+=overlap;max_overlap=max(max_overlap,overlap)
                if witness is None:witness={'faces':[int(c.ids[i]),int(c.ids[j])],'uv':poly.mean(0).tolist(),'areaMm2':overlap}
    domain=float(np.prod(hi))
    return {'physicalChartRectMm2':domain,'clippedTriangleAreaCountedWithMultiplicityMm2':mass,
            'provablyUncoveredAtLeastMm2':max(0.,domain-mass),'positiveAreaPairToleranceMm2':threshold,
            'positiveAreaOverlapPairsEntireAtlas':pairs,'pairwiseOverlapAreaNotUnionMm2':total_overlap,
            'maximumPairOverlapMm2':max_overlap,'overlapWitness':witness}
