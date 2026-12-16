import * as T from 'three'
import {Kit,mat,V} from './geo.js'

// Pressed steel racers. All dimensions in body-local metres; nose is -Z.
// Both detachable and fixed panels retain these coordinates after deformation.
const enamel=[0xff9020,0x085961,0xb81b20,0xf1ddb0,0x3565ab,0x684164,0x456b38,0x9ec5b8]
const codes=['07','32','18','46','85','11','24','63']
const satin=mat(0x232426,.37,.41),iron=mat(0x53555b,.39,.66),rim=mat(0xaba699,.246,.77)
const tin=mat(0xe7dfce,.166,.86),silver=mat(0xc6bfb0,.21,.76),dark=mat(0x0c0c0d,.68,.09)
const seat=mat(0x282523,.67,.11),intake=mat(0x111214,.195,.53),glass=mat(0x233039,.081,.63)
const red=mat(0x860309,.162,.32,.24),lamp=mat(0xff1406,.15,.15,2.49),honey=mat(0xfb7e04,.214,.13,.64)
const white=mat(0xffefd0,.18,.23,2.35),cool=mat(0xeff4e5,.155,.31,.47)
const side=[0,0,Math.PI/2],end=[Math.PI/2,0,0],PI=Math.PI
const clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,f)=>a+f*(b-a)
const ramp=x=>clamp(x)**2*(3-2*clamp(x))
const bell=x=>Math.exp(-x*x)
const lin=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
const cyl=(k,x,y,z,r,len,m,axis=end,n=16)=>k.solid(new T.CylinderGeometry(r,r,len,n),[x,y,z],[1,1,1],m,axis)
const orb=(k,x,y,z,a,b,c,m)=>k.solid(new T.SphereGeometry(1,12,6),[x,y,z],[a,b,c],m)
// Panel edges must sample the same crush cage as the narrow grille ribs.
// Limit long chords across the nose and the rear lamp cove.
function panel(k,a,b,c,n,m){
  const gap=(p,q)=>Math.max(Math.abs(p[0]-q[0]),Math.abs(p[1]-q[1]))
  const ab=gap(a,b),bc=gap(b,c),ca=gap(c,a),long=Math.max(ab,bc,ca)
  if(long<.132){k.point(a,n,m);k.point(b,n,m);k.point(c,n,m);return}
  if(long===bc)[a,b,c]=[b,c,a]
  else if(long===ca)[a,b,c]=[c,a,b]
  const mid=a.map((v,i)=>(v+b[i])*.5)
  panel(k,a,mid,c,n,m);panel(k,mid,b,c,n,m)
}
function bevel(k,x,y,z,w,h,r,m,depth=0){
  const points=[]
  for(let i=0;i<4;i++)for(let j=0;j<=3;j++){
    const a=i*PI/2+j*PI/6
    points.push([x+(i===0||i===3?1:-1)*(w/2-r)+Math.cos(a)*r,y+(i<2?1:-1)*(h/2-r)+Math.sin(a)*r,z])
  }
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length]
    if(w>1.35)panel(k,[x,y,z],p,q,[0,0,1],m)
    else for(const a of [[x,y,z],p,q])k.point(a,[0,0,1],m)
    if(depth)k.quad(p,q,[q[0],q[1],z-depth],[p[0],p[1],z-depth],m)
  }
}
// Derive smooth section normals from adjacent stations. Hard creases use separate lofts.
function loft(k,rows,coat){
  const n=rows.length
  let prev
  for(let i=0;i<n;i++){
    const row=rows[i],above=rows[Math.min(i+1,n-1)],below=rows[Math.max(0,i-1)]
    const p=row.map((v,j)=>{
      const du=V(...row[Math.min(row.length-1,j+1)]).sub(V(...row[Math.max(0,j-1)]))
      const dv=V(...above[j]).sub(V(...below[j]))
      return [v,du.cross(dv).normalize().toArray()]
    })
    if(i)for(let j=1;j<row.length;j++){
      for(const v of [prev[j-1],prev[j],p[j],prev[j-1],p[j],p[j-1]])k.point(v[0],v[1],coat)
    }
    prev=p
  }
}
function sheet(k,n,m,fn,paint){loft(k,lin(m,t=>lin(n,u=>fn(u,t))),paint)}
function arc(k,pts,w,m,d=w,round=false){
  let last
  for(const p of pts){
    if(last)k.beam(last,p,w,d,m,round)
    last=p
  }
}
function geometry(k){
  const g=k.geometry()
  g.setAttribute('rest',g.attributes.position.clone())
  return g
}
const axle=1.43,W=.421
const wing=z=>bell((Math.abs(z)-axle)/.59)
const waist=z=>.922+.058*wing(z)+.019*ramp((z-.52)/.92)-.092*ramp((Math.abs(z)-1.93)/.524)
const shoulder=z=>.856+.043*wing(z)+.072*ramp((z-.476)/.83)-.05*ramp((-z-1.65)/.74)-.037*ramp((z-1.51)/.951)
const bonnet=z=>.848+.057*ramp((z+2.33)/1.65)
const deck=z=>.947-.033*ramp((z-1.63)/.62)+.019*ramp((z-2.168)/.162)
const head=z=>z<-.677?bonnet(z):z>1.62?deck(z):shoulder(z)+.015
function flank(z,h){
  const f=ramp((h-.15)/.41)
  return waist(z)-(.088+.093*ramp((z-1.78)/.535))*(1-f)-.017*bell((h-.497)/.133)+.007*bell((h-.313)/.04)
}
function quarters(k,coat,s,hero){
  const point=(x,y,z)=>[x*s,y,z]
  const stations=[-2.325,-2.28,-2.21,-2.126,-2.06,-1.99,-1.91,-1.854,-1.007,-.955,-.88,-.788,-.665,-.55,-.34,-.14,0,.18,.38,.55,.664,.774,.85,.922,.977,1.007,1.854,1.91,1.998,2.055,2.12,2.184,2.267,2.33]
  const count=hero?28:16
  for(const ax of [-axle,axle])for(let j=0;j<=count;j++)stations.push(ax+W*Math.cos(j*PI/count))
  stations.sort((a,b)=>a-b)
  const rows=stations.map(z=>{
    const w=waist(z),y=shoulder(z),d=Math.abs(Math.abs(z)-axle)
    const low=d>W+.0001?.168+.059*ramp((z-1.85)/.48):.36+Math.sqrt(Math.max(0,W*W-d*d))
    const cut=Math.max(y-.104,low+.006),relief=clamp((.76-low)/.31)
    const u=clamp((cut-.28)/.55)
    const top=head(z)
    return [point(.64,low,z),point(flank(z,low),low,z),
      point(flank(z,mix(low,cut,.16))+.008*relief,mix(low,cut,.16),z),
      point(w-.019*relief,mix(low,cut,.52),z),
      point(w-.012*relief,mix(low,cut,.83),z),
      point(w-.008*relief,cut-.003*u,z),point(w,cut+.004,z),
      point(w-.005,mix(cut,y,.52),z),point(w-.016,mix(cut,y,.814),z),
      point(w-.042,y+.002,z),point(w-.084,y+.013,z),
      point(mix(w-.084,.696,.56),mix(y+.013,top,.49)+.005,z),point(.696,top,z)]
  })
  for(const [first,last,m] of [[0,1,dark],[1,2,coat],[2,5,coat],[5,6,coat],[6,12,coat]])loft(k,rows.map(r=>r.slice(first,last+1)),m)
  for(const ax of [-axle,axle]){
    const lip=(t,d,offset)=>{
      const z=ax+d*Math.cos(t),y=.36+d*Math.sin(t)
      return point(flank(z,y)+offset,y,z)
    }
    const rings=lin(count,a=>{
      const t=a*PI
      const inner=lip(t,.411,.022)
      return [point(.636,inner[1],inner[2]),inner,lip(t,.42,.027),lip(t,.438,.027),lip(t,.456,.018),lip(t,.49,-.012)]
    })
    loft(k,rings.map(r=>r.slice(0,2)),dark)
    loft(k,rings.map(r=>r.slice(1,3)),satin)
    loft(k,rings.map(r=>r.slice(2)),coat)
    const x0=.669
    k.box(x0*s,.523,ax,.152,.54,.714,dark)
    for(const side of [-1,1]){
      const z=ax+side*.421
      const pts=[lip(side>0?0:PI,.42,.027),point(flank(z,.222)+.022,.222,z),point(flank(z,.165)+.007,.165,z)]
      arc(k,pts,.014,coat,.029)
    }
  }
  // Rocker, door jamb, keyhole, recess and chrome pull.
  k.box(.841*s,.172,0,.092,.071,2.005,satin)
  k.box(.888*s,.211,0,.018,.014,1.993,silver)
  for(const [z,angle] of [[-.718,.036],[.675,-.037]]){
    const edge=rows.reduce((q,r)=>Math.abs(q[0][2]-z)<Math.abs(r[0][2]-z)?q:r)
    const pts=edge.slice(1,11).map(([x,y])=>[x+.004*s,y,z+angle*(1-y)])
    arc(k,pts,.0065,dark)
  }
  const hx=flank(.515,.751)
  orb(k,s*hx,.744,.515,.013,.034,.099,satin)
  k.box(s*(hx+.014),.761,.515,.027,.02,.172,tin)
  cyl(k,s*(hx+.008),.678,.602,.016,.015,silver,side,8)
  for(let j=0;j<3;j++){
    const z=.766+.065*j
    const x=flank(z,.581)
    k.beam(point(x+.019,.653,z),point(x,.49,z-.041),.011,.022,satin)
    k.beam(point(x+.023,.653,z+.013),point(x+.004,.49,z-.029),.009,.006,rim)
  }
  const p=point(.839,.872,-.514),q=point(.999,.944,-.565)
  k.beam(p,q,.047,.063,satin)
  orb(k,1.028*s,.955,-.56,.102,.056,.091,coat)
  orb(k,1.036*s,.957,-.514,.094,.049,.049,tin)
  orb(k,1.036*s,.957,-.505,.088,.045,.048,intake)
  for(const [z,r,m] of [[-2.118,.622,honey],[2.099,.646,red]]){
    k.box(s*flank(z,r),r,z,.022,.052,.13,satin,[0,s*Math.sign(z)*-.178,0])
    k.box(s*(flank(z,r)+.008),r,z,.018,.031,.103,m,[0,s*Math.sign(z)*-.178,0])
  }
}

// Upper body. Three roof cuts use a common dash cowl and a common parcel shelf.
function roof(k,coat,id){
  const cut=[0,.089,-.071][id%3],lift=[0,.034,-.011][id%3]
  const Y=1.355+lift
  const front=-.056-cut*.2,back=.684+cut
  const cabin=[
   [-.7,.913,.815], [front, Y-.057,.67],[front+.135,Y-.012,.638],
   [.358,Y,.632],[back-.115,Y-.013,.651],[back,Y-.046,.668],[1.624,.96,.811]
  ]
  const belts=z=>shoulder(z)+.013
  const curves=(i,u,v)=>{
    const a=cabin[i],b=cabin[i+1],z=mix(a[0],b[0],v)
    const glassy=i===0||i===5
    const y=mix(a[1],b[1],v)+Math.sin(v*PI)*(glassy?.018:.005)
    const edge=ramp((u-.82)/.18)
    return [u*mix(a[2],b[2],v),y-u*u*.034-edge*(glassy?.028:.048),z]
  }
  for(const sign of [-1,1]){
    const p=(x,y,z)=>[sign*x,y,z]
    for(let i=0;i<6;i++){
      const pane=i===0||i===5
      const q=(u,v)=>p(...curves(i,u,v)),rim=i===0?.909:.764
      if(pane){
        for(const [u1,u2,v1,v2,m] of [[0,rim,0,1,glass],[rim,rim+.014,0,1,satin],[rim+.014,rim+.031,0,1,tin],[rim+.031,1,0,1,coat]]){
          sheet(k,u1===0?10:3,9,(u,v)=>q(mix(u1,u2,u),mix(v1,v2,v)),m)
        }
        for(const v of [0,1])arc(k,lin(9,u=>q(u*(rim+.018),v)),.012,silver)
        if(i===5){
          if(id%3===2)for(let j=1;j<7;j++){
            const slat=(u,v)=>{const [x,y,z]=q(u*(rim-.024),(j+v*.726)/8);return [x,y+.012+.022*v,z+.032*v]}
            sheet(k,8,2,slat,satin)
            sheet(k,8,1,(u,v)=>{const pt=slat(u,1);pt[1]-=.009*v;return pt},iron)
          }
        }else{
          k.beam(p(.667,.896,-.674),p(.169,.925,-.684),.017,.016,satin)
        }
      }else sheet(k,12,4,q,coat)
      const side=(t,v)=>{
        const [x,y,z]=curves(i,1,v)
        return p(mix(.833,x,t),mix(belts(z)-.029,y,t),z)
      }
      const stop=u=>i===5?.376-.333*u:1
      if(i===5){
        sheet(k,7,12,(u,v)=>side(u,stop(u)+v*(1-stop(u))),coat)
        arc(k,lin(5,u=>side(u,stop(u))),.018,tin)
      }
      // Recessed side window seals and brightwork against an open black cabin.
      arc(k,lin(pane?6:2,v=>side(.99,v*stop(.99))),.02,silver)
      arc(k,lin(pane?6:2,v=>side(0,v*stop(0))),.022,silver)
      if(i===0){
        arc(k,lin(8,t=>side(1,t)),.054,coat)
        k.beam(p(.83,belts(-.386),-.386),p(.714,Y-.244,-.371),.014,.016,rim)
      }
    }
    k.beam(p(.827,belts(.517)-.022,.515),p(.642,Y-.103,.508),.026,.041,satin)
    k.beam(p(.838,belts(.524)-.022,.525),p(.649,Y-.096,.519),.011,.021,tin)
    k.beam(p(.688,1.1,back),p(.713,.57,1.21),.038,.044,satin)
    // Tops of the doors and the dashboard. Open side glass shows the bucket seats.
    k.box(.699*sign,.666,.083,.169,.364,1.535,seat)
    k.box(.692*sign,.675,.632,.15,.385,.38,seat)
    k.box(.359*sign,.835,-.562,.73,.112,.296,seat)
    k.box(.354*sign,.492,.184,.446,.18,.527,seat)
    k.box(.354*sign,.819,.391,.439,.542,.116,seat,[-.14,0,0])
    orb(k,.354*sign,1.095,.438,.166,.096,.069,seat)
    for(const x of [.244,.464])k.box(x*sign,.824,.314,.037,.475,.021,mat(0x7a4426,.67),[-.14,0,0])
    k.box(.674*sign,.737,1.191,.247,.337,.852,seat)
    k.beam(p(.676,.824,.716),p(.641,Y-.134,.679),.042,.043,dark,true)
    k.beam(p(.635,Y-.144,.678),p(-.651,.797,.696),.034,.038,satin,true)
  }
  k.solid(new T.TorusGeometry(.171,.018,6,21),[-.375,.868,-.334],[1,1,1],satin,[-.47,0,0])
  k.box(-.375,.871,-.331,.334,.022,.021,silver)
  cyl(k,-.375,.869,-.337,.053,.064,dark)
  k.box(0,.577,-.612,1.418,.502,.161,seat)
  k.box(0,.595,1.463,1.437,.647,.323,seat)
  k.box(0,.81,1.27,1.465,.167,.593,seat)
  k.box(0,.932,1.598,1.465,.039,.072,intake)
  k.box(0,.887,-.687,1.412,.026,.062,intake)
}
// Removable skin and its ribbed inner pressing. An intact lid covers a separate bay.
function lids(k,hood,boot,coat,id){
  for(const side of [-1,1]){
    const p=(x,y,z)=>[side*x,y,z]
    function top(u,t,rear){
      const z=rear?mix(1.641,2.328,t):mix(-2.319,-.709,t)
      const h=rear?deck(z):bonnet(z),crown=rear?.024:.027
      const raised=.046*(1-ramp((u-.348)*3.6))*ramp((t-.045)*2.96)*ramp((.994-t)*5.7)
      const lip=.021*ramp((t-.76)*4.24)
      return p(.69*u,h+crown*(1-u*u)+(rear?lip:raised),z)
    }
    for(const rear of [false,true]){
      const kit=rear?boot:hood
      const f=(u,v)=>top(u,v,rear)
      sheet(kit,12,rear?8:14,f,coat)
      const bottom=(u,v)=>{const [x,y,z]=f(u,v);return [x,y-.028,z]}
      sheet(kit,5,6,bottom,satin)
      for(const i of [0,1])sheet(kit,12,1,(u,v)=>{const q=f(u,i);q[1]-=.029*v;return q},coat)
      sheet(kit,8,1,(u,v)=>{const q=f(1,u);q[1]-=.029*v;return q},coat)
      arc(k,lin(8,t=>{const q=f(1,t);q[1]-=.008;return q}),.011,dark,.021)
      for(const x of [.34,.79])arc(kit,lin(5,t=>bottom(x,.025+.95*t)),.031,iron,.03)
    }
    // Embossed air extractor and hood pins.
    for(let j=0;j<6;j++){
      const loc=top(.672,.564+j*.037,false)
      hood.box(...loc,.198,.013,.036,intake,[-.021,0,0])
      hood.box(loc[0],loc[1]+.009,loc[2]-.013,.205,.009,.014,coat,[-.021,0,0])
    }
    for(const t of [.087,.921]){
      const [x,y,z]=top(.839,t,false)
      cyl(hood,x,y+.006,z,.029,.009,silver,[0,0,0],12)
      hood.box(x,y+.013,z,.012,.013,.045,dark,[0,.41,0])
    }
    // Engine, cooling, headers and shock tops remain visible with the hood missing.
    k.box(.551*side,.513,-1.485,.286,.481,1.621,satin)
    k.box(.441*side,.529,1.955,.435,.584,.675,satin)
    cyl(k,.571*side,.761,-1.44,.104,.068,iron,[0,0,0])
    cyl(k,.571*side,.808,-1.44,.051,.028,tin,[0,0,0])
    k.box(.247*side,.646,-1.461,.205,.153,.733,mat(0xa03918,.45,.41),[0,0,-side*.24])
    for(let j=0;j<6;j++)k.box(.248*side,.726,-1.776+j*.129,.194,.018,.026,rim,[0,0,-side*.24])
    for(let j=0;j<4;j++){
      const z=-1.733+j*.164
      k.beam(p(.291,.593,z),p(.402,.407,z+.14),.069,.067,rim,true)
    }
    k.beam(p(.587,.804,-1.44),p(.263,.835,-.78),.027,.031,silver)
    // Ignition harness, inner fender beads and coolant plumbing.
    k.box(.678*side,.773,-1.489,.042,.148,1.566,satin)
    k.box(.677*side,.844,-1.489,.033,.014,1.573,iron)
    for(let j=0;j<4;j++){
      const z=-1.756+j*.159
      const lead=[p(.081,.749,-1.798+.021*j),p(.122,.787-.006*j,z+.047),p(.34,.763,z),p(.358,.647,z-.018)]
      arc(k,lead,.016,intake)
      k.box(.282*side,.765,z+.014,.019,.019,.037,rim)
    }
    for(const z of [-1.03,-1.83])cyl(k,.341*side,.705,z,.016,.033,rim,[0,0,0],8)
    const hose=[p(.187,.664,-1.968),p(.241,.751,-1.92),p(.401,.77,-2.02),p(.435,.749,-2.113)]
    arc(k,hose,.045,seat,.045,true)
    cyl(k,.437*side,.757,-2.088,.031,.031,rim,end,12)
    k.box(.526*side,.764,-.961,.214,.066,.313,side>0?satin:rim)
    k.box(.526*side,.801,-.961,.186,.012,.29,seat)
    for(const j of [-1,1])cyl(k,.547*side,.811,-.961+j*.103,.023,.022,j===1?rim:red,[0,0,0],8)
    // Rear fuel cell and structural members.
    k.box(.414*side,.839,1.983,.046,.033,.654,iron)
    k.box(.619*side,.802,1.99,.119,.137,.656,dark)
    k.box(.678*side,.851,1.985,.021,.104,.661,satin)
    k.box(.47*side,.848,1.961,.018,.013,.602,rim)
    for(const t of [1.77,2.213])cyl(k,.414*side,.853,t,.019,.014,rim,[0,0,0],8)
  }
  k.box(0,.459,-1.496,.612,.337,1.129,satin)
  k.box(0,.545,-2.127,1.132,.478,.081,dark)
  k.box(0,.779,-2.127,1.179,.046,.097,silver)
  k.box(0,.791,-2.13,.751,.022,.093,iron)
  for(let j=0;j<17;j++)k.box(-.326+j*.041,.805,-2.127,.012,.009,.089,satin)
  cyl(k,.53,.805,-2.126,.044,.018,tin,[0,0,0],12)
  cyl(k,0,.732,-1.396,.235,.139,iron,[0,0,0],26)
  cyl(k,0,.803,-1.396,.235,.03,rim,[0,0,0],26)
  cyl(k,0,.822,-1.396,.212,.019,satin,[0,0,0],26)
  cyl(k,0,.843,-1.396,.043,.026,tin,[0,0,0],12)
  k.box(0,.65,1.995,1.105,.375,.562,mat(0x732e21,.44,.33))
  cyl(k,.028,.859,2.03,.092,.048,rim,[0,0,0])
  cyl(k,.028,.882,2.03,.082,.011,iron,[0,0,0])
  k.box(.028,.89,2.03,.031,.015,.114,tin,[0,.47,0])
  arc(k,[[-.326,.845,1.687],[-.291,.855,1.834],[-.173,.857,1.881],[-.043,.849,2.03]],.024,dark,.024,true)
  if(id%3!==1){
    // Low body-colour kick spoiler, black undercut.
    for(const s of [-1,1]){
      const lip=(u,v)=>[s*u*.699,.929+.03*(1-u*u)+v*.059,2.239+v*.077]
      sheet(boot,9,2,lip,intake)
      sheet(boot,9,2,(u,v)=>{const [x,y,z]=lip(u,v);return [x,y,z+.011]},coat)
      sheet(boot,8,2,(u,v)=>[s*u*.703,.994+.017*(1-u*u)+v*.011,2.244+v*.085],coat)
      sheet(boot,8,1,(u,v)=>[s*u*.703,1.005+.017*(1-u*u)-v*.022,2.329],coat)
    }
  }
}

function details(k,front,rear,coat,id){
  // Tapered bright bumpers wrap around the quarters.
  for(const q of [-1,1]){
    const kit=q>0?rear:front,h=q>0?.442:.452
    const sections=[[-.956,2.21],[-.953,2.28],[-.93,2.348],[-.89,2.382],[-.814,2.404],[-.593,2.426],[-.273,2.438],[0,2.441],[.273,2.438],[.593,2.426],[.814,2.404],[.89,2.382],[.93,2.348],[.953,2.28],[.956,2.21]]
    const lines=sections.map(([x,z])=>[[.071,-.093],[.069,-.029],[.053,-.006],[.035,.002],[.018,.006],[-.027,.006],[-.052,-.004],[-.073,-.033],[-.072,-.091],[.071,-.093]].map(([y,d])=>[x+Math.sign(x)*d*ramp((Math.abs(x)-.836)/.106),y+h,q*(z+d)]))
    for(const [a,b,m] of [[0,4,silver],[4,5,id%2?iron:satin],[5,8,rim],[8,9,iron]])loft(kit,lines.map(l=>l.slice(a,b+1)),m)
    for(const s of [-1,1]){
      kit.box(s*.542,h,q*2.435,.063,.178,.052,satin,[0,-s*q*.053,0])
      kit.box(s*.542,h+.039,q*2.463,.039,.013,.01,silver)
      k.box(s*.541,h,q*2.263,.11,.117,.203,iron)
    }
    const e=q>0?2.33:-2.325,w=waist(e),y=shoulder(e)
    for(const s of [-1,1]){
      const ring=[[.695,head(e)],[w-.084,y+.013],[w-.042,y+.002],[w-.016,y-.026],[w,y-.11],[w-.019,.56],[flank(e,.339),.339],[flank(e,q>0?.227:.168),q>0?.227:.168],[.625,q>0?.227:.168],[0,q>0?.212:.196],[0,q>0?deck(e)+.034:bonnet(e)+.026]]
      ring.push(ring[0])
      for(let i=1;i<ring.length;i++){
        const [a,b]=[ring[i-1],ring[i]]
        panel(k,[.449*s,.634,e],[s*a[0],a[1],e],[s*b[0],b[1],e],[0,0,-s],coat)
      }
      k.box(.367*s,.312,e-q*.065,.734,.153,.123,satin)
    }
  }
  bevel(k,0,.276,2.336,1.109,.098,.037,satin,.008)
  bevel(k,0,.28,2.34,1.064,.067,.029,intake,.007)
  k.box(0,.248,2.344,.98,.006,.008,rim)
  // Rear blacked-out lamp cove. Each two-cell ruby lens is deeply recessed
  // and ribbed, with a narrow bright reversing light at its inner end.
  bevel(k,0,.701,2.337,1.764,.344,.082,tin,.054)
  bevel(k,0,.701,2.343,1.738,.32,.075,intake,.009)
  bevel(k,0,.701,2.349,1.702,.286,.066,dark,.009)
  bevel(k,0,.697,2.355,.387,.192,.017,iron,.018)
  bevel(k,0,.697,2.359,.374,.181,.015,mat(0x161c22,.317,.14),.008)
  for(const s of [-1,1]){
    bevel(k,.53*s,.713,2.355,.607,.19,.062,rim,.029)
    bevel(k,.53*s,.713,2.361,.591,.172,.058,satin,.021)
    bevel(k,.542*s,.715,2.366,.537,.149,.046,red,.019)
    bevel(k,.27*s,.713,2.37,.053,.127,.02,cool,.01)
    const n=id%3===1?3:2
    for(let j=0;j<n;j++){
      const len=.501/n,x=(.307+len*(j+.5))*s
      bevel(k,x,.717,2.371,len-.021,.115,.028,mat(0xd00603,.156,.22,.62),.009)
      bevel(k,x,.717,2.375,len-.034,.069,.022,lamp,.006)
      k.box(x,.733,2.377,len-.05,.013,.004,mat(0xff4016,.157,.07,2.24))
    }
    for(let i=0;i<21;i++)k.box(s*(.329+i*.022),.712,2.377,.003,.105,.005,red)
    for(const y of [.633,.757])cyl(k,.161*s,y,2.363,.006,.007,tin,end,6)
    k.box(.735*s,.381,2.336,.139,.027,.021,red)
    cyl(k,.673*s,.232,2.282,.077,.252,iron,end,20)
    cyl(k,.673*s,.232,2.389,.071,.049,silver,end,20)
    cyl(k,.673*s,.232,2.415,.063,.007,dark,end,20)
  }
  // Long black grille with two isolated sealed-beam pods on either side.
  bevel(k,0,.654,-2.331,1.761,.295,.069,tin,-.028)
  bevel(k,0,.654,-2.337,1.733,.273,.062,satin,-.024)
  bevel(k,0,.654,-2.342,1.686,.245,.059,dark,-.013)
  for(let i=0;i<7;i++)for(let j=-4;j<=4;j++)k.box(.099*j,.57+i*.028,-2.348,.099,.008,.016,i%2?satin:iron)
  for(let i=-6;i<=6;i++)k.box(.069*i,.65,-2.357,.009,.193,.012,iron)
  k.box(0,.655,-2.366,.022,.241,.034,silver)
  for(const s of [-1,1]){
    for(let j=0;j<2;j++){
      const x=(.533+j*.209)*s,y=.661
      cyl(k,x,y,-2.351,.104,.039,tin,end,20)
      cyl(k,x,y,-2.372,.093,.014,satin,end,20)
      cyl(k,x,y,-2.383,.079,.019,j?white:cool,end,20)
      for(let i=-2;i<=2;i++)k.box(x+.024*i,y,-2.393,.004,.136,.003,rim)
    }
    k.box(.668*s,.318,-2.336,.257,.085,.031,intake)
    k.box(.668*s,.318,-2.354,.221,.059,.016,honey)
    k.box(.665*s,.205,-2.282,.398,.057,.204,satin)
  }
  bevel(k,0,.296,-2.341,.83,.143,.037,satin,-.025)
  for(let j=0;j<3;j++)k.box(0,.262+.034*j,-2.352,.784,.009,.012,iron)
  k.box(0,.18,-2.301,1.71,.043,.17,intake)
  // Exposed stamped floor, prop shaft, rear axle, exhausts and oil pan.
  k.box(0,.309,.049,1.54,.219,4.343,dark)
  k.box(0,.313,.012,1.71,.161,1.973,satin)
  cyl(k,0,.184,.05,.073,2.62,iron)
  cyl(k,0,.264,1.406,.07,1.68,iron,side)
  orb(k,0,.248,1.403,.181,.146,.199,satin)
  k.box(0,.189,-1.405,.536,.16,.702,iron)
  k.box(0,.189,1.947,.741,.146,.466,iron)
  for(const sign of [-1,1]){
    k.box(sign*.531,.21,-.112,.11,.126,3.962,satin)
    for(let i=0;i<9;i++)k.box(sign*.636,.205,-.873+i*.215,.314,.046,.036,iron)
    const pipe=[[.366,.335,-1.51],[.282,.173,-.626],[.282,.173,.929],[.467,.234,1.673],[.669,.226,2.289]]
    arc(k,pipe.map(([x,y,z])=>[x*sign,y,z]),.079,rim,.079,true)
    cyl(k,sign*.282,.17,.558,.108,.501,iron)
  }
}
function wheelGeom(hero){
  const k=new Kit(),rubber=mat(0x1b1b1b,.746,.034),bead=mat(0x282625,.59,.15)
  const rot=[0,PI/2,0]
  cyl(k,0,0,0,.357,.225,rubber,side,hero?30:20)
  for(const s of [-1,1]){
    for(const [x,r,t,m] of [[.099,.326,.034,rubber],[.124,.311,.006,bead],[.124,.24,.009,bead],[.131,.212,.014,tin],[.111,.187,.016,iron]]){
      k.solid(new T.TorusGeometry(r,t,hero?4:3,hero?24:16),[x*s,0,0],[1,1,1],m,rot)
    }
    cyl(k,.106*s,0,0,.2,.023,dark,side,24)
    cyl(k,.131*s,0,0,.071,.022,rim,side,16)
    cyl(k,.148*s,0,0,.047,.026,intake,side,16)
    cyl(k,.159*s,0,0,.029,.011,tin,side,12)
    for(let i=0;i<5;i++){
      const a=2*PI*i/5
      const pt=(x,r,t)=>[s*x,r*Math.cos(a+t),r*Math.sin(a+t)]
      k.quad(pt(.141,.064,-.442),pt(.141,.064,.442),pt(.137,.212,.207),pt(.137,.212,-.207),rim)
      k.quad(pt(.142,.067,-.35),pt(.142,.067,.35),pt(.14,.182,.165),pt(.14,.182,-.165),iron)
      cyl(k,...pt(.147,.058,.594),.01,.013,silver,side,6)
      for(const b of [.166,.31,.45])k.quad(pt(.114,.263,b-.049),pt(.114,.263,b+.049),pt(.114,.282,b+.049),pt(.114,.282,b-.049),rim)
    }
  }
  return k.geometry()
}

function dial(id){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=256
  const c=canvas.getContext('2d')
  c.translate(256,128);c.transform(1,0,-.143,1,0,0)
  c.textAlign='center';c.textBaseline='middle'
  c.font='900 282px "Arial Black",Arial,sans-serif'
  c.fillStyle='#fff';c.fillText(codes[id],-9,9,392)
  const stamp=new T.CanvasTexture(canvas)
  stamp.anisotropy=8
  return stamp
}
function coachwork(id,material,probe){
  const m=material.clone(),soil={value:0}
  m.userData.soil=soil
  const stamp=dial(id)
  m.addEventListener('dispose',()=>stamp.dispose())
  m.envMapIntensity=.66
  m.customProgramCacheKey=()=> 'coachwork-v5'
  m.onBeforeCompile=s=>{
    material.onBeforeCompile(s)
    s.uniforms.finishProbe={value:probe?.texture||probe}
    s.uniforms.soil=soil;s.uniforms.numberMap={value:stamp};s.uniforms.style={value:id}
    s.vertexShader='attribute vec3 rest;varying vec3 shellPt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshellPt=rest;')
    s.fragmentShader=`
      varying vec3 shellPt;
      uniform sampler2D numberMap;
      uniform samplerCube finishProbe;
      uniform float soil,style;
      float band(float a,float b,float x){float e=min(fwidth(x)*.6,.03)+.0007;return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x));}
      float decal(vec2 uv){
        return texture2D(numberMap,clamp(uv+.5,.002,.998)).a*band(-.498,.498,uv.x)*band(-.498,.498,uv.y);
      }`+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 P=shellPt;
        float crush=smoothstep(.035,.29,distance(P,loc));
        float coach=1.-step(.0002,abs(fs.r-.282));
        float chrome=step(.746,fs.g);
        float windowPane=1.-step(.096,fs.r);
        vec3 ivory=vec3(.962,.826,.587),ink=vec3(.012,.014,.019);
        vec3 motif=style<.5||style==3.||style==7.?ink:style==6.?vec3(.924,.547,.121):ivory;
        float spec=mod(style,3.);
        vec3 panel=diffuseColor.rgb;
        if(coach>.5){
          float width=abs(P.x);
          if(width>.819&&P.y<.906){
            float rise=.189*smoothstep(.347,1.29,P.z);
            float line=P.y-rise;
            float trim=band(.242,.324,line)+band(.338,.347,line);
            if(spec==1.)trim=band(.238,.341,P.y)+band(.36,.375,P.y)+band(.768,.776,P.y);
            if(spec==2.)trim=band(.281,.339,P.y)+band(.726,.748,P.y)+band(.757,.763,P.y);
            if(style==3.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.853,.105,.03),band(.173,.38,line));
            diffuseColor.rgb=mix(diffuseColor.rgb,motif,trim*.882);
            vec2 center=vec2(-sign(P.x)*(P.z+.032),P.y-.555);
            float ring=spec==1.?max(abs(center.x)*.86,abs(center.y)*1.16):length(center);
            diffuseColor.rgb=mix(diffuseColor.rgb,ink,1.-smoothstep(.283,.291,ring));
            diffuseColor.rgb=mix(diffuseColor.rgb,ivory,1.-smoothstep(.267,.274,ring));
            diffuseColor.rgb=mix(diffuseColor.rgb,ink,decal(center*vec2(1.89,2.93)));
          }
          bool hood=P.y>.803&&P.z<-.71&&P.z>-2.322;
          bool trunk=P.y>.899&&P.z>1.64&&P.z<2.3299;
          if(width<.678&&(hood||trunk)){
            float stripe=abs(width-.176)-.114;
            float mask=(1.-smoothstep(-.003,.003,stripe))+band(.017,.029,stripe);
            if(spec==1.)mask=band(.424,.536,width)+band(.551,.568,width);
            if(spec==2.)mask=band(.0,.248,width)+band(.27,.29,width);
            if(style==3.||style==5.)mask=band(-.421,-.239,P.x)+band(-.211,-.165,P.x);
            if(spec==2.&&hood)diffuseColor.rgb=mix(ink,panel,.047);
            diffuseColor.rgb=mix(diffuseColor.rgb,motif,mask*.939);
          }
          if(P.y>1.238){
            vec3 digits=motif;
            if(spec==1.){
              diffuseColor.rgb=mix(diffuseColor.rgb,motif,smoothstep(1.238,1.29,P.y));
              digits=panel;
            }
            float n=decal(vec2(P.x,.313-P.z)*vec2(1.07,1.79));
            diffuseColor.rgb=mix(diffuseColor.rgb,digits,n*.919);
          }
        }
        float badge=0.;
        if(abs(P.z-2.359)<.001&&abs(P.x)<.185&&abs(P.y-.697)<.091){
          badge=decal(vec2(P.x,P.y-.697)*vec2(3.51,6.51));
          diffuseColor.rgb=mix(diffuseColor.rgb,ivory,badge);
        }
        vec3 n0=abs(normalize(cross(dFdx(P),dFdy(P))));
        vec2 st=n0.y>.68?P.xz:n0.x>n0.z?P.zy:P.xy;
        vec2 uv=st+vec2(.813,.423)*style;
        vec2 splash=uv*32.;
        vec4 bead=texture2D(grit,(floor(splash)+.5)/512.);
        vec2 beadVec=(fract(splash)-.5)+(bead.rg-.5)*.578;
        float radius=.031+.159*bead.b*bead.b;
        float fade=clamp(length(fwidth(splash))*.52,.018,.225);
        float drop=(1.-smoothstep(radius-fade,radius+fade,length(beadVec)))*step(.492,bead.a)
                   *(coach+windowPane)*(1.-smoothstep(.188,.717,length(fwidth(splash))));
        vec3 a=texture2D(grit,uv*.0178).rgb;
        vec3 b=texture2D(grit,uv*.073).rgb;
        vec3 c=texture2D(grit,uv*.426).rgb;
        float mottling=dot(vec3(a.r,b.g,c.b),vec3(.45,.29,.26));
        float shade=.23+soil*.482+(.16+.27*soil)*exp(-pow(3.86*abs(abs(P.z-.49)-1.43),2.));
        float mud=smoothstep(.38,.766,mottling+.518*(shade-P.y))*(.395+soil);
        mud=clamp(mud+.28*smoothstep(.761,.857,mottling),0.,1.)*(1.-windowPane*.87)*(1.-step(.26,fs.b))*(1.-badge*.85);
        float scratch=texture2D(grit,uv*vec2(.018,.448)).r;
        float wear=coach*smoothstep(.658,.816,.26*a.r+.31*b.r+.16*c.g+.27*scratch+.074*(1.-smoothstep(.14,.56,P.y)));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.15,.065,.028),vec3(.496,.36,.182),c.g),wear);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.079,.063,.041),crush*smoothstep(.43,.766,mottling));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.044,.024,.012),vec3(.208,.136,.077),b.b*.61+c.r*.39),mud);
        totalEmissiveRadiance=fs.b*diffuseColor.rgb*(1.-crush*.995)+ivory*badge*.45;
      `)
      .replace('fs.r+pores*.34','fs.r+pores*.34+.081*crush+.294*mud+.166*wear')
      .replace('normal=normalize(normal+fleck*(.008+.081*fs.r));', 'normal=normalize(normal+fleck*(.007+.045*fs.r)+vec3(beadVec,0.)*drop*1.41);')
      .replace('#include <opaque_fragment>',`
         vec3 eye=normalize(vViewPosition);
         vec3 bounce=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
         float grazing=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
         vec3 env=textureLod(finishProbe,bounce,roughnessFactor*5.2).rgb;
         env=mix(vec3(.063,.043,.027),min(env,vec3(4.1)),smoothstep(-.21,.057,bounce.y));
         float gloss=coach*(.054+.22*grazing)+chrome*(.28+.181*grazing)+windowPane*(.247+.331*grazing);
         outgoingLight=mix(outgoingLight,env,gloss*(1.-mud)*(1.-crush*.64));
         if(windowPane>.5){
           float line=P.z*10.;
           float width=.024+min(fwidth(line)*.573,.32);
           float filament=(1.-smoothstep(.0,width,abs(fract(line)-.5)))*.008/width*step(.756,P.z);
           outgoingLight=mix(outgoingLight*vec3(.912,.947,1.),vec3(.08,.046,.025),filament);
         }
         outgoingLight*=1.-.21*drop;
         outgoingLight+=vec3(.12,.096,.06)*drop*smoothstep(.025,.118,beadVec.y-beadVec.x);
         if(fs.b>2.4)outgoingLight=vec3(3.21,.039,.006)*(1.-crush*.965)+.026*env;
         #include <opaque_fragment>`)
  }
  return m
}

export function makeClassic(id,material,probe){
  const main=new Kit(),panels=Array.from({length:4},()=>new Kit())
  const coat=mat(enamel[id],.282,.358)
  for(const s of [-1,1])quarters(main,coat,s,id===0)
  roof(main,coat,id)
  lids(main,panels[2],panels[3],coat,id)
  details(main,panels[0],panels[1],coat,id)
  return {body:geometry(main),wheel:wheelGeom(id===0),parts:panels.map(geometry),paint:coachwork(id,material,probe)}
}
