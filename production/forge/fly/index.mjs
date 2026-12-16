// 风翼 · 独立滑翔场景，单位为米与秒。所有状态、绘制和缓存均归该实例。
export function createScene(config) {
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='fly'||!['alpine','dusk','neon','ink'].includes(world)||
     !['flow','snap','weight'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
     !['easy','normal','hard'].includes(difficulty)||!Number.isInteger(seed)||seed<1||seed>9999||
     ![3,5,7].includes(target))throw new TypeError('滑翔配置有误')
  const {sin,cos,PI,abs,min,max,sqrt,floor,hypot}=Math,TAU=PI*2
  const clamp=(x,a,b)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t
  const ease=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt))
  const snow=world==='alpine',sand=world==='dusk',city=world==='neon',ink=world==='ink'
  function random(n){
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
  }
  function noise(i,j=0){
    let k=Math.imul(i+seed,374761393)^Math.imul(j+137,668265263)
    k=Math.imul(k^(k>>>13),1274126177)
    return ((k^(k>>>16))>>>0)/4294967296
  }
  // 响应、松杆阻尼、横移速度、垂直速度、最大侧倾、瞄准宽裕量。
  const [attack,drag,maxX,maxY,tilt,grace]={
    flow:[6.7,10.5,17,12.5,.43,.7],
    snap:[21,20,22,16,.57,0],
    weight:[3.6,2.8,19,14,.68,0]
  }[feel]
  const [cruise,radius,allowance]={easy:[19,6.5,2],normal:[23,5.3,1],hard:[27,4.4,0]}[difficulty]
  const aperture=radius+grace
  function course() {
    const r=random(seed^0x9e3779b9)
    const sign=noise(81)>.5?1:-1,phase=.52+r()*.34
    const gates=[]
    let z=0
    for(let i=0;i<target+allowance;i++){
      const side=i%2?-1:1
      let x,y,span
      if(pattern==='sweep'){
        const a=phase+i*.94
        x=sign*(18*sin(a)+(r()-.5)*2.6)
        y=20+8.1*cos(a*1.21)+r()*2
        span=84+r()*11
      }else if(pattern==='switch'){
        x=sign*side*(11+r()*4.1)
        y=20+side*(5.1+r()*3.8)
        span=88+r()*9
      }else{
        const slow=i%2===0
        x=sign*(floor(i/2)%2?-1:1)*(slow?15-r()*3:4+r()*2)
        y=20+(slow?1:-1)*(4.8+r()*3)
        span=(slow?103:56)+r()*6
      }
      z+=i===0?72+r()*7:span
      gates.push({x,y,z})
    }
    return gates
  }
  const gates=course()
  let s
  function reset(){
    s={x:0,y:19,z:0,vx:0,vy:0,speed:cruise,bank:0,pitch:0,boost:0,
       time:0,score:0,misses:0,index:0,status:'playing',event:'',age:10}
  }
  reset()
  function current(){return gates[min(gates.length-1,s.index)]}
  function step(dt,input={}) {
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    const ax=(input.right?1:0)-(input.left?1:0),ay=(input.up?1:0)-(input.down?1:0)
    const diagonal=ax&&ay?.83:1
    const ox=s.x,oy=s.y,oz=s.z
    s.time+=dt
    s.age+=dt
    s.boost=ease(s.boost,input.action?1:0,input.action?4.4:3.6,dt)
    s.speed=cruise*(1+s.boost*.44)
    s.vx=ease(s.vx,ax*maxX*diagonal,ax?attack:drag,dt)
    s.vy=ease(s.vy,ay*maxY*diagonal,ay?attack:drag,dt)
    s.x=clamp(ox+s.vx*dt,-28,28)
    s.y=clamp(oy+s.vy*dt,6,34)
    if(abs(s.x)>=28)s.vx=0
    if(s.y===6||s.y===34)s.vy=0
    s.bank=ease(s.bank,tilt*s.vx/maxX,6.9,dt)
    s.pitch=ease(s.pitch,s.vy/maxY,6,dt)
    s.z+=s.speed*dt
    const gate=current()
    if(s.z<gate.z)return
    // 计算机身穿越门平面那一瞬的实际位置，按住加速也不能跳检。
    const t=(gate.z-oz)/(s.z-oz)
    const distance=hypot(mix(ox,s.x,t)-gate.x,mix(oy,s.y,t)-gate.y)
    s.event=distance<=aperture?'pass':'miss'
    if(s.event==='pass')s.score++
    else s.misses++
    s.index++
    s.age=0
    if(s.score===target)s.status='won'
    else if(s.misses>allowance)s.status='lost'
  }
  function snapshot(){
    const g=current(),dx=g.x-s.x,dy=g.y-s.y
    const offset=hypot(dx,dy),aligned=offset<=aperture
    const aim=(abs(dx)>aperture*.55?(dx<0?'左':'右'):'')+(abs(dy)>aperture*.55?(dy>0?'上':'下'):'')
    const hint=s.status==='won'?'所有航门已穿过。':s.status==='lost'?'错过航门，重开再试。':
      aligned?'已对准，松开方向键稳住，按住加速。':'向'+aim+'飞，让白点进入金环。'
    const {status,score,misses,x,y,z,vx,vy,speed,boost,bank,pitch,time,event,index}=s
    const pending=status==='playing'
    return {status,score,target,hint,misses,retries:max(0,allowance-misses),x,y,z,vx,vy,
      speed,boost,bank,pitch,time,event,gateIndex:index,gate:pending?{...g,radius:aperture}:null,
      dx:pending?dx:0,dy:pending?dy:0,distance:pending?g.z-z:0,aligned:pending&&aligned}
  }

  // 以下函数只读飞行状态，时间只在 step 中推进。没有外部纹理或系统时钟。
  let c,panorama,cam
  function gradient(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v)
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
    return g
  }
  function rect(color,x,y,w,h){
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  function poly(color,...coords){
    c.beginPath()
    c.moveTo(coords[0],coords[1])
    for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
    c.closePath()
    c.fillStyle=color
    c.fill()
  }
  function line(color,w,...coords){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath()
    c.moveTo(coords[0],coords[1])
    for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
    c.stroke()
  }
  function oval(color,x,y,rx,ry=rx,angle=0){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fill()
  }
  function arc(color,w,x,y,r,a=0,b=TAU){
    c.beginPath();c.arc(x,y,r,a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke()
  }
  function bloom(x,y,w,h,color) {
    c.save();c.translate(x,y);c.scale(w,h)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
    rect(g,-1,-1,2,2)
    c.restore()
  }
  function skyCloud(x,y,width,r){
    const col=sand?'#fff0b6':city?'#e665ac':'#ffffff'
    for(let i=0;i<26;i++){
      const u=(r()-.5)*width
      const k=1-abs(u/width)*1.7
      oval(col+(city?'16':'39'),x+u,y-6*k*r(),5+r()*width*.31,.5+r()*k*10,-.018)
    }
    line(col+'77',1,x-width*.56,y+2,x+width*.48,y)
  }
  function peak(x,base,w,h,r,far){
    // 同一条山脊两侧的皴面分别朝阳与背光。近峰有冰川和断续雪线。
    const summit=base-h
    const ridge=[]
    for(let i=-34;i<=34;i++){
      const t=i/34,k=abs(t),q=min(1,k*6)
      const v=summit+h*(k**.89+q*(sin(i*.49)*.047+sin(i*.23)*.05+(r()-.35)*.085))
      ridge.push([x+t*w,v])
    }
    const baseColor=far?'#91a9cf':'#5379a2'
    const lit=far?'#d4e5ef':'#c3d9ed'
    poly(gradient(0,summit,0,base,baseColor,'#b3cce2'),x-w,base,...ridge.flat(),x+w,base)
    const toe=x-w*.21
    poly(lit,...ridge.slice(0,35).flat(),toe,base,x-w,base)
    // 雪线以外可见岩脊与沟壑，避免下缘漏空。
    for(let i=0;i<68;i++){
      const [a,b]=ridge[i],[u,v]=ridge[i+1]
      const sun=i<34,dx=sun?-w*.23:w*.12
      const f=r()*.49+.17
      const shade=far?'#688fbd50':sun?'#53759a70':'#24426976'
      const ice=sun?'#fff9e9':'#d4e5f7'
      const reach=mix(b,base,f)
      poly(shade,a,b,u,v,a+dx*.3,reach,a+dx*.6,base)
      if(b<base-h*.28){
        const t=a+(sun?-.58:.2)*w*f*.72
        poly(ice,a-.45,b,u+.5,v,t,reach,mix(a,t,.47),mix(b,reach,.42),a+dx*.41,mix(b,reach,.91))
        if(i%4===1)poly(ice,a,b,a+dx*.31,b+h*.14,a+dx*.62,mix(b,base,.72))
      }
    }
    poly('#fffaeb',x,summit,x-w*.046,summit+h*.15,x-w*.11,summit+h*.21,x-w*.189,summit+h*.51,x-w*.11,summit+h*.44,x-w*.023,summit+h*.24)
  }

  function mesa(x,y,w,h,r,base,face){
    const t=y-h,k=w*.6
    poly(base,x-w,y,x-w*.64,y-h*.29,x-k,t+8,x-k*.8,t,x+k*.65,t+4,x+k*.72,t+15,x+k*.94,y-h*.66,x+w*.65,y-h*.29,x+w,y)
    poly(face,x-w,y,x-w*.64,y-h*.29,x-k,t+8,x-k*.8,t,x+k*.09,t+2,x-k*.01,y-h*.45,x-w*.22,y)
    for(let i=0;i<17;i++){
      const u=(r()*1.44-.77)*k
      rect(i%2?'#ffe3a333':'#65173525',x+u,t+6+r()*5,1+r()*6,h*(.18+r()*.46))
    }
    for(let i=0;i<4;i++){
      const v=t+h*(.36+i*.12)
      poly('#580c371f',x-k,v,x+k*.8,v-3,x+k*.8,v,x-k,v+4)
    }
    line('#ffdc975e',2,x-k*.8,t,x+k*.65,t+4)
  }
  function karst(x,base,w,h,r,shade){
    const top=base-h,points=[x-w,base]
    for(let i=-24;i<=24;i++){
      const f=i/24
      points.push(x+f*w,top+h*(abs(f)**2.6)+sin(i*.65)*5+r()*4)
    }
    poly(gradient(0,top,0,base,shade,shade+'b6','#ffffff00'),...points)
    for(let i=2;i<points.length-3;i+=2){
      const u=points[i],v=points[i+1],len=(base-v)*(.06+r()*.8)
      const off=len*(r()*.19-.3)
      poly(i%6===0?'#fffdf179':'#0d232739',u,v,u+2+r()*3,v+3,u+off+len*.05,v+len*.6,u+off,v+len,u+off*.6,v+len*.56)
      if(r()<.33)oval(shade,u,v+3,r()*5+1,r()*2+.6)
    }
  }
  function pagoda(x,y,k,shade){
    c.save();c.translate(x,y);c.scale(k,k)
    rect(shade,-4,-29,8,30)
    for(let i=0;i<3;i++){
      const w=14-i*2,v=-8-i*9
      rect(shade,-w*.58,v,w*1.16,8)
      for(let j=-1;j<=1;j++)rect(i===1?'#b64c31':'#eace92',j*4-1,v+2,2,4)
      poly(shade,-w,v-3,-w*.48,v-4,0,v-9,w*.55,v-4,w,v-3,w*.64,v,-w*.64,v)
    }
    line(shade,1.7,0,-34,0,-41)
    c.restore()
  }
  function skyline(r){
    for(let layer=0;layer<3;layer++){
      let x=-216
      while(x<1170){
        const w=11+r()*39,y=213-(17+r()**2*96+32*abs(cos(x*.009)))*(1-layer*.16)
        const bg=['#86539d','#543882','#332966'][layer]
        rect(bg,x,y,w,235-y)
        if(r()<.67){rect(bg,x+4,y-8,w*.5,8);line(bg,1,x+9,y,x+9,y-r()*34)}
        rect('#ef8bcd66',x,y,w,1.5)
        for(let i=0;i<15;i++){
          const a=x+2+r()*(w-5),b=y+r()*(210-y)
          rect(i%3?'#81ffff7f':'#fca3e698',a,b,1+r()*2,1)
        }
        x+=w+1
      }
    }
    for(const [x,y,k] of [[149,37,.9],[702,26,1],[833,69,.68],[306,101,.42]]){
      line('#2a284f',2,x,y-28,x,y+45)
      oval('#ff5e97',x,y-29,2)
      poly('#28275b',x-37*k,235,x-19*k,y+34,x-14*k,y+21,x-12*k,y,x,y-7,x+14*k,y+24,x+27*k,235)
      poly('#854eb8',x-37*k,235,x-14*k,y+21,x,y-7,x-2,235)
      for(let i=0;i<3;i++){
        oval('#272153',x,y+29+12*i,k*(34-i*5),7)
        oval(i%2?'#f377bc':'#89f5fc',x,y+25+12*i,k*(33-i*5),3)
      }
      line('#7febff',2,x+6,y+65,x+12,182)
      line('#ffa6c1',1,x-15,y+64,x-19,208)
    }
  }
  function paintSky(){
    const r=random(seed*11+97)
    const colors=snow?['#1c558f','#56b4df','#d9f6fd','#ffe7c3']:sand?
      ['#713b72','#c55464','#ff9d56','#ffe698']:city?
      ['#101031','#29206b','#854dab','#fc8aaa']:['#d4d9d2','#eceae0','#fffbef','#faf7ed']
    rect(gradient(0,-90,0,219,...colors),-220,-160,1400,820)
    if(city)for(let i=0;i<510;i++)oval('#c8eaffbc',r()*1400-220,r()*233-80,r()*.95)
    const sunX=ink?278:city?359:sand?634:293
    const sunY=ink?85:city?105:sand?107:73
    const rad=ink?34:city?69:sand?64:32
    if(!ink)bloom(sunX,sunY,rad*3.8,rad*3.8,city?'#ff4aa7b7':'#fff0aee0')
    oval(ink?'#c23929':city?gradient(0,42,0,163,'#ffe8a4','#ff5681'):'#fff9d5',sunX,sunY,rad)
    if(city) {
      c.save();c.clip()
      for(let i=0;i<8;i++)rect('#63227f',sunX-rad,sunY-14+i*11,rad*2,1+i*.59)
      c.restore()
      arc('#fa6eac65',1,sunX,sunY,rad+9)
    }else if(!ink){
      arc('#fff3c471',.9,sunX,sunY,rad*1.38)
      bloom(sunX,sunY,188,4,'#fffbea90')
    }
    if(!ink)for(let i=0;i<14;i++)skyCloud(r()*1300-175,r()*132+14,r()*156+39,r)
    if(snow){
      for(let i=0;i<11;i++)peak(-193+i*136,253,146+r()*35,124+r()*47,r,true)
      peak(88,261,229,222,r,false)
      peak(283,262,174,140,r,false)
      peak(898,252,210,163,r,false)
      peak(681,271,249,244,r,false)
      for(let i=0;i<11;i++)skyCloud(r()*1200-104,r()*43+146,r()*235+77,r)
      for(let i=0;i<2;i++)line('#fffef3b5',.95,-12,27+8*i,121,54+i*8,270,77+6*i)
    }else if(sand){
      for(let n=0;n<2;n++)for(let i=0;i<14;i++) {
        const u=i*97-125+r()*32
        mesa(u,242,42+r()*81,42+r()*72,r,n?'#bf5251':'#da6861',n?'#ec8058':'#f99264')
      }
      mesa(119,236,154,181,r,'#893244','#d35843')
      mesa(283,239,52,129,r,'#aa4144','#fc9961')
      mesa(858,241,134,154,r,'#9d3842','#e97150')
      for(let i=0;i<28;i++){
        const y=134+r()*82,x=r()*1320-170
        bloom(x,y,138,7,'#ffd68850')
      }
    }else if(city)skyline(r)
    else {
      for(let n=0;n<2;n++)for(let i=0;i<13;i++)
        karst(i*108-164,245,90+r()*34,45+r()*(n?124:157),r,n?'#88918d':'#b3bdb7')
      karst(93,265,143,222,r,'#425552')
      karst(746,269,161,234,r,'#37494a')
      karst(892,265,129,185,r,'#485a58')
      for(let i=0;i<27;i++)bloom(r()*1310-160,r()*89+132,128+r()*129,9+r()*21,'#fffdf2c3')
      karst(613,231,64,72,r,'#526461')
      pagoda(616,164,.89,'#2d3a3a')
      for(let i=0;i<8;i++){
        const x=351+i*15,y=93-i*5+r()*8
        poly('#293836',x-7,y-2,x,y,x+6,y-5,x,y+2)
      }
      for(let i=0;i<31000;i++)rect(i%2?'#fffff221':'#2f382815',r()*1300-170,r()*412-90,r()*1.9+.35,.72)
    }
    const haze=snow?'#e6f8fc':sand?'#ffd990':city?'#de65b6':'#fffbed'
    rect(gradient(0,109,0,230,haze+'00',haze+'24',haze+'ed'),-203,106,1367,203)
  }
  function sky(){
    const offsetX=-s.x*1.15-15*sin(s.z*.004)
    const offsetY=cam.h-205-(s.y-19)*.42
    if(!panorama){
      const layer=typeof OffscreenCanvas==='function'?new OffscreenCanvas(1400,820):c.canvas?.ownerDocument?.createElement('canvas')
      if(layer){
        layer.width=1400;layer.height=820
        const out=c
        c=layer.getContext('2d')
        c.translate(220,160);paintSky()
        c=out
        panorama=typeof layer.transferToImageBitmap==='function'?layer.transferToImageBitmap():layer
      }
    }
    if(panorama)c.drawImage(panorama,-220+offsetX,-160+offsetY)
    else {c.save();c.translate(offsetX,offsetY);paintSky();c.restore()}
  }


  function point(x,y,z){
    const k=cam.f/max(1,z-cam.z)
    return [480+(x-cam.x)*k,cam.h+(cam.y-y)*k]
  }
  function face(col,...points){
    c.beginPath()
    c.moveTo(...points[0])
    for(let i=1;i<points.length;i++)c.lineTo(...points[i])
    c.closePath()
    c.fillStyle=col
    c.fill()
    c.strokeStyle=col
    c.lineWidth=.63
    c.stroke()
  }
  const hues=snow?['#479eb4','#7fc7d4','#d6ebef','#f7f5ea','#a4c0d5','#6787a3','#4e6982']:
    sand?['#f9a552','#f8a65a','#f9b466','#ffc06f','#ed864a','#b74940','#803544']:
    ink?['#c6d2ce','#ced8d3','#deded3','#adbcb4','#829993','#657e77','#445351']:
    ['#242549','#2f275a','#3f337a','#222249','#1c2143','#171834','#171934']
  const spacing=18
  // 每条断面共用顶点，远近通过同一台透视相机。沟谷高度始终给航门留出净空。
  function transect(i){
    const z=i*spacing,b=sin(z*.021+seed*.00081)
    const center=city?0:ink?b*4:sand?sin(z*.035)*7:sin(z*.037)*4+b*8
    const width=city?11:sand?13+b*5:ink?23+b*3:9+b*2.6
    const row=[point(center,sand?1.3:0,z)]
    for(const d of [-1,1]){
      const r=noise(i,d*19),wave=cos(z*.053+seed*.002+d)
      const xs=[width*.46,width,width+2,32+wave*3,44+r*8,64+r*6,144]
      const ys=city?[0,0,.32,.32,.3,0,0]:
        sand?[1.55+wave*.44,1.8+r*.87,2+wave*.71,2.9+wave*1.7,5+5*r,7+7*wave,17+4*wave]:
        ink?[0,0,.42,1+r*.5,2+r*4,6+r*9,22+wave*9]:
        [0,0,1.3+r*1.4,2.1+r*2.2,6+r*9,13+wave*9,26+r*12]
      for(let j=0;j<7;j++){
        const a=point(center*(j<3?1:.36)+xs[j]*d,ys[j],z)
        if(d<0)row.unshift(a)
        else row.push(a)
      }
    }
    return row
  }
  function strip(i,near,far){
    for(let j=0;j<14;j++){
      const k=j<7?6-j:j-7
      const a=near[j],b=near[j+1],u=far[j],v=far[j+1]
      if((a[0]<-100&&v[0]<-100&&b[0]<-100)||(a[0]>1060&&u[0]>1060))continue
      const h=hues[k]
      face(h,a,b,v,u)
      if(city){
        if(k===1||k===3){
          line(k===1?'#43cdec':'#fb4aaf',1.5,...(j<7?a:b),...(j<7?u:v))
          line('#be8bff61',.8,...a,...b)
        }
        if(i%2===0)line('#a782ff75',1.1,...a,...b)
        if(k===0)line('#6281e0',1,...b,...v)
        continue
      }
      if(k>1){
        const aa=noise(i,j+12)
        const tone=sand?(aa<.38?'#65113248':'#ffeaaa2b'):(aa<.46?'#0c324e22':'#ffffff4b')
        poly(tone,...a,...v,...(aa<.53?b:u))
      }
      if(k<2){
        // 波光、风纹和沙脊沿透视逐渐展开。
        for(let m=0;m<(sand?5:10);m++){
          const t=noise(173*i+j,m)
          const q=noise(261*i+j,m+15)
          const x=mix(mix(a[0],b[0],q),mix(u[0],v[0],q),t)
          const y=mix(mix(a[1],b[1],q),mix(u[1],v[1],q),t)
          const l=max(1,(y-cam.h)*(.025+.15*q))
          if(y<630)poly(sand?'#ffe3946e':m%4===0?'#fffcefba':'#fffef64f',x-l,y,x+l,y-.4,x,y+l*.06)
        }
      }
    }
  }
  function evergreen(x,y,h,k){
    if(x<-125||x>1085||y-h>650)return
    c.save();c.translate(x,y);c.scale(h/100,h/100)
    const deep=ink?'#1a302f':'#174458',light=ink?'#374944':'#3d7185'
    if(ink){
      const sway=k*31
      poly(deep,-4,0,2,-22,-1,-43,sway*.73,-74,sway,-103,sway*.79,-73,5,-44,7,-23,4,0)
      for(let i=0;i<9;i++){
        const d=i%2?-1:1,t=1-i*.078,u=sway*t*t,v=-100*t
        const a=u+d*(13+i*2.2),b=v-6
        line(deep,1.2,u,v+6,mix(u,a,.43),v+5,a,b)
        for(let m=-1;m<=1;m++)oval(m===1?light:deep,a+m*7,b+abs(m)*2,8,3.65,m*.24)
      }
    }else{
      rect('#1b3a49',-3,-34,6,34)
      for(let i=0;i<5;i++){
        const n=i*16-104,w=10+i*3
        poly(deep,0,n,-w,n+29,-w*.37,n+27,-6,n+33,w,n+29)
        poly(light,0,n,-w,n+29,-3,n+23,0,n+28)
        poly('#f1f9f6',0,n,-w*.8,n+20,-w*.28,n+16,-w*.3,n+20,w*.29,n+14,w*.55,n+18)
      }
    }
    c.restore()
  }
  const sprites=new Map()
  // 同一棵树不必每帧重新细分。缓存只在实例内存活，纯绘制环境不依赖 DOM。
  function stamp(id,width,height,paint,x,y,w,h){
    let bitmap=sprites.get(id)
    if(!bitmap){
      const tile=typeof OffscreenCanvas==='function'?new OffscreenCanvas(width,height):c.canvas?.ownerDocument?.createElement('canvas')
      if(tile){
        tile.width=width;tile.height=height
        const screen=c
        c=tile.getContext('2d')
        c.lineJoin='round';c.lineCap='round'
        paint()
        c=screen
        bitmap=typeof tile.transferToImageBitmap==='function'?tile.transferToImageBitmap():tile
        sprites.set(id,bitmap)
      }
    }
    if(bitmap)c.drawImage(bitmap,x,y,w,h)
    else{
      c.save();c.translate(x,y);c.scale(w/width,h/height)
      paint();c.restore()
    }
  }
  function tree(x,y,h,k){
    if(x+h< -100||x-h>1060||y-h*1.4>638||h<1.6)return
    const id=Math.round(k*3)
    stamp('tree'+id,148,142,()=>{
      oval(ink?'#30423845':'#335d8529',78,126,34,5,.13)
      evergreen(74,125,100,id/3)
    },x-h*.74,y-h*1.25,h*1.48,h*1.42)
  }
  function pillar(x,y,h,w,k) {
    if(x+w<-135||x-w>1095)return
    if(ink){
      const id=floor(k*61)%6
      stamp('rock'+id,192,254,()=>{
        const r=random(id*737)
        karst(96,246,93,161,r,'#253b36')
        karst(68,237,60,116,r,'#50605c')
        if(id===4)pagoda(99,86,1.66,'#283833')
        else evergreen(100,83,41+12*r(),r()-.5)
        for(let j=0;j<14;j++)evergreen(37+117*r(),211+r()*26,8+r()*22,r()-.5)
        bloom(94,238,95,13,'#d2dcd2c2')
      },x-w,y-1.47*h,2*w,1.52*h)
      return
    }
    if(sand){
      poly('#85353b',x-w,y,x-w*.6,y-h*.28,x-w*.5,y-h*.95,x-w*.25,y-h,x+w*.36,y-h*.97,x+w*.53,y-h*.29,x+w,y)
      poly('#dd6641',x-w,y,x-w*.6,y-h*.28,x-w*.5,y-h*.95,x-w*.25,y-h,x-w*.03,y-h*.94,x-w*.18,y-h*.29,x-w*.14,y)
      poly('#feaf60',x-w*.5,y-h*.95,x-w*.25,y-h,x+w*.36,y-h*.97,x+w*.31,y-h*.93)
      for(let i=0;i<4;i++)line('#62203e66',max(1,w*.04),x-w*.51,y-h*(.87-i*.14),x+w*.39,y-h*(.83-i*.14))
    }else{
      const light='#e3edf1',mid='#607e9e',dark='#375570'
      const t=x+w*(k-.56)
      poly(mid,x-w,y,t-w*.17,y-h*.88,t,y-h,x+w*.42,y-h*.74,x+w,y)
      poly(dark,t,y-h,x+w*.42,y-h*.74,x+w,y,x-w*.2,y)
      poly(light,x-w,y,t-w*.17,y-h*.88,t,y-h,x-w*.36,y-h*.14)
      poly('#fdfaf3',t-w*.17,y-h*.88,t,y-h,x+w*.42,y-h*.74,x+w*.21,y-h*.77,t+w*.14,y-h*.5,t-w*.08,y-h*.81,t-w*.28,y-h*.69)
    }
  }
  function tower(i,d,z) {
    const r=noise(i,d*7)
    const x=d*(33+noise(i,14*d)*14),u=x+d*(9+10*r)
    const h=9+noise(i,29*d)**2*37
    const a=point(x,0,z),b=point(u,0,z),e=point(x,0,z+14)
    if(d===1&&e[0]>1060||d===-1&&e[0]<-100)return
    const A=point(x,h,z),B=point(u,h,z),E=point(x,h,z+14),F=point(u,h,z+14)
    const neon=r>.5?'#54e4ff':'#fc55ab'
    face('#171636',a,b,B,A)
    face('#35306c',a,A,E,e)
    if(cam.y>h)face('#57448a',A,B,F,E)
    line(neon,1.7,...E,...A,...B)
    line(neon+'b0',1.5,...a,...A)
    const count=floor(min(16,h*.54))
    for(let j=1;j<count;j++){
      const t=j/count
      const left=mix(A[1],a[1],t),right=mix(E[1],e[1],t)
      if(j%4!==0)line(j%3?'#ac89ffe0':neon,1.4,A[0],left,E[0],right)
      if(noise(i,j)<.4)continue
      for(let q=0;q<4;q++){
        if(noise(j,i+q)<.48)continue
        rect(q%2?neon:'#ffd695',mix(A[0],B[0],.1+q*.22),left,(B[0]-A[0])*.11,1.8)
      }
    }
    if(r>.62){
      const v=point(x+2*d,h+7,z+3)
      line('#100f30',1.8,...point(x+2*d,h,z+3),...v)
      bloom(...v,9,9,'#ff5385de')
      oval('#ffbcbd',...v,1.7)
    }
    if(i%3===0){
      const top=point(x,h*.9,z+1),end=point(x,h*.63,z+1)
      line('#501349',8,...top,...end)
      line(neon,4,...top,...end)
    }
  }
  function banks(i){
    const z=i*spacing
    if(z-cam.z<6)return
    const k=cam.f/(z-cam.z)
    for(const d of [-1,1]){
      if(city){tower(i,d,z);continue}
      const r=noise(i,42*d)
      const x=d*(43+noise(i,d*5)*16)
      if(r>(sand?.52:ink?.71:.69)){
        const [a,b]=point(x,3,z)
        const height=noise(i,31*d)
        pillar(a,b,k*(sand?5+height*19:ink?11+height*18:3+height*10),k*(sand?4+r*6:9+height*5),r)
      }
      if(sand)continue
      const n=ink?2:5
      for(let j=0;j<n;j++) {
        const x=d*((ink?25:20)+noise(i*13+j,5*d)*16)
        const [a,b]=point(x,1.25,z+j*2)
        const u=noise(j*47+i,11*d)
        tree(a,b,k*(ink?1.9+u*4.9:1.4+u*5),u*d)
      }
    }
  }
  function terrain(){
    const fog=snow?'#ceeef6':city?'#994dbe':sand?'#ffac65':'#f2f1e7'
    rect(gradient(0,cam.h-27,0,cam.h+50,fog+'00',fog,hues[0]),-150,cam.h-27,1260,530)
    const base=floor(cam.z/spacing)
    let far=transect(base+22)
    for(let i=base+21;i>=base;i--){
      const near=transect(i)
      c.globalAlpha=clamp(1-(i*spacing-cam.z-128)/281,.05,1)
      strip(i,near,far)
      far=near
    }
    c.globalAlpha=1
    rect(gradient(0,cam.h-90,0,cam.h+90,fog+'00',fog+'57',fog+'e1',fog+'63',fog+'00'),-125,cam.h-90,1210,180)
    for(let i=base+17;i>=base;i--){
      c.globalAlpha=clamp((335-(i*spacing-cam.z))/218,.06,1)
      banks(i)
    }
    c.globalAlpha=1
  }


  function vapour(){
    // 云层在三维空间中固定，经过机侧时云丝向外掠过。
    const base=floor(cam.z/42)
    const color=ink?'#fffdf3':sand?'#ffe0ad':city?'#eb86ff':'#ffffff'
    for(let i=base+5;i>=base;i--){
      const d=i%2?-1:1,u=noise(i,19),z=i*42+15
      const dist=z-cam.z
      if(dist<2)continue
      const k=cam.f/dist
      const [x,y]=point((11+u*18)*d,14+noise(i,40)*18,z)
      c.globalAlpha=clamp((dist-2)*.13,0,1)*clamp((240-dist)*.014,0,1)*(city?.34:1)
      if(x<1200+12*k&&x>-240-12*k){
        bloom(x,y,k*17,k*3.1,color+'91')
        for(let n=0;n<7;n++){
          const off=(noise(i,n)-.5)*24
          const h=noise(n,i)*3
          bloom(x+off*k,y-k*h*.54,k*(5+h),k*(.4+h*.66),color+'62')
        }
        poly(color+'4e',x-k*13,y,x+5*k,y-k*.22,x+20*k,y,x,y+.27*k)
      }
    }
    c.globalAlpha=1
    for(let j=0;j<74;j++){
      const z=((j*31.83+seed*.09-s.z)%96+96)%96
      const u=noise(j,26)-.5,v=noise(j,8)-.5
      const scale=cam.f/(z+1)
      const x=480+(u*46-s.x*.17)*scale,y=262+(v*27-(s.y-19)*.2)*scale
      if(x<-65||x>1025||y<-50||y>590)continue
      const t=(1-z/96)**2
      if(s.boost>.02||city||j%4===0){
        const len=(.002+s.boost*.095)*t
        line(city?(j%2?'#78e9ffba':'#ffc2e7ad'):color+'9e',.45+t*1.24,x,y,x+(x-480)*len,y+(y-240)*len)
      }else oval(ink?'#233e4536':color+'b8',x,y,.42+t*1.6)
    }
  }
  function slipstream(){
    // 近云从机翼外围掠过。城市场景以两侧匀速驶过的灯带示踪。
    const base=floor(cam.z/53)
    for(let i=base+3;i>=base;i--){
      const z=i*53+17,depth=z-cam.z
      if(depth<4)continue
      const k=cam.f/depth
      const d=i%2?-1:1
      if(!city) {
        const [x,y]=point(d*(22+noise(i,18)*9)+sin(s.time*.23)*1.4,10+noise(i,73)*10,z)
        const w=k*29,h=k*(sand?4.4:8)
        if(x+w>=-60&&x-w<=1020&&y-h<620){
          c.globalAlpha=clamp((200-depth)/118,0,1)*clamp((depth-4)*.098,0,1)*(ink?.64:sand?.54:.81)
          stamp('cloud'+(abs(i)%3),420,144,()=>{
            const r=random(301+abs(i)%3)
            const color=sand?'#ffdb8b':ink?'#fffdf1':'#f5feff'
            bloom(221,85,204,37,color+'c5')
            for(let j=0;j<18;j++){
              const u=r()*286+63,q=r()
              bloom(u,82-q*25,42+q*20,20+r()*24,color+'7f')
            }
            for(let j=0;j<17;j++){
              const u=r()*200+32,v=r()*58+59
              poly(color+'28',u,v,u+114,v-r()*3,u+142,v+1)
            }
          },x-w*.5,y-h*.5,w,h)
          c.globalAlpha=1
        }
      } else {
        // 高架灯轨沿街谷纵深延伸，横向荧光标带随飞行速度掠过。
        for(const side of [-1,1]){
          const a=point(18*side,.15,z),b=point(26*side,.15,z),u=point(24*side,.15,z+4)
          if(a[1]>628)continue
          const light=side>0?'#4ffeef':'#ff65ba'
          line(light,max(1,k*.19),...a,...u,...b)
          bloom(...u,4*k,k*.65,light+'80')
        }
      }
    }
    // 气流线只在两侧出现，不盖住航门和瞄点。
    for(let i=0;i<6;i++){
      const d=i%2?-1:1
      const phase=(s.z*.0071+i*.37)%1
      const y=269+(i%3)*42-32*sin(phase*TAU)
      const x=480+d*(197+phase*197)
      c.globalAlpha=(.18+.63*s.boost)*sin(phase*PI)
      c.lineWidth=.75+phase*1.5
      c.strokeStyle=city?'#9efaff':ink?'#fffdee':'#ffffff'
      c.beginPath();c.moveTo(x,y)
      c.quadraticCurveTo(x+d*49,y+15,x+d*158,y+108)
      c.stroke()
    }
    c.globalAlpha=1
  }
  function ring(g,index,active,fade=1) {
    const z=g.z-cam.z
    if(z<4)return
    const [x,y]=point(g.x,g.y,g.z)
    const r=cam.f*aperture/z
    const inside=hypot(g.x-s.x,g.y-s.y)<=aperture
    c.save()
    if(!active){
      c.globalAlpha=fade
      arc('#123244',max(2,r*.23),x,y,r)
      arc(city?'#7fe3ff':'#fffde4',max(1,r*.12),x,y,r)
      c.restore()
      return
    }
    const hot=inside?'#51ffda':'#ffbc30',edge=inside?'#06716a':'#cb4921',width=clamp(r*.142,4,15)
    const core=inside?'#d7fff5':'#fff7bc'
    const depth=point(g.x,g.y,g.z+1.5)
    arc('#172531',width+3,...depth,r*z/(z+1.5))
    arc('#182a38',width+3.5,x,y,r)
    arc(edge,width,x,y,r)
    arc(hot,width*.66,x,y,r)
    arc(core,width*.27,x,y,r-width*.13)
    arc(hot+'82',1.6,x,y,r-width*.74)
    const wash=c.createRadialGradient(x,y,r*.55,x,y,r*1.39)
    wash.addColorStop(0,hot+'00');wash.addColorStop(.58,hot+'70');wash.addColorStop(1,hot+'00')
    oval(wash,x,y,r*1.42)
    c.translate(x,y)
    for(let i=0;i<4;i++){
      c.rotate(PI*.5)
      const k=width*.9
      poly('#142832',r-k,-k,r+1.15*k,-1.9*k,r+1.76*k,0,r+1.15*k,1.9*k,r-k,k)
      poly(core,r-k*1.65,0,r+k*.8,-k*.81,r+k*.8,k*.81)
      line(hot,1.5,r+1.07*k,-k*.72,r+1.45*k,0,r+1.07*k,k*.72)
      arc(core,1.35,0,0,r+width*1.32,.32,1.26)
      const spin=s.time*.69+index*.57
      arc(hot,width*.4,0,0,r+width*.95,spin,spin+.36)
    }
    c.restore()
  }
  function sight(g) {
    const [x,y]=point(g.x,g.y,g.z),[a,b]=point(s.x,s.y,g.z)
    const [sx,sy]=point(s.x,s.y,s.z)
    const ok=hypot(g.x-s.x,g.y-s.y)<=aperture
    const color=ok?'#66ffe3':'#fff8c9'
    // 虚线是当前平飞投影，白点与机身中心使用同一条纵轴，不预判玩家操作。
    const n=clamp(floor(hypot(sx-a,sy-b)/13),0,11)
    for(let j=1;j<n-1;j++){
      const t=j/n
      oval('#17253694',mix(a,sx,t),mix(b,sy,t),2)
      oval('#fffcefdb',mix(a,sx,t),mix(b,sy,t),1.18)
    }
    if(!ok){
      const angle=Math.atan2(y-b,x-a)
      c.save();c.translate(a,b);c.rotate(angle)
      poly('#192d39',24,0,10,-7,13,0,10,7)
      poly('#fff7d3',21,0,12,-5,15,0,12,5)
      c.restore()
      const X=clamp(x,57,903),Y=clamp(y,81,459)
      if(abs(x-X)>20||abs(y-Y)>20){
        c.save();c.translate(X,Y);c.rotate(angle)
        poly('#19202c',13,0,-9,-14,-5,0,-9,14)
        poly('#ffc544',9,0,-6,-10,-2,0,-6,10)
        c.restore()
      }
    }
    arc('#162637',3.7,a,b,7.3)
    arc(color,1.8,a,b,7.3)
    oval('#152837',a,b,4.9)
    oval('#ffffff',a,b,3.3)
  }
  function glider(){
    // 顶点在机身局部空间里绕纵轴和横轴旋转。翼梢与翼根的挠度不同。
    const ca=cos(s.bank),sa=sin(s.bank)
    const pitch=.143+s.pitch*.175-.063*s.boost
    const cp=cos(pitch),sp=sin(pitch)
    const wave=sin(s.time*2.4)*.065
    function at(x,y,z) {
      const a=x*ca+y*sa,b=y*ca-x*sa
      return point(s.x+a+z*s.vx*.007,s.y+b*cp+z*sp+wave,s.z+z*cp-b*sp)
    }
    function panel(color,...vertices){
      face(color,...vertices.map(v=>at(...v)))
    }
    const steel=ink?'#32454a':city?'#191638':'#203854'
    const under=city?'#56639e':'#6688a1'
    const top=city?'#ccd9ff':sand?'#fff5ce':'#f5fbfa'
    const stripe=city?'#fe4ba0':ink?'#c23823':'#f34821'
    const light=city?'#77fff3':ink?'#ffd499':'#91faff'
    const [cx,cy]=at(0,0,0)
    bloom(cx,cy+14,119,46,'#102c4f2e')
    for(const d of [-1,1]){
      const bend=.26+sin(s.time*3.7+d*.12)*.078+.36*s.boost+.18*abs(s.bank)
      const wing=[d*3.57,bend,-1.14],tip=[d*3.85,bend+.52,-1.65]
      const [a,b]=at(...wing)
      // 两条低压凝迹，滚转时随翼尖改变高度。
      for(let j=0;j<2;j++){
        const x=a+j*d*6
        c.strokeStyle=gradient(0,b,0,b+189,light+'ec','#ffffff61','#ffffff00')
        c.lineWidth=(j?1:2)+s.boost*3
        c.beginPath();c.moveTo(x,b)
        c.bezierCurveTo(x+d*6,b+30,x+d*41-s.bank*94,b+72,x+d*99-s.bank*275,b+211)
        c.stroke()
      }
      const root=[.18*d,.03,1.71],aft=[.24*d,-.09,-1.45],joint=[d*1.38,.19,.16]
      const seam=[d*1.71,.13,-1.17],end=[d*2.83,bend*.74,-1.04]
      panel(steel,root,[d*1.28,.23,.63],wing,tip,[d*3.55,bend-.14,-1.96],end,[1.71*d,-.12,-1.66],aft)
      panel(d<0?top:'#c6dce8',root,[d*1.28,.25,.63],wing,joint)
      panel(d<0?'#bddbe3':under,root,joint,seam,aft)
      panel(top,joint,wing,end,seam)
      panel(stripe,[d*2.42,bend*.85,-.23],[d*2.85,bend*.93,-.57],[d*2.65,bend*.65,-1.09],[d*2.14,bend*.51,-1.11])
      panel(stripe,wing,tip,[d*3.55,bend,-1.75],[d*3.12,bend*.85,-1.26])
      panel(under,wing,[d*3.12,bend*.85,-1.26],end)
      line(steel,1.1,...at(...root),...at(d*1.28,.25,.63),...at(...wing),...at(...tip))
      line('#fff9c6',1.55,...at(.52*d,.1,1.25),...at(d*1.28,.25,.63),...at(3.28*d,bend,-.93))
      line(light,1.8,...at(1.86*d,.02,-1.35),...at(2.71*d,bend*.6,-1.12))
      const [u,v]=at(...tip)
      bloom(u,v,17,11,light+'ae')
      oval('#fffef3',u,v,2.8)
      panel(steel,[.44*d,.03,.48],[.94*d,.15,.22],[1.26*d,.14,-1.54],[.42*d,-.17,-1.82])
      panel(stripe,[.49*d,.13,.57],[.87*d,.23,.14],[1.12*d,.21,-1.23],[.52*d,.03,-1.48])
      panel(top,[.72*d,.27,-.32],[1.02*d,.9,-1.38],[1.1*d,.17,-1.52])
      const [p,q]=at(.844*d,.05,-1.58)
      oval(steel,p,q,10.4,5.3,s.bank)
      oval(light,p,q,7.2,2.4,s.bank)
      bloom(p,q,13+24*s.boost,8+13*s.boost,light+'cc')
      if(s.boost>.04){
        const plume=gradient(0,q,0,q+156,light+'ee',light+'59',light+'00')
        poly(plume,p-6,q,p+6,q,p+26*d-s.bank*90,q+159*s.boost)
      }
    }
    const nose=[0,.12,3.4],tail=[0,-.2,-2.28],ridge=[0,.52,.17]
    for(const d of [-1,1]){
      const cheek=[.46*d,.08,.6],side=[d*.38,.02,-1.56]
      panel(steel,nose,cheek,side,tail)
      panel(d<0?top:'#d1e0e9',nose,cheek,ridge)
      panel(d<0?'#ecdfcf':under,cheek,side,tail,ridge)
      panel(stripe,[0,.41,-.41],[.34*d,.12,-1.48],[0,.02,-2.27])
    }
    panel('#173047',[0,.36,1.57],[-.32,.49,.28],[0,.49,-.76],[.32,.49,.28])
    panel('#48b2c5',[0,.36,1.57],[-.24,.52,.28],[0,.6,-.42],[.24,.52,.28])
    line('#fffae1',1.4,...at(0,.38,1.54),...at(-.19,.52,.32),...at(0,.59,-.39))
    panel(steel,[0,.33,-.77],[-.17,.08,-1.97],[0,.01,-2.36],[.17,.08,-1.97])
    line('#ffca68',2,...at(0,.41,-.88),...at(0,.1,-2.06))
  }


  function feedback(){
    if(s.age>=.66)return
    const life=1-s.age/.66,ok=s.event==='pass'
    const [x,y]=point(s.x,s.y,s.z)
    c.save()
    c.globalAlpha=life*life
    if(ok){
      bloom(x,y,410,210,'#91fff574')
      for(let i=0;i<36;i++){
        const a=i*2.399,k=85+sqrt(1-life)*(86+noise(i,38)*318)
        const u=cos(a),v=sin(a)
        line(i%2?'#f9ffea':'#6efff6',1.4+noise(i)*3,x+u*k,y+v*k,x+u*(k+21),y+v*(k+21))
      }
    }else{
      rect(gradient(0,0,0,120,'#ff563898','#ca261900'),-100,-85,1180,215)
      rect(gradient(0,540,0,415,'#ff563898','#ca261900'),-100,412,1180,250)
      for(const d of [-1,1])line('#ff7543',5,x+d*74,y-9,x+d*61,y+6,x+d*74,y+21)
    }
    c.restore()
  }
  function draw(ctx) {
    c=ctx
    cam={x:s.x*.72-s.vx*.083,y:19+(s.y-19)*.84+4.18-s.vy*.059,z:s.z-15,
      f:507-s.boost*41,h:212+s.pitch*20}
    c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineJoin='round'
      c.lineCap='round'
      c.globalAlpha=1
      c.translate(480,270);c.rotate(-s.bank*.213);c.translate(-480,-270)
      sky()
      terrain()
      vapour()
      slipstream()
      for(let i=min(gates.length-1,s.index+1);i>s.index;i--){
        if(s.score+i-s.index>=target)continue
        ring(gates[i],i,false,.29)
      }
      if(s.status==='playing')ring(current(),s.index,true)
      glider()
      if(s.status==='playing')sight(current())
      feedback()
      const shade=c.createRadialGradient(480,251,173,480,251,606)
      shade.addColorStop(0,'#0c122400')
      shade.addColorStop(1,ink?'#2a322329':'#10132f52')
      rect(shade,-112,-110,1184,760)
    }finally{
      c.restore()
      c=null
    }
  }
  return {step,draw,snapshot,reset}
}
