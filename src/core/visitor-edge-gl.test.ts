import {existsSync} from 'node:fs';
import {chromium,type Browser} from 'playwright-core';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {visitorEdgeFragment} from './visitor-edge';

// The real resolve on a small, known coverage texture. No application, network, GPU timer or golden drawing.
// As on the capture tools, CARDIAC_CHROME can name another Chromium build. Hosts without one can run the CPU tests.
const executablePath=process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome';
describe.skipIf(!existsSync(executablePath))('visitor coverage shader on WebGL2',()=>{
  let browser:Browser;
  beforeAll(async()=>{browser=await chromium.launch({executablePath,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});});
  afterAll(async()=>{await browser?.close();});
  async function render(kind:'axis'|'diagonal'|'glass'|'corner'){
    const page=await browser.newPage();
    try{return await page.evaluate(({source,kind})=>{
      const n=24,canvas=document.createElement('canvas');canvas.width=canvas.height=n;
      const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false})!;
      function shader(type:number,body:string){
        const s=gl.createShader(type)!;gl.shaderSource(s,body);gl.compileShader(s);
        if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s)??'compile failed');return s;
      }
      const prog=gl.createProgram()!;
      gl.attachShader(prog,shader(gl.VERTEX_SHADER,'#version 300 es\nout vec2 vUv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}'));
      // Exercise the product shader verbatim apart from Three's wrappers and the unrelated display transfer.
      gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;out vec4 colour;\n'+source
        .replace(/#include <[^>]+>/g,'').replaceAll('texture2D','texture').replaceAll('varying','in').replaceAll('gl_FragColor','colour')));
      gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog)??'link failed');gl.useProgram(prog);
      const data=new Uint8Array(4*n*n);
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const a=kind==='glass'?(x>=12?128:0):(kind==='axis'?x>=12:kind==='corner'?x>=12&&y>=12:x>=y)?255:0;
        const j=(y*n+x)*4;data[j]=a;data[j+3]=a;
      }
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
      for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
      for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
      gl.uniform2f(gl.getUniformLocation(prog,'texel'),1/n,1/n);
      gl.uniform1f(gl.getUniformLocation(prog,'contourEnabled'),1);gl.drawArrays(gl.TRIANGLES,0,3);
      const pixels=new Uint8Array(data.length);gl.readPixels(0,0,n,n,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      const at=(x:number,y:number)=>Array.from(pixels.slice((y*n+x)*4,(y*n+x)*4+4));
      return {same:pixels.every((v,i)=>v===data[i]),inside:at(12,12),outside:at(11,12),solid:at(19,12)};
    },{source:visitorEdgeFragment,kind});}finally{await page.close();}
  }
  it('keeps an axis-aligned line and a translucent edge byte-identical',async()=>{
    expect((await render('axis')).same).toBe(true);expect((await render('glass')).same).toBe(true);
  });
  it('resolves both sides of a diagonal, transfers the tissue colour with its area, and preserves opaque red',async()=>{
    const r=await render('diagonal');expect(r.inside[3]).toBeCloseTo(223,0);expect(r.outside[3]).toBeCloseTo(32,0);
    for(const p of [r.inside,r.outside])expect(p).toEqual([p[3],0,0,p[3]]);
    expect(r.solid).toEqual([255,0,0,255]);
  });
  it('does not replace a nonseparable right-angle patch with a straight line',async()=>{
    const r=await render('corner');expect(r.inside).toEqual([255,0,0,255]);expect(r.outside).toEqual([0,0,0,0]);
  });
});
