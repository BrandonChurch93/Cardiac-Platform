"""Replay frozen cuts, topology and both independent transport seeds; JSON only.
Run from any directory. No image, network, package install, build or product write.
"""
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import hashlib,json,math,sys,subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np,scipy
base=Path(__file__).resolve().parent;root=base.parents[3];H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def command(script,*args):
    p=subprocess.run([sys.executable,str(base/script),*map(str,args)],cwd=root,capture_output=True,check=True)
    return json.loads(p.stdout)
def source_inputs():
    pin=json.loads((root/'src/engine/registration/pin.json').read_text());glb=H(base.parent/'cardiac-atlas.glb');assert glb==pin['glbSha256']=='923b5b90832dcd5384cbc1b065825c1869e57fdee1b482d86bc3a893395ae6bc'
    path=root/'references/approved';approvals={}
    for line in (path/'MANIFEST.sha256').read_text().splitlines():
        expected,name=line.split('  ',1);assert H(path/name)==expected;approvals[name]=expected
    sources={}
    for code,expected in [('FJ2631','cfc23169e7f3f4397a6af0f020df798a0ef438ab51b9b47546895f5ae976347f'),('FJ2645','f28e774d2720ef81fb83979e9c7af1a7fd3d9c841b6dcebe71f0d30e5d017520')]:
        p=root/'out/cache/atlas-heart'/(code+'.obj')
        if p.exists():assert H(p)==expected
        sources[code]=expected
    recipes=['section_geometry.py','section_clearance.py','section_flights.py','placed_bed.py','placed_sections.py','placed_extinction.py','placed_audit.py','vasculature.py','lamina.py']
    return dict(modelSHA256=glb,positionsSHA256=pin['positionsSha256'],indicesSHA256=pin['indicesSha256'],canonicalPinFileSHA256=H(root/'src/engine/registration/pin.json'),approvedChecksumOnly=approvals,sourcePolygonHashes=sources,recipeHashes={t:H(base/t) for t in recipes},versions=dict(python=sys.version.split()[0],numpy=np.__version__,scipy=scipy.__version__))
def combined(reps):
    output={};assert reps[0]['fullFieldsSHA256']==reps[1]['fullFieldsSHA256']
    def num(x):return x[0] if isinstance(x,list) else x
    for key in reps[0]['conditions']:
        rows=[]
        for aa,bb in zip(*[r['conditions'][key] for r in reps]):
            z={'s':aa['s'],'offsetWidths':aa['offsetWidths']}
            for name,err in [('contrast','se'),('returned','returnSE'),('baseline','baselineSE')]:
                z[name+'Pct']=round(50*(num(aa[name])+num(bb[name])),6)
                z[name+'95pp']=round(98*math.hypot(num(aa[err]),num(bb[err])),6)
            rows.append(z)
        output[key]=rows
    return dict(seedFamily=[r['seed'] for r in reps],pathsPerDetectorPerCondition=sum(r['nPerProbe'] for r in reps),fullFieldHashes=reps[0]['fullFieldsSHA256'],conditions=output)
def main():
    report={'inputs':source_inputs()}
    with ThreadPoolExecutor(max_workers=2) as pool:
        jobs=[('primary','placed_sections.py','primary'),('heldOut','placed_sections.py','heldout'),('topologyAndInterpolation','placed_audit.py')]
        for k,r in zip([j[0] for j in jobs],pool.map(lambda j:command(*j[1:]),jobs)):report[k]=r
        if '--structure-only' not in sys.argv:
            runs=list(pool.map(lambda seed:command('placed_extinction.py',seed,16,1536),[612331,981173]))
            report['optics']=combined(runs)
    p=report['primary']['sourceInputs'];assert p['positionSHA256']==report['inputs']['positionsSHA256'] and p['indexSHA256']==report['inputs']['indicesSHA256']
    print(json.dumps(report,indent=2))
if __name__=='__main__':main()
