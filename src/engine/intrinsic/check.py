"""Rebuild first. Only afterwards read held-out probes and the actual case fixtures."""
from collections import Counter
import argparse,hashlib,json,subprocess
import numpy as np
from scipy import ndimage
from chart import Chart
from mesh import HERE,SPEC,unit
from topology import audit

def describe_errors(measures):
    complete=[m for m in measures if m['complete']]
    errors=np.asarray([m['deltaMm'] for m in complete])
    return {'total':len(measures),'complete':len(complete),'incomplete':len(measures)-len(complete),
      'uniqueIncompleteReasons':sorted({reason for m in measures if not m['complete'] for reason in m['reasons']}),
      'minSignedMm':float(errors.min()) if len(errors) else None,'maxSignedMm':float(errors.max()) if len(errors) else None,
      'meanSignedMm':float(errors.mean()) if len(errors) else None,'medianAbsoluteMm':float(np.median(np.abs(errors))) if len(errors) else None,
      'maxAbsoluteMm':float(np.max(np.abs(errors))) if len(errors) else None,'rmsMm':float(np.sqrt(np.mean(errors**2))) if len(errors) else None}

def evaluate(c,full=False,show_mask=False):
    nx,ny=SPEC['chartSize'];mask=np.zeros((ny,nx),dtype=np.uint8);reasons=Counter();examples={};rt=[0.,0.]
    for v in range(ny):
        for u in range(nx):
            h=c.to_surface([u,v]);key='accepted' if h['ok'] else h['reason'];reasons[key]+=1;examples.setdefault(key,[u,v])
            if not h['ok']:continue
            mask[v,u]=1
            for h2 in [c.from_rest(h['rest']),c.from_face(h['face'],h['bary'])]:
                assert h2['ok'],(u,v,h2)
                rt[0]=max(rt[0],float(np.linalg.norm(np.array(h2['uv'])-[u,v])))
                rt[1]=max(rt[1],float(np.linalg.norm(np.subtract(h2['rest'],h['rest']))))
    assert max(rt)<1e-6 and 0<mask.sum()<nx*ny
    labels,comp=ndimage.label(mask)
    holes,n_holes=ndimage.label(ndimage.binary_fill_holes(mask)&~mask.astype(bool))
    hole_sizes=np.bincount(holes.ravel())[1:]
    # Reverse coverage: distinct area-weighted faces cannot be inferred merely
    # from counting regularly spaced chart points.
    fc=Counter();face_examples={};centroid_xyz_err=0.
    for face in c.ids:
        h=c.from_face(int(face),[1/3]*3);key='accepted' if h['ok'] else h['reason'];fc[key]+=1;face_examples.setdefault(key,int(face))
        if h['ok']:centroid_xyz_err=max(centroid_xyz_err,float(np.linalg.norm(np.asarray(h['rest'])-c.p[c.f[face]].mean(0))))
    # No plan, pacing site, expected duration or reference length is used by build().
    actual=json.loads(subprocess.check_output(['node',str(HERE.parent/'cli.mjs'),'describe'],text=True))
    config=json.loads((HERE.parents[2]/'config/showcase.json').read_text());tol=config['checks']['measureToleranceMm']
    sites=[(s,c.to_surface([s['u'],s['v']])) for s in actual['sites']]
    probes=[];groups={}
    for direction in SPEC['heldOutDirections']:
        axis=unit(np.array(direction,dtype=float));key=','.join(map(str,direction));measures=[]
        for gx in SPEC['heldOutCentersFraction']:
            for gy in SPEC['heldOutCentersFraction']:
                center=np.array([gx*(nx-1),gy*(ny-1)])
                for length in SPEC['heldOutLengthsMm']:
                    path=np.array([center-length*axis/2,center+length*axis/2]);m=c.measure(path);measures.append(m)
                    probes.append({'center':center.tolist(),'direction':direction,'measure':m})
        groups[key]=describe_errors(measures)
    plans={}
    for name in ['v1','v2']:
        lines=[c.measure(path) for path in actual['spec']['planPaths'][name]]
        expected=config['cases']['wren']['plans'][name]['length']['value'];done=all(l['complete'] for l in lines)
        total=sum(l['surfaceMm'] for l in lines) if done else None
        plans[name]={'lines':lines,'expectedChartMm':expected,'surfaceMm':total,'residualMm':total-expected if done else None,
         'aggregateWithinTolerance':done and abs(total-expected)<=tol,'allLinesWithinTolerance':done and all(abs(l['deltaMm'])<=tol for l in lines)}
    construction=dict(c.construction);legs=construction.pop('geodesic')
    if full:construction['geodesic']=legs
    result={'frozenConstructionCommit':'7348cffcb9b7ca03e8a25db1bee2bf387384141a','predeclaredProtocolCommit':'f297c69',
      'meshSha256':SPEC['glbSha256'],'construction':construction,'distortion':c.distortion(),'continuousCoverage':audit(c),
      'chartCentres':{'tested':nx*ny,'counts':dict(reasons),'examples':examples,
         'acceptedMaskSha256':hashlib.sha256(mask.tobytes()).hexdigest(),'connectedComponents4':int(comp),
         'enclosedHoles4':int(n_holes),'enclosedHoleSizesCells':sorted(map(int,hole_sizes),reverse=True),
         'maxUvRoundTripMm':rt[0],'maxRestRoundTripMm':rt[1]},
      'patchFaceCentroids':{'tested':len(c.ids),'counts':dict(fc),'examples':face_examples,'maxRestErrorMm':centroid_xyz_err},
      'pacing':{'accepted':[s['id'] for s,h in sites if h['ok']],'rejected':[{'id':s['id'],'reason':h['reason']} for s,h in sites if not h['ok']]},
      'heldOut':{'all':describe_errors([p['measure'] for p in probes]),'byDirection':groups,
          'completeWithinCaseTolerance':sum(p['measure']['complete'] and abs(p['measure']['deltaMm'])<=tol for p in probes)},
      'caseToleranceMm':tol,'plans':plans}
    if full:result['heldOut']['individual']=probes
    if show_mask:result['chartCentres']['maskRows']=[''.join(map(str,row.tolist())) for row in mask]
    return result

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--full',action='store_true');parser.add_argument('--mask',action='store_true')
    args=parser.parse_args();chart=Chart();print(json.dumps(evaluate(chart,args.full,args.mask),indent=2,allow_nan=False))
