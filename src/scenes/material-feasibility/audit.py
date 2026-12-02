"""Private numerical source audit. No images, material assets, render, extracted maps or network requests created.
Requires already-installed numpy (BSD), scipy (BSD-3-Clause) and Pillow (MIT-CMU); offline QA only.
Run: python src/scenes/material-feasibility/audit.py PRIVATE_SOURCE_DIR OUTSIDE_REPO_JSON
"""
import sys, json, struct, hashlib, io
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image, __version__ as pillow_ver
import scipy
sha=lambda b:hashlib.sha256(b).hexdigest()
folder=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();repo=Path.cwd().resolve()
assert not folder.is_relative_to(repo) and not out.is_relative_to(repo)
raw=(folder/'human-heart.glb').read_bytes(); assert sha(raw)=='8ef01812200a1a388c12cdd79ac0c052cd86f9dfcc941f89c1124a48ebf9c45c'
lic=(folder/'LICENSE.txt').read_bytes();manifest=(folder/'manifest.json').read_bytes()
assert len(raw)==json.loads(manifest)['files']['glb']['bytes'];assert b'CC0 1.0' in lic
assert struct.unpack_from('<III',raw)==(0x46546c67,2,len(raw))
jl=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+jl]);ba=28+jl
assert len(doc['nodes'])==len(doc['meshes'])==len(doc['materials'])==1 and not any(k in doc['nodes'][0] for k in ('matrix','scale','rotation','translation'))
pr=doc['meshes'][0]['primitives'][0];mat=doc['materials'][0];pbr=mat['pbrMetallicRoughness']
def att(i):
 a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];dt={5126:'<f4',5125:'<u4'}[a['componentType']];n={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
 return np.ndarray((a['count'],n),dtype=dt,buffer=raw,offset=ba+v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',4*n),4))
pos=att(pr['attributes']['POSITION']).astype('f8')*1000 # glTF meters => mm
uv=att(pr['attributes']['TEXCOORD_0']).astype('f8');T=att(pr['indices']).ravel();assert len(T)%3==0;T=T.reshape(-1,3)
assert np.min(uv)>=-1e-6 and np.max(uv)<=1+1e-6
maps={};images={}
for name,tx in [('base',pbr['baseColorTexture']),('normal',mat['normalTexture']),('metallicRoughness',pbr['metallicRoughnessTexture'])]:
 assert tx.get('texCoord',0)==0 and not tx.get('extensions')
 i=doc['textures'][tx['index']]['source'];im=doc['images'][i];v=doc['bufferViews'][im['bufferView']];p=ba+v.get('byteOffset',0);bb=raw[p:p+v['byteLength']]
 with Image.open(io.BytesIO(bb)) as I: maps[name]=np.asarray(I.convert('RGB'))
 images[name]={'textureIndex':tx['index'],'imageIndex':i,'imageName':im['name'],'mime':im['mimeType'],'bytes':len(bb),'sha256':sha(bb),'shape':list(maps[name].shape)}
 assert maps[name].shape==(4096,4096,3)
def cross(a,b):return a[...,0]*b[...,1]-a[...,1]*b[...,0]
def pct(a):return {f'p{q:g}':round(float(v),5) for q,v in zip([1,5,50,95,99],np.percentile(a,[1,5,50,95,99]))}
def stats(a):return {'mean':round(float(np.mean(a)),5),'sd':round(float(np.std(a)),5),**pct(a)}
def channel(a):return [stats(x) for x in a.T]
def bary(points,tri):
 A=tri[:,0];E=tri[:,1]-A;F=tri[:,2]-A;D=cross(E,F)
 with np.errstate(divide='ignore',invalid='ignore'):
  ap=points[None,:,:]-A[:,None,:];b=cross(ap,F[:,None,:])/D[:,None];c=cross(E[:,None,:],ap)/D[:,None]
  return np.stack((1-b-c,b,c),axis=-1)
# Estimate overlap by exact barycentric ownership of stratified random points on [0,1]^2.
# Independent of UV triangle count/area sum. Do not mask holes, seams or stacked UV shells.
U=uv[T];uvmin=U.min(axis=1);uvmax=U.max(axis=1);b=64
lo=np.clip((uvmin*b).astype(int),0,b-1);hi=np.clip((uvmax*b).astype(int),0,b-1)
nx,ny=(hi-lo+1).T;repeat=nx*ny;triid=np.repeat(np.arange(len(T)),repeat);off=np.arange(len(triid))-np.repeat(np.cumsum(repeat)-repeat,repeat)
bucket=lo[triid,0]+off%nx[triid]+b*(lo[triid,1]+off//nx[triid]);order=np.argsort(bucket);freq=np.bincount(bucket,minlength=b*b);ends=np.r_[0,np.cumsum(freq)];triid=triid[order]
rng=np.random.default_rng(20261202);covered=[];counts=[];n=16
for k in range(b*b):
 grid=np.stack(np.meshgrid(np.arange(4),np.arange(4)),axis=-1).reshape(-1,2)
 xy=(np.array([k%b,k//b])+(grid+rng.random((n,2)))/4)/b
 ids=triid[ends[k]:ends[k+1]];w=bary(xy,U[ids]);owners=((w>1.e-10).all(axis=2)).sum(axis=0)
 counts.extend(owners);covered.append(xy[owners>0])
cc=np.array(counts);covered=np.vstack(covered)
surface=pos[T];se=surface[:,1]-surface[:,0];sf=surface[:,2]-surface[:,0]
surf_area=np.linalg.norm(np.cross(se,sf),axis=1)*.5;uvarea=np.abs(cross(U[:,1]-U[:,0],U[:,2]-U[:,0]))*.5
def gather(Q):
 ij=np.clip(np.floor(Q*4096).astype(int),0,4095);return {k:v[ij[:,1],ij[:,0]] for k,v in maps.items()}
def summarize(Q):
 M=gather(Q);base=M['base'].astype(float);norm=M['normal'].astype(float)/127.5-1;rough=M['metallicRoughness'][:,1].astype(float)/255;metal=M['metallicRoughness'][:,2]/255
 angle=np.degrees(np.arctan2(np.linalg.norm(norm[:,:2],axis=1),norm[:,2]))
 rgb=np.where(base/255<=.04045,base/255/12.92,((base/255+.055)/1.055)**2.4);lum=rgb@[.2126,.7152,.0722]
 ij=np.clip(np.floor(Q*4096).astype(int),0,4095);x,y=ij.T;B=maps['base']
 def luma(x,y):return B[np.clip(y,0,4095),np.clip(x,0,4095),:].astype(float)@[.2126,.7152,.0722]
 corr={}
 for h in (1,2,4,8):
  X=np.stack([luma(x+h,y)-luma(x-h,y),luma(x,y+h)-luma(x,y-h),np.ones(len(x))],axis=1)
  N=norm[:,:2];pred=X@np.linalg.lstsq(X,N,rcond=None)[0];r2=1-((N-pred)**2).sum()/((N-N.mean(axis=0))**2).sum()
  corr[str(h)]={'jointR2PredictingNormalXYFromBaseLumaGradient':round(float(r2),5),'pearsonDxNormalX':round(float(np.corrcoef(X[:,0],N[:,0])[0,1]),5),'pearsonDyNormalY':round(float(np.corrcoef(X[:,1],N[:,1])[0,1]),5)}
 return {'baseRGB8':channel(base),'baseLinearLuma':stats(lum),'normalTiltDegrees':stats(angle),'normalTiltOver10DegFraction':float(np.mean(angle>10)),
  'normalRGB8':channel(M['normal']),'roughness0to1':stats(rough),'metallic0to1':stats(metal),'rBaseLumaVsRoughness':float(np.corrcoef(rough,lum)[0,1]),
  'normalRelationship':corr,'glTFMaterial':{'normalScale':mat['normalTexture'].get('scale',1),'roughnessFactor':pbr.get('roughnessFactor',1),'metallicFactor':pbr.get('metallicFactor',1)}}
# A single interior *as-filed +Z* square, away from the outer silhouette.
# Name is object coordinates, not validated anatomical orientation. Sample nearest double-sided projected face.
side=12;N=241;center=[0.,54.];xs=center[0]+np.linspace(-side/2,side/2,N);ys=center[1]+np.linspace(-side/2,side/2,N)
xy2=surface[:,:,:2];bbmin=xy2.min(axis=1);bbmax=xy2.max(axis=1)
sel=np.flatnonzero((bbmin[:,0]<=xs[-1])&(bbmax[:,0]>=xs[0])&(bbmin[:,1]<=ys[-1])&(bbmax[:,1]>=ys[0]))
points=np.stack(np.meshgrid(xs,ys),axis=-1);face=np.full((N,N),-1);z=np.full((N,N),-np.inf);outUV=np.zeros((N,N,2))
for i in sel:
 xl,xr=np.searchsorted(xs,bbmin[i,0]),np.searchsorted(xs,bbmax[i,0],'right');yl,yr=np.searchsorted(ys,bbmin[i,1]),np.searchsorted(ys,bbmax[i,1],'right')
 if xr<=xl or yr<=yl:continue
 sl=np.s_[yl:yr,xl:xr];pgrid=points[sl];w=bary(pgrid.reshape(-1,2),xy2[i:i+1])[0].reshape(pgrid.shape[:2]+(3,));depth=w@surface[i,:,2]
 new=(np.min(w,axis=2)>=-1e-9)&(depth>z[sl]);z[sl][new]=depth[new];face[sl][new]=i;outUV[sl][new]=(w@U[i])[new]
valid=face>=0;assert valid.all(),'Patch intersects background; no extrapolation'
patch=outUV[valid];ft=face[valid];target=face[N//2,N//2]
# Physical principal texels/mm via the UV differential in an orthonormal triangle tangent plane.
idx=np.unique(ft);lt=se[idx]/np.linalg.norm(se[idx],axis=1)[:,None];xx=np.linalg.norm(se[idx],axis=1);yx=(sf[idx]*lt).sum(axis=1);yy=np.sqrt(np.maximum(0,(sf[idx]*sf[idx]).sum(axis=1)-yx*yx))
J=np.empty((len(idx),2,2));J[:,:,0]=(U[idx,1]-U[idx,0])*4096/xx[:,None];J[:,:,1]=((U[idx,2]-U[idx,0])*4096-J[:,:,0]*yx[:,None])/yy[:,None]
sv=np.linalg.svd(J,compute_uv=False);loc=np.searchsorted(idx,ft);low=sv[loc,1];high=sv[loc,0];gm=np.sqrt(low*high)
# Projected texels/mm additionally take surface slant into account.
P=np.stack([xy2[idx,1]-xy2[idx,0],xy2[idx,2]-xy2[idx,0]],axis=2);S=np.stack([U[idx,1]-U[idx,0],U[idx,2]-U[idx,0]],axis=2)*4096
pv=np.linalg.svd(S@np.linalg.inv(P),compute_uv=False)[loc]
depthResidual=z-gaussian_filter(z,sigma=.8/(side/(N-1)),mode='nearest');inside=depthResidual[24:-24,24:-24]
audit={'purpose':'Private synthetic material-source numerical feasibility; no asset pixels, generated art, rendering, anatomical assessment or permission to ship.',
 'source':{'glb':'https://grab3d.com/dl/human-heart/human-heart.glb','terms':'https://grab3d.com/dl/human-heart/LICENSE.txt','manifest':'https://grab3d.com/dl/human-heart/manifest.json',
 'glbSha256':sha(raw),'licenseSha256':sha(lic),'manifestSha256':sha(manifest),'glbBytes':len(raw),'origin':json.loads(manifest)['origin']},
 'tools':{'numpy':np.__version__,'scipy':scipy.__version__,'Pillow':pillow_ver},'gltf':{'asset':doc['asset'],'vertices':len(pos),'triangles':len(T),'boundsMm':[pos.min(axis=0).tolist(),pos.max(axis=0).tolist()],'material':mat,'images':images,'normals':'vertex NORMAL plus normalTexture; no displacement or height texture bound','tangentsInGLB':'TANGENT' in pr['attributes']},
 'uv':{'min':uv.min(axis=0).tolist(),'max':uv.max(axis=0).tolist(),'summedUvTriangleArea':float(uvarea.sum()),'surfaceTriangleAreaMm2':float(surf_area.sum()),'stratifiedSites':len(cc),'occupied':int((cc>0).sum()),'multiplyCovered':int((cc>1).sum()),'maxOwnersAtSite':int(cc.max()),'estimatedFractionMultiplyCoveredAmongOccupied':float(np.mean(cc[cc>0]>1))},
 'occupiedAtlasStats':summarize(covered),'patch':{'asFiledView':'+Z, orthographic local metrology; native glTF meter-unit conversion','pickMm':[0.,54.,float(z[N//2,N//2])],'centralTriangle':int(target),'widthMm':side,'surfaceSites':int(valid.sum()),'faceCount':len(idx),'depthMmRange':[float(z.min()),float(z.max())],'densityTexelsPerTrueSurfaceMm':{'weakPrincipal':pct(low),'strongPrincipal':pct(high),'areaEquivalent':pct(gm)},'densityTexelsPerProjectedMm':{'weakPrincipal':pct(pv[:,1]),'strongPrincipal':pct(pv[:,0])},
 'depthHighpass0p8mmSigma':{'centralInteriorResidualMm':stats(inside.flatten()),'meaning':'curvature plus geometry relief residual, not an isolated normal-map height'},'mapStats':summarize(patch),
 'native3840TestWidthsMm':{str(w):{'pixelsPerMm':3840/w,'fractionSitesNominallyOneTexelPerPixelInBothProjectedAxes':float(np.mean(pv[:,1]>=3840/w))} for w in [32,64,80]}}}
out.write_text(json.dumps(audit,indent=2,allow_nan=False)+'\n')
