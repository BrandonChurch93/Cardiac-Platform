"""Independent, seeded exemplars. This synthesizer reads only pooled numerical
statistics; it has no source-image access, phase, patch fragments or RGB input."""
from pathlib import Path
import json,numpy as np
from scipy import ndimage as nd
from lamina import pack
ROOT=Path(__file__).resolve().parents[1]
def build():
    S=json.loads((ROOT/'square-statistics.json').read_text())['classes']
    rng=np.random.default_rng(20261201);N=512;y,x=np.mgrid[0:N,0:N];tau=np.pi*2
    freq=np.fft.fftfreq(N);fy,fx=np.meshgrid(freq,freq,indexing='ij')
    radius=np.hypot(fx,fy);angle=np.mod(np.arctan2(fy,fx),np.pi)
    def z(a):return (a-a.mean())/max(a.std(),1e-8)
    def noise(role):
        fields=S[role];power=np.zeros((N,N));scale=N/fields['cropXYWH'][2]
        for i,E in enumerate(fields['octaveEnergyFractions']):
            k=1/(2**(i+1.5)*scale)
            radial=np.exp(-.5*(np.log2(np.maximum(1e-8,radius/k))/.48)**2)
            ori=np.array(fields['orientationFractionsSixBinsPerOctave'][i]);u=angle/np.pi*6-.5
            j=np.floor(u).astype(int);v=u-j;direction=(1-v)*ori[j%6]+v*ori[(j+1)%6]
            weight=radial*direction;power+=E*weight/max(weight.sum(),1e-12)
        phase=np.fft.fft2(rng.standard_normal((N,N)));phase/=np.maximum(abs(phase),.0001)
        return z(np.fft.ifft2(phase*np.sqrt(power)).real)
    stromal=noise('muscle');lipid=noise('lipid');bed=noise('bed')
    # Non-paired fibrils: scattered finite streamlines travel through a new
    # direction field informed by the measured dominant spectral orientation.
    orient=np.array(S['muscle']['orientationFractionsSixBinsPerOctave'][2])
    a0=.5*np.angle(np.sum(orient*np.exp(1j*2*(np.arange(6)+.5)*np.pi/6)))+np.pi/2
    drift=z(nd.gaussian_filter(rng.normal(size=(N,N)),36,mode='wrap'));fibre=np.zeros((N,N))
    px=rng.uniform(0,N,1250);py=rng.uniform(0,N,len(px));theta=rng.normal(a0,.26,len(px))
    muscleSpacing=S['muscle']['broadPeakSeparationPixelsP25P50P85'][1]*N/S['muscle']['cropXYWH'][2]
    duration=np.clip(rng.lognormal(np.log(muscleSpacing*.94),.68,len(px)),7,108);amp=rng.uniform(.22,1.,len(px))
    def splat(arr,px,py,amp):
        ix=np.floor(px).astype(int);iy=np.floor(py).astype(int);dx=px-ix;dy=py-iy
        for h,k,m in [(0,0,(1-dx)*(1-dy)),(1,0,dx*(1-dy)),(0,1,(1-dx)*dy),(1,1,dx*dy)]:
            np.add.at(arr,((iy+k)%N,(ix+h)%N),amp*m)
    for j in range(108):
        v=nd.map_coordinates(drift,[py,px],order=1,mode='grid-wrap');theta+=.13*np.sin(a0+.62*v-theta)+rng.normal(0,.028,len(px))
        px+=.86*np.cos(theta);py+=.86*np.sin(theta)
        splat(fibre,px,py,amp*np.sin(np.pi*np.clip(j/duration,0,1))**.62*(j<duration))
    # A new finite branching microvascular population. This is underneath the
    # geometric coronary and masked away from naked muscle, never a cloned vessel.
    cap=np.zeros((N,N))
    def walk(px,py,a,length,weight,depth):
        bend=rng.uniform(-.45,.45);phase=rng.uniform(0,tau);fork=int(length*rng.uniform(.37,.73))
        for j in range(length):
            u=j/length;a+=rng.normal(0,.047)+.018*np.sin(phase+u*5)+.019*bend
            px+=.73*np.cos(a);py+=.73*np.sin(a)
            splat(cap,np.array([px]),np.array([py]),np.array([weight*(1-u)**.70*min(1,.15+j/6)]))
            if j==fork and depth:walk(px,py,a+rng.choice([-1,1])*rng.uniform(.40,1.03),int(length*rng.uniform(.38,.60)),weight*.69,depth-1)
    bedSpacing=S['bed']['broadPeakSeparationPixelsP25P50P85'][1]*N/S['bed']['cropXYWH'][2]
    count=int(np.clip(.23*(N/bedSpacing)**2,30,85))
    for i in range(count):walk(rng.uniform(0,N),rng.uniform(0,N),rng.uniform(0,tau),int(rng.uniform(1.3,3.8)*bedSpacing),rng.uniform(.38,1.),2)
    collagen=np.clip(.39+.63*S['muscle']['opponentResidualStd']*stromal+.36*(1-np.exp(-2.2*nd.gaussian_filter(fibre,.74,mode='wrap'))),0,1)
    # Soft volume exemplars formed by unequal superposed lobes, shaded in 3D at runtime.
    # No Voronoi competition or repeated hard cell border.
    lipidSpacing=S['lipid']['broadPeakSeparationPixelsP25P50P85'][1]*N/S['lipid']['cropXYWH'][2]
    total=int(np.clip(.92*(N/lipidSpacing)**2,45,165))
    blobs=np.zeros((N,N));seeds=rng.uniform(0,N,(total,2));sizes=rng.lognormal(np.log(.38*lipidSpacing),.50,total)
    for (cx,cy),s in zip(seeds,sizes):
        du=(x-cx+N/2)%N-N/2;dv=(y-cy+N/2)%N-N/2;a=rng.uniform(0,np.pi)
        u=du*np.cos(a)+dv*np.sin(a);v=-du*np.sin(a)+dv*np.cos(a)
        blobs+=rng.uniform(.5,1.6)*np.exp(-.5*((u/(s*1.35))**2+(v/(s*.82))**2))
    bulk=np.clip(.13+.69*(1-np.exp(-.9*blobs))+.44*S['lipid']['opponentResidualStd']*lipid,0,1)
    tiny=np.clip((1-np.exp(-2.1*nd.gaussian_filter(cap,.68,mode='wrap')))*(.88+.10*np.tanh(bed)),0,1)
    water=np.clip(.5+.13*noise('bed')+.075*lipid+.05*stromal,0,1)
    pixels=np.stack([collagen,bulk,tiny,water],axis=-1);pack('membrane.field',np.round(pixels*63)/63)
if __name__=='__main__':build()
