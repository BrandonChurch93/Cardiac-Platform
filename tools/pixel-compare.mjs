import sharp from 'sharp';
const [a,b]=process.argv.slice(2);if(!a||!b)throw Error('Pass two PNG files.');
const raw=async s=>sharp(s).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
const [x,y]=await Promise.all([raw(a),raw(b)]);
if(x.info.width!==y.info.width||x.info.height!==y.info.height||x.data.length!==y.data.length)throw Error('Size differs');
let ss=0,max=0;for(let i=0;i<x.data.length;i++){const d=x.data[i]-y.data[i];ss+=d*d;max=Math.max(max,Math.abs(d));}
const mse=ss/x.data.length,psnr=mse?10*Math.log10(255*255/mse):Infinity;
console.log(JSON.stringify({width:x.info.width,height:x.info.height,samples:x.data.length,mse,maxChannelError:max,psnrDb:Number.isFinite(psnr)?psnr:'infinite (identical RGB)'}));
