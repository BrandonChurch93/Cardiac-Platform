import {describe,expect,it} from 'vitest';
import {Color,PerspectiveCamera,Vector3} from 'three';
import {SceneCore} from './SceneCore';

/** SceneCore.draw run on a stand-in that only records, as the film's own tests do: no renderer, no GPU. */
function stand(coverage:boolean|undefined,samples=3){
  const calls:string[]=[],backdrop=new Color(0x11100f),scene={background:backdrop as Color|null},present={name:'present'},presentCover={name:'presentCover'};
  const quad={material:null as unknown},seen:(Color|null)[]=[];
  const host:Record<string,unknown>={fixture:{update(){}},sampleCount:()=>samples,camera:new PerspectiveCamera(),fieldWidthMm:null,w:16,h:9,scene,stage:{},screenCam:{},target:{},sum:{},
    center:new Vector3(),viewElevation:0,azimuth:0,quad,accumulate:{uniforms:{weight:{value:0}}},present,
    renderer:{info:{reset(){}},clear(){calls.push('clear');},setRenderTarget(t:unknown){calls.push(t===null?'to-canvas':'to-target');},
      setClearColor(colour:number,alpha:number){calls.push(`clear-colour:${colour}:${alpha}`);},
      render(what:unknown){if(what===scene){seen.push(scene.background);calls.push('scene');}else calls.push('quad:'+(quad.material as {name?:string}).name);}}};
  if(coverage!==undefined){host.coverage=coverage;host.presentCover=coverage?presentCover:null;}
  return {host,calls,scene,backdrop,seen,draw:(frame=0)=>Reflect.apply(SceneCore.prototype.draw,host,[frame])};
}

describe('coverage alpha in SceneCore.draw',()=>{
  it('is off by default: the film\'s draw sets no clear colour, keeps its backdrop, and presents with the film\'s own material',()=>{
    // A stand-in with no coverage field at all is the film's tests' own stand-in; one with it false is a film SceneCore.
    const plain=stand(undefined),off=stand(false);plain.draw(7);off.draw(7);
    for(const s of [plain,off]){
      expect(s.calls.some(c=>c.startsWith('clear-colour'))).toBe(false);
      expect(s.seen).toEqual([s.backdrop,s.backdrop,s.backdrop]);expect(s.scene.background).toBe(s.backdrop);
      expect(s.calls.at(-1)).toBe('quad:present');
    }
    // The same calls in the same order, with or without the field.
    expect(off.calls).toEqual(plain.calls);
  });
  it('when on, draws every sample with no backdrop over clear alpha 0, presents with the alpha material, and puts both back',()=>{
    const on=stand(true),off=stand(false);on.draw(7);off.draw(7);
    expect(on.seen).toEqual([null,null,null]);
    expect(on.calls[0]).toBe('clear-colour:0:0');expect(on.calls.at(-1)).toBe('clear-colour:0:1');expect(on.calls.at(-2)).toBe('quad:presentCover');
    expect(on.scene.background).toBe(on.backdrop);
    // Apart from the clear colour and the last material, the calls are the film's.
    expect(on.calls.filter(c=>!c.startsWith('clear-colour')).map(c=>c==='quad:presentCover'?'quad:present':c)).toEqual(off.calls);
  });
  it('can be switched off for one draw (the gallery picture) and on again',()=>{
    const s=stand(true,1);s.host.coverage=false;s.draw(0);
    expect(s.seen).toEqual([s.backdrop]);expect(s.calls.at(-1)).toBe('quad:present');expect(s.calls.some(c=>c.startsWith('clear-colour'))).toBe(false);
    s.host.coverage=true;s.calls.length=0;s.seen.length=0;s.draw(0);
    expect(s.seen).toEqual([null]);expect(s.calls.at(-2)).toBe('quad:presentCover');
  });
});
