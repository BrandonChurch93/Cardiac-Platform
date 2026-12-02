import {mkdirSync,existsSync,readFileSync} from 'node:fs';
import sharp from 'sharp';
const cfg=JSON.parse(readFileSync('config/showcase.json','utf8')),dest='review/working/media';
mkdirSync(dest,{recursive:true});
const source=process.argv[2]??'out/work/first-study/frame-19.png';
if(!existsSync(source))throw Error('Generate the local proof still first; no reference may substitute.');
for(const [name,path] of [['study',source],['tissue',cfg.keys.find(x=>x.id==='R4-F').file],['room',cfg.keys.find(x=>x.id==='K1').file]]){
 await sharp(path).resize({width:1400,height:1200,fit:'inside',withoutEnlargement:true}).webp({quality:90}).toFile(`${dest}/${name}.webp`);
}
console.log('Working review built locally. Generated media are ignored, never committed or published from this command.');
