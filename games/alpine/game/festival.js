import * as T from './three.module.min.js'
import {terrain,centre,baseY} from './src/course.js'

// Fixed installations, all dimensions in metres. Local +Z is the uphill
// facade. Only the flags and fabric sleeves have per-frame vertex motion.
export function festival(scene,low=false){
  const {PI,cos,sin,max,min,abs}=Math, tau=PI*2
  const root=new T.Group(),clusters=[],time={value:0}
  root.name='ALPINE / 07 · mountain installations'
  scene.add(root)
  const matte=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  matte.onBeforeCompile=shader=>{
    shader.uniforms.festivalTime=time
    shader.vertexShader='attribute float sleeve; uniform float festivalTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      if(sleeve>0.){
        float phase=position.z*1.47+position.x*1.94-festivalTime*5.4;
        transformed.y+=sleeve*(sin(phase)*.19+.08*sin(phase*1.6));
        transformed.z+=sleeve*(.28*cos(phase)+.17*sin(phase*.68));
      }`)
  }
  const steel=0x41556a,ink=0x132336,carbon=0x223448,iron=0x71879b,concrete=0x768797
  const red=0xf54521,scarlet=0xb52618,ice=0xd4e9f8,snow=0xf4f9ff,cream=0xffedd4
  const glass=0x244968,blueGlass=0x4784a2,amber=0xffb768,pale=0xffdaa2,acid=0xd7f932
  const cedar=0x87452f,cedarSun=0xab6242,cedarDark=0x562f26
  const colors=new Map()
  function color(hex){
    if(!colors.has(hex))colors.set(hex,new T.Color(hex))
    return colors.get(hex)
  }
  function install(name,d,reach,draw){
    const buffers=[0,1].map(()=>({pos:[],rgb:[],wave:[]}))
    let o=[0,0,0],sn=0,cs=1,bright=0
    function frame(q,offset,y=0,yaw=0){
      o=[centre(q)+offset,y,-q];sn=sin(yaw);cs=cos(yaw)
    }
    function world(x,y,z){return [o[0]+x*cs+z*sn,o[1]+y,o[2]+z*cs-x*sn]}
    function bed(x,z){
      const [wx,,wz]=world(x,0,z)
      return terrain(wx,-wz)-o[1]
    }
    function high(w,z){
      let y=-1e5
      for(const x of [-w,0,w])for(const v of [-z,0,z])y=max(y,bed(x,v))
      return y
    }
    function v(p,c,k){
      const [x,y,z]=world(...p),b=buffers[bright],t=color(c)
      b.pos.push(x,y,z);b.rgb.push(t.r*k,t.g*k,t.b*k)
      if(!bright)b.wave.push(p[3]||0)
    }
    function tri(a,b,c,t,k=1){v(a,t,k);v(b,t,k);v(c,t,k)}
    function quad(a,b,c,d,t,k=1){tri(a,b,c,t,k);tri(a,c,d,t,k)}
    function light(on){bright=on?1:0}
    function body(points,t){
      const [a,b,c,d,e,f,g,h]=points
      quad(a,b,c,d,t,.79);quad(e,h,g,f,t)
      quad(a,e,f,b,t,.92);quad(d,c,g,h,t,.83)
      quad(a,d,h,e,t,.70);quad(b,f,g,c,t)
    }
    function box(x,y,z,w,h,l,t){
      const a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2,e=z-l/2,f=z+l/2
      body([[a,c,e],[a,d,e],[b,d,e],[b,c,e],[a,c,f],[a,d,f],[b,d,f],[b,c,f]],t)
    }
    function beam(a,b,r,t,h=r){
      const u=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      const x=new T.Vector3().crossVectors(u,abs(u.y)>.96?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize()
      const y=new T.Vector3().crossVectors(u,x)
      x.multiplyScalar(r*.5);y.multiplyScalar(h*.5)
      const p=(v,i,j)=>[v[0]+i*x.x+j*y.x,v[1]+i*x.y+j*y.y,v[2]+i*x.z+j*y.z]
      body([p(a,-1,-1),p(a,-1,1),p(a,1,1),p(a,1,-1),p(b,-1,-1),p(b,-1,1),p(b,1,1),p(b,1,-1)],t)
    }
    function ring(x,y,z,r,R,h,t,n=low?7:10,cap=true){
      const p=(i,w,v)=>[x+w*sin(tau*i/n),v,z+w*cos(tau*i/n)]
      for(let i=0;i<n;i++){
        const a=p(i,r,y),b=p(i+1,r,y),c=p(i+1,R,y+h),e=p(i,R,y+h)
        quad(a,b,c,e,t)
        if(cap)tri(e,c,[x,y+h,z],t)
      }
    }
    // Orient printed graphics to the facade. The 07 numeral is cut directly
    // into the sign batch and has no font or texture dependency.
    function seven(x,y,z,size,t){
      const q=(a,b)=>[x+a*size,y+b*size,z]
      const stroke=(a,b,c,d,w=.11)=>{
        const l=Math.hypot(c-a,d-b),u=(b-d)*w*.5/l,v=(c-a)*w*.5/l
        quad(q(a-u,b-v),q(c-u,d-v),q(c+u,d+v),q(a+u,b+v),t)
      }
      stroke(-.55,.03,-.55,.96);stroke(-.59,.96,-.104,.96);stroke(-.144,.96,-.144,.03);stroke(-.59,.04,-.102,.04)
      stroke(.017,.96,.568,.96);stroke(.53,.97,.153,.02)
    }
    function peaks(x,y,z,w,t){
      for(let i=0;i<2;i++){
        const Y=y+i*.28*w
        quad([x-.47*w,Y,z],[x,Y+.26*w,z],[x,Y+.405*w,z],[x-.47*w,Y+.145*w,z],t)
        quad([x+.47*w,Y,z],[x,Y+.26*w,z],[x,Y+.405*w,z],[x+.47*w,Y+.145*w,z],t)
      }
    }
    function deck(w,l,legs=2){
      box(0,-.22,0,w,.42,l,carbon);box(0,-.026,0,w+.13,.105,l+.13,snow)
      const x=w*.407,z=l*.387
      for(const v of [-z,z]){
        let prev=0
        for(let i=0;i<legs;i++){
          const u=-x+2*x*i/(legs-1),foot=min(-.52,bed(u,v)-.83)
          box(u,foot*.5-.18,v,.48,-foot+.3,.48,steel)
          box(u,foot+.16,v,.81,1.71,.81,concrete)
          if(i>0){
            const a=u-2*x/(legs-1)
            beam([a,-.34,v],[u,foot+.44,v],.185,steel)
            if(!low)beam([a,prev+.44,v],[u,-.34,v],.16,iron)
          }
          prev=foot
        }
      }
      for(const u of [-x,x])beam([u,-.32,z],[u,min(-.43,bed(u,-z)),-z],.2,steel)
    }
    function terrace(w,l){
      // The lodge bases form solid stepped retaining walls. Sample the whole
      // perimeter, including the low downhill corner, before sinking the plinth.
      let depth=.66
      for(let i=-2;i<=2;i++)for(const sign of [-1,1]){
        depth=max(depth,-bed(w*.48*sign,l*.24*i)+.68,-bed(w*.24*i,l*.48*sign)+.68)
      }
      box(0,-depth/2-.12,0,w*.96,depth-.14,l*.96,0x4c5663)
      box(0,-.31,0,w+.12,.43,l+.13,cedarDark)
      box(0,-.064,0,w+.17,.138,l+.18,snow)
      if(low)return
      const shades=[0x768492,0x687884,0x82909b,0x596977,0x6a747c]
      const n=min(10,Math.ceil((depth-.54)/.61)),a=w*.48,z=l*.48+.014
      for(let row=0;row<n;row++){
        const high=-.54-row*.61,low=high-.56
        const count=row%2?5:4
        for(let i=0;i<count;i++){
          const x=-a+w*.96*i/count,end=x+w*.96/count-.044
          quad([x,low,z],[end,low,z],[end,high,z],[x,high,z],shades[(row*3+i*2)%5],.85)
        }
        for(const s of [-1,1]){
          const x=s*(a+.015)
          quad([x,high,-z],[x,high,z],[x,low,z],[x,low,-z],shades[(row*3+1)%5],.72)
        }
      }
    }
    function rail(x,z,w,n=5,h=1.02,y=0){
      box(x,y+h,z,w,.078,.08,iron)
      if(!low)box(x,y+h*.52,z,w,.048,.052,steel)
      for(let i=0;i<=n;i++){
        const u=x-w/2+i*w/n
        if(i===0||i===n)box(u,y+h*.5,z,.068,h,.068,steel)
        else quad([u-.038,y,z],[u+.038,y,z],[u+.038,y+h,z],[u-.038,y+h,z],steel)
      }
    }
    function panes(x,y,z,w,h,n,lit=false){
      box(x,y,z,w+.16,h+.14,.138,ink)
      for(let i=0;i<n;i++){
        const u=x-w/2+i*w/n+.056,v=u+w/n-.111
        light(lit)
        quad([u,y-h*.5,z+.078],[v,y-h*.5,z+.078],[v,y+h*.5,z+.078],[u,y+h*.5,z+.078],lit?(i%3===1?amber:pale):(i%3?glass:blueGlass))
        if(!low&&lit){
          const a=y-h*.5,b=y-h*.127,c=i%2===0?.38:.55
          quad([u,a,z+.086],[v,a,z+.086],[v,b,z+.086],[u,b+.12,z+.086],0xff8f4d,c)
        }
        light(false)
        if(!low){
          if(lit){
            const q=u+.24*(v-u),a=y-h*.5,b=y+h*.5,t=z+.106
            quad([q-.031,a,t],[q+.031,a,t],[q+.031,b,t],[q-.031,b,t],ink)
          }
          else quad([u,y,z+.082],[v,y-.07,z+.082],[v,y+h*.5,z+.082],[u,y+h*.5,z+.082],blueGlass,.91)
        }
      }
    }
    function sock(x,y,z,h,sign=1,length=3.56){
      const n=low?6:9
      ring(x,y-.42,z,.093,.062,h+.42,steel,6)
      for(let k=0;k<3;k++)ring(x,y+h-1.6+k*.46,z,.099,.094,.23,cream,6,false)
      ring(x,y+h-.26,z,.101,.101,.32,red,6)
      const p=(i,j)=>{
        const a=tau*j/n,u=i/6,r=.4-.215*u
        return [x+sign*(.19+u*length),y+h-.48-u*.59-.065*sin(PI*u)+r*sin(a),z+r*cos(a)+.24*u,u]
      }
      for(let i=0;i<6;i++)for(let j=0;j<n;j++)quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),i%2?cream:red)
      beam([x,y+h,z],[x+sign*.2,y+h-.86,z],.039,carbon)
    }
    function dome(x,y,z,r){
      const n=low?12:20,m=low?5:7
      const p=(i,j)=>{
        const a=tau*(i+.5*(j%2))/n,b=j/m*PI/2
        return [x+cos(b)*r*sin(a),y+r*sin(b),z+cos(b)*r*cos(a)]
      }
      for(let j=0;j<m;j++)for(let i=0;i<n;i++){
        const a=p(i,j),b=p(i+1,j),c=p(i+(j%2),j+1)
        tri(a,b,c,((i*13+j*5)%7<3)?ice:snow,.96+(i%3)*.022)
        if(j<m-1)tri(p(i+1,j),p(i+1+(j%2),j+1),c,(i+j)%3?ice:snow)
      }
    }
    draw({frame,world,bed,high,box,beam,quad,tri,ring,light,deck,terrace,rail,panes,sock,dome,seven,peaks})
    for(let j=0;j<2;j++){
      const b=buffers[j]
      if(!b.pos.length)continue
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(b.rgb,3))
      if(!j){
        geo.setAttribute('sleeve',new T.Float32BufferAttribute(b.wave,1))
        geo.computeVertexNormals()
      }
      geo.computeBoundingSphere();geo.computeBoundingBox()
      const mesh=new T.Mesh(geo,j?glow:matte)
      mesh.name=name+(j?' · lamps':'');mesh.visible=false
      root.add(mesh);clusters.push({mesh,near:-geo.boundingBox.max.z,far:-geo.boundingBox.min.z,reach:low?min(reach,177):reach})
    }
  }
  function weather(q,side,offset,hero=true){
    install(hero?'North Ridge · weather radar':'Glacier · polar observatory',q,hero?225:255,b=>{
      const {frame,bed,high,deck,box,beam,ring,dome,panes,rail,seven,peaks,light}=b
      const yaw=-side*.43,w=hero?12.9:11.2,l=hero?8.6:7.4
      frame(q,side*offset,0,yaw)
      const floor=max(high(w*.406,l*.385)+.37,baseY(q)+(hero?.48:5))
      frame(q,side*offset,floor,yaw);deck(w,l,3)
      const front=hero?3.31:2.87
      box(0,1.94,0,w-1.6,3.87,front*2,hero?red:steel)
      box(0,.42,0,w-1.51,.84,front*2+.08,ink)
      box(0,3.83,0,w-1.02,.32,front*2+.56,carbon)
      box(0,4.07,0,w-.87,.22,front*2+.65,snow)
      box(0,3.36,front+.04,w-1.53,.135,.116,cream)
      panes(-.78,2.31,front+.076,w-5.38,1.38,5)
      panes(-1.08,1.17,front+.1,w-6.97,.3,4,true)
      box(w*.5-2.1,1.59,front+.09,2.15,3.15,.17,carbon)
      seven(w*.5-2.11,1.01,front+.21,1.26,cream)
      for(const sign of [-1,1]){
        box(sign*(w*.5-.75),2.25,0,.18,1.71,front*1.7,ink)
        for(let i=0;i<4;i++)box(sign*(w*.5-.64),2.27,-front*.59+i*front*.4,.08,1.42,front*.34,i%2?blueGlass:glass)
        box(sign*(w*.5-.63),3.37,0,.15,.19,front*2,cream)
      }
      rail(0,l*.476,w-.36,8,1.01)
      ring(-.62,4.17,0,3.55,3.08,.74,carbon,low?10:18)
      ring(-.62,4.91,0,3.1,3.1,1.37,hero?scarlet:red,low?10:18)
      ring(-.62,6.28,0,3.31,3.31,.29,iron,low?10:18)
      dome(-.62,6.56,0,hero?4.05:3.58)
      const x=w/2-1.67
      for(const s of [-1,1])beam([x+s*.57,4.12,-1.29],[x+s*.09,11.02,-1.29],.097,steel)
      for(let i=0;i<5;i++){
        const y=4.28+i*1.29,a=.54-.091*i,e=(i%2?1:-1)
        beam([x+e*a,y,-1.285],[x-e*(a-.09),y+1.29,-1.285],.058,steel)
      }
      box(x,11.41,-1.29,.11,2,.11,red)
      box(x,10.65,-1.29,1.99,.145,.17,carbon)
      light(true);box(x,12.48,-1.29,.23,.24,.23,0xff4a28);light(false)
      if(hero&&!low){
        b.sock(-w/2+1.52,0,front+.39,6.37,-1,2.46)
        for(const z of [front-.5,-front+.5])box(0,-.61,z,w-.15,.25,.28,scarlet)
      }
    })
  }
  weather(46,1,25.2)
  weather(1364,-1,34.7,false)
  function hut(b,q,side,offset,scale=1,variant=0){
    const {frame,high,terrace,box,beam,quad,tri,panes,rail,light,peaks}=b
    const yaw=-side*(.32+.13*(variant%3)),w=8.85*scale,l=7.32*scale,h=(variant%2?4.18:3.5)*scale
    frame(q,side*offset,0,yaw)
    const floor=max(high(w*.48,l*.48)+.14,baseY(q)-2.73)
    frame(q,side*offset,floor,yaw)
    const z=l*.5,e=w*.5,a=e+scale*.79,tip=h+2.84*scale,edge=h-.23*scale
    const timber=variant%3===0?cedarSun:variant%3===1?cedar:scarlet
    terrace(w+.7,l+1.64)
    box(0,h*.5,0,w,h,l,timber)
    box(0,.43,0,w+.18,.86,l+.16,cedarDark)
    for(const sign of [-1,1]){
      tri([-e,h-.05,z*sign],[e,h-.05,z*sign],[0,tip,z*sign],timber)
      const x=a*sign
      quad([0,tip+.16,-z-.57],[0,tip+.16,z+.77],[x,edge+.16,z+.77],[x,edge+.16,-z-.57],snow)
      quad([0,tip-.16,-z-.57],[0,tip-.16,z+.77],[x,edge-.16,z+.77],[x,edge-.16,-z-.57],cedarDark)
      quad([x,edge-.16,-z-.57],[x,edge+.16,-z-.57],[x,edge+.16,z+.77],[x,edge-.16,z+.77],ice)
      beam([0,tip,z+.77],[x,edge,z+.77],.21,cedarDark,.275)
      beam([0,tip+.18,z+.77],[x,edge+.18,z+.77],.24,snow,.18)
      box(sign*(e-.18),h*.5,z+.107,.225,h,.21,cedarDark)
      if(!low){
        box(sign*e,h*.54,0,.1,1.62*scale,l*.72,ink)
        light(true)
        for(let i=-1;i<=1;i++)box(sign*(e+.062),h*.54,i*l*.235,.048,1.26*scale,l*.178,i===0?amber:pale)
        light(false)
      }
    }
    box(0,h-.04,z+.13,w+.28,.24,.22,cedarDark)
    box(.11*w,1.26*scale,z+.13,1.42*scale,2.68*scale,.23,carbon)
    panes(-.224*w,h*.55,z+.09,w*.306,1.36*scale,3,true)
    panes(.303*w,h*.55,z+.09,w*.167,1.36*scale,2,true)
    panes(0,h+scale,z+.077,2.14*scale,.99*scale,2,true)
    box(.11*w,1.62*scale,z+.264,.71*scale,.72*scale,.05,glass)
    if(!low){
      for(let i=1;i<=7;i++){
        const y=i*h/8
        quad([-e,y,z+.026],[e,y,z+.026],[e,y+.024,z+.026],[-e,y+.024,z+.026],cedarDark,.72)
      }
      for(const [px,width] of [[-.224*w,w*.306],[.303*w,w*.167]]){
        const up=h*.55+.76*scale
        box(px,up,z+.202,width+.42,.13,.31,cedarDark)
        box(px,up+.092,z+.229,width+.45,.087,.34,snow)
        box(px,h*.55,z+.205,width,.047,.036,cedarDark)
      }
      box(.11*w,2.64*scale,z+.237,1.85*scale,.16,.54,cedarDark)
      box(.11*w,2.749*scale,z+.262,1.93*scale,.084,.58,ice)
      for(let i=0;i<3;i++)box(0,h+(i+.44)*.46*scale,z+.028,(w-1.83*scale)-i*1.26*scale,.046,.053,cedarDark)
      for(const s of [-1,1])beam([s*e*.67,h,z+.09],[s*e*.24,h+1.94*scale,z+.09],.109,cedarDark)
      rail(-.237*w,z+.69,w*.48,4,.87)
      rail(.338*w,z+.69,w*.29,3,.87)
    }
    const chimney=variant%2?-.28*w:.285*w
    box(chimney,tip-.69*scale,-.94,.67*scale,2.83*scale,.75*scale,cedarDark)
    box(chimney,tip+.71*scale,-.94,.89*scale,.19,.93*scale,iron)
    box(chimney,tip+.86*scale,-.94,.92*scale,.16,.95*scale,snow)
  }
  function village(name,d,sites,reach=193){
    install(name,d,reach,b=>{
      for(const [q,side,x,size,k,extra] of sites)if(!(extra&&low))hut(b,q,side,x,size,k)
    })
  }
  village('Timberline · mountain refuge',213,[[213,-1,23.8,1.05,1],[225,-1,30.7,.76,0,true]])
  village('Larch Hollow · rest stop',538,[[534,-1,23.6,.9,2],[549,-1,28.8,1.06,1,true]],175)
  village('Base camp · east terraces',1543,[[1516,1,25.4,1.09,1],[1541,1,32.8,.89,2,true],[1574,1,24.6,.94,0]],207)
  village('Base camp · cedar row',1677,[[1629,-1,23.6,1.03,1],[1666,-1,22.9,.94,0],[1681,-1,33.1,1.18,1,true],[1709,-1,24.3,1.04,2]],233)
  village('Base camp · station square',1752,[[1707,1,24.2,1.19,0],[1733,1,24.6,.92,1],[1750,1,31.7,1.38,2],[1768,1,22.9,.94,0,true],[1784,1,36,.92,1,true]],231)
  function studio(q,side,offset,large){
    install(large?'Snowpark · live broadcast deck':'Split · timing station',q,193,b=>{
      const {frame,high,deck,box,beam,ring,rail,panes,peaks,seven,light,quad,tri}=b
      const yaw=-side*.46,w=large?12.1:9.8,l=6.6
      frame(q,side*offset,0,yaw)
      const floor=max(high(w*.41,l*.42)+.35,baseY(q)+.52)
      frame(q,side*offset,floor,yaw);deck(w+1,l+1.39,3)
      box(0,1.46,0,w,2.92,l,carbon)
      box(0,.34,0,w+.07,.24,l+.1,iron)
      box(0,2.86,0,w+.18,.21,l+.17,cream)
      for(let i=0;i<9;i++)box((i-4)*w*.105,1.46,l*.5+.044,.109,2.47,.104,steel)
      box(-w*.255,1.5,l*.5+.11,w*.24,2.49,.19,red)
      seven(-w*.254,.721,l*.5+.218,1.55,cream)
      peaks(w*.228,.81,l*.5+.16,1.72,acid)
      const upper=w*.82,front=l*.44+.17
      box(-.48,4.43,0,upper,2.97,l*.87,large?red:cream)
      box(-.48,5.96,0,upper+.59,.26,l*.9+.55,ink)
      box(-.48,6.11,0,upper+.61,.14,l*.9+.57,snow)
      panes(-.48,4.59,front-.098,upper-.63,1.63,large?6:4)
      panes(-.48,3.47,front-.096,upper-1.37,.215,4,true)
      for(const s of [-1,1]){
        const x=-.48+s*(upper*.5+.024)
        box(x,4.57,0,.092,1.83,l*.73,ink)
        for(let i=-1;i<=1;i++)box(x+s*.048,4.58,i*l*.237,.056,1.58,l*.209,glass)
      }
      rail(0,l*.5+.61,w+.78,7,1.02)
      rail(-.48,l*.43+.27,upper+.4,6,.74,6.2)
      if(!low){
        const x=w*.46
        for(const s of [-1,1])box(x+.36*s,4.57,2.35,.074,3.67,.082,cream)
        for(let i=0;i<8;i++)box(x,3.04+.42*i,2.36,.78,.056,.074,iron)
      }
      // Off-axis parabolic dish, feed horn, gimbal and control mast.
      const px=-w*.19,py=7.6,pz=-.61,R=large?1.85:1.36,K=low?10:16
      ring(px,6.17,pz,.23,.16,1.48,steel,7)
      function dish(i,r){
        const cx=r*cos(tau*i/K),cy=r*sin(tau*i/K),z=.224*r*r
        return [px+cx,py+.76*cy+.65*z,pz-.65*cy+.76*z]
      }
      for(let i=0;i<K;i++){
        tri(dish(i,0),dish(i,R*.49),dish(i+1,R*.49),ice)
        quad(dish(i,R*.49),dish(i,R),dish(i+1,R),dish(i+1,R*.49),i%4===0?ice:snow)
        if(!low)beam(dish(i,R),dish(i+1,R),.068,steel)
      }
      const feed=[px,py+1.43,pz+1.65]
      for(let i=0;i<3;i++)beam(dish(i*K/3,R*.93),feed,.047,carbon)
      box(...feed,.23,.24,.34,red)
      const mast=w*.237
      box(mast,8.18,-.74,.126,4.53,.13,steel)
      for(let k=0;k<3;k++)box(mast,9.12+k*.47,-.74,1.93-k*.34,.073,.084,iron)
      light(true);box(mast,10.51,-.74,.22,.19,.23,0xff6336);light(false)
      if(large)b.sock(upper*.39,6.15,1.61,4.24,side)
    })
  }
  studio(437,1,24.32,false)
  studio(776,1,25.55,true)
  studio(1051,1,24.6,false)
  function fanLine(start,side,n,sleeves){
    install('Snowpark · padded perimeter '+start,start,161,b=>{
      const {frame,box,beam,quad,tri,ring,peaks}=b
      const at=(q,h=0,dx=0)=>{
        const x=centre(q)+side*(13.73+dx+.28*cos(.16*q))
        return [x,terrain(x,q)+h,-q]
      }
      frame(0,-centre(0),0,0)
      const step=5.45
      for(let i=0;i<=n;i++){
        const d=start+i*step,[x,y,z]=at(d)
        const cap=i===0||i===n||i%3===0
        const shade=cap?red:ink
        box(x,y+.58,z,.43,1.68,.5,shade)
        box(x,y+1.39,z,.45,.108,.542,cream)
        box(x,y+.92,z,.444,.09,.515,cap?cream:red)
        if(i<n){
          const p=at(d,.14),a=at(d,1.17),q=at(d+step,.14),v=at(d+step,1.17)
          quad(p,q,v,a,(i+start)%4<2?scarlet:carbon)
          beam(a,v,.078,cream)
          if(!low)beam(p,q,.085,ink)
          if(i%3!==1){
            const [mx,my,mz]=p
            for(let k=0;k<3;k++){
              const u=.2+k*.165
              function stripe(v,h){return [mx+(q[0]-mx)*v-side*.034,my+(q[1]-my)*v+h,mz-step*v]}
              quad(stripe(u,.14),stripe(u+.074,.14),stripe(u+.159,.88),stripe(u+.084,.88),i%3?cream:acid)
            }
          }
        }
      }
      if(!sleeves)return
      const flags=[]
      for(let i=0;i<=n;i+=2){
        const q=start+i*step,[x,y,z]=at(q,0,.26)
        const h=4.75+.21*cos(i*.89)
        box(x,y+h/2-.12,z,.102,h+.32,.102,carbon)
        box(x,y+h,z,.161,.144,.167,red)
        flags.push([x,y+h-.18,z])
      }
      for(let i=1;i<flags.length;i++){
        const a=flags[i-1],c=flags[i]
        const p=(u,h=0,f=0)=>[a[0]+(c[0]-a[0])*u+side*h*.19,a[1]+(c[1]-a[1])*u-.81*sin(u*PI)-h,a[2]+(c[2]-a[2])*u,f]
        const cuts=low?5:9
        for(let j=0;j<cuts;j++){
          const u=j/cuts,v=(j+1)/cuts
          beam(p(u),p(v),.031,iron)
          tri(p(u+.15/cuts),p(v-.15/cuts),p(u+.55/cuts,.74,.85),[red,ice,acid,red,carbon][(i+j)%5])
        }
      }
    })
  }
  fanLine(722,-1,9,true)
  fanLine(817,1,8,false)
  fanLine(863,-1,10,true)
  fanLine(971,1,8,true)
  fanLine(1062,-1,6,false)
  fanLine(1670,1,9,true)
  function winds(q,side){
    install('Summit · windsock '+q,q,184,b=>{
      b.frame(q,side*15.66,0)
      const y=b.bed(0,0)
      b.frame(q,side*15.66,y)
      b.box(0,.31,0,.71,1.32,.71,carbon)
      b.box(0,.68,0,.725,.22,.725,red)
      b.sock(0,.41,0,5.47,side)
    })
  }
  winds(92,-1);winds(313,1);winds(632,-1);winds(1092,1);winds(1506,-1)
  // A high research crossing between two elevator towers. The clear space
  // above the flying line is measured against baseY at every deck corner.
  const crossing=1248
  install('Icefall · high research crossing',crossing,268,b=>{
    const {frame,bed,box,beam,quad,light,seven}=b
    const top=baseY(crossing)+53.8
    frame(crossing,0,top)
    box(0,.06,0,84,.64,6.15,carbon)
    box(0,.44,0,84,.17,6.38,snow)
    for(const side of [-1,1]){
      const z=side*2.86
      box(0,-3.51,z,83.2,.36,.42,scarlet)
      box(0,-.46,z,83.2,.48,.53,red)
      box(0,1.52,z,83.5,.097,.097,steel)
      for(let i=0;i<20;i++){
        const x=-41.5+i*4.15
        beam([x,i%2?-3.45:-.46,z],[x+4.15,i%2?-.46:-3.45,z],.285,i%2?red:scarlet)
        if(i%2===0){
          box(x,-1.96,z,.198,3.15,.212,red)
          if(side>0)box(x,-3.45,0,.22,.22,5.93,carbon)
        }
        if(!low)box(x,.97,z,.113,1.03,.113,iron)
      }
    }
    for(const side of [-1,1]){
      const x=side*35.4
      for(const i of [-1,1])for(const j of [-1,1]){
        const u=x+i*2.71,z=j*3.34,h=bed(u,z)-2.6
        box(u,(h-3.55)*.5,z,1.54,-h-3.55,1.44,steel)
        box(u,h+1.47,z,2.63,4.77,2.56,concrete)
        box(u,-4.28,z,2.06,1.51,2,scarlet)
      }
      const y=min(-6.5,bed(x,0)-1)
      box(x,(y-3.23)*.5,0,2.37,-y-3.23,2.96,carbon)
      const pieces=max(2,Math.ceil((-y-4)/8))
      for(let i=0;i<pieces;i++){
        const a=-3.91+(y+3.91)*i/pieces,c=-3.91+(y+3.91)*(i+1)/pieces
        box(x,a,0,7.12,.47,8.16,iron)
        for(const k of [-1,1]){
          beam([x+2.71*k,a,3.34],[x-2.71*k,c,3.34],.43,steel)
          if(!low)beam([x-2.71*side,a,3.34*k],[x-2.71*side,c,-3.34*k],.39,iron)
        }
      }
      box(x,2.42,0,7.74,4.22,7.18,scarlet)
      box(x,3.17,0,7.87,1.67,7.32,glass)
      box(x,4.57,0,8.45,.52,7.85,carbon)
      box(x,4.91,0,8.61,.21,8.02,snow)
      box(x,1.39,3.63,6.9,.19,.1,cream)
      for(const k of [-1,1]){
        const u=x-2.5*side,z=3.41*k
        beam([u,.4,z],[u,14.8,z*.32],.68,red)
        beam([u,14.32,z*.32],[side*7.75,-.14,z*.86],.143,iron)
        beam([u,14.32,z*.32],[side*18,-.14,z*.86],.12,iron)
        beam([u,14.32,z*.32],[side*41,-.14,z*.9],.124,iron)
      }
      box(x-2.5*side,14.61,0,.74,.65,2.89,red)
      light(true)
      box(x-2.5*side,15.21,0,.5,.68,.5,0xff431f)
      for(let i=-2;i<=2;i++)box(x+i*1.32,3.22,3.691,1.13,1.19,.05,i===0?amber:pale)
      light(false)
      box(x,-7.9,3.98,4.17,4.19,.24,red)
      seven(x,-8.98,4.129,2.38,cream)
    }
  })
  function update(d,t,s,blue=0){
    time.value=t
    for(const {mesh,near,far,reach} of clusters)mesh.visible=far>d-23&&near<d+reach
    glow.color.setRGB(.97+.31*blue,.91+.17*blue,.86+.125*blue)
  }
  let disposed=false
  function dispose(){
    if(disposed)return
    disposed=true
    root.removeFromParent()
    for(const {mesh} of clusters)mesh.geometry.dispose()
    matte.dispose();glow.dispose()
  }
  return {update,dispose}
}
