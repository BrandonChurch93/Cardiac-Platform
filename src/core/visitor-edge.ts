/** Resolve only the visitor's coverage boundary. Inside the outline the original
 * linear tissue and its normal/film highlights go through the ordinary grade
 * unchanged. The four distant taps also serve the existing highlight bloom.
 * No extra target, scene draw, DPR multiplier or film shader is involved. */
export const visitorEdgeFragment=`
uniform sampler2D frameMap;
uniform vec2 texel;
uniform float edgeEnabled;
varying vec2 vUv;
void main(){
  vec4 center=texture2D(frameMap,vUv);
  vec2 diag=2.*texel,other=vec2(diag.x,-diag.y);
  vec4 nw=texture2D(frameMap,vUv-diag),se=texture2D(frameMap,vUv+diag);
  vec4 ne=texture2D(frameMap,vUv+other),sw=texture2D(frameMap,vUv-other);
  float a=clamp(center.a,0.,1.);vec3 c=center.rgb;bool resolved=false;
  // An existing partially covered pixel already has a resolved sample. Do not
  // treat reflection shadows, partial opacity or temporal coverage as binary.
  float low=min(min(nw.a,se.a),min(ne.a,sw.a)),high=max(max(nw.a,se.a),max(ne.a,sw.a));
  if(edgeEnabled>.5 && (a<.001 || a>.999) && (low<a-.5 || high>a+.5)){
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
  if(resolved)gl_FragColor.rgb*=a;
}`;
