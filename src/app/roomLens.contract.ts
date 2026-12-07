// Test adapter. Read the actual signed CSS declarations and evaluate their
// matrix. A different transform grammar is an error, not a passing fixture.
import {readFileSync} from 'node:fs';
import {parse,type Rule} from 'postcss';
import {levelHorizon,slabLens} from './roomLens';
import config from '../../config/showcase.json';
import {waveMinHeight} from './panelLayout';

const sheet=parse(readFileSync('src/ui/room.module.css','utf8'));
const selector='.workmain[data-slab-room] [data-slab]';
const media=`(min-width:${config.layout.breakpoints.wide}px) and (min-height:${waveMinHeight}px)`;
const compact=(s:string)=>s.replace(/\s/g,'');
function declaration(s:string,p:string){
  const found:string[]=[];
  sheet.walkRules((r:Rule)=>{
    if(r.parent?.type==='atrule'&&r.parent.params===media&&r.selectors.includes(s))
      r.walkDecls(p,d=>{found.push(d.value)});
  });
  if(found.length!==1)throw Error(s+' '+p+': expected one declaration, saw '+found);
  return found[0];
}
// Measured camera CSS boxes [x,y,w,h], integer layout widths and outer
// edges; no fitted distance or angle supplied to the production calculation.
export const windows=[
  {width:1920,height:1080,canvas:[490,-93,940,1058],laid:450,top:101.109375,bottom:759.90625,horizon:436,d:937.246},
  {width:1512,height:860,canvas:[386,-74,740,843],laid:355,top:70.46875,bottom:595.0625,horizon:347.5,d:775.317},
  {width:1440,height:900,canvas:[367,-78,706,882],laid:338,top:73.640625,bottom:622.640625,horizon:363,d:809.819},
  {width:1440,height:840,canvas:[367,-73,706,823],laid:338,top:68.890625,bottom:581.28125,horizon:338.5,d:754.545},
  {width:1440,height:700,canvas:[367,-61,706,686],laid:338,top:60,bottom:487,horizon:282,d:621.303}
];
export function pose(w:typeof windows[number],side:'left'|'right',state='' as string){
  const s=selector+state,hand=side==='right'?selector.replace('[data-slab]','[data-slab="right"]'):selector;
  const transform=compact(declaration(s,'transform'));
  const match=/^perspective\(var\(--slab-lens\)\)rotateY\(calc\(var\(--slab-sign\)\*([\d.]+)deg\)\)$/.exec(transform);
  if(!match||declaration(s,'transform-origin')!=='var(--slab-pivot) var(--slab-hinge)')throw Error('Unrecognised pose: '+s+' '+transform);
  const yaw=Number(declaration(hand,'--slab-sign'))*Number(match[1]),angle=yaw*Math.PI/180;
  const pivot=declaration(hand,'--slab-pivot');
  const horizon=levelHorizon(w.canvas[1],w.canvas[3]);
  const d=slabLens(w.laid,w.top,w.bottom,horizon),c=Math.cos(angle),sine=Math.sin(angle);
  return {yaw,pivot,horizon,d,local:horizon-w.top,ratio:1/(1+w.laid*Math.abs(sine)/d),
    slopes:[w.top,w.bottom].map(y=>Math.atan((y-horizon)*Math.tan(angle)/d)*180/Math.PI),
    matrix:[c,0,-sine,sine/d,0,1,0,0,sine,0,c,-c/d,0,0,0,1]};
}
