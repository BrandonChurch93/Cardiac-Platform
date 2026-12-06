import * as T from 'three';
import {studio} from '../heart/atlas-scene';

// The switch belongs to the live route, not to this fitting or to an address.
export const blackGlassScreen=(screen:string|undefined,section:string|undefined)=>
  screen==='FI-4'&&section==='';

export function blackGlassRig(scene:T.Scene){
  const mount=new T.Group(),environment=studio(T,true),lights=new Set<T.Light>();
  let prior:typeof scene.environment=null;
  mount.name='FI-4 amber softboxes';mount.visible=false;scene.add(mount);
  for(const [x,y,z,power,color] of [[-98,22,-86,5.5,0xff4606],[82,15,-97,8.5,0xff630c]]){
    const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);
    light.name='Amber grazing light';mount.add(light,light.target);lights.add(light);
  }
  function show(visible:boolean){
    if(mount.visible===visible)return;
    if(visible){prior=scene.environment;scene.environment=environment;}
    else if(scene.environment===environment)scene.environment=prior;
    mount.visible=visible;
  }
  return {mount,lights,show,dispose(){show(false);scene.remove(mount);for(const l of lights)l.dispose();environment.dispose();}};
}

export const blackGlass=`
uniform sampler2D heartMap;uniform vec2 texel,tipXZ;uniform float floorY,unit;
varying vec3 worldP;varying vec4 mirrorClip;
void main(){
  if(mirrorClip.w<=0.)discard;
  vec2 uv=mirrorClip.xy/mirrorClip.w*.5+.5;
  vec2 p=(worldP.xz-tipXZ)/unit;
  float frame=smoothstep(0.,.14,min(uv.x,1.-uv.x));
  float front=dot((worldP.xz)/unit,normalize(cameraPosition.xz));
  float boundary=(1.-smoothstep(62.,91.,front))*(1.-smoothstep(82.,135.,abs(p.x)))*(1.-smoothstep(60.,136.,-p.y))*frame;
  // Only measured mirror radiance returns here: mix neighbouring samples
  // for a narrow specular lobe, not a second organ or painted reflection.
  vec2 d=texel*vec2(.42,.70);
  vec4 r=texture2D(heartMap,uv)*.48;
  r+=.13*(texture2D(heartMap,uv+vec2(d.x,0.))+texture2D(heartMap,uv-vec2(d.x,0.))
         +texture2D(heartMap,uv+vec2(0.,d.y))+texture2D(heartMap,uv-vec2(0.,d.y)));
  if(uv.y<0.||uv.y>1.)r=vec4(0.);
  vec2 pool=(p-vec2(-13.,-24.))/vec2(38.,38.);
  float diffuse=exp(-dot(pool,pool)*1.25);
  vec2 hot=(p-vec2(-1.,-6.))/vec2(13.,16.);
  float focus=exp(-dot(hot,hot)*1.8);
  // Faint horizontal variation is in physical floor space; it follows the
  // camera correctly and does not smear the reflected anatomy.
  float brushed=.87+.13*sin(p.y*2.7+.3*sin(p.x*.17));
  vec3 lacquer=vec3(.0007,.00065,.0007)+(vec3(.078,.016,.0015)*diffuse+vec3(.31,.081,.006)*focus)*brushed;
  float angle=1.-clamp(normalize(cameraPosition-worldP).y,0.,1.);
  float silver=.64+.25*angle*angle;
  vec3 col=lacquer*(1.-r.a*.55)+silver*r.rgb;
  gl_FragColor=vec4(col*pow(boundary,1.8),boundary*(.49+.32*r.a));
}`;
