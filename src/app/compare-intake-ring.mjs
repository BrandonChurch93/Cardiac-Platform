import sharp from 'sharp';import assert from 'node:assert/strict';import {join} from 'node:path';import {readFileSync,writeFileSync} from 'node:fs';
const dirs=process.argv.slice(2),[a,b]=dirs.map(d=>JSON.parse(readFileSync(join(d,'audit.json'))));assert(a.complete&&b.complete);const rows=[];
for(let i=0;i<b.runs.length;i++){const u=a.runs[i],v=b.runs[i];assert.deepEqual(u.decisions,v.decisions);
 for(let j=0;j<v.poses.length;j++){const old=u.poses[j],fresh=v.poses[j],top=fresh.top;for(const [suffix,prop]of [['pointer','touch'],['key','keyboard'],['escaped','escaped']]){
  for(const key of ['chip','label','scroll','raster','atlas','slice','hits','same','focusVisible'])assert.deepEqual(old[prop][key],fresh[prop][key]);
  const [bef,aft]=await Promise.all(dirs.map(d=>sharp(join(d,String(v.width),top+'-'+suffix+'.png')).removeAlpha().raw().toBuffer()));
  const pointer=await sharp(join(dirs[0],String(v.width),top+'-pointer.png')).removeAlpha().raw().toBuffer();
  const [cx,cy,w,h]=fresh[prop].chip,[lx,ly,lw,lh]=fresh[prop].label;let changed=0,box=[v.width,v.height,-1,-1],label=0,outside=0,inner=0,max=0,outsideMax=0,outsidePointerMatch=0;
  for(let k=0;k<aft.length;k+=3){const delta=Math.max(...[0,1,2].map(n=>Math.abs(aft[k+n]-bef[k+n])));if(!delta)continue;const x=k/3%v.width,y=Math.floor(k/3/v.width);changed++;max=Math.max(max,delta);box=[Math.min(box[0],x),Math.min(box[1],y),Math.max(box[2],x),Math.max(box[3],y)];
   if(x<cx-6||x>cx+w+6||y<cy-6||y>cy+h+6){outside++;outsideMax=Math.max(outsideMax,delta);assert(x>=16&&x<=199&&y>=top+17&&y<=top+29);if([0,1,2].every(c=>aft[k+c]===pointer[k+c]))outsidePointerMatch++}
   if(x>=lx&&x<lx+lw&&y>=ly&&y<ly+lh)label++;
   // The capsule interior has radius 15 and is inset 7px from the physical target.
   const xx=x+.5,yy=y+.5,d=Math.hypot(xx-Math.max(cx+15,Math.min(cx+w-15,xx)),yy-(cy+h/2));if(d<14)inner++;
  }
  const row={width:v.width,top,suffix,changed,max,box:changed?box:null,outside,outsidePointerMatch,outsideMax,label,inner};rows.push(row);assert.equal(outside,outsidePointerMatch);if(suffix==='pointer')assert.equal(changed,0);console.log(JSON.stringify(row));
 }}
}
writeFileSync(join(dirs[1],'comparison.json'),JSON.stringify(rows,null,2));
