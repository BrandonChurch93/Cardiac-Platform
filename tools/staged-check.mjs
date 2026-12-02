import {execFileSync as git} from 'node:child_process';
import {readFileSync} from 'node:fs';
const cap=JSON.parse(readFileSync('config/showcase.json')).repo.maxFileMb*1e6;
const paths=git('git',['diff','--cached','--name-only','--diff-filter=ACMRT','-z']).toString().split('\0').filter(Boolean);
for(const p of paths){
  if(p.startsWith('references/approved/')||p.startsWith('audio/supplied/')||/^out\/(?:work|chunks|cache)\//.test(p)||/\.(mp4|mov|avi)$/i.test(p)||/^out\/kept\/.*\.(png|jpe?g|webp)$/i.test(p))throw Error(`Protected input or private output staged: ${p}`);
  const size=Number(git('git',['cat-file','-s',':'+p]).toString());
  if(!Number.isFinite(size)||size>cap)throw Error(`Staged size invalid: ${p}`);
  if(/\.(glb|ttf|woff2?|png|webp|jpe?g|bin)$/i.test(p))continue;
  const s=git('git',['show',':'+p],{maxBuffer:cap}).toString();
  if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|github_pat_[A-Za-z0-9_]{35,}|ghp_[A-Za-z0-9]{28,}|sk-[A-Za-z0-9_-]{35,}/.test(s))throw Error(`Potential credential: ${p}`);
}
git('git',['diff','--cached','--check']);
console.log(`Checked ${paths.length} staged objects against ${cap} B; protected inputs, private outputs and credential patterns excluded.`);
