"""Linear-integral transport of random seeds along a varying continuous field.
No paired endpoints, connected fan motifs, Voronoi labels, or reference pixels."""
import numpy as np
from scipy import ndimage as nd
from lamina import pack

def build():
    rng=np.random.default_rng(20261201);N=1024
    y,x=np.mgrid[0:N,0:N].astype('f4');tau=2*np.pi
    def field(scale):
        z=nd.gaussian_filter(rng.normal(size=(N,N)).astype('f4'),scale,mode='wrap')
        return (z-z.mean())/max(z.std(),1e-10)
    sample=lambda a,x,y:nd.map_coordinates(a,np.stack([y,x]),order=1,mode='grid-wrap',prefilter=False)
    θ=.52*np.sin(tau*x/N+.35*np.sin(tau*y/N))+.47*field(82)+.18*field(27)
    def conv(theta,source,speed,steps):
        vx=np.cos(theta)*speed;vy=np.sin(theta)*speed;res=source.copy();total=1.
        for sense in [-1,1]:
            px=x.copy();py=y.copy()
            for j in range(1,steps+1):
                dx=sample(vx,px,py);dy=sample(vy,px,py)
                px+=sense*dx;py+=sense*dy
                weight=(1-j/(steps+1))**.62;res+=sample(source,px,py)*weight;total+=weight
        out=res/total;return (out-out.mean())/out.std()
    vel=1.1+.65*np.tanh(field(38))
    # Strands appear and expire as the transported high-frequency density
    # crosses thresholds. The two interleaved layers share no paired ends.
    strand=conv(θ,field(1.0),vel,26)
    fine=conv(.77*θ+.61+.28*field(51),field(.73),vel*.81,18)
    haze=conv(θ+.21,field(5.2),vel*1.45,22)
    patch=.56+.44*np.tanh(.78*field(48)+.35*haze)
    yarn=np.clip((strand-.24)*.46,0,.98)*(.17+.83*patch)
    yarn+=np.clip((fine-.68)*.22,0,.52)*(.42+.40*(1-patch))
    veil=np.clip(.39+.22*haze+.12*field(19),0,1)
    lipid=np.clip(.45+.20*field(19)+.13*field(6),0,1)
    pack('membrane.field',np.stack([np.clip(yarn,0,1),veil,lipid,np.ones_like(veil)],axis=-1))
if __name__=='__main__':build()
