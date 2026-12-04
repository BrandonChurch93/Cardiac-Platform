"""Unit controls only. Never relabel historical PNGs as current-native positives."""
import copy
import io
import json
import os
import subprocess
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch
from PIL import Image
import ordinary_canonical_stills as reader


class SpecTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cfg = json.loads(subprocess.check_output(['git', '--no-replace-objects', 'show',
                                                  reader.SUBJECT + ':config/showcase.json']))
        cls.cfg = cfg
        cls.targets = reader.spec(cfg)

    def test_exact_routes_case_heading_and_site_alias(self):
        self.assertEqual(len(self.targets), 46)
        wave, flow, fix = [self.targets[k] for k in ('FI-4', 'S-5', 'S-6')]
        self.assertEqual((wave['heading'], wave['title'], wave['case'], wave['heartState']),
                         ('Wave', 'Rhythm: wave | Priorbeat', 'c-0417', 'wave'))
        self.assertEqual((flow['section'], flow['screen'], flow['case']), ('S-5', '', 'c-0419'))
        self.assertEqual((fix['section'], fix['screen']), ('S-6', 'PL-2'))
        self.assertEqual(self.targets['IN-2']['case'], '')

    def test_matching_record_and_each_identity_negative(self):
        want = self.targets['S-5']
        vp = self.cfg['layout']['sizes']['tablet']
        row = dict(path=want['path'], viewport=vp, faults=[], geometry=dict(
            documentTitle=want['title'], heading=want['heading'],
            atlas={k: want[k] for k in ('section', 'screen', 'case', 'heartState')}))
        reader.identity(row, want, vp)
        for field in ('path', 'viewport', 'documentTitle', 'heading', 'section', 'screen', 'case', 'heartState'):
            r = copy.deepcopy(row)
            node = r if field in r else r['geometry'] if field in r['geometry'] else r['geometry']['atlas']
            node[field] = 'wrong'
            with self.subTest(field=field), self.assertRaises(ValueError):
                reader.identity(r, want, vp)
        row['faults'] = ['Actual path: /#s-4']
        with self.assertRaisesRegex(ValueError, 'actual URL'):
            reader.identity(row, want, vp)

    def test_stock_denominator_stale_and_geometry_replays(self):
        d = self.doc([dict(size='tablet', png='x', faults=[])] * 46)
        reader.header(d, 'tablet')
        for change in (dict(rev='old'), dict(bundleSha256='stale'), dict(provenance={}),
                       dict(mode='focused FI-4 both'), dict(passed=True), dict(clean=184)):
            with self.subTest(change=change), self.assertRaises(ValueError):
                reader.header({**d, **change}, 'tablet')

    @staticmethod
    def doc(rows):
        return dict(rev=reader.SUBJECT, bundleSha256=reader.DIST, browser='156.0.8078.48',
                    mode=reader.MODE, attempted=len(rows), captured=sum(bool(r.get('png')) for r in rows),
                    clean=sum(bool(r.get('png')) and not r['faults'] for r in rows), expected=184,
                    passed=False, errors=[], rows=rows)

    def test_missing_duplicate_unregistered_and_faulty_seeded_rows(self):
        # Deliberately tiny raster/parser fixture; dimensions and product resolver are
        # mocked at the unit boundary. No file generated here is a native observation.
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            (root/'tablet').mkdir()
            vp = dict(width=32, height=32)
            cfg = copy.deepcopy(self.cfg)
            cfg['layout']['sizes']['tablet'] = vp
            rows = []
            def picture(i):
                im = Image.new('RGB', (32, 32), (0, 0, i))
                im.paste((255, 255, 255), (0, 0, 16, 32))
                buf = io.BytesIO()
                im.save(buf, format='PNG')
                return buf.getvalue()
            for i, c in enumerate(('S-1', 'S-2')):
                want = self.targets[c]
                b = picture(i)
                rel = 'tablet/' + c + '.png'
                (root/rel).write_bytes(b)
                rows.append(dict(size='tablet', viewport=vp, code=c, path=want['path'],
                                 png=rel, sha256=reader.sha(b), faults=[], geometry=dict(
                                     heading=want['heading'], documentTitle=want['title'],
                                     atlas={k: want[k] for k in ('screen', 'section', 'case', 'heartState')})))
            def run(pin=None):
                b = json.dumps(self.doc(rows)).encode()
                (root/'audit.json').write_bytes(b)
                with patch.object(reader, 'product', return_value=cfg):
                    return reader.reconcile(None, None, {'tablet': (root, pin or reader.sha(b))})
            r = run()
            self.assertEqual(r['observed'], 2)
            self.assertFalse(r['canonicalComplete'])
            self.assertEqual(len(r['bySize']['tablet']['unobserved']), 44)
            self.assertEqual(run('0' * 64)['observed'], 0)
            rows[0]['faults'] = ['Atlas crop lacks expected visible tissue contrast']
            r = run()
            self.assertEqual((r['observed'], r['bySize']['tablet']['observedWithoutActorFault']), (2, 1))
            self.assertTrue(r['ordinaryNavigation'].startswith('NOT ASSESSED'))
            (root/rows[1]['png']).write_bytes((root/rows[0]['png']).read_bytes())
            self.assertEqual(run()['observed'], 1)  # swapped bytes with original receipt
            rows[1]['sha256'] = rows[0]['sha256']
            r = run()
            self.assertEqual(r['observed'], 0)
            self.assertIn('duplicate pixelSha256', r['batches']['tablet']['cells']['S-1']['errors'])
            rows.append(rows[0])
            self.assertIn('duplicate cell', run()['batches']['tablet']['cells']['S-1']['errors'])
            rows.pop()
            (root/rows[1]['png']).unlink()
            self.assertTrue(run()['batches']['tablet']['cells']['S-2']['errors'])

    def test_nonblank_is_visible_pixels_not_headers(self):
        im = Image.new('RGBA', (32, 32), (255, 20, 200, 0))
        buf = io.BytesIO()
        im.save(buf, format='PNG')
        with self.assertRaisesRegex(ValueError, 'blank'):
            reader.pixel_check(buf.getvalue(), [32, 32])
        with self.assertRaisesRegex(ValueError, 'dimensions'):
            reader.pixel_check(buf.getvalue(), [33, 32])
        with self.assertRaises(ValueError):
            reader.pixel_check(buf.getvalue() + b'x', [32, 32])

    def test_partial_split_archive_and_official_producer(self):
        # Source-only transport control, no genuine acquisition or image.
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            src = subprocess.check_output(['git', 'show', reader.SUBJECT + ':src/scenes/route-audit/screens.mjs'])
            b = io.BytesIO()
            with zipfile.ZipFile(b, 'w') as z:
                z.writestr('producer/screens.mjs', src)
                z.writestr('audit.json', json.dumps(self.doc([])))
            raw = b.getvalue()
            fst, snd = root/'native.zip.001', root/'native.zip.002'
            fst.write_bytes(raw[:128])
            snd.write_bytes(raw[128:])
            def batch(h):
                return reader.inspect_batch('wide', fst, h, self.targets, self.cfg['layout']['sizes']['wide'])
            self.assertEqual(batch(reader.sha(raw))['cells'], {})
            with self.assertRaisesRegex(ValueError, 'unregistered archive'):
                batch('0' * 64)
            snd.rename(root/'native.zip.003')
            with self.assertRaisesRegex(ValueError, 'nonsequential'):
                batch(reader.sha(raw))

    @unittest.skipUnless(os.environ.get('CARDIAC_TEST_CURRENT_STILL_BATCHES'), 'optional four externally registered originals')
    def test_current_native_stills_remain_separate_from_actor_clean_and_navigation(self):
        # Input is provided externally by the test operator, not discovered next to the originals.
        c = json.loads(Path(os.environ['CARDIAC_TEST_CURRENT_STILL_BATCHES']).read_text())
        res = reader.reconcile(c['repo'], c['distDir'], c['batches'])
        self.assertEqual((res['expected'], res['observed'], res['canonicalComplete']), (184, 184, True))
        flags = [(s, k, f) for s in reader.SIZES for k, r in res['batches'][s]['cells'].items() for f in r['actorFaults']]
        self.assertEqual(flags, [tuple(v) for v in c['expectedFaults']])
        for s in reader.SIZES:
            self.assertEqual(res['bySize'][s]['observedWithoutActorFault'], 46 - len({code for tier, code, _ in flags if tier == s}))
        self.assertEqual(res['seededRowsClean'], not bool(flags))
        self.assertEqual(res['phaseOne'], 'UNCHANGED')
        self.assertTrue(res['ordinaryNavigation'].startswith('NOT ASSESSED'))

    @unittest.skipUnless(os.environ.get('CARDIAC_TEST_HISTORICAL_STILLS'), 'optional original audit')
    def test_original_historical_study_is_pixel_positive_not_current(self):
        root = Path(os.environ['CARDIAC_TEST_HISTORICAL_STILLS']).resolve()
        b = reader.file(root/'audit.json')
        doc = reader.checked_json(b)
        self.assertNotEqual(doc['rev'], reader.SUBJECT)
        r = next(r for r in doc['rows'] if r['size'] == 'tablet' and r['code'] == 'S-1')
        png = reader.file(root/r['png'])
        self.assertEqual(reader.sha(png), r['sha256'])
        reader.pixel_check(png, [834, 1194])
        with self.assertRaisesRegex(ValueError, 'stale subject'):
            reader.inspect_batch('tablet', root, reader.sha(b), self.targets, self.cfg['layout']['sizes']['tablet'])


if __name__ == '__main__':
    unittest.main()
