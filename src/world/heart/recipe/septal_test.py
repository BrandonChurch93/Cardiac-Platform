"""Numerical, neutral, area/triangle tests. Not an image/camera renderer."""
import hashlib,json,sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from septal_partition import Bed,lateral,carve,unit
from section_geometry import Hc,H,HF,Dc,DF,Pc,PF,origin,basis,b,sha
import section_clearance as clearance
S=.055
def stats(q):return [float(z) for z in np.percentile(q,[5,50,75,95,100])]
def grid(bed,phase):
    a=[np.arange(l+phase*S,h,S) for l,h in [(4.5,8.75),(-3.25,1.65),(-3.0,2.50)]]
    x,y=np.meshgrid(*a[:2],indexing='ij');z=np.broadcast_to(a[2],(*x.shape,len(a[2])))
    lip,st,ids=bed.query(x,y,z);accept=lip>=.35;lab,n=nd.label(accept);counts=np.bincount(lab[accept],minlength=n+1)
    parts=[];site=[]
    for k in range(1,n+1):
        if counts[k]*S**3<.025:continue
        sel=lab==k;i=np.unravel_index(nd.distance_transform_edt(sel).argmax(),sel.shape);xyz=np.array([v[j] for v,j in zip(a,i)])
        comp=np.unique(ids[sel]);parts.append(dict(volumeMm3=round(float(counts[k]*S**3),6),ids=comp.tolist(),coreMm=xyz.tolist()));site.append((int(ids[i]),xyz))
    return dict(phase=phase,largeComponents=parts,allComponentCount=n),site

def hit(points,faces,p,v):
    t=points[faces];origin=t[:,0];f=t[:,1]-origin;e=t[:,2]-origin;h=np.cross(np.broadcast_to(v,e.shape),e);det=(f*h).sum(1);det=np.where(abs(det)<1e-11,np.nan,det)
    q=p-origin;a=(q*h).sum(1)/det;g=np.cross(q,f);b=(g*v).sum(1)/det;d=(g*e).sum(1)/det
    valid=(a>=0)&(b>=0)&(a+b<=1)&(d>1.e-6);return float(np.min(d[valid])) if valid.any() else None
def persist(bed,sites):
    views=[unit(np.array(w))@basis for w in [[0,0,1],[.78,.29,.62]]];results=[]
    for label,p in sites:
        qual=[]
        for normal in range(3):
            ax=[i for i in range(3) if i!=normal];s,t=np.meshgrid([-.06,0,.06],[-.06,0,.06]);q=np.tile(p,(9,1));q[:,ax[0]]+=s.ravel();q[:,ax[1]]+=t.ravel()
            lip,_,i=bed.query(*q.T);qual.append(int(np.count_nonzero((lip>=.35)&(i==label))))
        rays=[]
        for view in views:
            length=hit(bed.Q,HF,p,view)
            if length is None:rays.append(None);continue
            u=np.linspace(length-.002,0,2+int(length/.026));q=p+u[:,None]*view;lip,_,i=bed.query(*q.T);i=i[lip>=.35]
            rays.append(dict(roofMm=length,foremost=int(i[0]) if len(i) else None,sameForemost=bool(len(i) and i[0]==label),targetSamples=int((i==label).sum())))
        results.append(dict(id=label,triplanarNinePointAgreement=qual,views=rays))
    return results
def unseen(bed):
    y,z=np.meshgrid(np.arange(-3,1.6,.035),np.arange(-2.8,2.3,.035),indexing='ij');x=6.91-.37*y+.29*z
    a,f,i=bed.query(x,y,z);sel=(a>=.35)&(x>=4.5)&(x<=8.75);lab,n=nd.label(sel);return dict(plane='x=6.91-.37y+.29z',labelIDs=np.unique(i[sel]).tolist(),sectionSampleCounts=sorted(np.bincount(lab[sel])[1:].tolist(),reverse=True),septalSamples=int(((f>.3)&(x>=4.5)&(x<=8.75)).sum()))

def boundary(bed):
    # Non-native, off-grid XY. Probe both sides of both actual lumen walls and
    # exterior. Only strip intervals deep enough for both test points count.
    rng=np.random.default_rng(128739);x=rng.uniform(2.05,10.8,26000);y=rng.uniform(-4.4,2.42,len(x));col=bed.columns(x,y);native,top,D,P=col
    ans={};allowedRaw=[]
    for off in [.005,.025,.060]:
        r={}
        select=np.isfinite(top);a,f,_=bed.query(x[select],y[select],top[select]+off,tuple(v[select] for v in col))
        r['aboveRoof']=[int(select.sum()),float(max(a.max(),f.max()))]
        for title,lv in [('daughter',D),('parent',P)]:
            valid=np.isfinite(lv[:,1])&(lv[:,0]>lv[:,1]+2*off);q=np.flatnonzero(valid)
            if not len(q):r[title]={'rays':0};continue
            z=np.r_[lv[q,0]-off,lv[q,1]+off];ii=np.tile(q,2);c=tuple(v[ii] for v in col)
            a,f,_=bed.query(x[ii],y[ii],z,c);raw,fs,_=carve(x[ii],y[ii],native[ii]-z);activity=np.maximum(raw,fs)
            okay=lv[q,0]+.10;a1,f1,_=bed.query(x[q],y[q],okay,tuple(v[q] for v in col))
            r[title]=dict(rays=len(q),forbiddenTests=len(ii),maxAfterExactClip=float(max(a.max(),f.max())),rawNonzeroBeforeExactClip=int((activity>.03).sum()),allowedNonzeroJustAbove=int((np.maximum(a1,f1)>.03).sum()))
        ans[str(off)]=r
    return ans

def light_response(n,v,L):
    # Nine fixed finite-area directional samples, same scalar dielectric film
    # on every face. Neutral foreground only, no tissue color or grade.
    u=unit(np.cross(L,[0.,1.,0.]));w=np.cross(L,u);nv=np.clip(n@v,1e-3,1);out=np.zeros(len(n));r=.28;alpha=r*r;alpha2=alpha*alpha
    for i in [-1,0,1]:
        for j in [-1,0,1]:
            l=unit(L+i*.15*u+j*.085*w);nl=np.clip(n@l,0,1);hv=unit(v+l);nh=np.clip(n@hv,0,1);vh=np.clip(v@hv,0,1)
            D=alpha2/(np.pi*((nh**2*(alpha2-1)+1)**2));F=.023+.977*(1-vh)**5
            V=.5/np.maximum(1e-5,nl*np.sqrt(nv*nv*(1-alpha2)+alpha2)+nv*np.sqrt(nl*nl*(1-alpha2)+alpha2))
            out+=(.32/np.pi+D*V*F)*nl/9
    return out
def geometry(bed):
    T=HF;rest=Hc[T];cur=bed.Q[T];n0=unit(np.cross(rest[:,1]-rest[:,0],rest[:,2]-rest[:,0]));n1=unit(np.cross(cur[:,1]-cur[:,0],cur[:,2]-cur[:,0]))
    cc0=rest.mean(1);cc1=cur.mean(1);x,y,z=cc0.T;region=(x>=4.5)&(x<=8.75)&(abs(lateral(x,y))<=1.30)&(abs(z)<4)&(n0[:,2]>0)
    ix=np.flatnonzero(region);roof=bed.native.get(x[ix],y[ix])[0][:,0];region[ix]=abs(z[ix]-roof)<.01;idx=np.flatnonzero(region)
    turns=np.degrees(np.arccos((n0[idx]*n1[idx]).sum(1).clip(-1,1)));W0=n0@basis.T;W1=n1@basis.T
    edges=np.sort(T[:,[[0,1],[1,2],[2,0]]],axis=2).reshape(-1,2);order=np.lexsort(edges.T);assert np.array_equal(edges[order][::2],edges[order][1::2]);adj=(order//3).reshape(-1,2);adj=adj[region[adj].all(1)]
    d0=np.linalg.norm(cc0[adj[:,0]]-cc0[adj[:,1]],axis=1);d1=np.linalg.norm(cc1[adj[:,0]]-cc1[adj[:,1]],axis=1)
    results=[]
    for k,V in enumerate([[0.,0.,1.],[.78,.29,.62]]):
        v=unit(np.array(V));vis=((W0@v>.05)&(W1@v>.05))[adj].all(1)
        for j,lamp in enumerate([[-.52,.68,.52],[.65,.18,.74]]):
            L=unit(np.array(lamp));r0=light_response(W0,v,L);r1=light_response(W1,v,L)
            # Detached false positive explicitly duplicates all displaced
            # faces and translates them 0.12 mm along the chart-up direction.
            dup=cur[idx]+[0.,0.,.12];ndup=unit(np.cross(dup[:,1]-dup[:,0],dup[:,2]-dup[:,0]))@basis.T
            dupR=light_response(ndup,v,L);e=adj[vis];dz=(r1[e[:,1]]-r1[e[:,0]])/d1[vis]-(r0[e[:,1]]-r0[e[:,0]])/d0[vis]
            results.append(dict(view=k,light=j,pairs=len(e),rmsGradientDeltaVsPaint=float(np.sqrt((dz*dz).mean())),maxIntensityDeltaVsDetached=float(abs(dupR-r1[idx]).max()),fractionDeltaOverPoint015=float(np.mean(abs(dz)>=.015))))
    move=bed.disp>0;pos=bed.Q@basis.T+origin;pos[~move]=H[~move];outer=edges[order][::2];seam=(move[outer].min(1)==0)&(move[outer].max(1)>0)
    # Full edge incidence/vertex-link structure is identical because no index
    # changes. Compare actual edge-face normals for the seam, not a texture.
    sa=(order//3).reshape(-1,2)[seam];dia=lambda n:np.degrees(np.arccos(np.clip((n[sa[:,0]]*n[sa[:,1]]).sum(1),-1,1)))
    flip=int(((n0*n1).sum(1)<0).sum());base=clearance.Hc
    try:
        canon=clearance.check(4.5,8.75);clearance.Hc=bed.Q;now=clearance.check(4.5,8.75)
    finally:clearance.Hc=base
    detachedBoundary=int((np.unique(np.sort(T[idx][:,[[0,1],[1,2],[2,0]]],axis=2).reshape(-1,2),axis=0,return_counts=True)[1]==1).sum())
    return dict(groups=dict(canonical=canon,experiment=now),totalTris=len(T),localFaces=len(idx),localEdgePairs=len(adj),editedVertices=int(move.sum()),drawTriangleDelta=0,wetBoundaryMeshes=1,actualFaceTurnDegP5P50P75P95Max=stats(turns),displacementMmP5P50P75P95Max=stats(bed.disp[np.unique(T[idx])]),faceTurnsOver90=flip,seamEdges=int(seam.sum()),seamDihedralP95BeforeAfter=[float(np.percentile(dia(n0),95)),float(np.percentile(dia(n1),95))],experimentalPositionSHA256=sha(pos.astype('<f4').tobytes()),lights=results,detachedControl=dict(secondaryDisconnectedMesh=True,unpairedPatchEdges=detachedBoundary,explicitVerticalGapMm=.12))
def main():
    root=Path(__file__).resolve().parents[4];pins=json.loads((root/'src/engine/registration/pin.json').read_text());assert pins['glbSha256']==sha(b) and pins['positionsSha256']==sha(H.astype('<f4').tobytes()) and pins['indicesSha256']==sha(HF.tobytes())
    approvals={}
    ap=root/'references/approved'
    for st in (ap/'MANIFEST.sha256').read_text().splitlines():
        hs,name=st.split('  ',1);assert sha((ap/name).read_bytes())==hs;approvals[name]=hs
    bed=Bed();bed.deform_host();g0,sites=grid(bed,0);g1,other=grid(bed,.5)
    return dict(inputGLB=pins['glbSha256'],inputPosition=pins['positionsSha256'],inputIndices=pins['indicesSha256'],approvedHashOnly=approvals,grid=[g0,g1],matched=sorted(set(k for k,_ in sites)&set(k for k,_ in other)),persistence=persist(bed,sites),unseen=unseen(bed),boundary=boundary(bed),geometry=geometry(bed))
if __name__=='__main__':print(json.dumps(main(),indent=2))
