"""One authored cluster above and beside the canonical FJ2645 segment.
Only scalar three-dimensional materials. No surface, image, product or randomness.
"""
import numpy as np
from scipy.spatial import cKDTree
from scipy import ndimage as nd
from section_geometry import chart,daughter,unit,Hc,HF,Dc,DF,Pc,PF,near,sampled
from section_flights import polygon_columns,plane,interval

# Arc station, lateral offset, depth, half-length/width/thickness, yaw (radians),
# axial curve, asymmetric shoulder, twist. Distinct whole 3-D bodies, not cell walls.
BODIES=[
 (4.88,-.43,.34,1.04,.55,.265,-.21,.145,-.12,.62),
 (5.21, .53,.75,.93,.54,.34, .35,-.18,.16,-.51),
 (6.14, .26,.265,.85,.48,.225,-.16,.155,.095,.85),
 (6.60,-.55,.65,.95,.50,.34, .28,-.19,-.12,-.70),
 (7.36, .69,.62,.91,.49,.30,-.34,.15,.13,.58),
 (7.83,-.68,.30,.87,.55,.235,.22,-.13,.14,-.61),
 (7.68,-.01,.165,.58,.32,.115,-.38,.08,-.06,.40),
 (8.34, .80,.31,.71,.49,.22,.46,-.105,-.095,-.91),
 (5.92,-.98,.83,.50,.31,.245,-.57,.087,.07,.49),
]
# Open ruled stromal veils pass obliquely BETWEEN and THROUGH selected lobes.
# Each record has center s,b,h, half-length and half-width, horizontal orientation,
# depth slope across its breadth, depth slope down length, and two independent bends.
VEILS=[
 (5.02,-.05,.48,1.16,.59,.56,.45,-.08,.12,-.07),
 (5.69, .31,.38,1.08,.46,-.74,-.42,.09,-.10,.10),
 (6.46,-.40,.49,1.12,.63,.36,.53,.10,.13,.05),
 (7.10, .45,.40,1.07,.52,-.65,-.61,-.08,-.08,.11),
 (7.86,-.27,.24,.98,.46,.59,.30,.03,.095,-.05),
 (8.30, .49,.48,.85,.47,-.37,.52,-.09,.075,.09),
]
def sm(x):x=np.clip(x,0,1);return x*x*(3-2*x)
cp=chart(daughter);arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(cp,axis=0),axis=1))]
ss=np.arange(0,arc[-1],.022);cp=np.stack([np.interp(ss,arc,cp[:,k]) for k in range(3)],axis=1)
tg=unit(np.gradient(cp[:,:2],axis=0));side=np.c_[-tg[:,1],tg[:,0]];tree=cKDTree(cp[:,:2])
def frame(x,y):
    sh=x.shape;pts=np.stack([x,y],-1).reshape(-1,2);_,i=tree.query(pts);v=pts-cp[i,:2]
    return (ss[i]+(v*tg[i]).sum(1)).reshape(sh),(v*side[i]).sum(1).reshape(sh)
def source_fields(s,b,h):
    # 3-D asymmetry: a curved off-axis spine, changing axial section, vertical
    # roll, and a multi-lobed non-rotational profile. There is deliberately no
    # distance to a cellular outline in the surface plane.
    h,s,b=np.broadcast_arrays(h,s,b);best=np.zeros_like(h);label=np.zeros(h.shape,np.uint8);veil=np.zeros_like(h);strongest=np.zeros_like(h);veilID=np.zeros(h.shape,np.uint8)
    for j,(s0,b0,d,L,W,T,yaw,bow,shoulder,twist) in enumerate(BODIES):
        x=s-s0;y=b-b0;u=(x*np.cos(yaw)+y*np.sin(yaw))/L;uc=np.clip(u,-1.2,1.2)
        v=-x*np.sin(yaw)+y*np.cos(yaw);v-=bow*(1-uc**2)+shoulder*uc*(1-uc**2)
        dz=h-d-.065*uc-.052*np.sin(2.4*uc+.71*j)-(.16*np.sin(twist+1.25*uc))*v
        vy=v/(W*(1+.10*uc+.09*np.sin(2.7*uc+.5*j)));vz=dz/(T*(1-.12*uc))
        phi=np.arctan2(vz,vy);rho=np.hypot(vy,vz);p=phi+twist*uc+.4*j
        section=1+.14*np.cos(2*p+.42*j)+.135*np.sin(3*p+.28*j)+.052*np.cos(4*p+uc)
        metric=abs(u)**(2.25+.35*np.sin(j))+(rho/section)**(2.2+.22*np.cos(j))
        q=(.87+.075*np.cos(uc*1.7+.17*j))*sm((1.12-metric)/.36)
        win=q>best;label[win]=j+1;best=np.maximum(best,q)
    for j,(s0,b0,h0,L,W,ang,across,down,bend1,bend2) in enumerate(VEILS):
        x=s-s0;y=b-b0;u=(x*np.cos(ang)+y*np.sin(ang))/L;v=-x*np.sin(ang)+y*np.cos(ang)
        k=np.clip(u,-1.2,1.2);v-=bend1*(1-k*k)+.055*np.sin(2.1*k+j)
        # Two unequal free edges, and a finite rather than annular support.
        vl=-W*(.82+.24*np.cos(2.8*k+.68*j));vr=W*(.69+.22*np.sin(3.4*k+1.17*j))
        edge=sm((1-abs(u))/.22)*sm((v-vl)/.10)*sm((vr-v)/.10)
        mid=h0+across*v+down*k+bend2*np.sin(2.5*k+j)+.08*v*k
        # Fibril compaction on the ribbon is irregular; paths have different
        # lateral starting points and bends. It is not a repeated stripe tile.
        q1=np.exp(-((v+.13-.062*np.sin(2.8*k+.35*j))/.084)**2)
        q2=np.exp(-((v-.09-.072*k*k+.026*np.cos(4*k+j))/.065)**2)
        q3=np.exp(-((v-.28+.10*k)/.055)**2)
        dz=abs(h-mid);density=edge*sm((.15-dz)/.095)*(.50+.42*np.maximum.reduce([q1,q2,.8*q3]))
        win=density>strongest;veilID[win]=j+1;strongest=np.maximum(strongest,density);veil=1-(1-veil)*(1-density)
    return best,label,veil,veilID

class Canopy:
    def __init__(self):
        self.host=polygon_columns(Hc,HF)[0]
        self.lumens=[interval(*polygon_columns(p,f)) for p,f in [(Dc,DF),(Pc,PF)]]
    def supports(self,x,y,exact=False):
        if exact:
            pts=np.stack([x.ravel(),y.ravel()],axis=1);sh=x.shape
            def at(p,f,lower=False):
                t=near(p[f],pts,.5);return sampled(t,pts,lower).reshape(sh)
            host=at(Hc,HF);l=[]
            for p,f in [(Dc,DF),(Pc,PF)]:
                hi,lo=at(p,f),at(p,f,True);ok=np.isfinite(hi)&np.isfinite(lo);l.append((host-hi,host-lo,ok))
        else:
            sh=x.shape
            def at(a):return plane(a,x.ravel(),y.ravel()).reshape(sh)
            host=at(self.host);l=[(host-at(hi),host-at(lo),at(ok)>.5) for hi,lo,ok in self.lumens]
        return host,l
    def material(self,s,b,h,lumens):
        raw,idx,v,veilID=source_fields(s,b,h);cover=sm((h-.040)/.075)
        lumenGate=np.ones_like(raw)
        for top,bottom,ok in lumens:
            aboveOrBelow=np.maximum(top-h,h-bottom);lumenGate*=np.where(ok,sm((aboveOrBelow-.045)/.09),1.)
        gate=cover*lumenGate
        # Veils replace (rather than decorate) a limited portion of lipid.
        lip=raw*gate*(1-.76*v);fib=v*gate
        return lip,fib,idx,raw,v,cover,lumenGate,veilID
    def values(self,x,y,h,exact=False):
        host,l=self.supports(x,y,exact);s,b=frame(x,y)
        # h can add a depth axis to the lateral sample grid.
        if h.ndim>s.ndim:s=s[...,None];b=b[...,None];l=[tuple(a[...,None] for a in v) for v in l]
        return self.material(s,b,h,l)
