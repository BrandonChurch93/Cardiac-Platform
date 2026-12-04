"""Contract-only checks. No frames generated, no real visual verdict supplied."""
import os
import copy
import runpy
import tempfile
import unittest
from pathlib import Path

r=runpy.run_path(str(Path(__file__).with_name('current-read.py')))


class NativeRow(unittest.TestCase):
    def test_old_or_unbound_preflight(self):
        for source,dist in [('old',r['DIST']),(r['SUBJECT'],'other')]:
            with self.assertRaisesRegex(ValueError,'selected source/dist'):
                r['preflight'](None,None,dict(subject=source,dist=dist),None,None)

    def test_other_shell_or_tier(self):
        info=dict(fixture=dict(id='phase-1-atlas-heart',triangles=149500,standin=True,heavy=True),
                  width=1920,height=1080,format='final',tier='final',samples=16,fps=30,seed=5)
        cfg=dict(seed=5,capture=dict(tiers=dict(final=dict(samples=16))),film=dict(fps=30))
        with self.assertRaisesRegex(ValueError,'ordinary selected stand-in'): r['settings'](info,cfg)
        info['fixture']['heavy']=False
        with self.assertRaisesRegex(ValueError,'final configuration'): r['settings'](info,cfg)

    def test_absence_is_not_a_measurement(self):
        with tempfile.TemporaryDirectory() as d, self.assertRaisesRegex(ValueError,'missing'):
            r['record'](Path(d),'preflight.json')

    def test_visual_rule_and_config_are_distinct(self):
        # Abstract fixture IDs/width; no originals and no recorded measurement.
        ids=dict(png='fixture-frame',sheet='fixture-sheet',historicalMissPixelMatches=[])
        w=1.5
        read=dict(visualResult='pass',pngSha256=ids['png'],sheetSha256=ids['sheet'],fieldWidthMm=w,
                  native1to1=True,blur=False,visibleRepeat=False,pixelSteps=False)
        dec=lambda cfg,reading:r['decision'](w,cfg,ids,reading)
        self.assertEqual(dec(None,None)['status'],'HOLD')
        self.assertEqual(dec(w,None)['status'],'HOLD')
        for cfg in [None,w+1]: self.assertEqual(dec(cfg,read)['status'],'HOLD')
        self.assertEqual(dec(w,dict(read,visualResult='fail',visibleRepeat=True))['status'],'HOLD')
        self.assertEqual(dec(w,dict(read,visualResult='inconclusive'))['status'],'HOLD')
        for change in [dict(blur=True),dict(visibleRepeat=True),dict(pixelSteps=True),dict(blur=None),
                       dict(native1to1=False),dict(pngSha256='other'),dict(sheetSha256='other'),
                       dict(fieldWidthMm=w+1),dict(visualResult='pending')]:
            with self.subTest(change=change), self.assertRaises(ValueError): dec(w,dict(read,**change))
        self.assertEqual(dec(w,read)['status'],'eligible for native row only')
        ids['historicalMissPixelMatches']=['prior sampled field']
        with self.assertRaisesRegex(ValueError,'historical miss'): dec(w,read)

    @unittest.skipUnless(os.environ.get('CARDIAC_OLD_NATIVE_ORIGINALS'),'optional historical originals')
    def test_actual_historical_pixels(self):
        d=Path(os.environ['CARDIAC_OLD_NATIVE_ORIGINALS']).resolve()
        repo=Path(os.environ['CARDIAC_PRODUCT_REPO']).resolve()
        m=r['record'](d,'machine.json')
        ids=r['original'](repo,d,m,m['image']['sha256'],m['cropSheetSha256'])
        self.assertEqual(ids['historicalMissPixelMatches'],[m['view']['fieldWidthMm']])


@unittest.skipUnless(os.environ.get('CARDIAC_NATIVE_TRANSPORT'),'optional real selected native capsule')
class RealCapsule(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.repo=Path(os.environ['CARDIAC_PRODUCT_REPO']).absolute()
        cls.dist=Path(os.environ['CARDIAC_NATIVE_DIST']).absolute()
        cls.folder=Path(os.environ['CARDIAC_NATIVE_TRANSPORT']).absolute()
        cls.pin=os.environ['CARDIAC_NATIVE_ARCHIVE_SHA']
        cls.raw,cls.t=r['transport'](cls.folder,cls.pin)
        cls.p,cls.pre,cls.m=(r['record'](cls.raw,n+'.json') for n in ('preflight','predraw','machine'))
        cls.width=cls.m['view']['fieldWidthMm']
        cls.cfg,cls.geo=r['preflight'](cls.repo,cls.dist,cls.p,cls.pre,cls.width)

    def test_acquisition_is_not_a_verdict(self):
        actual=r['replay'](self.repo,self.dist,self.folder,self.pin)
        self.assertEqual(actual['actualManualFrames'],1)
        self.assertEqual(actual['decision']['status'],'HOLD')
        self.assertEqual(actual['producerVisualResult'],'UNJUDGED')

    def test_no_digest_substitution(self):
        with self.assertRaisesRegex(ValueError,'collection digest'):
            r['transport'](self.folder,'0'*64)

    def test_missing_and_interchanged_real_crops(self):
        def replay(raw): return r['original'](self.repo,raw,self.geo,self.m['image']['sha256'],self.t['sheet'][2])
        broken=dict(self.raw); del broken['crop-3.png']
        with self.assertRaises(KeyError): replay(broken)
        broken['crop-3.png']=broken['crop-1.png']
        with self.assertRaisesRegex(ValueError,'crop pixels differ'): replay(broken)

    def test_real_sample_scheme_source_or_wrong_camera(self):
        for edit,why in [('time','sample sequence'),('shell','capture source differs'),
                         ('rect','physical crop registration')]:
            p=copy.deepcopy(self.p)
            if edit=='time': p['samplePlan'][3]['t']+=.001
            if edit=='shell': p['sourceHashes'][r['BODY']]='0'*64
            if edit=='rect': p['physicalSites'][1]['nativeCrop']['left']+=1
            with self.subTest(edit=edit),self.assertRaisesRegex(ValueError,why):
                r['preflight'](self.repo,self.dist,p,self.pre,self.width)
        with self.assertRaisesRegex(ValueError,'camera/field mismatch'):
            r['preflight'](self.repo,self.dist,self.p,self.pre,self.width+1)

    def test_planned_samples_do_not_replace_actual_draws(self):
        m=copy.deepcopy(self.m)
        del m['actualDrawSubmissions'][-1]
        with self.assertRaisesRegex(ValueError,'shell draws'):
            r['exposure'](m,self.geo,self.p,self.pre,self.cfg)


if __name__=='__main__': unittest.main()
