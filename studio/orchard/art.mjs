// Original vector scenery. The static landscape is painted once at print scale.
export function createArt(canvas) {
  const W=1100,H=740, tau=2*Math.PI, sin=Math.sin, cos=Math.cos
  const background=document.createElement('canvas')
  canvas.width=background.width=W*1.5
  canvas.height=background.height=H*1.5
  let c=background.getContext('2d')
  c.scale(1.5,1.5)
  let seed=1251
  const r=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const choose=a=>a[Math.floor(r()*a.length)]
  const fruit=[[95,204,38],[253,147,35],[412,179,40],[560,183,35],[66,326,34],[224,268,41],[380,297,42],[520,301,36],[660,278,37],[154,408,42],[323,410,36],[487,424,40]]
  const beds=[158,412,666]
  const points=fruit.map(a=>a.slice())
  function fill(color){c.fillStyle=color;c.fill()}
  function path(d,color,line,width=2){
    const p=new Path2D(d)
    if(color){c.fillStyle=color;c.fill(p)}
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(p)}
  }
  function stroke(x,y,u,v,color,w=2) {
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  function box(x,y,w,h,rad,color){
    c.beginPath();c.roundRect(x,y,w,h,rad);fill(color)
  }
  function oval(x,y,a,b,color,angle=0) {
    c.beginPath();c.ellipse(x,y,a,b,angle,0,tau);fill(color)
  }
  function shade(y,y2,...colors) {
    const g=c.createLinearGradient(0,y,0,y2)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function at(x,y,scale,fn,angle=0) {
    c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(angle);fn();c.restore()
  }
  function leaf(x,y,len,angle,color,vein) {
    at(x,y,len/36,()=>{
      path('M0 0Q8-21 36-3Q20 16 0 0',color)
      if(vein) path('M2-1Q19-4 29-3',null,vein,1.6)
    },angle)
  }
  function cloud(x,y,k) {
    at(x,y,k,()=>{
      path('M0 0Q4-16 28-14Q33-31 53-27C63-67 123-63 126-26Q163-38 171-9Q206-10 209 0Z','#fff8df')
      box(26,7,53,4,2,'#fffdf1');box(125,6,113,4,2,'#fff8df')
    })
  }
  function flower(x,y,k) {
    for(let i=0;i<5;i++) oval(x+cos(tau*i/5)*k*4,y+sin(tau*i/5)*k*4,k*3,k*3.6,'#fffee3',i)
    oval(x,y,k*3,k*3,'#ffbe31')
  }
  function tuft(x,y,k) {
    for(let i=0;i<4;i++) leaf(x,y,k*(7+10*r()),-2.9+r()*2.7,choose(['#8fb53a','#adc83e','#567f42','#b2cf58']))
  }
  function cottage(x,y,k,color){
    at(x,y,k,()=>{
      box(-29,-30,58,32,2,'#ffe8a7')
      box(-18,-56,9,20,1,'#aa663d')
      path('M-36-28L-6-59H13L36-28Z',color)
      box(-16,-18,12,18,1,'#846345');box(6,-21,14,11,1,'#67a5a2')
      stroke(13,-21,13,-10,'#fff8ca',2)
    })
  }
  function windmill(t) {
    at(919,259,1,()=>{
      for(let i=0;i<4;i++) {
        c.rotate(i?Math.PI/2:-.27+t*.28)
        path('M10-3L79-8L88 8L12 4Z','#fff7d3','#ad6334',2)
        stroke(5,-2,88,-8,'#9a552e',3)
        for(let j=21;j<80;j+=13)stroke(j,-3,j+3,j*.088,'#d8ae70',1.6)
      }
      oval(0,0,9,9,'#9a552e');oval(1,-1,5,5,'#ffc65a')
    })
  }
  function scenery() {
    c.lineCap='round'
    box(0,0,W,H,0,shade(0,430,'#71c9db','#b9e9dd','#fff4bc'))
    const light=c.createRadialGradient(772,151,33,772,151,196)
    light.addColorStop(0,'#fff5afaa');light.addColorStop(1,'#fff8ca00')
    oval(772,151,198,198,light);oval(772,151,51,51,'#fff9cf')
    cloud(790,115,.58);cloud(935,184,1.1);cloud(600,208,.83);cloud(683,66,.48)
    for(const [x,y,k] of [[845,181,1],[872,153,.7],[834,145,.55]])
      at(x,y,k,()=>path('M-9 0Q-4-2 0 3Q3-3 11-4',null,'#608a83',2.6))
    path('M0 361Q315 165 554 351Q645 282 675 259Q711 223 770 287Q807 250 861 306Q1030 199 1110 215V656H0Z','#8fc7ae')
    path('M498 371Q712 241 856 344Q1045 256 1100 292V610H498Z','#6cae88')
    path('M0 346Q244 233 619 384Q893 300 1100 344V619H0Z','#b7ce63')
    for(let i=0;i<27;i++){
      const x=545+r()*600
      oval(x,353+sin(x*.026)*11,18+r()*28,13+r()*23,choose(['#73a667','#8bbb62','#5f9e75']))
    }
    cottage(788,362,.74,'#cd6347');cottage(736,370,.56,'#f39554')
    path('M879 356L895 257H940L958 356Z','#ffefbe')
    path('M879 356L895 257H918L904 356Z','#ecc586')
    path('M883 258L919 217L950 258Z','#c25836')
    path('M909 252L919 217L950 258Z','#ee7f42')
    box(908,322,16,34,8,'#935e41');box(918,283,10,15,3,'#49787c')
    for(let i=0;i<16;i++){
      const x=635+r()*515,y=355+r()*31
      stroke(x,y,x,y-43,'#5b7543',4)
      oval(x,y-39,9+r()*7,24+r()*22,choose(['#327260','#438766','#649953']))
    }
    path('M0 400Q462 377 656 395Q910 322 1110 372V642H0Z','#d8dd68')
    for(let i=0;i<6;i++)path(`M${561+i*82} 442Q${710+i*58} 370 ${921+i*37} 356`,null,i%2?'#acc654':'#f8dd72',10)
    path('M1100 371Q917 359 731 429T328 449H0V690H1100Z','#92bb4d')
    path('M0 473Q408 417 775 487Q991 525 1100 462V740H0Z',shade(446,733,'#b1cd55','#cdd85b','#92bd49'))
    path('M896 365Q620 425 678 474Q953 658 702 740H1100V632Q1008 557 767 477Q652 434 896 365','#f6d184')
    for(let i=0;i<550;i++) {
      const x=r()*1100,y=464+r()*282
      oval(x,y,1+7*r(),.7+r()*1.8,choose(['#fff19670','#68873436','#f6c15e66']))
    }
    for(let i=0;i<13;i++) {
      const x=565+i*48,y=465-30*sin(i*.4)
      stroke(x,y-27,x+49,y-27-12*cos(i*.4),'#a87238',8)
      stroke(x,y-29,x+49,y-29-12*cos(i*.4),'#ffebae',6)
      box(x-6,y-53,13,61,5,'#c79759');box(x-7,y-54,10,59,4,'#fff1bd')
    }
    for(let i=0;i<58;i++) {
      const x=r()*1100,y=474+r()*146
      tuft(x,y,.75+r()*.48)
      if (r()>.3) flower(x-2,y-12,.5+.7*r())
    }
  }
  function tree() {
    oval(305,565,285,41,'#456e373f',-.048)
    oval(294,559,124,26,'#4356286a')
    const wood=shade(315,585,'#593e2e','#925127','#ad6632')
    path('M156 569Q243 540 244 475Q254 364 117 263L151 240Q230 309 263 326L284 139H369L340 320Q442 303 548 192L572 231Q501 341 377 388Q333 424 357 506Q370 552 431 564Q387 572 342 557Q313 598 289 578L260 553Q196 583 156 569',wood,'#693f29',6)
    path('M299 560Q274 517 302 380L328 343L316 467Q300 542 348 565L309 570Z','#ca7836')
    path('M201 557Q290 520 262 405M347 362Q418 326 478 272M335 447Q334 536 380 553',null,'#df9147',9)
    path('M239 550Q298 491 270 377M323 365Q270 526 333 569M348 557Q314 504 351 404',null,'#754424',6)
    oval(274,464,17,26,'#714022',.15);oval(277,467,11,18,'#9b5e2d',.15)
    for (let i=0;i<40;i++)tuft(153+r()*295,550+r()*34,.9+r())
    const crowns=[[-16,202,158],[105,156,141],[248,82,149],[406,58,126],[523,124,133],[610,216,108],[630,300,92],[530,346,106],[391,325,111],[248,336,113],[118,332,135],[-12,354,105],[309,227,142],[441,247,126]]
    for(const [x,y,k] of crowns) oval(x,y+15,k+10,k*.93,'#216c42')
    for(const [x,y,k] of crowns) {
      for(let i=0;i<26;i++) {
        const a=r()*tau,d=r()*k*.87,xx=x+cos(a)*d,yy=y+sin(a)*d*.82
        oval(xx,yy,k*.39,k*.32,choose(['#388449','#428f42','#559b3a','#6fae3c']),a)
      }
      for(let i=0;i<72;i++) {
        const a=r()*tau,d=Math.sqrt(r())*k,xx=x+cos(a)*d,yy=y+sin(a)*d*.78
        const color=yy<y-10?choose(['#a5cb46','#97c746','#87b840','#c1d946']):choose(['#418941','#287440','#68ac37','#79b93b'])
        leaf(xx,yy,13+29*r(),a*.45-2.6,color)
      }
    }
    for(const [x,y,k] of fruit) {
      path(`M${x-42} ${y-68} q34 6 41 ${k}`,null,'#694b27',6)
      leaf(x-8,y-k,48,-2.9,'#29683b','#85b539')
      leaf(x-8,y-k-6,56,-.44,'#589733','#b0d748')
      flower(x+35,y-30,1)
    }
  }

  function stall() {
    oval(926,601,173,37,'#895b2d60')
    for(const x of [808,1045]) {
      box(x,405,15,166,6,'#815034');box(x+1,405,7,151,3,'#cf813e')
    }
    box(798,500,270,100,8,'#99502b')
    for(let i=0;i<8;i++) {
      const x=805+i*32
      box(x,502,31,93,3,i%2?'#c57b36':'#d78c43')
      stroke(x+6,518,x+8,563,'#f8b150',2)
    }
    box(780,493,300,20,9,'#783c2b')
    box(778,489,302,14,7,'#ffbf67')
    for(let i=0;i<11;i++) {
      const left=774+28*i,top=817+20*i
      path(`M${left} 427L${top} 374h21L${left+29} 427v7q-14 23-29 0Z`,i%2?'#fff4cf':'#ce5033','#99492d',1.8)
      path(`M${left} 424L${top} 374h21L${left+29} 424Z`,i%2?'#fffde3':'#ff8051')
    }
    box(814,365,227,12,5,'#965432')
    for(const [x,s] of [[852,.83],[1007,.74],[1031,.8]]) at(x,488,s,()=>bottle(0,0))
    box(857,519,140,60,14,'#ffe7a6')
    stroke(868,532,868,535,'#8f4f24',5);stroke(987,532,987,535,'#8f4f24',5)
    at(925,549,.62,orange)
    for(const x of [890,960])leaf(x,554,17,x<900?-2.6:-.54,'#48833e')
    for(let i=0;i<10;i++)tuft(781+r()*298,593+r()*21,.8)
  }
  function bottle(x,y) {
    at(x,y,1,()=>{
      path('M-13-6V-31Q-13-37-6-40V-56H6V-40Q13-37 13-31V-6Q12 0 7 0H-7Q-13 0-13-6','#fed354','#8c472c',2)
      box(-11,-28,22,25,4,'#f8921a')
      box(-12,-26,24,16,2,'#fff4cd')
      oval(0,-18,6,6,'#f27a12');box(-8,-59,16,7,2,'#bb4a30')
      stroke(-9,-30,-9,-12,'#fff8b2',2)
    })
  }
  function keeper(t,ready) {
    at(928,477+sin(t*2)*1.5,1,()=>{
      for (const s of [-1,1]) {
        oval(s*19,-22,11,25,'#fff3d7',s*.23);oval(s*20,-24,6,16,'#ffb395',s*.23)
      }
      oval(0,-3,37,24,'#fff5db')
      for(const s of [-1,1]){
        oval(s*14,-6,3,sin(t*1.78)>.994?.6:4,'#482f1d')
        oval(s*24,0,6,3,'#fbac80');oval(s*18,16,8,6,'#fff6dd')
      }
      path('M-6 0Q-4 5 0 1Q4 5 6 0',null,'#53392a',1.5)
      oval(0,-2,2.5,1.8,'#cf805b')
      if (ready) at(-33,27,.9,()=>bottle(0,0))
    })
  }
  function orange() {
    oval(1,4,41,40,'#a84f18')
    const g=c.createRadialGradient(-13,-19,3,0,0,42)
    g.addColorStop(0,'#ffed84');g.addColorStop(.27,'#ffcd37');g.addColorStop(.71,'#ff9220');g.addColorStop(1,'#ed5b12')
    oval(0,0,40,39,g)
    path('M-30-13Q-26-25-14-26',null,'#fff5aa',5)
    for(const [x,y] of [[10,22],[18,24],[5,29],[24,16],[25,8],[-11,29]])oval(x,y,1.45,1.6,'#c15d204e')
    path('M-13-36Q0-29 15-36L5-29L-9-30Z','#798028')
    leaf(0,-34,39,-.54,'#2e833f','#9eca48')
    leaf(1,-34,27,-2.67,'#82bd34','#d2e74e')
  }
  function planter(x,i,p) {
    at(x,650,1,()=>{
      oval(0,43,122,18,'#493c205c')
      path('M-114-6L-99 42Q0 53 99 42L114-6Z','#a55329','#804421',4)
      path('M-108 4L-103 19H103L108 4Z','#dc8941')
      path('M-114-6L-91-47H91L114-6Z','#91522d','#f2b966',8)
      path('M-99-12L-86-39H86L99-12Z',p.watered||p.moistureRounds?'#5a3727':'#9b5929')
      for(let j=0;j<12;j++)oval(-86+j*15,-17-(j*17%20),4,2,'#f7bb704f')
      if (p.state!=='empty') for(const a of [-55,0,55]){
        const size=p.state==='withered'?.6:p.stage===0?.73:1.07
        const dry=p.state==='withered'
        at(a,-21,size,()=>{
          stroke(0,0,1,-36,dry?'#775027':'#3c6f23',5)
          leaf(0,-11,37,dry?-.04:-.65,dry?'#b28737':'#579a2c','#b3d742')
          leaf(0,-17,34,dry?-3.3:-2.59,dry?'#b3852b':'#8db733','#d9ed65')
          if (!dry && p.stage===1)flower(2,-37,1.5)
          if (!dry && p.stage===2)at(0,-32,.52,orange)
        })
      }
      box(-119,-9,238,15,5,'#edaa54')
      box(-19,3,38,34,7,'#ffe6aa')
      c.font='bold 25px system-ui';c.fillStyle='#84482c';c.textAlign='center'
      c.fillText(i+1,0,29)
    })
  }
  scenery();tree();stall()
  for(let i=0;i<90;i++){
    const x=r()*1100,y=670+r()*86
    tuft(x,y,1.5)
    if(i%2===0)flower(x+6,y-13,1.3*r()+.6)
  }
  for(let i=0;i<18000;i++)oval(r()*W,r()*H,.52+r(),.5,i%2?'#fffaed16':'#6337130e')
  c=canvas.getContext('2d')
  c.scale(1.5,1.5)
  c.lineCap='round'
  function draw(s,selected,t) {
    c.drawImage(background,0,0,W,H)
    windmill(t)
    keeper(t,!!s.inventory.juice)
    beds.forEach((x,i)=>planter(x,i,s.plots[i]))
    for(let i=0;i<fruit.length;i++) {
      if(!s.branches[i]) continue
      const [sx,sy,k]=fruit[i]
      const current=i===selected
      const power=current && s.mode==='pull'?s.tension.force:0
      const x=sx+sin(t*1.65+i*3)*1.7+power*5
      const y=sy+power*45
      points[i]=[x,y,k]
      stroke(sx-6,sy-k-16,x,y-k+8,'#704226',5)
      oval(x+2,y+7,k+4,k+2,'#163d283e')
      if(current){
        const radius=k+12+sin(t*4)*2
        c.beginPath();c.arc(x,y,radius,0,tau);c.strokeStyle='#4d3526a0';c.lineWidth=10;c.stroke()
        c.strokeStyle='#fffbe0';c.lineWidth=6;c.stroke()
        if(s.mode==='pull' && s.tension.progressMs){
          c.beginPath();c.arc(x,y,radius,-Math.PI/2,tau*s.tension.progressMs/900-Math.PI/2)
          c.strokeStyle='#36df91';c.lineWidth=8;c.stroke()
        }
        at(x,y-radius-13+sin(t*3)*3,1,()=>path('M-12-10H12L0 3Z','#fffde4','#fffde4',3))
      }
      at(x,y,k/40,orange,sin(t*1.6+i)*.04+power*.09)
    }
    for(let i=0;i<22;i++){
      const x=(i*157+12*t)%1100,y=130+(i*87)%420+sin(t*1.8+i)*11
      oval(x,y,1.9,1.9,'#fffeb1ab')
    }
  }
  function hit(clientX,clientY) {
    const rect=canvas.getBoundingClientRect(), x=W*(clientX-rect.x)/rect.width,y=H*(clientY-rect.y)/rect.height
    if (y>=552 && y<707) {
      const plot=beds.findIndex(cx=>Math.abs(cx-x)<120)
      if(plot>=0) return {plot}
    }
    let closest=59,index=-1
    for (const [i,[px,py]] of points.entries()) {
      const d=Math.hypot(x-px,y-py)
      if (d<closest) {closest=d;index=i}
    }
    return index>=0?{branch:index}:null
  }
  const origin=(plot,index)=>{
    const [x,y]=plot?[beds[index],589]:points[index]
    return {x:x/W,y:y/H}
  }
  return {draw,hit,origin}
}
