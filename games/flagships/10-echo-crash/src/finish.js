import * as T from 'three'
import {V} from './geo.js'
// Separate sharp reflection probe for automotive surfaces. It excludes the fleet
// and reflective ground, avoiding recursive sampling and shadow-map regeneration.
export class Finish {
 constructor(tex,low){
   const target=this.target=new T.WebGLCubeRenderTarget(low?128:384,{type:low?T.UnsignedByteType:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
   this.eye=new T.CubeCamera(.35,1000,target)
   this.prev=V(3000,0,0);this.side=0;this.low=low
   const m=this.mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
   m.envMapIntensity=.7
   m.onBeforeCompile=s=>{
     s.uniforms.grainMap={value:tex};s.uniforms.surround={value:target.texture}
     s.vertexShader='attribute vec3 surface; varying vec3 trim,objectPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntrim=surface;objectPos=position;')
     s.fragmentShader=`
       varying vec3 trim,objectPos;
       uniform sampler2D grainMap;
       uniform samplerCube surround;
       // One cell holds a small displaced bead. Coverage fades below the pixel footprint.
       vec4 bead(vec2 uv,float size){
         vec2 st=uv*size;
         vec4 random=texture2D(grainMap,(floor(st)+.5)/512.);
         vec2 p=fract(st)-.5+(random.rg-.5)*.57;
         float d=length(p),r=.026+.153*pow(random.b,3.);
         float aa=clamp(length(fwidth(st))*.33,.003,.18);
         float coverage=(1.-smoothstep(r-aa,r+aa,d))*smoothstep(.43,.7,random.a)*(1.-smoothstep(.51,1.5,length(fwidth(st))));
         return vec4(p/max(r,.001)*coverage,coverage,coverage*(1.-smoothstep(.015,.07+aa,length(p-vec2(.06,.05)))));
       }
     `+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec3 objNorm=abs(normalize(cross(dFdx(objectPos),dFdy(objectPos))));
       vec2 st=objNorm.y>.63?objectPos.xz:objNorm.z>objNorm.x?objectPos.xy:objectPos.zy;
       vec3 fleck=texture2D(grainMap,st*.83).rgb-.5;
       float isGlass=1.-step(.095,trim.r);
       float isPaint=step(.55,diffuseColor.r)*step(.069,diffuseColor.g)*step(.2,trim.r)*(1.-step(.5,trim.r));
       float dust=1.-smoothstep(.13,.59,objectPos.y+.14*fleck.g);
       vec4 drop=(bead(st,23.)+bead(st.yx*vec2(.85,1.06)+.652,54.))*(isGlass+isPaint);
       diffuseColor.rgb*=1.+fleck.r*.114+.052*dust-.51*drop.z;
       diffuseColor.rgb+=vec3(.016,.014,.01)*dust*max(.0,.43+fleck.b);
       totalEmissiveRadiance=trim.b*diffuseColor.rgb;
       if(trim.b>5.)totalEmissiveRadiance=vec3(3.2,.036,.059);`)
       .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(trim.r+fleck.g*.035+.086*dust-.074*drop.z,.055,1.);')
       .replace('#include <metalnessmap_fragment>','float metalnessFactor=trim.g;')
       .replace('#include <normal_fragment_maps>',`
         normal=normalize(normal+vec3(drop.xy*.57,0.)+fleck*.008);
       `).replace('#include <opaque_fragment>',`
         vec3 eye=normalize(vViewPosition);
         vec3 bounce=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
         float glancing=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
         vec3 sampleColor=textureLod(surround,bounce,roughnessFactor*5.2).rgb;
         float glaze=isPaint*(.047+glancing*.252)+isGlass*(.239+.298*glancing);
         vec3 reflected=mix(sampleColor,vec3(.035,.029,.022),1.-smoothstep(-.23,.03,bounce.y));
         outgoingLight=mix(outgoingLight,reflected,glaze);
         outgoingLight+=vec3(1.15,.97,.71)*drop.w*.264;
         float slot=1.-smoothstep(.004,.011,abs(fract(objectPos.z*9.)-.5));
         outgoingLight*=.99-.28*drop.z;
         outgoingLight+=vec3(.021,.016,.01)*isGlass*slot*smoothstep(.84,1.06,objectPos.z);
         if(isPaint>.5)outgoingLight*=vec3(.978,.948,.804);
         if(objectPos.z>2.233 && trim.r>.1 && trim.g>.38 && !bool(isPaint))outgoingLight+=vec3(.006,.005,.005)*(.76+fleck.x);
         
         if(trim.b>5.)outgoingLight=totalEmissiveRadiance;
         #include <opaque_fragment>`)
   }
 }
 capture(renderer,scene,road,cars,p){
   const v=V(p.x,p.y+1.29,p.z)
   const d=this.prev.distanceTo(v)
   if(d<.16)return
   cars.group.visible=false;road.obj.visible=false
   renderer.shadowMap.autoUpdate=false
   this.eye.position.copy(v)
   if(d>12||!this.ready){
     this.eye.update(renderer,scene);this.ready=true
   }else if(!this.low||d>1){
     this.eye.updateMatrixWorld()
     const i=this.side++%6
     renderer.setRenderTarget(this.target,i)
     renderer.render(scene,this.eye.children[i])
     renderer.setRenderTarget(null)
   }else {cars.group.visible=road.obj.visible=true;return}
   this.prev.copy(v)
   cars.group.visible=road.obj.visible=true
 }
}
