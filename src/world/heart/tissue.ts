import type * as Three from 'three';
import type {BeatConfig} from './beat';
import {historicalBeat,type BeatProfile} from './beat-profile';
type T3=typeof Three;

/** Seeded, seamless scalar volume. It is sampled in rest space: no UV seams, camera
 * dependence, screen-space swimming, photographic pixels, or generated imagery. */
export function noiseVolume(T:T3,seed:number){
  const n=48,a=new Uint8Array(n**3);let s=(seed|0)||1;
  for(let i=0;i<a.length;i++){s^=s<<13;s^=s>>>17;s^=s<<5;a[i]=s>>>24;}
  const t=new T.Data3DTexture(a,n,n,n);t.format=T.RedFormat;t.type=T.UnsignedByteType;
  t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t;
}
const bodyColor={
  muscle:[.193,.025,.040],atrium:[.141,.021,.045],vein:[.083,.028,.054],
  artery:[.176,.028,.036],outflow:[.33,.092,.075],cavity:[.13,.027,.039]
} as const;
export function tissue(T:T3,layer:string,volume:Three.Data3DTexture,fields:{membrane:Three.Texture;vascular:Three.Texture},signal:Three.Vector2,c:BeatConfig,heavy:boolean,profile:BeatProfile=historicalBeat){
  const {beatGLSL}=profile;
  const m=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.48,metalness:0,
    clearcoat:.56,clearcoatRoughness:.22,ior:1.38,specularIntensity:.73});
  m.name='Epicardial study / '+layer;
  m.onBeforeCompile=s=>{
    s.uniforms.heartSignal={value:signal};
    s.uniforms.heartMechanics={value:new T.Vector4(c.tipTurnDeg*Math.PI/180,c.baseTurnDeg*Math.PI/180,c.longAxisShortening,c.ringToTipMm.septum)};
    s.uniforms.heartSideMm={value:c.ringToTipMm.sideWall};
    s.uniforms.heartNoise={value:volume};s.uniforms.heartBase={value:new T.Vector3(...(bodyColor[layer as keyof typeof bodyColor]??bodyColor.muscle))};
    // Same program and material throughout the visitor opening. Reading the
    // shared field holder also works for a program compiled before refinement.
    s.uniforms.heartLamina={get value(){return fields.membrane}};s.uniforms.heartTree={get value(){return fields.vascular}};
    s.vertexShader=beatGLSL+'\nattribute float fatWeight;attribute vec4 tissueRegion;attribute vec4 coronaryCrown;varying vec4 hC;varying vec4 hR;varying float hFat;varying vec3 hRest;varying vec3 hRestN;\n'+s.vertexShader;
    s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    hFat=fatWeight;hRest=position;hR=tissueRegion;hC=coronaryCrown;hRestN=normal;
    vec3 P0=heartDeform(position);
    vec3 hx=heartDeform(position+vec3(.05,0,0))-P0,hy=heartDeform(position+vec3(0,.05,0))-P0,hz=heartDeform(position+vec3(0,0,.05))-P0;
    objectNormal=normalize(objectNormal.x*cross(hy,hz)+objectNormal.y*cross(hz,hx)+objectNormal.z*cross(hx,hy));`);
    s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=P0;');
    s.fragmentShader=`precision highp sampler3D;uniform sampler3D heartNoise;uniform sampler2D heartLamina;uniform sampler2D heartTree;
    uniform vec3 heartBase;varying vec4 hC;varying vec4 hR;varying float hFat;varying vec3 hRest;varying vec3 hRestN;
    float grain(vec3 p){vec3 i=floor(p),f=fract(p);return texture(heartNoise,(i+f*f*(3.-2.*f)+.5)/48.).r;}
    vec3 sheet(vec3 q,vec3 w){return texture2D(heartLamina,q.yz+vec2(.17,.57)).rgb*w.x+
      texture2D(heartLamina,q.xz+vec2(.69,.24)).rgb*w.y+texture2D(heartLamina,q.xy).rgb*w.z;}
    vec3 microNormal(vec3 pos,vec3 n,float h){
      vec3 tx=dFdx(pos),ty=dFdy(pos),a=cross(ty,n),b=cross(n,tx);
      float det=dot(tx,a);return normalize(abs(det)*n-sign(det)*(dFdx(h)*a+dFdy(h)*b));
    }
    `+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=hRest;float broad=grain(p*.087);float mid=grain(p*.237+vec3(1.7,3.8,0.));float fleck=grain(p*.91);
      vec3 q=p+vec3(3.1*grain(p*.078+vec3(9.,0.,0.)),2.7*grain(p*.102+vec3(0.,6.,0.)),3.3*broad);
      vec3 w=pow(abs(normalize(hRestN)),vec3(3.5));w/=max(.001,w.x+w.y+w.z);
      float curl=.37*sin(q.y*.048+q.z*.032)+.23*sin(q.x*.096-q.y*.044)-hR.y*.72;
      vec3 fcoord=vec3(q.x*cos(curl)+q.y*sin(curl),-q.x*sin(curl)+q.y*cos(curl),q.z);
      vec3 fabric=sheet(fcoord/24.1,w);
      vec3 micro=sheet((vec3(.76*q.x-.65*q.y,.65*q.x+.76*q.y,q.z)+vec3(13.,6.,8.))/9.65,w);
      vec3 fascia=sheet((fcoord+vec3(12.1,4.7,6.8)+2.*vec3(mid,broad,fleck))/60.8,w);
      float fine=grain(q*4.92);
      vec3 wall=normalize(p-vec3(0.,-13.,0.));vec2 chart=vec2(atan(wall.z,wall.x)/6.28318531+.5,asin(clamp(wall.y,-1.,1.))/3.14159265+.5);
      vec4 vessel=texture2D(heartTree,chart)*(1.-smoothstep(.12,.72,hR.y));
      float sept=(.68*fabric.b+.32*micro.b)*smoothstep(.22,.78,hFat);
      float fat=smoothstep(.12,.95,hFat+.15*(mid-.5)+.07*(fleck-.5)-.11*sept);
      vec3 native=mix(vec3(.018,.002,.006),vec3(.143,.018,.019),smoothstep(.13,.86,broad));
      native=mix(native,vec3(.191,.037,.046),hR.x*.64);
      native=mix(native,mix(vec3(.170,.025,.035),vec3(.398,.100,.095),broad),hR.y*.89);
      vec3 muscle=native*mix(.74,1.24,mid);
      muscle+=vec3(.045,.013,.014)*(fleck-.50);
      vec3 lipid=mix(vec3(.48,.125,.014),vec3(1.0,.376,.052),smoothstep(.14,.81,.56*mid+.24*fleck+.20*hFat));
      vec3 flesh=mix(muscle,lipid,fat);
      flesh=mix(flesh,vec3(.172,.040,.034),.14*vessel.b);
      flesh=mix(flesh,vec3(.283,.002,.006),vessel.r*.53);
      flesh=mix(flesh,vec3(.084,.026,.045),vessel.g*.62);
      flesh=mix(flesh,mix(vec3(.151,.006,.011),vec3(.346,.021,.018),mid),smoothstep(.075,.78,hC.r)*.88);
      flesh=mix(flesh,vec3(.093,.025,.046),smoothstep(.07,.77,hC.g)*.86);
      flesh*=1.-.24*hC.b;
      // One translucent connective film crosses adipose, arteries and muscle.
      // Short overlapping strands scatter a warm neutral tint without a painted net.
      float veil=clamp(.65*fabric.g+.41*fascia.g+.15*micro.g,0.,1.);
      float yarn=clamp(.65*fabric.r+.29*fascia.r+.16*micro.r,0.,1.);
      float collagen=(.135*veil+.29*yarn)*(.49+.51*mid);
      flesh=mix(flesh,vec3(.52,.285,.207),collagen);
      flesh=mix(flesh,vec3(.31,.145,.076),sept*.28);
      flesh=mix(flesh,vec3(.068,.015,.022),hR.w*.73);
      diffuseColor.rgb=flesh*(1.-.61*hR.z)*(1.-.24*hR.w);
      // Stretched rest-space channels run with the local fibre turn. Film collects in
      // their troughs and along the loaded vessel shoulders; flats break up the reflection.
      float runnel=grain(fcoord*vec3(.43,1.85,.94)+vec3(3.2,9.1,1.7));
      float wet=smoothstep(.37,.68,.39*runnel+.24*mid+.15*broad+.10*fleck+.15*veil+.10*yarn+.12*hC.a);
      // Reuse the registered vessel relief and the sampled fibres; lipid softens the fine muscle grain.
      float fibreLift=(1.-.72*fat)*(.035*runnel+.027*micro.r);
      float relief=.046*yarn+.089*veil+.050*mid+.016*fleck+.003*fine-.08*sept+.072*vessel.a+fibreLift;
      // Tiny discontinuous wet pockets follow the fascicles. A dry fascicle scatters the room's
      // softbox; only its wet neighbour can reproduce the hard edge of the light.
      float myocardium=(1.-fat)*(1.-max(max(hR.x,hR.y),hR.w));
      float pocket=smoothstep(.35,.76,.56*runnel+.29*micro.r+.15*mid);
      float fascicle=myocardium*(.096*(runnel-.5)+.040*(micro.r-.5))*(.48+.52*mid);
      relief+=fascicle;
      // Suppress the milky glint on fat only over the registered arterial cores, without widening their footprint.
      float fatArtery=fat*vessel.r;
      // The baked region and lumen weights distinguish atrial tissue, outer wall, and the bore.
      // Long axial cords on the trunks, shorter oblique folds on the ears.
      float trunk=smoothstep(.22,.85,hR.y)*(1.-smoothstep(.10,.80,hR.w));
      float ear=smoothstep(.24,.86,hR.x)*(1.-trunk),fold=0.,lip=0.,localRelief=0.,wallScatter=0.;
      // The cut walls and ear share a thin collagen cover, not the ventricular wet film.
      // The bore gets the rougher reflection, but none of the outer wall's scattered light.
      float earSide=(1.-smoothstep(-23.,-10.,p.x))*smoothstep(8.,23.,p.z);
      // Stop inside the lean side, before even a mixed sample on the registered fat bed.
      float cover=max(earSide*smoothstep(.28,.85,hR.x),smoothstep(.28,.85,hR.y))*(1.-smoothstep(.0,.065,max(fat,.26*hFat)));
      float outer=cover*(1.-smoothstep(.035,.42,hR.w)),faceFilm=0.,cutShoulder=0.;
      vec2 axialUV=vec2(q.x+.36*q.y+.72*(mid-.5),q.z-.19*q.y)*vec2(.91,.97);
      vec2 axialSpan=fwidth(axialUV);
      float foot=max(length(dFdx(q)),length(dFdy(q)));
      if(trunk+ear>.001){
        vec3 axial=vec3(axialUV,q.y*.09);
        vec3 oblique=vec3(.43*q.x+.20*q.y,.83*q.y-.39*q.x+.26*q.z+1.25*(mid-.5),.27*q.z-.10*q.y);
        float strand=grain(mix(oblique,axial,trunk/max(.001,trunk+ear)));
        // Foreshortened cords must not turn into wire-bright tracks at a grazing edge.
        float resolved=1.-smoothstep(.16,.62,max(axialSpan.x,axialSpan.y));
        #ifndef FLAT_SHADED
          resolved*=smoothstep(.15,.55,abs(dot(normalize(vNormal),normalize(vViewPosition))));
        #endif
        float core=(1.-smoothstep(.025,.11,abs(strand-.42)))*smoothstep(.16,.71,mid);
        wallScatter=trunk*resolved*(.12+.37*strand-.84*core)*(.67+.33*veil);
        fold=ear*(1.-smoothstep(.16,.75,strand))*(.63+.37*hR.z);
        localRelief=trunk*mix(.035,.22,resolved)*(strand-.5)+ear*.19*(smoothstep(.17,.84,strand)-.5)*(.45+.55*mid);
        lip=trunk*smoothstep(29.,41.,p.y)*smoothstep(.41,.84,dot(normalize(hRestN),normalize(vec3(-.40,1.,.42))));
        wet=clamp(wet*(1.-.77*fold)*(1.-.21*trunk)+.14*trunk*(strand-.5),0.,1.);
        if(outer>.001){
          // Short, tapering folds cross the long wall cords. The ear's fan bends away from the trunk.
          float blend=trunk/max(.001,trunk+ear);
          float bend=.90*sin(.29*q.y+.11*q.x)+1.2*(broad-.5);
          vec3 fan=vec3(.72*q.x-.56*q.y+.47*q.z+bend,.18*q.y,.22*q.z);
          vec3 cords=vec3(.68*q.x+.42*q.y+.53*q.z+bend,.19*q.y,.26*q.z);
          vec3 along=mix(fan,cords,blend);
          float strata=grain(along*1.52+vec3(3.,7.,6.));
          // A broader second lamina passes under groups of fibres, vanishing before the bore.
          float crossing=grain(vec3(.26*q.x+.34*q.y-.29*q.z+.76*(mid-.5),
            .10*q.x+.15*q.z,.13*q.y)+vec3(7.,2.,11.));
          float resolve=1.-smoothstep(.30,1.30,foot);
          float ridge=(1.-smoothstep(.03,.16,abs(strata-.48)))*resolve;
          float island=smoothstep(.22,.77,.39*mid+.30*fascia.g+.31*crossing);
          float lamella=ridge*(.13+.87*island)*(.58+.42*micro.r);
          float web=(1.-smoothstep(.015,.095,abs(crossing-.44)))*(.30+.70*island);
          // A thin moist sheet crosses the larger bundles; its translucent strands are discontinuous.
          float lace=smoothstep(.10,.59,.63*micro.g+.37*fabric.r)*(.30+.70*island)*resolve;
          float buried=smoothstep(.12,.77,.77*fabric.g+.23*fascia.r)*(.38+.62*mid);
          float cordBreak=1.-outer*trunk*(1.-island)*.66;
          wallScatter*=cordBreak;
          localRelief=localRelief*cordBreak+outer*(.19*(strata-.5)+.15*lamella+.19*(crossing-.5)+.095*lace)*resolve;
          diffuseColor.rgb*=1.+outer*(.58*(crossing-.50)-.28*web);
          diffuseColor.rgb*=vec3(1.)-outer*(buried*vec3(.30,.60,.34)
            +trunk*core*island*resolved*vec3(.18,.48,.29));
          diffuseColor.rgb+=outer*(vec3(.010,.002,.003)+vec3(.108,.053,.065)*lamella
            +vec3(.020,.022,.042)*web+vec3(.34,.23,.25)*lace)*(1.-.52*hR.z);
          // A graded cut face comes from its anatomical slope, not a screen-space rim or distance to black.
          cutShoulder=outer*trunk*smoothstep(20.,40.,p.y)
            *smoothstep(-.15,.85,dot(normalize(hRestN),normalize(vec3(-.32,1.,.34))));
          #ifndef FLAT_SHADED
            // A grazing subpixel fold cannot support a sharp wet highlight.
            float facing=abs(dot(normalize(vNormal),normalize(vViewPosition)));
            faceFilm=smoothstep(.30,.73,facing)*min(.98,.38+resolve*(.53*lamella+.14*web+.76*lace));
          #endif
        }
        relief+=localRelief;
      }
      `);
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=mix(.63,.24,wet)+.015*fat+.15*fold+myocardium*(1.-pocket)*.075;
      roughnessFactor=mix(roughnessFactor,.72-.36*faceFilm,cover*.92);`);
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      normal=microNormal(-vViewPosition,normal,relief);`);
    s.fragmentShader=s.fragmentShader.replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
      clearcoatNormal=microNormal(-vViewPosition,clearcoatNormal,.080*veil+.052*mid+.023*runnel+.040*yarn+.003*fine-.019*sept+.44*fibreLift+.61*localRelief+fascicle);`);
    s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      material.clearcoat=mix(.07,.96,wet)*(1.-.48*hR.z);material.clearcoatRoughness=mix(.34,.064,wet)+.035*trunk;
      material.clearcoat*=mix(1.,.57+.43*pocket,myocardium);
      material.clearcoatRoughness+=.095*myocardium*(1.-pocket);
      material.specularColor*=mix(.53,1.06,wet)*(1.-.48*hR.z)*(1.-.48*fold)*(1.-.35*fatArtery);
      material.specularF90*=1.-cover*(.90-.57*faceFilm);
      material.clearcoat=mix(material.clearcoat,.045+.86*faceFilm,cover);
      material.clearcoatRoughness=mix(material.clearcoatRoughness,.49-.35*faceFilm,cover);`);
    s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.8);
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.25,.095,.044)*edge*(.44+fat);
      // Shallow red scatter around the key's terminator; no light, no added radiance.
      #if NUM_DIR_LIGHTS > 0
        float nl=dot(nonPerturbedNormal,directionalLights[0].direction);
        float wrap=max(0.,(nl+.38)/1.38)-max(0.,nl);
        reflectedLight.directDiffuse+=material.diffuseColor*directionalLights[0].color*RECIPROCAL_PI*myocardium*wrap*vec3(.43,.48,.48);
        // Warm diffuse return through short outer-wall paths; open mouths remain unlit inside.
        float wallWrap=max(0.,(nl+.67)/1.67)-max(0.,nl);
        reflectedLight.directDiffuse+=directionalLights[0].color*RECIPROCAL_PI*wallWrap*outer
          *sqrt(max(material.diffuseColor,vec3(0.)))*mix(vec3(.57,.33,.32),vec3(.38,.17,.19),trunk)*(1.-.64*hR.z);
        reflectedLight.directDiffuse+=directionalLights[0].color*RECIPROCAL_PI*max(0.,(nl+.36)/1.36)
          *cutShoulder*vec3(.126,.047,.011);
      #endif
      // The thick upper oblique pad has a longer diffuse path than the thin descending groove.
      // Millimetres at rest delimit the pad, not the camera. The outer wet reflection stays neutral.
      float upperPad=smoothstep(-23.,-9.,p.y)*(1.-smoothstep(8.,20.,p.y))
        *(1.-smoothstep(-21.,-2.,p.x))*smoothstep(8.,25.,p.z);
      float padDepth=upperPad*fat*(1.-max(max(hC.r,hC.g),max(vessel.r,vessel.g)));
      vec3 padTransmission=mix(vec3(1.),vec3(.86,.50,.045),padDepth);
      reflectedLight.directDiffuse*=padTransmission;
      reflectedLight.indirectDiffuse*=padTransmission;
      // The mixed shoulder transmits some key light into the shadow beside a lobule.
      // Use the existing tissue weights, excluding vascular cores, not a wider lipid mask.
      #if NUM_DIR_LIGHTS > 0
        float shoulder=smoothstep(.018,.19,hFat)*(1.-smoothstep(.085,.72,fat))
          *(1.-max(max(hC.r,hC.g),max(vessel.r,vessel.g)));
        float through=max(0.,(nl+.78)/1.78)-max(0.,nl);
        vec3 shortPath=sqrt(max(material.diffuseColor,vec3(0.)))*vec3(.66,.38,.28);
        reflectedLight.directDiffuse+=directionalLights[0].color*RECIPROCAL_PI*through*shoulder*shortPath;
      #endif
      // The pale cut collagen scatters the room's incident diffuse light, not an emissive ring.
      reflectedLight.directDiffuse*=vec3(1.)+lip*vec3(.18,.37,.31)+wallScatter*vec3(.12,.54,.48);
      reflectedLight.indirectDiffuse*=vec3(1.)+lip*vec3(.48,1.15,.91)+wallScatter*vec3(.20,.66,.54);`);
  };
  m.customProgramCacheKey=()=> 'registered-tissue-v1-'+(heavy?'study':'live')+(profile===historicalBeat?'':'/'+profile.key);return m;
}
