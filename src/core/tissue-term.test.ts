import {describe,expect,it} from 'vitest';
import * as T from 'three';
import config from '../../config/showcase.json';
import {tissue} from '../world/heart/tissue';
import {inspectWall,caseId} from '../engine/index.mjs';
import {ANCHORS,CHANNEL_EDGE_PROGRAM,PATCH_PROGRAM,PLACE_ATTRIBUTE,SCAR_EDGE_PROGRAM,TERM_KEY,carryTerm,chartUniform,linearColor,termAt,termUniforms,withTerm} from './tissue-term';
import {FIELDS,tissueMap,toMm,type Wall} from './tissue-map';
import {chartFrame,chartPlace} from './tissue-chart';

/** The heart's real muscle material, made as the heart makes it, and its program as three hands it over to be finished. */
function real(){
  const volume=new T.Data3DTexture(new Uint8Array(8),2,2,2),fields={membrane:new T.Texture(),vascular:new T.Texture()};
  const material=tissue(T,'muscle',volume,fields,new T.Vector2(),config.heart.beat as never,true);
  const shader=()=>({uniforms:{} as Record<string,unknown>,vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader});
  return {material,shader};
}
const count=(text:string,part:string)=>text.split(part).length-1;
const LOOK=config.look.layers;
const edges={scarMm:LOOK.scar.edgeMm,scarCurve:LOOK.scar.edgeCurve,channelMm:LOOK.channels.edgeMm,channelCurve:LOOK.channels.edgeCurve,patchFadeMm:LOOK.patchFadeMm,patchFadeCurve:LOOK.patchFadeCurve};
/** The three curves config names, as the term takes them; and all three by one name. */
const curves={patch:LOOK.patchFadeCurve,scar:LOOK.scar.edgeCurve,channels:LOOK.channels.edgeCurve};
const all=(name:unknown)=>({patch:name,scar:name,channels:name});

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
    const keyBefore=material.customProgramCacheKey(),uniforms=termUniforms(),state=carryTerm(material as never,uniforms,curves),with_=shader();
    expect(state.carried()).toBe(null);material.onBeforeCompile(with_ as never,undefined as never);expect(state.carried()).toBe(true);
    expect(material.customProgramCacheKey()).toBe(keyBefore+TERM_KEY+[curves.patch,curves.scar,curves.channels].join('/'));
    // Taking the term's own text out gives back the heart's program, to the letter.
    const again=withTerm(plain.vertexShader,plain.fragmentShader,curves)!;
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
    expect(withTerm('void main(){}','void main(){}',all('linear'))).toBe(null);
    expect(withTerm(ANCHORS.vertex+ANCHORS.vertex,ANCHORS.fragment,all('linear'))).toBe(null);expect(withTerm(ANCHORS.vertex,ANCHORS.fragment+ANCHORS.fragment,all('linear'))).toBe(null);
    const material={onBeforeCompile(s:{vertexShader:string}){s.vertexShader='made';},customProgramCacheKey:()=>'k'},shader={uniforms:{},vertexShader:'',fragmentShader:'f'};
    const state=carryTerm(material as never,termUniforms(),all('linear'));material.onBeforeCompile(shader as never);
    expect(state.carried()).toBe(false);expect(shader).toEqual({uniforms:{},vertexShader:'made',fragmentShader:'f'});
  });
  it('the patch\'s fade in the program is the curve that is named, and that one alone; a name that is not known leaves the heart\'s program as it was made',()=>{
    const smooth=withTerm(ANCHORS.vertex,ANCHORS.fragment,all('smoothstep'))!,straight=withTerm(ANCHORS.vertex,ANCHORS.fragment,{...all('smoothstep'),patch:'linear'})!;
    expect(PATCH_PROGRAM.smoothstep).not.toBe(PATCH_PROGRAM.linear);
    expect(count(smooth.fragmentShader,'float tPatch='+PATCH_PROGRAM.smoothstep+';')).toBe(1);expect(count(smooth.fragmentShader,PATCH_PROGRAM.linear)).toBe(0);
    expect(count(straight.fragmentShader,'float tPatch='+PATCH_PROGRAM.linear+';')).toBe(1);expect(count(straight.fragmentShader,PATCH_PROGRAM.smoothstep)).toBe(0);
    // The two programs differ in that one line and nowhere else, and each has a key of its own.
    expect(straight.fragmentShader.replace(PATCH_PROGRAM.linear,PATCH_PROGRAM.smoothstep)).toBe(smooth.fragmentShader);expect(straight.vertexShader).toBe(smooth.vertexShader);
    for(const name of ['cubic','',undefined,null,'toString']){
      expect(withTerm(ANCHORS.vertex,ANCHORS.fragment,{...all('smoothstep'),patch:name}),String(name)).toBe(null);
      const material={onBeforeCompile(s:{vertexShader:string}){s.vertexShader=ANCHORS.vertex;},customProgramCacheKey:()=>'k'},shader={uniforms:{},vertexShader:'',fragmentShader:ANCHORS.fragment};
      const state=carryTerm(material as never,termUniforms(),{...all('smoothstep'),patch:name});material.onBeforeCompile(shader as never);
      expect(state.carried(),String(name)).toBe(false);expect(shader).toEqual({uniforms:{},vertexShader:ANCHORS.vertex,fragmentShader:ANCHORS.fragment});
    }
    const keys=['smoothstep','linear'].map(name=>{const material={onBeforeCompile(){},customProgramCacheKey:()=>'k'};carryTerm(material as never,termUniforms(),{...all('smoothstep'),patch:name});return material.customProgramCacheKey();});
    expect(keys).toEqual(['k'+TERM_KEY+'smoothstep/smoothstep/smoothstep','k'+TERM_KEY+'linear/smoothstep/smoothstep']);
    // The heart's real program with the config's curve carries the config's line.
    expect(Object.keys(PATCH_PROGRAM)).toContain(config.look.layers.patchFadeCurve);
  });
  it('each layer\'s rise from its own edge in the program is the curve named for it (edgeCurve), and that one alone; a name that is not known leaves the heart\'s program as it was made',()=>{
    const smooth=withTerm(ANCHORS.vertex,ANCHORS.fragment,all('smoothstep'))!;
    for(const [layer,program] of [['scar',SCAR_EDGE_PROGRAM],['channels',CHANNEL_EDGE_PROGRAM]] as const){
      expect(program.smoothstep).not.toBe(program.linear);
      const straight=withTerm(ANCHORS.vertex,ANCHORS.fragment,{...all('smoothstep'),[layer]:'linear'})!;
      expect(count(smooth.fragmentShader,program.smoothstep),layer).toBe(1);expect(count(smooth.fragmentShader,program.linear),layer).toBe(0);
      expect(count(straight.fragmentShader,program.linear),layer).toBe(1);expect(count(straight.fragmentShader,program.smoothstep),layer).toBe(0);
      // That layer's rise is the one thing that differs, and the program has a key of its own.
      expect(straight.fragmentShader.replace(program.linear,program.smoothstep),layer).toBe(smooth.fragmentShader);expect(straight.vertexShader).toBe(smooth.vertexShader);
      for(const name of ['cubic','',undefined,null,'toString']){
        expect(withTerm(ANCHORS.vertex,ANCHORS.fragment,{...all('smoothstep'),[layer]:name}),layer+' '+String(name)).toBe(null);
        const material={onBeforeCompile(s:{vertexShader:string}){s.vertexShader=ANCHORS.vertex;},customProgramCacheKey:()=>'k'},shader={uniforms:{},vertexShader:'',fragmentShader:ANCHORS.fragment};
        const state=carryTerm(material as never,termUniforms(),{...all('smoothstep'),[layer]:name});material.onBeforeCompile(shader as never);
        expect(state.carried(),layer+' '+String(name)).toBe(false);expect(shader).toEqual({uniforms:{},vertexShader:ANCHORS.vertex,fragmentShader:ANCHORS.fragment});
      }
    }
    // The scar reads the map's first field and the channels the other three, each over its own width.
    expect(SCAR_EDGE_PROGRAM.linear).toContain('tissueEdge.x');expect(SCAR_EDGE_PROGRAM.linear).toContain('tDepth.r');
    expect(CHANNEL_EDGE_PROGRAM.linear).toContain('tissueEdge.y');expect(CHANNEL_EDGE_PROGRAM.linear).toContain('tDepth.gba');
    const key=(c:object)=>{const material={onBeforeCompile(){},customProgramCacheKey:()=>'k'};carryTerm(material as never,termUniforms(),c as never);return material.customProgramCacheKey();};
    expect(new Set([key(all('smoothstep')),key({...all('smoothstep'),scar:'linear'}),key({...all('smoothstep'),channels:'linear'}),key({...all('smoothstep'),patch:'linear'})]).size).toBe(4);
    expect(Object.keys(SCAR_EDGE_PROGRAM)).toContain(LOOK.scar.edgeCurve);expect(Object.keys(CHANNEL_EDGE_PROGRAM)).toContain(LOOK.channels.edgeCurve);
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
  const map=tissueMap(wall,Uint8Array.from({length:nx*ny},(_,i)=>wall.tissue[outer+i]===0?1:0));
  const deep=99,STEPS=4;
  it('adds nothing anywhere in a healthy cell, and nothing of a layer in a cell that is not of it',()=>{
    let healthy=0,other=0;const wrong:string[]=[];
    for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
      const tissue=wall.tissue[outer+v*nx+u],channel=wall.channel[outer+v*nx+u];
      // Every part of the cell, to its very edge: a cell reaches half a cell each way.
      for(let a=0;a<=STEPS;a++)for(let b=0;b<=STEPS;b++){
        const place:[number,number]=[u-.5+a/STEPS*.999,v-.5+b/STEPS*.999],t=termAt(map,place,deep,edges),at=`${place[0]},${place[1]}`;
        if(tissue===1&&(t.scar!==0||t.channels.some(c=>c!==0)))wrong.push('healthy '+at);
        // Every cell that is not a scar cell, alive paths and channels too: no scar on it anywhere, to its very edge.
        if(!map.member(0,u,v)&&t.scar!==0)wrong.push('scar outside its cells '+at);
        if(t.channels.some((c,k)=>c!==0&&channel!==k+1))wrong.push('a channel outside its cells '+at);
        if(!(t.scar>=0&&t.scar<=1&&t.channels.every(c=>c>=0&&c<=1)))wrong.push('out of range '+at);
      }
      if(tissue===1)healthy++;else if(!map.member(0,u,v)&&!channel)other++;
    }
    // The wall has cells that are neither healthy, scar nor channel (the weak return paths): they were checked too.
    expect(other).toBeGreaterThan(0);
    expect(wrong).toEqual([]);
    expect(healthy).toBeGreaterThan(0);
  });
  it('shows every dead cell and every channel cell at its middle, and rises from nothing at a layer\'s own edge',()=>{
    let dead_=0,channels=0;
    for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
      const tissue=wall.tissue[outer+v*nx+u],channel=wall.channel[outer+v*nx+u],t=termAt(map,[u,v],deep,edges);
      if(tissue===0){dead_++;expect(t.scar,`dead ${u},${v}`).toBeGreaterThan(0);}
      if(channel){channels++;expect(t.channels[channel-1],`channel ${u},${v}`).toBeGreaterThan(0);}
    }
    expect(dead_).toBeGreaterThan(0);expect(channels).toBeGreaterThan(0);
    // Across a dead cell that has a healthy neighbour on its left, toward that neighbour: less and less, and next to nothing at the edge.
    let found=false;
    for(let v=1;v<ny-1&&!found;v++)for(let u=1;u<nx-1&&!found;u++)if(wall.tissue[outer+v*nx+u]===0&&wall.tissue[outer+v*nx+u-1]===1&&wall.tissue[outer+(v-1)*nx+u-1]===1&&wall.tissue[outer+(v+1)*nx+u-1]===1){
      found=true;let last=Infinity;
      for(let x=u;x>=u-.499;x-=.05){const s=termAt(map,[x,v],deep,edges).scar;expect(s).toBeLessThanOrEqual(last+1e-12);last=s;}
      expect(termAt(map,[u-.499,v],deep,edges).scar).toBeLessThan(.05);
    }
    expect(found).toBe(true);
  });
  it('gives nothing where the registration gives no place, and fades in from the patch\'s rim',()=>{
    let u=0,v=0;for(let i=0;i<nx*ny;i++)if(map.depthMm(0,i%nx,Math.floor(i/nx))>=edges.scarMm){u=i%nx;v=Math.floor(i/nx);break;}
    expect(termAt(map,[u,v],0,edges).scar).toBe(0);expect(termAt(map,[u,v],-1,edges).scar).toBe(0);
    expect(termAt(map,[u,v],edges.patchFadeMm,edges).scar).toBe(1);
    const half=termAt(map,[u,v],edges.patchFadeMm/2,edges).scar;expect(half).toBeCloseTo(.5,6);
    // A quarter of the way in, by each curve: the straight one is a quarter, the smooth step under it. A name not known: nothing.
    const quarter=edges.patchFadeMm/4;
    expect(termAt(map,[u,v],quarter,{...edges,patchFadeCurve:'linear'}).scar).toBeCloseTo(.25,6);
    expect(termAt(map,[u,v],quarter,{...edges,patchFadeCurve:'smoothstep'}).scar).toBeCloseTo(.25*.25*(3-2*.25),6);
    expect(termAt(map,[u,v],quarter,{...edges,patchFadeCurve:'cubic'})).toEqual({scar:0,channels:[0,0,0]});
    expect(termAt(map,[-1,5],deep,edges)).toEqual({scar:0,channels:[0,0,0]});expect(termAt(map,[nx,5],deep,edges)).toEqual({scar:0,channels:[0,0,0]});
  });
  it('a layer rises from its own edge by the curve named for it: straight is the depth over the width, the smooth step its polynomial; a name not known gives nothing',()=>{
    const smoothOf=(t:number)=>t*t*(3-2*t);let scars=0,lit=0;
    for(let v=0;v<ny;v++)for(let u=0;u<nx;u++){
      // At a cell's middle the map is read at that cell alone: its byte is the depth.
      const depth=(f:number)=>toMm(map.data[(v*nx+u)*FIELDS+f]);
      const scarT=depth(0)/edges.scarMm;
      if(map.member(0,u,v)&&scarT>0&&scarT<1){
        scars++;
        expect(termAt(map,[u,v],deep,{...edges,scarCurve:'linear'}).scar,`scar ${u},${v}`).toBeCloseTo(scarT,9);
        expect(termAt(map,[u,v],deep,{...edges,scarCurve:'smoothstep'}).scar,`scar ${u},${v}`).toBeCloseTo(smoothOf(scarT),9);
        expect(termAt(map,[u,v],deep,{...edges,scarCurve:'cubic'})).toEqual({scar:0,channels:[0,0,0]});
      }
      const channel=wall.channel[outer+v*nx+u];if(!channel)continue;
      const t=depth(channel)/edges.channelMm;if(!(t>0&&t<1))continue;
      lit++;
      expect(termAt(map,[u,v],deep,{...edges,channelCurve:'linear'}).channels[channel-1],`channel ${u},${v}`).toBeCloseTo(t,9);
      expect(termAt(map,[u,v],deep,{...edges,channelCurve:'smoothstep'}).channels[channel-1],`channel ${u},${v}`).toBeCloseTo(smoothOf(t),9);
      // The scar's curve is the scar's alone: it does not touch a channel.
      expect(termAt(map,[u,v],deep,{...edges,channelCurve:'smoothstep',scarCurve:'linear'}).channels[channel-1]).toBeCloseTo(smoothOf(t),9);
      expect(termAt(map,[u,v],deep,{...edges,channelCurve:'cubic'})).toEqual({scar:0,channels:[0,0,0]});
    }
    expect(scars).toBeGreaterThan(0);expect(lit).toBeGreaterThan(0);
  });
});
