import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname,relative,sep} from 'node:path';
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),root=resolve('dist');
const build=process.argv.includes('--emit'),rows=new Map();
const add=(url,code,title)=>{
  assert(/^\/(?:[a-zA-Z0-9-]+\/)*$/.test(url),`Unexpected static path: ${url}`);
  const prev=rows.get(url);assert(!prev||prev.code===code,`Duplicate: ${url}`);
  rows.set(url,{code,title});
};
add(cfg.routes.site,'site',cfg.site.sections[0].headline);
add(cfg.routes.app,'IN-2','Cases');add(cfg.routes.probe,'probe','Device performance study');
for(const s of cfg.screens){
  add(cfg.routes.app+s.address,s.code,s.name);
  if(s.pattern.includes('{case}'))for(const c of cfg.cases.list.filter(c=>c.screens.includes(s.code)))add(cfg.routes.app+s.pattern.replace('{case}',c.slug),s.code,s.name);
}
const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const index=readFileSync(root+'/index.html','utf8').replace(/<meta name="priorbeat-route" [^>]+>/g,'');
for(const [url,{code,title}] of rows){
  const dir=resolve(root,'.'+url),path=dir+'/index.html';assert(dir===root||dir.startsWith(root+sep));
  if(build){
    mkdirSync(dir,{recursive:true});
    const shell=code==='site'?index:index.replace(/<!--pb-story:start-->[\s\S]*?<!--pb-story:end-->/,'').replace(/<link data-first-site-style[^>]*>/,'').replace(/<style data-first-site-room>[\s\S]*?<\/style>\n?/,'');
    const body=shell.replace(/<title>[^<]*<\/title>/,`<title>${escape(title)} | ${escape(cfg.brand.name)}</title><meta name="priorbeat-route" content="${code}">`)
      .replace(/((?:src|href)=")\.\/assets\//g,`$1${relative(dir,root)||'.'}/assets/`);
    writeFileSync(path,body);
  }
  assert(existsSync(path),`Missing physical entry: ${url}`);
  const html=readFileSync(path,'utf8');
  assert(html.includes(`<meta name="priorbeat-route" content="${code}">`),`Wrong page at ${url}`);
  const local=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]).filter(x=>!x.startsWith('data:')&&!x.startsWith('#'));
  for(const x of local){assert(!/^[a-z]+:|^\/\//i.test(x));if(rows.has(x.split('#')[0]))continue;
    const p=x.startsWith('/')?resolve(root,'.'+x):resolve(dirname(path),x);assert(p.startsWith(root+sep)&&existsSync(p),`Broken initial asset ${url} ${x}`);}
}
assert.equal(new Set([...rows.values()].map(s=>s.code).filter(c=>c!=='site'&&c!=='probe')).size,cfg.screens.length);
console.log(`${build?'Wrote and verified':'Verified'} ${rows.size} physical static entry files. ${cfg.screens.length} screen types, ${rows.size-3} primary/alternate application addresses (plus app alias), one long site, one device-test entry. Shell files are not proof of working interactions.`);
