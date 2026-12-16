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
     float depth=length(p.xz);
     float a=atan(p.x,-p.z);
     vec3 viewRay=normalize(p*vec3(1.,.826,1.));
     vec2 plate=vec2(a*1590.-p.y*.18,p.y+a*210.)+vec2(.206,-.129)*depth;
     vec4 flint=texture2D(erosion,plate*vec2(.0088,.0158));
     vec4 cut=texture2D(erosion,plate*vec2(.034,.024)+flint.gr*.12);
     float rough=(cut.g-.51)*.26+(flint.r-.5)*.22+(cut.b-.5)*.175;
     float lit=smoothstep(.47,.92,outgoingLight.r);
     float sunRay=length(viewRay-normalize(vec3(-.363,.113,-.925)));
     float glow=exp(-sunRay*6.84);
     vec3 rock=outgoingLight*(.972+rough);
     rock+=lit*vec3(2.68,.49,.048)*max(0.,outgoingLight.r-outgoingLight.b*.83);
     float fold=1.-smoothstep(-310.,-115.,p.y+flint.g*22.);
     float mist=.02+fold*.085+.069*smoothstep(1490.,2700.,depth);
     vec3 valley=mix(rock,vec3(.159,.288,.469),mist);
     valley+=vec3(1.,.548,.215)*(.16*glow+.44*exp(-sunRay*16.));
     outgoingLight=mix(valley,valley*vec3(.29,.426,.66)+vec3(.008,.015,.043),dusk);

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
