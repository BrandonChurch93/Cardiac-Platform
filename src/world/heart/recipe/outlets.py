"""Reconstruct two different hollow root courses with transported local sections."""
import numpy as np
from scipy.interpolate import CubicHermiteSpline
from scipy.ndimage import gaussian_filter1d

def unit(x):return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1e-8)
def lumen(rings,transfer,aortic):
    S=len(rings);N=len(rings[0][2]);u=np.linspace(0,1,S)
    centers=transfer(np.array([[c[0],c[1],z] for z,c,r in rings]))
    center=gaussian_filter1d(centers,2,axis=0,mode='nearest')
    if aortic:
        center[:,0]+=-5*np.sin(np.pi*u)+1.6*u*u
        center[:,1]+=10.8*u;center[:,2]+=-3.6*np.sin(np.pi*u)+2.5*u*u
    else:
        center[:,0]+=-4.5*(1-u)**2+3.1*np.sin(np.pi*u)+2.4*u
        center[:,1]-=10.4*(1-u)**2+5.9*u
        center[:,2]+=2.8*np.sin(np.pi*u)+7.3*u*u
    select=[0,10,21,S-1];knots=u[select];ctrl=center[select];der=np.gradient(ctrl,knots,axis=0)
    length=np.linalg.norm(np.diff(ctrl,axis=0),axis=1).sum()
    der[-1]=unit(np.array([.31,1.,.15] if aortic else [-.10,1.,.55]))*length
    spline=CubicHermiteSpline(knots,ctrl,der);axis=unit(spline(u,1));path=spline(u)
    sourceX=transfer(np.array([[1.,0.,0.],[0.,0.,0.]]));basis=sourceX[0]-sourceX[1]
    e=unit(basis-axis*np.sum(axis*basis,axis=1)[:,None]);h=unit(np.cross(axis,e))
    angle=np.arange(N)*2*np.pi/N;radius=gaussian_filter1d(np.array([r for z,c,r in rings]),1.25,axis=0)
    rho=[];normals=[];stretch=[];outer=[];inside=[]
    for j,s in enumerate(u):
        th=angle+(.19 if aortic else -.30)*s+(.11 if aortic else -.12)*np.sin(np.pi*s)
        if aortic:
            multiplier=1.17-.26*s+.12*np.exp(-((s-.14)/.17)**2)
            oval=.085*np.cos(2*th-.4)*(.55+.45*s)
            seat=1.8*np.exp(-((s-.22)/.23)**2)*(.37+.63*np.cos(3*th+1.1))
            thick=2.1+.65*(1-s)+.65*(.5+.5*np.cos(th+.6))+.31*np.sin(2*th+.5*s)
            rake=1.8*np.sin(th+.28)+.65*np.sin(2*th-.3)+.42*np.cos(3*th+1.7)
        else:
            multiplier=1.18-.37*s+.055*s**3
            oval=.125*np.cos(2*th+1.3)*(.5+.5*s)
            seat=1.3*np.exp(-((s-.23)/.33)**2)*(.48+.52*np.cos(2*th-.74))
            thick=1.75+.48*(1-s)+.53*(.5+.5*np.sin(th+1.6))+.23*np.cos(3*th+s)
            rake=-1.85*np.sin(th-.48)+.76*np.sin(2*th+1.3)-.56*np.cos(3*th)
        # A non-uniform section, longitudinal root bulge and eccentric taper.
        r=radius[j]*multiplier*(1+oval)+seat+.24*np.cos(3*th+1.8*s)
        r=np.maximum(r,thick+2.6)
        ray=np.cos(th)[:,None]*e[j]+np.sin(th)[:,None]*h[j]
        base=path[j]+axis[j]*((s**2.5)*rake)[:,None]
        # A resected, oblique adventitial edge descends toward its anterior
        # side, differently for each outflow. The wall below rolls gradually
        # into the lip rather than a single sheared last section.
        front=ray[:,2]
        # Distribute the obliquity over the rising course: concentrating all
        # of it at the last two stations can turn the near wall back on itself.
        base[:,1]-=s**1.36*r*front*(.43 if aortic else .53)
        base[:,1]-=s**4*(.64 if aortic else 1.07)*np.exp(-((front-.65)/.30)**2)
        outer.append(base+ray*r[:,None]);inside.append(base+ray*(r-thick)[:,None])
        rho.append(thick);normals.append(ray);stretch.append(axis[j])
    outer=np.array(outer);inside=np.array(inside)
    # Round off the *wall itself*, not the aperture. Five distinct arclength
    # stations connect inner and outer tissue without a plane or a ring mesh.
    mid=(outer[-1]+inside[-1])*.5;dr=(outer[-1]-inside[-1])*.5
    arr=[*outer]
    for t in (np.pi/6,np.pi/3,np.pi/2,2*np.pi/3,5*np.pi/6):
        lip=.48*np.asarray(rho[-1])*(.78+.22*np.cos(angle+.75))
        arr.append(mid+dr*np.cos(t)+np.sin(t)*lip[:,None]*axis[-1])
    arr.extend(inside[::-1]);a=np.asarray(arr);faces=[]
    for j in range(len(a)):
        k=(j+1)%len(a)
        for i in range(N):
            ii=(i+1)%N;faces.extend(((j*N+i,j*N+ii,k*N+i),(j*N+ii,k*N+ii,k*N+i)))
    return a.reshape(-1,3),np.array(faces),outer,inside[::-1]

def audit(walls,to_world,q,f):
    """Local lumen clearance samples on FINAL indexed exterior; not patency."""
    tri=q[f];A,B,C=tri[:,0],tri[:,1],tri[:,2];ab=B-A;ac=C-A
    det=ab[:,0]*ac[:,1]-ab[:,1]*ac[:,0]
    inv=np.divide(1.,det,out=np.zeros_like(det),where=abs(det)>1e-10)
    def in_wall(p):
        x=p[0]+.000017-A[:,0];y=p[1]+.000031-A[:,1]
        u=(x*ac[:,1]-y*ac[:,0])*inv;v=(ab[:,0]*y-ab[:,1]*x)*inv
        z=A[:,2]+u*ab[:,2]+v*ac[:,2]
        return int(np.count_nonzero((abs(det)>1e-10)&(u>=0)&(v>=0)&(u+v<=1)&(z>p[2]))%2)
    result={}
    for name,(ext,inside) in walls.items():
        outer=to_world(ext.reshape(-1,3)).reshape(ext.shape)
        inner=to_world(inside[::-1].reshape(-1,3)).reshape(ext.shape)
        centers=inner.mean(1);open_counts=[];rays=[0,20,40,60]
        for j in [19,22,25,28,30,32]:
            c=centers[j];points=[c,*list(c+.48*(inner[j,rays]-c))]
            open_counts.append(sum(1-in_wall(p) for p in points))
        wall=np.linalg.norm(outer[-1]-inner[-1],axis=1)
        result[name]={'designRimThicknessMmMinMedianMax':np.percentile(wall,[0,50,100]).round(4).tolist(),
            'designMouthCenterMm':centers[-1].round(4).tolist(),'testedStationsOf32':[19,22,25,28,30,32],
            'voidSamplesOfFiveOnFinalShellAtEachStation':open_counts}
    return result
