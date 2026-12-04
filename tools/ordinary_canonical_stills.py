"""CPU-only intake of four original, single-size stock screens.mjs audits.
Supply expected audit hashes from the lead log; never enroll anything here."""
import argparse
import collections
import io
import json
import re
import subprocess
import zipfile
from pathlib import Path

from verify_phase1_primary import checked_json, demand, file, pixel_check, sha

SUBJECT = '2c72b0e951bc6e79c3c9274ac654e6d35f2b19cd'
DIST = '6422a5a96269577727b887d99700b0de2517abbec6fe163adbed378c419a6d4b'
ACTOR = 'cb207e3c62662f9501244275545571a4103b59e56da6d88eef61938d920c185b'
MODE = 'standard 184; includes nominal FI-4 first-fold and touch checks'
SIZES = ('wide', 'medium', 'tablet', 'phone')
ERROR = (OSError, ValueError, TypeError, KeyError, IndexError, AttributeError)
BATCH_ERROR = ERROR + (zipfile.BadZipFile,)


def product(repo, served):
    def blob(name):
        return subprocess.check_output(['git', '--no-replace-objects', '-C', str(repo),
                                        'show', SUBJECT + ':' + name])
    demand(sha(blob('src/scenes/route-audit/screens.mjs')) == ACTOR, 'wrong stock collector source')
    root = Path(served).absolute()
    demand(root == root.resolve() and root.is_dir(), 'invalid dist root')
    entries = []
    for p in sorted(root.rglob('*')):
        demand(not p.is_symlink(), 'redirected dist member')
        if not p.is_dir():
            entries.append([p.relative_to(root).as_posix(), sha(file(p))])
    entries.sort()
    digest = sha(json.dumps(entries, separators=(',', ':')).encode())
    demand(len(entries) == 87 and digest == DIST, 'served product inventory mismatch')
    return checked_json(blob('config/showcase.json'))


def spec(cfg):
    screens = {s['code']: s for s in cfg['screens']}
    demo, = [c['slug'] for c in cfg['cases']['list'] if c['id'] == cfg['cases']['demoCase']]
    out = {}
    for site, items in [(True, cfg['site']['sections']), (False, cfg['screens'])]:
        for s in items:
            c, state = s['code'], s['heartState']
            demand(c not in out, 'duplicate configured code')
            name = s['headline'] if site else s['name']
            suffix = name.split(': ')[-1]
            out[c] = dict(path=cfg['routes']['site'] + '#' + c.lower() if site else cfg['routes']['app'] + s['address'],
                          heading=name if site else suffix[:1].upper() + suffix[1:],
                          title=name + ' | ' + cfg['brand']['name'],
                          screen=s.get('opensOn', '') if site else c, section=c if site else '',
                          case=(screens['FI-7']['case'] if state == 'flow' else demo) if site else s.get('case', ''),
                          heartState=state)
    demand(len(screens) == 38 and len(out) == 46 and tuple(cfg['layout']['sizes']) == SIZES, 'unexpected configured matrix')
    return out


def header(doc, size):
    demand((doc['rev'], doc['bundleSha256']) == (SUBJECT, DIST), 'stale subject or distribution')
    demand(doc['mode'] == MODE and 'provenance' not in doc and doc['browser'] == '156.0.8078.48',
           'not a fresh stock standard audit')
    rows = doc['rows']
    demand(isinstance(rows, list) and all(r['size'] == size for r in rows), 'not one selected size')
    demand(isinstance(doc['errors'], list), 'invalid actor errors')
    count = sum(bool(r.get('png')) for r in rows)
    clean = sum(bool(r.get('png')) and r['faults'] == [] for r in rows)
    demand((doc['expected'], doc['attempted'], doc['captured'], doc['clean']) == (184, len(rows), count, clean),
           'actor counters inconsistent with originals')
    # The unmodified actor computes expected for all variants before filtering --sizes.
    demand(doc['passed'] is (count == 184 and clean == 184 and not doc['errors']), 'invalid stock passed flag')


def route_identity(row, want, vp):
    g = row['geometry']
    demand(row['viewport'] == vp and row['path'] == want['path'], 'viewport or canonical route differs')
    demand(not any(s.startswith('Actual path:') for s in row['faults']), 'collector observed a different actual URL')
    for key in ('screen', 'section', 'case', 'heartState'):
        demand(g['atlas'][key] == want[key], 'observed heart metadata differs: ' + key)


def titles(row, want):
    g = row['geometry']
    demand((g['documentTitle'], g['heading']) == (want['title'], want['heading']), 'document title or heading differs')


def identity(row, want, vp):
    route_identity(row, want, vp)
    titles(row, want)


def inspect_batch(size, folder, expected_sha, targets, vp):
    root = Path(folder).absolute()
    demand(root == root.resolve(), 'redirected capture root')
    if root.is_file():
        # Authenticate the whole transfer before opening any member. Never extract it.
        if root.name.endswith('.zip.001'):
            prefix = root.name[:-3]
            parts = sorted(p for p in root.parent.iterdir() if p.name.startswith(prefix) and re.fullmatch(r'\d{3}', p.name[len(prefix):]))
            demand([p.name for p in parts] == [prefix + f'{i:03d}' for i in range(1, len(parts)+1)],
                   'nonsequential split ZIP')
            demand(sum(p.stat().st_size for p in parts) <= 128 << 20, 'oversized split ZIP')
            raw = b''.join(file(p, 128 << 20) for p in parts)
        else:
            raw = file(root, 128 << 20)
        demand(sha(raw) == expected_sha, 'unregistered archive bytes')
        with zipfile.ZipFile(io.BytesIO(raw)) as z:
            members = z.namelist()
            demand(len(members) == len(set(members)), 'duplicate ZIP entry')
            def read(name):
                obj = z.getinfo(name)
                demand(obj.file_size <= 24 << 20 and not obj.is_dir(), 'invalid ZIP member')
                return z.read(obj)
            demand(sha(read('producer/screens.mjs')) == ACTOR, 'archive holds different stock collector source')
            audit = read('audit.json')
            result = consume(size, targets, vp, audit, read, [p for p in members if p.startswith(size + '/') and p.endswith('.png')])
            result['archiveSha256'] = expected_sha
            return result
    demand(root.is_dir(), 'invalid capture root')
    b = file(root / 'audit.json')
    demand(sha(b) == expected_sha, 'unregistered audit bytes')
    return consume(size, targets, vp, b, lambda name: file(root / name),
                   [p.relative_to(root).as_posix() for p in (root / size).glob('*.png')])


def consume(size, targets, vp, b, read, png_names):
    doc = checked_json(b)
    header(doc, size)
    codes = list(targets)
    seq = [r['code'] for r in doc['rows']]
    repeats = {c for c, n in collections.Counter(seq).items() if n > 1}
    faults = []
    if seq != codes[:len(seq)]:
        faults.append('unexpected row, duplicate cell or noncanonical stock sequence')
    if doc['errors']:
        faults.append({'seededActorErrors': doc['errors']})
    expected_pngs = {size + '/' + c + '.png' for c in seq if c in targets}
    for p in png_names:
        if p not in expected_pngs:
            faults.append('unexpected unreported PNG: ' + p)
    out = {}
    for r in doc['rows']:
        c = r['code']
        if c not in targets:
            continue
        rec = out[c] = {'observed': False, 'pngVerified': False, 'routeIdentityVerified': False,
                        'titlesVerified': False, 'errors': [], 'actorFaults': r['faults']}
        try:
            demand(c not in repeats, 'duplicate cell')
            demand(isinstance(r['faults'], list) and all(isinstance(s, str) for s in r['faults']), 'invalid actor faults')
            demand(r.get('png') == size + '/' + c + '.png', 'missing original or wrong PNG path')
            pb = read(r['png'])
            demand(sha(pb) == r['sha256'], 'original PNG hash mismatch')
            rec['pngSha256'] = r['sha256']
            rec['pixelSha256'], _ = pixel_check(pb, [vp['width'], vp['height']])
            rec['pngVerified'] = True
        except ERROR as e:
            rec['errors'].append(str(e))
        if c in repeats:
            continue
        for field, check in [('routeIdentityVerified', lambda: route_identity(r, targets[c], vp)),
                             ('titlesVerified', lambda: titles(r, targets[c]))]:
            try:
                check()
                rec[field] = True
            except ERROR as e:
                rec['errors'].append(str(e))
        atlas = r.get('geometry', {}).get('atlas', {})
        rec.update(observed=rec['pngVerified'] and rec['routeIdentityVerified'] and rec['titlesVerified'],
                   sampledFrame=atlas.get('frame'), studyState=atlas.get('renderedState'))
    return {'auditSha256': sha(b), 'actorPassed': doc['passed'], 'actorExpected': doc['expected'],
            'batchFaults': faults, 'cells': out}


def reconcile(repo, served, batches):
    """batches[size] = (original directory, audit SHA256) or (original ZIP, whole ZIP SHA256)."""
    cfg = product(repo, served)
    targets = spec(cfg)
    demand(set(batches) <= set(SIZES), 'unknown viewport')
    data = {}
    for size, (root, pin) in batches.items():
        demand(isinstance(pin, str) and re.fullmatch('[a-f0-9]{64}', pin), 'lead audit digest required')
        try:
            data[size] = inspect_batch(size, root, pin, targets, cfg['layout']['sizes'][size])
        except BATCH_ERROR as e:
            data[size] = {'batchFaults': [str(e)], 'cells': {}}
    for key in ('pngSha256', 'pixelSha256'):
        seen = collections.defaultdict(list)
        for d in data.values():
            for r in d['cells'].values():
                if key in r:
                    seen[r[key]].append(r)
        for group in seen.values():
            if len(group) > 1:
                for r in group:
                    r['observed'] = False
                    r['pngVerified'] = False
                    r['errors'].append('duplicate ' + key)
    by_size = {}
    for size in SIZES:
        d = data.get(size, {'cells': {}})
        rows = d['cells']
        by_size[size] = {'uniqueNonblankPng': sum(r['pngVerified'] for r in rows.values()),
                         'matchingRouteCaseState': sum(r['routeIdentityVerified'] for r in rows.values()),
                         'matchingTitles': sum(r['titlesVerified'] for r in rows.values()),
                         'observed': sum(r['observed'] for r in rows.values()),
                         'observedWithoutActorFault': sum(r['observed'] and not r['actorFaults'] for r in rows.values()),
                         'unobserved': [c for c in targets if not rows.get(c, {}).get('observed')]}
    n = sum(v['observed'] for v in by_size.values())
    complete = n == 184 and all(not d['batchFaults'] for d in data.values())
    seeded = complete and all(v['observedWithoutActorFault'] == 46 for v in by_size.values())
    return dict(subject=SUBJECT, dist=DIST, scope='canonical seeded stills only', expected=184,
                observed=n, all184Observed=(n == 184), canonicalComplete=complete, seededRowsClean=seeded,
                ordinaryNavigation='NOT ASSESSED — requires separate wide/tablet/phone ordinary records',
                protectedJourneys='NOT ASSESSED', phaseOne='UNCHANGED', bySize=by_size, batches=data)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('repo')
    parser.add_argument('served')
    parser.add_argument('--batch', action='append', nargs=3, metavar=('SIZE', 'DIR_OR_ZIP', 'SHA256'), default=[])
    opt = parser.parse_args()
    try:
        demand(len({x[0] for x in opt.batch}) == len(opt.batch), 'duplicate selected size')
        res = reconcile(opt.repo, opt.served, {s: (d, h) for s, d, h in opt.batch})
        print(json.dumps(res, ensure_ascii=False))
        raise SystemExit(0 if res['seededRowsClean'] else 2)
    except (ValueError, OSError, subprocess.SubprocessError) as err:
        parser.exit(1, 'NOT RECORDED: ' + str(err) + '\n')
