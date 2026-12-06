import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {chromium} from 'playwright-core';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {opticalStudy} from './wave-optical-study';
import {caseId} from '../engine/index.mjs';
import {caseMap} from './tissue-wall';
import {ANCHORS,withTerm} from './tissue-term';
import type {WaveAnswer} from './wave-arrival.worker';

it('gives every bilinearly reachable shoulder texel only to arrived, valid cells on the actual outer wall',async()=>{
  let answer!:WaveAnswer;
  const worker={postMessage:(v:WaveAnswer)=>{answer=v;},onmessage:null as null|((e:{data:{caseId:string}})=>void)};
  vi.stubGlobal('self',worker);
  try{await import('./wave-arrival.worker');worker.onmessage!({data:{caseId}});}finally{vi.unstubAllGlobals();}
  const {width:w,height:h,data,tickMs}=answer;
  const study=opticalStudy(T,data,w,h,tickMs,caseMap(caseId)!.data),image=study.map.image;
  try{
    const rx=image.width/w,ry=image.height/h,bytes=image.data as Uint8Array;
    expect(study.map.magFilter).toBe(T.LinearFilter);expect(study.map.minFilter).toBe(T.LinearFilter);
    for(const ms of [0,1000/15,100,200,212]){
      study.draw(ms);let lit=0,shoulderOnly=0,invalid=0,early=0;
      for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++){
        const k=2*(x+y*image.width);if(!bytes[k+1])continue;
        lit++;if(!bytes[k])shoulderOnly++;
        // A nonzero texel influences the open unit square either side of its
        // centre. Enumerate ALL model cells with any overlap, not just its owner.
        for(let v=Math.floor((y-.5)/ry);v<=Math.floor((y+1.5)/ry);v++){
          for(let u=Math.floor((x-.5)/rx);u<=Math.floor((x+1.5)/rx);u++){
            const i=4*(u+v*w);
            if(u<0||u>=w||v<0||v>=h||!data[i+3])invalid++;
            else if(tickMs*(data[i]+256*data[i+1]+65536*data[i+2])>=ms)early++;
          }
        }
      }
      expect({invalid,early}).toEqual({invalid:0,early:0});
      if(ms===0)expect(lit).toBe(0);else expect(shoulderOnly).toBeGreaterThan(0);
    }
  }finally{study.dispose();}
});

it.skipIf(process.env.WAVE_OPTICS_BROWSER!=='1')('rejects forced shoulder emission and stain before own arrival, even beside an earlier cell',async()=>{
  // Use an intentionally saturated optical texture so the final shader guard
  // has to do the work. The core is disabled to isolate both shoulder outputs.
  const frag=withTerm(ANCHORS.vertex,`out vec4 result;
    void main(){vec3 hRest=vec3(gl_FragCoord.x-.99,0.,0.);
    vec4 fabric=vec4(.6),fascia=fabric,micro=fabric,vessel=vec4(0.),hC=vessel;
    float fat=0.,mid=.6;vec3 muscle=vec3(0.),lipid=muscle,totalEmissiveRadiance=muscle;
    ${ANCHORS.fragment}
    vec3 outLight=gl_FragCoord.y<1.?totalEmissiveRadiance:flesh;
    result=vec4(outLight/(1.+outLight),1.);}`,{patch:'smoothstep',scar:'smoothstep',channels:'smoothstep'})!.fragmentShader;
  const browser=await chromium.launch({executablePath:process.env.CARDIAC_CHROME??'/opt/pplx-chromium/chrome',
    args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage(),dist=dirname(createRequire(import.meta.url).resolve('three'));
    await page.route('http://wave.test/**',r=>{const f=new URL(r.request().url()).pathname;
      return f==='/'?r.fulfill({contentType:'text/html',body:'<!doctype html><script type="module">import * as T from "/three.module.js";window.testT=T;</script>'}):
        ['/three.module.js','/three.core.js'].includes(f)?r.fulfill({contentType:'text/javascript',path:join(dist,f.slice(1))}):r.abort();});
    await page.goto('http://wave.test/');
    const result=await page.evaluate(frag=>{
      const T=(window as Window & {testT:typeof import('three')}).testT;
      const render=new T.WebGLRenderer(),target=new T.WebGLRenderTarget(4,2);
      const tex=(bytes:number[])=>{const t=new T.DataTexture(new Uint8Array(bytes),4,1);t.needsUpdate=true;return t;};
      const input={tissueOn:1,tissueMap:tex(Array(16).fill(0)),tissueSize:[4,1],tissueChartU:[1,0,0,0],tissueChartV:[0,0,0,0],
        tissueEdge:[1,1,1],tissueAccent:[1,1,1],waveClock:[500,1],waveEnvelope:[48,112,.78,.22],
        // At 500 ms: absent, arrived at 400, later neighbour (520), exact arrival.
        waveArrival:tex([0,0,0,0,144,1,0,1,8,2,0,1,244,1,0,1]),
        waveOptics:tex(Array.from({length:4},()=>[0,255,0,255]).flat())};
      const m=new T.RawShaderMaterial({glslVersion:T.GLSL3,uniforms:Object.fromEntries(Object.entries(input).map(([k,value])=>[k,{value}])),
        vertexShader:'precision highp float;in vec3 position;out float hPlace;void main(){hPlace=1.;gl_Position=vec4(position,1.);}',
        fragmentShader:'precision highp float;precision highp int;\n#define varying in\n#define texture2D texture\n'+frag});
      const scene=new T.Scene();scene.add(new T.Mesh(new T.PlaneGeometry(2,2),m));
      render.setRenderTarget(target);render.render(scene,new T.Camera());
      const pixels=new Uint8Array(32);render.readRenderTargetPixels(target,0,0,4,2,pixels);render.dispose();return [...pixels];
    },frag);
    for(const row of [0,16]){
      for(const col of [0,2,3])expect(result.slice(row+4*col,row+4*col+3)).toEqual([0,0,0]);
      expect(result[row+4]).toBeGreaterThan(8);
    }
  }finally{await browser.close();}
},30000);
