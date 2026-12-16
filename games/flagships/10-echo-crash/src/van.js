import * as T from 'three'
import {Kit,mat,V} from './geo.js'

// Breakwater, a short-hood panel van with twin cargo doors. All dimensions in body-local metres; nose is -Z.
// Both detachable and fixed panels retain these coordinates after deformation.
const enamel=[0x00797d,0xa33424,0x334965,0x497249,0x99441b,0x683453,0x214d56,0x566c77]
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
  if(long<.24){k.point(a,n,m);k.point(b,n,m);k.point(c,n,m);return}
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

// A continuous bowed waist, inset sill and flared pressed wheel wells.
// R and L share the stamp up to the cab. Only R has a sliding freight door.
const axle=1.52, radius=.446
const seal=mat(0x111317,.572,.054), vinyl=mat(0x643521,.601,.08)
const chalk=mat(0xf6e5bf,.282,.268),stop=mat(0xd31609,.128,.21,.87)
const bright=mat(0xffbd53,.174,.11,1.6),oak=mat(0x885332,.63,.025)
const up=[0,0,0],round=(x,r)=>r-Math.sqrt(Math.max(0,r*r-x*x))
const sill=z=>.239+.035*ramp((Math.abs(z)-1.94)/.39)
const brow=z=>1.144-.118*ramp((-z-1.665)/.675)
const bend=z=>round(Math.max(0,Math.abs(z)-2.171),.169)
const width=(y,z)=>.972+.008*bell((y-.859)/.243)-.081*ramp((.607-y)/.402)
  -.055*ramp((y-1.091)/.955)-bend(z)-.011*bell((y-1.076)/.021)
  +.016*bell((Math.abs(z)-axle)/.53)*bell((y-.701)/.386)
function flanks(k,s,paint,hi){
  const P=(y,z,d=0)=>[s*(width(y,z)+d),y,z]
  const well=hi?26:16
  const stations=lin(hi?40:28,t=>mix(-2.337,2.337,t)).filter(z=>Math.abs(Math.abs(z)-axle)>radius+.01&&Math.abs(z)<2.19)
  for(const sign of [-1,1]){
    const m=sign*axle
    stations.push(...[2.235,2.289,2.321,2.335,2.34].map(z=>sign*z))
    for(const side of [-1,1])stations.push(m+side*(radius+.004))
    stations.push(...lin(well,a=>m+radius*Math.cos(PI*a)))
  }
  stations.push(-1.746,-.455,.958)
  const rows=stations.sort((a,b)=>a-b).map(z=>{
    const dist=Math.abs(Math.abs(z)-axle)
    const bottom=dist<=radius+.00001?.379+Math.sqrt(Math.max(0,radius*radius-dist*dist)):sill(z)
    const row=[[s*.685,bottom,z],P(bottom,z)]
    const t=brow(z)
    for(const h of [.318,.436,.601,.748,.897,.989,1.036,1.07,1.086,1.112]){
      const a=clamp((h-.239)/(1.144-.239))
      const y=mix(Math.max(h,bottom+(t-bottom)*.22*a),mix(bottom,t,a),.08)
      row.push(P(Math.min(y,t-.004*(1-a)),z))
    }
    row.push(P(t,z))
    return row
  })
  loft(k,rows.map(r=>r.slice(0,2)),dark)
  loft(k,rows.map(r=>r.slice(1)),paint)
  for(const m of [-axle,axle]){
    const rings=lin(well,u=>{
      const at=(r,d)=>P(.379+r*Math.sin(PI*u),m+r*Math.cos(PI*u),d)
      const lip=at(radius-.005,.021)
      return [[s*.646,lip[1],lip[2]],lip,at(radius+.002,.024),at(radius+.013,.022),at(radius+.034,.017),at(radius+.075,-.004)]
    })
    loft(k,rings.map(r=>r.slice(0,2)),seal)
    loft(k,rings.map(r=>r.slice(1,3)),satin)
    loft(k,rings.map(r=>r.slice(2,4)),silver)
    loft(k,rings.map(r=>r.slice(3)),paint)
    for(const d of [-1,1]){
      const z=m+d*radius
      arc(k,[P(.379,z,.022),P(.314,z,.023),P(sill(z),z,.012)],.014,silver,.023)
      k.box(s*.784,.317,z,.235,.156,.023,dark)
    }
    // Wheel tub and splash apron.
    k.box(.684*s,.581,m,.099,.539,.863,dark)
    k.box(.838*s,.245,m+.447,.234,.282,.028,seal,[-.142,0,0])
    k.box(.838*s,.332,m+.451,.236,.027,.019,iron)
  }
  const edge=(y,start,to,d,w,c,n)=>arc(k,lin(n,u=>P(y,mix(start,to,u),d)),w,c)
  edge(.323,-1.066,1.066,.016,.042,satin,9)
  edge(.346,-1.066,1.066,.016,.013,tin,9)
  edge(1.077,-1.754,2.148,.004,.012,satin,17)
  edge(1.104,-1.736,2.148,.008,.014,rim,17)
  const seam=(z,a,b)=>arc(k,lin(13,t=>P(mix(a,b,t),z,.004)),.009,seal)
  const start=Math.acos(-.24/.538)
  seam(-1.76,.379+.538*Math.sin(start),1.14)
  const cut=lin(11,u=>{
    const a=mix(start,.428,u)
    return P(.379+.538*Math.sin(a),-axle+.538*Math.cos(a),.004)
  })
  arc(k,[...cut,P(.512,-1.018,.005),P(.389,-1.018,.005)],.0065,seal)
  seam(-.515,.331,1.95)
  if(s>0){
    seam(-.393,.331,1.945);seam(1.03,.331,1.945)
    edge(.381,-.399,1.027,.004,.013,dark,8)
    edge(1.044,1.031,2.161,.013,.027,satin,7)
    edge(1.063,1.031,2.161,.017,.012,silver,7)
    edge(1.861,-.391,1.021,.009,.011,seal,6)
  }else{
    // Driver side bayonet fuel cap.
    for(const [x,r,c] of [[.981,.091,seal],[.989,.078,tin],[.994,.066,iron]])cyl(k,-x,.739,.732,r,.014,c,side,20)
    k.box(-1.006,.745,.732,.013,.022,.103,silver,[.36,0,0])
  }
  for(const z of s>0?[-.702,-.221]:[-.702]){
    const x=width(.991,z)
    orb(k,s*x,.973,z,.015,.048,.113,satin)
    k.box(s*(x+.023),.996,z,.033,.026,.181,tin)
    for(const a of [-1,1])k.box(s*(x+.012),.991,z+a*.081,.044,.03,.024,rim)
    cyl(k,s*(x+.011),.899,z+.068,.019,.021,rim,side,8)
    k.box(s*(x+.022),.898,z+.068,.006,.018,.004,dark)
  }
  for(const z of [-2.115,2.117]){
    const x=width(.672,z)
    k.box(x*s,.672,z,.02,.066,.154,satin)
    k.box((x+.011)*s,.672,z,.013,.052,.128,z>0?red:honey)
    k.box((x+.017)*s,.685,z,.006,.01,.119,z>0?stop:bright)
  }
  // Gutter-mounted telescoping mirror. Its bright face is inset into a rolled lip.
  for(const y of [1.09,1.489]){
    const p=P(y,-1.433)
    k.box(...p,.039,.068,.058,rim)
    k.beam(p,[1.085*s,1.269+(y-1.268)*.36,-1.503],.021,.025,silver)
  }
  bevel(k,s*1.091,1.313,-1.538,.149,.236,.027,silver,-.063)
  bevel(k,s*1.091,1.313,-1.543,.128,.209,.022,rim,-.015)
  k.box(s*1.095,1.313,-1.474,.135,.224,.027,seal,[0,s*.228,0])
  k.box(s*1.1,1.313,-1.456,.117,.201,.009,glass,[0,s*.228,0])
}

// Curved single sweep windscreen, open side windows and raised rain gutter.
const cabZ=t=>-1.746+.308*t
const cabY=t=>1.144+.795*t
const screen=(u,t)=>[u*(.946-.04*t),cabY(t)+.032*(1-u*u)*t,
  cabZ(t)-.108*(1-.48*u*u-.52*u**6)]
function cabin(k,paint,hi){
  for(const s of [-1,1]){
    const p=(y,z,d=0)=>[s*(width(y,z)+d),y,z]
    const ws=(u,t)=>screen(s*u,t)
    const aft=hi?21:14
    const zz=lin(aft,u=>mix(-.516,2.166,u)).concat([2.21,2.262,2.309,2.333,2.34])
    const post=zz.map(z=>lin(hi?11:7,t=>p(cabY(t),z)))
    loft(k,post,paint)
    sheet(k,2,10,(u,t)=>{
      const a=ws(1,t),b=p(cabY(t),cabZ(t)+.111)
      return [mix(a[0],b[0],u)+s*.009*Math.sin(PI*u),a[1],mix(a[2],b[2],u)]
    },paint)
    sheet(k,hi?15:10,9,(u,t)=>ws(.969*u,t),glass)
    sheet(k,2,8,(u,t)=>ws(.969+.031*u,t),seal)
    arc(k,lin(9,t=>ws(.988,t)),.014,silver)
    for(const t of [0,1]){
      arc(k,lin(11,u=>ws(u,t)),.039,dark)
      arc(k,lin(11,u=>ws(u,t)),.017,silver,.048)
    }
    for(const [u,w,m] of [[.119,.018,satin],[.136,.009,silver]])arc(k,lin(5,t=>p(cabY(t),cabZ(t)+u)),w,m)
    for(const [z,w,m] of [[-.55,.061,paint],[-.589,.019,seal],[-.602,.009,rim]]){
      arc(k,lin(7,t=>p(cabY(t),z)),w,m)
    }
    for(const y of [1.148,1.91]){
      const z=cabZ((y-1.144)/.795)+.082
      k.beam(p(y,z),p(y,-.506),.039,.039,satin)
      k.beam(p(y+.017,z,.018),p(y+.017,-.506,.018),.018,.022,silver)
    }
    const vent=t=>p(cabY(t),-1.307+.046*t)
    sheet(k,5,4,(u,t)=>p(cabY(t),mix(cabZ(t)+.12,-1.307+.046*t,u)),glass)
    arc(k,lin(5,vent),.024,tin)
    k.box(s*.913,1.29,-1.285,.077,.027,.037,satin)
    // Wiper arms, bezels and the chrome nozzle in front of the screen.
    const blades=[ws(.119,.046),ws(.382,.101),ws(.572,.154),ws(.829,.212)]
    for(const a of blades)a[2]-=.017
    arc(k,blades,.017,satin,.023)
    const a=ws(.081,.008);a[2]-=.052
    k.beam(a,blades[2],.013,.015,rim)
    cyl(k,...a,.026,.026,iron,up,8)
  }
  // Top profile is a shallow compound arch. Rolled ends close against the gutters.
  const roof=(x,z)=>{
    const fore=ramp((-z-1.174)/.365),aft=ramp((z-2.077)/.258)
    return [x,2.115-.045*x*x-.118*round(Math.max(0,Math.abs(x)-.741),.18)/.18
      -(.098*fore+.096*aft)*(1-.63*x*x),z]
  }
  const front=u=>-1.546+.108*(.48*u*u+.52*u**6)
  for(const s of [-1,1]){
    const P=(u,t)=>{
      const z=mix(front(u),2.34-bend(.948*u+1.392),t)
      const q=roof(.92*u*s,z)
      q[1]=Math.max(1.944,q[1])
      return q
    }
    const r=[0,.162,.323,.491,.653,.777,.83,.874,.905,.937,.965,.984,.994,1]
    const rows=lin(hi?30:19,t=>r.map(u=>P(u,t)))
    loft(k,rows,chalk)
    const eave=(u,t)=>{
      const top=P(1,t),z=top[2],edge=width(1.939,z)
      return [mix(edge*s,top[0],u),mix(1.938,top[1],u),z]
    }
    sheet(k,2,22,eave,chalk)
    // The rain gutter follows the radius of the D-pillar round to the tail.
    const rounded=lin(6,t=>{
      const a=PI*t*.5
      return [s*(.751+.17*Math.cos(a)),1.943,2.171+.172*Math.sin(a)]
    })
    const edge=rounded.map(([x,y,z],i)=>{
      const a=PI*i/12
      return [[x,1.908,z],[x,y,z],[x-s*.028*Math.cos(a),1.982,z-.027*Math.sin(a)],[x-s*.097*Math.cos(a),1.999,z-.079*Math.sin(a)]]
    })
    loft(k,edge,chalk)
    arc(k,rounded,.024,silver)
    k.beam(rounded.at(-1),[0,1.943,2.343],.022,.023,silver)
    k.box(s*.911,1.926,-1.391,.061,.056,.133,paint)
    arc(k,lin(16,t=>eave(0,t)),.033,silver)
    arc(k,lin(16,t=>eave(.5,t)),.016,satin)
    sheet(k,13,3,(u,v)=>{
      const a=screen(s*u,1),b=P(u,0)
      return [mix(a[0],b[0],v),mix(a[1],b[1],v),mix(a[2],b[2],v)-.01*Math.sin(PI*v)]
    },chalk)
    sheet(k,13,3,(u,v)=>{
      const b=P(u,1),a=[s*.917*u,1.939,2.34-bend(1.421+.919*u)]
      return a.map((n,j)=>mix(n,b[j],v))
    },chalk)
    for(const u of [.17,.38,.591,.733]){
      arc(k,lin(10,t=>roof(s*u,mix(-.341,2.146,t))),.018,chalk,.024)
    }
    // Chrome roof rack with stained wood runways and low hoop rails.
    const x=.752*s
    for(const z of [-.238,.878,1.955]){
      k.box(x,2.091,z,.104,.059,.135,seal)
      k.box(x,2.152,z,.056,.118,.058,silver)
      k.box(x,2.099,z,.092,.029,.118,rim)
      k.box(.386*s,2.145,z,.772,.027,.042,iron)
    }
    arc(k,[[x,2.12,-.24],[x,2.192,-.24],[x,2.212,-.202],[x,2.212,.878],[x,2.212,1.913],[x,2.198,1.955],[x,2.121,1.955]],.032,tin)
    for(const a of [.211,.574]){
      k.box(s*a,2.172,.849,.096,.031,2.252,oak)
      for(const z of [-.235,.878,1.955])cyl(k,s*a,2.188,z,.013,.009,rim,up,6)
    }
    for(const z of [-.227,1.947])k.box(.382*s,2.203,z,.764,.024,.027,silver)
    for(const z of [-1.333,2.182]){
      const [x,y]=roof(.673*s,z)
      k.box(x,y+.015,z,.094,.057,.122,satin)
      k.box(x,y+.043,z,.074,.036,.099,z<0?honey:stop)
    }
  }
  // Flush smoked vent and front visor.
  k.box(0,2.112,-.85,1.135,.046,.638,seal)
  k.box(0,2.132,-.85,1.092,.021,.592,tin)
  k.box(0,2.146,-.85,1.059,.019,.554,glass)
  for(const x of [-.421,.421])k.box(x,2.153,-.558,.099,.019,.047,satin)
  const visor=(u,v)=>[(u-.5)*1.846,1.974+.044*(1-(u*2-1)**2)-.079*v,front(Math.abs(u*2-1))-.013-.16*v]
  sheet(k,20,3,visor,paint)
  arc(k,lin(18,u=>visor(u,1)),.021,tin)
}

// Rear split doors. The right cassette separates complete with hinges,
// lock, seals, glazing and the ribbed backing plate.
function cargo(k,door,paint,hi){
  for(const side of [-1,1]){
    const d=side>0?door:k,x=.398*side
    const y=1.207,z=2.343
    // Body surrounds: leave a genuine opening into the load area.
    sheet(k,2,14,(u,t)=>{
      const h=mix(.476,1.939,t)
      return [side*mix(.771,width(h,2.34),u),h,2.338]
    },paint)
    for(const a of [.468,1.925]){
      k.box(x,a,2.283,.816,.102,.102,paint)
      k.box(x,a+(a>1?-.043:.047),2.292,.808,.047,.069,seal)
    }
    k.box(side*.785,1.202,2.298,.056,1.384,.077,seal)
    // Recessed die stamp with inner steel and cargo-side planks.
    bevel(d,x,y,2.307,.788,1.399,.058,seal,.064)
    bevel(d,x,y,2.326,.781,1.383,.052,paint,.036)
    bevel(d,x,y,z,.751,1.342,.056,paint,.03)
    bevel(d,x,1.502,z+.005,.646,.552,.107,rim,.02)
    bevel(d,x,1.502,z+.013,.626,.535,.104,seal,.013)
    bevel(d,x,1.502,z+.016,.591,.497,.092,glass,.012)
    bevel(d,x,.853,z+.004,.655,.474,.047,paint,.029)
    bevel(d,x,1.15,z+.012,.711,.026,.012,tin,.02)
    bevel(d,x,1.12,z+.008,.709,.021,.007,satin,.018)
    d.box(x,.945,2.24,.689,.673,.026,iron)
    d.box(x,1.549,2.239,.656,.522,.021,satin)
    for(let i=0;i<4;i++)d.box(x+.127*(i-1.5),.921,2.222,.063,.53,.023,satin)
    for(const h of [.721,1.704]){
      const dx=.742*side
      d.box(dx,h,z+.011,.087,.052,.038,rim)
      d.box(dx,h,z+.025,.083,.022,.023,tin)
      cyl(d,side*.779,h,z+.017,.019,.102,iron,up,8)
      k.box(side*.802,h,2.34,.03,.067,.035,rim)
    }
    // Three compartment lamps on a wraparound cast bezel.
    const lx=.872*side
    for(const [w,h,z,m] of [[.158,.549,2.328,satin],[.148,.527,2.34,tin],[.127,.502,2.349,seal]]){
      bevel(k,lx,.876,z,w,h,.039,m,.054)
    }
    for(const [h,b,c] of [[.69,.081,cool],[.854,.205,lamp],[1.036,.121,stop]]){
      bevel(k,lx,h,2.355,.114,b,.025,red,.008)
      bevel(k,lx,h,2.364,.098,b-.013,.021,c,.016)
      for(let i=1;i<b/.019;i++)k.box(lx,h-b/2+i*.019,2.368,.091,.004,.006,c===cool?rim:red)
    }
    // Latch, plate and a stubby tubular access ladder on the left.
    if(side>0){
      bevel(d,.15,1.093,z+.021,.16,.067,.031,seal,.023)
      d.box(.137,1.097,z+.04,.164,.027,.032,tin)
      cyl(d,.076,1.033,z+.009,.021,.025,silver,end,9)
      d.box(.076,1.033,z+.023,.004,.021,.006,seal)
    }else{
      for(const [a,b,c] of [[.457,.203,rim],[.444,.184,satin],[.437,.173,mat(0x23272a,.327,.37)]]){
        bevel(k,-.389,.844,c===rim?2.358:c===satin?2.363:2.37,a,b,.015,c,.017)
      }
      k.box(-.389,.954,2.361,.279,.026,.066,silver)
      k.box(-.389,.937,2.379,.236,.009,.032,white)
      for(const sign of [-1,1])cyl(k,-.389+.2*sign,.843,2.371,.011,.011,silver,end,7)
      for(const a of [-.627,-.211]){
        arc(k,[[a,2.119,2.147],[a,2.138,2.292],[a,2.104,2.38],[a,2.045,2.443],[a,1.99,2.459],[a,1.198,2.459],[a,1.147,2.421],[a,1.147,2.359]],.032,tin,.032,hi)
        k.box(a,1.146,2.367,.086,.068,.045,iron)
      }
      for(const h of [1.212,1.477,1.742,2.007]){
        k.box(-.419,h,2.456,.403,.036,.042,silver)
        k.box(-.419,h+.011,2.468,.329,.022,.026,satin)
      }
    }
  }
  // Centre seal is fixed to the left leaf so the exposed door aperture stays open.
  k.box(-.005,1.207,2.266,.026,1.396,.05,seal)
  bevel(k,0,.371,2.344,1.625,.219,.064,paint,.08)
  k.box(0,1.944,2.343,.671,.069,.019,satin)
  for(const a of [-1,0,1])k.box(a*.209,1.944,2.356,.186,.049,.021,red)
}
function bumpers(k,front,rear){
  for(const sign of [-1,1]){
    const b=sign>0?rear:front
    const spine=[[-1.011,2.28],[-1.007,2.337],[-.987,2.387],[-.966,2.415],[-.903,2.446],[-.798,2.459],[-.63,2.465],[-.37,2.47],[0,2.473],[.37,2.47],[.63,2.465],[.798,2.459],[.903,2.446],[.966,2.415],[.987,2.387],[1.007,2.337],[1.011,2.28]]
    const rail=spine.map(([x,z])=>{
      const a=Math.sign(x)*ramp((Math.abs(x)-.861)/.148)
      return [[.075,-.092],[.074,-.038],[.066,-.011],[.044,.001],[.027,.003],[.019,.014],[-.023,.014],[-.03,.001],[-.054,-.002],[-.069,-.021],[-.073,-.086],[.075,-.092]].map(([h,r])=>[x+a*r,.464+h,sign*(z+r*(1-Math.abs(a)))])
    })
    for(const [lo,high,m] of [[0,4,tin],[4,7,satin],[7,10,silver],[10,11,iron]])loft(b,rail.map(row=>row.slice(lo,high+1)),m)
    for(const s of [-1,1]){
      b.box(s*.633,.464,sign*2.461,.065,.191,.058,satin)
      b.box(s*.633,.519,sign*2.488,.048,.018,.004,silver)
      for(const x of [.416,.814])cyl(b,s*x,.461,sign*(x>.6?2.471:2.483),.012,.01,tin,end,7)
      k.box(s*.579,.458,sign*2.316,.123,.128,.184,iron)
    }
  }
}

function face(k,hood,paint,hi){
  const bonnet=(x,t)=>{
    const z=mix(-2.342,-1.854+.047*(x/.739)**2,t)
    return [x,brow(z)+.021*(1-x*x/.546)+.021*Math.sin(PI*t)*(1-ramp((Math.abs(x)-.278)/.161)),z]
  }
  sheet(hood,18,8,(u,t)=>bonnet(.736*(2*u-1),t),paint)
  sheet(hood,10,5,(u,t)=>{const [x,y,z]=bonnet(.736*(2*u-1),t);return [x,y-.036,z]},satin)
  for(const t of [0,1])sheet(hood,18,1,(u,v)=>{const [x,y,z]=bonnet(.736*(2*u-1),t);return [x,y-.037*v,z]},paint)
  for(const s of [-1,1]){
    sheet(hood,8,1,(t,v)=>{const [x,y,z]=bonnet(s*.736,t);return [x,y-.037*v,z]},paint)
    arc(hood,lin(8,u=>{const [x,y,z]=bonnet(s*.442,u);return [x,y-.04,z]}),.034,iron,.024)
    for(const t of [.128,.892]){
      const p=bonnet(s*.594,t)
      cyl(hood,...p,.036,.014,tin,up,11)
      hood.box(p[0],p[1]+.008,p[2],.018,.019,.046,iron,[0,s*.4,0])
    }
    sheet(k,4,10,(u,v)=>{
      const z=mix(-2.34,-1.746,v),y=brow(z)
      return [s*mix(.739,width(y,z),u),y+.011*Math.sin(PI*u),z]
    },paint)
    sheet(k,10,3,(u,v)=>{
      const a=bonnet(.739*s*u,1),b=screen(.824*s*u,0)
      return [a[0],mix(a[1],b[1],v),mix(a[2],b[2],v)]
    },satin)
    for(let j=0;j<4;j++){
      const p=bonnet(s*.488,.643+.058*j)
      hood.box(p[0],p[1],p[2],.16,.019,.019,intake,[-.211,0,0])
    }
    sheet(k,6,13,(u,v)=>{
      const y=mix(.27,1.026,v)
      return [s*width(y,-2.34)*u,y,-2.34]
    },paint)
    // Deep circular sealed beams in independent pods, indicator beneath.
    const x=.72*s,y=.819
    bevel(k,x,y,-2.35,.338,.334,.069,silver,-.092)
    bevel(k,x,y,-2.359,.309,.312,.062,seal,-.035)
    for(const [r,z,m] of [[.142,-2.365,iron],[.136,-2.373,tin],[.12,-2.382,intake],[.108,-2.389,white]]){
      cyl(k,x,y,z,r,.026,m,end,hi?26:17)
    }
    orb(k,x,y,-2.4,.099,.099,.024,cool)
    for(let i=-3;i<=3;i++){
      const t=.025*i,h=Math.sqrt(.105**2-t*t)
      k.box(x+t,y,-2.423+Math.abs(t)*.096,.003,h*1.88,.005,tin)
    }
    bevel(k,s*.729,.595,-2.352,.25,.077,.019,iron,-.041)
    bevel(k,s*.729,.595,-2.362,.216,.058,.017,honey,-.031)
    for(let j=-3;j<=3;j++)k.box(s*.729+j*.028,.594,-2.366,.006,.039,.006,bright)
    k.box(s*.57,.279,-2.337,.283,.073,.033,satin)
    // Mechanical fan shroud, coolant lines, filter and valve covers below the hood.
    k.box(s*.426,.729,-2.039,.38,.381,.513,iron)
    k.box(s*.37,.929,-2.019,.181,.085,.316,mat(0x8c3223,.376,.439))
    for(let i=0;i<4;i++)k.box(s*.37,.978,-2.135+.073*i,.159,.017,.029,rim)
    arc(k,[[s*.154,.978,-2.052],[s*.283,.997,-2.17],[s*.514,.963,-2.195],[s*.587,.918,-2.103]],.043,dark,.043,true)
    k.box(s*.718,.903,-2.032,.037,.256,.58,seal)
  }
  k.box(0,.883,-2.03,1.402,.107,.509,dark)
  k.box(0,.907,-2.262,1.226,.128,.068,rim)
  for(const [r,y,m] of [[.172,.951,iron],[.179,.997,silver],[.155,1.01,seal],[.027,1.021,tin]])cyl(k,0,y,-2.038,r,.035,m,up,19)
  bevel(k,0,.781,-2.351,1.12,.414,.064,tin,-.039)
  bevel(k,0,.781,-2.36,1.08,.381,.052,dark,-.023)
  for(let j=-8;j<=8;j++)k.box(j*.06,.781,-2.37,.012,.354,.016,iron)
  for(let i=-3;i<=3;i++)for(const s of [-1,1]){
    k.box(s*.261,.781+i*.047,-2.382,.523,.017,.037,i%2?rim:silver,[.249,0,0])
  }
  k.box(0,.781,-2.402,.038,.364,.026,tin)
  bevel(k,0,.779,-2.422,.164,.064,.024,satin,-.039)
  for(const a of [-1,0,1])k.box(a*.036,.779,-2.427,.023,.044,.017,a===0?chalk:honey,[0,0,.23])
  bevel(k,0,.316,-2.353,.739,.097,.031,intake,-.031)
  for(const y of [.29,.32,.35])k.box(0,y,-2.359,.644,.007,.014,iron)
}

// Utility floor and tandem steel rails. Cabin is open behind the seats.
function mechanical(k,hi){
  k.box(0,.404,.011,1.573,.119,4.504,satin)
  k.box(0,.477,.878,1.682,.061,2.746,seat)
  k.box(0,.772,-1.755,1.562,.618,.268,seat)
  k.box(0,1.055,-1.471,1.779,.098,.403,satin)
  k.box(0,1.085,-1.259,1.718,.061,.045,vinyl)
  k.box(0,.784,-1.185,.207,.079,.167,iron)
  k.box(0,.792,-1.185,.171,.082,.169,seal)
  k.beam([0,.59,-1.237],[.037,.881,-1.096],.029,.029,rim,true)
  orb(k,.037,.881,-1.096,.039,.039,.039,dark)
  for(let i=0;i<4;i++){
    const x=-.652+i*.106
    cyl(k,x,1.005,-1.237,.051,.027,tin,end,10)
    cyl(k,x,1.005,-1.219,.046,.017,intake,end,10)
    k.box(x,1.018,-1.207,.006,.039,.012,honey,[0,0,-.47+i*.3])
  }
  k.beam([-.476,.874,-1.266],[-.476,1.144,-1.1],.068,.068,satin,true)
  k.solid(new T.TorusGeometry(.177,.016,5,23),[-.476,1.144,-1.1],[1,1,1],intake,[-.779,0,0])
  k.box(-.476,1.144,-1.1,.342,.026,.029,rim)
  k.box(-.476,1.144,-1.1,.133,.067,.078,seal)
  for(const x of [-.498,-.328]){
    k.beam([x,.759,-1.257],[x,.571,-1.231],.021,.029,iron)
    k.box(x,.571,-1.226,.066,.118,.027,seal,[-.19,0,0])
  }
  k.box(0,.33,-1.403,.539,.265,.643,iron)
  k.box(0,.261,1.963,.817,.201,.433,iron)
  cyl(k,0,.297,.191,.071,2.63,iron)
  for(const z of [-axle,axle])cyl(k,0,.35,z,.066,1.732,iron,side)
  orb(k,0,.327,axle,.173,.162,.18,seal)
  for(const s of [-1,1]){
    // Vinyl bucket seats, pleated inserts, belt and headrest stays.
    const x=.493*s
    k.box(x,.585,-.911,.493,.23,.487,satin)
    k.box(x,.739,-.914,.507,.149,.537,vinyl)
    k.box(x,1.062,-.639,.519,.658,.122,seat,[-.135,0,0])
    k.box(x,1.062,-.704,.453,.564,.037,vinyl,[-.135,0,0])
    for(let i=-2;i<=2;i++){
      k.box(x+i*.071,1.062,-.718,.047,.526,.024,vinyl,[-.135,0,0])
      k.box(x+i*.071,.814,-.937,.046,.023,.393,vinyl)
    }
    for(const a of [-1,1]){
      k.box(x+.218*a,1.056,-.709,.071,.575,.106,seat,[-.135,0,0])
      cyl(k,x+.092*a,1.423,-.587,.014,.109,tin,up,8)
    }
    bevel(k,x,1.523,-.539,.394,.151,.049,seat,.099)
    bevel(k,x,1.527,-.648,.381,.148,.046,vinyl,-.053)
    bevel(k,x,1.526,-.537,.346,.124,.043,vinyl,.029)
    k.beam([x+.145*s,1.342,-.769],[x-.145*s,.835,-.743],.04,.017,dark)
    k.box(.833*s,.982,-1.001,.147,.296,.809,seat)
    k.box(.728*s,1.096,-.92,.102,.031,.218,iron)
    k.box(.804*s,1.021,-1.042,.097,.046,.469,vinyl)
    k.box(.779*s,.937,1.547,.228,.291,.964,seat)
    k.box(.869*s,1.324,.907,.053,1.127,2.416,satin)
    // Rear cage, plank floor and cross bracing visible with the door missing.
    k.beam([s*.781,.483,.002],[s*.783,1.947,.063],.068,.068,iron,true)
    k.beam([s*.781,.494,.006],[-s*.783,1.917,.063],.047,.047,rim,true)
    k.beam([s*.781,1.927,.084],[s*.732,.477,1.953],.059,.059,iron,true)
    for(let i=0;i<4;i++)k.box(s*(.076+i*.151),.518,.898,.144,.022,2.646,i%2?oak:vinyl)
    // Undertray, leaf packs, exhaust and tailpipe.
    k.box(s*.527,.307,0,.089,.148,4.384,satin)
    for(let i=0;i<12;i++)k.box(s*.638,.332,-1.898+i*.337,.382,.056,.067,iron)
    for(let j=0;j<3;j++){
      const h=.256-j*.023
      arc(k,lin(5,t=>[s*.589,h+.182*(t-.5)**2,1.521+(.685-.132*j)*(2*t-1)]),.061,satin,.019)
    }
    for(const z of [-axle,axle])k.beam([s*.746,.346,z],[s*.617,.731,z-.187],.066,.071,iron,true)
    const pipe=[[.278,.326,-1.677],[.304,.232,-.684],[.304,.223,1.092],[.474,.312,1.627],[.606,.226,2.321]]
    arc(k,pipe.map(([x,y,z])=>[s*x,y,z]),.077,rim,.077,hi)
    cyl(k,s*.304,.216,.731,.103,.588,iron,end,10)
    cyl(k,s*.606,.218,2.311,.059,.236,silver,end,16)
    cyl(k,s*.606,.218,2.432,.049,.013,dark,end,16)
  }
}
// Revolved truck tyre with shoulder lugs, painted split rim, ventilation
// pockets and a six lug hub. The wheel turns around its local X axis.
function wheels(hi){
  const k=new Kit(),n=hi?40:24
  const rubber=mat(0x191819,.742,.032),shoulder=mat(0x272425,.627,.094)
  const steel=mat(0xccc1a5,.319,.562)
  const axis=(x,r,a)=>[x,r*Math.cos(a),r*Math.sin(a)]
  for(const s of [-1,1]){
    const section=[[0,.379],[.086,.379],[.117,.365],[.134,.34],[.142,.315],[.14,.271],[.128,.227],[.129,.208],[.145,.209],[.153,.199],[.139,.188],[.128,.164],[.129,.159],[.139,.127],[.143,.095],[.158,.081],[.161,.058],[.164,.001]]
    const ring=lin(n,t=>section.map(([x,r])=>axis(s*x,r,t*PI*2)))
    for(const [a,b,m] of [[0,4,rubber],[4,5,shoulder],[5,7,rubber],[7,10,tin],[10,12,iron],[12,15,steel],[15,17,satin]])loft(k,ring.map(r=>r.slice(a,b+1)),m)
    for(let i=0;i<n;i++){
      const t=2*PI*i/n
      const pp=(x,r,d)=>axis(s*x,r,t+PI*2*d/n)
      const a=pp(.009,.385,.018),b=pp(.087,.385,.213),c=pp(.087,.385,.948),d=pp(.009,.385,.736)
      k.quad(a,b,c,d,shoulder)
      k.quad(b,c,pp(.121,.364,1.037),pp(.121,.364,.311),rubber)
      k.quad(d,c,pp(.087,.376,.948),pp(.009,.376,.736),rubber)
      k.quad(pp(.142,.306,0),pp(.142,.306,1),pp(.143,.3,1),pp(.143,.3,0),rubber)
    }
    for(let i=0;i<6;i++){
      const a=i*PI/3
      const pt=(x,r,t)=>axis(s*x,r,a+t)
      for(const [x,r,h,b,m] of [[.144,.136,.018,.244,silver],[.146,.136,.014,.221,intake]]){
        k.quad(pt(x,r-h,-b*.82),pt(x,r-h,b*.82),pt(x,r+h,b),pt(x,r+h,-b),m)
      }
      cyl(k,...pt(.157,.086,.53),.011,.025,tin,side,6)
    }
    cyl(k,.161*s,0,0,.062,.024,silver,side,hi?16:10)
    cyl(k,.172*s,0,0,.046,.021,iron,side,hi?12:9)
    cyl(k,.182*s,0,0,.034,.011,rim,side,8)
  }
  return k.geometry()
}
function tag(id){
  const b=document.createElement('canvas')
  b.width=512;b.height=212
  const c=b.getContext('2d')
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff'
  c.font='900 32px Arial';c.fillText('S I L T   C O U N T Y',256,29)
  c.font='900 142px "Arial Black", Arial';c.fillText('EC-'+codes[id],256,122,403)
  c.strokeStyle='#fff';c.lineWidth=3
  c.strokeRect(9,9,494,194)
  const t=new T.CanvasTexture(b);t.anisotropy=8
  return t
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
  const stamp=dial(id),plate=tag(id)
  m.addEventListener('dispose',()=>{stamp.dispose();plate.dispose()})
  m.envMapIntensity=.66
  m.customProgramCacheKey=()=> 'breakwater-06'
  m.onBeforeCompile=s=>{
    material.onBeforeCompile(s)
    s.uniforms.finishProbe={value:probe?.texture||probe}
    s.uniforms.soil=soil;s.uniforms.numberMap={value:stamp};s.uniforms.plateMap={value:plate};s.uniforms.style={value:id}
    s.vertexShader='attribute vec3 rest;varying vec3 shellPt,glaze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      shellPt=rest;
      glaze=normalMatrix*vec3((rest.x-.398*sign(rest.x))*.203,(rest.y-1.502)*.236,0.);`)
    s.fragmentShader=`
      varying vec3 shellPt,glaze;
      uniform sampler2D numberMap,plateMap;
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
        // The three colour sweep steps over the back wheel and wraps onto
        // both rear doors. It remains tied to rest coordinates during dents.
        float badge=0.;
        if(coach>.5){
          float width=abs(P.x);
          float side=step(.713,width);
          float rear=step(2.166,P.z);
          vec3 ice=style==1.||style==4.?vec3(.946,.594,.279):style==3.?vec3(.655,.787,.22):vec3(.136,.707,.536);
          vec3 sunset=vec3(.935,.194,.031);
          vec3 sky=vec3(.926,.523,.082);
          vec3 accent=vec3(.008,.046,.064);
          vec3 base=diffuseColor.rgb;
          if(P.y<1.94){
            float wrap=max(side,rear);
            if(wrap>.5){
              // Parallel stripes kick upwards at the cargo panel.
              float cut=P.y-.717*smoothstep(.49,1.992,P.z);
              float sweep=band(.525,.736,cut);
              float trim=band(.501,.522,cut)+band(.747,.774,cut);
              float mint=band(.532,.627,cut);
              diffuseColor.rgb=mix(base,ivory,sweep+trim*.852);
              diffuseColor.rgb=mix(diffuseColor.rgb,ice,mint);
              diffuseColor.rgb=mix(diffuseColor.rgb,sky,band(.632,.683,cut));
              diffuseColor.rgb=mix(diffuseColor.rgb,sunset,band(.687,.726,cut));
              diffuseColor.rgb=mix(diffuseColor.rgb,accent,band(.32,.399,P.y));
              diffuseColor.rgb=mix(diffuseColor.rgb,ice,band(.405,.427,P.y));
            }
            if(width>.89&&P.z>-.391&&P.z<1.377){
              vec2 center=vec2(-sign(P.x)*(P.z-.416),P.y-1.491);
              float ring=length(center);
              diffuseColor.rgb=mix(diffuseColor.rgb,ivory,1.-smoothstep(.348,.355,ring));
              diffuseColor.rgb=mix(diffuseColor.rgb,accent,1.-smoothstep(.328,.335,ring));
              diffuseColor.rgb=mix(diffuseColor.rgb,ivory,1.-smoothstep(.314,.32,ring));
              diffuseColor.rgb=mix(diffuseColor.rgb,ink,decal(center*vec2(1.68,2.27)));
            }
            if(P.z>2.318&&width<.775&&P.x>.042){
              vec2 c=vec2(P.x-.397,P.y-.85);
              diffuseColor.rgb=mix(diffuseColor.rgb,ivory,decal(c*vec2(1.498,2.63)));
            }
            if(P.z< -1.845&&P.y>1.015){
              float edges=band(.363,.427,width)+band(.438,.46,width);
              diffuseColor.rgb=mix(diffuseColor.rgb,ice,edges*.87);
            }
          }
        }
        if(abs(P.z-2.37)<.001&&abs(P.x+.389)<.217&&abs(P.y-.844)<.092){
          badge=texture2D(plateMap,vec2(P.x+.389,P.y-.844)*vec2(2.29,5.78)+.5).a;
          diffuseColor.rgb=mix(diffuseColor.rgb,ivory,badge);
        }
        vec3 n0=abs(normalize(cross(dFdx(P),dFdy(P))));
        vec2 st=n0.y>.68?P.xz:n0.x>n0.z?P.zy:P.xy;
        vec2 uv=st+vec2(.813,.423)*style;
        vec2 splash=uv*32.;
        vec4 bead=texture2D(grit,(floor(splash)+.5)/512.);
        vec2 beadVec=(fract(splash)-.5)+(bead.rg-.5)*.578;
        float radius=.025+.105*bead.b*bead.b;
        float fade=clamp(length(fwidth(splash))*.52,.018,.225);
        float drop=(1.-smoothstep(radius-fade,radius+fade,length(beadVec)))*step(.612,bead.a)
                   *(coach+windowPane)*(1.-smoothstep(.188,.717,length(fwidth(splash))));
        vec3 a=texture2D(grit,uv*.0178).rgb;
        vec3 b=texture2D(grit,uv*.073).rgb;
        vec3 c=texture2D(grit,uv*.426).rgb;
        float mottling=dot(vec3(a.r,b.g,c.b),vec3(.45,.29,.26));
        float shade=.256+soil*.59+(.16+.27*soil)*exp(-pow(3.86*abs(abs(P.z-.48)-1.52),2.));
        float mud=smoothstep(.38,.766,mottling+.518*(shade-P.y))*(.314+soil);
        mud=clamp(mud+.28*smoothstep(.761,.857,mottling),0.,1.)*(1.-windowPane*.87)*(1.-step(.26,fs.b))*(1.-badge*.85);
        float scratch=texture2D(grit,uv*vec2(.018,.448)).r;
        vec2 scrapeUV=vec2(uv.x*.007,uv.y*.516+.01*a.g);
        float scuff=texture2D(grit,scrapeUV).g;
        float wall=(1.-smoothstep(.035,.167,abs(P.y-.689)))*.14;
        float crease=1.-smoothstep(.001,.036,abs(P.y-1.076));
        float arch=1.-smoothstep(.002,.038,abs(length(vec2(abs(P.z)-1.52,P.y-.379))-.467));
        wall+=.071*crease+.145*arch;
        float wear=coach*smoothstep(.683,.859,.18*a.r+.17*b.r+.11*c.g+.19*scratch+.35*scuff
                     +.111*(1.-smoothstep(.23,.61,P.y))+wall+.127*crush);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.15,.065,.028),vec3(.496,.36,.182),c.g),wear);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.079,.063,.041),crush*smoothstep(.43,.766,mottling));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.044,.024,.012),vec3(.208,.136,.077),b.b*.61+c.r*.39),mud);
        totalEmissiveRadiance=fs.b*diffuseColor.rgb*(1.-crush*.995)+ivory*badge*.45;
      `)
      .replace('fs.r+pores*.34','fs.r+pores*.34+.081*crush+.294*mud+.166*wear-.06*drop')
      .replace('float metalnessFactor=fs.g;', 'float metalnessFactor=mix(mix(fs.g,.74,wear),.04,mud);')
      .replace('normal=normalize(normal+fleck*(.008+.081*fs.r));', 'normal=normalize(normal+fleck*(.007+.045*fs.r+.067*mud+.088*wear)+vec3(beadVec,0.)*drop*1.41+glaze*windowPane*step(2.3,P.z));')
      .replace('#include <opaque_fragment>',`
         vec3 eye=normalize(vViewPosition);
         vec3 bounce=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
         float grazing=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
         vec3 env=textureLod(finishProbe,bounce,roughnessFactor*5.2).rgb;
         env=mix(vec3(.063,.043,.027),min(env,vec3(4.1)),smoothstep(-.21,.057,bounce.y));
         env+=vec3(.028,.049,.056)*windowPane*smoothstep(1.011,1.975,P.y);
         float gloss=coach*(.061+.243*grazing)+chrome*(.28+.181*grazing)+windowPane*(.247+.331*grazing);
         outgoingLight=mix(outgoingLight,env,gloss*(1.-mud)*(1.-crush*.64));
         if(windowPane>.5){
           float line=P.y*15.;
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


export function makeVan(id,material,probe){
  const body=new Kit(),parts=Array.from({length:4},()=>new Kit())
  const paint=mat(enamel[id],.282,.329),hero=id===0
  for(const s of [-1,1])flanks(body,s,paint,hero)
  cabin(body,paint,hero)
  cargo(body,parts[3],paint,hero)
  face(body,parts[2],paint,hero)
  bumpers(body,parts[0],parts[1])
  mechanical(body,hero)
  return {body:geometry(body),wheel:wheels(hero),parts:parts.map(geometry),paint:coachwork(id,material,probe)}
}
