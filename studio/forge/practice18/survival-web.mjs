
// 逐光 • 坐标原点在左上，移动与碰撞以脚下圆心为准。无外部资源。
export function createScene(config) {
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='survive'||!['alpine','dusk','neon','ink'].includes(world)||
    !['flow','snap','weight'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('生存配置有误')
  const {PI,sin,cos,exp,abs,min,max,hypot,floor,atan2}=Math,tau=PI*2
  const clamp=(n,a,b)=>max(a,min(b,n)),mix=(a,b,k)=>a+(b-a)*k
  const near=(a,b)=>hypot(a.x-b.x,a.y-b.y)
  const snow=world==='alpine',sand=world==='dusk',city=world==='neon',ink=world==='ink'
  const [pace,response,brake,burst,windowTime,delay,reach]={
    flow:[166,9,13,595,.32,1.62,42],
    snap:[187,30,31,680,.26,1.42,35],
    weight:[177,4.8,4.1,790,.30,1.76,38]
  }[feel]
  const [hearts,pursuit,population,warning]={
    easy:[4,56,3,.88],normal:[3,75,4,.72],hard:[2,93,5,.58]
  }[difficulty]
  function random(salt){
    let n=Math.imul(seed,0x85ebca6b)^salt
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
  }
  let s
  const radius=()=>reach+5*s.gold
  const speed=()=>pace*(1+s.wind*.065)
  const recharge=()=>delay*(1-s.wind*.065)
  function place() {
    const i=s.score,r=random(9741+i*671),spread=n=>n*(r()*2-1)
    const side=s.x>480?1:-1
    let a,b
    if(!i){
      const rise=spread(39)
      a=[270+spread(17),273-rise]
      b=[690+spread(17),273+rise]
    }else if(pattern==='sweep'&&i%2){
      // 每跨过一个侧边都切换到下一段长弧，起手选左或右决定环行方向。
      const y=i%4===1?143:407
      a=[354+spread(15),y+spread(10)]
      b=[606+spread(15),y+spread(10)]
    }else{
      const x=pattern==='sweep'?480+305*s.first*(i%4===2?-1:1):
        pattern==='switch'?480-310*side:480+(i%2?67:-307)*side
      a=[x+spread(17),178+spread(22)]
      b=[x+spread(17),370+spread(22)]
    }
    const pair=r()<.5?[a,b]:[b,a]
    s.cores=pair.map(([x,y],k)=>({x,y,kind:k?'wind':'gold'}))
  }
  function addFoe(first=false) {
    const id=s.foes.length,r=random(281+id*97)
    const slots=[[108,161],[855,397],[842,137],[166,419],[485,102]]
    const [x,y]=first?slots[id]:[s.x<480?875:85,134+275*r()]
    const swift=id%3===2
    s.foes.push({id,x:x+30*r()-15,y:y+25*r()-12,vx:0,vy:0,
      type:swift?'swift':'shade',state:first?'chase':'arrive',timer:first?0:.64,
      next:1.8+r()*1.3,dx:0,dy:0,rate:.92+.16*r()})
  }
  function reset(){
    s={status:'playing',time:0,score:0,hp:hearts,shield:0,gold:0,wind:0,first:0,
      x:480,y:275,vx:0,vy:0,fx:0,fy:1,action:false,dash:0,cd:0,wait:delay,
      recovery:0,dodgeWindow:0,inv:0,hurt:0,dashes:0,hits:0,blocks:0,dodges:0,
      event:'',serial:0,foes:[],cores:[],trail:[],flashes:[],age:10}
    place()
    for(let i=0;i<population;i++)addFoe(true)
  }
  reset()
  function signal(type,x,y){
    s.event=type;s.serial++;s.age=0
    s.flashes.push({x,y,type,t:0})
  }
  function collect(core){
    s.score++
    if(s.score===1)s.first=core.x>480?1:-1
    if(core.kind==='gold'){s.gold++;s.shield=1}
    else s.wind++
    signal(core.kind,core.x,core.y)
    // 入账后才退场，另一枚也同时熄灭。结算帧不结算第二次碰撞。
    s.cores=[]
    if(s.score===target){s.status='won';return}
    place()
    if(s.foes.length<9&&(pattern==='pulse'?s.score%2===0:s.score%2===1)) {
      addFoe()
      if(pattern==='pulse'&&s.foes.length<9)addFoe()
    }
  }
  function move(dt,input){
    let ax=Number(!!input.right)-Number(!!input.left),ay=Number(!!input.down)-Number(!!input.up)
    const mag=hypot(ax,ay)
    if(mag){ax/=mag;ay/=mag}
    if(!s.dash&&mag){s.fx=ax;s.fy=ay}
    if(input.action&&!s.action&&!s.cd) {
      s.dodgeWindow=windowTime
      for(const foe of s.foes)foe.avoided=false
      s.dash=10/60;s.inv=max(s.inv,windowTime);s.cd=s.wait=recharge()
      s.dashes++
      signal('dash',s.x,s.y)
    }
    s.action=!!input.action
    if(s.dash){
      s.vx=s.fx*burst;s.vy=s.fy*burst
      s.dash=s.dash<=dt+1e-9?0:s.dash-dt
    }else{
      const t=1-exp(-(mag?response:brake)*dt)
      s.vx=mix(s.vx,ax*speed(),t);s.vy=mix(s.vy,ay*speed(),t)
    }
    s.x=clamp(s.x+s.vx*dt,78,882)
    s.y=clamp(s.y+s.vy*dt,102,453)
    if(s.x===78||s.x===882)s.vx=0
    if(s.y===102||s.y===453)s.vy=0
    if(s.cd>0&&s.dash===0&&hypot(s.vx,s.vy)>speed()*1.01){
      s.vx*=.24;s.vy*=.24
    }
    s.trail.push({x:s.x,y:s.y,fast:s.dash>0})
    if(s.trail.length>15)s.trail.shift()
  }
  function chase(e,dt){
    e.timer=max(0,e.timer-dt)
    if(e.state==='arrive'||e.state==='stun'){
      if(e.timer>0)return
      e.state='chase'
    }
    const dx=s.x-e.x,dy=s.y-e.y,d=hypot(dx,dy)||1
    if(e.state==='chase'){
      e.next-=dt
      if(e.type==='swift'&&e.next<=0&&d<380&&d>58){
        e.state='aim';e.timer=warning;e.dx=dx/d;e.dy=dy/d;e.vx=e.vy=0
        return
      }
      const v=(pursuit+s.score*4+min(22,s.time*.6))*e.rate*(e.type==='swift'?.8:1)
      let ux=dx/d*v,uy=dy/d*v
      for(const other of s.foes) {
        if(other===e)continue
        const gap=near(other,e)
        if(gap>=49||gap<.001)continue
        const force=(49-gap)*1.95/gap
        ux+=(e.x-other.x)*force;uy+=(e.y-other.y)*force
      }
      e.vx=mix(e.vx,ux,1-exp(-6*dt));e.vy=mix(e.vy,uy,1-exp(-6*dt))
    }else if(e.state==='aim'){
      if(e.timer>0)return
      e.state='rush';e.timer=.48
      e.vx=e.dx*480;e.vy=e.dy*480
    }else if(!e.timer){
      e.state='stun';e.timer=.48;e.next=2.48;e.vx=e.vy=0
      return
    }
    e.x=clamp(e.x+e.vx*dt,71,889)
    e.y=clamp(e.y+e.vy*dt,95,461)
  }
  function contact(e){
    if(e.state==='arrive'||e.state==='stun'||near(s,e)>32)return
    if(s.inv>0){
      if(s.dodgeWindow>0&&s.recovery===0&&!e.avoided){s.dodges++;e.avoided=true}
      return
    }
    s.inv=s.recovery=1.18;s.hurt=.46
    if(s.shield){s.shield=0;s.blocks++;signal('block',s.x,s.y)}
    else{s.hp--;s.hits++;signal('hit',s.x,s.y)}
    const d=near(s,e)||1
    e.x=clamp(e.x+(e.x-s.x)*54/d,71,889)
    e.y=clamp(e.y+(e.y-s.y)*54/d,95,461)
    e.state='stun';e.timer=.87;e.next=1.7;e.vx=e.vy=0
    if(s.hp===0)s.status='lost'
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.age+=dt
    for(const key of ['inv','cd','hurt','dodgeWindow','recovery'])s[key]=max(0,s[key]-dt)
    for(const p of s.flashes)p.t+=dt
    s.flashes=s.flashes.filter(p=>p.t<.56)
    move(dt,input)
    const core=s.cores.find(o=>near(o,s)<=radius())
    if(core)collect(core)
    if(s.status!=='playing')return
    for(const e of s.foes){
      chase(e,dt)
      contact(e)
      if(s.status!=='playing')return
    }
  }
  function hint(){
    if(s.status==='lost')return '被影兽追上了，按闪避穿过它们。'
    if(s.status==='won')return '能量集齐了！'
    if(s.hurt>0)return s.event==='block'?'护盾挡住了影兽！':'拉开距离，避开影兽！'
    if(s.foes.some(f=>f.state==='aim'))return '侧移，躲开带箭头的冲刺路线！'
    if(s.age<1&&s.event==='gold')return '护盾可挡一次，吸收范围扩大。'
    if(s.age<1&&s.event==='wind')return '移速提升，闪避恢复更快。'
    return s.cd>0?'靠近拾取，盾牌防护，双箭头提速。':'拿盾牌或双箭头，闪避能穿过追兵。'
  }
  function snapshot(){
    const {status,score,x,y,vx,vy,time,hp,shield,gold,wind,cd,dash,inv,event,serial,dashes,hits,blocks,dodges}=s
    return {status,score,target,hint:hint(),x,y,vx,vy,time,hp,maxHp:hearts,shield,gold,wind,
      speed:speed(),radius:radius(),cooldown:cd,recharge:recharge(),dash,inv,event,serial,dashes,hits,blocks,dodges,
      cores:s.cores.map(p=>({...p})),foes:s.foes.map(({id,x,y,vx,vy,type,state,timer,dx,dy})=>({id,x,y,vx,vy,type,state,timer,dx,dy}))}
  }

  // 静态地貌在实例内缓存。美术的伪随机序列与追逐、刷点完全独立。
  let c,land
  const charcoal='#132337',honey='#ffb72f',jade='#06e7ce'
  function grad(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v)
    colors.forEach((p,i)=>g.addColorStop(i/(colors.length-1),p))
    return g
  }
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function paint(fill,stroke,w){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
  }
  function path(coords){
    c.beginPath();c.moveTo(coords[0],coords[1])
    for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1])
  }
  function poly(fill,...coords){path(coords);c.closePath();paint(fill)}
  function line(col,w,...coords){path(coords);paint(null,col,w)}
  function oval(col,x,y,w,h=w,a=0,stroke=null,t=1){
    c.beginPath();c.ellipse(x,y,w,h,a,0,tau);paint(col,stroke,t)
  }
  function arc(col,t,x,y,r,a=0,b=tau){
    c.beginPath();c.arc(x,y,r,a,b);paint(null,col,t)
  }
  function glow(x,y,r,color,alpha=1){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,color+'00')
    c.save();c.globalAlpha*=alpha;rect(g,x-r,y-r,r*2,r*2);c.restore()
  }
  function sparkle(x,y,r,color,k=1){
    poly(color,x,y-r,x+r*.24*k,y-r*.23,x+r*.83*k,y,x+r*.24*k,y+r*.23,
      x,y+r,x-r*.24*k,y+r*.23,x-r*.83*k,y,x-r*.24*k,y-r*.23)
  }
  function pine(x,y,z,r){
    c.save();c.translate(x,y);c.scale(z,z)
    oval('#173b573c',8,2,26,8)
    poly('#4b4141',-5,2,-2,-66,3,-51,6,1)
    for(let i=0;i<4;i++){
      const h=-4-i*15,w=29-i*4
      poly('#19546b',-w,h,1,h-41,w,h-1,6,h-3,1,h+2,-11,h-4)
      poly('#88bed5',-w-2,h-3,1,h-47,w+1,h-3,w*.31,h-8,-4,h-4,-9,h-8)
      poly('#efffff',-w-3,h-5,1,h-47,w*.76,h-11,3,h-16,-5,h-10,-5,h-14)
      for(let j=0;j<6;j++)oval('#ffffffe8',(r()-.5)*w,h-15-r()*6,1.5,1)
    }
    c.restore()
  }
  function wall(x,y,w,h,r){
    // 折面石柱和冰棱
    const edge=ink?'#273932':snow?'#35799c':'#762b39'
    c.save();c.translate(x,y)
    oval('#26122f3a',0,0,w*1.26,w*.38)
    poly(edge,-w,-h*.72,-w*.44,-h,w*.65,-h*.9,w,-h*.8,w*.83,-3,0,6,-w*.85,1)
    poly(snow?'#68b1cd':'#cd5e3d',-w,-h*.72,-w*.44,-h,-w*.06,-h*.7,-w*.23,1,-w*.85,1)
    poly(snow?'#abdfee':'#fa9b4e',-w,-h*.72,-w*.44,-h,w*.65,-h*.9,w,-h*.8,-w*.06,-h*.62)
    poly(snow?'#f3ffff':'#ffcb77',-w,-h*.72,-w*.44,-h,w*.65,-h*.9,-w*.24,-h*.82)
    if(!snow)for(let i=0;i<3;i++){
      const t=-(.23+.18*i)*h
      line('#ffad5d7e',2+r()*2,-w*.87,t,-w*.1,t+4,w*.89,t-2)
    }
    c.restore()
  }
  function palm(x,y,z){
    c.save();c.translate(x,y);c.scale(z,z)
    oval('#751d4340',20,4,39,11,.24)
    poly('#662c38',-7,0,0,-35,14,-79,18,-77,10,-35,6,2)
    line('#fbb76a',2,-4,0,2,-35,15,-79)
    c.translate(16,-73)
    for(let i=0;i<10;i++){
      c.save();c.rotate(PI*.2*i)
      const len=29+14*sin(3*i)
      poly(i%2?'#116063':'#204247',0,0,len*.65,-10,len,-6,len+7,4,len*.78,0,len*.85,5,len*.5,1,len*.56,4)
      line('#ccdf77',1.3,0,0,len*.7,-6,len,-4)
      c.restore()
    }
    c.restore()
  }
  function bough(x,y,scale,flip,r){
    c.save();c.translate(x,y);c.scale(scale*flip,scale)
    const dark='#152b30'
    poly(dark,-15,0,13,-56,1,-71,43,-104,92,-117,55,-97,21,-69,31,-53,16,0)
    line('#728178',2,9,0,21,-56,13,-66,33,-90)
    for(let i=0;i<8;i++){
      const u=15+r()*118,v=-34-r()*83
      line(dark,3.5,22,-58,u*.78,v+5,u,v)
      for(let j=0;j<56;j++){
        const a=u+(r()-.5)*43,b=v-r()*9+abs(a-u)*.18
        oval(j%5?dark:'#4b6761',a,b,1+r()*5,1+r()*2,r()-.5)
      }
    }
    c.restore()
  }
  function tower(x,y,w,h,r){
    const lamp=r()<.5?'#78f5ff':'#f773be'
    rect('#080e23',x,y,w,h)
    poly('#243056',x,y,x+12,y-8,x+w+10,y-8,x+w,y)
    poly('#141731',x+w,y,x+w+10,y-8,x+w+10,y+h-6,x+w,y+h)
    rect(lamp,x+4,y,w-8,1.5)
    for(let i=6;i<w-6;i+=7)for(let j=9;j<h-6;j+=7){
      rect(r()<.29?lamp+'be':'#263359',x+i,y+j,4,2)
    }
    if(r()>.55){line('#7183b6',1,x+w*.45,y-5,x+w*.45,y-27);oval(lamp,x+w*.45,y-27,1.8)}
  }
  function terrain(r){
    const palette=snow?['#5392ba','#99e0eb','#166589']:sand?['#b14545','#fcb65b','#9d3b45']:
      city?['#221949','#56306e','#10203d']:['#98aba0','#f3efda','#779a97']
    rect(grad(0,0,0,550,...palette),0,0,960,540)
    if(city){
      for(let j=0;j<3;j++)for(let i=-60;i<960;i+=52){
        tower(i+r()*8,10+r()*53+j*23,42+r()*29,550,r)
      }
      for(let i=0;i<960;i+=73)tower(i,486+r()*39,65,88,r)
      glow(611,31,260,'#dc37a6',.46)
      glow(145,522,224,'#20daff',.4)
      return
    }
    if(ink||snow){
      for(let i=-50;i<1040;i+=61){
        const top=-28+r()*77
        poly(ink?'#334c4b84':'#32789f',i-71,105,i-10,top+6,i,top,i+11,top+10,i+63,105)
        poly(ink?'#f3efdaac':'#e7fbffcd',i-19,top+20,i,top,i+31,top+46,i+4,top+26,i+12,top+39)
      }
      rect(grad(0,0,0,120,'#f6fff900','#f6fff9b5'),0,0,960,120)
      if(ink){
        glow(689,29,104,'#ffc894',.75)
        oval('#cc513e',689,29,24)
        for(let i=0;i<7;i++)line('#2c3a37',1.5,582+i*10,32-i*2,587+i*10,35-i*2,592+i*10,30-i*2)
      }
      for(let i=0;i<580;i++){
        const x=r()*960,y=r()*540
        line(ink?'#fffbd876':'#efffff68',1+r(),x,y,x+r()*39,y-1)
      }
    }else{
      for(let i=0;i<28;i++){
        const y=i*21-20
        for(let j=0;j<5;j++){
          c.beginPath();c.moveTo(-4,y+j*4);c.bezierCurveTo(300,y-64+j*4,600,y+64+j*4,965,y-24+j*4)
          paint(null,j?'#ffda821d':'#9d26362a',j?2:8)
        }
      }
      for(let i=0;i<17;i++)wall(80*i,100+r()*15,22+r()*56,35+r()*83,r)
    }
    for(let i=0;i<22;i++){
      if(ink)break
      const x=i*49+r()*32
      if(snow&&i%7!==3&&i%11!==5)pine(x,103,.37+r()*1.08,r)
      else if(sand&&i%5===0)palm(x,98,.7+r()*.48)
    }
  }
  function platform(inset,y=0){
    const l=48+inset,t=70+inset+y,b=483-inset+y,w=960-l
    const cut=city?34:26
    path([l,t+cut,l+cut,t,w-cut,t,w,t+cut,w,b-cut,w-cut,b,l+cut,b,l,b-cut])
    c.closePath()
  }
  function floorArt(r){
    const ground=snow?['#f7fffe','#c2e8f3','#96cce2']:sand?['#ffe197','#ffc56c','#ec8751']:
      city?['#182443','#202946','#10182e']:['#fffbeb','#f4f0da','#d5dcce']
    const rim=snow?'#468aa6':sand?'#a34034':city?'#43d6ee':'#577575'
    platform(-5,22);paint('#081a36b3')
    platform(-4,15);paint(city?'#060e22':ink?'#324944':snow?'#205477':'#732c36')
    for(let i=88;i<882;i+=21)rect(city?(i%3?'#7181ef':'#fb58b0'):'#ffffff4c',i,485,15,4+r()*9)
    platform(-3,6);paint(rim)
    platform(0)
    paint(grad(220,55,615,540,...ground),city?'#7183b4':'#fff9db',3)
    c.save();c.clip()
    if(city){
      for(let x=48;x<=920;x+=54)line('#607b9c39',1,x,67,x,490)
      for(let y=69;y<485;y+=46)line('#607b9c39',1,46,y,916,y)
      for(const side of [-1,1]){
        c.save();c.translate(480,275);c.scale(side,1)
        const light=side>0?'#f34ea7':'#37eafe'
        glow(391,-43,235,light,.21)
        for(let i=-1;i<=1;i+=2){
          c.save();c.scale(1,i)
          line('#091429',10,430,43,342,43,303,82,303,217)
          line(light+'8c',1.8,430,43,342,43,303,82,303,217)
          oval(light,303,82,3)
          for(let k=0;k<7;k++)line('#a4ddff28',4,363+10*k,154,346+10*k,171)
          c.restore()
        }
        c.restore()
      }
      for(let i=0;i<49;i++)rect(i%2?'#746eea0e':'#25d7f50e',50+r()*820,74+r()*360,45,29)
    }else if(snow){
      for(let i=0;i<70;i++){
        const x=r()*926,y=r()*520,a=r()*PI
        const w=24+r()*132
        poly(i%2?'#67c3cd1a':'#ffffff42',x,y,x+w*cos(a),y+w*sin(a),x+w*.97,y+w*.52,x+w*.62,y-w*.32)
      }
      for(let i=0;i<16;i++){
        let x=r()*900,y=i%2?73:482
        for(let j=0;j<4;j++){
          const u=x+(r()-.5)*85,v=y+(i%2?1:-1)*r()*42
          line('#60b7d14e',2,x,y,u,v);line('#ffffffac',1,x+1,y,u+1,v)
          x=u;y=v
        }
      }
    }else if(sand){
      for(let y=73;y<560;y+=72)for(let x=-80;x<970;x+=113){
        const u=x+(y%144>72?56:0)
        c.beginPath();c.roundRect(u,y,111,70,6);paint(r()>.5?'#ffebb510':'#d0663810','#aa5e2c1a',1)
      }
      for(let i=0;i<8;i++){
        const y=90+r()*382,x=i%2?80:780
        for(let j=0;j<7;j++)oval('#ffe8a53b',x+18*j,y+j*j*.7,83-j*9,3, .05*j)
      }
    }else{
      for(let i=0;i<28;i++){
        const x=80+r()*826,y=80+r()*400
        for(let j=0;j<6;j++)oval('#6684750b',x+(r()-.5)*56,y+r()*13,25+r()*118,8+r()*23,-.36)
      }
      for(let i=0;i<36;i++){
        const x=60+r()*820,y=74+r()*399
        for(let j=0;j<3;j++)oval(null,x,y,j*6+9,j*2+3,0,'#60796226',.85)
      }
    }
    const stamp=city?'#78d9ff37':sand?'#ad572838':ink?'#4058522c':'#4983ae38'
    c.save();c.translate(480,275)
    if(ink){
      for(let i=0;i<27;i++){
        const u=r()*17
        arc('#233d3814',.5+r()*3,r()*4,r()*5,86+u,-1.68+.29*r(),4.17-.064*u)
      }
      for(let j=0;j<32;j++)oval('#233f3757',-43+r()*41,-98+r()*23,.7+r()*2,.9+r()*2)
      c.strokeStyle='#b6352a82';c.lineWidth=2;c.strokeRect(85,61,14,23)
      line('#b6352a82',1.5,88,65,95,65,95,72,89,72,89,80,95,80)
    }else if(city){
      for(let i=0;i<8;i++){
        c.save();c.rotate(i*PI/4)
        line(stamp,1,-38,-91,38,-91)
        line(i%2?'#f975d34a':'#5ce9ff4a',3,-21,-84,21,-84)
        for(let j=0;j<4;j++)line(stamp,3,4*j+17,-109,4*j+20,-103)
        c.restore()
      }
      for(const u of [-1,1])line(stamp,3,-27*u,-33,4*u,0,-27*u,33)
    }else if(snow){
      arc('#ffffff8e',2,0,0,103)
      for(let i=0;i<6;i++){
        c.rotate(PI/3)
        line(stamp,6,0,-32,0,-113)
        line('#ffffff97',1.8,-1,-32,-1,-113)
        for(let j=0;j<2;j++){
          const y=30*j-69
          line(stamp,4,-25,y-19,0,y,25,y-19)
          line('#ffffffba',1.4,-25,y-20,0,y-1,25,y-20)
        }
      }
    }else{
      for(const rad of [72,98,103])arc(stamp,rad===98?2:1,0,0,rad)
      for(let i=0;i<24;i++){
        c.rotate(PI/12)
        if(!(i%3))poly(stamp,-12,-72,0,-27,12,-72,0,-94)
        line(stamp,2,0,-104,0,-(i%3?109:121))
      }
    }
    c.restore()
    for(let i=0;i<(ink?9300:1250);i++){
      const x=48+864*r(),y=69+r()*420
      rect(i%2?'#ffffff43':ink?'#46391e1f':'#08143b17',x,y,ink?r()*2:r()*4,r()*1.65)
    }
    if(!city){
      const sheen=grad(60,77,900,420,'#ffffff67','#ffffff03','#ffffff00')
      for(let i=0;i<5;i++){
        const x=115+i*132
        poly(sheen,x,-10,x+87,-10,x+436,546,x+271,546)
      }
    }
    platform(5);paint(null,rim,city?2:1.8)
    platform(12);paint(null,city?'#759ada8c':'#ffffff9d',1.5)
    for(const side of [0,1]){
      c.save();if(side){c.translate(960,0);c.scale(-1,1)}
      for(const y of [90,465]){
        line(rim,2,67,y<100?123:430,67,y<100?104:451,83,y,115,y)
        sparkle(83,y,6,city?'#f48bff':rim)
      }
      c.restore()
    }
    c.restore()
  }

  function edges(r){
    if(ink){
      bough(0,150,.72,1,r);bough(958,130,.76,-1,r)
      bough(8,563,1.1,1,r);bough(948,574,1.22,-1,r)
      for(let i=0;i<42;i++){
        const x=r()*950,y=i%2?500+r()*56:49+r()*22
        oval('#243c3fb8',x,y,r()*32+8,3+r()*10)
        oval('#728f85',x-2,y-3,r()*14+2,4)
      }
      for(let i=0;i<230;i++){
        const x=i%2?r()*68:960-r()*68,y=r()*560
        oval(i%5?'#395550':'#921e21',x,y,2+r()*6,1+r()*1.8,r()*3)
      }
    }else if(city){
      for(let i=0;i<2;i++){
        c.save()
        if(i){c.translate(960,540);c.rotate(PI)}
        const hue=i?'#fa66c0':'#40f6ef'
        for(let j=0;j<3;j++){
          const y=90+j*144
          rect('#171942',23,y,35,95);rect('#535586',24,y,31,3)
          rect('#0c1533',28,y+6,22,76)
          rect(hue,50,y+14,4,76)
          for(let k=0;k<8;k++)rect('#535d88',28,y+9+k*9,19,3)
          glow(49,y+48,44,hue,.36)
        }
        for(let j=0;j<4;j++){
          const x=90+204*j
          rect('#182749',x,54,173,21);rect('#555881',x,55,168,4)
          rect(hue,x+5,64,158,4);glow(x+86,67,54,hue,.29)
        }
        c.restore()
      }
    }else{
      for(let j=0;j<2;j++)for(let i=0;i<9;i++){
        const x=j?936+r()*16:12+r()*15,y=72+i*61+r()*15
        wall(x,y,20+r()*22,33+r()*57,r)
        if(i%3===1)(snow?pine:palm)(x,y+4,.87+r()*.23,r)
      }
      for(let i=0;i<26;i++){
        const x=i*39+r()*27
        if(i%8!==6)wall(x,562,20+r()*27,24+r()*45,r)
        if(snow&&[1,2,6,12,14,19,20,22].includes(i))pine(x,574,.52+r()*.58,r)
        if(!snow&&(i===2||i===20))palm(x,566,.98)
      }
    }
    if(!city){
      for(let i=0;i<210;i++){
        const x=78+r()*804,y=i%2?78+r()*18:481-r()*16
        oval(ink?'#79957e66':sand?'#a233214a':'#ffffffd8',x,y,r()*6+1,r()*2+.4,-.24)
      }
    }
  }
  function landscape(){
    if(!land){
      const surface=typeof OffscreenCanvas==='function'?new OffscreenCanvas(960,540):c.canvas.ownerDocument.createElement('canvas')
      surface.width=960;surface.height=540
      const output=c
      try{
        c=surface.getContext('2d')
        c.lineJoin='round';c.lineCap='round'
        terrain(random(379));floorArt(random(138));edges(random(763))
        land=typeof surface.transferToImageBitmap==='function'?surface.transferToImageBitmap():surface
      }finally{c=output}
    }
    c.drawImage(land,0,0)
    const r=random(872)
    for(let i=0;i<52;i++){
      const t=s.time,m=r()*13+9,x=(r()*1040+t*m+15*sin(t+3*i))%1040-40
      const y=(r()*640+(city?640-(t*m*1.6)%640:t*m*.68))%640-50
      if(ink)oval(i%4?'#b943357a':'#8e3b30ce',x,y,2.4+r()*3,1.5,2*t+i)
      else if(city)line(i%2?'#f791fa55':'#98ffff6a',1,x,y,x,y-4-r()*9)
      else if(snow)oval('#ffffffcd',x,y,1+r()*2)
      else line('#ffedb38a',1.8,x,y,x+4+r()*14,y-2)
    }
  }
  function core(o){
    const gold=o.kind==='gold',col=gold?honey:jade,deep=gold?'#98401a':'#006167'
    const t=s.time*3+(gold?0:1.8),h=sin(t)*3.5
    c.save();c.translate(o.x,o.y)
    oval('#1225393a',0,6,30,10)
    glow(0,-9,68,col,city?.48:.64)
    oval(null,0,2,28+sin(t)*3,10+sin(t)*2,0,deep,1.8)
    oval(null,0,1,27+sin(t)*3,9+sin(t)*2,0,'#fffadc',1.5)
    for(let i=0;i<9;i++){
      const a=i*tau/9+t*.4,k=i%2?28:35
      sparkle(cos(a)*k,sin(a)*k-12,3+2*sin(i+t),i%3?'#ffffff':col)
    }
    c.save();c.translate(0,-14+h)
    for(const d of [-1,1]){
      c.save();c.scale(d,1)
      for(let i=0;i<3;i++){
        const a=i*5+sin(t*2)*4
        poly(deep,11,-3+i*6,36-i*5,-16+a+i*5,27-i*3,1+i*6,14,9+i*3)
        poly(i===0?'#fffddc':col,11,-2+i*6,33-i*5,-13+a+i*5,24-i*3,i*6,13,7+i*3)
      }
      c.restore()
    }
    oval(charcoal,0,0,23)
    oval(grad(-7,-21,6,19,'#fffac5',col,deep),0,0,20)
    oval(deep,0,0,15.5)
    if(gold){
      poly('#fff8c8',0,-12,11,-8,9,4,0,13,-9,4,-11,-8)
      poly(honey,0,-8,7,-5,6,2,0,9)
      sparkle(-3,-3,4,'#ffffff')
    }else{
      for(const x of [-8,1])poly('#d8fff4',x-4,-8,x+3,-8,x+10,0,x+3,8,x-4,8,x+3,0)
    }
    arc('#ffffdc',2,0,0,19,3.65,5.1)
    c.restore()
    // 就地标注两个可拾取效果。外壳单独负责计分、标题和结算。
    c.beginPath();c.roundRect(-28,17,56,24,9);paint('#101e32f5',col,1.5)
    c.font='bold 16px "Microsoft YaHei",sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=gold?'#ffdd83':'#8cffe8'
    c.fillText(gold?'护盾':'提速',0,29)
    c.restore()
  }
  function warningLine(e){
    c.save();c.translate(e.x,e.y)
    c.rotate(atan2(e.dy,e.dx))
    const n=1-e.timer/warning
    rect('#cd173439',0,-16,230,32)
    rect('#ff234854',0,-14,230*n,28)
    for(const d of [-1,1])line('#ff3045',1.9,0,d*16,230,d*16)
    for(let i=0;i<5;i++){
      const x=26+i*41+(s.time*45)%23
      line('#fff9e8',3,x,-8,x+9,0,x,8)
    }
    c.restore()
  }
  function foe(e){
    const t=s.time*5.5+e.id*2.4
    const swift=e.type==='swift',aim=e.state==='aim',stun=e.state==='stun',rush=e.state==='rush'
    const red=swift?'#ff5b47':'#ff3680'
    const z=e.state==='arrive'?1-e.timer/.64:stun?.82:1
    c.save();c.translate(e.x,e.y)
    oval('#0e172948',0,5,23,9)
    if(e.state==='arrive')arc(red,2.5,0,0,24+19*(1-z))
    if(aim)arc('#ff2d4c',3,0,-5,32,-PI*.5,tau*(1-e.timer/warning)-PI*.5)
    c.scale(z,z)
    const a=atan2(e.vy,e.vx)
    if(!stun&&!aim)for(let i=0;i<5;i++){
      const l=13+i*(rush?15:4)
      oval(i%2?red+'88':'#38204787',-cos(a)*l,-sin(a)*l+sin(t+i)*4-10,8-i,7-i)
    }
    c.translate(0,-10+sin(t)*3)
    c.rotate(aim?sin(t*7)*.12:stun?.32:sin(t)*.09)
    if(aim||rush)glow(0,0,46,'#ff425e',.93)
    else if(city)glow(0,0,42,'#ff649b',.52)
    for(const d of [-1,1]){
      c.save();c.scale(d,1)
      if(swift){
        const h=sin(2*t)*10
        poly('#3f1536',8,-13,22,-19+h,40,-24+h,33,-6+h,36,-4+h,23,5,12,8)
        poly('#ff7758',13,-11,38,-22+h,27,-12+h,21,-1)
      }else{
        const h=sin(t+.5)*5
        poly('#281d43',7,-13,22,-27+h,20,-11,24,-5,10,-1)
        poly(red,13,-13,20,-21+h,17,-12)
      }
      c.restore()
    }
    const body=grad(0,-21,0,21,aim?'#ff633a':swift?'#a23352':'#763981','#311d4c','#160f2d')
    c.beginPath();c.moveTo(-21,6)
    c.bezierCurveTo(-26,-25,17,-31,21,-5)
    c.quadraticCurveTo(23,0,24,13)
    c.lineTo(14,12);c.quadraticCurveTo(11,23,3,15)
    c.quadraticCurveTo(-5,25,-10,14);c.lineTo(-21,17);c.closePath()
    paint(body,'#28152f',2.4)
    arc('#ff96ac99',1.7,-1,0,18,3.68,4.88)
    oval('#190d29',0,2,17,10)
    if(stun){
      for(const d of [-7,7]){
        line('#ffa0b3',2,d-3,-2,d+3,4);line('#ffa0b3',2,d+3,-2,d-3,4)
      }
      sparkle(12,-22,6,honey)
    }else{
      for(const d of [-1,1]){
        const px=clamp((s.x-e.x)/70,-1.6,1.6)
        glow(d*8,1,11,red,.74)
        oval(aim?'#fffac1':red,d*7+px,1,6.2,3.9,-d*.39)
        oval('#fffadc',d*6+px,0,2.1,2.1)
      }
      poly('#fff9df',-6,7,-3,11,-2,7)
      poly('#fff9df',6,7,3,11,2,7)
    }
    c.restore()
  }
  function wake(){
    if(!s.trail.length)return
    for(let i=0;i<s.trail.length;i++){
      const p=s.trail[i],t=i/s.trail.length
      if(near(s,p)<9)continue
      c.save();c.globalAlpha=t*(p.fast?.84:.5)
      if(p.fast){
        oval('#00d3c9',p.x,p.y-11,13*t+6)
        oval('#f4ffed',p.x,p.y-11,10*t)
      }else oval('#217f8a',p.x,p.y,4*t,2*t)
      c.restore()
    }
  }
  function hero(){
    const t=s.time*14,run=min(1,hypot(s.vx,s.vy)/speed())
    const h=sin(s.time*3)*1.5-abs(cos(t))*run*4
    c.save();c.translate(s.x,s.y)
    oval('#14263f55',0,5,28,10)
    if(s.gold){
      c.save();c.setLineDash([3,8]);arc('#a958266e',1,0,0,radius());c.restore()
    }
    if(s.shield||s.inv>0){
      const col=s.shield?honey:jade
      oval(s.hurt?'#ff49502c':col+'22',0,-12,35,37,0,col,2.4)
      arc('#ffffe7',3,0,-12,34,3.29,4.8)
      for(let i=0;i<4;i++)sparkle(35*cos(t*.23+i*PI/2),-12+36*sin(t*.23+i*PI/2),5,'#ffffff')
    }
    // 足下蓄能弧，恢复后点亮。角色与边缘 HUD 保持分离。
    c.save();c.scale(1,.58)
    arc('#0b304b',5,0,0,31,.1,PI-.1)
    arc(s.cd?'#a2e4f2':jade,3,0,0,31,.1,.1+(PI-.2)*(1-s.cd/s.wait))
    c.restore()
    c.save();c.translate(0,h);c.rotate(clamp(s.vx*.00078,-.36,.36))
    const d=s.fx<0?-1:1
    c.scale(d,1)
    // 叉尾披巾和跑动的足。
    for(let i=0;i<2;i++){
      const dy=sin(t*.6+i)*5-10+i*9
      poly(i?'#e54837':'#ff972b',-8,-17,-25,-17+i*5,-37-run*9,dy,-24,dy+4,-17,-6,-10,-9)
    }
    for(const k of [-1,1]){
      const f=k*(7+sin(t)*4*run)
      oval(charcoal,f,2+cos(t)*3*k*run,6,5)
      oval('#fff4d5',f+1,1+cos(t)*3*k*run,4,3)
    }
    oval('#089c97',0,-8,15,12,0,charcoal,2.5)
    oval('#fff1be',2,-7,8,8)
    oval('#ff7134',0,-15,17,5,0,charcoal,2)
    oval('#ffca58',-12,-13,6,6,0,charcoal,1.7)
    c.translate(0,-28)
    const cream=s.hurt>0?'#ffcaab':'#fffde7'
    for(const k of [-1,1]){
      c.save();c.scale(k,1)
      c.rotate(.055*sin(t*.47))
      c.beginPath();c.moveTo(4,-11);c.quadraticCurveTo(21,-34,24,-25)
      c.quadraticCurveTo(28,-13,18,4);c.closePath();paint(cream,charcoal,2.8)
      poly('#ff8062',10,-10,21,-23,19,-10,15,-4)
      c.restore()
    }
    c.beginPath();c.moveTo(-22,0)
    c.bezierCurveTo(-21,-22,20,-24,22,0)
    c.lineTo(25,5);c.quadraticCurveTo(22,16,1,16)
    c.quadraticCurveTo(-19,16,-24,6);c.closePath()
    paint(cream,charcoal,2.6)
    poly('#ff923e',-13,-13,-2,-17,9,-15,4,-12,0,-7,-6,-11)
    const look=s.fx*3*d
    for(const k of [-1,1]){
      const ex=look+9*k
      oval('#ff9e78',14*k+look,7,4,2)
      oval(charcoal,ex,1,3.5,s.time%3.25>3.14?1:5)
      if(s.time%3.25<3.14)oval('#ffffff',ex+1,-1,1.35)
    }
    line(charcoal,1.6,look-3,6,look,8,look+3,6)
    oval(charcoal,look,5,2,1.5)
    c.restore()
    for(let i=0;i<hearts;i++){
      const x=(i-(hearts-1)/2)*13
      c.beginPath();c.moveTo(x,35)
      c.bezierCurveTo(x-14,26,x-4,20,x,25)
      c.bezierCurveTo(x+4,20,x+14,26,x,35)
      paint(i<s.hp?'#ff4a65':'#55667a',charcoal,1.7)
    }
    c.restore()
  }
  function sparks(){
    for(const p of s.flashes){
      const u=p.t/.56,col=p.type==='hit'?'#ff3c5f':p.type==='gold'||p.type==='block'?honey:jade
      c.save();c.globalAlpha=1-u
      arc(col,3-2*u,p.x,p.y,14+u*62)
      for(let i=0;i<14;i++){
        const a=tau*i/14+u*.4,r=(14+Math.sqrt(u)*56)*(1+i%3*.25)
        sparkle(p.x+r*cos(a),p.y+r*sin(a)-u*18,7-6*u,i%2?'#ffffff':col)
      }
      c.restore()
    }
    if(s.hurt>0){
      const edge=c.createRadialGradient(480,270,237,480,270,550)
      edge.addColorStop(0,'#ff345100');edge.addColorStop(1,s.event==='block'?'#ffbf2f8c':'#ff3451ad')
      c.save();c.globalAlpha=s.hurt/.46;rect(edge,0,0,960,540);c.restore()
    }
  }
  function draw(ctx){
    c=ctx;c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.lineJoin='round';c.lineCap='round';c.globalAlpha=1
      landscape()
      c.save();platform(0);c.clip()
      for(const e of s.foes)if(e.state==='aim')warningLine(e)
      c.restore()
      for(const o of s.cores)core(o)
      wake()
      for(const e of s.foes)foe(e)
      hero()
      sparks()
    }finally{c.restore();c=null}
  }
  return {step,draw,snapshot,reset}
}

// The executable recipe is fixed. Only two input times can change in a copy.
export function createTrials(createScene,config){
  const hz=60,cut=90,length=90
  const input=mask=>({left:!!(mask&1),right:!!(mask&2),up:!!(mask&4),down:false,action:!!(mask&16)})
  const prefix=[[2,cut]]
  function validate(t){
    if(!t||Object.keys(t).sort().join(',')!=='flash,up'||
      !Number.isInteger(t.up)||t.up<0||t.up>length||
      t.flash!==null&&(!Number.isInteger(t.flash)||t.flash<0||t.flash>=length))
      throw new RangeError('转弯或闪避时机超出本段范围')
    return {up:t.up,flash:t.flash}
  }
  // Times are gaps BEFORE the step that receives the input. A tap is 3 ticks.
  function command(t,i){
    return (i<t.up?4:1)|(t.flash!==null&&i>=t.flash&&i<t.flash+3?16:0)
  }
  function fresh(){
    const scene=createScene(config)
    for(let i=0;i<cut;i++)scene.step(1/hz,input(2))
    return scene
  }
  const start=fresh().snapshot()
  if(start.status!=='playing'||start.hp!==2||start.score!==1||start.cooldown!==0)throw Error('接手位置已经变化')
  function begin(){
    const game=fresh()
    let s=game.snapshot(),tick=0,mask=2
    if(JSON.stringify(s)!==JSON.stringify(start))throw Error('无法重现同一个转弯点')
    const events=[],runs=prefix.map(pair=>pair.slice())
    function step(plan){
      if(s.status!=='playing'||tick>=length)return
      mask=command(plan,tick)
      const end=runs.at(-1)
      if(end[0]===mask)end[1]++
      else runs.push([mask,1])
      game.step(1/hz,input(mask))
      tick++
      const next=game.snapshot()
      for(const [key,name] of [['dashes','dash'],['hits','hit'],['blocks','block'],['dodges','dodge'],['score','pickup']]){
        if(next[key]>s[key])events.push({tick,name,value:next[key]})
      }
      if(next.status!=='playing')events.push({tick,name:next.status})
      s=next
    }
    function report(){
      const {score,hp,shield,hits,dodges,dashes,status,wind,gold,x,y}=s
      return {tick,mask,score,hp,shield,hits,dodges,dashes,status,wind,gold,x,y,events:events.slice(),runs:runs.map(pair=>pair.slice())}
    }
    return {step,report,draw:ctx=>game.draw(ctx),get tick(){return tick},get state(){return s}}
  }
  function run(t,n=length){
    validate(t)
    if(!Number.isInteger(n)||n<0||n>length)throw new RangeError('回放步数错误')
    const track=begin()
    while(track.tick<n&&track.state.status==='playing')track.step(t)
    return track
  }
  return {hz,cut,length,start,begin,run,validate}
}

const episode={"config":{"engine":"survive","world":"neon","feel":"snap","pattern":"sweep","seed":103,"target":5,"difficulty":"hard"},"recipe":{"version":1,"ids":["steam-2163330","steam-1139900","G7"],"options":{"seed":103,"target":5,"difficulty":"hard","picks":[null,null,"~snap.standard"]}},"engineSha256":"4ffb5a45dacbc1374a7953b9c6d75f6076181a74c5faa5a1ce6896eb6cab6d65"}
// Inlined as a module at build time. Exports embed only timing decisions.
// Reopening starts with a clean interface and recomputes both outcomes.
const $=id=>document.getElementById(id)
const base='<!DOCTYPE html>\n'+document.documentElement.outerHTML
const {begin,run,validate,length,hz,cut,start}=createTrials(createScene,episode.config)
const bundle=JSON.parse($('takes').textContent)
const original={a:validate(bundle.a),b:bundle.b===null?null:validate(bundle.b)}
const ctx=document.querySelector('canvas').getContext('2d')
const ms=n=>Math.round(n*1000/hz)+' ms'
const when=n=>n===null?'未闪':ms(n)+' 闪'
const turn=n=>n===length?'一直向上':ms(n)+' 转左'
const direction=m=>(m&2?'→ 右':m&4?'↑ 上':'← 左')+(m&16?' + 闪':'')
const events={hit:'掉心',dash:'闪避发动',dodge:'避开追兵',pickup:'拾取',block:'护盾抵挡',lost:'失败',won:'通关'}
const bonus=(n,unit)=>n===0?'':(n>0?'多':'少')+Math.abs(n)+unit
const report=t=>run(t).report()
const txt=(id,s)=>$(id).textContent=s
const add=(node,s,tag)=>{const child=document.createElement(tag);child.textContent=s;node.append(child)}
const same=(a,b)=>b&&a.flash===b.flash&&a.up===b.up
let a,b,selected,ra,rb,track,live,rate=.25,mode='ready',frame=0,origin=0,offset=0,owner=null
const current=()=>selected==='a'?a:b
function lane(id,t,r){
  const el=$(id),plan=el.querySelector('.plan'),result=el.querySelector('strong')
  el.disabled=!t||mode==='live'
  el.setAttribute('aria-pressed',String(id===selected))
  plan.replaceChildren()
  result.textContent=''
  result.dataset.hurt=String(!!r?.hits)
  if(!t){
    plan.textContent='等你出手'
    add(plan,'按住上行，或在下方提前闪避','small')
    return
  }
  plan.textContent=when(t.flash)
  add(plan,turn(t.up),'small')
  result.textContent=r.status==='lost'?'失败 · 0 心':r.hp+' 心'
  add(result,r.score+' / '+start.target+' 枚','small')
}
function describe(){
  if(!b)return a.flash===null?'A 没有闪避。可点「加回闪避」再试。':a.flash===0?'A 一上来就闪。试试推迟几步。':'A 在第 '+(a.flash+1)+' 步闪避。试试只改闪避时机，其他按法都保留。'
  const delta=b.flash!==null&&a.flash!==null?a.flash-b.flash:0
  const changed=[
    delta?'闪避'+(delta>0?'提前':'推后')+ms(Math.abs(delta)):a.flash===b.flash?'':b.flash===null?'取消闪避':'加上闪避',
    a.up!==b.up?'上行'+(b.up>a.up?'多':'少')+ms(Math.abs(a.up-b.up)):''
  ].filter(Boolean)
  if(!changed.length)return '两次按法相同，结果一致。试试移动下方的闪避时间。'
  const diff=[bonus(rb.hp-ra.hp,' 心'),bonus(rb.score-ra.score,' 枚')].filter(Boolean)
  const result=diff.length?diff.join('，')+(rb.score===ra.score?'，得分相同':rb.hp===ra.hp?'，剩余心数相同':''):'心数和得分都没变'
  return 'B '+changed.join('、')+'。'+result+'。'+(rb.status==='lost'?'这次被追上了。':'')
}
function explain(id,t,r){
  if(!t)return
  const inputs=r.runs.slice(1).map(([mask,n])=>direction(mask)+' × '+n)
  const seen=r.events.map(e=>e.tick+' 步'+events[e.name])
  add($('records'),id.toUpperCase()+'　'+inputs.join('，')+'。'+(seen.length?seen.join('，')+'。':'这段没有发生接触或拾取。'),'p')
}
function update(){
  const busy=mode==='live',t=b||a
  lane('a',a,ra);lane('b',b,rb)
  txt('diff',busy?'这一次正由你操作。松开上行就会转左，按闪避可以穿过追兵。':describe())
  $('records').replaceChildren()
  explain('a',a,ra);explain('b',b,rb)
  $('cancel').hidden=!busy
  $('pin').disabled=busy||!b||same(a,b)
  $('flash').value=t.flash??0
  $('upTime').value=t.up
  $('omit').setAttribute('aria-pressed',String(t.flash===null))
  txt('omit',t.flash===null?'加回闪避':'这次不闪')
  txt('flashTime',t.flash===null?'不闪':ms(t.flash)+' · '+t.flash+' 步后')
  txt('turnTime',t.up===length?'全程上行':ms(t.up)+' · '+t.up+' 步后')
  for(const id of ['save','trace','speed','restore','omit','upTime','play','seek'])$(id).disabled=busy
  $('flash').disabled=busy||t.flash===null
  $('flashLess').disabled=busy||!t.flash
  $('flashMore').disabled=busy||t.flash===null||t.flash===length-1
  $('upLess').disabled=busy||t.up===0
  $('upMore').disabled=busy||t.up===length
  $('earlier').disabled=busy||t.flash===null||t.flash===0
  txt('earlier',t.flash?'提前 '+Math.min(7,t.flash)+' 步闪':'提前闪避')
}
function paint(){
  track.draw(ctx)
  const s=track.state,r=track.report(),t=track.tick
  const playing=mode==='live'||mode==='replay'
  txt('mode',mode==='live'?'B　你在操作':selected.toUpperCase()+'　'+(mode==='ready'?'转弯处':mode==='replay'?'回看中':mode==='paused'?'停在这里':s.status==='lost'?'挑战失败':'片段结束'))
  txt('life','♥ '+s.hp+' 心')
  txt('score',s.score+' / '+s.target+' 枚')
  $('seek').value=t
  txt('time',t+' / '+length+' 步')
  txt('pressed',t?direction(r.mask):'→ 转弯前')
  const e=r.events.at(-1)
  let msg=t===0?'从这里接手，向上闪过追兵':e?'第 '+e.tick+' 步'+events[e.name]:'追兵靠近，准备闪避'
  if(mode==='live'&&live.flash===null&&!e)msg='现在可按闪避'
  if(mode==='done'){
    const hit=r.events.find(v=>v.name==='hit')
    msg=s.status==='lost'?'两心耗尽，再试一次':hit?'第 '+hit.tick+' 步掉心 · '+(s.score>start.score?'拿到风能':'未拿到风能'):s.score>start.score?'保住两心，拿到风能':'保住两心，错过风能'
  }
  txt('cue',msg)
  txt('play',mode==='live'?'操作中':mode==='replay'?'Ⅱ 暂停':mode==='paused'?'▶ 继续':mode==='ready'&&!b?'▶ 看示范':'▶ 重播 '+selected.toUpperCase())
  $('up').classList.toggle('active',playing&&!!(r.mask&4))
  $('dash').classList.toggle('active',playing&&!!(r.mask&16))
}
function stop(){
  cancelAnimationFrame(frame)
  owner=null
}
function reset(){
  stop()
  a=original.a;b=original.b
  ra=report(a);rb=b?report(b):null
  selected=b?'b':'a'
  mode='ready';track=begin()
  txt('saved','')
  update();paint()
}
function finish(){
  stop()
  if(mode==='live'){
    const saved=validate(live)
    // Do not turn a dropped animation frame or abandoned press into a result.
    const result=report(saved)
    if(JSON.stringify(result)!==JSON.stringify(track.report()))throw Error('输入未能复算')
    b=saved;rb=result
    selected='b'
  }
  mode='done'
  update();paint()
}
function advance(now){
  const target=Math.min(length,offset+Math.floor(Math.max(0,now-origin)*rate*hz/1000))
  const plan=mode==='live'?live:current()
  while(track.tick<target&&track.state.status==='playing')track.step(plan)
  if(track.tick===length||track.state.status!=='playing')finish()
  else paint()
}
function animate(now){
  if(mode!=='live'&&mode!=='replay')return
  advance(now)
  if(mode==='live'||mode==='replay')frame=requestAnimationFrame(animate)
}
function play(next){
  mode=next
  offset=track.tick;origin=performance.now()
  update();paint()
  frame=requestAnimationFrame(animate)
}
function watch(id){
  if(mode==='live')return
  const stage=document.querySelector('.stage')
  if(stage.getBoundingClientRect().top<0)stage.scrollIntoView({block:'start'})
  stop();selected=id;track=begin()
  play('replay')
}
function pause(){
  stop();mode='paused';paint()
}
$('play').onclick=()=>{
  if(mode==='replay')pause()
  else if(mode==='paused'&&track.tick<length&&track.state.status==='playing')play('replay')
  else watch(selected)
}
$('seek').oninput=()=>{
  if(mode==='live')return
  stop()
  track=run(current(),Number($('seek').value))
  mode=track.tick>=length||track.state.status!=='playing'?'done':'paused'
  paint()
}
$('speed').onclick=()=>{
  if(mode==='replay'){offset=track.tick;origin=performance.now()}
  rate=rate===.25?1:.25
  txt('speed',rate===.25?'¼ 倍慢放':'1 倍原速')
}
$('a').onclick=()=>watch('a')
$('b').onclick=()=>watch('b')
function change(patch,replay=false){
  if(mode==='live')return
  stop()
  b=validate({...(b||a),...patch});rb=report(b);selected='b'
  txt('saved','')
  if(replay)watch('b')
  else{mode='done';track=run(b);update();paint()}
}
$('earlier').onclick=()=>change({flash:Math.max(0,(b||a).flash-7)},true)
$('omit').onclick=()=>change({flash:(b||a).flash===null?a.flash??9:null})
$('pin').onclick=()=>{
  if(mode==='live'||!b)return
  stop()
  a=b;ra=rb;b=null;rb=null;selected='a'
  mode='ready';track=begin();update();paint()
  txt('diff','刚才的 B 已成为 A。现在可只改一个时机再试。')
  txt('saved','')
}
$('restore').onclick=reset
for(const field of ['up','flash']){
  const el=$(field==='up'?'upTime':'flash')
  el.oninput=()=>change({[field]:Number(el.value)})
  for(const [suffix,step] of [['Less',-1],['More',1]])$(field+suffix).onclick=()=>change({[field]:Number(el.value)+step})
}
function launch(source){
  if(mode==='live')return
  stop()
  live={up:length,flash:null}
  track=begin();owner=source;selected='b'
  txt('saved','')
  play('live')
}
function release(source){
  if(mode!=='live'||owner!==source)return
  advance(performance.now())
  if(mode==='live'){live.up=track.tick;owner=null}
}
function flash(){
  if(mode!=='live'){txt('cue','先按住上行，再点闪避');return}
  if(live.flash!==null)return
  advance(performance.now())
  if(mode==='live')live.flash=track.tick
}
function abort(){
  if(mode==='replay')pause()
  else if(mode==='live'){
    stop();selected=b?'b':'a';mode='ready';track=begin();update();paint()
    txt('cue','本次已取消，先前结果保留')
  }
}
$('cancel').onclick=abort
for(const id of ['up','dash']){
  const el=$(id)
  el.oncontextmenu=e=>e.preventDefault()
  el.onpointerdown=e=>{
    if(e.button!==0)return
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    if(id==='up')launch(e.pointerId)
    else flash()
  }
  el.onpointerup=e=>{if(id==='up')release(e.pointerId)}
  el.onpointercancel=el.onlostpointercapture=e=>{if(id==='up'&&owner===e.pointerId)abort()}
}
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='Escape'){abort();return}
  if(e.target.type==='range'&&mode!=='live'&&e.code!=='KeyW')return
  if(e.code==='ArrowUp'||e.code==='KeyW'){
    e.preventDefault()
    if(!e.repeat)launch(e.code)
  }
  if(e.code==='Space'&&mode==='live'){e.preventDefault();if(!e.repeat)flash()}
})
window.addEventListener('keyup',e=>release(e.code))
window.addEventListener('blur',abort)
document.addEventListener('visibilitychange',()=>{if(document.hidden)abort()})
function download(filename,type,data){
  const url=URL.createObjectURL(new Blob([data],{type}))
  const link=document.createElement('a')
  link.href=url;link.download=filename
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}
$('save').onclick=()=>{
  const copy={a:validate(a),b:b&&validate(b)}
  const marker=/<script type="application\/json" id="takes">[^<]*<\/script>/
  if(!marker.test(base))throw Error('找不到按键记录')
  const html=base.replace(marker,()=>'<script type="application/json" id="takes">'+JSON.stringify(copy)+'<\/script>')
  download('night-run-091.html','text/html;charset=utf-8',html)
  txt('saved','已请求下载。打开新文件可从同一弯道再改。')
}
$('trace').onclick=()=>{
  const record=t=>t?{input:t,...report(t)}:null
  download('night-run-091.json','application/json',JSON.stringify({
    format:'zaochang/turn/1',...episode,hz,cut,length,keys:{left:1,right:2,up:4,action:16},a:record(a),b:record(b)
  },null,2))
}
reset()

