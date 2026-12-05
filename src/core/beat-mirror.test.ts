import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {Vector3} from 'three';
import config from '../../config/showcase.json';
import {beatGLSL,beatSignals,deformPoint} from '../world/heart/beat';

/** The readout's beatScale and outline use `deformPoint`, the code mirror of
 * the vertex shader's `heartDeform`. The two are separate texts in
 * src/world/heart/beat.ts; they do not share one source. This test does not
 * compare two typed lists of constants. It turns the shader's OWN text into
 * a function, statement by statement, and runs it beside the mirror.
 *
 * What it proves: the shader text and the mirror give the same point, in
 * double precision, for the uniform values below.
 * What it does not prove: what a GPU computes in single precision, or which
 * uniform values a material binds. The binding is checked as source text
 * only (the last test). A browser comparison with pixels covers the rest. */
function shaderOnCpu(source:string){
  const body=/vec3 heartDeform\(vec3 p\)\{([\s\S]*)\}\s*$/.exec(source)?.[1];
  if(!body)throw Error('heartDeform has changed shape; this test must be read again');
  const js=body.split(';').map(s=>s.trim()).filter(Boolean).map(statement=>{
    let m:RegExpExecArray|null;
    if((m=/^float (.+)$/.exec(statement)))return `const ${m[1]};`;
    if((m=/^vec2 (\w+)=mat2\((.+)\)\*vec2\((.+)\)\*(\w+)$/.exec(statement)))return `const ${m[1]}=scale(mul(mat2(${m[2]}),vec2(${m[3]})),${m[4]});`;
    if((m=/^return vec3\((.+)\)$/.exec(statement)))return `return [${m[1]}];`;
    throw Error('Unread shader statement: '+statement);
  }).join('\n');
  type V2={x:number;y:number};
  const lib={
    clamp:(x:number,a:number,b:number)=>Math.min(Math.max(x,a),b),
    smoothstep:(a:number,b:number,x:number)=>{const t=Math.min(Math.max((x-a)/(b-a),0),1);return t*t*(3-2*t);},
    mix:(a:number,b:number,t:number)=>a*(1-t)+b*t,sin:Math.sin,cos:Math.cos,
    // GLSL fills a matrix column by column.
    mat2:(a:number,b:number,c:number,d:number)=>[a,b,c,d],vec2:(x:number,y:number):V2=>({x,y}),
    mul:(m:number[],v:V2):V2=>({x:m[0]*v.x+m[2]*v.y,y:m[1]*v.x+m[3]*v.y}),scale:(v:V2,s:number):V2=>({x:v.x*s,y:v.y*s})};
  const run=new Function('p','heartSignal','heartMechanics','heartSideMm',...Object.keys(lib),js);
  return (p:Vector3,signal:{x:number;y:number},mechanics:{x:number;y:number;z:number;w:number},side:number)=>
    run(p,signal,mechanics,side,...Object.values(lib)) as [number,number,number];
}

const c=config.heart.beat,rad=Math.PI/180;
// Written as src/world/heart/tissue.ts binds them; the last test holds that file to these words.
const mechanics={x:c.tipTurnDeg*rad,y:c.baseTurnDeg*rad,z:c.longAxisShortening,w:c.ringToTipMm.septum},side=c.ringToTipMm.sideWall;

describe('the beat formula the readout recomputes with',()=>{
  const shader=shaderOnCpu(beatGLSL);
  it('gives the point the vertex shader text gives, over the heart and the whole cycle',()=>{
    let worst=0,count=0;
    for(let x=-60;x<=60;x+=15)for(let y=-70;y<=60;y+=6.5)for(let z=-50;z<=50;z+=25)for(let phase=0;phase<1;phase+=1/24){
      const p=new Vector3(x,y,z),signal=beatSignals(phase*60/c.restBpm,c);
      const mirror=deformPoint(p,c,signal),gl=shader(p,{x:signal.vent,y:signal.atrial},mechanics,side);
      worst=Math.max(worst,Math.abs(mirror.x-gl[0]),Math.abs(mirror.y-gl[1]),Math.abs(mirror.z-gl[2]));count++;
    }
    expect(count).toBeGreaterThan(20000);
    // The shader writes pi to nine places; nothing else differs. 1e-6 mm is far under a pixel.
    expect(worst).toBeLessThan(1e-6);
  });
  it('is not a check that passes on a still heart',()=>{
    const p=new Vector3(20,-40,10),at=(phase:number)=>beatSignals(phase*60/c.restBpm,c);
    const moved=deformPoint(p,c,at(.25));
    expect(moved.distanceTo(p)).toBeGreaterThan(1);
    const wrong=shader(p,{x:at(.25).vent,y:at(.25).atrial},{...mechanics,z:mechanics.z*1.1},side);
    expect(Math.abs(wrong[1]-moved.y)).toBeGreaterThan(1e-3);
  });
  it('is bound in the tissue material from the same config values',()=>{
    const tissue=readFileSync(new URL('../world/heart/tissue.ts',import.meta.url),'utf8');
    expect(tissue).toContain('s.uniforms.heartMechanics={value:new T.Vector4(c.tipTurnDeg*Math.PI/180,c.baseTurnDeg*Math.PI/180,c.longAxisShortening,c.ringToTipMm.septum)};');
    expect(tissue).toContain('s.uniforms.heartSideMm={value:c.ringToTipMm.sideWall};');
  });
});
