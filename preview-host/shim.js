/* Preview-host shim. A classic script, put first in every page of the preview build by build.mjs,
   which sets the one marked value below to the way from that page's folder up to the site's own folder.
   The private preview address serves the site many folders down, answers 404 to a folder address without a
   file name, and runs every page as a sandboxed document with an opaque origin. The product keeps speaking in
   its own addresses ("/app/cases/"); this shim alone knows where those are at the address.
   It uses neither window.top nor window.parent, and opens nothing outside its own window. */
(()=>{
  'use strict';
  const ROOT=new URL('__PREVIEW_HOST_ROOT__',location.href),rootPath=ROOT.pathname,FILE='index.html';
  // Folder names the address does not serve, each with the name build.mjs moved it to; and the same table turned round.
  const SERVED=JSON.parse('__PREVIEW_HOST_NAMES__'),OWN=Object.fromEntries(Object.entries(SERVED).map(([own,served])=>[served,own]));
  const folders=(path,table)=>path.split('/').map((part,i,all)=>i<all.length-1&&Object.prototype.hasOwnProperty.call(table,part)?table[part]:part).join('/');
  // The product's own address for an address under the site's folder: "/app/cases/" for ".../app/cases/index.html".
  const pathOf=u=>{
    if(u.origin!==ROOT.origin||!u.pathname.startsWith(rootPath))return u.pathname;
    const p=folders('/'+u.pathname.slice(rootPath.length),OWN);
    return p.endsWith('/'+FILE)?p.slice(0,-FILE.length):p;
  };
  const hrefOf=u=>u.origin+pathOf(u)+u.search+u.hash;
  const here=()=>new URL(location.href);
  // The address the bar can hold and reload: under the site's folder, with a file name.
  const real=value=>{
    const v=new URL(String(value),hrefOf(here()));
    if(v.origin!==ROOT.origin||v.pathname.startsWith(rootPath))return v.href;
    return ROOT.href+folders(v.pathname,SERVED).slice(1)+(v.pathname.endsWith('/')?FILE:'')+v.search+v.hash;
  };
  const virtual=value=>{const u=new URL(String(value),location.href);return u.origin===ROOT.origin?new URL(hrefOf(u)):u;};
  Object.defineProperty(window,'__pbHost',{value:Object.freeze({root:ROOT.href,path:()=>pathOf(here()),href:()=>hrefOf(here()),virtual,real})});
  for(const name of ['pushState','replaceState']){
    const native=History.prototype[name];
    History.prototype[name]=function(state,unused,url){return url==null?native.call(this,state,unused):native.call(this,state,unused,real(url));};
  }
  // Every link is given its whole real address when it enters the page or when the product rewrites it: a link
  // from "/" by the rule above, a link written from the page's own folder by where the page then is. After that
  // it means the same file wherever the bar moves, in a new tab, and as a copied link.
  const fix=a=>{
    const h=a.getAttribute('href');
    if(!h||h[0]==='#'||/^[a-z][a-z0-9+.-]*:/i.test(h)||h.startsWith('//'))return;
    const whole=h[0]==='/'?real(h):new URL(h,location.href).href;
    if(whole!==h)a.setAttribute('href',whole);
  };
  const sweep=node=>{
    if(node.nodeType!==1)return;
    if(node.matches('a[href]'))fix(node);
    for(const a of node.querySelectorAll('a[href]'))fix(a);
  };
  new MutationObserver(list=>{
    for(const m of list){if(m.type==='attributes')sweep(m.target);else for(const n of m.addedNodes)sweep(n);}
  }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});
  // A sandboxed document may not start a worker from a file's address. It may start a module worker from a
  // data: address whose one line imports that file. Elsewhere the worker is started as written.
  const NativeWorker=window.Worker;
  if(NativeWorker&&window.origin==='null'){
    const HostWorker=function Worker(url,options){
      const u=new URL(String(url),document.baseURI);
      if(options&&options.type==='module'&&(u.protocol==='https:'||u.protocol==='http:'))
        return new NativeWorker('data:text/javascript,'+encodeURIComponent('import '+JSON.stringify(u.href)+';'),options);
      return new NativeWorker(url,options);
    };
    HostWorker.prototype=NativeWorker.prototype;
    window.Worker=HostWorker;
  }
})();
