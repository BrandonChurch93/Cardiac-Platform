// Inspect everything this source history introduces since an already public ancestor.
// node kit/evidence/2026-12-03-source-retention-audit.mjs BARE_REPO PUBLIC_BASE CHECKED_TIP
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {extname} from 'node:path';
const [repo, base, tip] = process.argv.slice(2);
const git = (...a) => execFileSync('git',['--git-dir',repo,...a], {maxBuffer:32*1024*1024});
const str = (...a) => git(...a).toString('utf8').trimEnd();
assert.ok(repo && base && tip);
git('merge-base','--is-ancestor',base,tip);
const all = str('rev-list','--objects',tip,'^'+base).split('\n').filter(Boolean);
const commits = str('rev-list',tip,'^'+base).split('\n').filter(Boolean);
const allowed = new Set(['.ts','.tsx','.mjs','.md','.py','.css','.json','.html']);
const paths = new Set(), blobRows = [], flagged = [];
for (const commit of commits) {
  const parents = str('show','-s','--format=%P',commit).split(' ');
  for (const p of parents) {
    for (const file of str('diff','--name-only','-z',p,commit).split('\0').filter(Boolean)) paths.add(file);
  }
}
for (const line of all) {
  const [id, ...rest] = line.split(' '), name=rest.join(' ');
  if(str('cat-file','-t',id)!=='blob') continue;
  const bytes=git('cat-file','blob',id);
  const s=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  assert.ok(!bytes.includes(0), 'binary: '+name);
  assert.ok(allowed.has(extname(name)), 'not an expected source path: '+name);
  // Catch self-contained image bytes, LFS/media pointers, and long binary literals in text.
  if (/data:image\/[^,]{1,90},[^'"\s)]{40}|(?:[A-Za-z0-9+/=_-]){400,}|^version https:\/\/git-lfs.github.com\/spec\/v1$/m.test(s)) flagged.push(name);
  if (/(?:-----BEGIN (?:OPENSSH |RSA |EC )?PRIVATE KEY-----|github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{28,})/.test(s)) throw Error('credential marker: '+name);
  blobRows.push([name,id,bytes.length]);
}
assert.ok([...paths].every(p=>allowed.has(extname(p))),'a parent diff includes a non-source path');
assert.deepEqual(flagged,[],'inspect these blobs before pushing; this check does not authorize them');
const reported = ['69b5a56','0b3fda5','6b086e8','9a7d20c','31244e2','ab06c8c','c6c5925','9a876ec'];
for (const v of reported) git('merge-base','--is-ancestor',v,tip);
console.log(JSON.stringify({alreadyPublicBase:str('rev-parse',base),tip:str('rev-parse',tip),commits:commits.length,
  uniqueNewBlobs:blobRows.length,totalNewBlobBytes:blobRows.reduce((n,r)=>n+r[2],0),largestNewBlobBytes:Math.max(...blobRows.map(b=>b[2])),
  changedPaths:[...paths].sort(),allEightReportedRevisionsReachable:true,flagged,
  limit:'Source-object audit, not an inspection of pre-existing public files or an upload of a generated picture or distribution.'},null,2));
