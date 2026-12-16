// Orthographic view. X east, Y vertical, Z south. All passes use the same basis.
const header=`#version 300 es
precision highp float;
precision highp int;
uniform vec2 cam, size;
uniform float scale, time, route, dim;
uniform highp sampler2D grain, shade;
uniform vec4 tracks[48], scars[32];
uniform int nt,ns,nf;
uniform vec3 flowField[28];
uniform vec4 hero;
float n(vec2 p){return textureLod(grain,(p+.5)/256.,0.).r;}
vec4 screen(vec3 w){
 vec3 d=w-vec3(cam.x,0.,cam.y);
 return vec4(vec2(d.x,d.y*.8-d.z*.6)*2.*scale/size,-(d.z*.8+d.y*.6)/50.,1.);
}
vec2 sun(vec3 w){return (w.xz+vec2(.64,.65)*w.y-cam)/48.+.5;}
float shadow(vec3 p){return textureLod(shade,sun(p),0.).r;}
float road(vec2 p){return p.y+3.65+.34*p.x-.48*sin(p.x*.28)-route*6.4;}
vec3 field(vec2 p){
 float d=abs(road(p))+(n(p*4.)-.5)*.15;
 vec2 q=p+vec2(.57,-.52)*n(p*1.3)+.264*vec2(n(p*4.7),n(p*3.1+7.));
 float b=step(.74,n(floor((q+vec2(2.1,-1.9))/vec2(12.6,9.73))+22.));
 // Break up plot boundaries with shallow tongues of ripe grain and fallow ground.
 float hummock=n(p*.32+17.)+.44*n(p*.79)+.26*n(p*2.65);
 vec2 edge=vec2(abs(q.x),abs(q.y+1.6))+(hummock-.85)*2.7;
 b*=smoothstep(8.9,11.4,max(edge.x*.84,edge.y));
 float north=smoothstep(11.54,13.28,-q.y+2.56*(hummock-.82))*(1.-smoothstep(16.2,18.8,-q.y));
 float east=smoothstep(9.8,11.6,q.x)*(1.-smoothstep(16.,17.3,q.x))*smoothstep(-2.9,-1.3,q.y);
 b=max(b,max(north,east));
 b=max(b,.62*smoothstep(.99,1.39,hummock+.14*(n(p*.13)-.5)));
 float v=n(p*.37+14.)*.72+n(p*.8+17.)*.19+n(p*2.4)*.09;
 v=max(v,1.-smoothstep(.42,2.24,length((p-vec2(6.,3.))*vec2(.76,1.05))));
 float trim=1.-smoothstep(.601,.745,v+.078*(n(p*1.44+21.)-.5));
 return vec3(d,b,trim);
}
vec3 palette(float l,float green){
 vec3 lo=mix(vec3(.336,.151,.032),vec3(.029,.176,.109),green);
 vec3 mid=mix(vec3(.924,.588,.158),vec3(.14,.40,.138),green);
 vec3 hi=mix(vec3(1.103,.954,.508),vec3(.65,.78,.224),green);
 return mix(mix(lo,mid,clamp(l*1.91,0.,1.)),hi,clamp((l-.52)*2.08,0.,1.));
}
vec4 wake(vec2 p){
 p+=(vec2(n(p*3.1),n(p*2.7+17.))-.5)*.22;
 vec2 a=p-hero.xy;
 float stiffness=n(p*.94+17.)*.67+n(p*2.64)*.33;
 float len=length(a)+.127*(n(p*2.1)-.5);
 float power=hero.z*(1.-smoothstep(.15,hero.w,len));
 vec2 wind=a/max(.18,len)*power;
 vec2 trailWind=vec2(0.);
 float weight=0.;
 float burn=0.;
 for(int i=0;i<48;i++){
  if(i>=nt)break;
  vec4 m=tracks[i];vec2 diff=p-m.xy;
  float r2=dot(diff,diff);
  if(r2<m.w*m.w){
   // Small groups flex and rise at different rates after a passing foot or blast.
   float rest=clamp(m.z+.38*(stiffness-.5)*sin(3.14159*min(1.,m.z)),0.,1.5);
   float k=(1.-smoothstep(.025,1.,r2/(m.w*m.w)))*rest;
   float wgt=k*k*k;
   vec2 lean=diff*inversesqrt(.13+r2);
   if(i<nf){
    vec3 sweep=flowField[i];
    if(dot(sweep.xy,sweep.xy)>.5){
     vec2 side=vec2(sweep.y,-sweep.x);
     float sideDist=dot(diff,side);
     // Part stalks to both sides. Momentum carries the tips aft, then they rebound.
     float travel=abs(sideDist)/m.w;
     float age=max(0.,sweep.z-.143*travel);
     float spring=exp(-age*2.18)*sin(age*12.4+stiffness*2.7);
     float sweepOut=smoothstep(-.073,.071,sweep.z-.143*travel);
     float rim=1.-smoothstep(.0,.25,abs(travel-.57-.15*spring));
     lean=side*clamp((sideDist+.095*(stiffness-.5))*3.48,-1.,1.)*(.98+.46*spring)-sweep.xy*(.39+.33*spring);
     k*=mix(.3,1.,sweepOut)*(.79+.27*stiffness+.19*rim+.108*spring);
     wgt=k*k*k;
    }
   }
   trailWind+=lean*wgt;
    weight+=wgt;
    power=max(power,k);
  }
 }
 if(weight>.001){
   float u=smoothstep(.005,.48,weight);
   wind=mix(wind,trailWind*inversesqrt(.057+dot(trailWind,trailWind))*power,u);
 }
 for(int i=0;i<32;i++){
  if(i>=ns)break;
  vec4 s=scars[i];vec2 diff=(p-s.xy)/s.z;
  if(dot(diff,diff)>8.)continue;
  float r=length(diff),u=min(1.,s.w*1.5);
  float k=(1.-smoothstep(.4,1.6,r))*.76+(1.-smoothstep(.01,.54,abs(r-2.22*sqrt(u))))*(1.-u);
  if(k>power){power=k;wind=diff/max(r,.1)*k;}
  burn=max(burn,1.-smoothstep(.36,1.12,r+(n(p*6.)-.5)*.37));
 }
 float curl=(n(p*1.33)-.5)*1.12+sin(p.x*1.4+p.y*2.6+time*1.2)*.28;
 wind+=vec2(-wind.y,wind.x)*curl;
 wind+=vec2(.164,-.086)*smoothstep(.56,1.05,power);
 wind+=vec2(.19,-.14)*sin(11.*power+stiffness*4.)*power*(1.-min(1.,power));
 return vec4(wind,power,burn);
}
`
export const quad=header+`
out vec2 world;
void main(){
 vec2 a=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
 world=cam+a*size/scale*vec2(.5,-.8333333);
 gl_Position=vec4(a,.86,1.);
}`
export const ground=header+`
in vec2 world;out vec4 outColor;
void main(){
 if(route<0.){
  vec2 a=world-hero.xy;
  vec2 uv=abs(fract(a+.5)-.5);
  float r=length(a),w=1./scale;
  vec3 base=vec3(.057,.083,.139)+vec3(.092,.141,.179)*exp(-r*r*.039);
  base+=.034*step(min(uv.x,uv.y),.52*w);
  float t=atan(a.y,a.x);
  float ring=step(abs(r-2.24),.82*w)+step(abs(r-2.38),.075)*step(.925,fract(t*15.2788));
  base+=ring*vec3(.23,.39,.42)+vec3(.095,.074,.045)*step(abs(r-2.47),.017)*step(.74,sin(t*4.));
  outColor=vec4(base*(1.-.57*shadow(vec3(world.x,0.,world.y))),1.);return;
 }
 vec2 p=world;vec3 f=field(p);
 float g=n(floor(p*37.)),m=n(p*5.),d=f.x;
 vec3 base=palette(.166+.38*g+.19*m,f.y);
 base=mix(vec3(.31,.294,.154)+.27*g,base,f.z);
 if(d<1.49){
  base=vec3(.23,.35,.096)+vec3(.33,.33,.1)*m+.11*g;
  if(d<.99){
   float strip=abs(abs(road(p))-.54);
   base=vec3(.38,.395,.412)+(.10*m+.10*g+.1*n(p*1.25)-.17);
   base+=.075*(1.-smoothstep(.02,.19,strip));
   base*=.76+.24*smoothstep(.0,.14,.99-d);
   if((d<.041&&fract(p.x*.67)<.49||abs(d-.88)<.022)&&m>.23)base+=.33;
   if(abs(n(p*vec2(1.8,1.1)+m*.32)-.49)<.034&&g>.30)base*=.66;
  }
 }
 vec4 w=wake(p);
 base*=1.-.26*w.z;
 base=mix(base,vec3(.108,.078,.088)+.12*g,w.w);
 base*=1.-shadow(vec3(p.x,0.,p.y))*.53;
 outColor=vec4(base*(1.-dim),1.);
}`
export const blades=header+`
uniform vec2 origin;
uniform int cols;
uniform float pitch;
out vec3 color;
void main(){
 ivec2 id=ivec2(gl_InstanceID%cols,gl_InstanceID/cols)+ivec2(origin);
 vec4 rand=texelFetch(grain,id&255,0);
 vec2 p=(vec2(id)+rand.xy)*pitch;
 vec3 f=field(p);
 if(f.x<.97){gl_Position=vec4(-2.,0.,0.,1.);color=vec3(0.);return;}
 vec4 w=wake(p);
 float verge=1.-smoothstep(1.24,1.63,f.x);
 float green=max(f.y,verge);
 float plot=n(p*.49);
 float lane=n(p*vec2(.18,.33)+2.64);
 vec2 along=vec2(.918,.396);
 float phase=dot(p,along)+2.57*(lane-.5)+.88*(plot-.5);
 float furl=n(p*.57+vec2(31.,17.));
 float crosswind=dot(p,vec2(-along.y,along.x));
 float transit=time*2.19+.78*sin(time*.61);
 float crest=n(vec2((phase-transit)*.247,crosswind*.114-.052*time));
 float surge=smoothstep(.34,.829,crest);
 float tail=n(vec2((phase-transit+.68)*.247,crosswind*.114-.052*time));
 // Noise transported by prevailing wind; separate gust fronts from the faster tips.
 vec2 stream=vec2((phase-transit)*.46,crosswind*.31-.125*time);
 float bend=n(stream+.73*n(p*.266))-.5;
 float front=n(stream*1.58+.316*n(p*1.26)+vec2(.0,time*.15));
 float zone=smoothstep(.26,.88,n(p*.248+vec2(4.3,1.6)));
 float stalk=n(p*2.43);
 float tuft=n(p*1.26+131.);
 float flicker=n(p*3.86-vec2(1.65,.66)*time);
 // Taller heads lean later than the wave's leading edge. Broad and short gusts cross.
 float ripple=sin(phase*2.53+crosswind*.71-time*4.83+furl*3.65);
 float gust=.63*surge+.37*smoothstep(.02,.73,bend+front*.47);
 float backwash=n(vec2((crosswind+phase*.31-time*.83)*.36,phase*.13+11.));
 float cluster=n(p*2.01+vec2(1.3,7.6)+.74*furl);
 float local=n(p*4.73+.48*cluster);
 float thicket=n(p*1.04+vec2(.33,.6)*stalk);
 float rake=n(vec2(p.x*.91+p.y*.4,p.y*.72)-time*.4);
 float seed=rand.w*.6+rand.y*.4;
 float wind=.53*bend+.81*gust-.096+(tuft-.5)*.27
 +.23*(crest-tail)+.153*sin(phase*1.62-crosswind*.57-time*3.15+plot*2.2)+.115*(flicker-.5);
 float a=.044+wind*.49+(.5-rand.w)*.246+.174*(stalk-.5)+.23*(rake-.5)
   +.37*(cluster-.5)+.205*(backwash-.5)+.082*ripple;
 float stubble=step(f.z+.08,rand.w);
 float meadow=smoothstep(.49,.84,n(p*.27+7.)*.66+plot*.34);
 green=max(green,max(meadow*.67,zone*.28));
 float lush=(.115+.885*f.z)*(1.-verge*.54);
 float stand=smoothstep(.23,.90,.61*furl+.39*n(p*.77+.48*tuft));
 float wild=n(p*2.36+.63*cluster+57.);
 float mature=(1.-green)*smoothstep(.26,.89,f.z);
 float h=(.149+.397*rand.z+.125*plot+.176*tuft+.19*thicket+.168*(stalk-.5)
  +.264*(cluster-.5)+.169*(local-.5))*lush*(1.-w.w*.94);
 h=clamp(h*(1.+.276*(stand-.28)*mature)+.106*(wild-.52)*lush,.032,1.34);
 float gloss=smoothstep(.035,.26,crest-tail);
 float softness=smoothstep(.12,.89,h);
 float l=.428+.145*(wild-.5)+(rand.z-.5)*.534+(rand.x-.5)*.36+(plot-.5)*.327+wind*.038+.107*gust-.18*w.z+.117*gloss
 +.232*(cluster-.5)+.209*(local-.5)+.063*ripple*gust+.106*(backwash-.5)
 +.333*(stalk-.5)+.117*meadow+.184*(tuft-.5)+.226*(thicket-.5)+.166*(lane-.5);
 if(stubble>.5)l+=.13;
 float sway=min(1.,w.z);
 vec2 flow=vec2(a,.175*(tuft-.5)+wind*.173+.213*(rake-.5)+.47*(backwash-.5)-.23*(cluster-.5))*(.63+.77*softness);
 // Keep the stalk rooted and conserve most of its length as the head bends.
 vec2 tangent=flow*(1.-sway*.77)+w.xy*.97;
 float bend2=dot(tangent,tangent);
 float inv=inversesqrt(1.+bend2);
 vec3 v=h*vec3(tangent.x*inv,inv*(1.-sway*.77),tangent.y*inv);
 v.xz+=h*(w.xy*.32+flow*.11*(1.-sway));
 float j=float(gl_VertexID);
 float u=float(gl_VertexID/2);
 // Wheat has a narrow neck, a plump ear and a pointed awn. Bend the head
 // a little later than its stem to keep the wave lively at grazing angles.
 float height=u==0.?0.:u==1.?.49:u==2.?.733:u==3.?.89:1.;
 float width=(.0074+rand.y*.013)*(u==2.?1.03:u==3.?mix(.81,1.73+seed*1.04,mature):u==4.?.18:1.);
 vec3 pos=vec3(p.x,0.,p.y)+height*v;
 pos.xz-=v.xz*(height-height*height)*(.88-.51*sway);
 pos.xz+=along*h*height*height*height*(.145*(tail-crest)+.073*(flicker-.5))*(1.-sway);
 pos.xz+=along*h*height*height*(height-.59)*(.4*(rand.x-.5)+.23*(front-.5)-.27*ripple)*softness*(1.-sway);
 pos.y+=h*.31*(height-height*height)*min(1.,abs(wind)+sway);
 pos.y-=h*height*height*height*.105*length(flow);
 float lag=.37*sin(time*4.62-phase*1.77-2.36*furl)+.63*(rand.w-.5);
 pos.xz+=(along*(lag-.27*wind)+vec2(0.,.31*(wild-.5)))*h*.233*mature*(1.-sway)*smoothstep(.65,1.,height);
 pos.x+=(mod(j,2.)*2.-1.)*width;
 gl_Position=screen(pos);
 float light=1.-shadow(pos)*.49;
 color=palette(l+height*.553-.409,green);
 if(u>=2.&&green<.68){
   float ear=.23*(rand.w-.5)+.128*gust+.064-.132*sway+.107*gloss+.067*(cluster-.5);
   if(seed>.66)ear+=.134;
   ear+=u==2.?-.122:u==3.?.068:.11;
   color=mix(color,palette(l+ear,green*.77),.79);
   if(rand.z<.32)color*=.68+.25*rand.z;
   if(rand.x>.944)color=mix(color,vec3(1.,.847,.409),.44);
 }
 if(height==1.&&rand.w>.975)color=rand.w>.995?vec3(.83,.61,.97):vec3(1.,.96,.61);
 if(verge>.5&&rand.z>.56)color=mix(color,vec3(.96,1.,.46),height*.67);
 if(f.z<.29&&rand.z>.52){
   color=mix(color,vec3(.58,.754,.297),height*.85);
   if(rand.y>.83&&height>.73)color=vec3(.98,.937,.657);
 }
 if(rand.w>.989&&rand.x>.65&&height>.74)color=rand.x>.82?vec3(.99,.79,.79):vec3(.81,.63,.95);
 color*=light*(1.-w.w*.82)*(1.-dim);
}`
export const herbs=header+`
uniform vec2 origin;
uniform int cols;
uniform float pitch;
out vec3 color;
void main(){
 ivec2 id=ivec2(gl_InstanceID%cols,gl_InstanceID/cols)+ivec2(origin);
 vec4 rnd=texelFetch(grain,(id+31)&255,0);
 vec2 p=(vec2(id)+rnd.xy)*pitch;
 vec3 soil=field(p);
 float verge=1.-smoothstep(1.14,1.97,soil.x);
 float clump=n(p*.724+59.)*.71+n(p*1.86+41.)*.29;
 float open=max(verge,max(soil.y*.73,1.-soil.z));
 float stand=smoothstep(.54,.79,clump);
 float density=clamp(.032+.53*stand+.62*open,0.,.95);
 if(soil.x<1.01||rnd.z>density){gl_Position=vec4(-2.,-2.,0.,1.);color=vec3(0.);return;}
 vec4 pressure=wake(p);
 int l=gl_VertexID/6,i=gl_VertexID%6;
 float left=(i==0||i==2||i==3)?-1.:1.;
 float t=(i==0||i==1||i==4)?0.:1.;
 float a=rnd.x*6.28+2.39*float(l);
 vec2 radial=vec2(cos(a),sin(a));
 float wave=n(vec2(dot(p,vec2(.92,.39))*.26-time*.54,p.y*.146))-.38;
 vec2 air=vec2(.14+.49*wave,.106+.13*wave)+.074*sin(a+time*2.9+p.y);
 float pressed=min(1.,pressure.z);
 vec2 bend=mix(air,pressure.xy,.94*pressed);
 float strength=(1.-.87*pressed)*(1.-.91*pressure.w);
 float shadeStem=n(p*1.25+16.);
 float size=.62+.55*rnd.y+.19*stand;
 float height=size*(.24+.18*rnd.x+.387*stand+.22*soil.z)*(1.-.36*verge);
 float bloom=n(p*.89+vec2(41.7,51.16));
 vec3 v=vec3(p.x,0.,p.y);
 if(l<4){
   float w=.035+.031*rnd.y;
   float leafLen=size*(.13+.093*rnd.w);
   v.xz+=radial*t*leafLen+bend*t*height*.47+vec2(-radial.y,radial.x)*left*w*(1.-.86*t);
   v.y=.018+height*strength*(.22+.126*float(l))*t;
   color=mix(vec3(.104,.224,.051),vec3(.56,.69,.148),.61*t+.33*shadeStem);
 }else{
   bool flowers=(rnd.w<.12+.42*open+.19*stand);
   float stem=flowers?height*1.25:height*.941;
   if(l==4){
    v.xz+=bend*t*stem;
    v.y=.012+stem*strength*t;v.x+=left*.0104;
    color=mix(vec3(.18,.26,.043),vec3(.58,.688,.173),t);
   }else{
    v.xz+=bend*stem;
    v.y=.013+stem*strength;
    float r=(flowers?.034:.021)*size;
    v.x+=left*r*(.64+t*.47)+(t-.5)*.038*wave;
    v.y+=(t-.5)*r*(flowers?1.38:3.96);
    vec3 petals=bloom<.29?vec3(.99,.172,.056):bloom<.49?vec3(.96,.76,.18):
        bloom<.82?vec3(1.,.984,.765):vec3(.59,.59,1.);
    color=flowers?mix(petals*.66,petals*1.22,t):mix(vec3(.392,.46,.096),vec3(.88,.858,.359),t);
   }
 }
 gl_Position=screen(v);
 color*=(1.-.51*shadow(v))*(1.-.83*pressure.w)*(1.-dim)*(1.-.23*pressed);
}`
export const simple=header+`
in vec3 color;out vec4 outColor;
void main(){outColor=vec4(color,1.);}`
// Stable screen-door coverage. The depth test keeps the blue silhouette behind
// intervening armour. Dither cells are fixed in the world as the camera tracks.
export const armour=header+`
in vec3 color;
in vec2 cell;
flat in float coverage;
out vec4 outColor;
void main(){
 if(coverage<1.){
   vec2 pixel=floor(cell);
   float d=fract(52.982*.5*fract(dot(pixel,vec2(.06711056,.00583715))));
   float mesh=mod(pixel.x+pixel.y,2.);
   if(coverage<.46*mesh+.54*d)discard;
 }
 outColor=vec4(color,1.);
}`
export const block=header+`
layout(location=0)in vec3 vertex;
layout(location=1)in vec3 norm;
layout(location=2)in vec3 center;
layout(location=3)in vec3 ax;
layout(location=4)in vec3 ay;
layout(location=5)in vec3 az;
layout(location=6)in vec4 dye;
layout(location=7)in vec3 cut;
layout(location=8)in vec4 profile;
uniform int casting;
out vec3 color;
out vec2 cell;
flat out float coverage;
void main(){
 coverage=1.;cell=vec2(0.);
 mat3 M=mat3(ax,ay,az);
 vec3 sz=max(vec3(length(ax),length(ay),length(az)),vec3(.0001));
 vec3 v=vertex+cut*profile.x*min(sz.x,min(sz.y,sz.z))/sz;
 v.xz*=1.+v.y*profile.yz;
 v.z+=profile.w*v.y;
 vec3 p=center+M*v;
 if(casting==1){
  gl_Position=mod(dye.a,2.)>=1.?vec4(-2.,-2.,0.,1.):vec4(sun(p)*2.-1.,0.,1.);
  color=vec3(1.);return;
 }
 gl_Position=screen(p);
 vec3 N=norm;
 N.y-=(norm.x*vertex.x*profile.y*sz.x+norm.z*(vertex.z*profile.z+profile.w)*sz.z)/sz.y;
 vec3 normal=normalize(M*(N/sz));
 float diff=dot(normal,normalize(vec3(-.64,1.,-.65)));
 float l=.797+.38*diff+.079*normal.y;
 if(dye.a<0.){
  coverage=-dye.a;
  cell=vec2(p.x,p.z*.6-p.y*.8)*scale;
  float rim=1.-abs(dot(normal,vec3(0.,.6,.8)));
  float tone=clamp(.26*dye.r+.67*dye.g+.07*dye.b,0.,1.);
  color=mix(vec3(.162,.372,.864),vec3(.47,.749,1.),.23+tone*.45+.16*diff)
    +pow(rim,3.)*vec3(.36,.27,.21);
  return;
 }
 if(casting==2){color=dot(normal,vec3(.4,.7,.5))<-.1?vec3(.15,.155,.225):vec3(.91,.969,1.);return;}
 color=dye.rgb*vec3(l,l*.975+.022,l*.8+.16)+vec3(.014,.022,.055)*(1.-diff);
 color*=.73+.27*smoothstep(0.,.57,p.y);
 color=mix(color,dye.rgb*1.18,min(1.,mod(dye.a,2.)));
 if(dye.a<2.)color*=1.-dim;
 else {
  float spec=pow(clamp(dot(normal,normalize(vec3(-.43,1.,.35))),.0,1.),12.);
  color+=vec3(.25,.25,.28)*spec+vec3(.05,.073,.122)*pow(1.-abs(dot(normal,vec3(.0,.6,.8))),4.);
 }
}`
