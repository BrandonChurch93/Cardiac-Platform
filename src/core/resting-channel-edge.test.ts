import {expect,it} from 'vitest';
import {chromium} from 'playwright-core';
import {ANCHORS,withTerm} from './tissue-term';
import {toByte,toMm} from './tissue-fields';

const curves={patch:'smoothstep',scar:'smoothstep',channels:'smoothstep'} as const;
// Cross sections through three separate channels, sampled at cell centres.
// The first sample instead reads across the edge into the deep neighbour:
// interpolated depth is positive but its own cell is not a member.
const depth=[-.5,2.5,.5,1.5,.5,1.5,.5,1.5],field=[0,1,1,1,2,2,3,3];
const bytes=depth.flatMap((d,i)=>[0,1,2,3].map(f=>field[i]===f?toByte(d):0));
const frag=withTerm(ANCHORS.vertex,`out vec4 result;
  void main(){float x=floor(gl_FragCoord.x);vec3 hRest=vec3(x==0.?.49:x,0.,0.);
    vec4 fabric=vec4(.5),fascia=fabric,micro=fabric,vessel=vec4(0.),hC=vessel;
    float fat=.5*floor(gl_FragCoord.y),mid=.5;
    vec3 muscle=vec3(0.),lipid=muscle,totalEmissiveRadiance=muscle;
    ${ANCHORS.fragment}
    result=vec4(flesh+totalEmissiveRadiance,1.);}`,curves)!.fragmentShader;

it('confines the second inward ramp to the broad first member before the wave is composed',()=>{
  const fixed=frag.slice(frag.indexOf('vec3 tLit=tOf.gba*'),frag.indexOf('if(waveClock.y>0.)'));
  expect(fixed).toMatch(/if\(tLit\.x>0\.\)\{[^}]+smoothstep\(0\.,2\.8\*tissueEdge\.y,tDepth\.g\)/);
});

it.skipIf(process.env.WAVE_OPTICS_BROWSER!=='1')('reads a softer broad edge without breaking either finer channel, dim or selected',async()=>{
  const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',
    args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage();
    const samples=await page.evaluate(({frag,bytes})=>{
      const canvas=document.createElement('canvas');canvas.width=8;canvas.height=3;
      const gl=canvas.getContext('webgl2',{antialias:false})!;
      const program=gl.createProgram()!;
      const shader=(type:number,source:string)=>{
        const s=gl.createShader(type)!;gl.shaderSource(s,source);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)??'compile');
        gl.attachShader(program,s);
      };
      shader(gl.VERTEX_SHADER,`#version 300 es
        out float hPlace;void main(){hPlace=1.;gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}`);
      shader(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;precision highp int;\n#define varying in\n#define texture2D texture\n'+frag);
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)??'link');
      gl.useProgram(program);gl.disable(gl.DITHER);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,8,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(bytes));
      for(const param of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,param,gl.LINEAR);
      const u=(n:string)=>gl.getUniformLocation(program,n);
      gl.uniform1f(u('tissueOn'),1);gl.uniform1f(u('restingWeave'),1);
      gl.uniform2f(u('tissueSize'),8,1);gl.uniform4f(u('tissueChartU'),1,0,0,0);
      gl.uniform3f(u('tissueEdge'),1,1,1);gl.uniform3f(u('tissueAccent'),1,.5,0);
      return [0,1,2].map(selected=>{
        const weights=[.108,.108,.108];weights[selected]=.6;
        gl.uniform3fv(u('tissueChannels'),weights);gl.drawArrays(gl.TRIANGLES,0,3);
        const pixels=new Uint8Array(8*3*4);gl.readPixels(0,0,8,3,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
        if(gl.getError()!==gl.NO_ERROR)throw Error('channel readback');return Array.from(pixels);
      });
    },{frag,bytes});
    // Independent quantitative reference for the unchanged fine stained pigment
    // and emission, not a string or a screenshot of shader source.
    const thread=.63*.55+.37*.605,smooth=(d:number)=>{const a=Math.min(1,Math.max(0,d));return a*a*(3-2*a);};
    for(let pick=0;pick<3;pick++){
      const at=(x:number,y=0,c=0)=>samples[pick][4*(8*y+x)+c];
      for(let y=0;y<3;y++){
        expect(at(0,y)).toBe(0);
        for(let x=4;x<8;x++){
          const gain=pick+1===field[x] ? .6 : .108;
          const old=255*gain*smooth(toMm(toByte(depth[x])))*(.32+.79*thread)*(1-.5*y);
          for(const [c,token] of [1,.5,0].entries())expect(Math.abs(at(x,y,c)-old*token)).toBeLessThan(1.1);
        }
      }
      expect(at(2)).toBeGreaterThan(0);expect(at(2)).toBeLessThan(at(3));expect(at(3)).toBeLessThan(at(1));
      expect(at(1,1)).toBeGreaterThan(0);expect(at(1,2)).toBe(0);
    }
    // In the broad selected cell the shallow stain is below the old half-depth
    // response, while the interior retains the lighter band.
    expect(samples[0][8]).toBeLessThan(255*.6*.5*(.32+.79*thread)*.75);
  }finally{await browser.close();}
},30000);
