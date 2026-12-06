import * as T from 'three';
import {studio} from '../heart/atlas-scene';

// The room belongs to the current floor-bearing application draw; never key
// it to an incoming address. The visitor pass excludes thumbnails and site.
export {isFloorRoute as blackGlassScreen} from '../../core/visitorFloor';

export function blackGlassRig(scene:T.Scene){
  const mount=new T.Group(),environment=studio(T,true),lights=new Set<T.Light>();
  let prior:typeof scene.environment=null;
  mount.name='FI-4 amber softboxes';mount.visible=false;scene.add(mount);
  // Both sources rake from above and behind. No material, scar-state or
  // camera-dependent exceptions: the same physical pair lights the mirror.
  for(const [x,y,z,power,color] of [[-98,66,-86,5.5,0xff4606],[82,45,-97,2.975,0xff630c]]){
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
uniform vec4 poolRing;uniform vec3 poolReference;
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
  // A fixed physical footprint: world position evaluated in the FIT reference,
  // not in this draw's moving view. With no painted ring, light the resting tip.
  vec2 pool=(p-vec2(0.,3.))/vec2(34.,24.);
  if(poolRing.z>0.){
    float depth=poolReference.x-worldP.z;
    vec2 ref=vec2(worldP.x*poolReference.y,-worldP.y*poolReference.z)/depth;
    pool=(ref-poolRing.xy)/poolRing.zw;
  }
  float rr=dot(pool,pool),support=1.-smoothstep(.20,1.,rr);
  float diffuse=exp(-rr*2.8)*support,focus=exp(-rr*14.)*support;
  // No base colour or base alpha, nor any periodic shading: empty glass adds
  // neither light nor a charcoal screen over the existing room.
  vec3 lacquer=vec3(.075,.019,.002)*diffuse+vec3(.21,.068,.009)*focus;
  float angle=1.-clamp(normalize(cameraPosition-worldP).y,0.,1.);
  float silver=.64+.25*angle*angle;
  float reflected=r.a*boundary;
  if(diffuse<=0.&&reflected<=0.)discard;
  vec3 col=lacquer*(1.-reflected*.55)+silver*r.rgb*pow(boundary,1.8);
  gl_FragColor=vec4(col,1.-(1.-.52*diffuse)*(1.-.74*reflected));
}`;
