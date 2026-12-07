"""Generate the opening's invented branching cast. No input geometry or images."""
import argparse, gzip, struct, sys
from pathlib import Path
import numpy as np
from scipy.interpolate import CubicSpline
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

root=Path(__file__).resolve().parents[2]
# Reuse only the project's generic polygonization and meshoptimizer routines.
# No atlas, reference picture, person or anatomical coordinates are read.
sys.path.insert(0,str(root/'src/world/heart/recipe'))
from union import nets, simplify, softmin
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output',type=Path,default=root/'src/site/opening-artery.bin')
out=parser.parse_args().output
rng=np.random.default_rng(864219)
paths=[];tip_ids=[]
def norm(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-8)
def unit(x,y):return norm(np.array([x,y],float))
def arc(c):return np.r_[0,np.cumsum(np.linalg.norm(np.diff(c,axis=0),axis=1))]
def turn(d,a):
    a=np.deg2rad(a);cs,sn=np.cos(a),np.sin(a)
    return np.array([d[0]*cs-d[1]*sn,d[0]*sn+d[1]*cs])
def tube(points,radii,wave=.28):
    """Build a gently winding C2 spline and an independently tapering wall."""
    ps=np.asarray(points,float);s=arc(ps);s/=s[-1]
    samples=max(8,int(arc(ps)[-1]/.18))
    u=np.linspace(0,1,samples);c=CubicSpline(s,ps,bc_type='natural')(u)
    d=norm(np.gradient(c[:,:2],axis=0));side=np.column_stack((-d[:,1],d[:,0]))
    phase=rng.uniform(-1,1);amp=wave*np.sin(u*np.pi)**1.4
    c[:,:2]+=side*(amp*np.sin(2.4*np.pi*u+phase))[:,None]
    c[:,2]+=amp*1.1*np.sin(2*np.pi*u-phase)
    r=np.interp(u,np.linspace(0,1,len(radii)),radii)
    record=(c,r);paths.append(record);return len(paths)-1
def at(i,t):return paths[i][0][int(round(t*(len(paths[i][0])-1)))]
def branch(i,t,delta,radii,wave=.29):
    start=at(i,t);delta=np.asarray(delta,float)
    # The seed slightly opens each branch's own plane and varies intermediate
    # bends, rather than copying the same bent tube around an axis.
    jitter=min(.35,np.linalg.norm(delta[-1])*.023)
    delta[:,:2]+=rng.normal(0,jitter,(len(delta),2))
    delta[:,2]+=rng.normal(0,jitter*1.2,len(delta))
    return tube(np.vstack([start,start+delta]),radii,wave)

# Stub and three named-by-direction leaders only. This is scaffold geometry
# for an illustrative cast, not a reconstruction of any blood vessel.
stub=tube([[-10.8,-11.2,1],[-7.5,-4.5,1.3],[-5.7,2.4,3.8],[-4.7,8.0,6.6]],
          [5.4,4.52,2.66,1.97,1.97],.10)
left=branch(stub,.02,[[-4.2,-4.1,.8],[-7.3,-10.9,1.6],[-9.8,-18.5,1.9]],
            [5.36,4.93,4.39,3.82,2.75])
right=branch(stub,.02,[[7.4,-1.7,-.8],[17.4,-5.7,-1.2],[22.3,-14.9,1.3],[27.5,-25.5,3],[30,-34.2,3.8]],
             [4.92,4.66,3.66,2.67,2.38])
high=branch(stub,.17,[[6.9,4.97,1.1],[12.1,12.1,1],[17.5,17.0,2.3]],
            [3.85,3.15,3.10,1.0,.62])

# Medium limbs start inside their parent's actual tube. Their endpoint
# tangents and width hierarchy carry the forks; no dangling ornaments.
tops=[
 (branch(high,.34,[[5.1,-3.5,.8],[11.3,-2.9,1],[17.5,1.1,.9]],[1.02,1.22,.68,.48]),2,.98),
 (high,2,.81)]
arms=[
 (branch(left,.66,[[-5.7,-4.5,1.3],[-10.4,-10.2,1],[-10.7,-18,-.4],[-11.3,-23.9,-1.1]],[2.25,1.96,1.48,.84]),2,1.1),
 (branch(left,.93,[[.5,-7.7,-1.6],[3.3,-14.1,-2.1],[4.0,-21,-1],[3.3,-27,.2]],[2.02,1.85,1.38,.83]),2,1.1),
 (branch(left,.77,[[3.3,-4.8,1.3],[5.3,-10.3,1.7],[8.8,-13.6,2.4],[13.2,-17.5,2.6]],[1.85,1.6,1.02,.58]),2,.92),
 (branch(right,.38,[[5.9,1.1,1.3],[11.5,2.3,2.4],[17.5,2.8,1],[23,3.4,.1]],[2.13,1.83,1.1,.58]),2,1.1),
 (branch(right,.57,[[8.2,-3.3,-1.2],[15.4,-6.8,-1.7],[20.6,-10.0,-1.1],[24,-13.8,-.5]],[2.19,1.93,1.52,.83]),2,1.07),
 (branch(right,.86,[[5.0,-3.3,-1],[9.3,-7.2,-.4],[13.2,-11.6,.6]],[1.74,1.35,.93,.56]),2,.93),
 (branch(right,.95,[[-1.2,-4.7,1.1],[-4.1,-9.8,1.4],[-6.6,-15.8,2.6]],[1.86,1.38,.94,.65]),2,1.10),
 (branch(right,.98,[[2,-5.7,.3],[4.8,-11.4,1.0],[5.1,-18.5,2.4]],[1.92,1.66,1.15,.77]),2,1.04)]
# The handful of smaller side branches interrupt the sweeps at different
# lengths, including the inward-facing portion of each lower limb.
arms += [
 (branch(arms[0][0],.71,[[-1.5,-2.9,-.6],[-4.9,-5.2,-1.3]],[.78,.53,.32]),1,.75),
 (branch(arms[1][0],.56,[[3.3,-2.6,1.2],[7.2,-4.3,1.4],[10.4,-5.8,1.0]],[.85,.64,.34]),1,.78),
 (branch(arms[3][0],.5,[[3.5,-1.4,-.6],[7.3,-4.0,-.8],[11.7,-5.6,-.6]],[1.12,.85,.51]),1,.9),
 (branch(arms[4][0],.72,[[3.9,.9,.7],[8.3,3.1,.5]],[.89,.63,.36]),1,.75),
 (branch(right,.19,[[.7,-4.5,-1.9],[1.6,-8.4,-2.9],[1,-12.1,-3.3]],[.9,.62,.44]),2,.95),
 (branch(right,.37,[[-2.8,-4.7,-2.2],[-5.1,-8.5,-2.8],[-6.2,-12.9,-3.3]],[.80,.61,.35]),1,.81),
 (branch(arms[7][0],.66,[[4,-3.8,1.2],[7.8,-7,1.7],[12.9,-8.7,2.7]],[1.02,.73,.45]),1,.94)]

def fork(parent,depth,scale,high_zone=False):
    """Asymmetric paired forks; secondary departures recede in depth."""
    c,r=paths[parent]
    if depth<0:tip_ids.append(parent);return
    tangent=norm(c[-1,:2]-c[max(0,len(c)-12),:2])
    start=at(parent,1)
    sense=rng.choice([-1,1])
    for j in range(2):
        alt=j==1;f=rng.uniform(.71,.91) if alt else 1
        # A continuing arm and a shorter oblique arm, not repeated symmetric Ys.
        rot=(-sense*rng.uniform(27,44)) if alt else (sense*rng.uniform(7,22))
        if depth==0:rot*=1.33
        toward=turn(tangent,rot)
        if not high_zone:toward=norm(toward+[0,-.22])
        elif start[1]>7.5:toward=norm([max(.35,toward[0]),min(.10,toward[1])])
        elif toward[0]<.16:toward=norm(toward+[.30,0])
        length=(4.6+depth*2.35)*scale*f*rng.uniform(.78,1.2)
        # The silhouette closes as a broad downward dome instead of growing
        # an accidental long branch off one side.
        if not high_zone and start[1]<-68:toward=norm(toward+[.22*np.sign(start[0]),.06]);length*=.79
        nrm=np.array([-toward[1],toward[0]])
        wiggle=rng.uniform(-.13,.13);z=rng.uniform(-.19,.20)*length
        moves=[[*(length*(toward*t+nrm*wiggle*np.sin(t*np.pi*1.65))),z*t] for t in [.36,.72,1.]]
        rad=max(.42 if alt else .49,r[-1]*(.91 if not alt else .80))
        end=max(.34 if depth>0 else .18,rad*(.85 if depth>0 else .39))
        child=branch(parent,1,moves,[rad,rad*.96,end],min(.19,.035*length))
        fork(child,depth-1,scale*.86,high_zone)
for i,levels,scale in tops:fork(i,levels-1,scale,True)
for j,(i,levels,scale) in enumerate(arms):fork(i,levels-1+(j in (0,1,3,4,6,7)),scale)

# Small pendant sprays between the two heavy descending masses. Fork the
# hanging stems last so the seed's previous terminal directions stay put.
for parent,t,offset in [(left,.61,[[1.8,-4.9,-1.1],[3.6,-8.7,-2.1],[3.4,-12.1,-1.5]]),
                       (right,.29,[[-1.2,-4.8,1.2],[-2.8,-8.5,1.1],[-3.5,-12.7,.3]])]:
    pendant=branch(parent,t,offset,[1.13,.85,.58])
    fork(pendant,0,.82)
for i,(c,r) in enumerate(paths):
    u=np.linspace(0,1,len(r))
    if i==4:r*=1+1.00*np.sin(np.pi*u)**.8
    elif i in (5,6,7,8,10,11,12):r*=1+.37*(1-np.exp(-6*abs(u-.5)))
    elif i==9:r*=np.interp(u,[0,.25,.5,.75,.83,1],[1.24,1.23,1.18,1.67,1.74,1.23])
    elif 13<=i<20:r*=1.32
    elif i in tip_ids:
        # The lower-left claws carry the long descending limb's weight;
        # the outermost right and the high sprays finish more delicately.
        r*=1+.34*np.clip((-c[:,0]-11)/8,0,1)-.14*np.clip((c[:,0]-30)/8,0,1)+.07*np.clip((c[:,1]+5)/10,0,1)

# Cap the leaf count with fewer levels on small lateral branches rather than
# adding tiny unconnected mesh islands. The terminal sweep radius tends to
# a subpixel tip; the distance lattice is only an offline representation.
assert 60<=len(tip_ids)<=90,len(tip_ids)
# Open the layout before rounding the walls, so the tubes keep a circular
# section rather than getting flattened by an object-scale stretch.
for c,r in paths:
    c[:,0]*=1.14
    c[:,1]=np.minimum(c[:,1],9.5)+1.5*np.tanh(np.maximum(c[:,1]-9.5,0)/1.5)
lines=[];phases=[];rng_state=np.random.default_rng(717)
for c,r in paths:
    s=arc(c);u=np.linspace(0,s[-1],max(3,round(s[-1]/.26)))
    line=np.stack([np.interp(u,s,c[:,i]) for i in range(3)],axis=1)
    rr=np.interp(u,s,r)
    lines.append((line,rr));phases.append((u/4.7+rng_state.uniform())%1.)
all_xyz=np.concatenate([c for c,_ in lines]);step=.145
origin=all_xyz.min(0)-7;shape=np.ceil((all_xyz.max(0)+7-origin)/step).astype(int)+1
field=np.full(shape,10,dtype='float32')
for c,rad in lines:
    lo=np.floor((c.min(0)-rad.max()-1-origin)/step).astype(int);hi=np.ceil((c.max(0)+rad.max()+1-origin)/step).astype(int)+1
    local=np.full(hi-lo,10,dtype='float32')
    for (a,b),rr in zip(zip(c[:-1],c[1:]),zip(rad[:-1],rad[1:])):
        a=(a-origin)/step-lo;b=(b-origin)/step-lo
        extent=(max(rr)+.6)/step
        small=np.maximum(0,np.floor(np.minimum(a,b)-extent).astype(int));big=np.minimum(local.shape,np.ceil(np.maximum(a,b)+extent).astype(int)+1)
        sl=tuple(slice(x,y) for x,y in zip(small,big));xyz=np.ogrid[sl];d=b-a
        t=np.clip(sum((q-a[j])*d[j] for j,q in enumerate(xyz))/max(1e-12,d@d),0,1)
        sdf=np.sqrt(sum((q-a[j]-t*d[j])**2 for j,q in enumerate(xyz)))*step-(rr[0]+t*(rr[1]-rr[0]))
        np.minimum(local[sl],sdf,out=local[sl])
    sl=tuple(slice(x,y) for x,y in zip(lo,hi));field[sl]=softmin(field[sl],local,.28)
# A physical cut rim with a recessed blind bore. Its opening is tipped
# toward the eye; no flat black disk is pasted over the end.
tip=at(stub,1);axis=norm(tip-at(stub,.87));lo=np.maximum(0,np.floor((tip-origin-7)/step).astype(int))
hi=np.minimum(shape,np.ceil((tip-origin+7)/step).astype(int));sl=tuple(slice(x,y) for x,y in zip(lo,hi))
off=[q*step+origin[j]-tip[j] for j,q in enumerate(np.ogrid[sl])]
along=sum(q*axis[j] for j,q in enumerate(off));side=np.sqrt(sum((q-along*axis[j])**2 for j,q in enumerate(off)))
bore=np.maximum(side-1.42,-along-3.85);near=side<3.25
field[sl]=np.where(near,np.maximum(np.maximum(field[sl],along),-bore),field[sl])

v,f=nets(field);v=v*step+origin;v,f=simplify(v,f,24500)
edges=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);_,counts=np.unique(np.sort(edges,axis=1),axis=0,return_counts=True)
ncc,_=connected_components(coo_matrix((np.ones(len(edges)),edges.T),shape=(len(v),len(v))),directed=False)
assert ncc==1 and max(counts)==2 and min(counts)==2,(ncc,min(counts),max(counts))
assert len(v)<65536 and len(f)<30000
surface=cKDTree(v)
for i in tip_ids:
    assert surface.query(at(i,1))[0]<1.35,(i,'terminal tip lost in simplification')
centers=np.concatenate([c for c,r in lines]);radii=np.concatenate([r for c,r in lines])
_,near=cKDTree(centers).query(v);cal=np.round(np.clip(radii[near]/3.5,0,1)*255).astype('u1')
band=np.round(np.concatenate(phases)[near]*255).astype('u1')
xyz=np.round(v*256).astype('<i2');ix=f.astype('<u2').ravel()
raw=struct.pack('<II',len(v),len(ix))+xyz.tobytes()+ix.tobytes()+cal.tobytes()+band.tobytes()
out.write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
print(len(v),'vertices;',len(f),'triangles;',ncc,'component;',len(tip_ids),'tips;',len(out.read_bytes()),'packed bytes')
