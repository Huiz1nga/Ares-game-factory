import * as T from 'three'
import {Kit,mat,V} from './geo.js'

// A short day cab on a double-rail frame. Coordinates are metres relative
// to the plane under the tyres. All panels keep their undeformed UV anchor.
const pi=Math.PI,ax=[0,0,pi/2],fore=[pi/2,0,0],sides=[-1,1]
const codes=['07','32','18','46','85','11','24','63']
const palette=[0x193e77,0xbe4134,0x196559,0xf4a726,0x652c47,0x435d79,0x586341,0x9e5125]
const bright=mat(0xdcdcd4,.143,.891),steel=mat(0x878789,.252,.746),iron=mat(0x43444a,.354,.622)
const rail=mat(0x27292b,.421,.48),dark=mat(0x15161a,.62,.15),rubber=mat(0x212225,.783,.035)
const belt=mat(0x101112,.813,.03),glass=mat(0x152631,.076,.293),bone=mat(0xecd4a8,.311,.344)
const amber=mat(0xff750e,.172,.247,1.597),stop=mat(0xff1008,.166,.196,2.66)
const lens=mat(0xffe5b3,.12,.235,1.32),ruby=mat(0x841508,.24,.195,.273)
const red=mat(0xa7351d,.501,.19),ochre=mat(0xd98918,.36,.34)
const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i))
const cyls=new Map()
function cyl(k,x,y,z,r,l,m,rot,n=16){
  if(!cyls.has(n))cyls.set(n,new T.CylinderGeometry(1,1,1,n))
  k.solid(cyls.get(n),[x,y,z],[r,l,r],m,rot)
}
function line(k,points,d,m,tube=true,h=d){
  for(let i=1;i<points.length;i++)k.beam(points[i-1],points[i],d,h,m,tube)
}
// Smooth section sweep with independent facet normals at punched edges.
function sweep(k,rows,m,closed=false){
  const n=rows[0].length,last=rows.length-1
  const norm=rows.map((points,j)=>points.map((p,i)=>{
    const a=V(...points[closed?(i+1)%n:Math.min(n-1,i+1)]).sub(V(...points[closed?(i+n-1)%n:Math.max(0,i-1)]))
    const b=V(...rows[Math.min(last,j+1)][i]).sub(V(...rows[Math.max(0,j-1)][i]))
    return a.cross(b).normalize().toArray()
  }))
  const push=(i,j)=>k.point(rows[j][i],norm[j][i],m)
  for(let j=0;j<last;j++)for(let i=0;i<n-(closed?0:1);i++){
    const h=(i+1)%n
    push(i,j);push(h,j);push(h,j+1);push(i,j);push(h,j+1);push(i,j+1)
  }
}
function cap(k,ring,m,reverse=false){
  const r=reverse?ring.slice().reverse():ring,c=V()
  for(const v of r)c.add(V(...v))
  const p=c.divideScalar(r.length).toArray()
  for(let i=0;i<r.length;i++){
    const a=r[i],b=r[(i+1)%r.length]
    const n=V(...a).sub(V(...p)).cross(V(...b).sub(V(...p))).normalize().toArray()
    k.point(p,n,m);k.point(a,n,m);k.point(b,n,m)
  }
}
function rect(x,y,w,h,r,n,project){
  const row=[]
  for(let i=0;i<4;i++)for(let j=0;j<=n;j++){
    const t=(i+j/n)*pi*.5
    row.push(project(x+(i===0||i===3?1:-1)*(w*.5-r)+r*Math.cos(t),y+(i<2?1:-1)*(h*.5-r)+r*Math.sin(t)))
  }
  return row
}
// Stamped panels in XY, YZ or XZ. A narrow perimeter return picks up the sky.
function plate(k,x,y,z,w,h,d,r,m,axis='z',n=3){
  const b=Math.min(d*.33,r*.39,.031)
  const rows=[[-d*.5,b],[-d*.5+b,0],[d*.5-b,0],[d*.5,b]].map(([t,cut])=>
    rect(0,0,w-cut*2,h-cut*2,r-cut,n,(u,v)=>axis==='z'?[x+u,y+v,z+t]:axis==='x'?[x+t,y+v,z+u]:[x+u,y+t,z+v]))
  sweep(k,rows,m,true);cap(k,rows[0],m,true);cap(k,rows[3],m)
}
// Rivet heads, stamped holes and light lenses without hidden backfaces.
function disk(k,x,y,z,r,m,axis='z',n=8){
  const q=[x,y,z],a=axis==='x'?0:axis==='y'?1:2,b=(a+1)%3,c=(a+2)%3
  const N=[0,0,0];N[a]=1
  let last=q.slice();last[b]+=r
  for(let i=1;i<=n;i++){
    const p=q.slice()
    p[b]+=r*Math.cos(2*pi*i/n);p[c]+=r*Math.sin(2*pi*i/n)
    k.point(q,N,m);k.point(last,N,m);k.point(p,N,m)
    last=p
  }
}
function geometry(k){
  const g=k.geometry()
  g.setAttribute('rest',g.attributes.position.clone())
  return g
}

function runningGear(k,paint){
  for(const s of sides){
    // Deep channel rails, flanges, springs and rubber-bushed suspension hangers.
    k.box(.414*s,.681,.023,.103,.243,6.255,rail)
    for(const h of [.57,.799])k.box(.414*s,h,.023,.161,.028,6.27,iron)
    for(const z of [-2.17,.97,2.23]){
      cyl(k,.561*s,.457,z,.139,.251,dark,ax,12)
      for(let j=0;j<3;j++)k.box(.487*s,.44-.028*j,z,.124,.029,1.125-.167*j,iron)
      for(const dz of [-.34,.34]){
        k.box(.456*s,.521,z+dz,.147,.204,.134,rail)
        cyl(k,.544*s,.494,z+dz,.041,.035,steel,ax,8)
      }
    }
    for(let i=0;i<12;i++)disk(k,s*.468,.706,.24+i*.254,.019,steel,'x',6)
    // Twin flexible flaps, braces, white reflective strip, dirt-catching ribs.
    for(const z of [.33,2.874]){
      const wide=z>2
      k.box(.894*s,.86,z,.687,.076,.056,iron)
      k.box(.894*s,.515,z+.028,.676,.708,.024,rubber)
      if(wide){
        k.box(.901*s,.258,z+.042,.638,.046,.008,bone)
        k.box(.901*s,.303,z+.042,.638,.011,.009,ochre)
        for(let j=0;j<7;j++)k.box(s*(.637+j*.084),.512,z+.043,.011,.333,.008,rail)
      }
    }
    // Chopped tandem fender with rolled lip. Leave the tyre sidewall exposed.
    const arch=[[.317,.838],[.395,.922],[.594,1.078],[.745,1.137],[1.02,1.15],[2.236,1.15],[2.435,1.14],[2.65,1.076],[2.805,.979],[2.875,.853]]
    const rows=arch.map(([z,h])=>[[.565,-.044],[.583,-.009],[.627,0],[1.134,0],[1.194,-.014],[1.218,-.05],[1.215,-.129]].map(([x,y])=>[x*s,y+h,z]))
    sweep(k,rows,paint)
    sweep(k,rows.map(r=>[r.at(-1),[s*1.189,r.at(-1)[1]-.012,r.at(-1)[2]]]),bright)
    for(const z of [.44,1.565,2.754])k.beam([s*.435,.742,z],[s*.941,z===1.565?1.09:.921,z],.046,.064,steel)
    for(const x of [.662,.707,1.059,1.105])k.box(s*x,1.159,1.618,.012,.018,1.35,iron)
    for(const z of [.767,2.397])k.box(s*1.217,1.062,z,.019,.038,.116,amber)
  }
  for(const z of [-2.17,.97,2.23]){
    cyl(k,0,.51,z,.119,1.767,iron,ax)
    if(z>0)cyl(k,0,.503,z,.235,.371,rail,fore,16)
  }
  for(const z of [-2.894,-1.347,.3,.82,1.801,2.326,2.726,3.065]){
    k.box(0,.708,z,.817,.18,.131,rail)
    k.box(0,.805,z,.814,.024,.163,steel)
  }
  cyl(k,0,.496,.634,.076,3.45,iron,fore,12)
  // Walkway, air couplings and split V-mouth fifth wheel.
  k.box(0,.854,.76,1.029,.091,.824,iron)
  for(let i=0;i<14;i++)k.box(0,.904,.395+i*.054,.986,.016,.022,steel)
  for(const s of sides){
    k.box(.298*s,.929,1.787,.15,.262,1.073,rail)
    cyl(k,.407*s,.999,1.729,.076,.058,steel,ax,12)
    for(let i=0;i<6;i++)disk(k,.305*s,1.066,1.359+.159*i,.021,steel,'y',6)
    const jaw=[[.034,1.777],[.04,1.302],[.205,1.337],[.359,1.409],[.468,1.57],[.491,1.773],[.492,2.024],[.461,2.196],[.378,2.347],[.291,2.367],[.09,1.969],[.071,1.858]]
    const pts=jaw.map(([x,z])=>[s*x,1.187-Math.max(0,z-2.06)*.257,z])
    cap(k,pts,iron)
    const lip=pts.map(([x,y,z])=>[x,y-.096,z])
    sweep(k,[lip,pts],rail,true)
    line(k,pts.slice(1,10),.019,steel,false)
    for(const x of [.17,.281,.392])k.box(s*x,1.189,1.723,.011,.007,.423,dark)
    for(const z of [2.454,2.786])k.box(s*.23,.844,z,.428,.052,.047,iron)
  }
  cyl(k,0,1.08,1.786,.121,.061,dark)
  // Tapered braces and keeper handle below the greased jaw plate.
  for(const s of sides){
    k.beam([s*.426,.813,2.807],[s*.136,.811,2.348],.065,.064,iron)
    for(const z of [2.463,2.774])disk(k,.401*s,.876,z,.021,bright,'y',6)
    for(let j=0;j<3;j++)disk(k,.297*s,1.191,1.531+j*.18,.022,rail,'y',6)
  }
  line(k,[[.282,1.014,2.109],[.531,1.014,2.274],[.531,.962,2.432],[.431,.959,2.432],[.431,1.002,2.339]],.024,steel)
  k.box(.481,.961,2.432,.078,.036,.034,red)
  k.box(0,.836,2.923,.415,.092,.127,ruby)
  k.box(0,.888,2.923,.307,.02,.09,stop)
}

// Long bonnet with a rising crown, rolled shoulders and removable side skirts.
function engine(k,hood,paint){
  const hoodRows=seq(8,u=>{
    const z=-3.096+1.944*u,w=.533+.138*u,h=1.678+.153*u
    return [[-w,1.113],[-w,1.29],[-w,h-.161],[-w+.009,h-.093],[-w+.046,h-.041],[-w+.114,h-.013],
      [-.18,h+.006],[0,h+.019],[.18,h+.006],[w-.114,h-.013],[w-.046,h-.041],[w-.009,h-.093],[w,h-.161],[w,1.29],[w,1.113]].map(([x,y])=>[x,y,z])
  })
  sweep(hood,hoodRows,paint)
  cap(hood,hoodRows[0],paint,true);cap(hood,hoodRows.at(-1),iron)
  for(const s of sides){
    sweep(hood,hoodRows.map(r=>{
      const [,y,z]=r[7]
      return [[s*.321,y-.01,z],[s*.359,y-.003,z],[s*.394,y-.013,z]]
    }),paint)
    // Hood hardware and louvers.
    const X=z=>.533+.138*(z+3.096)/1.944
    for(let i=0;i<13;i++){
      const z=-1.996+.039*i
      hood.box(s*(X(z)+.003),1.399,z,.021,.164,.023,rail,[-.183,0,0])
      hood.box(s*(X(z)+.015),1.399,z+.011,.007,.167,.008,steel,[-.183,0,0])
    }
    for(const z of [-2.906,-1.339]){
      hood.box(s*(X(z)+.013),1.276,z,.032,.234,.055,dark)
      for(const y of [1.169,1.325])hood.box(s*(X(z)+.027),y,z,.038,.045,.082,bright)
    }
    // Rolled front wings curve into the footboard clear of the swept wheel.
    const path=[[-3.128,.68,1.098],[-3.124,.998,1.104],[-3.086,1.126,1.125],[-2.983,1.184,1.153],[-2.754,1.222,1.194],[-2.41,1.258,1.221],[-2.168,1.283,1.231],[-1.947,1.261,1.23],[-1.71,1.207,1.217],[-1.506,1.075,1.205],[-1.394,.834,1.202],[-1.333,.649,1.176],[-1.234,.57,1.152],[-1.052,.57,1.154]]
    const rows=path.map(([z,h,w],i)=>{
      const [a,b]=path[Math.max(0,i-1)],[c,d]=path[Math.min(i+1,path.length-1)]
      const t=Math.atan2(d-b,c-a)
      return [[.504,0],[.696,.008],[w-.133,.003],[w-.061,-.007],[w-.022,-.035],[w,-.082],[w,-.147],[w-.016,-.154]].map(([x,y])=>[s*x,h+y*Math.cos(t),z-y*Math.sin(t)])
    })
    sweep(k,rows.map(r=>r.slice(0,-1)),paint)
    sweep(k,rows.map(r=>r.slice(-2)),steel)
    const rim=seq(18,u=>{
      const t=pi*u
      return [.594,.625,.653].map((r,i)=>[s*(1.224+.005*i),.512+r*Math.sin(t),-2.17-r*Math.cos(t)])
    })
    sweep(k,rim,paint)
    sweep(k,rim.map(row=>[row[0],[s*1.171,row[0][1],row[0][2]]]),iron)
    // Fill the cheek above the headlamp cluster and around the wheel well.
    const rows2=rim.map((row,i)=>{
      const [,y,z]=row[2]
      return [[1.218*s,y,z],[1.184*s,Math.max(y+.012,1.19-.159*Math.max(0,(i-14)/4)-.07*Math.max(0,(4-i)/4)),z]]
    })
    sweep(k,rows2,paint)
    plate(k,s*.865,.89,-2.949,.581,.441,.329,.062,paint)
    plate(k,s*.864,.928,-3.136,.558,.283,.071,.063,bright)
    plate(k,s*.864,.928,-3.177,.527,.251,.024,.054,dark)
    for(const x of [.743,.982]){
      cyl(k,s*x,.934,-3.192,.115,.039,steel,fore,18)
      cyl(k,s*x,.934,-3.218,.104,.026,bright,fore,18)
      cyl(k,s*x,.934,-3.232,.088,.016,lens,fore,18)
      for(let j=-2;j<=2;j++)k.box(s*x+.022*j,.934,-3.241,.005,.142,.003,bone)
    }
    k.box(s*.941,1.139,-3.127,.267,.058,.029,dark)
    k.box(s*.941,1.138,-3.146,.239,.045,.027,amber)
    cyl(k,s*1.094,1.255,-2.462,.045,.052,steel)
    cyl(k,s*1.094,1.294,-2.462,.04,.047,amber)
    k.box(.53*s,.77,-2.151,.185,.673,1.997,rail)
    // Engine block and serpentine piping beneath the removable hood.
    k.box(.25*s,1.136,-2.046,.27,.436,1.378,iron)
    k.box(.246*s,1.368,-2.026,.261,.119,1.291,s===-1?red:ochre)
    for(let j=0;j<7;j++)k.box(.255*s,1.43,-2.545+j*.174,.23,.027,.023,steel)
    line(k,[[s*.401,1.087,-1.742],[s*.392,1.296,-2.608],[s*.319,1.486,-2.758],[s*.138,1.521,-3.002]],.075,rubber)
    k.box(.529*s,.881,-1.264,.397,.381,.285,rail)
  }
  k.box(0,.961,-2.314,.846,.574,1.443,rail)
  cyl(k,0,1.38,-2.062,.102,1.244,steel,fore)
  // Deep vertical radiator surround. Bright leading edges against dark fins.
  plate(k,0,1.166,-3.101,1.14,1.126,.174,.118,bright,'z',5)
  plate(k,0,1.156,-3.181,1.043,1.001,.049,.082,iron)
  plate(k,0,1.156,-3.208,.993,.959,.025,.068,dark)
  for(let j=-12;j<=12;j++){
    const x=j*.0385,h=.941-.054*Math.max(0,Math.abs(j)-11)
    k.box(x,1.155,-3.226,.014,h,.052,iron)
    k.box(x,1.155,-3.256,.009,h,.008,j%3?steel:bright)
  }
  for(let j=0;j<17;j++)k.box(0,.744+j*.051,-3.239,.982,.008,.009,steel)
  plate(k,0,1.631,-3.261,.23,.101,.025,.036,bright,'z',2)
  plate(k,0,1.631,-3.275,.213,.087,.015,.036,ruby,'z',2)
  k.box(0,1.628,-3.287,.139,.014,.005,bone)
  for(const s of sides)k.beam([0,1.738,-3.092],[s*.103,1.795,-3.022],.023,.033,bright)
  cyl(k,0,1.746,-3.09,.032,.07,steel)
}
function bumpers(front,rear){
  plate(front,0,.521,-3.185,2.46,.356,.202,.065,bright)
  plate(front,0,.504,-3.287,1.268,.143,.018,.032,rail)
  front.box(0,.49,-3.297,1.108,.031,.009,iron)
  plate(rear,0,.619,3.191,2.383,.299,.188,.047,iron)
  for(const s of sides){
    for(const x of [.701,1.093]){
      for(const y of [.439,.612])disk(front,x*s,y,-3.288,.025,rail,'z',6)
      disk(rear,x*s,.732,3.288,.012,bright,'z',6)
    }
    front.box(s*.906,.517,-3.289,.258,.07,.018,dark)
    front.box(s*.906,.517,-3.301,.225,.05,.016,amber)
    front.box(s*.439,.498,-3.304,.138,.069,.031,red)
    rear.box(s*.703,.616,3.281,.911,.223,.034,dark)
    for(const x of [.422,.653,.881,1.073]){
      const u=x>1?.074:.091
      cyl(rear,s*x,.612,3.294,u,.027,steel,fore,14)
      cyl(rear,s*x,.612,3.309,u*.884,.017,x===.422?bone:x>1?amber:ruby,fore,14)
      disk(rear,s*x,.612,3.32,u*.656,x===.422?lens:x>1?amber:stop,'z',14)
    }
    rear.box(.684*s,.488,3.288,.799,.024,.015,bone)
    for(let i=0;i<3;i++)rear.box(s*(.401+.263*i),.488,3.297,.119,.024,.012,red)
  }
  for(const [k,y,z] of [[rear,.61,3.29],[front,.499,-3.304]]){
    k.box(0,y,z,.357,.174,.016,bone)
    k.box(0,y,z+Math.sign(z)*.01,.338,.153,.013,mat(0x18202b,.414,.311))
  }
}

function cab(k,visor,paint){
  // The cab tapers from the beltline, with pressed corners and a gently
  // raked split windshield. Side doors remain nearly vertical.
  const shell=[
    [.867,.918,-1.12,.303,.127],[.909,.963,-1.19,.35,.121],
    [1.137,.969,-1.191,.367,.123],[1.937,.969,-1.19,.367,.123],
    [2.013,.961,-1.173,.367,.121],[2.612,.921,-.977,.35,.108],
    [2.748,.906,-.949,.337,.112],[2.808,.887,-.929,.301,.111]
  ]
  const body=shell.map(([y,w,f,b,r])=>rect(0,(b+f)/2,2*w,b-f,r,5,(x,z)=>[x,y,z]))
  sweep(k,body,paint,true)
  cap(k,body[0],rail,true);cap(k,body.at(-1),paint)
  const top=[[2.751,.929,-.997,.372],[2.784,.957,-1.015,.39],[2.829,.943,-.996,.372],[2.882,.878,-.938,.325],[2.924,.744,-.813,.235],[2.947,.518,-.629,.144]].map(([y,w,f,b])=>
    rect(0,(b+f)/2,w*2,b-f,.154,5,(x,z)=>[x,y,z]))
  sweep(k,top.slice(1),paint,true);cap(k,top.at(-1),paint)
  sweep(k,top.slice(0,2),steel,true)
  for(const s of sides){
    // Glazing inset inside dark rubber seals. The geometry is anchored to
    // the cab so a distorted A-pillar carries the window with it.
    const wind=(x,y,d)=>[x*s,y,-1.182+.32*(y-2)-.032*(1-x)-d]
    const flank=(z,y,d)=>[s*(.967-.066*(y-2)+d),y,z]
    const back=(x,y,d)=>[s*x,y,.371-.029*(y-2)+d]
    for(const [d,inset,c] of [[.009,0,bright],[.013,.011,dark],[.018,.039,glass]]){
      cap(k,rect(.432,2.364,.829-inset*2,.656-inset*2,.066-inset,5,(x,y)=>wind(x,y,d)),c)
      cap(k,rect(-.391,2.364,1.109-inset*2,.623-inset*2,.068-inset,4,(z,y)=>flank(z+(y-2.36)*.134*(.13-z),y,d)),c)
      cap(k,rect(.414,2.363,.741-inset*2,.599-inset*2,.089-inset,5,(x,y)=>back(x,y,d)),c)
    }
    k.beam(flank(-.63,2.061,.023),flank(-.59,2.658,.023),.026,.031,steel)
    k.beam(wind(.143,2.009,.034),wind(.426,2.14,.044),.018,.017,iron)
    k.beam(wind(.166,2.148,.049),wind(.741,2.093,.044),.016,.021,dark)
    // Recessed door shut lines, belt rail, latch and exterior hinge plates.
    const seam=[[-1.028,1.004],[-1.031,1.927],[-.964,1.98],[.166,1.978],[.208,1.891],[.208,1.05],[.156,.992],[-.994,.992],[-1.028,1.004]]
    line(k,seam.map(([z,y])=>[s*.973,y,z]),.012,rail,false)
    k.box(s*.976,1.942,-.394,.019,.029,1.249,bright)
    k.box(s*.976,1.04,-.416,.028,.038,1.148,steel)
    for(const y of [1.156,1.757]){
      cyl(k,s*.992,y,-1.027,.019,.118,steel,undefined,8)
      k.box(s*.981,y,-.987,.023,.069,.073,iron)
    }
    k.box(s*.984,1.793,.019,.038,.086,.19,iron)
    k.box(s*1.007,1.812,.02,.023,.027,.179,bright)
    for(let i=0;i<9;i++){
      disk(k,s*.974,1.084+.098*i,.236,.009,steel,'x',6)
      disk(k,s*.977,1.081,-.925+.129*i,.008,bright,'x',6)
    }
    // Twin-support mirrors and round auxiliary convex glass.
    const x=1.165*s
    for(const y of [2.063,2.582]){
      k.beam([s*.939,y,-.689],[x,y,-.956],.022,.022,bright,true)
      k.beam([s*.919,y,-.944],[x,y,-.956],.019,.019,steel,true)
    }
    cyl(k,x,2.302,-.947,.016,.627,steel,undefined,8)
    plate(k,x,2.356,-.947,.142,.373,.071,.039,bright,'z',2)
    plate(k,x,2.36,-.908,.131,.344,.019,.029,glass,'z',2)
    cyl(k,x,2.061,-.94,.074,.044,bright,fore)
    disk(k,x,2.061,-.916,.066,glass,'z',14)
    // Rear wall vertical pressings with seam rows and mounted work lamps.
    k.box(s*.728,1.508,.374,.043,.965,.035,paint)
    k.box(s*.688,1.508,.376,.013,.965,.028,steel)
    for(let i=0;i<11;i++)disk(k,s*.618,1.006+i*.091,.369,.009,bright,'z',6)
    for(let i=0;i<8;i++)disk(k,s*(.1+.096*i),1.977,.369,.01,steel,'z',6)
    k.box(s*.766,2.71,.352,.141,.091,.043,dark)
    k.box(s*.766,2.71,.376,.122,.065,.026,stop)
    // Horns over each side, amber bullet clearance lamps.
    cyl(k,s*.663,2.939,-.096,.037,.595,bright,fore,12)
    k.solid(new T.CylinderGeometry(.038,.091,.258,14),[s*.663,2.939,-.498],[1,1,1],bright,fore)
    disk(k,s*.663,2.939,-.629,.081,dark,'z',14)
    for(const z of [-.352,.066])k.box(s*.663,2.884,z,.087,.104,.063,iron)
    k.beam([s*.716,2.697,-.973],[s*.826,2.717,-1.21],.026,.035,steel)
  }
  for(const x of [-.84,-.419,0,.419,.84]){
    const y=2.953-.112*Math.abs(x)**2
    cyl(k,x,y,-.849,.054,.23,bright,fore,12)
    cyl(k,x,y,-.989,.045,.071,amber,fore,12)
    k.box(x,y-.048,-.801,.093,.096,.151,iron)
  }
  // Folded visor and trim mounted above the windshield.
  const shade=seq(14,u=>{
    const x=(u-.5)*2.009,y=2.878-.053*x*x,z=.086*x*x
    return [[x,y-.058,-.908+z],[x,y,-1.041+z],[x,y-.029,-1.259+z],[x,y-.102,-1.293+z],[x,y-.134,-1.294+z],[x,y-.144,-1.268+z],[x,y-.112,-1.064+z]]
  })
  sweep(visor,shade,paint)
  sweep(visor,shade.map(r=>[r[4],[r[4][0],r[4][1]+.018,r[4][2]-.003]]),bright)
  for(let i=0;i<=8;i++){
    const x=-.88+.22*i
    disk(visor,x,2.77-.053*x*x,-1.299+.086*x*x,.012,bright,'z',6)
  }
}

function accessories(k){
  for(const s of sides){
    // Tank straps, tread steps, filler, side toolbox and cab supports.
    const x=.886*s
    cyl(k,x,.616,-.522,.263,1.156,steel,fore,26)
    for(const z of [-1.1,-.945,-.151,.056]){
      cyl(k,x,.616,z,.272,.052,iron,fore,20)
      cyl(k,x,.616,z,.276,.029,bright,fore,20)
    }
    cyl(k,x,.616,-1.119,.231,.029,iron,fore)
    cyl(k,1.047*s,.826,-.914,.059,.053,bright,[0,0,-s*.52],12)
    for(const y of [.392,.827]){
      k.box(s*1.141,y,-.549,.197,.051,.803,steel)
      k.box(s*1.234,y,-.549,.011,.031,.776,bright)
      for(let i=0;i<11;i++)k.box(s*1.146,y+.026,-.902+.071*i,.135,.015,.022,rail)
    }
    // Outboard air cleaner, snorkel and intake flex hose.
    const q=.868*s
    cyl(k,q,1.538,-1.243,.136,.687,steel,undefined,18)
    for(const y of [1.248,1.371,1.776,1.881])cyl(k,q,y,-1.243,.149,.036,bright)
    cyl(k,q,1.941,-1.243,.138,.088,rail)
    for(let j=0;j<3;j++)cyl(k,q,1.906+j*.032,-1.243,.145,.009,steel)
    cyl(k,q,2.006,-1.243,.159,.038,bright)
    cyl(k,q,2.031,-1.243,.105,.027,steel)
    cyl(k,.723*s,1.569,-1.243,.072,.163,dark,ax,10)
    // Straight stacks, perforated heat shields, clamps and angled outlets.
    const a=s*1.048
    line(k,[[s*.489,.67,-.025],[s*.832,.718,.197],[a,.898,.278],[a,1.246,.278]],.126,iron)
    cyl(k,a,1.681,.278,.126,1.351,steel,undefined,20)
    for(const y of [1.058,1.348,2.054,2.338]){
      cyl(k,a,y,.278,.137,.051,bright)
      k.box(s*.915,y,.269,.174,.046,.089,iron)
    }
    const pipe=([y,r,angle])=>seq(17,u=>[a+r*Math.cos(2*pi*u),y+angle*Math.sin(2*pi*u),.278+r*Math.sin(2*pi*u)]).slice(0,-1)
    const rows=[[2.34,.104,0],[2.464,.078,0],[3.346,.078,-.072],[3.346,.069,-.064],[3.22,.069,0]].map(pipe)
    sweep(k,rows.slice(0,4),bright,true);sweep(k,rows.slice(3),dark,true);cap(k,rows[4],dark)
    cyl(k,a,2.724,.278,.089,.033,steel)
    k.beam([s*.858,2.709,.298],[a,2.719,.278],.037,.034,iron)
    // Rear cab access rails.
    const post=[[s*.537,1.189,.375],[s*.537,1.238,.499],[s*.537,1.864,.499],[s*.537,1.914,.365]]
    line(k,post,.025,bright)
    k.box(s*.407,1.146,.398,.125,.168,.067,iron)
    cyl(k,s*.404,1.154,.445,.044,.073,s>0?ochre:red,fore,10)
  }
  // Curved trailer air lines with distinct return loops and plug ends.
  for(let j=0;j<3;j++){
    const x=(j-1)*.105
    const spline=new T.CatmullRomCurve3([
      V(x-.176,1.13,.432),V(x-.129,1.027,.605),V(x+.041,1.017,.861+j*.047),
      V(x+.187,1.153,.926+j*.05),V(x+.259,1.233,.777),V(x+.215,1.266,.541),V(x+.123,1.186,.427)])
    k.solid(new T.TubeGeometry(spline,20,.017,6,false),[0,0,0],[1,1,1],[mat(0x842a1d,.55,.091),dark,mat(0xa7641d,.471,.123)][j])
    for(const [u,y] of [[x-.176,1.13],[x+.123,1.186]])cyl(k,u,y,.412,.031,.104,steel,fore,8)
  }
}

function wheels(dual){
  const k=new Kit(),segments=32,w=dual?.145:.162,gap=dual?.158:0
  // Lathed carcass with rounded shoulders. Both faces are mirrored so the
  // same geometry may be instanced on either side of the chassis.
  function profile(rows,m){
    sweep(k,rows.map(([x,r])=>seq(segments-1,(_,i)=>[x,r*Math.cos(i*2*pi/segments),r*Math.sin(i*2*pi/segments)])),m,true)
  }
  for(const off of dual?[-gap,gap]:[0]){
    const p=(u,r)=>[off+u*w,r]
    profile([p(-1,.29),p(-1,.396),p(-.91,.457),p(-.7,.5),p(-.54,.509),p(.54,.509),p(.7,.5),p(.91,.457),p(1,.396),p(1,.29)],rubber)
    for(const side of [-1,0,1])profile([p(side*.41-.039,.51),p(side*.41+.039,.51)],belt)
    for(let j=0;j<32;j++){
      const t=2*pi*j/32
      for(const s of sides){
        const a=t+s*.045
        const point=(u,r,angle)=>[off+s*w*u,r*Math.cos(angle),r*Math.sin(angle)]
        k.quad(point(.72,.499,a),point(.923,.455,t),point(.923,.455,t+.042),point(.72,.499,a+.042),belt)
      }
    }
  }
  const out=w+gap
  cyl(k,0,0,0,.3,2*(out-.088),iron,ax,24)
  for(const s of sides){
    const p=(u,r)=>[s*(out+u),r]
    profile([p(-.004,.353),p(.001,.352),p(.001,.346)],belt)
    profile([p(-.023,.435),p(-.017,.427),p(-.016,.424)],belt)
    profile([p(-.005,.304),p(.007,.299),p(.011,.283),p(-.002,.269),p(-.056,.261)],bright)
    profile([p(-.056,.261),p(-.082,.244),p(-.063,.214),p(-.043,.154),p(-.038,.121)],steel)
    cyl(k,s*(out-.049),0,0,.151,.032,iron,ax,18)
    cyl(k,s*(out-.019),0,0,.094,.058,bright,ax)
    cyl(k,s*(out+.011),0,0,.076,.003,steel,ax)
    for(let i=0;i<10;i++){
      const t=i*pi/5,y=Math.sin(t),z=Math.cos(t)
      disk(k,s*(out-.041),y*.211,z*.211,.035,dark,'x',9)
      cyl(k,s*(out-.019),y*.121,z*.121,.019,.037,bright,ax,6)
    }
  }
  return geometry(k)
}
function number(id){
  // Local race number, no marque or sponsor graphics.
  if(typeof document==='undefined')return new T.Texture()
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=256
  const ctx=canvas.getContext('2d')
  ctx.translate(256,128);ctx.transform(1,0,-.142,1,0,0)
  ctx.font='900 284px "Arial Black",Arial,sans-serif'
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillStyle='#ffffff';ctx.fillText(codes[id],-6,11,405)
  const tex=new T.CanvasTexture(canvas)
  tex.anisotropy=8
  return tex
}

function enamel(id,material,probe){
  const m=material.clone(),soil={value:0},digits=number(id)
  m.envMapIntensity=.74
  m.userData.soil=soil
  m.addEventListener('dispose',()=>digits.dispose())
  m.customProgramCacheKey=()=> 'echo-daycab-6'
  m.onBeforeCompile=s=>{
    material.onBeforeCompile(s)
    Object.assign(s.uniforms,{finishProbe:{value:probe?.texture||probe},soil,digits:{value:digits},style:{value:id}})
    s.vertexShader='attribute vec3 rest; varying vec3 panelPt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanelPt=rest;')
    s.fragmentShader=`
      varying vec3 panelPt;
      uniform samplerCube finishProbe;
      uniform sampler2D digits;
      uniform float style,soil;
      float band(float a,float b,float x){
        float e=.001+clamp(.56*fwidth(x),.0,.021);
        return smoothstep(a-e,a+e,x)*(1.-smoothstep(b-e,b+e,x));
      }
      float printNumber(vec2 uv){
        return texture2D(digits,clamp(uv+.5,.001,.999)).a*band(-.498,.498,uv.x)*band(-.498,.498,uv.y);
      }
    `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 P=panelPt;
      float X=abs(P.x),Y=P.y,Z=P.z;
      float crush=smoothstep(.037,.31,distance(P,loc));
      float finish=1.-step(.0005,abs(fs.r-.286));
      float chrome=step(.735,fs.g);
      float window=1.-step(.093,fs.r);
      vec3 cream=vec3(.934,.801,.581);
      vec3 gold=style==3.?vec3(.028,.054,.096):vec3(.984,.411,.022);
      vec3 panel=diffuseColor.rgb;
      float mark=0.;
      // Sunburst outlines follow the hood sides and wrap up the rear wall.
      if(finish>.5){
        bool rear=Z>.297&&Z<.473&&Y>1.;
        float lead=smoothstep(-1.37,-.48,Z);
        float sweep=Y-1.477-.333*lead;
        if(rear)sweep=Y-1.894+.083*X;
        float lo=1.-smoothstep(2.,2.02,Y);
        float wide=band(-.108,.046,sweep)*lo;
        float trim=(band(-.154,-.129,sweep)+band(.061,.083,sweep))*lo;
        diffuseColor.rgb=mix(panel,gold,wide);
        diffuseColor.rgb=mix(diffuseColor.rgb,cream,clamp(trim+band(-.032,.046,sweep),0.,1.)*lo);
        if(Y>1.63&&Y<1.854&&Z< -1.194&&X<.5){
          float d=X+.034*(Z+3.);
          diffuseColor.rgb=mix(panel,gold,band(.062,.224,d));
          diffuseColor.rgb=mix(diffuseColor.rgb,cream,band(.023,.052,d)+band(.25,.268,d));
        }
        if(Z>.56&&Y>.84){
          diffuseColor.rgb=mix(panel,cream,band(.797,.841,X));
          diffuseColor.rgb=mix(diffuseColor.rgb,gold,band(.861,.927,X));
        }
        if(Y>2.805&&Z>-.971){
          diffuseColor.rgb=mix(panel,gold,band(.163,.221,X));
          diffuseColor.rgb=mix(diffuseColor.rgb,cream,band(.242,.264,X));
        }
        if(X>.955&&Z> -1.03&&Z<.235&&Y>1.05&&Y<1.948){
          vec2 p=vec2(-sign(P.x)*(Z+.382),Y-1.421);
          float chip=max(abs(p.x-.128*p.y)*.713,abs(p.y)*1.191);
          diffuseColor.rgb=mix(diffuseColor.rgb,gold,band(-.001,.308,chip));
          diffuseColor.rgb=mix(diffuseColor.rgb,panel*.739,band(-.001,.289,chip));
          mark=printNumber(p*vec2(1.16,1.95));
        }
        if(rear&&X<.633)mark=printNumber(vec2(P.x*.978,(Y-1.481)*2.126));
      }
      if(fs.r>.413&&fs.r<.415){
        mark=printNumber(vec2(sign(Z)*P.x*2.9,(Y-(Z>0.?.61:.499))*6.72));
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,cream,mark);
      vec3 N=abs(normalize(cross(dFdx(P),dFdy(P))));
      vec2 st=N.y>.64?P.xz:N.x>N.z?P.zy:P.xy;
      vec2 uv=st+.288*style;
      vec3 coarse=texture2D(grit,uv*.0148).rgb;
      vec3 medium=texture2D(grit,uv*.073).rgb;
      vec3 fine=texture2D(grit,uv*.363).rgb;
      float grainMask=dot(vec3(coarse.b,medium.g,fine.r),vec3(.43,.37,.2));
      float streak=texture2D(grit,uv*vec2(.133,.0063)).r;
      float scratch=texture2D(grit,uv*vec2(.017,.446)).b;
      float spray=.209+soil*.512+.359*exp(-pow(2.48*abs(Z+2.19),2.))+.19*smoothstep(.45,1.29,Z);
      float dirt=smoothstep(.378,.768,grainMask+.467*(spray-Y))*(.626+soil);
      float dust=clamp(dirt+.092*smoothstep(.512,.72,streak)*step(Y,2.05),0.,1.)*(1.-.864*window)*(1.-step(.45,fs.b));
      float scar=smoothstep(.694,.857,.28*coarse.g+.273*medium.r+.392*scratch+.108*(1.-smoothstep(.65,1.978,Y)));
      float oxide=smoothstep(.668,.822,grainMask*.76+.28*streak+.077*scar+.121*crush);
      float metal=clamp(finish+chrome,0.,1.);
      float chip=clamp(oxide*metal+scar*finish,0.,1.);
      float perforation=0.;
      if(abs(X-1.048)<.131&&Z>.14&&Z<.416&&abs(Y-1.717)<.296&&abs(fs.r-.252)<.003){
        vec2 cell=vec2(atan(Z-.278,X-1.048)*2.86479,Y*23.);
        perforation=(1.-smoothstep(.194,.33,length(fract(cell)-.5)))*(1.-smoothstep(.4,1.1,length(fwidth(cell))));
      }
      diffuseColor.rgb*=1.+.104*(medium.b-.5)-.847*perforation;
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.181,.049,.012),vec3(.227,.167,.107),fine.g),chip*.82);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.076,.049,.037),crush*.59);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.049,.029,.017),vec3(.167,.117,.067),medium.g),dust);
      totalEmissiveRadiance=fs.b*diffuseColor.rgb*(1.-.99*crush)+cream*mark*.18;
    `)
    .replace('fs.r+pores*.34','fs.r+pores*.34+.21*dust+.192*chip+.087*crush+.31*perforation')
    .replace('float metalnessFactor=fs.g;','float metalnessFactor=mix(fs.g,.092,clamp(.89*dust+.729*chip,0.,1.));')
    .replace('fleck*(.008+.081*fs.r)','fleck*(.006+.041*fs.r+.086*chip+.079*dust)')
    .replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition);
      vec3 bounce=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float edge=pow(1.-clamp(dot(eye,normal),0.,1.),4.);
      vec3 env=textureLod(finishProbe,bounce,roughnessFactor*5.2).rgb;
      env=mix(vec3(.049,.032,.021),min(env,vec3(3.6)),smoothstep(-.22,.057,bounce.y));
      float gloss=finish*(.055+.197*edge)+chrome*(.303+.225*edge)+window*(.197+.403*edge);
      outgoingLight=mix(outgoingLight,env,gloss*(1.-dust)*(1.-.842*chip)*(1.-.654*crush)*(1.-perforation));
      if(window>.5){
        float edgeSeal=max(smoothstep(.219,.337,abs(Y-2.37)),0.);
        float mineral=texture2D(grit,st*vec2(.183,.018)).r;
        float water=smoothstep(.714,.881,medium.g*.46+fine.g*.37+mineral*.17);
        outgoingLight*=1.-edgeSeal*.22;
        outgoingLight+=vec3(.013,.024,.036)*(.54+smoothstep(2.031,2.648,Y))+.047*water;
        outgoingLight+=vec3(.015,.011,.006)*smoothstep(.62,.79,mineral)*edgeSeal;
        if(Z>.31){
          float thread=(Y-2.36)*18.;
          float defrost=1.-smoothstep(.01,.017+min(.14,fwidth(thread)*.5),abs(fract(thread)-.5));
          outgoingLight=mix(outgoingLight,vec3(.063,.043,.029),defrost*.187);
        }
      }
      if(fs.b>2.4)outgoingLight=vec3(3.03,.026,.004)*(1.-crush*.984)+.037*env;
      #include <opaque_fragment>`)
  }
  return m
}

export function makeTractor(id,material,probe){
  const k=new Kit(),parts=Array.from({length:4},()=>new Kit())
  const paint=mat(palette[id],.286,.364)
  runningGear(k,paint)
  engine(k,parts[2],paint)
  bumpers(parts[0],parts[1])
  cab(k,parts[3],paint)
  accessories(k)
  return {body:geometry(k),parts:parts.map(geometry),wheel:wheels(false),dualWheel:wheels(true),paint:enamel(id,material,probe)}
}
