import unittest
import numpy as np
from mesh import Bins,SPEC,HERE,cross2
from chart import Chart
from check import evaluate

class IntrinsicCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.chart=Chart();cls.receipt=evaluate(cls.chart,full=True,show_mask=True)

    def test_predeclared_pin_and_reproducibility(self):
        k=self.chart.construction
        self.assertEqual(k['atlasHashQuantizedMicron'],'611fd07d155855d796b85bd4a93e2123c1a74254f3122c09513db34e76a0529a')
        self.assertEqual(k['geodesicLegs'],67)
        self.assertAlmostEqual(sum(length for _,length in k['geodesic']),15.,places=10)
        self.assertTrue(all(length>0 for _,length in k['geodesic']))
        # Every canonical continuation actually crosses one shared indexed edge.
        for (f,_),(g,_) in zip(k['geodesic'],k['geodesic'][1:]):
            self.assertEqual(len(set(self.chart.f[f])&set(self.chart.f[g])),2)
        self.assertLess(k['pinErrorMaxMm'],1e-8)
        np.testing.assert_allclose(self.chart.to_surface(SPEC['chartOrigin'])['rest'],k['seedRest'],atol=1e-10)
        np.testing.assert_allclose(self.chart.to_surface([54.5,31.5])['rest'],k['endRest'],atol=1e-10)
        # The intrinsic calibration is not the straight chord between its ends.
        self.assertLess(np.linalg.norm(np.subtract(k['endRest'],k['seedRest'])),15.)

    def test_continuous_and_discrete_coverage_do_not_overstate_surjectivity(self):
        k=self.receipt['chartCentres'];cov=self.receipt['continuousCoverage']
        self.assertEqual(k['counts']['accepted'],3357)
        self.assertEqual(k['acceptedMaskSha256'],'35cf4cd5acaa52f2af7a7728657bc7f52574bfc526e6a4dab8ac826a5165918b')
        self.assertEqual(k['connectedComponents4'],3);self.assertEqual(k['enclosedHoles4'],8)
        self.assertEqual(self.receipt['pacing']['accepted'],[18,19,22,23])
        self.assertEqual(len(self.receipt['pacing']['rejected']),22)
        self.assertLess(k['maxUvRoundTripMm'],1e-8);self.assertLess(k['maxRestRoundTripMm'],1e-8)
        self.assertEqual(self.receipt['patchFaceCentroids']['counts']['accepted'],11950)
        self.assertGreater(cov['provablyUncoveredAtLeastMm2'],1635.)
        self.assertEqual(cov['positiveAreaOverlapPairsEntireAtlas'],8)
        self.assertEqual(self.receipt['distortion']['flipped'],0)
        self.assertEqual(self.receipt['distortion']['singular'],0)
        self.assertEqual(self.chart.to_surface(cov['overlapWitness']['uv'])['reason'],'overlapping-uv-sheets')

    def test_held_out_probes_include_both_directions_diagonals_and_failures(self):
        h=self.receipt['heldOut'];self.assertEqual(len(h['individual']),100)
        self.assertEqual(h['all']['complete'],50);self.assertEqual(h['completeWithinCaseTolerance'],16)
        self.assertAlmostEqual(h['all']['rmsMm'],0.658379682482177,places=7)
        self.assertAlmostEqual(h['all']['maxAbsoluteMm'],1.164050181834849,places=7)
        self.assertEqual({k:v['total'] for k,v in h['byDirection'].items()},{'1,0':25,'0,1':25,'1,1':25,'1,-1':25})
        for probe in h['individual']:
            m=probe['measure'];self.assertAlmostEqual(m['chartMm'],10.,places=9)
            self.assertEqual(m['surfaceMm'] is None,not m['complete'])

    def test_case_lengths_cannot_be_approved_through_cancelling_errors(self):
        d=self.receipt['plans'];self.assertAlmostEqual(d['v1']['surfaceMm'],58.44799880554609,places=7)
        self.assertAlmostEqual(d['v2']['surfaceMm'],45.502243929093936,places=7)
        self.assertFalse(d['v1']['aggregateWithinTolerance']);self.assertTrue(d['v2']['aggregateWithinTolerance'])
        self.assertFalse(d['v2']['allLinesWithinTolerance'])
        self.assertGreater(d['v2']['lines'][0]['deltaMm'],.9);self.assertLess(d['v2']['lines'][1]['deltaMm'],-1.4)

    def test_independent_edge_intersections_recover_all_five_physical_lengths(self):
        # A second computation for the exceptionally small aggregate V2
        # margin: intersect the chart stroke with ALL unique triangle edges,
        # not with candidate-triangle barycentric clipping intervals.
        import json
        c=self.chart;paths=json.loads((HERE.parent/'wall.json').read_text())['planPaths']
        edges=np.unique(np.sort(np.concatenate([c.lf[:,[0,1]],c.lf[:,[1,2]],c.lf[:,[2,0]]]),axis=1),axis=0)
        p,q=c.uv[edges[:,0]],c.uv[edges[:,1]];e=q-p
        for key in ['v1','v2']:
            for path,ref in zip(paths[key],self.receipt['plans'][key]['lines']):
                total=0.
                for a,b in zip(np.array(path)[:-1],np.array(path)[1:]):
                    d=b-a;den=cross2(d,e);keep=np.abs(den)>1e-12
                    t=cross2(p[keep]-a,e[keep])/den[keep];v=cross2(p[keep]-a,d)/den[keep]
                    ts=np.unique(np.clip(np.r_[0,1,t[(t>=0)&(t<=1)&(v>=0)&(v<=1)]],0,1))
                    xyz=np.array([c.to_surface(a+u*d)['rest'] for u in ts])
                    total+=np.linalg.norm(np.diff(xyz,axis=0),axis=1).sum()
                self.assertAlmostEqual(total,ref['surfaceMm'],places=8)

    def test_no_snapping_holes_occluded_rays_non_surface_or_invalid_input(self):
        c=self.chart
        for uv,reason in [([0,0],'outside-patch-or-hole'),([55,48],'ambiguous-local-sheet'),
                          ([70,48],'not-visible-or-off-surface'),([-1,0],'outside-chart'),([np.nan,1],'outside-chart')]:
            self.assertEqual(c.to_surface(uv),{'ok':False,'reason':reason})
        self.assertFalse(c.from_rest(np.array(c.construction['seedRest'])+c.sight.n*.03)['ok'])
        self.assertFalse(c.from_face(c.construction['seedFace'],[-.1,.6,.5])['ok'])
        self.assertFalse(c.from_face(-1,[1,0,0])['ok'])
        self.assertTrue(c.to_surface([30,18])['ok'] and c.to_surface([32,18])['ok'])
        m=c.measure([[30,18],[32,18]])
        self.assertFalse(m['complete']);self.assertIsNone(m['surfaceMm'])
        self.assertGreater(m['coveredChartMm'],0);self.assertLess(m['coveredChartMm'],m['chartMm'])
        with self.assertRaises(ValueError):c.measure([[0,0],[np.inf,1]])

    def test_negative_singular_and_flipped_facet_guards(self):
        # Synthetic failure witnesses exercise rejection branches; they do not
        # change any production coordinate or stand in for the actual audit.
        stub=Chart.__new__(Chart);stub.hi=np.array([79,63]);stub.lf=np.array([[0,1,2]])
        stub.bins=Bins(np.array([[0,0],[1,1],[2,2]],dtype=float),stub.lf)
        stub.singular=np.array([True]);stub.flipped=np.array([False])
        self.assertEqual(stub._chart_face([1,1])[0],'singular-pole')
        stub.bins=Bins(np.array([[0,0],[0,2],[2,0]],dtype=float),stub.lf)
        stub.singular[:]=False;stub.flipped[:]=True
        self.assertEqual(stub._chart_face([.5,.5])[0],'flipped-facet')

if __name__=='__main__':unittest.main(verbosity=2)
