"""Private analysis; no image arrays, patches, phase or per-pixel values are saved."""
from pathlib import Path
from io import BytesIO
import subprocess,hashlib,json
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
PIN='a8c884940738a927dbd7b50b782d5901ed1f43aa'
items=[('lipid',1,(730,190,420),'cfba4bbbfeccc3c05253d1a39fa13eeb3d56f2ae04d2e0931c90590f63ed7047'),
       ('muscle',2,(465,134,640),'b946b355037b9660b5cd5307516291a6424d653295459927e7f49637debd8649'),
       ('bed',3,(104,541,480),'f3cae3d58f213ce9e7d0cba438418ddaed3c081962af0359f6dc9c9ceea36d09')]
def measure(kind):
    p=.04045;srgb=kind/255.;return np.where(srgb<=p,srgb/12.92,((srgb+.055)/1.055)**2.4)
ledger={'sourceRevision':PIN,'model':'GPT Image 2.6 Sunburst, Round 7 prompt log, December 1 2026. Project-held generated drafts; no scanner, no new model invocation.','releaseRights':'Original generation plan and external rights unverified; NO grant claimed for spatial derivatives. Only non-reconstructive, pooled scalar statistics retained.','classes':{}}
for role,id,(x,y,n),expected in items:
    path=f'references/drafts/Cardiac Platform - Round 7 B-{id} - 1254x1254.png'
    blob=subprocess.check_output(['git','show',PIN+':'+path]);assert hashlib.sha256(blob).hexdigest()==expected
    rgb=measure(np.array(Image.open(BytesIO(blob)).convert('RGB').crop((x,y,x+n,y+n)),dtype=float))
    ll=np.log(.004+rgb);lum=np.log(.004+np.einsum('ijk,k->ij',rgb,[.2126,.7152,.0722]))
    med=nd.median_filter(lum,size=5);res=lum-nd.gaussian_filter(med,13)
    sat=(rgb.max(2)-rgb.min(2))/np.maximum(.05,rgb.max(2))
    spec=((res>.14)&(lum>np.percentile(lum,87)))|((sat<np.percentile(sat,12))&(lum>np.percentile(lum,93)))
    good=~nd.binary_dilation(spec,iterations=2)
    def clean(a):
        den=nd.gaussian_filter(good.astype(float),5.2)
        fill=nd.gaussian_filter(a*good,5.2)/np.maximum(.00001,den)
        a=np.where(good,a,fill);return a-nd.gaussian_filter(a,29)
    # Opponent contrasts cancel neutral directional illumination. Low-frequency
    # illumination and bright wet outliers are explicitly discarded for every class.
    opponent={'muscle':ll[:,:,2]-ll[:,:,0],'lipid':ll[:,:,1]-ll[:,:,0],'bed':ll[:,:,0]-ll[:,:,1]}[role]
    sig=.84*clean(opponent)+.16*clean(lum);v=np.clip(sig,np.percentile(sig,1.5),np.percentile(sig,98.5))
    ctr=v-np.median(v);scale=np.std(ctr)+1e-8;unit=ctr/scale
    ang=[];rad=[]
    freq=np.fft.fftshift(np.fft.fftfreq(n));fy,fx=np.meshgrid(freq,freq,indexing='ij')
    r=np.hypot(fx,fy);a=np.mod(np.arctan2(fy,fx),np.pi);t=np.hanning(n)
    power=abs(np.fft.fftshift(np.fft.fft2(unit*t[:,None]*t[None,:])))**2
    for lo,hi in zip([2,4,8,16,32,64],[4,8,16,32,64,128]):
        mask=(r>=1/hi)&(r<1/lo);s=power[mask].sum();aa=[power[mask&(a>=j*np.pi/6)&(a<(j+1)*np.pi/6)].sum()/max(s,1e-15) for j in range(6)]
        ang.append(np.round(aa,2).tolist());rad.append(float(s))
    mask=unit>np.percentile(unit,79);lab,ns=nd.label(mask);areas=np.bincount(lab.flatten())[1:];areas=areas[(areas>=6)&(areas<=n*n*.04)]
    coarse=nd.gaussian_filter(unit,8,mode='reflect')
    peaks=np.argwhere((coarse==nd.maximum_filter(coarse,size=25))&(coarse>np.percentile(coarse,58)))
    nearest=cKDTree(peaks).query(peaks,k=2)[0][:,1]
    ledger['classes'][role]={'file':path,'sha256':expected,'cropXYWH':[x,y,n,n],'excludedGlintFraction':round(1-good.mean(),3),
      'opponentResidualStd':round(scale,3),'marginalQuantiles':np.round(np.percentile(unit,[2,15,50,80,98]),1).tolist(),
      'octaveEnergyFractions':np.round(np.array(rad)/sum(rad),2).tolist(),'orientationFractionsSixBinsPerOctave':ang,
      'above79thComponentEquivalentRadiusPixelsP25P50P85':np.round(np.sqrt(np.percentile(areas,[25,50,85])/np.pi),1).tolist(),
      'broadPeakSeparationPixelsP25P50P85':np.round(np.percentile(nearest,[25,50,85]),1).tolist()}
(ROOT/'square-statistics.json').write_text(json.dumps(ledger,indent=2)+'\n')
