// Fixed reversible channel predictors for the native membrane and vascular maps.
// No binary duplicates or encoder dependencies. Keep dimensions and every RGBA byte.
import {inflateSync,deflateSync} from 'node:zlib';
const profiles={
  membrane:[[4,1,2],[1,0,2],[5,1,0],[255,255,0]],
  vascular:[[5,1,0],[5,1,0],[5,1,0],[5,1,2]],
};
export function packField(input,name){
  const w=input.readUInt16LE(0),n=w*input.readUInt16LE(2),rgba=inflateSync(input.subarray(4));
  if(!w||rgba.length!==n*4)throw Error('Incorrect source dimensions');
  const parts=[input.subarray(0,4)];
  for(const [ch,[mode,sparse,kind]] of profiles[name].entries()){
    const header=Buffer.alloc(6);header[0]=mode;
    if(mode===255){
      for(let j=ch;j<rgba.length;j+=4)if(rgba[j]!==sparse)throw Error('Nonconstant channel');
      header[1]=sparse;parts.push(header);continue;
    }
    const mask=Buffer.alloc(sparse?Math.ceil(n/8):0),values=Buffer.alloc(n);let count=0;
    for(let i=0,at=ch;i<n;i++,at+=4){
      const v=rgba[at];if(sparse&&!v)continue;
      if(sparse)mask[i>>3]|=1<<(i&7);
      const l=i%w?rgba[at-4]:0,u=i>=w?rgba[at-4*w]:0,ul=i>=w&&i%w?rgba[at-4*w-4]:0,g=l+u-ul;
      const pred=mode===1?l:mode===4?Math.max(Math.min(l,u),Math.min(Math.max(l,u),g)):g;
      const signed=(v-pred)<<24>>24;
      values[count++]=kind?(signed<<1)^(signed>>7):signed;
    }
    let data=values.subarray(0,count);
    if(kind===2){
      const stride=Math.ceil(count/8);data=Buffer.alloc(8*stride);
      for(let k=0;k<8;k++)for(let j=0;j<count;j++)data[k*stride+(j>>3)]|=((values[j]>>k)&1)<<(j&7);
    }
    const compressed=deflateSync(Buffer.concat([mask,data]),{level:9});
    header[1]=sparse+2*kind;header.writeUInt32LE(compressed.length,2);parts.push(header,compressed);
  }
  return Buffer.concat(parts);
}
