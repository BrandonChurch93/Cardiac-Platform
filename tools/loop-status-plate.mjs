// Geometry diagram only; neither a rendered heart nor a portfolio screenshot.
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import sharp from 'sharp';
const out='out/work/delivery/p2-loop-12/status';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const cfg=read('config/showcase.json'),r=read('kit/evidence/portfolio-loop-camera-path.json');
const card=cfg.card,full=r.runs.find(t=>t.tier==='final');
assert.equal(r.frames,card.frames);assert.equal(r.width,card.web.width);assert.equal(r.height,card.web.height);
assert.equal(r.vertices,74734);
for(const row of r.runs)assert.equal(row.exposures,card.frames*cfg.capture.tiers[row.tier].samples);
assert.deepEqual(full.edges.map(e=>e.crop),card.crops);assert(full.edges.every(e=>e.min>0));
const darkest='#151a1a',panel='#202927',type='#eef0e9',muted='#c1c9c4',gold='#e3ba82',blue='#8bb4bc',mint='#99c3a9';
const t=(x,y,s,size=18,color=type,attr='')=>`<text x="${x}" y="${y}" font-family="DejaVu Sans,sans-serif" font-size="${size}" fill="${color}" ${attr}>${s}</text>`;
const rect=(x,y,w,h,style)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${style}/>`;
const line=(x,y,u,v,style)=>`<path d="M${x} ${y} L${u} ${v}" ${style}/>`;
const W=1000,H=805,X=62,Y=165,S=876/r.width;
const xx=u=>X+u*S,yy=v=>Y+v*S;
const u=full.union,summary=full.edges.reduce((a,b)=>a.min<=b.min?a:b);
const borders=[muted,blue,gold],bg=rect(0,0,W,H,`fill="${darkest}"`);
const crop=card.crops.map((c,i)=>{
  const [w,h]=c.split(':').map(Number),wide=r.height*w/h,off=(r.width-wide)/2;
  return rect(xx(off),Y,wide*S,r.height*S,`fill="none" stroke="${borders[i]}" stroke-width="2"${i===1?' stroke-dasharray="9 7"':''}`)+
    t(xx(off)+11,Y+31,c,18,borders[i],'font-weight="600"');
}).join('');
const bx=xx(u.x0),by=yy(u.y0),bw=(u.x1-u.x0)*S,bh=(u.y1-u.y0)*S,mid=bx+bw/2;
const bottom=yy(r.height),base=yy(u.y1),tickX=bx+bw+18;
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${bg}
${t(44,40,'CARDIAC PLATFORM   /   CAMERA STUDY 01',16,mint,'letter-spacing="1.6"')}
${t(44,87,'The heart fits all three crops',39,type,'font-weight="600"')}
${t(44,123,'One camera. All 250 frames. Centered crops of the same 1,600 × 800 master.',20,muted)}
${rect(X,Y,r.width*S,r.height*S,`fill="${panel}"`)}${crop}
${line(xx(r.width/2),Y+43,xx(r.width/2),bottom,`stroke="#43504b" stroke-dasharray="3 7"`)}
${rect(bx,by,bw,bh,`fill="#30463d" stroke="${mint}" stroke-width="2"`)}
${t(mid,by+bh/2-6,'Moving exterior',23,type,'text-anchor="middle" font-weight="600"')}
${t(mid,by+bh/2+24,'combined bounds',18,muted,'text-anchor="middle"')}
${line(tickX,base,tickX,bottom,`stroke="${mint}" stroke-width="2"`)}
${line(tickX-6,base,tickX+6,base,`stroke="${mint}" stroke-width="2"`)}
${line(tickX-6,bottom,tickX+6,bottom,`stroke="${mint}" stroke-width="2"`)}
${t(tickX-10,(base+bottom)/2+7,`${summary.min.toFixed(2)} px`,18,mint,'text-anchor="end"')}
${t(44,654,'Closest approach',18,muted)}${t(44,689,`Frame ${summary.frame} · ${summary.side} edge`,26,type,'font-weight="600"')}
${t(507,654,'Full sampling',18,muted)}${t(507,689,`${full.exposures.toLocaleString('en-US')} exposures · 16 per frame`,25,type,'font-weight="600"')}
${line(44,718,956,718,'stroke="#48514c"')}
${t(44,753,'The green box encloses the measured exterior across the complete loop, not a silhouette.',18,muted)}
${t(44,781,'CPU geometry and camera measurements only. No tissue pixels, encoded video or visual seam test.',17,muted)}
</svg>`;
mkdirSync(out,{recursive:true});
const path=out+'/Cardiac Platform - Camera study 01 - Three crops - 1000x805.png';
await sharp(Buffer.from(svg)).png().toFile(path);
console.log(path);
