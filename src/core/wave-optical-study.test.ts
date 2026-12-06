import {expect,it} from 'vitest';
import * as T from 'three';
import {chromium} from 'playwright-core';
import config from '../../config/showcase.json';
import {collectEmitters,opticalStudy} from './wave-optical-study';
import {ANCHORS,withTerm} from './tissue-term';
import {accentOf} from './tissue-layers';

// A deliberately nonuniform packed field, with material boundaries and absent cells.
// Neither the interpolation oracle nor the bytes below use the production unpacker.
const W=80,H=64,tick=.001,R=3;
function field(offset=0){
  const raw=new Uint8Array(4*W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const ticks=offset+66000+Math.round(701*x+3*y*y+1700*Math.sin(x*.33+y*.19));
    const i=4*(x+y*W);raw.set([ticks%256,Math.floor(ticks/256)%256,Math.floor(ticks/65536),
      (x+3*y)%19===0?0:x<24?1:2+(x+y)%3],i);
  }return raw;
}

it('every actual emitter takes its time from its own connected same-kind arrival neighbourhood',()=>{
  const a=field(),shifted=field(131071),es=collectEmitters(a,W,H,tick),other=collectEmitters(shifted,W,H,tick);
  const sample=(x:number,y:number)=>{const i=4*(x+y*W);
    return x<0||x>=W||y<0||y>=H?{tag:0,t:0}:{tag:a[i+3],t:tick*(a[i]+a[i+1]*256+a[i+2]*65536)};};
  expect(es.length).toBeGreaterThan(500);expect(other.length).toBe(es.length);
  let worst=0,shiftError=0;
  for(const [i,e] of es.entries()){
    const x=(e.x+.5)/R-.5,y=(e.y+.5)/R-.5,u=Math.round(x),v=Math.round(y),own=sample(u,v);
    expect(own.tag).toBeGreaterThan(0);
    const fx=Math.abs(x-u),fy=Math.abs(y-v),s=u+Math.sign(x-u),t=v+Math.sign(y-v);
    const ax=sample(s,v),ay=sample(u,t),diag=sample(s,t);
    const vx=ax.tag===own.tag?ax.t:own.t,vy=ay.tag===own.tag?ay.t:own.t;
    const vd=diag.tag===own.tag&&(ax.tag===own.tag||ay.tag===own.tag)?diag.t:(vx+vy)/2;
    const expected=(1-fx)*(1-fy)*own.t+fx*(1-fy)*vx+(1-fx)*fy*vy+fx*fy*vd;
    worst=Math.max(worst,Math.abs(expected-e.t));
    shiftError=Math.max(shiftError,Math.abs(other[i].t-e.t-131071*tick));
  }
  expect(worst).toBeLessThan(1e-8);expect(shiftError).toBeLessThan(1e-8);
});

it('drawing the same ms after scrambling the playhead reproduces every byte in both planes',()=>{
  const st=opticalStudy(T,field(),W,H,tick,new Uint8Array(W*H*4));
  const draw=(ms:number)=>{st.draw(ms);return (st.map.image.data as Uint8Array).slice();};
  try{
    const at=draw(145),other=draw(211);
    expect(at.some((v,i)=>i%2===0&&v>0)).toBe(true);
    expect(at.some((v,i)=>i%2===1&&v>0)).toBe(true);
    expect(Buffer.compare(at,other)).not.toBe(0);
    for(const t of [0,400,83,145,145])other.set(draw(t));
    expect(Buffer.compare(other,at)).toBe(0);
  }finally{st.dispose();}
});

// Explicit GPU run, separate from the parallel unit suite, as in the repository's
// ANCHOR_SITES_BROWSER witnesses. No mock of waveAt, the optical gate or the tint:
// compile the actual material injection, with only the surrounding wall held flat.
it.skipIf(process.env.WAVE_OPTICS_BROWSER!=='1')('displays zero unpowered core and carries a changed look accent into the core, scattered emission and tissue stain',async()=>{
  const token=config.look.accents.rhythm,keep=token.color;
  const colors=['#ff0000','#0000ff'].map(hex=>{try{token.color=hex;return accentOf('FI-4');}finally{token.color=keep;}});
  const fragment=withTerm(ANCHORS.vertex,`out vec4 result;
    void main(){vec3 hRest=vec3(gl_FragCoord.x-.5,0.,0.);
    vec4 fabric=vec4(.6),fascia=fabric,micro=fabric,vessel=vec4(0.),hC=vessel;
    float fat=0.,mid=.6;vec3 muscle=vec3(0.),lipid=muscle,totalEmissiveRadiance=muscle;
    ${ANCHORS.fragment}
    vec3 outLight=gl_FragCoord.y<1.?totalEmissiveRadiance:flesh;
    result=vec4(outLight/(1.+outLight),1.);}`,{patch:'smoothstep',scar:'smoothstep',channels:'smoothstep'})!.fragmentShader;
  const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',
    args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),out=await page.evaluate(({fragment,colors})=>{
      const cv=document.createElement('canvas');cv.width=4;cv.height=2;
      const gl=cv.getContext('webgl2',{antialias:false});if(!gl)throw Error('WebGL2 required');
      const program=gl.createProgram()!;
      function attach(type:number,text:string){const s=gl!.createShader(type)!;gl!.shaderSource(s,text);gl!.compileShader(s);
        if(!gl!.getShaderParameter(s,gl!.COMPILE_STATUS))throw Error(gl!.getShaderInfoLog(s)??'compile');gl!.attachShader(program,s);}
      attach(gl.VERTEX_SHADER,'#version 300 es\nout float hPlace;void main(){hPlace=1.;gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}');
      attach(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;precision highp int;\n#define varying in\n#define texture2D texture\n'+fragment);
      gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)??'link');gl.useProgram(program);
      const loc=(s:string)=>gl.getUniformLocation(program,s);
      function texture(slot:number,name:string,data:number[]){gl!.activeTexture(gl!.TEXTURE0+slot);gl!.bindTexture(gl!.TEXTURE_2D,gl!.createTexture());
        gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_MIN_FILTER,gl!.NEAREST);gl!.texParameteri(gl!.TEXTURE_2D,gl!.TEXTURE_MAG_FILTER,gl!.NEAREST);
        gl!.texImage2D(gl!.TEXTURE_2D,0,gl!.RGBA,4,1,0,gl!.RGBA,gl!.UNSIGNED_BYTE,new Uint8Array(data));gl!.uniform1i(loc(name),slot);}
      texture(0,'tissueMap',Array(16).fill(0));
      // At 500 ms: absent, before arrival (650), cooled (100), peak (452).
      texture(1,'waveArrival',[0,0,0,0,138,2,0,1,100,0,0,1,196,1,0,1]);
      gl.uniform2f(loc('tissueSize'),4,1);gl.uniform4f(loc('tissueChartU'),1,0,0,0);
      gl.uniform1f(loc('tissueOn'),1);gl.uniform3f(loc('tissueEdge'),1,1,1);
      gl.uniform2f(loc('waveClock'),500,1);gl.uniform4f(loc('waveEnvelope'),48,112,.78,.22);
      return colors.map(rgb=>[true,false].map(core=>{
        texture(2,'waveOptics',Array.from({length:4},()=>core?[255,0,0,255]:[0,255,0,255]).flat());
        gl!.uniform3fv(loc('tissueAccent'),rgb);gl!.drawArrays(gl!.TRIANGLES,0,3);
        const out=new Uint8Array(32);gl!.readPixels(0,0,4,2,gl!.RGBA,gl!.UNSIGNED_BYTE,out);
        if(gl!.getError()!==gl!.NO_ERROR)throw Error('GL readback');return [...out];}));
    },{fragment,colors});
    for(const [j,[core,halo]] of out.entries()){
      for(const i of [0,4,8])expect(core.slice(i,i+3)).toEqual([0,0,0]);
      for(const [pixels,i] of [[core,12],[halo,12],[halo,28]] as const){
        const on=j===0?0:2,off=j===0?2:0;expect(pixels[i+on]).toBeGreaterThan(8);
        expect(pixels[i+off]).toBe(0);expect(pixels[i+1]).toBe(0);
      }
    }
  }finally{await browser.close();}
},30000);
