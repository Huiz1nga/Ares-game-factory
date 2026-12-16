import * as T from 'three'
import {Kit,mat} from './geo.js'

// Keep the largest distinct strikes as paint-space stamps. Work from the
// recorded prefix of the impact log so that old replay frames never inherit
// a future scrape. A repeated scrape on the same rail deepens the first one.
const limit=12
export function strikeList(events,count,until=Infinity){
 const result=[]
 for(let i=0;i<count;i++){
   const h=events[i]
   if(!h||h.t>until)continue
   const near=result.find(k=>(k.x-h.x)**2+1.5*(k.y-h.y)**2+(k.z-h.z)**2<.134)
   const d=Math.min(1,h.d)
   if(near)near.d=Math.min(1,Math.max(near.d,d)+.33*Math.min(near.d,d))
   else result.push({...h,d})
 }
 return result.sort((a,b)=>b.d-a.d).slice(0,limit)
}
export function finishDamage(){
 const marks={value:Array.from({length:limit},()=>new T.Vector4())},count={value:0}
 let cache,cutoff,revision=-1
 return {
  update(log,n,until){
   if(log===cache&&n===revision&&until===cutoff)return
   cache=log;revision=n;cutoff=until
   const hits=strikeList(log,n,until)
   count.value=hits.length
   hits.forEach(({x,y,z,d},i)=>marks.value[i].set(x,y,z,d))
  },
  compile(s){
   s.uniforms.scars=marks;s.uniforms.scarCount=count
   // P is the undeformed, metre-scale body coordinate on all four models.
   // st is its existing dominant-plane projection. Neither moves relative
   // to a panel when the panel crushes, or is torn from its mount.
   s.fragmentShader='uniform int scarCount; uniform vec4 scars['+limit+'];\n'+s.fragmentShader
   s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',`
     float dentField=0.,cleanMetal=0.,scarScuff=0.,tear=0.,splinter=0.;
     vec2 creaseGrad=vec2(0.);
     if(scarCount>0){
       float impactWeight=0.;
       vec3 closest=vec3(0.);
       for(int i=0;i<${limit};i++){
         if(i>=scarCount) break;
         vec4 hit=scars[i];
         vec3 delta=P-hit.xyz;
         vec3 shape=delta*vec3(1.10,1.83,.969);
         float radiusM=.368+1.116*sqrt(hit.w);
         float strength=(1.-smoothstep(.02,1.,dot(shape,shape)/(radiusM*radiusM)))*min(1.,.28+hit.w*1.21);
         if(strength>impactWeight){impactWeight=strength;closest=delta;}
       }
       dentField=max(impactWeight,crush*.73);
       vec2 lineUV=vec2(st.x,st.y+.056*st.x+.023*sin(st.x*3.8));
       vec3 strip=texture2D(grit,lineUV*vec2(.012,.139)).rgb;
       vec3 chip=texture2D(grit,st*.052).rgb;
       vec3 metal=texture2D(grit,st*.162).rgb;
       float ridge=dot(closest,vec3(.54,1.22,.75))*37.+3.3*chip.r;
       float jag=.38*(chip.b-.5)+.26*(metal.g-.5);
       float paintCut=dentField+jag+.35*(strip.r-.5);
       float track=smoothstep(.40,.68,strip.g+metal.r*.16);
       scarScuff=smoothstep(.162,.49,paintCut)*(.57+.4*track);
       cleanMetal=smoothstep(.431,.699,paintCut+.149*track);
       tear=smoothstep(.74,.97,paintCut+.07*cos(ridge))*(1.-.8*track);
       creaseGrad=dentField*(vec2(.1,.27)*cos(ridge)+.18*(chip.xy-.5));
       float ray=atan(closest.y+.0001,closest.x+.76*closest.z)*2.39;
       float hair=abs(fract(ray+.081*chip.r+.031*metal.g)-.5);
       splinter=(1.-smoothstep(.011,.082,hair))*smoothstep(.19,.58,dentField);
       vec3 primer=vec3(.17,.126,.092)*(.6+chip.r*.72);
       vec3 sheet=mix(vec3(.091,.084,.082),vec3(.84,.75,.61),strip.g);
       diffuseColor.rgb=mix(diffuseColor.rgb,primer,scarScuff*.88);
       diffuseColor.rgb=mix(diffuseColor.rgb,sheet,cleanMetal);
       roughnessFactor=mix(roughnessFactor,.68-.37*track,scarScuff);
       metalnessFactor=mix(metalnessFactor,.73,cleanMetal);
     }
     #include <normal_fragment_begin>
     normal=normalize(normal+vec3(creaseGrad,.0));
   `).replace('#include <opaque_fragment>',`
     if(scarCount>0){
       float scraped=cleanMetal*(.27+.49*step(.18,abs(creaseGrad.y)));
       outgoingLight=mix(outgoingLight,env*vec3(.64,.61,.56)+vec3(.068,.05,.032),scraped);
       outgoingLight*=1.-.91*tear;
       if(fs.r<.099)outgoingLight=mix(outgoingLight,vec3(.67,.78,.82),splinter*.9);
       if(fs.b>.12)outgoingLight*=1.-.974*smoothstep(.29,.59,dentField);
     }
     #include <opaque_fragment>
   `)
  }
 }
}

// A sheared hub leaves the inboard stub, backing plate, turned brake disc,
// studs, a rusty caliper and a bent tie rod. Wheel space has +X outboard.
export function stubGeometry(){
 const k=new Kit(),steel=mat(0x847a70,.41,.67),black=mat(0x252323,.45,.37)
 const oxide=mat(0x9a4423,.59,.48),cut=mat(0xf3d7af,.25,.74)
 const cyl=new T.CylinderGeometry(1,1,1,24)
 const ring=(x,r,w,m,y=0,z=0)=>k.solid(cyl,[x,y,z],[r,w,r],m,[0,0,Math.PI/2])
 ring(-.5,.18,1.04,black);ring(-.12,.55,.063,black)
 ring(-.08,.493,.094,steel);ring(-.029,.414,.017,black);ring(-.022,.397,.022,steel);ring(-.012,.31,.095,oxide)
 ring(.058,.176,.118,black);ring(.13,.114,.064,cut)
 for(let i=0;i<6;i++){
   const a=i*Math.PI/3
   ring(.081,.037,.12,steel,.225*Math.sin(a),.225*Math.cos(a))
 }
 k.box(-.041,.062,.427,.287,.33,.186,oxide,[.21,0,0])
 k.beam([-.24,.21,-.17],[-.88,.77,-.28],.146,.146,steel,true)
 k.beam([-.18,.08,.18],[-.77,-.37,.48],.098,.098,black,true)
 cyl.dispose()
 return k.geometry()
}
