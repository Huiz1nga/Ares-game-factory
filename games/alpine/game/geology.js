// Wind-eroded granite, stratified ice and hanging fog. One tile, sampled in
// metres on the rock faces rather than stretched out in polar map space.
export function frostMap(T,low){
 const n=low?256:512,data=new Uint8Array(n*n*4),buf=new Float32Array(n*n),ridge=new Float32Array(n*n)
 let seed=83017
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let o=0;o<(low?6:7);o++){
   const w=4<<o,tile=Float32Array.from({length:w*w},rnd)
   for(let j=0,k=0;j<n;j++){
     const v=j*w/n,y=v|0,b=v-y,t=b*b*(3-2*b),line=y*w,next=((y+1)%w)*w
     for(let i=0;i<n;i++,k++){
       const u=i*w/n,x=u|0,a=u-x,s=a*a*(3-2*a),p=(x+1)%w
       const noise=((1-t)*((1-s)*tile[line+x]+s*tile[line+p])+t*((1-s)*tile[next+x]+s*tile[next+p]))
       buf[k]+=(noise-.5)*(.51*.679**o)
       ridge[k]+=(.53-Math.abs(noise-.5)*2)*(.57*.617**o)
     }
   }
 }
 for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
   const r=j*n,g=buf[k],dx=buf[r+(i+1)%n]-buf[r+(i+n-1)%n],dy=buf[(k+n)%(n*n)]-buf[(k+n*n-n)%(n*n)]
   const u=x=>Math.max(0,Math.min(255,Math.round(128+x*254)))
   data[k*4]=u(g);data[k*4+1]=u(ridge[k]);data[k*4+2]=u((dx*.68-dy)*7);data[k*4+3]=u((dy*.75+dx)*7)
 }
 const tile=new T.DataTexture(data,n,n,T.RGBAFormat)
 tile.wrapS=tile.wrapT=T.RepeatWrapping; tile.magFilter=T.LinearFilter;tile.minFilter=T.LinearMipMapLinearFilter
 tile.generateMipmaps=true;tile.needsUpdate=true;return tile
}
export function mountainSurface(mat,tile,night,low){
 mat.onBeforeCompile=shader=>{
   shader.uniforms.erosion={value:tile};shader.uniforms.dusk=night
   shader.vertexShader='varying vec3 ridgePos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nridgePos=position;')
   shader.fragmentShader='varying vec3 ridgePos;uniform sampler2D erosion;uniform float dusk;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 p=ridgePos;
     float depth=1./gl_FragCoord.w;
     float chord=atan(p.x,-p.z)*926.;
     vec2 face=vec2(chord-p.y*.19,p.y+.18*chord)+vec2(.054,.009)*length(p.xz);
     vec4 base=texture2D(erosion,face*.00198);
     vec2 wind=vec2(base.g-.5,base.r-.5)*.127;
     vec4 cut=texture2D(erosion,face*vec2(.00671,.0048)+wind);
     vec4 fissure=texture2D(erosion,face*vec2(.017,.0087)+wind*2.4);
     float localShape=dot(cut.ba-.5,vec2(.68,-.52))+dot(fissure.ba-.5,vec2(.42,-.19));
     float breakage=(base.g-.48)*.6+(cut.g-.47)*.83+(fissure.g-.5)*.26;
     vec3 slope=normalize(cross(dFdx(p),dFdy(p)));
     float summit=smoothstep(-51.,179.,p.y+46.*(base.r-.41));
     float slopeSnow=abs(slope.y)*.18;
     vec3 rock=mix(vec3(.033,.056,.101),vec3(.183,.178,.199),summit);
     float n=smoothstep(.034,.68,outgoingLight.g);
     float deposits=smoothstep(.49,.71,n*.63+.017+summit*.134+slopeSnow+breakage*.47);
     float moon=1.-.57*dusk;
     vec3 powder=mix(vec3(.266,.437,.678),vec3(.891,.803,.719),smoothstep(-.23,.68,-slope.x*.6+summit*.39));
     vec3 albedo=mix(rock,powder,deposits)*mix(vec3(1.),vec3(.23,.38,.68),dusk);
     vec3 shaped=mix(outgoingLight*vec3(.77,.88,1.04),albedo,.39)*clamp(.91+localShape*.58+breakage*.3,.51,1.35);
     float lowerFog=1.-smoothstep(-307.,-75.,p.y+104.*(base.r-.4)+32.*(cut.r-.5));
     float sunHaze=exp(-4.91*abs(normalize(p).x+.383));
     vec3 haze=mix(vec3(.41,.532,.757),vec3(1.,.786,.569),sunHaze*.57+.32*lowerFog);
     haze=mix(haze,vec3(.114,.165,.323),dusk*.88);
     float air=.019+.27*smoothstep(523.,2400.,depth)+lowerFog*.42;
     outgoingLight=mix(shaped,haze,clamp(air,0.,.86));
     outgoingLight+=sunHaze*vec3(.139,.071,.037)*moon*(.35+summit);
     #include <opaque_fragment>`)
 }
}
export const glacierShader=`
  if (gorge>.001) {
    float relief=ws.y-p.y*.313;
    float side=sign(u);
    vec2 f=vec2(p.y+ws.y*.24,ws.y-p.y*.21+u*.2);
    vec4 stone=texture2D(erosion,f*.023);
    vec4 ripple=texture2D(erosion,f*vec2(.022,.098)+stone.rg*.12);
    vec4 crack=texture2D(erosion,f*vec2(.117,.047)+stone.gr*.31);
    float fiss=abs(fract((f.x*.078-f.y*.031+stone.r*1.35+ripple.g*.19))-.5);
    float layer=fract(f.y*.54+.86*stone.r+.25*crack.r)*.82;
    float frost=clamp((relief+12.)/46.+stone.g*.44+crack.g*.18,0.,1.);
    vec3 tip=mix(vec3(.127,.322,.461),vec3(.71,.969,1.),frost);
    vec3 deep=mix(vec3(.004,.036,.115),vec3(.009,.224,.411),clamp(.16+ripple.g*.65+stone.r*.49,0.,1.));
    float facet=smoothstep(.24,.83,stone.g+.31*(crack.g-.54)+.146*ripple.r+.21*side);
    vec3 ice=mix(deep,tip,clamp(.24*frost+.35*facet+.16*(ripple.g-.5)+.19*layer,0.,1.));
    ice*=.85+.21*ripple.b+.22*crack.b;
    ice+=tip*(.43*smoothstep(.65,.91,crack.r+stone.b*.19)+.75*(1.-smoothstep(0.,.013,fiss)));
    ice*=.79+.24*smoothstep(.009,.078,fiss);
    float crown=smoothstep(5.,22.,relief+stone.g*10.+ripple.g*4.);
    float clarity=smoothstep(-67.,12.,relief);
    vec3 lit=mix(vec3(.035,.13,.243),mix(ice*(outgoingLight*.75+.285),outgoingLight*.9,crown),.4+.6*clarity);
    outgoingLight=mix(outgoingLight,lit,gorge*(1.-smoothstep(23.,41.,abs(u))));
  }`
