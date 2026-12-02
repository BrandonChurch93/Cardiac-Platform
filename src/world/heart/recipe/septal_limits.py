"""Post-gate explanation, not a second candidate; read only the frozen shape.
Independent whole-lumen solid-angle checks and the repository's normal filter.
"""
import ast,json
from pathlib import Path
import numpy as np
from septal_partition import Bed,lateral,unit
from septal_test import light_response,stats
from section_geometry import Hc,H,HF,HN,Dc,DF,Pc,PF,origin,basis,sampled,near
def independent(bed):
    results={};rg=np.random.default_rng(76319)
    for k,tri in [('daughter',Dc[DF]),('parent',Pc[PF])]:
        fn=unit(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]));cent=tri.mean(1)
        mask=(cent[:,0]>=2.2)&(cent[:,0]<=10.7)&(cent[:,1]>=-4.1)&(cent[:,1]<=2.0)&(cent[:,2]>-7.5)
        ix=np.flatnonzero(mask);ix=ix[rg.permutation(len(ix))[:240]]
        r={}
        for off in [.005,.025,.060]:
            q=np.r_[cent[ix]+off*fn[ix],cent[ix]-off*fn[ix]]
            # Solid angle of the full actual source triangulation. No XY bins,
            # height lookup, surface labeling, or candidate query logic reused.
            omega=[]
            for block in np.array_split(q,1+len(q)//16):
                u,v,w=np.moveaxis(tri[None,:,:,:]-block[:,None,None,:],2,0)
                lu,lv,lw=[np.linalg.norm(t,axis=2) for t in (u,v,w)];dot=lambda a,b:(a*b).sum(2)
                omega.extend(abs(np.arctan2(dot(u,np.cross(v,w)),lu*lv*lw+dot(u,v)*lw+dot(v,w)*lu+dot(w,u)*lv).sum(1))/(2*np.pi))
            om=np.array(omega);inside=om>.90;ambig=(om>=.10)&~inside;a,f,_=bed.query(*q.T)
            r[str(off)]=dict(faceNormalProbes=len(q),independentInside=int(inside.sum()),ambiguous=int(ambig.sum()),insideNonzero=int(np.sum(inside&(np.maximum(a,f)>1e-10))),maxInside=float(np.maximum(a[inside],f[inside]).max(initial=0)))
        results[k]=r
    return results
def filtering(bed):
    # Isolate (do not execute) the canonical normal filter from the generator.
    tree=ast.parse((Path(__file__).parent/'derive.py').read_text());func=next(n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='shadingNormals')
    ns={'np':np,'norm':unit};exec(compile(ast.Module(body=[func],type_ignores=[]),'<existing shadingNormals>','exec'),ns)
    Q=bed.Q@basis.T+origin;Q[bed.disp==0]=H[bed.disp==0]
    filt0=ns['shadingNormals'](H,HF);filt1=ns['shadingNormals'](Q,HF)
    n0,n1=[unit(n[HF].mean(1)) for n in (filt0,filt1)]
    rest=Hc[HF];cur=bed.Q[HF];cc0=rest.mean(1);cc1=cur.mean(1);x,y,z=cc0.T;norm0=unit(np.cross(rest[:,1]-rest[:,0],rest[:,2]-rest[:,0]))
    region=(x>=4.5)&(x<=8.75)&(abs(lateral(x,y))<=1.30)&(abs(z)<4)&(norm0[:,2]>0);ix=np.flatnonzero(region);region[ix]=abs(z[ix]-bed.native.get(x[ix],y[ix])[0][:,0])<.01;idx=np.flatnonzero(region)
    edges=np.sort(HF[:,[[0,1],[1,2],[2,0]]],axis=2).reshape(-1,2);adj=(np.lexsort(edges.T)//3).reshape(-1,2);adj=adj[region[adj].all(1)]
    d0=np.linalg.norm(cc0[adj[:,0]]-cc0[adj[:,1]],axis=1);d1=np.linalg.norm(cc1[adj[:,0]]-cc1[adj[:,1]],axis=1)
    out=[]
    for vi,V in enumerate([[0.,0.,1.],[.78,.29,.62]]):
        v=unit(np.array(V));vis=((n0@v>.05)&(n1@v>.05))[adj].all(1)
        for li,lamp in enumerate([[-.52,.68,.52],[.65,.18,.74]]):
            L=unit(np.array(lamp));r0=light_response(n0,v,L);r1=light_response(n1,v,L);e=adj[vis]
            delta=(r1[e[:,1]]-r1[e[:,0]])/d1[vis]-(r0[e[:,1]]-r0[e[:,0]])/d0[vis];half=unit(L+v)
            out.append(dict(view=vi,light=li,pairs=len(e),rmsGradientDelta=float(np.sqrt((delta**2).mean())),angleToCentralSpecularHalfVectorDegP5P50P75P95Max=stats(np.degrees(np.arccos((n1[idx]@half).clip(-1,1))))))
    # Explicit same-normal adversarial control: same underlying wet host and
    # a translated cut-out on top. Barycentric interior rays cannot see edge
    # ambiguity but necessarily cross two different surfaces in this control.
    inner=cur[idx];fake=inner+[0.,0.,.12];points=np.vstack([np.einsum('j,ijk->ik',w,inner)[:,:2] for w in [[.2,.3,.5],[.4,.4,.2],[.6,.15,.25]]])
    original=sampled(near(cur,points,.2),points);overlay=sampled(fake,points);separation=overlay-original
    projection=[float(.12*np.sqrt(1-(unit(np.array(v))@basis[:,2])**2)) for v in [[0.,0.,1.],[.78,.29,.62]]]
    return dict(maxNativeVertexNormalComponentDiscrepancy=float(abs(filt0-HN).max()),filteredNormalTurnP5P50P75P95Max=stats(np.degrees(np.arccos((n0[idx]*n1[idx]).sum(1).clip(-1,1)))),lightResults=out,
        detachedDiscriminator=dict(independentInteriorRays=len(points),twoFrontInterfacesSeparatedOnRays=int((separation>.119).sum()),gapMmMinMax=[float(separation.min()),float(separation.max())],projectedShiftAgainstHostWorldMmFrontOblique=projection,identicalFaceNormalControl=True))
if __name__=='__main__':
    bed=Bed();bed.deform_host();print(json.dumps(dict(independentWinding=independent(bed),canonicalSmoothing=filtering(bed)),indent=2))
