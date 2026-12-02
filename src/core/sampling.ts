export function radicalInverse(index:number, base:number):number {
  let shift=1, out=0;
  for(let n=index;n>0;n=Math.floor(n/base)){shift/=base;out+=(n%base)*shift;}
  return out;
}
export function namedStream(seed:number, name:string) {
  let a=seed>>>0;
  for(const c of name) a=Math.imul(a^c.charCodeAt(0),16777619)>>>0;
  return () => {a=(a+0x6d2b79f5)>>>0; let h=Math.imul(a^(a>>>15),1|a);h^=h+Math.imul(h^(h>>>7),61|h);return ((h^(h>>>14))>>>0)/4294967296;};
}
export function samples(frame:number,n:number,fps:number,shutter:number) {
  if(!Number.isInteger(frame)||frame<0||!Number.isInteger(n)||n<1||fps<=0) throw RangeError('Invalid frame or sampling settings');
  if(n===1) return [{x:0,y:0,t:frame/fps}];
  return Array.from({length:n},(_,i)=>({x:radicalInverse(i+1,2)-.5,y:radicalInverse(i+1,3)-.5,t:Math.max(0,frame+((i+.5)/n-.5)*shutter/360)/fps}));
}
