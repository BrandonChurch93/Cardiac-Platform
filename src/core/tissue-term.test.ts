import {describe,expect,it} from 'vitest';
import * as T from 'three';
import config from '../../config/showcase.json';
import {tissue} from '../world/heart/tissue';
import {inspectWall,caseId} from '../engine/index.mjs';
import {ANCHORS,PLACE_ATTRIBUTE,TERM_KEY,carryTerm,chartUniform,linearColor,termAt,termUniforms,withTerm} from './tissue-term';
import {tissueMap,type Wall} from './tissue-map';
import {chartFrame,chartPlace} from './tissue-chart';

/** The heart's real muscle material, made as the heart makes it, and its program as three hands it over to be finished. */
function real(){
  const volume=new T.Data3DTexture(new Uint8Array(8),2,2,2),fields={membrane:new T.Texture(),vascular:new T.Texture()};
  const material=tissue(T,'muscle',volume,fields,new T.Vector2(),config.heart.beat as never,true);
  const shader=()=>({uniforms:{} as Record<string,unknown>,vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader});
  return {material,shader};
}
const count=(text:string,part:string)=>text.split(part).length-1;
const edges={channelMm:config.look.layers.channels.edgeMm,patchFadeMm:config.look.layers.patchFadeMm},radius=config.look.layers.scar.edgeMm;

describe('the term in the tissue\'s own program',()=>{
  it('ANCHOR: the heart\'s real program holds each line the term hangs on exactly once',()=>{
    const {material,shader}=real(),plain=shader();material.onBeforeCompile(plain as never,undefined as never);
    expect(count(plain.vertexShader,ANCHORS.vertex)).toBe(1);expect(count(plain.fragmentShader,ANCHORS.fragment)).toBe(1);
    // What the term reads is in the heart's program before it: the rest place, the fat, the muscle's colour, the light it adds to.
    const before=plain.fragmentShader.slice(0,plain.fragmentShader.indexOf(ANCHORS.fragment));
    for(const name of ['varying vec3 hRest','float fat=','vec3 muscle=','vec3 totalEmissiveRadiance'])expect(count(before,name),name).toBeGreaterThanOrEqual(1);
    // And no name of the term is already taken there.
    for(const name of ['tissueOn','tissueMap','tissueSize','tissueChartU','tissueChartV','tissueScar','tissueEdge','tissueAccent','tissueChannels','hPlace','tPlace','tCell','tOf','tDepth','tPatch','tLit',PLACE_ATTRIBUTE])
      expect(count(plain.vertexShader+plain.fragmentShader,name),name).toBe(0);
  });
  it('is carried from the making: the heart\'s own program first, whole, then the term, once',()=>{
    const {material,shader}=real(),plain=shader();material.onBeforeCompile(plain as never,undefined as never);
    const keyBefore=material.customProgramCacheKey(),uniforms=termUniforms(),state=carryTerm(material as never,uniforms),with_=shader();
    expect(state.carried()).toBe(null);material.onBeforeCompile(with_ as never,undefined as never);expect(state.carried()).toBe(true);
    expect(material.customProgramCacheKey()).toBe(keyBefore+TERM_KEY);
    // Taking the term's own text out gives back the heart's program, to the letter.
    const again=withTerm(plain.vertexShader,plain.fragmentShader)!;
    expect(with_.vertexShader).toBe(again.vertexShader);expect(with_.fragmentShader).toBe(again.fragmentShader);
    expect(with_.vertexShader.replace(`attribute float ${PLACE_ATTRIBUTE};varying float hPlace;\n`,'').replace(`hPlace=${PLACE_ATTRIBUTE};`,'')).toBe(plain.vertexShader);
    const start=with_.fragmentShader.indexOf('// The layers in the tissue'),end=with_.fragmentShader.indexOf(ANCHORS.fragment);
    expect(with_.fragmentShader.slice(0,start).trimEnd().endsWith(plain.fragmentShader.slice(0,plain.fragmentShader.indexOf(ANCHORS.fragment)).trimEnd())).toBe(true);
    expect(with_.fragmentShader.slice(end)).toBe(plain.fragmentShader.slice(plain.fragmentShader.indexOf(ANCHORS.fragment)));
    // The whole term stands inside one test of "is any layer shown".
    const term=with_.fragmentShader.slice(start,end);expect(count(term,'if(tissueOn>0.&&hPlace>0.){')).toBe(1);
    expect(term.trim().endsWith('}')).toBe(true);expect(count(term,'{')).toBe(count(term,'}'));
    // The program reads the very holders it was given: a changed value is in the next picture.
    for(const [name,holder] of Object.entries(uniforms))expect(with_.uniforms[name],name).toBe(holder);
    for(const name of Object.keys(plain.uniforms))expect(with_.uniforms[name],name).toBeDefined();
  });
  it('leaves the heart\'s program as it was made when a line it hangs on is missing or stands twice',()=>{
    expect(withTerm('void main(){}','void main(){}')).toBe(null);
    expect(withTerm(ANCHORS.vertex+ANCHORS.vertex,ANCHORS.fragment)).toBe(null);expect(withTerm(ANCHORS.vertex,ANCHORS.fragment+ANCHORS.fragment)).toBe(null);
    const material={onBeforeCompile(s:{vertexShader:string}){s.vertexShader='made';},customProgramCacheKey:()=>'k'},shader={uniforms:{},vertexShader:'',fragmentShader:'f'};
    const state=carryTerm(material as never,termUniforms());material.onBeforeCompile(shader as never);
    expect(state.carried()).toBe(false);expect(shader).toEqual({uniforms:{},vertexShader:'made',fragmentShader:'f'});
  });
  it('the chart\'s frame as the program takes it gives the chart\'s own place',()=>{
    const frame=chartFrame(),{u,v}=chartUniform(frame);
    for(const rest of [[0,0,0],[12.5,-40,33],[-20,8,61.25]] as const){
      const place=chartPlace(frame,rest);
      expect(rest[0]*u[0]+rest[1]*u[1]+rest[2]*u[2]+u[3]).toBeCloseTo(place[0],9);expect(rest[0]*v[0]+rest[1]*v[1]+rest[2]*v[2]+v[3]).toBeCloseTo(place[1],9);
    }
  });
  it('reads a colour as the program counts it',()=>{
    expect(linearColor('#000000')).toEqual([0,0,0]);expect(linearColor('#ffffff')).toEqual([1,1,1]);
    const c=new T.Color('#d8c2ad'),mine=linearColor('#d8c2ad');[c.r,c.g,c.b].forEach((x,i)=>expect(mine[i]).toBeCloseTo(x,6));
    expect(()=>linearColor('pale')).toThrow();
  });
});

describe('what the term adds, on the engine\'s wall',()=>{
  const wall=inspectWall(caseId) as unknown as Wall,[nx,ny,nz]=wall.dimensions,outer=(nz-1)*nx*ny;
  // A base for the tests: every dead cell (the engine's byte 0). The product's base is data that comes from elsewhere.
  const base=Uint8Array.from({length:nx*ny},(_,i)=>wall.tissue[outer+i]===0?1:0),map=tissueMap(wall,base,radius);
  const deep=99,STEPS=4;
  it('lights a channel only in its own cells, and the scar is never more than the share rule gives between its four cells',()=>{
    const wrong:string[]=[];let lit=0;
    for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
      const channel=wall.channel[outer+v*nx+u];
      // Every part of the cell, to its very edge: a cell reaches half a cell each way.
      for(let a=0;a<=STEPS;a++)for(let b=0;b<=STEPS;b++){
        const place:[number,number]=[u-.5+a/STEPS*.999,v-.5+b/STEPS*.999],t=termAt(map,place,deep,edges),at=`${place[0]},${place[1]}`;
        if(t.channels.some((c,k)=>c!==0&&channel!==k+1))wrong.push('a channel outside its cells '+at);
        if(t.channels.some(c=>c>0))lit++;
        if(!(t.scar>=0&&t.scar<=1&&t.channels.every(c=>c>=0&&c<=1)))wrong.push('out of range '+at);
        const x0=Math.floor(place[0]),y0=Math.floor(place[1]),near=[[x0,y0],[x0+1,y0],[x0,y0+1],[x0+1,y0+1]].map(([x,y])=>map.share(Math.min(nx-1,Math.max(0,x)),Math.min(ny-1,Math.max(0,y))));
        if(t.scar>Math.max(...near)+1e-12||t.scar<Math.min(...near)-1e-12)wrong.push('scar outside its four cells '+at);
      }
    }
    expect(wrong).toEqual([]);expect(lit).toBeGreaterThan(0);
  });
  it('at a cell\'s middle the scar is the map\'s share for that cell, and every channel cell is lit',()=>{
    const wrong:string[]=[];let channels=0,scar=0;
    for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
      const channel=wall.channel[outer+v*nx+u],t=termAt(map,[u,v],deep,edges);
      if(Math.abs(t.scar-map.share(u,v))>1e-12)wrong.push(`scar ${u},${v}`);if(t.scar>0)scar++;
      if(channel){channels++;if(!(t.channels[channel-1]>0))wrong.push(`channel ${u},${v}`);}
    }
    expect(wrong).toEqual([]);expect(channels).toBeGreaterThan(0);expect(scar).toBeGreaterThan(0);
  });
  it('a channel rises from nothing at its own edge',()=>{
    let found=false;
    for(let v=1;v<ny-1&&!found;v++)for(let u=1;u<nx-1&&!found;u++){
      const k=wall.channel[outer+v*nx+u];
      if(!k||wall.channel[outer+(v-1)*nx+u]===k||wall.channel[outer+(v+1)*nx+u]!==k||wall.channel[outer+v*nx+u-1]!==k||wall.channel[outer+v*nx+u+1]!==k)continue;
      found=true;let last=Infinity;
      // From the middle of a cell on the channel's upper edge toward that edge: less and less, next to nothing at the edge, nothing past it.
      for(let y=v;y>=v-.499;y-=.05){const c=termAt(map,[u,y],deep,edges).channels[k-1];expect(c).toBeLessThanOrEqual(last+1e-12);last=c;}
      expect(termAt(map,[u,v-.499],deep,edges).channels[k-1]).toBeLessThan(.05);expect(termAt(map,[u,v-.501],deep,edges).channels[k-1]).toBe(0);
    }
    expect(found).toBe(true);
  });
  it('gives nothing where the registration gives no place, and fades in from the patch\'s rim',()=>{
    let u=0,v=0;for(let i=0;i<nx*ny;i++)if(map.share(i%nx,Math.floor(i/nx))===1){u=i%nx;v=Math.floor(i/nx);break;}
    expect(map.share(u,v)).toBe(1);
    expect(termAt(map,[u,v],0,edges).scar).toBe(0);expect(termAt(map,[u,v],-1,edges).scar).toBe(0);
    expect(termAt(map,[u,v],edges.patchFadeMm,edges).scar).toBe(1);
    expect(termAt(map,[u,v],edges.patchFadeMm/2,edges).scar).toBeCloseTo(.5,6);
    expect(termAt(map,[-1,5],deep,edges)).toEqual({scar:0,channels:[0,0,0]});expect(termAt(map,[nx,5],deep,edges)).toEqual({scar:0,channels:[0,0,0]});
  });
});
