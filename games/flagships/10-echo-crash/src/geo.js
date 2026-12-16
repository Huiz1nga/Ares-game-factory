import * as T from 'three'
import {rng} from './config.js'
export const V=(...p)=>new T.Vector3(...p)
const boxGeo=new T.BoxGeometry(), rodGeo=new T.CylinderGeometry(.5,.5,1,10)
const axis=V(0,1,0)
const dummy=new T.Object3D()
export const color=c=>new T.Color(c)
export const mat=(c,r=.72,m=.02,e=0)=>[c,r,m,e]
export class Kit {
  p=[];rgb=[];spec=[];n=[]
  point(v,n,paint){
    const [c,r,m,e]=Array.isArray(paint)?paint:mat(paint)
    this.p.push(...v);this.n.push(...n);this.rgb.push(...color(c).toArray());this.spec.push(r,m,e)
  }
  quad(a,b,c,d,paint){
    const n=V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).normalize().toArray()
    for (const p of [a,b,c,a,c,d])this.point(p,n,paint)
  }
  solid(g,pos,size,paint,rot=[0,0,0]){
    dummy.position.set(...pos);dummy.scale.set(...size)
    if(rot.isQuaternion)dummy.quaternion.copy(rot)
    else dummy.rotation.set(...rot)
    dummy.updateMatrix()
    const nm=new T.Matrix3().getNormalMatrix(dummy.matrix)
    const v=V(),n=V()
    for(let i=0;i<(g.index||g.attributes.position).count;i++){
      const j=g.index?g.index.getX(i):i
      this.point(v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(dummy.matrix).toArray(),
        n.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(nm).toArray(),paint)
    }
  }
  box(x,y,z,w,h,d,c,r){this.solid(boxGeo,[x,y,z],[w,h,d],c,r)}
  beam(a,b,w,d,c,tube=false){
    const v=V(...b).sub(V(...a))
    const h=v.length(),q=new T.Quaternion().setFromUnitVectors(axis,v.normalize())
    this.solid(tube?rodGeo:boxGeo,V(...a).lerp(V(...b),.5).toArray(),[w,h,d],c,q)
  }
  geometry(){
    const g=new T.BufferGeometry()
    for (const [k,a] of [['position',this.p],['normal',this.n],['color',this.rgb],['surface',this.spec]])g.setAttribute(k,new T.Float32BufferAttribute(a,3))
    return g
  }
  mesh(parent,material,cast=true){
    const obj=new T.Mesh(this.geometry(),material)
    obj.castShadow=cast;obj.receiveShadow=true;parent.add(obj);return obj
  }
}
export function grain(){
  const sz=512,r=rng(13),data=new Uint8Array(sz*sz*4)
  for(let i=0;i<data.length;i++)data[i]=Math.floor(256*r())
  const tex=new T.DataTexture(data,sz,sz)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;return tex
}
export function material(noise,mode='architecture'){
  const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68})
  m.customProgramCacheKey=()=>mode
  m.onBeforeCompile=s=>{
    s.uniforms.grit={value:noise}
    s.vertexShader='attribute vec3 surface;varying vec3 fs,loc;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfs=surface;loc=position;')
    const auto=mode==='auto'
    s.fragmentShader='uniform sampler2D grit;varying vec3 fs,loc;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 tex=(loc.xz+loc.y*vec2(.23,.83));
      vec3 fleck=texture2D(grit,tex*${auto?'.32':'.057'}).rgb-.5;
      float wet=texture2D(grit,tex*vec2(.007,.0018)).r;
      float pores=${auto?'0.103':'0.34'}*(fleck.y+wet-.5);
      if(fs.r>.33&&fs.g<.11){
        float dirt=texture2D(grit,tex*vec2(.073,.091)).g;
        pores-=.55*smoothstep(.49,.85,dirt+fleck.r*.52-.36*abs(loc.y));
      }
      diffuseColor.rgb *= 1.+pores;
      totalEmissiveRadiance=fs.b*diffuseColor.rgb;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(fs.r+pores*.34,.07,1.);')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=fs.g;')
      .replace('#include <normal_fragment_maps>','normal=normalize(normal+fleck*(.008+.081*fs.r));')
  }
  return m
}
export function envMap(){
  const w=512,h=256,data=new Float32Array(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const a=(i/w-.5)*Math.PI*2,y=Math.sin((j/h-.5)*Math.PI)
    const ridge=.1+.10*Math.sin(3*a)+.05*Math.cos(14*a)+.012*Math.sin(58*a)
    const sun=Math.max(0,Math.cos(a+1.28))*Math.exp(-((y-.26)**2)*12)
    let c=y<-.07?[.115,.12,.13]:y<ridge?[.026,.044,.062]:[.42+.45*(1-y)+sun*3,.55+.42*(1-y)+sun*1.7,.79+.5*(1-y)+sun*.7]
    if(Math.abs(y-ridge-.16)<.05)c=c.map(k=>k*2.6)
    data.set([...c,1],(j*w+i)*4)
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
  tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;return tex
}
