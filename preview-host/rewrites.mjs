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
  {file:'src/world/heart/static-body.mjs',find:"fetch(absolute,{mode:'same-origin',credentials:'same-origin',redirect:'error'})",
    put:"fetch(absolute,{mode:'cors',credentials:'same-origin',redirect:'error'})"},
];
// The inline script of index.html, rewritten in each built page.
export const inlineRewrite={find:"if(location.pathname==='/'&&(",put:"if(__pbHost.path()==='/'&&("};
// After the rewrites these files may read the address in no other way: a line added later that does fails the build.
export const mayNotRead={'src/app/entry.tsx':['location.pathname','location.href'],'src/bootstrap.ts':['location.pathname','location.href']};
const count=(text,part)=>text.split(part).length-1;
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
