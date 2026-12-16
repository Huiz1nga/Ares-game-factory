import * as T from 'three'
import {Kit,mat,V} from './geo.js'

// Orchard racer | short steel cab, separate long cargo box. All dimensions in body-local metres; nose is -Z.
// Both detachable and fixed panels retain these coordinates after deformation.
const enamel=[0xe14124,0x037472,0xe89417,0x548396,0x20416e,0x60181c,0x5b7430,0x8eafa2]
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
const orb=(k,x,y,z,a,b,c,m)=>k.solid(new T.SphereGeometry(1,10,5),[x,y,z],[a,b,c],m)
// Long faces use a short grid across the width. Their depth then follows
// the same structural deformation field as the lamp bezels and door ribs.
function bevel(k,x,y,z,w,h,r,m,depth=0){
  if(w>1.35){
    const steps=Math.max(1,Math.ceil((h-2*r)/.16)),cols=Math.ceil(w/.128)
    const stations=lin(3,t=>[-h/2+r*(1-Math.cos(t*PI/2)),w/2-r*(1-Math.sin(t*PI/2))])
    for(let j=1;j<steps;j++)stations.push([mix(-h/2+r,h/2-r,j/steps),w/2])
    stations.push(...lin(3,t=>[h/2-r*(1-Math.sin(t*PI/2)),w/2-r*(1-Math.cos(t*PI/2))]))
    const grid=stations.map(([dy,dx])=>lin(cols,u=>[x+(2*u-1)*dx,y+dy,z]))
    loft(k,grid,m)
    if(depth){
      for(const row of [grid[0],grid.at(-1),grid.map(r=>r[0]),grid.map(r=>r.at(-1))]){
        loft(k,[row,row.map(([u,v])=>[u,v,z-depth])],m)
      }
    }
    return
  }
  const points=[]
  for(let i=0;i<4;i++)for(let j=0;j<=3;j++){
    const a=i*PI/2+j*PI/6
    points.push([x+(i===0||i===3?1:-1)*(w/2-r)+Math.cos(a)*r,y+(i<2?1:-1)*(h/2-r)+Math.sin(a)*r,z])
  }
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length]
    for(const a of [[x,y,z],p,q])k.point(a,[0,0,1],m)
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

const ivory=mat(0xffedc9,.282,.234),straw=mat(0xe19c35,.56,.12)
const pad=mat(0x171819,.73,.12),rubber=mat(0x191819,.79,.061)
const spindle=1.61,arch=.492,up=[0,0,0]
const pnt=s=>(x,y,z)=>[s*x,y,z]
function tube(k,path,r,m,n=8){
  let basis=V(0,0,1)
  const points=path.map(p=>V(...p))
  const rows=points.map((v,i)=>{
    const axis=points[Math.min(points.length-1,i+1)].clone().sub(points[Math.max(0,i-1)]).normalize()
    if(Math.abs(basis.dot(axis))>.984)basis=Math.abs(axis.x)<.98?V(1,0,0):V(0,1,0)
    const t=axis.clone().cross(basis).normalize()
    basis=t.clone().cross(axis).normalize()
    return lin(n,u=>v.clone().addScaledVector(t,r*Math.cos(2*PI*u)).addScaledVector(basis,r*Math.sin(2*PI*u)).toArray())
  })
  loft(k,rows,m)
}
function fender(z){return bell((Math.abs(z)-spindle)/.63)}
function width(z){
  return .979+.016*fender(z)-.075*ramp((Math.abs(z)-2.343)/.25)-.01*ramp((z-.257)/.18)*(1-ramp((z-.549)/.16))
}
function crown(z){return z>.478?1.284:1.204+.028*fender(z)-.07*ramp((-z-2.1)/.392)}
function bottom(z){return .286+.046*ramp((Math.abs(z)-2.04)/.44)}
function profile(z,h){
  return width(z)-.083*(1-ramp((h-.281)/.27))-.019*bell((h-.656)/.183)+.006*bell((h-.478)/.049)
}
function sidePanels(k,paint,s,hero){
  const p=pnt(s)
  for(const rear of [false,true]){
    const ax=rear?spindle:-spindle
    const z0=rear?.494:-2.49,z1=rear?2.537:.451
    const inner=rear?.863:.774,n=hero?24:16
    const stations=[z0,z1,ax-arch-.004,ax+arch+.004,...lin(n,t=>ax+arch*Math.cos(t*PI))]
    for(let z=z0+.084;z<z1-.015;z+=hero?.113:.176)if(Math.abs(z-ax)>arch+.03)stations.push(z)
    stations.sort((a,b)=>a-b)
    const rows=stations.map(z=>{
      const w=width(z),h=crown(z),d=Math.abs(z-ax)
      const y=d>arch+.0001?bottom(z):.415+Math.sqrt(Math.max(0,arch*arch-d*d))
      const sill=y+.156*(.983-y)
      return [p(.686,y,z),p(profile(z,y),y,z),p(profile(z,sill)+.012,sill,z),
        p(profile(z,mix(y,.983,.35)),mix(y,.983,.35),z),p(profile(z,mix(y,.983,.67)),mix(y,.983,.67),z),
        p(w-.002,.983,z),p(w+.004,.995,z),p(w+.003,1.014,z),p(w-.004,1.023,z),
        p(w-.008,mix(1.023,h,.59),z),p(w-.018,h-.049,z),p(w-.029,h-.025,z),
        p(w-.056,h-.006,z),p(w-.081,h+.001,z),p(inner,h+.003,z)]
    })
    for(const [a,b,m] of [[0,1,dark],[1,2,paint],[2,5,paint],[5,6,satin],[6,7,silver],[7,8,rim],[8,14,paint]])loft(k,rows.map(r=>r.slice(a,b+1)),m)
    const pt=(t,r,off)=>{
      const z=ax+Math.cos(t)*r,y=.415+Math.sin(t)*r
      return p(profile(z,y)+off,y,z)
    }
    const lip=lin(n,u=>{
      const a=u*PI,well=pt(a,.482,.029)
      return [p(.672,well[1],well[2]),well,pt(a,.49,.042),pt(a,.507,.045),pt(a,.523,.036),pt(a,.547,.015),pt(a,.566,-.005)]
    })
    loft(k,lip.map(r=>r.slice(0,2)),pad)
    loft(k,lip.map(r=>r.slice(1,3)),satin)
    loft(k,lip.map(r=>r.slice(2)),paint)
    for(const a of [0,PI]){
      const ring=v=>[pt(a,.482,.029),pt(a,.49,.042),pt(a,.507,.045),pt(a,.523,.036),pt(a,.547,.015),pt(a,.566,-.005)].map(([x,y,z])=>[x-s*v*.074,mix(y,bottom(z),v),z])
      loft(k,[ring(0),ring(.6),ring(1)],paint)
    }
    k.box(s*.646,.605,ax,.131,.712,.906,pad)
    k.box(.887*s,.289,ax+.555,.217,.251,.026,pad,[-.123,0,0])
    for(const x of [.823,.975])cyl(k,x*s,.354,ax+.572,.011,.009,rim,end,6)
    // Inner return flanges keep the separated cab and box watertight in profile.
    const rearEdge=rear?rows[0]:rows.at(-1)
    loft(k,[rearEdge.slice(1),rearEdge.slice(1).map(([x,y,z])=>[.72*s,y,z])],paint)
    if(rear){
      k.box(.885*s,.962,1.509,.054,.608,2.025,paint)
      k.box(.896*s,1.271,1.514,.097,.041,2.039,paint)
      k.box(.851*s,1.24,1.514,.024,.032,2.039,satin)
      for(const z of [.714,1.41,2.31]){
        k.box(.912*s,1.289,z,.072,.015,.144,satin)
        k.box(.912*s,1.297,z,.053,.004,.111,dark)
      }
    }else{
      arc(k,lin(10,u=>p(.775,crown(mix(-2.49,-.969,u))-.008,mix(-2.49,-.969,u))),.011,pad,.021)
    }
  }
  const door=(a,b)=>{
    const y=mix(.37,1.194,b)
    const z=a<0?-.958+.036*(1-ramp((b-.06)/.54)):.326-.028*ramp((.65-b)/.54)
    const x=y<1?profile(z,y)+.01:width(z)-.003-.046*ramp((y-1.084)/.127)
    return p(x,y,z)
  }
  for(const a of [-1,1])arc(k,lin(13,v=>door(a,v)),.007,pad)
  arc(k,lin(9,t=>{const z=mix(-.923,.299,t);return p(profile(z,.37)+.012,.37,z)}),.007,pad)
  k.box(s*.948,.29,.003,.137,.064,2.055,satin)
  k.box(s*1.006,.308,.003,.031,.023,2.056,silver)
  orb(k,.965*s,1.05,.186,.022,.032,.106,intake)
  k.box(.995*s,1.062,.186,.041,.024,.157,tin)
  cyl(k,.985*s,.945,.219,.012,.016,rim,side,9)
  for(let j=0;j<4;j++){
    const z=-1.312+j*.075
    const h=1.093
    k.beam(p(width(z)-.003,h-.04,z),p(width(z)-.009,h+.046,z+.029),.014,.027,satin)
  }
  // Folded quarter glass mirrors with a black rubber bead.
  tube(k,[p(.912,1.166,-.663),p(1.07,1.219,-.694),p(1.075,1.369,-.679)],.019,silver)
  orb(k,s*1.085,1.348,-.658,.122,.082,.057,paint)
  orb(k,s*1.085,1.348,-.627,.115,.077,.038,tin)
  orb(k,s*1.085,1.348,-.619,.107,.069,.035,glass)
  for(const [z,m] of [[-2.295,honey],[2.29,red]]){
    k.box(width(z)*s,.813,z,.024,.066,.158,satin)
    k.box((width(z)+.01)*s,.813,z,.021,.046,.135,m)
  }
}


function cabin(k,paint){
  const rows=[
    [-.991,1.23,.917],[-.591,1.736,.814],[-.571,1.781,.824],[-.526,1.833,.803],
    [-.417,1.859,.789],[-.134,1.87,.787],[.223,1.861,.799],[.331,1.841,.803],
    [.387,1.794,.811],[.402,1.739,.801],[.459,1.276,.905]
  ]
  const co=(i,u,v)=>{
    const a=rows[i],b=rows[i+1],w=mix(a[2],b[2],v)
    const edge=ramp((u-.78)/.23)
    const x=w*u,y=mix(a[1],b[1],v)-.031*u*u-.022*edge
    const z=mix(a[0],b[0],v)+(i===0?.071*edge*(1-v)-.027*Math.sin(v*PI):0)
    return [x,y,z]
  }
  for(const sign of [-1,1]){
    const p=pnt(sign)
    const frame=(i,u,v)=>p(...co(i,u,v))
    for(let i=0;i<10;i++){
      if(i===0||i===9){
        const trim=i===0?.934:.856
        for(const [a,b,m] of [[0,trim,glass],[trim,trim+.029,intake],[trim+.029,trim+.044,tin],[trim+.044,1,ivory]]){
          sheet(k,a===0?10:1,6,(u,v)=>frame(i,mix(a,b,u),v),m)
        }
        for(const t of [0,1]){
          arc(k,lin(8,u=>frame(i,u,t)),.036,pad)
          arc(k,lin(8,u=>{const [x,y,z]=frame(i,u,t);return [x,y,z+(i===0?-.019:.019)]}),.013,silver)
        }
        if(i===0){
          k.beam(p(.074,1.255,-.99),p(.709,1.238,-.975),.018,.024,satin)
        }else k.beam(p(.247,1.268,.464),p(.236,1.732,.419),.021,.033,silver)
      }else{
        sheet(k,10,2,(u,t)=>frame(i,u,t),ivory)
        const lip=v=>{
          const [x,y,z]=co(i,1,v)
          return [p(x-.052,y+.029,z),p(x-.009,y+.005,z),p(x+.007,y-.024,z),p(x+.005,1.682+.016*Math.sin((z+.6)*PI),z)]
        }
        loft(k,lin(3,lip),ivory)
        arc(k,lin(3,u=>lip(u).at(-1)),.026,satin)
      }
    }
    const pillar=t=>{
      const [x,y,z]=co(0,1,t)
      return [p(x-.037,y+.016,z-.006),p(x+.008,y,z-.013),p(x+.018,y-.005,z),p(x+.019,y-.022,z+.041),p(x+.014,y-.033,z+.068)]
    }
    const upright=t=>{
      const [x,y,z]=co(9,1,t)
      return [p(x-.022,y+.011,z),p(x+.006,y,z-.012),p(x+.022,y,z-.053),p(x+.022,y,z-.139),p(x+.013,y,z-.154)]
    }
    loft(k,lin(9,pillar),ivory)
    loft(k,lin(8,upright),ivory)
    arc(k,lin(9,t=>pillar(t).at(-1)),.018,satin)
    arc(k,lin(8,t=>upright(t).at(-1)),.019,silver)
    k.beam(p(.896,1.191,-.606),p(.831,1.632,-.568),.018,.024,tin)
    // Door caps, upholstered door cards, inset pulls and bench seat.
    k.box(sign*.845,1.182,-.251,.107,.042,1.365,satin)
    k.box(sign*.906,1.199,-.251,.016,.015,1.351,tin)
    k.box(sign*.809,.909,-.251,.081,.549,1.369,seat)
    k.box(sign*.737,.994,-.196,.099,.077,.473,seat)
    k.box(sign*.391,1.113,-.815,.781,.176,.287,seat)
    k.box(sign*.383,.841,.021,.714,.154,.481,seat)
    k.box(sign*.383,1.086,.212,.719,.591,.176,seat,[-.16,0,0])
    orb(k,sign*.414,1.413,.258,.202,.115,.092,pad)
    for(let j=0;j<7;j++)k.box(sign*(.059+j*.097),1.11,.113,.012,.417,.038,mat(0x6e4230,.68,.07),[-.16,0,0])
    k.box(sign*.814,1.207,.393,.166,.055,.116,ivory)
    // Cab clearance lamps sealed into the roof lip.
    for(const x of [.224,.638]){
      orb(k,x*sign,1.802-.039*x,-.566,.062,.033,.039,satin)
      orb(k,x*sign,1.81-.039*x,-.585,.051,.022,.029,honey)
    }
  }
  k.box(0,.888,.408,1.796,.681,.081,paint)
  k.box(0,1.225,.406,1.693,.077,.082,ivory)
  k.box(0,.836,-.924,1.679,.737,.098,pad)
  k.box(0,.932,-.982,1.502,.401,.031,iron)
  k.box(0,.544,-.222,1.608,.19,1.373,satin)
  k.solid(new T.TorusGeometry(.197,.017,5,18),[-.41,1.118,-.542],[1,1,1],seat,[-.41,0,0])
  k.beam([-.41,1.118,-.542],[-.41,1.012,-.794],.068,.073,satin,true)
  k.box(-.41,1.118,-.542,.388,.024,.021,silver)
  cyl(k,-.41,1.118,-.542,.063,.044,dark)
  cyl(k,-.41,1.118,-.513,.042,.018,silver)
  sheet(k,20,3,(u,v)=>[(u-.5)*1.545,1.218+.009*v,-1.003+.042*v],satin)
  k.box(0,.624,-.96,1.66,.235,.12,satin)
}

function bonnet(k,h,paint){
  const skin=(sign,u,v)=>{
    const z=mix(-2.489,-.972,v),x=.768*u
    const scoop=.045*(1-ramp((u-.307)/.294))*ramp((v-.084)/.413)*ramp((.997-v)/.253)
    const line=.013*bell((u-.627)/.065)*Math.sin(v*PI)
    return [sign*x,crown(z)+.032*(1-u*u)+scoop+line,z]
  }
  for(const s of [-1,1]){
    const p=pnt(s)
    const top=(u,v)=>skin(s,u,v)
    sheet(h,13,13,top,paint)
    const bottom=(u,v)=>{const [x,y,z]=top(u,v);return [x,y-.036,z]}
    sheet(h,8,7,bottom,satin)
    for(const v of [0,1])sheet(h,12,2,(u,t)=>{const pt=top(u,v);pt[1]-=t*.04;return pt},paint)
    sheet(h,12,2,(u,t)=>{const pt=top(1,u);pt[1]-=t*.04;return pt},paint)
    for(const x of [.36,.82])arc(h,lin(4,v=>bottom(x,.036+v*.913)),.038,iron,.052)
    for(const v of [.092,.909]){
      const [x,y,z]=top(.886,v)
      cyl(h,x,y+.008,z,.036,.01,tin,up,12)
      h.box(x,y+.018,z,.012,.014,.054,intake,[0,.33,0])
    }
    for(let j=0;j<7;j++){
      const [x,y,z]=top(.746,.583+j*.038)
      h.box(x,y+.005,z,.171,.013,.041,satin,[0,0,-.139*s])
      h.box(x,y+.015,z-.015,.176,.014,.021,paint,[0,0,-.139*s])
    }
    k.box(s*.703,.815,-1.752,.129,.699,1.456,satin)
    k.box(s*.571,.786,-1.754,.242,.516,1.486,satin)
    k.box(s*.684,1.131,-1.609,.103,.044,1.104,iron)
    k.box(s*.246,.871,-1.673,.264,.198,.714,mat(0x8d3018,.37,.43),[0,0,-s*.269])
    for(let i=0;i<5;i++)k.box(s*.266,.966,-1.949+i*.138,.221,.034,.041,iron,[0,0,-s*.269])
    for(let i=0;i<4;i++){
      const z=-1.924+i*.161
      tube(k,[p(.366,.832,z),p(.457,.721,z+.083),p(.38,.541,z+.277)],.036,rim,6)
      arc(k,[p(.139,1.031,-1.31),p(.291,1.028,z),p(.369,.985,z),p(.395,.91,z+.017)],.021,pad)
    }
    cyl(k,s*.564,1.068,-1.603,.115,.088,rim,up,12)
    cyl(k,s*.564,1.123,-1.603,.062,.031,iron,up,12)
    k.beam(p(.564,1.129,-1.603),p(.262,1.151,-1.02),.033,.035,tin)
    k.box(s*.555,1.093,-1.219,.211,.106,.291,pad)
    for(const a of [-1,1])cyl(k,s*.561,1.154,-1.219+a*.084,.021,.022,a===1?red:tin,up,8)
    tube(k,[p(.184,.936,-1.991),p(.219,1.039,-2.117),p(.417,1.039,-2.17),p(.424,1.022,-2.31)],.032,seat)
  }
  k.box(0,.719,-1.729,.636,.451,1.128,satin)
  k.box(0,.805,-2.353,1.264,.536,.117,pad)
  k.box(0,1.085,-2.356,1.274,.042,.152,rim)
  cyl(k,.46,1.121,-2.356,.044,.042,tin,up,8)
  cyl(k,0,1.012,-1.691,.252,.184,iron,up,24)
  cyl(k,0,1.113,-1.691,.251,.037,tin,up,24)
  cyl(k,0,1.131,-1.691,.219,.024,pad,up,24)
  cyl(k,0,1.154,-1.691,.039,.028,tin,up,8)
}


// Stamped steel dog-dish centre, slots, raised sidewall and shoulder blocks.
function truckWheel(hero,spare=false){
  const k=new Kit(),n=hero?28:20
  const lathe=(profile,m,count=n)=>{
    const rows=lin(count,t=>profile.map(([x,r])=>[x,r*Math.cos(2*PI*t),r*Math.sin(2*PI*t)]))
    loft(k,rows,m)
  }
  lathe([[-.138,.371],[-.116,.392],[-.081,.404],[.081,.404],[.116,.392],[.138,.371]],rubber)
  const tread=hero?28:16
  for(let i=0;i<tread;i++){
    for(const s of [-1,1]){
      const a=(i+(s>0?.46:0))*2*PI/tread
      k.box(.073*s,.403*Math.cos(a),.403*Math.sin(a),.143,.021,.058,pad,[a,.169*s,0])
    }
  }
  for(const s of [-1,1]){
    const flip=rows=>rows.map(([x,r])=>[x*s,r])
    lathe(flip([[.138,.371],[.149,.335],[.151,.289],[.141,.247],[.131,.214]]),rubber)
    if(spare&&s<0){cyl(k,-.125,0,0,.225,.045,pad,side,14);continue}
    if(hero){
      lathe(flip([[.149,.35],[.154,.339],[.151,.334]]),seat,24)
      lathe(flip([[.148,.263],[.154,.256],[.143,.248]]),seat,24)
      lathe(flip([[.139,.243],[.153,.235],[.157,.222],[.147,.215],[.101,.209]]),tin)
      lathe(flip([[.101,.209],[.084,.185],[.098,.159],[.144,.11]]),rim,20)
      lathe(flip([[.144,.11],[.14,.087],[.163,.073],[.171,.041]]),silver,16)
    }else lathe(flip([[.139,.243],[.156,.233],[.139,.213],[.085,.179],[.141,.11],[.161,.067],[.17,.041]]),rim,16)
    cyl(k,.168*s,0,0,.047,.02,satin,side,12)
    cyl(k,.179*s,0,0,.031,.009,rim,side,12)
    for(let i=0;i<8;i++){
      const a=i*PI*.25
      const pt=(x,r,t)=>[s*x,r*Math.cos(a+t),r*Math.sin(a+t)]
      const slot=[[-.229,.162],[-.163,.144],[.163,.144],[.229,.162],[.186,.188],[-.186,.188]]
      for(let j=0;j<6;j++){
        const q=slot[j],next=slot[(j+1)%6]
        for(const v of [pt(.118,.167,0),pt(.118,q[1],q[0]),pt(.118,next[1],next[0])])k.point(v,[s,0,0],pad)
      }
      cyl(k,...pt(.149,.096,.387),.012,.024,satin,side,hero?6:4)
      if(i%2)for(const b of [.114,.216,.31,.399,.491]){
        k.quad(pt(.152,.287,b-.029),pt(.152,.287,b+.029),pt(.152,.313,b+.029),pt(.152,.313,b-.029),rim)
      }
    }
  }
  return k
}

function cargo(k,paint,hero){
  k.box(0,.679,1.505,1.769,.094,1.999,pad)
  k.box(0,.986,.536,1.839,.598,.081,paint)
  k.box(0,1.259,.55,1.849,.047,.099,iron)
  for(let i=-4;i<=4;i++){
    const rib=t=>[[-.049,.575],[-.03,.596],[.03,.596],[.049,.575]].map(([x,z])=>[i*.141+x,.737+.441*t,z])
    loft(k,[rib(0),rib(1)],paint)
  }
  // Corrugations continue under the spare and terminate before the tail sill.
  for(let i=-7;i<=7;i++){
    const x=i*.109
    const rib=z=>[[x-.036,.725,z],[x-.024,.742,z],[x+.024,.742,z],[x+.036,.725,z]]
    loft(k,lin(6,t=>rib(.589+1.843*t)),satin)
  }
  k.box(0,.709,2.47,1.789,.068,.082,iron)
  const hoop=[[-.741,.738,.66],[-.741,1.19,.66],[-.681,1.701,.664],[-.66,1.764,.664],[-.594,1.797,.664],
    [-.518,1.803,.664],[0,1.803,.664],[.518,1.803,.664],[.594,1.797,.664],[.66,1.764,.664],[.681,1.701,.664],[.741,1.19,.66],[.741,.738,.66]]
  tube(k,hoop,.042,silver,12)
  tube(k,[[-.736,1.221,.664],[0,1.221,.664],[.736,1.221,.664]],.033,iron)
  k.beam([-.695,1.224,.64],[.603,1.777,.658],.049,.049,satin,true)
  for(const sign of [-1,1]){
    const p=pnt(sign)
    k.box(.741*sign,.76,.67,.168,.038,.168,iron)
    tube(k,[p(.735,1.206,.661),p(.782,1.212,1.104),p(.82,.952,1.41)],.033,iron)
    tube(k,[p(.637,1.744,.664),p(.676,1.681,.798),p(.77,1.185,1.826),p(.77,.901,2.021)],.039,silver,10)
    for(const z of [1.356,1.998]){
      const ang=Math.asin((z-spindle)/.596)
      const y=.465+.586*Math.cos(ang)
      k.box(.772*sign,y+.004,z,.149,.031,.15,iron,[ang,0,0])
      for(const x of [.724,.824])cyl(k,x*sign,y+.023,z,.011,.023,silver,[ang,0,0],6)
    }
    const tub=lin(hero?18:12,t=>{
      const a=(.139+.722*t)*PI,z=spindle+.596*Math.cos(a),y=.465+.586*Math.sin(a)
      return [p(.869,y,z),p(.631,y,z),p(.597,y-.011,z),p(.574,y-.059,z),p(.574,.667,z)]
    })
    loft(k,tub,satin)
    for(const x of [.652,.814])arc(k,tub.slice(1,-1).map(r=>p(x,r[0][1]+.004,r[0][2])),.013,pad)
    for(const z of [.971,2.217]){
      const anchor=p(.516,.764,z)
      k.box(anchor[0],.742,z,.079,.045,.098,iron)
      k.solid(new T.TorusGeometry(.041,.008,4,10),anchor,[1,1,1],rim,[0,.71*sign,0])
    }
    // Zinc tailgate chain, with alternating welded links.
    for(let j=0;j<11;j++){
      const t=j/10
      const z=2.143+.308*t,y=1.171-.153*Math.sin(PI*t)-.036*t
      const angle=Math.atan2(.153*PI*Math.cos(PI*t)+.036,.308)
      k.solid(new T.TorusGeometry(.017,.005,3,7),p(.821-.059*Math.sin(t*PI),y,z),[1.76,1,1],j%2?rim:iron,[angle+(j%2?0:PI/2),PI/2,0])
    }
    // High mounting points are visible in the driver's chase view.
    for(const z of [2.15,2.432])k.box(.842*sign,1.158,z,.047,.073,.081,iron)
  }
  // The spare shares the same tyre and steel rim as the axles, laid on its back.
  const spare=truckWheel(false,true)
  for(let j=0;j<spare.p.length;j+=3){
    const [x,y,z]=spare.p.slice(j,j+3),[nx,ny,nz]=spare.n.slice(j,j+3)
    k.p.push(-y,.899+x,1.601+z)
    k.n.push(-ny,nx,nz)
    k.rgb.push(...spare.rgb.slice(j,j+3));k.spec.push(...spare.spec.slice(j,j+3))
  }
  for(const s of [-1,1]){
    const path=[[-.51,.796,-.614],[-.295,1.034,-.354],[-.222,1.072,-.266],[-.123,1.077,-.147],[0,1.088,0],
      [.123,1.077,.147],[.222,1.072,.266],[.295,1.034,.354],[.51,.796,.614]]
    const strap=path.map(([x,y,z])=>[-1,1].map(a=>[x*s+.024*a,y+(s===1?.008:0),1.601+z-a*s*.02]))
    loft(k,strap,straw)
    k.box(.135*s,1.085,1.766,.078,.029,.124,iron,[.111,s*.69,0])
    k.box(.135*s,1.106,1.766,.044,.018,.096,rim,[.111,s*.69,0])
  }
}

function gate(door,paint){
  // A deep folded surround and inset pressed panel stiffen the tailgate.
  const rows=lin(22,t=>{
    const x=(t-.5)*1.819
    return [[.736,2.475],[.721,2.516],[.728,2.548],[.752,2.557],[.815,2.557],[.831,2.543],[1.201,2.543],
      [1.219,2.561],[1.257,2.566],[1.283,2.558],[1.297,2.535],[1.296,2.486],[1.278,2.466],[.751,2.466],[.736,2.475]].map(([y,z])=>[x,y,z])
  })
  for(const [a,b,m] of [[0,4,paint],[4,5,paint],[5,6,paint],[6,12,paint],[12,14,satin]])loft(door,rows.map(r=>r.slice(a,b+1)),m)
  for(const row of [rows[0],rows.at(-1)])for(let i=1;i<row.length;i++){
    for(const v of [[row[0][0],1.015,2.503],row[i-1],row[i]])door.point(v,[Math.sign(row[0][0]),0,0],paint)
  }
  for(const v of [.796,1.146])door.box(0,v,2.464,1.681,.064,.033,iron)
  bevel(door,0,.989,2.546,1.646,.311,.053,rim,.009)
  bevel(door,0,.989,2.55,1.625,.292,.047,intake,.007)
  bevel(door,0,.989,2.554,1.595,.266,.041,ivory,.007)
  bevel(door,0,1.187,2.564,.252,.064,.029,pad,.033)
  door.box(0,1.2,2.572,.224,.021,.028,tin)
  for(const s of [-1,1]){
    cyl(door,.674*s,.734,2.548,.034,.143,iron,side,12)
    cyl(door,.674*s,.734,2.548,.035,.071,rim,side,12)
    for(const y of [.873,1.101])cyl(door,.775*s,y,2.557,.008,.008,tin,end,6)
  }
}


function bumpers(k,front,rear){
  for(const q of [-1,1]){
    const beam=q===1?rear:front,h=q===1?.49:.516
    const base=[[0,2.664],[.253,2.658],[.537,2.649],[.833,2.628],[.919,2.602],[.979,2.563],[1.004,2.522],[1.016,2.431]]
    const positions=base.slice(1).reverse().map(([x,z])=>[-x,z]).concat(base)
    const rows=positions.map(([x,z])=>[[.091,-.112],[.092,-.041],[.082,-.011],[.062,0],[.032,.006],[-.032,.006],[-.061,0],[-.088,-.019],[-.096,-.043],[-.095,-.109],[.091,-.112]].map(([y,d])=>[x+Math.sign(x)*d*ramp((Math.abs(x)-.85)/.13),h+y,q*(z+d*(1-ramp((Math.abs(x)-.854)/.14)))]))
    for(const [a,b,m] of [[0,4,silver],[4,5,satin],[5,9,rim],[9,10,iron]])loft(beam,rows.map(r=>r.slice(a,b+1)),m)
    for(const s of [-1,1]){
      beam.box(.634*s,h,q*2.635,.073,.204,.069,iron,[0,-s*q*.068,0])
      beam.box(.634*s,h+.002,q*2.664,.047,.171,.026,satin)
      k.box(s*.632,h,q*2.437,.129,.127,.258,iron)
      for(const x of [.274,.798])cyl(beam,x*s,h,q*(x>.5?2.638:2.663),.013,.013,tin,end,8)
      if(q===1)beam.box(.428*s,h+.098,q*2.562,.782,.019,.143,pad)
    }
  }
}
function lights(k,paint,hero){
  const n=hero?24:18
  // Recessed lamps with separately lit sealed beams and a centred grille spine.
  bevel(k,0,.769,-2.492,1.844,.793,.102,paint,-.084)
  bevel(k,0,.871,-2.503,1.872,.474,.093,silver,-.033)
  bevel(k,0,.871,-2.514,1.834,.435,.079,ivory,-.019)
  bevel(k,0,.871,-2.52,1.771,.383,.067,intake,-.019)
  for(let j=-9;j<=9;j++)k.box(.058*j,.873,-2.526,.014,.342,.026,iron)
  for(const y of [.741,.81,.878,.948,1.017]){
    k.box(0,y,-2.54,1.136,.021,.053,rim)
    k.box(0,y+.006,-2.568,1.12,.009,.008,silver)
  }
  k.box(0,.874,-2.57,.037,.377,.027,silver)
  bevel(k,0,.876,-2.59,.127,.094,.029,tin,-.027)
  bevel(k,0,.876,-2.594,.106,.071,.02,paint,-.009)
  k.box(0,.367,-2.484,1.211,.092,.117,satin)
  bevel(k,0,.373,-2.554,.776,.112,.041,intake,-.027)
  k.box(0,.368,-2.564,.723,.013,.017,iron)
  // Rear crossmember, rear lamp housings, registration bracket and tow hitch.
  k.box(0,.626,2.434,1.805,.161,.208,paint)
  k.box(0,.681,2.522,1.761,.043,.046,satin)
  bevel(k,0,.636,2.557,.304,.094,.018,iron,.037)
  bevel(k,0,.636,2.563,.291,.081,.015,pad,.011)
  k.box(0,.382,2.512,.127,.081,.231,iron)
  orb(k,0,.43,2.624,.045,.051,.045,rim)
  for(const s of [-1,1]){
    const x=s*.713
    bevel(k,x,.873,-2.531,.314,.354,.061,iron,-.013)
    cyl(k,x,.873,-2.541,.15,.044,tin,end,n)
    cyl(k,x,.873,-2.562,.135,.021,satin,end,n)
    cyl(k,x,.873,-2.577,.12,.021,rim,end,n)
    cyl(k,x,.873,-2.59,.109,.015,white,end,n)
    for(let i=-4;i<=4;i++){
      const y=Math.sqrt(.106**2-(i*.021)**2)
      k.box(x+.021*i,.873,-2.599,.004,y*2,.005,rim)
    }
    bevel(k,s*.773,.39,-2.522,.242,.111,.027,intake,-.031)
    bevel(k,s*.773,.39,-2.539,.209,.078,.022,honey,-.02)
    for(let j=-2;j<=2;j++)k.box(.774*s+j*.027,.39,-2.541,.003,.069,.008,iron)
    const tail=s*.915
    k.box(tail,.926,2.461,.151,.65,.151,paint)
    bevel(k,tail,.95,2.55,.172,.576,.047,silver,.046)
    bevel(k,tail,.95,2.559,.153,.549,.044,pad,.021)
    bevel(k,tail,.963,2.565,.136,.505,.035,red,.019)
    for(const y of [.947,1.107]){
      bevel(k,tail,y,2.571,.123,.147,.026,mat(0xd3180b,.161,.23,.48),.011)
      bevel(k,tail,y,2.577,.094,.127,.024,lamp,.013)
      for(let i=0;i<6;i++)k.box(tail,y-.052+i*.022,2.582,.103,.004,.008,red)
    }
    bevel(k,tail,.802,2.576,.109,.083,.014,cool,.013)
    k.box(s*.889,.965,2.322,.074,.636,.329,paint)
    cyl(k,.765*s,.308,2.377,.073,.386,iron,end,18)
    cyl(k,.765*s,.308,2.542,.074,.062,rim,end,18)
    cyl(k,.765*s,.308,2.576,.066,.012,dark,end,18)
  }
}

function underbody(k){
  k.box(0,.471,-.588,1.487,.18,3.078,pad)
  k.box(0,.59,1.536,1.46,.093,1.901,pad)
  k.box(0,.335,-1.561,.582,.235,.644,iron)
  k.box(0,.48,1.061,.839,.193,.643,iron)
  cyl(k,0,.342,.053,.064,2.971,iron,end,12)
  for(const z of [-spindle,spindle]){
    cyl(k,0,.387,z,.077,1.771,satin,side,12)
    orb(k,0,.381,z,.193,.164,.206,iron)
    cyl(k,0,.381,z+.166,.119,.082,satin,end,12)
  }
  for(const z of [-2.272,-.983,.382,1.862,2.36])k.box(0,.453,z,1.669,.082,.107,iron)
  for(const s of [-1,1]){
    const p=pnt(s)
    k.box(.512*s,.453,-.051,.102,.172,4.941,satin)
    for(const z of [-spindle,spindle]){
      tube(k,[p(.51,.492,z-.33),p(.659,.345,z)],.04,straw)
      for(let j=0;j<3;j++){
        const leaf=lin(6,u=>p(.557,.293+.015*j+.119*(2*u-1)**2,z+(u-.5)*(1.214-j*.168)))
        arc(k,leaf,.073,iron,.019)
      }
    }
    tube(k,[p(.324,.477,-1.504),p(.316,.329,-.764),p(.316,.329,.765),p(.383,.596,1.624),p(.766,.308,2.268)],.046,rim)
    cyl(k,s*.316,.327,.347,.101,.601,iron)
    for(let j=0;j<6;j++)k.box(s*.679,.377,-.684+j*.174,.262,.048,.038,iron)
  }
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
  m.customProgramCacheKey=()=> 'pickup-v6'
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
        float badge=0.;
        float width=abs(P.x);
        vec3 trim=style==2.?vec3(.093,.039,.021):ivory;
        vec3 rust=vec3(.574,.044,.013),gold=vec3(.907,.502,.131);
        if(coach>.5){
          // Two-tone fleet paint tracks the swage and lifts gently over the rear tyre.
          if(width>.889&&P.y<1.2){
            float sweep=.079*smoothstep(.47,1.32,P.z);
            float line=P.y-sweep;
            float field=band(.819,.989,line);
            float pin=band(.767,.781,line)+band(.752,.757,line);
            diffuseColor.rgb=mix(diffuseColor.rgb,trim,field+.91*pin);
            diffuseColor.rgb=mix(diffuseColor.rgb,gold,band(.787,.794,line));
            diffuseColor.rgb=mix(diffuseColor.rgb,ink,band(.371,.401,P.y)*.65);
            vec2 center=vec2(-sign(P.x)*(P.z+.332),P.y-.706);
            float badgeR=length(center);
            diffuseColor.rgb=mix(diffuseColor.rgb,ink,1.-smoothstep(.266,.272,badgeR));
            diffuseColor.rgb=mix(diffuseColor.rgb,ivory,1.-smoothstep(.254,.26,badgeR));
            diffuseColor.rgb=mix(diffuseColor.rgb,ink,decal(center*vec2(2.02,3.16)));
          }
          if(P.y>1.137&&P.z<-.995&&P.z>-2.49&&width<.751){
            float mask=band(.476,.551,width)+band(.567,.581,width);
            diffuseColor.rgb=mix(diffuseColor.rgb,trim,mask*.918);
          }
          if(P.y>1.762&&abs(P.z+.08)<.478){
            float n=decal(vec2(P.x,-.07-P.z)*vec2(.95,1.47));
            diffuseColor.rgb=mix(diffuseColor.rgb,ink,n*.915);
          }
          if(abs(P.z-2.554)<.0004&&width<.796&&abs(P.y-.989)<.134){
            vec2 coord=vec2(P.x,P.y-.989);
            float slant=width-.61*coord.y;
            float chevron=(band(.266,.334,slant)+band(.363,.411,slant)+band(.44,.464,slant));
            float stripes=band(.493,.842,slant)*(band(.033,.069,coord.y)+band(-.068,-.028,coord.y));
            diffuseColor.rgb=mix(diffuseColor.rgb,style<.5?rust:ink,chevron+stripes*.82);
            badge=decal(coord*vec2(2.67,4.13));
            diffuseColor.rgb=mix(diffuseColor.rgb,ink,badge);
          }
        }
        if(abs(P.z-2.563)<.0005&&width<.144&&abs(P.y-.636)<.039){
          float plate=decal(vec2(P.x,P.y-.636)*vec2(6.28,12.14));
          badge=max(badge,plate);
          diffuseColor.rgb=mix(diffuseColor.rgb,ivory,plate);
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
        float shade=.336+soil*.564+(.19+.32*soil)*exp(-pow(3.2*abs(abs(P.z-.42)-1.61),2.));
        float mud=smoothstep(.38,.766,mottling+.518*(shade-P.y))*(.395+soil);
        mud=clamp(mud+.28*smoothstep(.761,.857,mottling),0.,1.)*(1.-windowPane*.87)*(1.-step(.26,fs.b))*(1.-badge*.85);
        float rails=(1.-smoothstep(.32,.49,P.y))*(1.-smoothstep(.84,.94,width));
        mud*=1.-rails*(.57*fs.g+.151);
        mud*=1.-.39*coach*band(.457,.931,P.y)*band(-.581,-.077,P.z);
        float scratch=texture2D(grit,uv*vec2(.018,.448)).r;
        float wear=coach*smoothstep(.639,.803,.26*a.r+.31*b.r+.16*c.g+.27*scratch+.074*(1.-smoothstep(.22,.68,P.y)));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.15,.065,.028),vec3(.496,.36,.182),c.g),wear);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.079,.063,.041),crush*smoothstep(.43,.766,mottling));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.044,.024,.012),vec3(.208,.136,.077),b.b*.61+c.r*.39),mud);
        totalEmissiveRadiance=fs.b*diffuseColor.rgb*(1.-crush*.995);
      `)
      .replace('fs.r+pores*.34','fs.r+pores*.34+.081*crush+.294*mud+.166*wear')
      .replace('normal=normalize(normal+fleck*(.008+.081*fs.r));', 'normal=normalize(normal+fleck*(.003+.035*fs.r)*(1.-.79*windowPane)+vec3(beadVec,0.)*drop*.97);')
      .replace('#include <opaque_fragment>',`
         vec3 eye=normalize(vViewPosition);
         vec3 bounce=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
         float grazing=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
         vec3 env=textureLod(finishProbe,bounce,roughnessFactor*5.2+windowPane*.79).rgb;
         env=mix(vec3(.063,.043,.027),min(env,vec3(4.1)),smoothstep(-.21,.057,bounce.y));
         float gloss=coach*(.054+.22*grazing)+chrome*(.28+.181*grazing)+windowPane*(.247+.331*grazing);
         outgoingLight=mix(outgoingLight,env,gloss*(1.-mud)*(1.-crush*.64));
         outgoingLight+=vec3(.029,.036,.045)*windowPane*(1.-mud);
         if(windowPane>.5){
           float line=P.y*16.;
           float width=.024+min(fwidth(line)*.573,.32);
           float filament=(1.-smoothstep(.0,width,abs(fract(line)-.5)))*.008/width*step(.25,P.z);
           outgoingLight=mix(outgoingLight*vec3(.912,.947,1.),vec3(.08,.046,.025),filament);
         }
         outgoingLight*=1.-.21*drop;
         outgoingLight+=vec3(.12,.096,.06)*drop*smoothstep(.025,.118,beadVec.y-beadVec.x);
         if(fs.b>2.4)outgoingLight=vec3(3.21,.039,.006)*(1.-crush*.965)+.026*env;
         #include <opaque_fragment>`)
  }
  return m
}


export function makePickup(id,material,probe){
  const k=new Kit(),panels=Array.from({length:4},()=>new Kit())
  const paint=mat(enamel[id],.282,.382),hero=id===0
  for(const sign of [-1,1])sidePanels(k,paint,sign,hero)
  cabin(k,paint)
  bonnet(k,panels[2],paint)
  cargo(k,paint,hero)
  gate(panels[3],paint)
  bumpers(k,panels[0],panels[1])
  lights(k,paint,hero)
  underbody(k)
  return {body:geometry(k),wheel:truckWheel(hero).geometry(),parts:panels.map(geometry),paint:coachwork(id,material,probe)}
}
