import {hydro} from './hydro.js'
import {mountains} from './alpine.js'
import * as T from 'three'
import {V,Kit,mat} from './geo.js'
import {edge} from './config.js'
const rock=mat(0x716d63),iron=mat(0x566067,.447,.66),steel=mat(0x7b8587,.465,.64),ochre=mat(0xe98717,.45,.33),rust=mat(0xc6501b,.54,.45),lamp=mat(0xffc566,.29,.05,4),slab=mat(0x948e81),shade=0x3e4142
function rail(k,a,b,c=ochre,h=1.15){
  const p=V(...a),q=V(...b),n=Math.ceil(p.distanceTo(q)/2.48)
  for(let i=0;i<=n;i++){
    const {x,y,z}=p.clone().lerp(q,i/n)
    k.box(x,y+h/2,z,.061,h,.061,c)
  }
  for(let y of [.48,h])k.beam([a[0],a[1]+y,a[2]],[b[0],b[1]+y,b[2]],.078,.078,c)
}
export function valley(scene,m,tex,clock,foam,low,sun){
  mountains(scene,m,low,sun,tex)
  const k=new Kit()
  hydro(scene,m,tex,clock,foam,low,sun)
  for(let i=0;i<edge.length;i++){
    const [x,z]=edge[i],[xx,zz]=edge[(i+1)%edge.length]
    const d=Math.hypot(x-xx,z-zz)
    // A folded steel section with two rounded ridges, seams and post fasteners.
    const nx=(z-zz)/d,nz=(xx-x)/d
    const at=(u,h,off)=>[x+(xx-x)*u+nx*off,h,z+(zz-z)*u+nz*off]
    let prev
    for(const [y,off,coat] of [[.38,.075,iron],[.404,.126,iron],[.469,.193,iron],
          [.495,.193,steel],[.562,.107,steel],[.577,.107,iron],[.644,.193,iron],
          [.675,.193,steel],[.744,.096,steel],[.756,.05,iron]]){
      const pair=[at(0,y,off),at(1,y,off)]
      if(prev)k.quad(prev[0],prev[1],pair[1],pair[0],coat)
      prev=pair
    }
    const n=Math.ceil(d/3.1)
    for(let j=0;j<n;j++){
      const ax=x+(xx-x)*j/n,az=z+(zz-z)*j/n
      k.box(ax,.402,az,.146,.8,.141,iron)
      k.box(ax,.091,az,.296,.19,.254,shade)
      k.box(ax,.79,az,.175,.038,.19,iron)
      k.box(...at(j/n,.568,.128),.055,.064,.048,shade)
      if(j%3===0)k.box(...at(j/n,.765,.091),.083,.121,.069,ochre)
    }
  }
  for(const s of [-1,1]){
    k.box(s*92,7,0,13,14,42,rock)
    k.box(s*85.4,3.6,0,.46,7.2,25,0x141e24)
    k.box(s*84.97,7.24,0,.5,.72,27,ochre)
    for(let z of [-14,0,14])k.box(s*85,3.4,z,.66,6.86,.85,slab)
    for(let z of [41,83]){
      k.box(s*13.5,4,z,.123,8,.127,steel)
      k.beam([s*13.5,8,z],[s*11.69,8.64,z],.12,.12,steel)
      k.box(s*11.65,8.57,z,.83,.098,.41,lamp)
    }
    for(let i=0;i<8;i++){
      k.box(s*(15.5+i*4.5),1,108,4.2,2,2.5,slab)
    }
  }
  for(let x=-48;x<=48;x+=4.03){
    k.box(x,2.46,112,4,6,2,slab)
    k.box(x,5.66,112,3.98,.54,2,ochre)
  }
  rail(k,[-50,5.95,112],[50,5.95,112])
  k.mesh(scene,m)
}


