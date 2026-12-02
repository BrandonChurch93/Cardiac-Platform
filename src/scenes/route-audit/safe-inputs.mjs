// Bind file contents on the actual product and replay-fixture checkouts to immutable Git blobs.
import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {join} from 'node:path';import {createHash} from 'node:crypto';import {execFileSync} from 'node:child_process';
import {staticFingerprint} from '../../../tools/static-fingerprint.mjs';
const [product,W,S,P,A]=process.argv.slice(2),pin='852b2f0d20cc6a540f9bf254e2a53554dde844f4',expected='a96e0b79a5748429816c21452b241b004950d6b376cde9ce15f034b89fd8f8a5',sha=b=>createHash('sha256').update(b).digest('hex'),git=(cwd,...a)=>execFileSync('git',['-C',cwd,...a]),rows=[];
const files=(root,commit,paths)=>{assert.equal(git(root,'rev-parse','HEAD').toString().trim(),commit);for(const name of paths){const blob=git(root,'rev-parse',commit+':'+name).toString().trim(),b=readFileSync(join(root,name));assert(b.equals(git(root,'cat-file','blob',blob)),name);rows.push({commit,name,blob,sha256:sha(b)})}};
const route='src/scenes/route-audit/',manual='src/scenes/manual-case-audit/';
files(product,pin,['src/app/Workspace.tsx','src/app/entry.tsx','src/site/Story.tsx','src/ui/chrome.tsx','src/ui/room.module.css','src/app/verify-demo-safe-inset.mjs','src/app/verify-dialog-return.mjs','src/app/verify-wall-fit.mjs',...['screens','phone-fold','phone-chrome-witness','phone-action-zone'].map(f=>route+f+'.mjs')]);
files(W,'4af8bad5e707705f8d7100836289d8f6eefae85a',['workspace-entry-trace','workspace-entry-pixels','guide-visitor'].map(n=>route+n+'.mjs'));
files(S,'3e2d34d4209e512765504c7d20269d3fef5f6fb5',[route+'first-copy-controls-retry.mjs']);
files(P,'91e1b2d4692fd3a52e0926c67ce414d741f2ab39',['phone-action-zone','phone-note-summary','outline-region-from-originals','close-return-from-originals'].map(n=>route+n+'.mjs'));
files(A,'df1c384900a8931bab4bd7813a3084253a905008',['footer-witness','pill-probe','pill-pixels'].map(n=>manual+n+'.mjs'));
const masters=readFileSync(join(product,'references/approved/MANIFEST.sha256'),'utf8').trim().split('\n').map(l=>{const [,h,name]=l.match(/^([a-f0-9]{64})\s+(.+)$/);assert.equal(sha(readFileSync(join(product,'references/approved',name))),h);return{name,sha256:h}});assert.equal(masters.length,2);const fingerprint=staticFingerprint(join(product,'dist'));assert.equal(fingerprint,expected);
console.log(JSON.stringify({pin,fingerprint,productTree:git(product,'rev-parse','HEAD^{tree}').toString().trim(),masters,rows},null,2));
