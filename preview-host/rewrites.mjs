// The product lines the preview build reads differently. Each is found exactly once in its file or the build
// fails. The ordinary build never loads this file, and no file under src is changed on disk.
export const rewrites=[
  {file:'src/app/entry.tsx',find:"const readRoute=()=>resolveRoute(location.pathname,location.hash);",
    put:"const readRoute=()=>resolveRoute(globalThis.__pbHost.path(),location.hash);"},
  {file:'src/app/entry.tsx',find:"const url=new URL(href,location.href);rememberStage();",
    put:"const url=new URL(href,globalThis.__pbHost.href());rememberStage();"},
  {file:'src/app/entry.tsx',find:"if(url.href!==location.href)history[replace?'replaceState':'pushState']",
    put:"if(url.href!==globalThis.__pbHost.href())history[replace?'replaceState':'pushState']"},
  {file:'src/app/entry.tsx',find:"origin.current={book:currentBook.current,href:location.href};",
    put:"origin.current={book:currentBook.current,href:globalThis.__pbHost.href()};"},
  {file:'src/app/entry.tsx',find:"if(location.pathname!==path)navigate.current(path,false,true);",
    put:"if(globalThis.__pbHost.path()!==path)navigate.current(path,false,true);"},
  {file:'src/app/entry.tsx',find:"const u=new URL(a.href);if(u.origin!==location.origin",
    put:"const u=globalThis.__pbHost.virtual(a.href);if(u.origin!==location.origin"},
  {file:'src/bootstrap.ts',find:"}else if(location.pathname.replace(/\\/$/,'')===config.routes.probe",
    put:"}else if(globalThis.__pbHost.path().replace(/\\/$/,'')===config.routes.probe"},
  {file:'src/bootstrap.ts',find:"hasAttribute('data-first-site')&&location.pathname==='/'&&",
    put:"hasAttribute('data-first-site')&&globalThis.__pbHost.path()==='/'&&"},
  {file:'src/app/arrive.ts',find:"if(resolveRoute(location.pathname,location.hash).kind!=='screen')return;",
    put:"if(resolveRoute(globalThis.__pbHost.path(),location.hash).kind!=='screen')return;"},
  {file:'src/world/heart/static-body.mjs',find:"fetch(absolute,{mode:'same-origin',credentials:'same-origin',redirect:'error'})",
    put:"fetch(absolute,{mode:'cors',credentials:'same-origin',redirect:'error'})"},
];
// The inline script of index.html, rewritten in each built page.
export const inlineRewrite={find:"if(location.pathname==='/'&&(",put:"if(__pbHost.path()==='/'&&("};
// After the rewrites these files may read the address in no other way: a line added later that does fails the build.
export const mayNotRead={'src/app/entry.tsx':['location.pathname','location.href'],'src/bootstrap.ts':['location.pathname','location.href'],
  'src/app/arrive.ts':['location.pathname','location.href']};
const count=(text,part)=>text.split(part).length-1;
// The address check (ruling of the lead, 7:20 PM MT, 6 December 2026). Any source file of the checkout that goes through the
// bundler and reads one of these words, after the rewrites above, fails the pack; unless the line is named here, with its reason.
// A named line is found exactly once in its file or the pack fails, so a name that has gone stale is not carried.
export const addressWords=['location.pathname','location.href'];
export const mayReadAddress=[
  {file:'src/app/caseAtlasFlight.ts',line:"if(location.href!==from.href||reduced()||typeof host.animate!=='function')return;",
    why:"compares the browser's real address with a link's real address (both served ones); measured to agree on the pack, 7:13 PM MT order of 6 December 2026"},
];
// What one file reads, after its rewrites: every line that holds a word more often than a named line of this file accounts for.
// Words are read as written (in a comment too); another spelling of the same read is not seen.
export function addressReads(file,code){
  const named=mayReadAddress.filter(n=>n.file===file),found=[],seen=new Map(named.map(n=>[n,0]));
  code.split('\n').forEach((text,i)=>{
    const hit=named.find(n=>text.includes(n.line));if(hit)seen.set(hit,seen.get(hit)+1);
    for(const word of addressWords){const n=count(text,word);if(n>(hit?count(hit.line,word):0))found.push({file,line:i+1,word,text:text.trim().slice(0,160)});}
  });
  for(const [n,times] of seen)if(times!==1)found.push({file,line:null,word:null,text:'the named line is there '+times+' times, not once: '+n.line});
  return {found,named:named.filter(n=>seen.get(n)===1)};
}
export function rewriteSource(file,code){
  let out=code;const done=[];
  for(const r of rewrites.filter(r=>r.file===file)){
    const n=count(out,r.find);
    if(n!==1)throw Error('preview-host: '+file+' holds the line to rewrite '+n+' times, not once: '+r.find);
    out=out.replace(r.find,()=>r.put);done.push(r);
  }
  for(const word of mayNotRead[file]??[])if(out.includes(word))throw Error('preview-host: '+file+' still reads '+word+' after the rewrites; name the new line in preview-host/rewrites.mjs');
  return {code:out,done};
}
