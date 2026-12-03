import React,{act} from 'react';
import {hydrateRoot} from 'react-dom/client';
import {renderToString} from 'react-dom/server';
import {expect,it,vi} from 'vitest';
import {Stage} from '../src/ui/chrome';
import {OpeningNotice} from '../src/site/Story';
import {placeProductHeart,startEarlyHero} from '../src/core/early-hero';

// Minimal, in-memory DOM for this single ordinary Stage. React DOM itself
// reconciles the server markup, including text separators. No layout/renderer.
class N extends EventTarget{
  parentNode:N|null=null;childNodes:N[]=[];attributes:{name:string,value:string}[]=[];
  namespaceURI='http://www.w3.org/1999/xhtml';dataset:Record<string,string>={};
  constructor(readonly nodeName:string,readonly nodeType:number,public nodeValue:string|null=null){super()}
  get ownerDocument():N{return doc}get tagName(){return this.nodeName}get localName(){return this.tagName.toLowerCase()}
  get isConnected():boolean{return this.nodeType===9||!!this.parentNode?.isConnected}
  get firstChild():N|null{return this.childNodes[0]??null}get lastChild():N|null{return this.childNodes.at(-1)??null}
  get nextSibling():N|null{return this.parentNode?.childNodes[this.parentNode.childNodes.indexOf(this)+1]??null}
  get textContent():string{return this.nodeType===3?this.nodeValue??'':this.childNodes.filter(n=>n.nodeType!==8).map(n=>n.textContent).join('')}
  set textContent(s:string){for(const child of [...this.childNodes])child.remove();if(s)this.appendChild(doc.createTextNode(s))}
  get innerHTML():string{return this.childNodes.map(n=>n.nodeType===1?'<'+n.localName+'>'+n.innerHTML+'</'+n.localName+'>':n.textContent).join('')}
  set innerHTML(s:string){if(s.includes('<'))throw Error('Harness only supports empty/plain-text innerHTML writes');this.textContent=s}
  getAttribute(k:string){return this.attributes.find(a=>a.name===k)?.value??null}
  hasAttribute(k:string){return this.getAttribute(k)!==null}
  setAttribute(name:string,value:string){this.attributes=this.attributes.filter(a=>a.name!==name);this.attributes.push({name,value})}
  appendChild(n:N){n.remove();this.childNodes.push(n);n.parentNode=this;return n}
  removeChild(n:N){this.childNodes=this.childNodes.filter(v=>v!==n);n.parentNode=null;return n}
  remove(){this.parentNode?.removeChild(this)}
}
const doc=Object.assign(new N('#document',9),{createElement:(s:string)=>new N(s.toUpperCase(),1),createTextNode:(s:string)=>new N('#text',3,s)});
function tree(html:string){
  const root=doc.appendChild(doc.createElement('div')),stack=[root];
  for(const z of html.match(/<!--.*?-->|<[^>]+>|[^<]+/gs)??[]){
    const top=stack.at(-1)!;
    if(z.startsWith('<!--'))top.appendChild(new N('#comment',8,z.slice(4,-3)));
    else if(z.startsWith('</'))stack.pop();
    else if(z.startsWith('<')){const el=doc.createElement(z.match(/^<(\w+)/)![1]);for(const [,k,v] of z.matchAll(/ ([\w-]+)="([^"]*)"/g))el.setAttribute(k,v);top.appendChild(el);stack.push(el)}
    else top.appendChild(doc.createTextNode(z));
  }return root;
}
it('hydrates the native disclosure without replacing its summary or closing a pre-hydration user-opened notice',async()=>{
  const win=Object.assign(new EventTarget(),{HTMLIFrameElement:class{}});
  vi.stubGlobal('document',doc);vi.stubGlobal('window',win);vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  const root=tree(renderToString(<OpeningNotice/>)),details=root.firstChild!,summary=details.firstChild!,errors=vi.fn();
  details.setAttribute('open','');
  try{
    let app!:ReturnType<typeof hydrateRoot>;
    await act(async()=>{app=hydrateRoot(root as unknown as HTMLElement,<OpeningNotice/>,{onRecoverableError:errors});});
    expect(root.firstChild).toBe(details);expect(details.firstChild).toBe(summary);expect(details.hasAttribute('open')).toBe(true);
    expect(errors).not.toHaveBeenCalled();await act(async()=>app.unmount());
  }finally{root.remove();vi.unstubAllGlobals()}
});
it('React DOM hydrates the actual native Stage without replacing, wiping or duplicating a pre-existing canvas, including chapter updates',async()=>{
  const win=Object.assign(new EventTarget(),{HTMLIFrameElement:class{}});
  vi.stubGlobal('document',doc);vi.stubGlobal('window',win);vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true);
  const stage=(code:string,ref:(e:HTMLElement|null)=>void)=><Stage nativeHero code={code} state="study" useSlot={ref}/>;
  const root=tree(renderToString(stage('S-1',()=>{}))),slot=root.firstChild!.firstChild!;
  slot.dataset.firstHeartSlot=slot.getAttribute('data-first-heart-slot')!;
  const canvas=doc.createElement('canvas'),end=vi.fn(),fail=vi.fn(),errors=vi.fn();
  const earlyHero=startEarlyHero(slot as unknown as HTMLElement,async()=>({mountFirstHeart:host=>{host.appendChild(canvas as unknown as Node);return end}}),fail);
  let host:HTMLElement|null=null;const hooks={earlyHero,onHeartMount:vi.fn()};
  const ref=(e:HTMLElement|null)=>{if(e)host=placeProductHeart(e,host,hooks,'unused','unused')};
  try{
    await Promise.resolve();expect(slot.firstChild!.firstChild).toBe(canvas);
    let app!:ReturnType<typeof hydrateRoot>;
    await act(async()=>{app=hydrateRoot(root as unknown as HTMLElement,stage('S-1',ref),{onRecoverableError:errors});});
    await act(async()=>{app.render(stage('S-2',ref));});
    expect(errors).not.toHaveBeenCalled();expect(fail).not.toHaveBeenCalled();expect(hooks.onHeartMount).not.toHaveBeenCalled();
    expect(root.firstChild!.firstChild).toBe(slot);expect(slot.childNodes).toHaveLength(1);expect(slot.firstChild).toBe(host);expect(slot.firstChild!.firstChild).toBe(canvas);
    await act(async()=>app.unmount());
  }finally{earlyHero.dispose();root.remove();vi.unstubAllGlobals()}
  expect(end).toHaveBeenCalledOnce();
});
