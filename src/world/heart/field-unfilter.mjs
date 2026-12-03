// Keep using Three's existing unzlibSync. No new codec, worker, fetch or texture.
export function unpackField(bytes,inflate){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),w=d.getUint16(0,true),h=d.getUint16(2,true),n=w*h,a=new Uint8Array(4*n);let off=4;
 for(let c=0;c<4;c++){
  const m=bytes[off],f=bytes[off+1],sz=d.getUint32(off+2,true);off+=6;
  if(m===255){if(sz)throw Error("constant length");for(let i=c;i<a.length;i+=4)a[i]=f;continue}
  if(m>5||f>5||off+sz>bytes.length)throw Error("bad field header");
  const b=inflate(bytes.subarray(off,off+sz)),s=f&1,kind=f>>1,base=s?Math.ceil(n/8):0;off+=sz;
  let count=s?0:n;if(s)for(let i=0;i<n;i++)count+=(b[i>>3]>>(i&7))&1;
  const stride=Math.ceil(count/8);
  if(b.length!==base+(kind===2?8*stride:count))throw Error("field residual length");
  for(let i=0,at=c,j=0;i<n;i++,at+=4){
   if(s&&!((b[i>>3]>>(i&7))&1))continue;
   let v=0;if(kind===2){for(let k=0;k<8;k++)v|=((b[base+k*stride+(j>>3)]>>(j&7))&1)<<k}else v=b[base+j];j++;
   if(kind)v=(v>>1)^-(v&1);
   const l=i%w?a[at-4]:0,u=i>=w?a[at-4*w]:0,ul=i>=w&&i%w?a[at-4*w-4]:0,g=l+u-ul;
   a[at]=v+(m===0?0:m===1?l:m===2?u:m===3?(l+u)>>1:m===4?Math.max(Math.min(l,u),Math.min(Math.max(l,u),g)):g);
  }
 }
 if(off!==bytes.length)throw Error("field trailing data");
 return a
}
