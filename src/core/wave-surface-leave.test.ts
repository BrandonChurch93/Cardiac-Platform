import {expect,it} from 'vitest';
import {chromium} from 'playwright-core';
import {ANCHORS,termUniforms,withTerm} from './tissue-term';

it('keeps an untouched wave fully shown',()=>{
  expect(termUniforms().waveSurfaceLeave.value).toBe(0);
});

it.skipIf(process.env.WAVE_OPTICS_BROWSER!=='1')('takes only Wave pigment and emission away, preserving the fixed wall at full leave',async()=>{
  const frag=withTerm(ANCHORS.vertex,`out vec4 outPixel;
    void main(){vec3 hRest=vec3(gl_FragCoord.x-.5,0.,0.);
    vec4 fabric=vec4(.55),fascia=fabric,micro=fabric,vessel=vec4(0.),hC=vessel;
    float mid=.5,fat=.2;vec3 muscle=vec3(.16,.09,.07),lipid=vec3(.3),totalEmissiveRadiance=vec3(.03);
    ${ANCHORS.fragment}
    outPixel=vec4(.4*(gl_FragCoord.y<1.?totalEmissiveRadiance:flesh),1.);}`,
    {patch:'smoothstep',scar:'smoothstep',channels:'smoothstep'})!.fragmentShader;
  const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',
    args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage();
    const out=await page.evaluate(frag=>{
      const cv=document.createElement('canvas');cv.width=3;cv.height=2;
      const gl=cv.getContext('webgl2',{antialias:false,premultipliedAlpha:false})!;
      const program=gl.createProgram()!;
      const compile=(type:number,src:string)=>{const s=gl.createShader(type)!;gl.shaderSource(s,src);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)??'compile');gl.attachShader(program,s);};
      compile(gl.VERTEX_SHADER,'#version 300 es\nout float hPlace;void main(){hPlace=1.;gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);}');
      compile(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;precision highp int;\n#define varying in\n#define texture2D texture\n'+frag);
      gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)??'link');
      gl.useProgram(program);gl.disable(gl.DITHER);const u=(s:string)=>gl.getUniformLocation(program,s);
      const texture=(slot:number,name:string,bytes:number[])=>{gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
        for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,3,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(bytes));gl.uniform1i(u(name),slot);};
      texture(0,'tissueMap',[0,200,0,0, 0,200,0,0, 0,200,0,0]);
      texture(1,'waveArrival',[196,1,0,1, 196,1,0,1, 196,1,0,1]);
      texture(2,'waveOptics',[80,0,0,255, 0,95,0,255, 70,80,0,255]); // core, shoulder, both
      gl.uniform2f(u('tissueSize'),3,1);gl.uniform4f(u('tissueChartU'),1,0,0,0);
      gl.uniform1f(u('tissueOn'),1);gl.uniform1f(u('restingWeave'),1);gl.uniform3f(u('tissueEdge'),1,1,1);
      gl.uniform3f(u('tissueChannels'),.6,.108,.108);gl.uniform3f(u('tissueAccent'),.42,.27,.12);
      gl.uniform4f(u('waveEnvelope'),48,112,.78,.22);
      const read=(leave:number|null,tick=1)=>{
        if(leave!==null)gl.uniform1f(u('waveSurfaceLeave'),leave);
        gl.uniform2f(u('waveClock'),500,tick);gl.drawArrays(gl.TRIANGLES,0,3);
        const a=new Uint8Array(24);gl.readPixels(0,0,3,2,gl.RGBA,gl.UNSIGNED_BYTE,a);
        if(gl.getError()!==gl.NO_ERROR)throw Error('surface-leave readback');return [...a];};
      return {unset:read(null),shown:read(0),half:read(.5),left:read(1),off:read(0,0)};
    },frag);
    // Measured on 1ebbc46 before the uniform existed, same WebGL witness:
    // emission row first, pigment row second. The resting band is nonzero.
    const before=[98,41,12,255,189,40,6,255,238,64,12,255,40,27,18,255,106,39,18,255,95,37,18,255];
    const fixed=[9,7,5,255,9,7,5,255,9,7,5,255,40,27,18,255,40,27,18,255,40,27,18,255];
    expect(out.unset).toEqual(before);expect(out.shown).toEqual(before);
    expect(out.left).toEqual(fixed);expect(out.left).toEqual(out.off);
    for(let i=0;i<before.length;i++)expect(Math.abs(out.half[i]-(before[i]+fixed[i])/2)).toBeLessThanOrEqual(1);
  }finally{await browser.close();}
},30000);
