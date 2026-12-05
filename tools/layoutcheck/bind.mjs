// What a live run is tied to: the committed HEAD, an unedited working copy, the
// built dist as it is before and after the pass, and a new output directory.
// Nothing here reads a stored result. A failure throws; the caller exits 2.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync} from 'node:fs';
import {dirname, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {staticFingerprint} from '../static-fingerprint.mjs';

export const root = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));
export const sha = b => createHash('sha256').update(b).digest('hex');
const demand = (ok, msg) => { if (!ok) throw Error(msg); };

// Git is asked with a fixed environment: no caller variable can point it at
// another repository, index, object store or configuration.
export function git(args, {cwd = root, raw = false} = {}) {
  const env = {PATH: process.env.PATH ?? '', GIT_NO_LAZY_FETCH: '1', GIT_NO_REPLACE_OBJECTS: '1',
    GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_OPTIONAL_LOCKS: '0', LC_ALL: 'C'};
  const out = execFileSync('git', ['-c', 'safe.directory=' + cwd, '-c', 'core.fsmonitor=false', ...args],
    {cwd, env, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024});
  return raw ? out : out.toString().trim();
}

// Files whose working bytes are compared with HEAD byte for byte, on top of
// the status check, because they decide what is judged and how.
const pinned = tracked => tracked.filter(p => p === 'config/showcase.json' || p === 'package.json' || p === 'package-lock.json' ||
  p === 'tools/static-fingerprint.mjs' || p.startsWith('tools/layoutcheck/') || p.startsWith('kit/'));

export function subject(repo = root) {
  const g = (...a) => git(a, {cwd: repo});
  demand(realpathSync(g('rev-parse', '--show-toplevel')) === realpathSync(repo), 'not at the top of its own repository');
  const commit = g('rev-parse', '--verify', 'HEAD^{commit}'), tree = g('rev-parse', '--verify', 'HEAD^{tree}');
  const status = g('status', '--porcelain=v1', '--untracked-files=all', '--ignore-submodules=none');
  demand(status === '', 'working copy differs from HEAD; a live run judges committed source only:\n' + status.split('\n').slice(0, 8).join('\n'));
  // "assume unchanged" and "skip worktree" hide edits from status. Refuse both.
  const hidden = g('ls-files', '-v').split('\n').filter(l => /^[a-z] /.test(l) || /^S /.test(l));
  demand(!hidden.length, 'index flags hide files from the status check: ' + hidden.slice(0, 5).join(', '));
  const tracked = g('ls-tree', '-r', '--name-only', '-z', 'HEAD').split('\0').filter(Boolean);
  for (const p of pinned(tracked)) {
    const file = join(repo, p);
    demand(lstatSync(file).isFile(), p + ' is not a regular file');
    demand(readFileSync(file).equals(git(['cat-file', 'blob', 'HEAD:' + p], {cwd: repo, raw: true})), p + ' differs from HEAD byte for byte');
  }
  const configBytes = readFileSync(join(repo, 'config/showcase.json'));
  return {commit, tree, configBlob: g('rev-parse', '--verify', 'HEAD:config/showcase.json'), configSha256: sha(configBytes),
    configBytes, config: JSON.parse(configBytes),
    judgeFiles: tracked.filter(p => p.startsWith('tools/layoutcheck/') && !p.includes('/fixtures/')).sort()
      .map(p => ({path: p, sha256: sha(readFileSync(join(repo, p)))}))};
}

function regularTree(dir) {
  demand(lstatSync(dir).isDirectory(), 'dist is not a directory');
  for (const e of readdirSync(dir, {withFileTypes: true})) {
    if (e.isDirectory()) regularTree(join(dir, e.name));
    else demand(e.isFile(), 'dist contains a link or a non-regular entry: ' + e.name);
  }
}
export function distFingerprint(dist) {
  demand(existsSync(join(dist, 'index.html')), 'no built dist; run npm run build first');
  regularTree(dist);
  return staticFingerprint(dist);
}

// The output directory is created by this run and must not have existed.
// Inside the repository it must be an ignored path, so the tree stays clean.
export function newOutput(out, repo = root) {
  const dir = resolve(out), dist = join(repo, 'dist');
  demand(!existsSync(dir), 'output directory already exists; a run never writes over or beside an earlier one: ' + dir);
  demand(dir !== dist && !dir.startsWith(dist + sep), 'output directory lies inside dist');
  if (dir === repo || dir.startsWith(repo + sep)) {
    let ignored = false;
    try { git(['check-ignore', '-q', relative(repo, dir) + '/x'], {cwd: repo}); ignored = true; } catch { /* exit 1: not ignored */ }
    demand(ignored, 'output directory inside the repository must be an ignored path (for example out/work/...)');
  }
  mkdirSync(dirname(dir), {recursive: true});
  mkdirSync(dir); // not recursive: fails if another process made it first
  return dir;
}
