// Generated from Shared/Mountain.glsl. Do not edit the generated file.
#include <metal_stdlib>
using namespace metal;
// Original alpine illustration. Coordinates have their origin at the top left.
// These same functions are compiled for WebGL 2 and Metal. Do not tune one target alone.
float hash2(float2 p) {
  float3 a=fract(float3(p.x,p.y,p.x)*0.1031);
  float b=dot(a,a.yzx+33.33);
  a+=float3(b);
  return fract((a.x+a.y)*a.z);
}
float ridge(float t){
  float i=floor(t);
  return mix(hash2(float2(i,33.0)),hash2(float2(i+1.0,33.0)),fract(t));
}
float cover(float d,float w){ return 1.0-smoothstep(-w,w,d); }
float band(float value,float a,float b,float w) {
  return smoothstep(a-w,a+w,value)*(1.0-smoothstep(b-w,b+w,value));
}
float capsule(float2 p,float2 a,float2 b,float r) {
  float2 ab=b-a;
  return length(p-a-ab*clamp(dot(p-a,ab)/max(0.001,dot(ab,ab)),0.0,1.0))-r;
}
float orb(float2 p,float2 r){return (length(p/r)-1.0)*min(r.x,r.y);}
float softBox(float2 p,float2 r,float corner){
  float2 d=abs(p)-r+corner;
  return length(max(d,float2(0.0)))+min(max(d.x,d.y),0.0)-corner;
}
float peak(float x){
  return ridge(x*0.006)*0.73+ridge(x*0.017)*0.23+ridge(x*0.091)*0.08+ridge(x*0.32)*0.034;
}
float3 backdrop(float2 p,float pan,float t,float theme){
  float y=p.y;
  float u=p.x+pan*7.5;
  bool gold=theme==1.0;
  bool night=theme==2.0;
  bool jade=theme==3.0;
  float3 high=night?float3(0.052,0.048,0.19):(gold?float3(0.52,0.26,0.38):(jade?float3(0.31,0.52,0.57):float3(0.15,0.39,0.64)));
  float3 low=night?float3(0.83,0.32,0.58):(gold?float3(1.0,0.73,0.39):(jade?float3(1.0,0.96,0.81):float3(0.98,0.82,0.71)));
  float3 farInk=night?float3(0.25,0.15,0.45):(gold?float3(0.72,0.33,0.28):(jade?float3(0.30,0.49,0.43):float3(0.5,0.59,0.72)));
  float3 dark=night?float3(0.075,0.09,0.24):(jade?float3(0.075,0.26,0.24):(gold?float3(0.39,0.17,0.25):float3(0.11,0.26,0.42)));
  float3 ice=night?float3(0.70,0.58,0.95):(jade?float3(0.89,0.93,0.80):float3(1.0,0.92,0.82));
  float h=smoothstep(-40.0,154.0,y);
  float3 c=mix(high,low,h);
  float2 sun=float2(u-688.0,y-81.0);
  float d=length(sun);
  float stripes=abs(sin(y*0.14+sin(u*0.021)*0.3));
  float clouds=smoothstep(0.59,0.88,peak((u+t*3.0+y*1.1)*0.85)+stripes*0.16);
  c=mix(c,low,clouds*0.28);
  c+=float3(1.0,0.61,0.37)*0.48/(1.0+d*d*0.00019);
  c=mix(c,float3(1.0,0.97,0.81),cover(d-26.5,1.0));
  if(night)c+=smoothstep(0.994,1.0,hash2(floor(p*0.6)))*0.43;
  for(int i=0;i<3;i++){
    float f=float(i);
    float x=u+f*180.0+pan*f*2.4;
    float shape=peak(x*(0.57+f*0.15));
    float valley=abs((u-507.0)/507.0);
    float top=130.0+f*19.0-(0.67+0.43*valley)*(shape*92.0+valley*35.0);
    float below=y-top;
    float l=peak((x+below*0.47)*0.57+f*33.0);
    float crag=smoothstep(0.36,0.61,l+ridge(x*0.078+y*0.028)*0.26-shape*0.24);
    float3 base=mix(farInk,dark,f*0.26);
    float3 side=mix(base,low,0.35+crag*0.2);
    float3 mountain=mix(base,side,smoothstep(0.32,0.65,crag));
    float line=7.0+crag*15.0+ridge((x+y*0.65)*0.071)*14.0;
    float cap=cover(below-line,0.9)*smoothstep(0.40,0.66,shape+valley*0.3);
    mountain=mix(mountain,mix(ice,farInk,0.63-crag*0.55),cap*(gold?0.34:0.94));
    mountain=mix(mountain,low,0.39*smoothstep(15.0,73.0,below)+0.10);
    c=mix(c,mountain,cover(-below,0.65));
  }
  for(int i=0;i<2;i++){
    float f=float(i);
    float x=p.x+pan*(15.0+f*8.0);
    float gap=13.0+f*8.0;
    float stem=floor(x/gap);
    float noise=hash2(float2(stem,f+4.0));
    float side=abs(p.x-480.0)/480.0;
    float edge=163.0+f*16.0-44.0*side+ridge(x*0.007)*11.0;
    float height=(9.0+noise*30.0)*(0.52+side)*(1.0+f*0.45);
    float a=(edge-y)/height;
    float xx=abs(fract(x/gap)-0.5)*gap;
    float left=xx-(1.0-a)*height*0.21-1.8*fract(a*4.0);
    float m=max(cover(edge-y,1.0),cover(max(left,(a-1.0)*height),0.6)*smoothstep(-0.05,0.03,a));
    c=mix(c,mix(dark,farInk,0.6-f*0.34+noise*0.07),m);
  }
  return c;
}
float2 projectPoint(float2 obj,float2 cam){
  float k=600.0/max(obj.y-cam.y,0.1);
  return float2(480.0+(obj.x-cam.x)*k,140.0+3.30*k);
}
float3 groundColor(float2 p,float4 eye,float4 targets,float4 rock,float4 prior,float theme,float t,float nearX){
  float inv=max(p.y-140.0,0.001)/3.3;
  float2 pos=eye.zw+float2(p.x-480.0,600.0)/inv;
  float leg=max(1.0,targets.y-prior.y);
  float a=clamp((pos.y-prior.y)/leg,0.0,1.0);
  float center=mix(prior.x,targets.x,a);
  float fork=sin(a*3.14159265);
  float delta=pos.x-center;
  float trailNear=abs(delta-(nearX-rock.x)*fork);
  float supply=abs(delta-(targets.z-rock.x)*fork);
  float path=min(trailNear,supply);
  bool night=theme==2.0;
  float3 base=night?float3(0.145,0.165,0.33):(theme==1.0?float3(0.89,0.55,0.33):(theme==3.0?float3(0.64,0.76,0.64):float3(0.78,0.87,0.94)));
  float3 shadow=night?float3(0.069,0.073,0.18):(theme==1.0?float3(0.52,0.23,0.22):(theme==3.0?float3(0.23,0.43,0.37):float3(0.38,0.56,0.76)));
  float3 light=night?float3(0.32,0.42,0.67):(theme==1.0?float3(1.0,0.81,0.5):(theme==3.0?float3(0.96,0.95,0.83):float3(1.0,0.97,0.90)));
  float rip=sin(pos.x*1.25+pos.y*0.71)+sin(pos.y*3.0+pos.x*0.13)*0.24;
  float slope=ridge(pos.y*0.68+pos.x*0.3)*0.62+ridge(pos.y*0.16-pos.x*0.32)*0.38;
  float amount=smoothstep(0.27,0.97,slope+rip*0.1);
  float3 c=mix(base,light,amount*0.87);
  c=mix(c,shadow,0.44*smoothstep(0.31,0.66,1.0-slope+0.04*rip));
  float aa=max(0.018,0.75/inv);
  float footprint=cover(path-1.43+0.073*rip,aa+0.05);
  float rut=cover(abs(path-0.98)-0.035,aa);
  c=mix(c,shadow,footprint*0.31+0.24*rut);
  float line=cover(abs(path-1.50)-0.055,aa+0.03);
  c=mix(c,light,line*0.86);
  float lane=smoothstep(0.47,0.5,fract(pos.y*0.52))*cover(path-0.037,aa)*cover(pos.y-targets.y,0.2);
  c=mix(c,light,lane*0.65);
  float pond=length(pos-targets.zw);
  float ring=length(pos-targets.xy);
  if(prior.w>0.0) {
    float froth=cover(pond-1.45,aa);
    float wave=0.45+0.35*sin(pond*14.0-t*3.7);
    c=mix(c,mix(float3(0.07,0.57,0.75),float3(0.42,1.0,0.98),wave),froth*0.92);
    c+=float3(0.42,0.87,1.0)*cover(abs(pond-1.44)-0.04,aa)*0.87;
  }
  c=mix(c,float3(1.0,0.64,0.19),cover(ring-1.52,aa)*0.36);
  c=mix(c,float3(1.0,0.39,0.035),cover(abs(ring-1.52)-0.053,aa));
  c+=float3(0.17,0.10,0.025)/(1.0+ring*ring);
  float2 rockDelta=pos-rock.xy;
  float shade=orb(rockDelta+float2(0.87,0.33),float2(3.0,1.6));
  c=mix(c,shadow,cover(shade,0.18)*0.65);
  float mist=1.0-smoothstep(160.0,252.0,p.y);
  return mix(c,mix(base,light,0.26),mist*0.75);
}
float3 stone(float3 c, float2 p,float2 pos,float2 cam,float rad) {
  float z=pos.y-cam.y;
  if(z<1.0||rad<=0.1)return c;
  float k=600.0/z;
  float2 q=(p-projectPoint(pos,cam))/k;
  float w=0.78/k;
  float shape=max(max(abs(q.x)-rad*0.97,abs(q.x+q.y*0.28)*0.85-q.y*0.55-rad*1.09),max(q.y+abs(q.x)*0.13-0.35,abs(q.x-0.16)*0.33-q.y-2.29));
  float3 color=mix(float3(0.14,0.24,0.35),float3(0.29,0.39,0.50),step(-0.9,q.x+q.y*0.41));
  color=mix(color,float3(0.44,0.51,0.60),step(0.5,q.x-q.y*0.15));
  color=mix(color,float3(0.54,0.68,0.80),cover(q.y+1.12+q.x*0.33-0.19*sin(q.x*4.0),w));
  color=mix(color,float3(0.94,0.97,0.99),cover(q.y+1.46+q.x*0.31-0.13*sin(q.x*4.0),w));
  return mix(c,color,cover(shape,w));
}
float3 beacon(float3 c,float2 p,float2 pos,float2 cam,float t,bool refill,float charge) {
  float z=pos.y-cam.y;
  if(z<1.0)return c;
  float k=600.0/z;
  float2 q=(p-projectPoint(pos,cam))/k;
  float w=0.72/k;
  float3 dark=float3(0.14,0.13,0.21);
  float3 light=refill?float3(0.19,0.97,1.0):float3(1.0,0.65,0.14);
  float y=refill?0.77+0.08*sin(t*3.0):1.53;
  if(!refill){
    c=mix(c,dark,cover(softBox(q+float2(0.0,0.69),float2(0.059,0.72),0.028),w));
    c=mix(c,float3(0.48,0.25,0.15),cover(softBox(q+float2(-0.021,0.63),float2(0.023,0.61),0.015),w));
    c=mix(c,dark,cover(softBox(q+float2(0.0,0.12),float2(0.18,0.12),0.055),w));
    c=mix(c,dark,cover(softBox(q+float2(0.0,1.51),float2(0.20,0.30),0.041),w));
    float roof=abs(q.x)*0.61-(q.y+2.02);
    c=mix(c,dark,cover(max(roof,q.y+1.77),w));
    c=mix(c,float3(0.98,0.95,0.82),cover(max(roof+0.008,q.y+1.844),w));
  }
  q.y+=y;
  float vol=refill?abs(q.x)+abs(q.y)*0.74-0.18:softBox(q,float2(0.154,0.217),0.023);
  c=mix(c,light,cover(vol,w));
  c=mix(c,float3(1.0,1.0,0.86),cover(vol+0.058,w));
  float halo=0.25+charge+0.054*sin(t*3.0);
  c+=light*halo/(1.0+dot(q,q)*3.7);
  float a=abs(q.x)+abs(q.y+0.94+0.08*sin(t*4.0))*1.4;
  c=mix(c,light,cover(a-0.12,w));
  return c;
}
float3 pines(float3 c,float2 p,float2 cam,float theme) {
  float3 needles=theme==2.0?float3(0.09,0.08,0.24):(theme==3.0?float3(0.07,0.22,0.2):float3(0.1,0.21,0.31));
  float3 lit=theme==1.0?float3(0.87,0.56,0.26):(theme==2.0?float3(0.53,0.44,0.87):(theme==3.0?float3(0.46,0.63,0.49):float3(0.95,0.97,1.0)));
  float side=p.x<480.0?-1.0:1.0;
  float baseline=floor(cam.y/5.4);
  for(int i=11;i>=1;i--){
    float row=baseline+float(i);
    float h=hash2(float2(row,side*11.4));
    float dx=side*(8.9+4.6*h);
    float dz=row*5.4+2.0*hash2(float2(side,row+2.0));
    float depth=dz-cam.y;
    if(depth<2.4)continue;
    float k=600.0/depth;
    float2 q=(p-projectPoint(float2(dx,dz),cam))/k;
    if(abs(q.x)>8.0||q.y>1.0||q.y< -9.5)continue;
    float ht=2.7+5.7*hash2(float2(row+31.7,side));
    float a=0.72/k;
    float alpha=(1.0-smoothstep(37.0,61.0,depth))*smoothstep(2.4,5.0,depth);
    float castShadow=orb(q+float2(ht*0.38,0.1),float2(0.78*ht,0.17+ht*0.085));
    c=mix(c,needles,cover(castShadow,0.23)*0.26*alpha);
    if(abs(q.x)>2.52||q.y< -ht-0.25||q.y>0.14)continue;
    c=mix(c,needles,cover(softBox(q+float2(0.0,0.55),float2(0.13,0.61),0.03),a)*alpha);
    for(int level=0;level<5;level++){
      float j=float(level);
      float head=ht*(0.45+j*0.135);
      float taper=(1.0-j*0.121);
      float v=(q.y+head)/ht;
      float overhang=abs(q.x)/ht;
      float ragged=sin(52.0*q.x+0.7*j)*0.005+sin(q.x*27.0)*0.012;
      float edge=max(overhang-0.70*v,v-0.355*taper+overhang*0.31+ragged);
      if(edge>0.08)continue;
      float3 light=mix(lit,needles,smoothstep(0.01,0.28,v)*0.47+0.18-0.15*sin(q.x*3.4));
      float snow=max(overhang-0.715*v,v-0.255*taper+overhang*0.23+ragged+0.024*sin(q.x*8.1));
      float3 col=mix(needles,light,cover(snow*ht,a));
      col+=float3(0.10,0.075,0.035)*smoothstep(-0.05,0.15,q.x);
      c=mix(c,col,cover(edge*ht,a)*alpha);
    }
  }
  return c;
}
float3 traveller(float3 c,float2 p,float4 eye,float4 walk,float boost){
  float k=600.0/(eye.y-eye.w);
  float spin=walk.w;
  float flow=sin(spin);
  float t=walk.z;
  float walkAmp=min(1.0,walk.x/3.75);
  float beat=sin(4.05*walk.y)*walkAmp;
  float2 q=(p-projectPoint(eye.xy,eye.zw))/k;
  float w=0.74/k;
  float blur=orb(q+float2(0.13,0.03),float2(0.55,0.135));
  c=mix(c,float3(0.13,0.23,0.4),cover(blur,0.074)*0.42);
  if(abs(q.x)>1.7||q.y>0.3||q.y < -2.4)return c;
  float3 ink=float3(0.066,0.115,0.185);
  float3 red=float3(0.87,0.19,0.12);
  float3 ember=float3(1.0,0.47,0.15);
  float3 warm=float3(1.0,0.83,0.49);
  float3 seam=float3(0.58,0.094,0.12);
  for(int i=0;i<2;i++){
    float f=i==0?-1.0:1.0;
    float2 foot=float2(f*(0.135+beat*0.026)+flow*beat*f*0.23,-0.096-f*beat*0.13);
    c=mix(c,ink,cover(capsule(q,float2(f*0.115,-0.61),foot,0.094),w));
    c=mix(c,float3(0.12,0.25,0.32),cover(capsule(q,foot,foot+float2(0.0,-0.2),0.072),w));
    c=mix(c,ink,cover(softBox(q-foot,float2(0.118,0.102),0.061),w));
    c=mix(c,float3(0.60,0.37,0.20),cover(softBox(q-foot-float2(0.0,0.068),float2(0.105,0.024),0.018),w));
  }
  q.y+=0.064*abs(beat);
  q.x+=flow*q.y*(0.05+0.088*walkAmp);
  for(int i=0;i<2;i++){
    float f=i==0?-1.0:1.0;
    float2 shoulder=float2(f*0.20,-1.04);
    float2 glove=float2(f*(0.34+0.044*beat)+beat*0.07,-0.665+f*beat*0.135);
    c=mix(c,ink,cover(capsule(q,shoulder,glove,0.118),w));
    c=mix(c,f<0.0?seam:red,cover(capsule(q,shoulder,mix(shoulder,glove,0.65),0.11),w));
    c=mix(c,warm,cover(capsule(q,mix(shoulder,glove,0.66),mix(shoulder,glove,0.75),0.103),w));
  }
  float cape=softBox(q+float2(0.0,0.824),float2(0.28+0.125*(q.y+0.83),0.39),0.126);
  c=mix(c,ink,cover(cape-0.016,w));
  c=mix(c,mix(seam,red,smoothstep(-0.30,0.12,q.x)),cover(cape,w));
  c=mix(c,ember,cover(max(cape,q.y+0.49),w)*smoothstep(-0.55,-0.54,q.y));
  float scarfT=clamp((-q.x-0.09)/1.05,0.0,1.0);
  float ribbon=-1.205+(0.185-0.23*walkAmp)*scarfT+sin(t*4.25-scarfT*8.0)*scarfT*0.09;
  float scarf=abs(q.y-ribbon)-(0.091-0.041*scarfT);
  scarf=max(scarf,max(q.x+0.126,-q.x-0.84-0.265*walkAmp-0.079*sin(t*2.85)));
  c=mix(c,ember,cover(scarf,w));
  c=mix(c,warm,cover(scarf+0.034,w)*step(0.53,scarfT));
  float2 hood=q+float2(-0.043*flow,1.405);
  float head=orb(hood,float2(0.329,0.333));
  c=mix(c,ink,cover(head-0.023,w));
  float3 sky=mix(float3(0.09,0.23,0.36),float3(0.22,0.50,0.60),smoothstep(-0.18,0.23,hood.x-hood.y));
  c=mix(c,sky,cover(head,w));
  c=mix(c,float3(0.85,0.88,0.75),cover(max(head+0.008,abs(hood.y+0.061)-0.042),w));
  c=mix(c,warm,cover(orb(hood+float2(0.0,0.344),float2(0.084)),w));
  if(cos(spin)< -0.16){
    float2 visor=hood-float2(0.135*flow,0.043);
    c=mix(c,ink,cover(softBox(visor,float2(0.268,0.126),0.097),w));
    c=mix(c,float3(0.29,0.69,0.79),cover(softBox(visor+float2(0.0,0.03),float2(0.226,0.058),0.05),w));
    c=mix(c,float3(0.86,0.98,1.0),cover(capsule(visor,float2(-0.131,-0.008),float2(-0.064,-0.077),0.023),w));
  }
  c=mix(c,ember,cover(softBox(q+float2(0.0,1.155),float2(0.337,0.089),0.077),w));
  if(cos(spin)>=-0.16){
    float2 pack=q+float2(flow*0.097,0.84);
    c=mix(c,ink,cover(softBox(pack,float2(0.209,0.232),0.069),w));
    c=mix(c,float3(0.47,0.28,0.18),cover(softBox(pack,float2(0.188,0.21),0.048),w));
    c=mix(c,float3(0.79,0.46,0.23),cover(softBox(pack+float2(0.0,0.11),float2(0.186,0.085),0.04),w));
    c=mix(c,warm,cover(softBox(pack+float2(0.0,0.02),float2(0.032,0.053),0.009),w));
    c=mix(c,ink,cover(softBox(pack+float2(0.0,0.225),float2(0.24,0.063),0.05),w));
    c=mix(c,float3(0.28,0.55,0.56),cover(softBox(pack+float2(0.0,0.232),float2(0.229,0.043),0.03),w));
  }
  if(boost>0.0)c+=float3(0.13,0.065,0.008)*cover(cape-0.06,0.15);
  return c;
}
float3 alpineFrame(float2 uv,float4 eye,float4 targets,float4 rock,float4 walk,float4 info,float4 prior,float4 formatData,float4 ahead,float4 backRock) {
  float2 p=uv*float2(960.0,540.0);
  float t=walk.z;
  float3 c=float3(0.0);
  float edge=173.0-14.0*abs(uv.x-0.5)+3.0*sin(p.x*0.021+eye.z*0.1);
  if(p.y<edge+1.0)c=backdrop(p,eye.z,t,info.x);
  if(p.y>edge-1.0){
    bool nextLeg=backRock.z>0.0 && p.y<140.0+1980.0/max(0.1,targets.y-eye.w);
    float3 floorCol=nextLeg?groundColor(p,eye,ahead,backRock,float4(targets.xy,0.0,1.0),info.x,t,backRock.w):groundColor(p,eye,targets,rock,prior,info.x,t,formatData.w);
    c=mix(c,floorCol,smoothstep(edge-1.0,edge+1.0,p.y));
  }
  c=pines(c,p,eye.zw,info.x);
  if(formatData.z>0.5){
    if(backRock.z>0.0){
      c=beacon(c,p,ahead.xy,eye.zw,t,false,0.0);
      c=stone(c,p,backRock.xy,eye.zw,backRock.z);
      c=beacon(c,p,ahead.zw,eye.zw,t,true,0.0);
    }
    if(targets.y>eye.y-0.85||abs(targets.x-eye.x)>0.61)c=beacon(c,p,targets.xy,eye.zw,t,false,info.w);
    if(rock.y>=eye.y)c=stone(c,p,rock.xy,eye.zw,rock.z);
    if(prior.w>0.0&&targets.w>eye.y-0.2)c=beacon(c,p,targets.zw,eye.zw,t,true,0.0);
  }
  c=traveller(c,p,eye,walk,info.z);
  if(formatData.z>0.5&&targets.y<eye.y-0.85){
    float2 arrow=p-float2(480.0+clamp((targets.x-eye.x)*84.0,-360.0,360.0),492.0+sin(4.0*t)*3.0);
    float marker=max(abs(arrow.x)*1.2+arrow.y-12.0,-arrow.y-6.0);
    c=mix(c,float3(0.12,0.13,0.18),cover(marker-3.0,0.85));
    c=mix(c,float3(1.0,0.71,0.08),cover(marker,0.65));
  }
  if(formatData.z>0.5){
    if(rock.y<eye.y)c=stone(c,p,rock.xy,eye.zw,rock.z);
    if(prior.w>0.0&&targets.w<=eye.y-0.2)c=beacon(c,p,targets.zw,eye.zw,t,true,0.0);
  }
  if(prior.z<1.45&&rock.w>0.0){
    float2 d=p-projectPoint(prior.xy,eye.zw);
    float radius=26.0+prior.z*144.0;
    float halo=cover(abs(length(d)-radius)-2.0,2.0);
    c+=float3(1.0,0.60,0.14)*(1.0-smoothstep(0.05,1.45,prior.z))*(halo+0.14);
  }
  for(int i=0;i<2;i++){
    float f=float(i);
    float2 drift=float2(eye.z*21.0+t*(7.0+f*19.0),-t*(16.0+f*30.0)-eye.y*2.4);
    float sz=42.0+f*40.0;
    float2 id=floor((p+drift)/sz);
    float2 center=float2(hash2(id),hash2(id+13.0))*0.84+0.08;
    float d=length((fract((p+drift)/sz)-center)*sz);
    c=mix(c,float3(1.0,0.97,0.89),cover(d-0.68-f*0.74,0.83)*(0.4+f*0.22));
  }
  float vignette=dot(uv-0.5,uv-0.5);
  c*=1.04-0.29*vignette;
  c+=(hash2(floor(p*1.2))-0.5)*0.018;
  return clamp(c,float3(0.0),float3(1.0));
}

vertex float4 summitVertex(uint index [[vertex_id]]) {
  return float4(index==1?3.0:-1.0,index==2?3.0:-1.0,0.0,1.0);
}
fragment float4 summitFragment(float4 position [[position]],constant float4* u [[buffer(0)]]) {
  float2 point=position.xy/u[6].xy;
  return float4(alpineFrame(point,u[0],u[1],u[2],u[3],u[4],u[5],u[6],u[7],u[8]),1.0);
}
