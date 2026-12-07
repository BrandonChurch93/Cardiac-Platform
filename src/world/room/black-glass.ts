import * as T from 'three';
import {studio} from '../heart/atlas-scene';

// The room belongs to the current floor-bearing application draw; never key
// it to an incoming address. The visitor pass excludes thumbnails and site.
export {isFloorRoute as blackGlassScreen} from '../../core/visitorFloor';

export function blackGlassRig(scene:T.Scene){
  const mount=new T.Group(),environment=studio(T,true),lights=new Set<T.Light>();
  let prior:typeof scene.environment=null;
  mount.name='FI-4 amber softboxes';mount.visible=false;scene.add(mount);
  // Both sources rake from above and behind; the same rig lights the mirror.
  let right:T.DirectionalLight|undefined,rightPower=0;
  for(const [x,y,z,power,color] of [[-98,66,-86,5.5,0xff4606],[82,45,-97,2.975,0xff630c]]){
    const light=new T.DirectionalLight(color,power);light.position.set(x,y,z);
    light.name='Amber grazing light';mount.add(light,light.target);lights.add(light);if(x>0){right=light;rightPower=power;}
  }
  function show(visible:boolean){
    if(mount.visible===visible)return;
    if(visible){prior=scene.environment;scene.environment=environment;}
    else if(scene.environment===environment)scene.environment=prior;
    mount.visible=visible;
  }
  // The right rake catches the open section's striations. Keep the left
  // source and studio, and restore the right one as soon as the section closes.
  function section(open:boolean,whole=open?0:1){if(right)right.intensity=rightPower*whole;} // same shader light count throughout the cut
  return {mount,lights,show,section,dispose(){show(false);scene.remove(mount);for(const l of lights)l.dispose();environment.dispose();}};
}

export const blackGlassVertex=`
uniform mat4 reflectionVP;
varying vec3 worldP;varying vec4 mirrorClip,roomClip;
void main(){vec4 p=modelMatrix*vec4(position,1.);worldP=p.xyz;
  mirrorClip=reflectionVP*p;roomClip=projectionMatrix*viewMatrix*p;gl_Position=roomClip;}`;

export const blackGlass=`
uniform sampler2D heartMap;uniform vec2 texel,tipXZ;uniform float floorY,unit;
uniform vec4 poolRing;uniform vec3 poolReference;
uniform vec2 glassClip;
varying vec3 worldP;varying vec4 mirrorClip,roomClip;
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
  // The reflected clipped outer shell lacks the section face and reads as
  // detached below the ring. Leave contact radiance only on the wetted area.
  if(glassClip.x>=1.)r*=support;
  else if(glassClip.x>0.)r*=mix(1.,support,glassClip.x);
  // End the image before the directory transport, not behind its buttons.
  // This is the current view, not the fixed-world reference used for the ring.
  float down=.5-.5*roomClip.y/roomClip.w;
  r*=1.-smoothstep(glassClip.y-.018,glassClip.y,down);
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

// Only case-home gets this receiver program. Limit extra mirror response and
// illumination to each object's own patch of floor, not the heart footprint.
export const entranceGlass=blackGlass
  .replace('uniform sampler2D heartMap;', 'uniform vec3 entranceFeet[3];uniform float orbFocus,entranceEdge,entranceEnd;uniform sampler2D heartMap;')
  .replace('vec2 d=texel*vec2(.42,.70);','vec2 d=texel*mix(vec2(.42,.70),vec2(1.05,1.55),step(entranceEdge,.5-.5*roomClip.y/roomClip.w));')
  .replace('float reflected=r.a*boundary;',`
  float localMirror=0.,spill=0.;
  for(int i=0;i<3;i++){vec2 off=(worldP.xz-entranceFeet[i].xy)/max(.001,entranceFeet[i].z);
    float fall=dot(off*vec2(1.05,.56),off*vec2(1.05,.56));
    localMirror=max(localMirror,.89*(1.-smoothstep(.18,1.35,fall)));
    if(i==0){float ground=dot(off*vec2(1.05,1.13),off*vec2(1.05,1.13));
      spill=exp(-ground*9.)*(1.-smoothstep(.50,.96,ground))*(1.+.38*orbFocus);}}
  if(down<entranceEdge){
    // Keep every wetted point and the ring. On the dry foreground alone
    // taper the former heart return to the ring instead of cutting a ledge.
    vec2 ndc=vec2(roomClip.x,-roomClip.y)/roomClip.w;
    vec2 rim=(ndc-poolRing.xy)/poolRing.zw;
    r*=1.-smoothstep(1.055,1.10,length(rim))*smoothstep(.12,.58,rim.y);
  }else{float tail=1.-smoothstep(entranceEnd-.020,entranceEnd,down);boundary=localMirror;r*=.64*tail;spill*=tail;}
  lacquer+=vec3(.39,.146,.039)*spill;
  float reflected=r.a*boundary;`)
  .replace('diffuse<=0.&&reflected<=0.','diffuse<=0.&&reflected<=0.&&spill<=0.')
  .replace('1.-(1.-.52*diffuse)*(1.-.74*reflected)','1.-(1.-.52*diffuse)*(1.-.74*reflected)*(1.-.19*spill)');
