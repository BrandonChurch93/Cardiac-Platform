import type * as Three from 'three';
type T3=typeof Three;
// A small original 4x6 drafting alphabet. CPU-rasterized at 3x: identical glyphs in the
// recorder and on a phone without fonts, image files, native canvas or a network request.
const paths:Record<string,string>={
 A:'062046/1434',B:'0600304142330303/033344453606',C:'4130100105163645',D:'06002041453606',
 E:'40000646/0333',F:'400006/0333',G:'4130100105163645444323',H:'0006/4046/0343',
 I:'0040/2026/0646',J:'104045361605',K:'0006/400446',L:'000646',M:'0600234046',
 N:'06004640',O:'103041453616050110',P:'06003041423303',Q:'103041453616050110/2446',
 R:'06003041423303/2346',S:'413010010213334445361605',T:'0040/2026',U:'000516364540',
 V:'002640',W:'000616234640',X:'0046/4006',Y:'002340/2326',Z:'00400646',
 '0':'103041453616050110','1':'112026/1646','2':'0110304142330646','3':'00304142233344453606',
 '4':'3036/30400444','5':'400003334445361606','6':'403011020516364544331303',
 '7':'004016','8':'103041423313020110/133344453616050413','9':'431303020110304145362606',
 '/':'0640','-':'0343','.':'2526','+':'0343/2125',' ':''
};
// Per-plate content uses technical labels only. No rhythm trace or specimen code implies a case.
export function inkTexture(T:T3, which:number, mm:number) {
  const W=600,H=which===0?648:320;const data=new Uint8Array(W*H*4);
  type RGB=[number,number,number]; const white:RGB=[229,225,216], muted:RGB=[158,157,150], warm:RGB=[222,169,100];
  function dot(x:number,y:number,color:RGB,alpha:number){
    if(x<0||y<0||x>=W||y>=H)return;
    const i=((H-1-y)*W+x)*4;
    if(alpha*255<data[i+3])return;
    data[i]=color[0];data[i+1]=color[1];data[i+2]=color[2];data[i+3]=Math.min(255,255*alpha);
  }
  function line(x:number,y:number,X:number,Y:number,width:number,color:RGB,alpha=1){
    const dx=X-x,dy=Y-y,inv=1/(dx*dx+dy*dy||1),r=width/2;
    for(let b=Math.max(0,Math.floor(Math.min(y,Y)-r-1));b<=Math.min(H-1,Math.ceil(Math.max(y,Y)+r+1));b++)
      for(let a=Math.max(0,Math.floor(Math.min(x,X)-r-1));a<=Math.min(W-1,Math.ceil(Math.max(x,X)+r+1));a++){
        const q=Math.max(0,Math.min(1,((a-x)*dx+(b-y)*dy)*inv));
        const o=Math.max(0,Math.min(1,r+.5-Math.hypot(a-x-q*dx,b-y-q*dy)))*alpha;
        if(o>0)dot(a,b,color,o);
      }
  }
  function type(text:string,x:number,y:number,h:number,color=white,weight=.075,space=.26){
    for(const char of text){
      for(const path of (paths[char]??'').split('/'))for(let i=2;i<path.length;i+=2){
        const a=Number(path[i-2]),b=Number(path[i-1]),c=Number(path[i]),d=Number(path[i+1]);
        line(x+a*h/6,y+b*h/6,x+c*h/6,y+d*h/6,Math.max(1.7,h*weight),color);
      }
      x+=h*(.67+space);
    }
  }
  function rule(y:number,x=37,X=563){line(x,y,X,y,1.4,muted,.46);}
  if(which===0){
    type('01 / MATERIAL',38,35,16,warm,.09,.40);
    type('SURFACE',38,88,49); rule(172);
    const labs=['ALBEDO','RELIEF','WETNESS'];
    for(let j=0;j<3;j++){
      const y=216+109*j;
      type('0'+(j+1),39,y+6,19,muted);type(labs[j],112,y,29);
      for(let k=0;k<12;k++){
        const h=7+15*(.5+.5*Math.sin(k*.7+j));line(455+k*8,y+28-h,455+k*8,y+28,3.8,j===0?warm:muted,.78);
      }
      rule(y+66);
    }
    type('SYNTHETIC ATLAS',39,578,17,muted,.08,.28);
  }else if(which===1){
    type('02 / GEOMETRY',38,34,16,warm,.09,.4);
    type('CALIBRATION',38,79,40);rule(149);
    type('FIXTURE',39,191,24,muted);type('P0 / A',387,185,28);
    // Axis baseline and engraved tick marks, deliberately not an ECG trace.
    line(38,269,562,269,2,muted,.72);
    for(let k=0;k<=25;k++)line(38+k*20.94,269,38+k*20.94,269-(k%5===0?16:6),2,k%5===0?warm:muted);
  }else{
    type('03 / REFERENCE',38,34,16,warm,.09,.4);
    type('REST SCALE',38,79,40);rule(149);
    type(String(mm)+' MM',39,188,42);type('NOMINAL',381,211,20,muted);
    type('NO PATIENT DATA',39,271,17,muted,.08,.25);
  }
  const t=new T.DataTexture(data,W,H);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;
  t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
export function plate(T:T3, which:number, mm:number){
  const root=new T.Group();root.name='Calibration glass '+(which+1);
  const w=which===0?53:56,h=which===0?57.2:29.9, depth=.96,r=1.8;
  const p=new T.Shape();
  p.moveTo(-w/2+r,-h/2);p.lineTo(w/2-r,-h/2);p.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);p.lineTo(w/2,h/2-r);p.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
  p.lineTo(-w/2+r,h/2);p.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);p.lineTo(-w/2,-h/2+r);p.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
  const body=new T.ExtrudeGeometry(p,{depth,bevelEnabled:true,bevelSize:.28,bevelThickness:.22,bevelSegments:2,steps:1,curveSegments:5});
  const front=new T.MeshBasicMaterial({color:0x23221f,transparent:true,opacity:.57,depthWrite:false,side:T.FrontSide});
  const edge=new T.MeshBasicMaterial({color:0x998676,transparent:true,opacity:.43,depthWrite:false});
  const solid=new T.Mesh(body,[front,edge]);solid.renderOrder=3;root.add(solid);
  const outline=p.getPoints(8);const coords:number[]=[], colors:number[]=[];
  for(const z of [-.24,depth+.26])for(let i=1;i<outline.length;i++){
    const a=outline[i-1],b=outline[i];coords.push(a.x,a.y,z,b.x,b.y,z);
    for(const e of [a,b]){const k=Math.max(.10,Math.min(.92,.23 + .53*Math.pow((e.y+h/2)/h,3)+.21*(.5-e.x/w)));const c=new T.Color(z>0?0xd4c4a8:0x68635c).multiplyScalar(k);colors.push(c.r,c.g,c.b);}
  }
  const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(coords,3));b.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const edging=new T.LineSegments(b,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.9,depthWrite:false}));edging.renderOrder=5;root.add(edging);
  const ink=inkTexture(T,which,mm);const m=new T.MeshBasicMaterial({map:ink,transparent:true,depthWrite:false,toneMapped:false});
  const words=new T.Mesh(new T.PlaneGeometry(w-1.6,h-1.6),m);words.position.z=depth+.40;words.renderOrder=6;root.add(words);
  return {root,ink};
}
