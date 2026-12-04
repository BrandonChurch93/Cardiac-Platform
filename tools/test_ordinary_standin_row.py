import copy
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import ordinary_standin_row as row


class BoundedAdmission(unittest.TestCase):
    def test_source_mismatch(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)
            def git(*args):
                return subprocess.check_output(['git','-C',d,*args],stderr=subprocess.DEVNULL).decode().strip()
            git('init','-q')
            (p/'src').mkdir()
            f=p/'src/input'; f.write_text('selected')
            git('add','src'); git('-c','user.name=Fixture','-c','user.email=fixture@localhost','commit','-qm','seed')
            with patch.object(row.still,'SUBJECT',git('rev-parse','HEAD')):
                row.mounted(p)
                f.write_text('different')
                with self.assertRaisesRegex(ValueError,'mounted source differs'): row.mounted(p)
                git('add','src'); f.write_text('selected')
                with self.assertRaisesRegex(ValueError,'mounted source differs'): row.mounted(p)

    def test_missing_private(self):
        with tempfile.TemporaryDirectory() as d, self.assertRaisesRegex(ValueError,'private input'):
            row.lookup(Path(d),'ordinary-tablet-walk.tgz')

    def test_native_size_mismatch(self):
        w=dict(code='S-1',screen='',section='S-1',case='c-0417',heartState='rest',title='Title',heading='Heading')
        s=dict(path='/',viewport=[834,1194,1,1],code='S-1',title='Title',heading='Heading',
               heart=dict(w,renderedState='study',heartReady='true'))
        self.assertEqual(row.state(s,dict(width=834,height=1194),{'/':w}),'/')
        with self.assertRaisesRegex(ValueError,'viewport mismatch'):
            row.state(s,dict(width=390,height=844),{'/':w})

    def test_notice_is_not_generic_exception(self):
        cfg={c:dict(heartState='rest',title=c) for c in ('S-1','IN-2')}
        r=dict(subject=row.still.SUBJECT,dist=row.still.DIST,canonicalComplete=True,batches={})
        for size in row.still.SIZES:
            cells={c:dict(observed=True,errors=[],sampledFrame='19',studyState='study',
                          actorFaults=[row.WARNING] if c=='S-1' else [],
                          pngSha256=row.PNG[size] if c=='S-1' else 'app') for c in cfg}
            r['batches'][size]=dict(archiveSha256=row.ZIPS[size],cells=cells)
        with patch.object(row.still,'spec',return_value=cfg):
            self.assertEqual(row.check_stills(r,{})['phone']['S-1']['actorFaults'],[row.WARNING])
            for code,field,val in [('S-1','pngSha256',row.PNG['tablet']),('IN-2','actorFaults',[row.WARNING]),
                                   ('S-1','actorFaults',[row.WARNING,'extra']),('IN-2','studyState','rest')]:
                bad=copy.deepcopy(r); bad['batches']['phone']['cells'][code][field]=val
                with self.subTest(field=field), self.assertRaises(ValueError): row.check_stills(bad,{})
            r['subject']='other source'
            with self.assertRaisesRegex(ValueError,'subject'): row.check_stills(r,{})

    def test_derived_chapter_edges_not_result_boolean(self):
        import io, tarfile
        # A true result and matching fixture transport without the control log cannot admit chapters.
        with tempfile.TemporaryDirectory() as d:
            f=Path(d)/'status102-chapters-wide-raw.tgz'
            vp=dict(width=1920,height=1080)
            with tarfile.open(f,'w:gz') as arc:
                for n,body in {'result.json':dict(subject=row.still.SUBJECT,dist=row.still.DIST,tier='wide',
                                 viewport=vp,errors=[],finished=True),'events.ndjson':dict(kind='root-entry',url='/')}.items():
                    b=json.dumps(body).encode(); m=tarfile.TarInfo('wide/'+n); m.size=len(b); arc.addfile(m,io.BytesIO(b))
            with patch.dict(row.PINS,chapters=(row.sha(f.read_bytes()),'', '')):
                with self.assertRaisesRegex(ValueError,'incomplete chapter chain'):
                    row.native(Path(d),'chapters','wide',vp,{})

if __name__=='__main__': unittest.main()
