"""Original offline signed-field fusion; no extra mesh processing dependency."""
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from itertools import product, permutations
from pathlib import Path
import subprocess,struct

def simplify(v,f,limit):
    a=np.asarray(v,dtype='<f4');b=np.asarray(f,dtype='<u4')
    stream=struct.pack('<2I',len(a),len(b))+a.tobytes()+b.tobytes()
    out=subprocess.check_output(['node',str(Path(__file__).with_name('decimate.mjs')),str(limit)],input=stream)
    idx=np.frombuffer(out,dtype='<u4').reshape(-1,3)
    _,ids,count=np.unique(np.sort(idx,axis=1),axis=0,return_inverse=True,return_counts=True)
    # Opposite triangles of a collapsed thin fold cancel rather than remaining
    # as a doubled internal sheet. Split touching but disconnected vertex fans.
    idx=idx[count[ids]==1].copy()
    used,f=np.unique(idx,return_inverse=True);f=f.reshape(-1,3);v=v[used]
    ed,n=np.unique(np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),axis=1),axis=0,return_counts=True)
    points=list(v)
    for vi in np.unique(ed[n>2]):
        where=np.where((f==vi).any(1))[0]
        branches={}
        for j in where:
            for other in f[j]:
                if other!=vi:branches.setdefault(other,[]).append(j)
        neighbors={j:set() for j in where}
        for group in branches.values():
            if len(group)==2:
                a,b=group;neighbors[a].add(b);neighbors[b].add(a)
        unseen=set(where);first=True
        while unseen:
            g={min(unseen)};queue=list(g)
            while queue:
                for j in neighbors[queue.pop()]:
                    if j not in g:g.add(j);queue.append(j)
            unseen-=g
            if not first:
                new=len(points);points.append(v[vi])
                for j in g:f[j,f[j]==vi]=new
            first=False
    return np.asarray(points),f

def tetra_surface(field):
    """Conforming six-tetrahedra lattice; avoids the four-incident dual edges that a
    one-vertex-per-cell surface-net can generate inside a narrow outlet lip."""
    i=field<0;corn=np.array(list(product(range(2),repeat=3)))
    masks=[i[tuple(slice(k,(-1 if k==0 else None)) for k in c)] for c in corn]
    cells=np.argwhere(np.logical_or.reduce(masks)&~np.logical_and.reduce(masks));N=field.size
    def ids(q):return np.ravel_multi_index(tuple(q.T),field.shape)
    def edge(a,b):return np.minimum(a,b)*N+np.maximum(a,b)
    fs=[];outside=[]
    for axes in permutations(range(3)):
        e=np.eye(3,dtype=int)
        loc=np.stack([np.zeros(3,int),e[axes[0]],e[axes[0]]+e[axes[1]],np.ones(3,int)])
        vx=np.stack([ids(cells+o) for o in loc],axis=1)
        m=(field.ravel()[vx]<0).astype(int)@np.array([1,2,4,8])
        for mask in range(1,15):
            vv=vx[m==mask];a=[k for k in range(4) if mask>>k&1];b=[k for k in range(4) if not mask>>k&1]
            norm=loc[b].mean(0)-loc[a].mean(0)
            if len(a)==2:
                el=[(a[0],b[0]),(a[1],b[0]),(a[1],b[1]),(a[0],b[1])]
                face=[(0,1,2),(0,2,3)]
            else:
                el=[(u,w) for u in a for w in b];face=[(0,1,2)]
            ev=np.stack([edge(vv[:,x],vv[:,y]) for x,y in el],axis=1)
            for f in face:
                fs.append(ev[:,f]);outside.append(np.broadcast_to(norm,(len(vv),3)))
    keys,faces=np.unique(np.concatenate(fs),return_inverse=True);faces=faces.reshape(-1,3)
    a,b=keys//N,keys%N;ca=np.array(np.unravel_index(a,field.shape)).T;cb=np.array(np.unravel_index(b,field.shape)).T
    va=field.ravel()[a];vb=field.ravel()[b];v=ca+(cb-ca)*(va/(va-vb))[:,None]
    tri=v[faces];rev=np.einsum('ij,ij->i',np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),np.vstack(outside))<0
    faces[rev]=faces[rev,::-1]
    return simplify(v,faces,82000)

def raster(p,faces,origin,step,shape):
    p=(p-origin)/step
    cross=np.zeros(shape,np.int16)
    for i in range(0,len(faces),64):
        tri=p[faces[i:i+64]]
        base=np.floor(tri[:,:,:2].min(1)).astype(int)
        sz=np.ceil(tri[:,:,:2].max(1)).astype(int)-base+1;w,h=sz.max(0)
        x=base[:,0,None,None]+np.arange(w)[None,:,None]
        y=base[:,1,None,None]+np.arange(h)[None,None,:]
        a,b,c=[tri[:,k,:][:,None,None,:] for k in range(3)]
        u=b-a;v=c-a;det=u[...,0]*v[...,1]-u[...,1]*v[...,0]
        det=np.where(abs(det)<1e-10,np.nan,det)
        dx=x+.013-a[...,0];dy=y+.019-a[...,1]
        b1=(dx*v[...,1]-dy*v[...,0])/det;b2=(u[...,0]*dy-u[...,1]*dx)/det
        ok=(b1>=0)&(b2>=0)&(b1+b2<1)
        ti,xi,yi=np.where(ok)
        zz=(a[...,2]+b1*u[...,2]+b2*v[...,2])[ok]
        idx=(base[ti,0]+xi,base[ti,1]+yi,np.ceil(zz).astype(int))
        np.add.at(cross,idx,np.sign(det[ti,0,0]).astype(np.int16))
    return np.cumsum(cross,axis=2)!=0

def sdf(solid,step,sigma):
    # One half-cell correction at either side of the boundary, smooth before fusion.
    x=nd.distance_transform_edt(~solid)-nd.distance_transform_edt(solid)
    return nd.gaussian_filter(((x-np.sign(x)*.5)*step).astype('f4'),sigma/step)

def nets(field):
    corners=np.array(list(product(range(2),repeat=3)))
    sl=lambda ij: tuple(slice(k,(-1 if k==0 else None)) for k in ij)
    inside=field<0;ins=np.logical_and.reduce([inside[sl(c)] for c in corners]);anyin=np.logical_or.reduce([inside[sl(c)] for c in corners])
    cells=np.argwhere(anyin&~ins);vertex=np.zeros(cells.shape,float);counts=np.zeros(len(cells))
    for i,a in enumerate(corners):
        for b in corners[i+1:]:
            if np.sum(abs(a-b))!=1:continue
            fa=field[tuple((cells+a).T)];fb=field[tuple((cells+b).T)];k=(fa<0)!=(fb<0)
            t=fa[k]/(fa[k]-fb[k])
            vertex[k]+=a+(b-a)*t[:,None];counts[k]+=1
    v=cells+vertex/counts[:,None];indices=np.full(anyin.shape,-1,int);indices[tuple(cells.T)]=np.arange(len(cells))
    fs=[]
    for ax in range(3):
        d=np.zeros(3,int);d[ax]=1
        cut=[slice(0,-1)]*3;cut[ax]=slice(1,None)
        near=inside[:-1,:-1,:-1];far=inside[tuple(cut)];e=np.argwhere(near!=far)
        b=np.roll(d,1);c=np.roll(d,2)
        quad=np.stack([indices[tuple((e-o).T)] for o in [np.zeros(3,int),b,b+c,c]],axis=1)
        assert quad.min()>=0
        k=near[tuple(e.T)]
        quad[~k]=quad[~k,::-1]
        fs.extend((quad[:,[0,1,2]],quad[:,[0,2,3]]))
    return v,np.concatenate(fs)

def softmin(a,b,k):
    h=np.maximum(0,k-np.abs(a-b))/k
    return np.minimum(a,b)-.25*k*h*h

def fuse(parts):
    step=.89
    pp=np.vstack([p for _,_,p,_,_ in parts]);origin=np.floor(pp.min(0))-4
    shape=tuple(np.ceil((pp.max(0)-origin+5)/step).astype(int))
    groups={}
    for name,k,p,f,fat in parts:
        if k not in ('muscle','atrium','cavity','outflow'):continue
        bits=raster(p,f,origin,step,shape)
        key='atrium' if k=='cavity' and name in ('RA','LA') else k
        if key=='cavity':continue
        if key not in groups:groups[key]=bits
        else:groups[key]|=bits
    atrium=nd.binary_closing(groups['atrium'],iterations=2)
    atrium=nd.binary_fill_holes(atrium)
    wall=sdf(groups['muscle'],step,1.04)
    atr=sdf(atrium,step,1.05);trunk=sdf(groups['outflow'],step,.49)
    field=softmin(softmin(wall,atr,3.8),trunk,4.7)
    grid,f=tetra_surface(field);p=origin+grid*step
    sample=lambda a,g:nd.map_coordinates(a,g.T,order=1,mode='nearest')
    a,b,c=(sample(s,grid) for s in (wall,atr,trunk))
    weight=np.exp(-np.stack([a,b,c],axis=1)/1.44);weight/=weight.sum(1,keepdims=True)
    gradient=np.column_stack([sample(g,grid) for g in np.gradient(field)])
    normal=gradient/np.maximum(np.linalg.norm(gradient,axis=1,keepdims=True),.001)
    # Object-space occlusion for sheltered grooves / lumens; no shadows baked
    # into albedo. Ray directions include outward normal and the study key.
    key=np.array([-.57,.68,.46]);occl=np.zeros(len(grid))
    for direction,w in [(normal,.50),(normal*.34+key,.36),(normal*.55+np.array([.37,.77,-.32]),.14)]:
        occ=np.zeros(len(grid))
        for dist in [1.7,3.3,6.6,12,22]:
            clearance=sample(field,grid+(normal*.40+direction*dist)/step)
            occ=np.maximum(occ,np.clip((.65*dist-clearance)/(.75*dist),0,1))
        occl+=occ*w
    return p,f,weight[:,1],weight[:,2],occl,normal
