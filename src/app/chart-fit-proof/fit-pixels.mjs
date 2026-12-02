import sharp from 'sharp';import assert from'node:assert/strict';import{readFileSync,writeFileSync}from'fs';import{join}from'path';
const dir=process.argv[2],r=JSON.parse(readFileSync(join(dir,'audit.json'))),out={pin:r.runnerCommit,bundle:r.bundle,frames:{}};
for(const [name,v]of Object.entries(r.images)){const {data,info}=await sharp(join(dir,name+'.png')).removeAlpha().raw().toBuffer({resolveWithObject:true}),row={};out.frames[name]=row;
 for(const [item,ink]of [['note',[188,184,174]],['action',[231,188,119]]]){const hits=new Set,safe=[20,info.height-34],chars=[];
  for(const g of v[item]){if(!g.s.trim())continue;const [x,y,w,h]=g.rect;let n=0;for(let j=Math.ceil(y);j<Math.floor(y+h);j++)for(let i=Math.floor(x);i<Math.ceil(x+w);i++){const k=(j*info.width+i)*3;if((data[k]*.2126+data[k+1]*.7152+data[k+2]*.0722)>90){assert(i>=0&&i<info.width&&j>=safe[0]&&j<safe[1]);hits.add(j*info.width+i);n++}}
   assert(n>0,name+' '+item+' lacks glyph '+JSON.stringify(g));chars.push([g.s,n]);
  }row[item]={nonspace:chars.length,painted:hits.size,minGlyphPixels:Math.min(...chars.map(c=>c[1])),inkY:[Math.min(...[...hits].map(k=>Math.floor(k/info.width))),Math.max(...[...hits].map(k=>Math.floor(k/info.width)))],missing:0};
 }
 if(name.endsWith('end-v-filled')){row.numberInk=v.fields.map(f=>{const [x,y,w,h]=f.box,ys=[];for(let j=Math.ceil(y+4);j<y+h-4;j++)for(let i=Math.ceil(x+7);i<x+w/2;i++){const k=(j*info.width+i)*3;if(data[k]>145&&data[k+1]>140&&data[k+2]>130)ys.push(j)}return[Math.min(...ys),Math.max(...ys)]});for(const bb of row.numberInk)assert.deepEqual(bb,row.numberInk[0])}
}
console.log(JSON.stringify(out,null,2));writeFileSync(join(dir,'glyph-ink.json'),JSON.stringify(out,null,2));
