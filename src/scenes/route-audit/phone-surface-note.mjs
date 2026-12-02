// Intake witness extension. Read-only native measurements; no restyling or image rewriting.
import sharp from 'sharp';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const digest=b=>createHash('sha256').update(b).digest('hex');
function marks(){
 const root=document.querySelector('main'), help=root.querySelector('#outline-decision-help');
 const all=[...root.querySelectorAll('p')],legend=all.find(x=>!x.closest('dialog')&&x.textContent.includes('Amber:'));
 const bounds=r=>({l:r.left,r:r.right,t:r.top,b:r.bottom}),box=e=>e?bounds(e.getBoundingClientRect()):null;
 const lines=elem=>{const rows=[],walker=document.createTreeWalker(elem,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const n=walker.currentNode;for(let i=0;i<n.length;i++){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const c=n.textContent[i];for(const rect of r.getClientRects()){if(!rect.width)continue;const a=bounds(rect);let row=rows.find(u=>Math.abs(u.t-a.t)<1);if(!row)rows.push(row={t:a.t,text:'',chars:[]});row.text+=c;row.chars.push({...a,c});}}}return rows};
 if(!legend||!help)throw Error('Missing expected original copy');
 const chip=[...document.querySelectorAll('header + div button')].find(e=>e.textContent.trim()==='Demo data');if(!chip)throw Error('Original header Demo data chip missing');const d=document.querySelector('dialog[open]'),canvas=root.querySelector('canvas[data-slice="142"]');
 return {scroll:document.scrollingElement.scrollTop,fixedHeader:box(document.querySelector('header + div')),backgroundActions:[...root.querySelectorAll('[aria-label="Outline decisions"] button')].filter(e=>e.getClientRects().length).map(e=>({label:e.getAttribute('aria-label')??e.textContent,rect:box(e)})),chip:lines(chip),chipBox:box(chip),canvas:box(canvas),slice:canvas?.dataset.slice,mode:root.querySelector('figure select')?.value,dialog:box(d),description:d?(d.getAttribute('aria-describedby')??'').split(/\s+/).filter(Boolean).map(id=>({id,text:document.getElementById(id)?.textContent})):[],backdrop:d?getComputedStyle(d,'::backdrop').backgroundColor:null,legend:lines(legend),help:lines(help),text:[legend.textContent,help.textContent]};
}
const pixels=async b=>sharp(b).removeAlpha().raw().toBuffer();
const inside=(x,y,b)=>b&&x>=b.l&&x<b.r&&y>=b.t&&y<b.b;
export async function surfaceNote({p,cdp,w,h,shot,pose,open,close,archived,chromeAX}){
 const wait=()=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
 const mark=()=>p.evaluate(marks),g=await mark(),A=await shot('note-'+pose+'-closed');
 await open();await wait();const m=await mark(),M=await shot('note-'+pose+'-open');let ax;
 if(chromeAX){const {nodes}=await cdp.send('Accessibility.getFullAXTree');const live=nodes.filter(n=>!n.ignored&&n.role?.value==='dialog');assert.equal(live.length,1);const dialog=live[0],byId=new Map(nodes.map(n=>[n.nodeId,n])),sub=[];const visit=id=>{const n=byId.get(id);if(!n)return;sub.push({role:n.role?.value,name:n.name?.value,description:n.description?.value,ignored:n.ignored});for(const child of n.childIds??[])visit(child)};visit(dialog.nodeId);ax={name:dialog.name?.value,description:dialog.description?.value??'',source:dialog.description?.sources??[],subtree:sub};}
 await close();await wait();
 const restored=await mark(),immediate=pose==='collision-650'?await shot('note-collision-650-immediate-touch-close'):null;assert.equal(restored.scroll,g.scroll,'Must restore actual pre-open scroll without scripted repair');if(pose==='matched'||pose==='ordinary-717')assert.equal(g.scroll,m.scroll);if(pose==='collision-650')assert(m.scroll!==g.scroll);assert(g.canvas&&g.slice==='142'&&g.mode==='both');assert(m.dialog);
 // Scroll only to acquire a naturally painted, unobstructed glyph reference; never use it as the verdict image.
 await p.evaluate(()=>document.querySelector('#outline-decision-help').scrollIntoView({block:'center',behavior:'instant'}));await wait();
 const ref=await mark(),B=await shot('note-'+pose+'-reference');
 await p.evaluate(y=>document.scrollingElement.scrollTo({top:y,behavior:'instant'}),g.scroll);await wait();const back=await mark();assert.equal(back.scroll,g.scroll);
 const Z=await shot('note-'+pose+'-return');const rb=await pixels(B),ab=await pixels(A);
 const safe={l:0,t:Math.max(20,g.fixedHeader.b),r:w,b:h-34};
 assert.equal(g.text[0].replace(/\s+/g,' ').trim(),'Amber: proposed outline · Mint: reconstructed edge. The proposal is deliberately offset by (0, 2) mm in this model plane.');
 assert.equal(g.text[1].replace(/\s+/g,' ').trim(),'“Review next flagged item” applies the reconstructed edge and advances. Keep the proposal instead, or hold the item to block signing.');
 const measure=async (buf,geom,modal,header=false)=>{
  const source=header?ab:rb,referenceGeom=header?g:ref,clip=header?{l:0,t:0,r:w,b:h}:safe;
  const native=await pixels(buf),out={};
  const rgba=modal?geom.backdrop.match(/[.\d]+/g).map(Number):[0,0,0,0];assert(rgba.length===4);
  for(const k of (header?['chip']:['legend','help'])){
   const input=geom[k],reference=referenceGeom[k];assert.equal(input.length,reference.length);
   out[k]=input.map((row,i)=>{
    const rr=reference[i];assert.equal(row.text,rr.text);const result={line:row.text,top:row.t,bottom:Math.max(...row.chars.map(c=>c.b)),expected:0,visible:0,outside:0,beyondScreen:0,covered:0,weakOrDifferent:0,letters:[]};
    for(const [j,char] of row.chars.entries()){
     const rc=rr.chars[j];if(!char.c.trim())continue;
     assert(rc.t>=clip.t&&rc.b<=clip.b,'Reference glyph outside safe viewport');const dx=Math.round(rc.l-char.l),dy=Math.round(rc.t-char.t);
     let n=0,v=0;for(let y=Math.ceil(char.t);y<Math.floor(char.b);y++)for(let x=Math.ceil(char.l);x<Math.floor(char.r);x++){
      const ri=3*((y+dy)*w+x+dx),fg=source.subarray(ri,ri+3);if(Math.max(...fg)<104)continue;
      n++;result.expected++;
      if(!inside(x,y,clip)){result.outside++;if(y>=h||y<0||x<0||x>=w)result.beyondScreen++;continue}
      if(inside(x,y,geom.dialog)){result.covered++;continue}
      // Forward-predict normal compositing for each reference sample. Never undim target pixels.
      const ti=3*(y*w+x),actual=native.subarray(ti,ti+3);
      const pred=Array.from(fg,(f,c)=>f*(1-rgba[3])+rgba[c]*rgba[3]);
      let ok=actual.every((a,c)=>Math.abs(a-pred[c])<=4);
      if(modal){
       // Local shadow casts black over both stroke and background. Use the darkest
       // nearby reference-background sample on this very row, not the bright stroke,
       // to estimate shadow strength. Require surviving native stroke contrast.
       let bg=-1,lum=Infinity;
       for(let d=header?-14:-7;d<=(header?14:7);d++){if(x+d<0||x+d>=w||inside(x+d,y,geom.dialog)||(header&&!inside(x+d,y,geom.chipBox)))continue;
        const k=ri+3*d,light=Math.max(...source.subarray(k,k+3));if(light<lum){bg=d;lum=light;}}
       if(!Number.isFinite(lum)||lum>72){ok=false}else{
        const bRef=source.subarray(ri+3*bg,ri+3*bg+3),bAct=native.subarray(ti+3*bg,ti+3*bg+3);
        const predBg=Math.max(...Array.from(bRef,(f,c)=>f*(1-rgba[3])+rgba[c]*rgba[3]));
        const bgLevel=Math.max(...bAct),shadow=Math.min(1.05,bgLevel/Math.max(1,predBg));
        const shadowMatch=actual.every((a,c)=>Math.abs(a-pred[c]*shadow)<=6);
        ok=(ok||shadowMatch)&&Math.max(...actual)-bgLevel>=8;
       }
      }
      if(ok){v++;result.visible++}else result.weakOrDifferent++;
     }result.letters.push([char.c,n,v]);
    }
    result.complete=result.expected>0&&result.outside===0&&result.covered===0&&result.visible>=.98*result.expected&&result.letters.every(([,n,v])=>!n||v>=.8*n);
    return result;
   });
  }return out;
 };
 const outline=async(buf,geom)=>{const b=await pixels(buf),s=geom.canvas,counts={amber:0,mint:0,gray:0,uncovered:0,underDialog:{amber:0,mint:0,gray:0,total:0}};for(let y=Math.ceil(s.t);y<Math.floor(s.b);y++)for(let x=Math.ceil(s.l);x<Math.floor(s.r);x++){if(!inside(x,y,safe)||inside(x,y,geom.dialog))continue;const j=(y*w+x)*3,[r,g,bl]=b.subarray(j,j+3);const amber=r>g+12&&g>bl+7,mint=g>r+12&&g>bl+3,gray=Math.max(r,g,bl)-Math.min(r,g,bl)<=2&&g>32;counts.uncovered++;if(amber)counts.amber++;if(mint)counts.mint++;if(gray)counts.gray++;if(inside(x,y,m.dialog)){counts.underDialog.total++;if(amber)counts.underDialog.amber++;if(mint)counts.underDialog.mint++;if(gray)counts.underDialog.gray++;}}return counts};
 const coverage={previous:{amber:0,mint:0},hidden:{amber:0,mint:0},unsafeAfter:{amber:0,mint:0},byDialog:{amber:0,mint:0},delta:[m.canvas.l-g.canvas.l,m.canvas.t-g.canvas.t]};const occludedActions=m.backgroundActions.filter(a=>a.rect.l<m.dialog.r&&a.rect.r>m.dialog.l&&a.rect.t<m.dialog.b&&a.rect.b>m.dialog.t);
 for(let y=Math.ceil(g.canvas.t);y<Math.floor(g.canvas.b);y++)for(let x=Math.ceil(g.canvas.l);x<Math.floor(g.canvas.r);x++){if(!inside(x,y,safe))continue;const i=(y*w+x)*3,[R,G,B]=ab.subarray(i,i+3),color=R>G+12&&G>B+7?'amber':G>R+12&&G>B+3?'mint':null;if(!color)continue;coverage.previous[color]++;const xx=x+coverage.delta[0],yy=y+coverage.delta[1],off=!inside(xx,yy,safe),over=inside(xx,yy,m.dialog);if(off)coverage.unsafeAfter[color]++;if(over)coverage.byDialog[color]++;if(off||over)coverage.hidden[color]++;}
 const chip={closed:(await measure(A,g,false,true)).chip,open:(await measure(M,m,true,true)).chip,box:g.chipBox};
 const flat=s=>s?.replace(/\s+/g,' ').trim()??'';
 const axOK=!chromeAX||ax.name==='Other outline decisions'&&g.text.every(text=>flat(ax.description).includes(flat(text)));
 const outputs={pose,immediateTouchClose:immediate?{sha:digest(immediate),closed:digest(A),sameBytes:immediate.equals(A),scroll:restored.scroll}:null,coverage,occludedActions,openScroll:m.scroll,dismissScroll:restored.scroll,chip,ax,axOK,scroll:g.scroll,text:g.text,canvas:g.canvas,dialog:m.dialog,backdrop:m.backdrop,safe,refScroll:ref.scroll,ranges:{closed:g,open:m,reference:ref},outlines:{closed:await outline(A,g),open:await outline(M,m)},closed:await measure(A,g,false),open:await measure(M,m,true),returned:await measure(Z,back,false),hashes:[A,M,B,Z].map(digest)};
 assert(outputs.outlines.closed.amber>=24&&outputs.outlines.closed.mint>=24&&outputs.outlines.closed.gray>=200,'Both authentic colored outlines and grayscale section must survive at each closed pose');
 if(archived&&pose==='matched'){
  const paths=['TW4-status007-canvas-center.png','TW4-B-alternatives-touch-open.png'],buffers=paths.map(n=>readFileSync(join(archived,String(w),n)));
  outputs.archived={paths,sha:buffers.map(digest),closed:await measure(buffers[0],g,false),open:await measure(buffers[1],m,true)};
 }
 return outputs;
}
