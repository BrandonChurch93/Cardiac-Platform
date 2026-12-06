import {illustrativeBandEnabled} from './illustrative-switch';

/** Resolve the visitor's linear scene before applying its ordinary grade. The
 * canvas box, camera, tone, exposure and highlight bloom keep their own scale.
 * The native-size path below still serves the earlier coverage treatment. */
export const visitorEdgeFragment=`
uniform sampler2D frameMap;
uniform vec2 texel;
uniform float edgeEnabled;
uniform float contourEnabled;
uniform vec2 sourcePx;${illustrativeBandEnabled?`
uniform sampler2D studyHalo;
uniform float studyHaloOn;`:''}
varying vec2 vUv;
vec4 areaSample(){
  // Integrate only this output pixel's rectangular footprint. Each axis covers
  // at most three source cells: one bilinear read combines the first two;
  // only an actual third cell costs another read. Not a neighborhood blur.
  vec2 s=sourcePx*texel,left=floor(gl_FragCoord.xy)*s,first=floor(left);
  vec2 w0=1.-fract(left),w1=min(vec2(1.),s-w0),w2=max(vec2(0.),s-w0-w1);
  vec2 uv0=(first+.5+w1/(w0+w1))/sourcePx,uv2=(first+2.5)/sourcePx,extra=w2/s;
  vec4 a=texture2D(frameMap,uv0);
  if(extra.x>0.)a=mix(a,texture2D(frameMap,vec2(uv2.x,uv0.y)),extra.x);
  if(extra.y>0.){
    vec4 b=texture2D(frameMap,vec2(uv0.x,uv2.y));
    if(extra.x>0.)b=mix(b,texture2D(frameMap,uv2),extra.x);
    a=mix(a,b,extra.y);
  }
  return a;
}
// Area of the output rectangle on the covered side of a straight line. The
// projection of a uniform rectangle is a trapezoid (triangle for a square at 45 degrees).
float lineArea(float d,vec2 span){
  float h=max(span.x,span.y),k=min(span.x,span.y),t=abs(d);
  if(t>=h+k)return step(0.,d);
  if(t<=h-k)return .5+.5*d/h;
  float tail=(h+k-t)*(h+k-t)/(8.*h*k);
  return d<0.?tail:1.-tail;
}
// Fit only an opaque/clear silhouette, in source-cell coordinates. The nearest
// inside and outside constraints bracket the unknown boundary; its midpoint is
// an estimate, not invented geometry. Concave or translucent patches opt out.
bool contour(vec2 grid,vec2 footprint,inout vec3 c,inout float a){
  vec2 at=vUv*grid-.5,base=floor(at+.5),sub=at-base,normal=vec2(0.);
  float bits[25];float nearest=100.;vec3 tissue=vec3(0.);
  for(int j=0;j<5;j++)for(int i=0;i<5;i++){
    vec2 p=vec2(float(i-2),float(j-2));vec4 s=texture2D(frameMap,(base+p+.5)/grid);
    if(s.a>.001 && s.a<.999)return false;
    float bit=step(.5,s.a);bits[j*5+i]=bit;normal+=p*bit;
    float sq=dot(p-sub,p-sub);
    if(bit>.5 && sq<nearest){nearest=sq;tissue=s.rgb;}
  }
  float len=length(normal);if(len<.1)return false;normal/=len;
  float inside=100.,outside=-100.;
  for(int j=0;j<5;j++)for(int i=0;i<5;i++){
    float proj=dot(vec2(float(i-2),float(j-2)),normal);
    if(bits[j*5+i]>.5)inside=min(inside,proj);else outside=max(outside,proj);
  }
  if(outside>=inside || outside< -90. || inside>90.)return false;
  float d=dot(sub,normal)-.5*(inside+outside);
  float share=lineArea(d,.5*abs(normal)*footprint);
  if(a<.00001)c=tissue;else if(a<.99999)c/=a;
  a=share;return true;
}
void main(){
  bool finer=sourcePx.x>0.;
  vec4 center=finer?areaSample():texture2D(frameMap,vUv);
  vec2 diag=2.*texel,other=vec2(diag.x,-diag.y);
  vec4 nw=texture2D(frameMap,vUv-diag),se=texture2D(frameMap,vUv+diag);
  vec4 ne=texture2D(frameMap,vUv+other),sw=texture2D(frameMap,vUv-other);
  float a=clamp(center.a,0.,1.);vec3 c=center.rgb;bool resolved=false;
  // An existing partially covered pixel already has a resolved sample. Do not
  // treat reflection shadows, partial opacity or temporal coverage as binary.
  float low=min(min(nw.a,se.a),min(ne.a,sw.a)),high=max(max(nw.a,se.a),max(ne.a,sw.a));
  if(contourEnabled>.5 && low<.001 && high>.999){
    vec2 grid=finer?sourcePx:1./texel;resolved=contour(grid,grid*texel,c,a);
  }
  if(!resolved && finer && a>.00001 && a<.99999 && low<.001 && high>.999){c/=a;resolved=true;}
  if(!resolved && !finer && edgeEnabled>.5 && (a<.001 || a>.999) && (low<a-.5 || high>a+.5)){
    vec2 x=vec2(texel.x,0.),y=vec2(0.,texel.y);
    vec4 l=texture2D(frameMap,vUv-x),r=texture2D(frameMap,vUv+x);
    vec4 b=texture2D(frameMap,vUv-y),t=texture2D(frameMap,vUv+y);
    vec4 n=vec4(l.a,r.a,b.a,t.a);float bit=step(.5,a);
    if(all(lessThan(min(abs(n),abs(1.-n)),vec4(.001)))){
      vec4 bits=step(vec4(.5),n);
      vec4 w=abs(bits-bit);float count=dot(w,vec4(1.));
      // One-eighth pixel for a diagonal crossing; the four wide taps estimate
      // which way a shallower stair turns. Leave horizontal/vertical runs alone.
      float corner=min(max(w.x,w.y),max(w.z,w.w));
      float turn=(.25*(nw.a+ne.a+sw.a+se.a)-.5)*(1.-2.*bit);
      float share=clamp(max(.125*corner,.9*turn),0.,.375);
      if(count>0. && share>0.){
        if(bit<.5)c=(l.rgb*w.x+r.rgb*w.y+b.rgb*w.z+t.rgb*w.w)/count;
        a=mix(bit,1.-bit,share);resolved=true;
      }
    }
  }
  vec3 bloom=max(vec3(0.),(se.rgb+nw.rgb+ne.rgb+sw.rgb)*.25-1.);
  gl_FragColor=vec4(c+.035*bloom,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // The compositor takes premultiplied display RGB. Grade the covered tissue
  // first, then apply its area; applying alpha in linear space brightens rims.
  if(resolved)gl_FragColor.rgb*=a;${illustrativeBandEnabled?`
  if(studyHaloOn>.5){
    float air=(1.-exp(-1.9*texture2D(studyHalo,vUv).r))*(1.-.94*a);
    gl_FragColor.rgb+=air*vec3(1.,.43,.07);
    gl_FragColor.a+=(1.-gl_FragColor.a)*air;
  }`:''}
}`;
