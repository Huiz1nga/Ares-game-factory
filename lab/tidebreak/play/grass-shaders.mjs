// Screen-space field and growth are drawn at the real game pixel resolution.
// R = incident light. G/B = wind and local downwash. A = live grass / scorched ground.
export const quad=`#version 300 es
void main(){
  gl_Position=vec4(float((gl_VertexID<<1)&2)*2.-1.,float(gl_VertexID&2)*2.-1.,0.,1.);
}`
const common=`
precision highp float;
precision highp int;
precision highp sampler2D;
uniform vec2 size,cam;
uniform float unit,t;
uniform sampler2D grain;
float N(vec2 p){return textureLod(grain,(p+.5)/256.,0.).r;}
vec3 grass(float n){
  n=clamp(n,0.,1.);
  vec3 c=mix(vec3(.034,.15,.201),vec3(.040,.327,.252),smoothstep(.01,.24,n));
  c=mix(c,vec3(.085,.488,.233),smoothstep(.22,.44,n));
  c=mix(c,vec3(.285,.665,.217),smoothstep(.405,.61,n));
  c=mix(c,vec3(.606,.807,.237),smoothstep(.58,.79,n));
  c=mix(c,vec3(.963,.971,.407),smoothstep(.765,1.,n));
  return c;
}
`
export const terrain=`#version 300 es
`+common+`
uniform sampler2D mask;
uniform vec4 jetA,jetB,foilA,foilB;
uniform vec4 marks[14];
uniform int sites;
uniform vec3 stepA;
uniform vec2 trail,face;
uniform vec4 memory[6];
uniform int countHistory;
layout(location=0) out vec4 soil;
layout(location=1) out vec4 air;
float bed(float z){return 6.4-.385*z+1.06*sin(.32*z+.31)+.31*sin(.84*z+.54);}
float shore(float z){return 1.44+.26*sin(.47*z-.21)+.17*sin(.84*z+.1);}
void cyclone(in vec2 p,in vec4 jet,inout vec2 wind,inout float light,inout float foam,inout float dipped){
  vec2 d=p-jet.xy;
  float r=length(d),u=r/max(.0001,jet.z);
  if(u>1.48)return;
  float spin=sign(jet.w),force=abs(jet.w);
  vec2 v=d/max(.014,r);
  float theta=atan(d.y+.0001,d.x+.0001)*spin;
  float spiral=sin(3.*theta-u*11.+t*5.3);float uneven=N(p*1.66+wind-t*.09);u+=(uneven-.5)*.105;
  float inner=1.-smoothstep(.57,1.11,u+.064*spiral);
  float edge=1.-smoothstep(.014,.41,abs(u-1.09+.094*spiral));
  wind+=(v*.76+vec2(-v.y,v.x)*spin*1.08)*(inner+.42*edge)*force;
  float fringe=cos(theta*3.-u*12.+t*6.5)*.092+sin(theta*6.-u*28.+t*12.)*.058;
  light+=force*((.087+.119*uneven)*edge-(.267-fringe)*inner+.10*(1.-smoothstep(.02,.16,u)));
  dipped=max(dipped,inner*force);
  float wave=abs(fract(r*1.67-t*1.85+.061*spiral+.048*uneven)-.5);
  foam=max(foam,(1.-smoothstep(.038,.108,wave))*min(1.,force*1.18)*(1.-smoothstep(.54,1.4,u)));
}
void main(){
  vec2 pix=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y);
  vec2 p=cam+(pix-size*.5)/vec2(unit,unit*.70);
  vec2 ip=floor(p*22.);
  float g=N(ip),freq=N(p*5.5);
  float shape=N(p*.212+3.57)*.56+N(p*.596)*.30+N(p*1.87)*.14;
  float height=N(p*.711+8.51);
  float canopy=texture(mask,p/80.+.5).a;
  float leaf=step(.76,N(p*4.+vec2(t*.11,0.)))*.134;
  float hazy=N(p*.083+vec2(t*.041,-t*.026)+77.);
  float drift=sin(p.x*.73+p.y*1.14-t*2.16+shape*4.35);
  float gust=sin(p.x*.37+p.y*.76-t*1.78+height*2.);
  vec2 wind=vec2(.134+.13*drift+.083*gust,.066*gust+.033*drift);
  float light=.49+(shape-.5)*.77+.157*(hazy-.45)+.031*drift+.044*gust+.046*(freq-.5);
  light-=canopy*(.363-leaf);
  light-=smoothstep(18.5,27.,length(p))*.18;
  float wet=0.,foam=0.,dipped=0.,scar=0.,burn=0.,rim=0.;
  cyclone(p,jetA,wind,light,foam,dipped);
  cyclone(p,jetB,wind,light,foam,dipped);
  if(foilA.z>.02){cyclone(p,foilA,wind,light,foam,dipped);cyclone(p,foilB,wind,light,foam,dipped);}
  vec2 b=p-stepA.xy;
  float len=length(b);
  light-=.13*(1.-smoothstep(.42,1.58,len))*stepA.z;
  float behind=-dot(b,face),crossing=abs(b.x*face.y-b.y*face.x);
  float tail=(1.-smoothstep(.17,trail.x,crossing))*smoothstep(.1,.7,behind)*(1.-smoothstep(.7,4.7,behind))*trail.y;
  wind+=tail*vec2(b.x*.26,.4);light-=.16*tail;
  for(int j=0;j<6;j++){
    if(j>=countHistory)break;
    vec4 a=memory[j];
    vec2 dist=p-a.xy;
    float r2=dot(dist,dist);
    if(r2>17.0)continue;
    float d=sqrt(r2);
    float strength=1.-smoothstep(.08,1.17,a.z);
    float push=(1.-smoothstep(.27,1.42+a.z,d))*strength;
    wind+=dist*(.44*push);
    light-=(.067+.069*a.w)*push;
    float wave=1.-smoothstep(.009,.079,abs(d-.17-a.z*3.56-.081*(freq-.5)));
    foam=max(foam,wave*strength*.91);
  }
  for(int i=0;i<14;i++){
    if(i>=sites)break;
    vec4 m=marks[i];
    vec2 delta=p-m.xy;float d=length(delta);
    if(d>m.z*2.7)continue;
    float age=max(0.,m.w);
    float head=clamp(age*2.04,0.,1.);
    float r=d/m.z;
    float wave=exp(-abs(r-(1.-(1.-head)*(1.-head))*2.43)*6.)*(1.-head);
    float f=(1.-smoothstep(.22,.73,r+(height-.5)*.21+(g-.5)*.104))*(1.-smoothstep(7.,14.,age));
    scar=max(scar,f);
    burn=max(burn,(1.-smoothstep(.1,2.4,age))*f);
    light+=wave*.68;
    wind+=delta/max(.01,d)*(wave*1.6+(.5*(1.-smoothstep(.0,1.62,r)))*(1.-head));
    foam=max(foam,wave);
    rim=max(rim,(1.-smoothstep(.07,.83,age))*max(0.,1.-r*.52));
  }
  float border=abs(p.x-bed(p.y))-shore(p.y)+(N(5.8*p)-.5)*.136+(g-.5)*.093;
  float reeds=1.-smoothstep(.0,.79,abs(border-.15));
  light+=reeds*.065;
  vec3 base=grass(light-.077+(g-.5)*.087+(freq-.5)*.085);
  if(scar>.002){
    base=mix(base,mix(vec3(.054,.085,.101),vec3(.28,.202,.117),g),scar);
    base+=vec3(.81,.205,.021)*burn*step(.69,g)*(.77+.23*sin(t*11.+20.*freq));
  }
  base+=vec3(.73,.33,.063)*rim;
  if(border<0.){
    wet=1.;
    vec2 uv=p*vec2(4.1,9.71);
    float rip=N(uv+vec2(-t*.77,t*2.61));
    float swirl=N(uv*.36+vec2(-t*.4,t*1.2)+17.2);
    float edge=1.-smoothstep(-.08,.63,-border);
    float depth=clamp(.24+.49*swirl-.37*canopy+.17*rip+.14*edge,0.,1.);
    base=mix(vec3(.029,.133,.228),vec3(.073,.56,.69),depth);
    base=mix(base,vec3(.22,.737,.695),edge*.48);
    base+=vec3(.074,.111,.117)*(step(.76,rip)+step(.76,swirl)*.42);
    if(-border<.092+(freq-.5)*.112)base*=vec3(.45,.68,.62);
    float line=step(.845,rip)*step(.57,swirl);
    float glint=step(.948,N(ip*vec2(.372,1.26)+vec2(t*.1,t*1.37)))*step(.44,rip);
    base=mix(base,vec3(.705,.965,1.),clamp(line*.58+glint+(.67+g*.49)*foam*step(.15,rip),.0,1.));
    base=mix(base,vec3(.696,.958,1.),step(.90,foam)*step(.46,g));
  }
  soil=vec4(base,1.);
  air=vec4(clamp(light+rim*.5,0.,1.),clamp(wind*.26+.5,0.,1.),(1.-wet)*(1.-scar)*(.99-.57*dipped));
}`
export const growth=`#version 300 es
`+common+`
uniform sampler2D field;
uniform float pitch;
uniform int across;
uniform vec2 begin;
flat out vec3 tint;
void main(){
  ivec2 cell=ivec2(gl_InstanceID%across,gl_InstanceID/across)+ivec2(begin);
  vec4 random=texelFetch(grain,cell&255,0);
  vec2 p=(vec2(cell)+random.xy)*pitch;
  vec2 foot=(p-cam)*vec2(unit,unit*.70)+size*.5;
  vec4 f=texelFetch(field,clamp(ivec2(foot.x,size.y-foot.y),ivec2(0),ivec2(size)-1),0);
  bool flower=random.w>.986&&f.a>.71&&random.z>.37;
  if(f.a<.07||random.w<.062){
    gl_Position=vec4(-2.,-2.,0.,1.);tint=vec3(0.);return;
  }
  vec2 wind=(f.gb-.5)*3.846;
  float bend=length(wind);
  float variant=N(p*1.65+3.14);
  float stem=(.088+.231*random.z+.093*variant)*(1.-.31*min(1.,bend));
  stem*=.34+.66*f.a;
  float slope=(random.x-.5)*.093+wind.x*.406;
  float lift=-(stem+wind.y*.274);
  vec2 tip=vec2(slope,lift)*unit;
  float girth=.54+.036*unit*random.y;
  float shade=f.r+(random.z-.5)*.215+(random.x-.5)*.16+(variant-.5)*.156+.060;
  float spec=step(.89,random.z)*step(.31,variant);
  shade+=.094*spec;
  tint=grass(floor(shade*21.)/21.);
  if(flower){
    tip.y-=.07*unit;
    tint=random.x<.26?vec3(.998,.77,.246):random.x<.50?vec3(.84,.816,.994):random.x<.63?vec3(.985,.63,.55):vec3(1.,.979,.762);
    tint*=.73+.43*f.r;
    girth*=1.42;
    foot+=tip;tip=vec2(.016,-.108)*unit;
  }
  vec2 off=gl_VertexID==0?vec2(-girth,.3):gl_VertexID==1?vec2(girth,.085):tip;
  vec2 clip=(foot+off)/size*2.-1.;
  gl_Position=vec4(clip.x,-clip.y,0.,1.);
}`
export const flat=`#version 300 es
precision highp float;
flat in vec3 tint;
out vec4 color;void main(){color=vec4(tint,1.); }`
export const ink=`#version 300 es
precision highp float;
uniform sampler2D image;
uniform vec2 size;
out vec4 color;
void main(){vec2 uv=gl_FragCoord.xy/size;color=texture(image,vec2(uv.x,1.-uv.y));}`
export const finish=`#version 300 es
precision highp float;
uniform sampler2D image;
uniform vec2 size;
uniform float dusk,flash,hit;
out vec4 color;
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  vec3 base=texture(image,uv).rgb;
  float val=dot(base,vec3(.279,.568,.153));
  vec3 grade=mix(base,base*vec3(1.18,.73,.70)+vec3(.056,.016,.197)*(1.-val),dusk);
  vec2 q=uv*(1.-uv);float corner=1.-pow(clamp(q.x*q.y*16.,0.,1.),.29);
  grade=mix(grade,vec3(.017,.071,.106),.50*corner);
  grade+=vec3(.037,.014,-.028)*val*val;
  grade+=vec3(1.,.027,.015)*hit*corner;
  grade+=vec3(.85,.962,1.)*flash;
  color=vec4(grade,1.);
}`
