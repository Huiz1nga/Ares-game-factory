// 仅供本地试片。原场景函数直接取自对应交付版本，未重写玩法。
const rescueGames={survive:function createScene(config) {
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
},
sport:function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='sport'||!['alpine','dusk','ink','neon'].includes(world)||
     !['flow','snap','weight'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
     !['easy','normal','hard'].includes(difficulty)||!Number.isInteger(seed)||seed<1||seed>9999||
     ![3,5,7].includes(target))throw new TypeError('球场配置有误')
  const {min,max,abs,PI,cos,sin,hypot,sqrt,floor,exp,sign}=Math,TAU=PI*2
  const clamp=(x,a,b)=>max(a,min(b,x)),mix=(a,b,k)=>a+(b-a)*k
  const soccer=pattern==='sweep',tennis=pattern==='switch',golf=pattern==='pulse'
  const ink=world==='ink',city=world==='neon',snow=world==='alpine',sand=world==='dusk'
  const easy=difficulty==='easy',hard=difficulty==='hard',lives=easy?4:hard?2:3
  const [speed,drive,brake,rate,aid]={
    flow:[5.8,9,15,.68,.42],snap:[7.3,28,32,.86,.58],weight:[6.2,4.9,6,.56,.52]
  }[feel]
  const g=9.81,friction=7,ballR=soccer?.12:tennis?.057:.078
  const goalHalf=easy?4.4:hard?3.68:4.02,bar=2.58
  const wallHalf=easy?1.43:hard?2:1.72
  const cupRadius=easy?1.1:hard?.68:.89
  const receiveRadius=(easy?1.56:hard?.91:1.22)+(feel==='flow'?.09:0)
  const contactWidth=(easy?.23:hard?.125:.178)+(feel==='flow'?.04:0)
  function random(k){
    let n=Math.imul(seed,0x9e3779b1)^Math.imul(k,0x85ebca6b)
    return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
  }
  const first=random(596)()>.5?1:-1
  let s,goal
  function change(phase){s.phase=phase;s.age=0}
  function position(x,z,y){return {x,z,y}}
  function setup(){
    const r=random(991+s.attempt*43),side=first*(s.attempt%2?-1:1)
    s.aim=0;s.velocity=0;s.power=0;s.powerDir=1;s.launch=null;s.trail=[]
    s.player=0;s.rival=0;s.reply=0;s.progress=0;s.bounced=false;s.rebound=null
    if(soccer){
      const length=18+r()*3.4,from=(r()-.5)*1.8,aim=side*(2.55+r()*.44)
      goal={length,from,aim,side,wall:from*.55,wallZ:length*.45,wallHalf,goalHalf,bar,
        power:.60+(length-19.6)*.03,margin:easy?.17:hard?.095:.136}
      s.rival=-side*(1.15+r()*.48)
      s.ball=position(from,0,ballR)
      change('aim')
    }else if(golf){
      const length=12.4+r()*5.1,x=side*(2.6+r()*2.05)
      const bend=(r()<.5?-1:1)*(.36+r()*(hard?.9:.47))
      const power=(sqrt(2*friction*length)-7)/12
      const width=(sqrt(2*friction*length)-sqrt(2*friction*(length-cupRadius)))/12
      goal={length,x,bend,side,aim:x-bend,power,margin:width*.58,cupRadius,
        capture:sqrt(2*friction*cupRadius)*1.16,
        sand:[{x:-side*(2.68+r()),z:length*.47,rx:1.6,rz:1.78},
          {x:side*5.91,z:length*.66,rx:1.62,rz:2.03}]}
      s.ball=position(0,0,ballR)
      change('aim')
    }else{
      const receive=side*(2.92+r()*1.12),cross=easy||s.attempt%3!==2
      const open=cross?-side:side
      const from=-open*(2.15+r()*.6)
      const duration=(easy?1.94:hard?1.36:1.67)+.12*r()
      goal={length:22,from,receive,side,open,aim:receive,aimReturn:open*3.92,
        duration,bounce:duration*.745,reach:receiveRadius,window:contactWidth}
      s.rival=from
      s.ball=position(from,22,2.22)
      change('ready')
    }
  }
  function reset(){
    s={status:'playing',score:0,hp:lives,attempt:0,shots:0,time:0,tick:0,
      action:false,phase:'',age:0,last:null}
    setup()
  }
  reset()
  function finish(ok,reason){
    if(ok)s.score++;else s.hp--
    s.attempt++
    s.last={ok,reason,tick:s.tick,attempt:s.attempt,score:s.score,hp:s.hp,
      x:s.ball.x,y:s.ball.y,z:s.ball.z,aim:s.aim,power:s.power,reply:s.reply}
    change('result')
    if(s.score===target||!s.hp){
      s.status=s.score===target?'won':'lost'
      s.age=.32
    }
  }
  function steer(dt,direction){
    const limit=tennis?5.4:6.5
    const key=tennis?'player':'aim'
    s.velocity=mix(s.velocity,direction*speed,1-exp(-(direction?drive:brake)*dt))
    if(abs(s.velocity)<.004)s.velocity=0
    s[key]=clamp(s[key]+s.velocity*dt,-limit,limit)
    if(abs(s[key])>=limit)s.velocity=0
  }
  function trace(){
    s.trail.push({...s.ball})
    if(s.trail.length>15)s.trail.shift()
  }
  function charge(dt){
    // 穿过绿段边缘的那一帧也按剩余时间减速，保证窄窗口的实得时间。
    const slow=golf?aid*.31:aid
    const distance=(goal.power-s.power)*s.powerDir
    const approach=clamp(distance-goal.margin,0,dt*rate)
    const within=clamp(distance+goal.margin-approach,0,(dt*rate-approach)*slow)
    s.power+=s.powerDir*(dt*rate-within*(1/slow-1))
    if(s.power>1){s.power=2-s.power;s.powerDir=-1}
    if(s.power<0){s.power=-s.power;s.powerDir=1}
  }
  // 定点球的侧旋产生恒定横向加速度。纵向速度和仰角由松开时的蓄力共同决定。
  function shot(power,aim){
    if(soccer){
      const vz=15+13*power,vy=4.22+power*2.64
      const duration=goal.length/vz,curve=aim*.535
      return {duration,vz,vy,vx:(aim-goal.from+4*curve)/duration,ax:-8*curve/(duration*duration)}
    }
    const vz=7+12*power,duration=vz/friction
    return {duration,vz,range:vz*duration/2,slope:aim/goal.length}
  }
  function flight(t,a){
    if(soccer)return position(goal.from+a.vx*t+.5*a.ax*t*t,a.vz*t,ballR+a.vy*t-g*t*t/2)
    const z=a.vz*t-.5*friction*t*t
    return position(a.slope*z+goal.bend*(z/goal.length)**2,z,ballR)
  }
  function sandAt(p){
    return goal.sand.some(o=>((p.x-o.x)/o.rx)**2+((p.z-o.z)/o.rz)**2<=1)
  }
  function kick(dt){
    const a=s.launch,t=min(s.age,a.duration),prev=s.ball
    s.ball=flight(t,a)
    if(s.ball.y<ballR){
      s.ball=flight(2*a.vy/g,a)
      return finish(false,'short')
    }
    // 对防守线做交点判定，和帧内的轨迹绘制无关。
    if(prev.z<goal.wallZ&&s.ball.z>=goal.wallZ){
      const p=flight(goal.wallZ/a.vz,a)
      if(abs(p.x-goal.wall)<=wallHalf+ballR&&p.y<=2.34+ballR){
        s.ball=p
        return finish(false,'wall')
      }
    }
    if(t>.18){
      const maxStep=dt*(hard?2.35:easy?1.24:1.77)
      s.rival+=clamp(s.aim-s.rival,-maxStep,maxStep)
    }
    if(t<a.duration)return
    if(abs(s.ball.x)>goalHalf-ballR)return finish(false,'wide')
    if(s.ball.y>bar-ballR)return finish(false,'high')
    if(abs(s.ball.x-s.rival)<(hard?1.48:1.26)&&s.ball.y<2.24)return finish(false,'saved')
    finish(true,'goal')
  }
  function putt(){
    const a=s.launch,t=min(s.age,a.duration),old=s.ball,p=flight(t,a)
    // 球段到洞心的最近点与即时滚速共同判定；过快会越过杯口。
    const dx=p.x-old.x,dz=p.z-old.z
    const k=clamp(((goal.x-old.x)*dx+(goal.length-old.z)*dz)/(dx*dx+dz*dz||1),0,1)
    const d=hypot(old.x+k*dx-goal.x,old.z+k*dz-goal.length)
    const vz=max(0,a.vz-friction*t)
    s.ball=p
    if(sandAt(p))return finish(false,'sand')
    if(d<cupRadius&&vz<=goal.capture){
      s.ball=position(goal.x,goal.length,-.09)
      return finish(true,'cup')
    }
    if(p.z>goal.length+2.5||abs(p.x)>7.25)return finish(false,'over')
    if(t>=a.duration)finish(false,p.z<goal.length-cupRadius?'short':p.z>goal.length+cupRadius?'over':'wide')
  }
  function incoming(t){
    const f=t/goal.duration,b=goal.bounce,u=t-b
    const h0=2.22,vy=(ballR-h0+g*b*b/2)/b
    const y=u<=0?h0+vy*t-g*t*t/2:ballR+(g*b-vy)*.72*u-g*u*u/2
    return position(mix(goal.from,goal.receive,f),22*(1-f),max(ballR,y))
  }
  function contact(){
    return s.phase==='receive'&&abs(s.age-goal.duration)<=contactWidth
  }
  function returnBall(side){
    s.shots++;s.reply=side||-goal.side
    const start={...s.ball}
    const t=1.09
    const x=s.reply*(3.8+.45*(s.age-goal.duration)/contactWidth)
    s.rebound={start,duration:t,vx:(x-start.x)/t,vz:(20.35-start.z)/t,
      vy:(ballR-start.y+g*t*t/2)/t}
    s.trail=[];change('return')
  }
  function rally(dt,dir,press){
    if(s.phase==='ready'){
      if(!dir&&!press)return
      change('serve')
    }
    if(s.phase==='serve'||s.phase==='receive')steer(dt,dir)
    if(s.phase==='serve'){
      s.ball.y=2.22+sin(PI*min(1,s.age/.54))*.74
      if(s.age>=.54){s.ball=incoming(0);change('receive')}
    }else if(s.phase==='receive'){
      trace()
      s.ball=incoming(s.age);s.bounced=s.age>=goal.bounce
      s.progress=s.age/goal.duration
      if(press){
        if(s.age<goal.duration-contactWidth)return finish(false,'early')
        if(!contact())return finish(false,'late')
        if(abs(s.ball.x-s.player)>receiveRadius)return finish(false,'reach')
        return returnBall(dir)
      }
      if(s.age>goal.duration+contactWidth)finish(false,'late')
    }else if(s.phase==='return'){
      trace()
      const a=s.rebound,t=min(s.age,a.duration),old=s.ball
      s.ball=position(a.start.x+a.vx*t,a.start.z+a.vz*t,a.start.y+a.vy*t-g*t*t/2)
      if(old.z<11&&s.ball.z>=11&&s.ball.y<.98)return finish(false,'net')
      const maxStep=(hard?3.85:easy?2.28:3.2)*dt
      if(t>.16)s.rival+=clamp(s.ball.x+a.vx*(a.duration-t)-s.rival,-maxStep,maxStep)
      if(t>=a.duration){
        if(abs(s.ball.x)>4.99)return finish(false,'wide')
        const clear=abs(s.ball.x-s.rival)>1.16
        finish(clear,clear?'winner':'caught')
      }
    }
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    const down=!!input.action,press=down&&!s.action,release=!down&&s.action
    s.action=down;s.tick++;s.time+=dt;s.age+=dt
    const dir=Number(!!input.right)-Number(!!input.left)
    if(s.phase==='result'){
      if(s.age>=.93)setup()
      return
    }
    if(tennis)return rally(dt,dir,press)
    if(s.phase==='aim'||s.phase==='charge'){
      steer(dt,dir)
      if(press){s.power=0;s.powerDir=1;change('charge')}
      if(s.phase==='charge'){
        if(release){
          s.shots++;s.launch=shot(s.power,s.aim);s.velocity=0
          change('swing')
        }else charge(dt)
      }
    }else if(s.phase==='swing'){
      if(s.age>=.18)change('flight')
    }else if(s.phase==='flight'){
      trace()
      if(soccer)kick(dt)
      else putt()
    }
  }
  const feedback={goal:'绕过人墙，进球！',cup:'进洞了！',winner:'打到空当，得分！',
    short:'力度小了，等到绿区再松开。',high:'越过横梁，少蓄一点力。',wide:'偏了，先对准亮圈。',wall:'被挡住了，瞄向球门亮圈。',
    saved:'被扑出，瞄向另一侧。',sand:'陷入沙坑，对准旗杆下的圆。',over:'滚远了，早点松开。',early:'早了，等球弹起再挥拍。',
    late:'晚了，脚下变绿时挥拍。',reach:'离球太远，先跑到接球圈。',net:'触网了，等反弹后挥拍。',caught:'被接住了，打向发光半场。'}
  const sideText=x=>x>0?'右':'左'
  const aligned=()=>tennis?abs(s.player-goal.receive)<=receiveRadius*.78:
    abs(s.aim-goal.aim)<=(soccer?(hard?.30:.52):cupRadius*.46)
  function hint(){
    if(s.phase==='result')return feedback[s.last.reason]
    if(tennis){
      if(s.phase==='return')return '看球能否越过对手。'
      const key=goal.open===-goal.side?'松方向再击球':sideText(goal.open)+'键和击球一起按'
      if(contact())return key+'！'
      return aligned()?'等圈变绿，'+key+'。':'向'+sideText(goal.receive-s.player)+'跑到圈，变绿时击球。'
    }
    if(s.phase==='swing'||s.phase==='flight')return soccer?'看弧线能否绕过人墙。':'看球滚向洞口。'
    if(s.phase==='charge'){
      if(!aligned())return '按住，向'+sideText(goal.aim-s.aim)+'微调到亮圈。'
      if(abs(s.power-goal.power)<=goal.margin)return '现在松开！'
      return s.power>goal.power?'按住等指针回到绿区。':'按住蓄力，进绿区松开。'
    }
    if(aligned())return '瞄准了，按住蓄力，绿区松开。'
    return '向'+sideText(goal.aim-s.aim)+'瞄'+(soccer?'球门亮圈':'旗杆')+'，按住到绿区松开。'
  }
  function snapshot(){
    const {status,score,time,tick,phase,age,attempt,hp,shots,player,rival,aim,velocity,
      power,powerDir,progress,bounced,reply}=s
    const pending=phase==='aim'||phase==='charge'
    const forecast=pending?shot(phase==='aim'?goal.power:power,aim):null
    return {status,score,target,hint:hint(),pattern,time,tick,phase,age,attempt,hp,maxHp:lives,shots,
      player,rival,aim,velocity,brake,aimTarget:goal.aim,aligned:aligned(),power,powerDir,
      green:tennis?null:[goal.power-goal.margin,goal.power+goal.margin],
      distance:goal.length,ball:{...s.ball},landing:forecast?flight(forecast.duration,forecast):null,
      goal:soccer?{half:goalHalf,height:bar,wallX:goal.wall,wallZ:goal.wallZ,wallHalf}:null,
      hole:golf?{x:goal.x,z:goal.length,radius:cupRadius,bend:goal.bend,sand:goal.sand.map(o=>({...o}))}:null,
      receive:tennis?{x:goal.receive,open:goal.open,duration:goal.duration,window:contactWidth,
        radius:receiveRadius,canSwing:contact(),inReach:abs(s.ball.x-player)<=receiveRadius,progress,bounced,reply}:null,
      last:s.last?{...s.last}:null}
  }


  // 摄影机固定在球员后方，所有地面标线、落点、影子和人体比例共用投影。
  let c,backdrop
  const bottom=tennis?416:423,far=tennis?159:soccer?199:184
  const zoom=soccer?64:tennis?59:54,q=tennis?1.02:soccer?.94:.82
  const navy='#12233c',white='#fffdeb',mint='#4dfbba',yellow='#ffce41',red='#ff6357'
  const pitchLine=city?'#72faff':ink?'#fcf8da':'#ebffed'
  function project(x,z,y=0){
    const t=z/goal.length,k=1/(1+q*t),p=zoom*k
    return [480+p*x,bottom-(bottom-far)*(1+q)*t*k-p*y,p]
  }
  function clipPoint(x,z,y=0){
    const p=project(x,z,y)
    return [p[0],p[1]]
  }
  function grad(x,y,u,v,...colors){
    const g=c.createLinearGradient(x,y,u,v)
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
    return g
  }
  const vertical=(a,b,...colors)=>grad(0,a,0,b,...colors)
  function rect(z,x,y,w,h){c.fillStyle=z;c.fillRect(x,y,w,h)}
  function paint(f,e,t){
    if(f){c.fillStyle=f;c.fill()}
    if(e){c.lineWidth=t||1;c.strokeStyle=e;c.stroke()}
  }
  function traceLine(p){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  }
  function poly(z,...p){traceLine(p);c.closePath();paint(z)}
  function line(z,t,...p){traceLine(p);paint(null,z,t)}
  function oval(z,x,y,w,h=w,a=0,e=null,t=1){
    c.beginPath();c.ellipse(x,y,w,h,a,0,TAU);paint(z,e,t)
  }
  function box(z,x,y,w,h,r,e=null,t=1){
    c.beginPath();c.roundRect(x,y,w,h,r);paint(z,e,t)
  }
  function arc(z,t,x,y,r,a,b){
    c.beginPath();c.arc(x,y,r,a,b);paint(null,z,t)
  }
  function glow(col,x,y,w,opacity){
    const g=c.createRadialGradient(x,y,0,x,y,w)
    g.addColorStop(0,col);g.addColorStop(1,col+'00')
    c.save();c.globalAlpha*=opacity;rect(g,x-w,y-w,2*w,2*w);c.restore()
  }
  function star(z,x,y,w){
    poly(z,x,y-w,x+w*.26,y-w*.25,x+w,y,x+w*.24,y+w*.24,x,y+w,x-w*.25,y+w*.25,x-w,y,x-w*.24,y-w*.25)
  }
  function courtLine(z,w,...points){
    const a=[]
    for(let i=0;i<points.length;i+=2)a.push(...clipPoint(points[i],points[i+1]))
    line(z,w,...a)
  }
  function patch(z,x,a,w,b){
    poly(z,...clipPoint(x,a),...clipPoint(x+w,a),...clipPoint(x+w,b),...clipPoint(x,b))
  }
  function circle(x,z,rx,rz,fill,edge,w=2){
    const p=[]
    for(let i=0;i<48;i++){
      const a=i*TAU/48
      p.push(...clipPoint(x+rx*cos(a),z+rz*sin(a)))
    }
    traceLine(p);c.closePath();paint(fill,edge,w)
  }
  function skyline(){
    const r=random(717)
    const colors=city?['#151242','#7f388d','#eb6386']:sand?['#ca5367','#ffac4e','#ffe495']:
      snow?['#2a78bc','#92daf5','#ffedce']:['#afbfbb','#eee6cd','#f6e6c2']
    rect(vertical(0,far,...colors),0,0,960,540)
    const x=city?705:snow?213:ink?302:176,y=city?76:ink?52:65
    glow(ink?'#efb876':'#fff49c',x,y,170,.56)
    oval(ink?'#c84836':city?'#ffa381':'#fff6c6',x,y,city?50:ink?32:sand?46:35)
    if(city){
      for(let i=0;i<9;i++)rect('#a03480',x-50,y+i*5,100,1+i*.24)
      for(let i=0;i<153;i++)oval('#ffffff8b',r()*960,r()*96,.4+r()*.6)
      for(let j=0;j<2;j++)for(let i=-7;i<965;i+=25+j*9){
        const x=i+6*r(),y=21+j*37+r()*68,w=21+25*r(),col=r()<.46?'#fa71cd':'#74fafb'
        rect(j?'#151c46':'#3e2762',x,y,w,153)
        rect(col,x+1,y,w*.43,2)
        rect('#19163575',x+w*.78,y,w*.22,142)
        if(r()>.57){line('#272650',2,x+8,y,x+8,y-14);oval('#ffa7bc',x+8,y-14,2)}
        for(let v=y+6;v<165;v+=7)for(let k=x+3;k<x+w*.75;k+=6){
          if(r()<.5)rect(col+'c4',k,v,3.3,2)
        }
      }
      for(const x of [176,798]){
        poly('#141c45',x-22,172,x-1,8,x+2,8,x+21,172)
        for(let j=0;j<3;j++){
          oval('#26154e',x,45+j*9,19+j*4,7)
          oval('#50edff',x,43+j*9,18+j*4,2.4)
        }
        glow('#47e5ff',x,53,50,.53)
      }
    }else{
      for(let layer=0;layer<3;layer++){
        const tint=(snow?['#75a9c982','#4484b6','#30608b']:sand?['#d95b3a6e','#af483d','#83303b']:
          ['#67848680','#405f64ab','#1d4847b9'])[layer]
        for(let i=-88;i<1050;i+=67){
          const a=i+41*r(),b=11+layer*32+r()*60,w=67+r()*54
          if(snow){
            poly(tint,a-w,b+115,a-w*.28,b+18,a,b,a+w*.26,b+26,a+w,b+114)
            poly('#eaf8ff',a-w*.54,b+54,a-w*.28,b+18,a,b,a+w*.51,b+52,a+w*.23,b+41,
              a+w*.1,b+46,a,b+26,a-15,b+37,a-14,b+23)
            poly('#abcde5',a,b,a+w*.87,b+100,a+w*.3,b+51,a+w*.21,b+37)
            line('#fdfdff92',1,a,b+1,a-w*.62,b+72)
          }else if(sand){
            poly(tint,a-w,b+116,a-w*.54,b+44,a-w*.45,b+7,a+w*.32,b,a+w*.37,b+18,a+w*.55,b+58,a+w,b+109)
            poly('#ffb36577',a-w*.53,b+44,a-w*.43,b+7,a-w*.12,b+2,a-w*.32,b+69)
            for(let j=0;j<4;j++)line('#ffcf6769',1+r()*2,a-w*.45,b+13+j*9,a+w*.32,b+7+j*9)
          }else{
            const ridge=[]
            for(let j=-19;j<=19;j++)ridge.push(a+w*j/19,b+(j/19)**2*119+8*r())
            poly(tint,...ridge,a+w,b+148,a-w,b+148)
            for(let j=0;j<24;j++){
              const dx=(r()-.5)*w
              line('#f8efd236',1+r()*2,a+dx,b+12+32*abs(dx/w),a+dx-13,b+92+r()*28)
            }
          }
        }
        rect(vertical(54+layer*32,103+layer*32,'#fff5d800',sand?'#ffb95148':ink?'#faf1dade':'#e8faff8a'),0,54+layer*32,960,50)
      }
      for(let j=0;j<43;j++)oval(sand?'#ffd67b59':'#fffde55e',r()*960,21+r()*119,10+66*r(),1+r()*3)
      if(ink){
        for(let i=0;i<7;i++){
          const a=458+i*23,b=58-3*i
          line('#313532',2,a-7,b-5,a,b,a+6,b-7)
        }
        for(const x of [148,812]){
          const y=121
          for(let i=0;i<4;i++){
            const a=y-i*15,w=28-i*4
            rect('#253e36',x-w*.62,a,w*1.23,14);rect('#f4cf83',x-2,a+3,4,7)
            poly('#183738',x-w,a,x-w-5,a-7,x-w*.46,a-4,x,a-15,x+w*.48,a-4,x+w+6,a-7,x+w,a)
          }
          line('#273631',2,x,68,x,47)
        }
        for(let i=0;i<5900;i++)rect('#47321d18',r()*960,r()*140,1+r(),1)
      }
    }
  }
  function tree(x,y,z){
    c.save();c.translate(x,y);c.scale(z,z)
    poly('#4a3340',-3,0,1,-72,4,0)
    if(snow){
      for(let j=0;j<4;j++){
        const w=25-j*3,h=-11-j*13
        poly('#214463',-w,h,0,h-30,w,h,5,h-4,0,h+4)
        poly('#b2e6ef',-w,h-7,0,h-32,w,h-5,5,h-9,-7,h-5)
        poly('#f8fdff',-w,h-7,0,h-32,w*.7,h-11,2,h-17,-8,h-10,-6,h-13)
      }
    }else if(sand){
      for(let i=0;i<8;i++){
        c.save();c.translate(0,-63);c.rotate(PI*i/4)
        poly(i%2?'#253e42':'#38664a',0,0,24,-8,38,-2,41,7,28,1,28,5,6,3)
        line('#9db445',1.5,0,0,23,-4,31,0)
        c.restore()
      }
    }else{
      for(let j=0;j<5;j++){
        const u=sin(j*4.2)*22,v=-68+j*7
        line('#142f30',3,1,-33,u,v)
        for(let k=0;k<18;k++)oval(k%4?'#1b3e37':'#527562',u+sin(k*8)*13,v+cos(k*2.4)*5,6+sin(k)*4,3.2)
      }
    }
    c.restore()
  }
  function stands(){
    const r=random(821)
    const top=far-(tennis?44:66),bottom=far-12
    if(!city)for(const side of [0,1])for(let j=0;j<8;j++){
      const x=side?945-j*36:15+j*36
      tree(x,top+23+r()*20,.47+r()*.61)
    }
    if(city)for(const d of [-1,1]){
      poly('#8bffff28',480+d*401,47,480+d*309,42,480+120*d,171,480+210*d,176)
    }
    for(const side of [0,1]){
      const a=side?869:91
      line(navy,5,a,45,a,top)
      box(navy,a-39,36,78,27,6)
      for(let i=0;i<9;i++)for(let j=0;j<2;j++)oval('#fffada',a-32+8*i,43+j*12,3.2)
      glow('#ffffeb',a,49,54,city?.62:.34)
    }
    rect(city?'#171938':ink?'#204645':'#284762',0,top,960,far-top)
    rect('#aad4df',0,top,960,2)
    for(let row=0;row<(tennis?2:4);row++){
      const y=top+6+row*10
      for(let x=1;x<966;x+=8){
        const k=floor(r()*6),col=['#fbac64','#eb564f','#caf7e0','#345d91','#29c5c1','#c25474'][k]
        oval(navy,x,y+2,4.3,4.5)
        oval(col,x+r()*3,y+5,3.7,4)
        oval(r()<.5?'#f0ac72':'#ffdb9f',x+1,y,2.2,2.5)
      }
    }
    for(let i=0;i<9;i++){
      const x=i*110
      rect(i%2?city?'#48367c':'#18787b':city?'#34204a':'#184163',x,bottom-5,108,19)
      for(let j=0;j<4;j++)line('#dee7dd91',2,x+37+j*9,bottom+9,x+31+j*9,bottom+3,x+38+j*9,bottom-2)
    }
    rect(city?'#f47dca':'#fff2c1',0,far-4,960,3)
  }
  function turf(){
    const r=random(296)
    const palette=city?['#273b64','#161e3c']:ink?['#9eae86','#496e62']:
      sand?['#b7bd57','#518856']:['#74c787','#208363']
    rect(vertical(far-7,541,...palette),0,far-7,960,549-far)
    const len=goal.length
    if(tennis){
      const face=sand?['#e08c4d','#bd5637']:snow?['#438dcc','#215c98']:
        ink?['#709383','#24554f']:['#54308c','#28205a']
      patch(vertical(far,500,...face),-6.26,-.5,12.52,len+.48)
      patch('#f8f7ff12',-5.2,0,10.4,len)
      for(const d of [-1,1]){
        for(const w of [5,6.16])courtLine(pitchLine,3.4,w*d,0,w*d,len)
        courtLine(pitchLine,3,-5,11+d*6.5,5,11+d*6.5)
      }
      for(const z of [0,len])courtLine(pitchLine,3.4,-6.16,z,6.16,z)
      courtLine(pitchLine,3,0,4.5,0,17.5)
      for(const side of [-1,1]){
        const [x,y]=project(7.7*side,5)
        oval('#1b344559',x,y,32,9)
        box(city?'#f56bad':'#006b67',x-25,y-36,49,33,7,'#defff1',2)
        line('#f3eee2',3,x-12,y-19,x+12,y-19)
        for(let j=0;j<4;j++)oval('#ddf541',x-11+8*j,y-36,5)
      }
    }else{
      for(let i=-2;i<11;i++){
        patch(i%2?'#e3ffd40f':'#09333c12',-22,i*len/10,44,(i+1)*len/10)
      }
      if(soccer){
        courtLine(pitchLine,3.8,-11,len,11,len)
        courtLine(pitchLine,3,-7.1,len,-7.1,len-5,7.1,len-5,7.1,len)
        courtLine(pitchLine,3.4,-9.5,len,-9.5,5,9.5,5,9.5,len)
        const pts=[]
        for(let i=-24;i<=24;i++)pts.push(...clipPoint(i*.22,5-3.8*(1-(i/24)**2)))
        line(pitchLine,3,...pts)
        circle(0,len*.455,.15,.15,white,null)
      }else{
        for(const d of [-1,1]){
          const edge=[]
          for(let j=0;j<=43;j++){
            const z=len*(1.16-j*.032)
            edge.push(...clipPoint(d*(7.45+sin(j*.24)*.82),z))
          }
          const x=d===1?980:-25
          poly(city?'#184367':snow?'#4395b4':ink?'#446766':'#329d9f',...edge,x,548,x,137)
          line('#c4fbfc',5,...edge)
          for(let j=0;j<42;j++){
            const y=far+r()*279,a=d===1?960-115*r():100*r()
            line('#ffffff84',1+r(),a,y,a+14*r(),y-1)
          }
        }
        circle(goal.x,len,3.08,3.35,city?'#218687':'#85c757','#c2e78d',2.5)
        for(const pit of goal.sand){
          circle(pit.x,pit.z,pit.rx,pit.rz,'#f1ce8a','#835e47',4)
          circle(pit.x,pit.z,pit.rx*.84,pit.rz*.73,'#ffe7a6','#edca8b',2)
        }
        for(let j=-1;j<=1;j++)circle(0,j*.15,.99,.64,'#ffffff17',null)
      }
    }
    for(let j=0;j<4100;j++){
      const y=far+r()*(541-far),x=r()*960,u=(y-far)/351
      rect(j%2?'#fffcd516':'#13202c19',x,y,r()*(2+4*u),.5+r()*u*2)
    }
    if(!city){
      const shine=grad(50,176,682,540,'#fffbc322','#fffced00')
      poly(shine,5,far,237,far,761,540,428,540)
      poly(shine,266,far,325,far,915,540,736,540)
    }
  }
  function background(){
    if(!backdrop||backdrop.length!==goal.length){
      const surface=typeof OffscreenCanvas==='function'?new OffscreenCanvas(960,540):c.canvas.ownerDocument.createElement('canvas')
      surface.width=960;surface.height=540
      const out=c
      try{
        c=surface.getContext('2d');c.lineJoin='round';c.lineCap='round'
        skyline()
        if(!golf)stands()
        else{
          const r=random(233)
          rect(vertical(136,207,'#d3e9e000',city?'#625483':'#9cb986'),0,136,960,51)
          for(let i=0;i<22;i++){
            const x=r()*960
            if(!city)tree(x,150+r()*33,.45+r()*.64)
          }
          for(let i=0;i<38;i++){
            const x=i*27,y=167+r()*14
            oval(city?'#393665':'#417058',x,y,40,15)
            oval(city?'#595f9b':'#759657',x,y-4,30,10)
          }
        }
        turf()
        backdrop?.image.close?.()
        backdrop={length:goal.length,image:typeof surface.transferToImageBitmap==='function'?surface.transferToImageBitmap():surface}
      }finally{c=out}
    }
    c.drawImage(backdrop.image,0,0)
    if(!golf){
      for(let i=0;i<16;i++){
        const x=13+62*i,y=far-(tennis?41:59)+sin(i*2.2)*5
        const height=(s.last?.ok&&s.phase==='result'?29:14)+6*sin(s.time*5+i)
        line('#173250',2,x,y+18,x,y-height)
        poly(i%2?'#ffc756':'#ff6479',x,y-height,x+17+5*cos(s.time*4+i),y-height+6,x,y-height+13)
      }
    }
  }

  function net(){
    const z=11,a=project(-6.22,z),b=project(6.22,z),y=a[1]-.97*a[2]
    rect('#132c4357',a[0],y,b[0]-a[0],a[1]-y)
    for(let x=a[0];x<b[0];x+=8)line('#102442b8',1,x,y,x,a[1])
    for(let v=y;v<a[1];v+=7)line('#102442b8',1,a[0],v,b[0],v)
    for(const p of [a,b]){
      line(navy,10,p[0],a[1]+4,p[0],y-7)
      line('#67dbc2',2.5,p[0]-2,a[1],p[0]-2,y-7)
    }
    line(white,5,a[0],y-3,480,y+1,b[0],y-3)
    line(white,2.7,480,y,480,a[1])
  }
  function posts(){
    const [x,y,p]=project(-goalHalf,goal.length),w=p*goalHalf*2,h=p*bar
    const sway=s.phase==='result'&&s.last.ok?12*sin(s.age*14)*exp(-s.age*3):0
    poly('#1b34444b',x,y,x+19,y-17,x+w-19,y-17,x+w,y)
    poly('#d5ffff36',x,y,x,y-h,x+w,y-h,x+w,y)
    for(let i=0;i<=24;i++){
      const f=i/24,b=x+f*w,k=19+f*(w-38)+x
      line('#eaffffc5',1.25,b,y-h,k+sway*sin(f*PI),y-18,b,y)
    }
    for(let i=0;i<9;i++){
      const a=i/9,lineY=y-h+(h-18)*a
      line('#ffffffc0',1.15,x+19*a,lineY,480+sway,lineY+2,x+w-19*a,lineY)
    }
    line('#092c4999',10,x,y,x,y-h,x+w,y-h,x+w,y)
    line('#ffffff',6,x,y,x,y-h,x+w,y-h,x+w,y)
    for(const side of [1,-1]){
      const x=480+side*goalHalf*p
      line('#b8e1ec',4,x,y,x-side*19,y-16)
      line(white,4,x,y-h,x-side*19,y-16)
    }
    const a=project(goal.aim,goal.length,1.38)
    const pulsate=4*sin(s.time*4)
    glow('#40ffd8',a[0],a[1],49,.54)
    arc('#18455f',7,a[0],a[1],26+pulsate,0,TAU)
    arc(mint,4.8,a[0],a[1],26+pulsate,0,TAU)
    star(white,a[0],a[1],10)
  }
  function flag(){
    const [x,y]=project(goal.x,goal.length),t=sin(s.time*4)
    circle(goal.x,goal.length,cupRadius,cupRadius,'#182430',white,3)
    circle(goal.x,goal.length,cupRadius*1.47,cupRadius*1.47,null,'#fafaca',2)
    line('#15203e',6,x,y,x,y-76)
    line('#ffffff',3,x-1,y,x-1,y-76)
    for(let j=0;j<3;j++)line(red,3.1,x-1,y-6-j*23,x-1,y-16-j*23)
    poly('#ee2747',x,y-75,x+19,y-72+t*4,x+53,y-64+t*4,x+20,y-53+t*2,x,y-48)
    star('#fff7d1',x+15,y-63+t*2,7)
    oval('#fcdb4e',x,y-78,4)
  }
  function racket(hx,hy,angle){
    c.save();c.translate(hx,hy);c.rotate(angle)
    line('#1b2647',6,0,0,0,-16)
    line('#ebfcf1',2.6,0,-11,-8,-23)
    line('#ebfcf1',2.6,0,-11,8,-23)
    oval('#e2fff039',0,-33,12,17,0,navy,5)
    for(let i=-2;i<=2;i++){
      const h=15-i*i,w=10-i*i*.96
      line('#f0ffffbd',1,i*4,-33-h,i*4,-33+h)
      line('#f0ffffbd',1,-w,-33+i*5,w,-33+i*5)
    }
    oval(null,0,-33,12,17,0,'#f1ff8a',2.7)
    c.restore()
  }
  function athlete(x,z,role,n=0){
    const [u,v,p]=project(x,z),self=role==='you',wall=role==='wall',keeper=role==='keeper'
    const skin=n%2?'#bb7156':'#f1a36f',hair=n%2?'#231c37':'#392137'
    const top=self?'#ffc13c':keeper?'#32f3ab':'#fe5967'
    const low=self?'#f27024':keeper?'#099479':'#aa2553'
    const scale=p*(self?1.85:keeper?1.95:1.82)/104
    const run=self&&tennis?s.velocity/speed:0
    const win=s.phase==='result'&&s.last.ok,cheer=self&&win
    const air=wall&&s.phase==='flight'?max(0,1-abs(s.age/s.launch.duration-.46)*5):0
    const dive=keeper&&s.phase==='flight'?clamp((s.age-.34)*2,0,1):0
    const effort=!self?0:s.phase==='charge'?s.power:s.phase==='swing'?s.power*(1-min(1,s.age/.18)):0
    const swing=self&&s.phase==='flight'?min(1,s.age/.097)*max(0,1-max(0,s.age-.097)/.39):0
    const strike=self&&soccer?(s.phase==='swing'?(s.age/.18)**2:s.phase==='flight'?max(0,1-s.age/.11):0):0
    const hit=self&&tennis&&s.phase==='return'?max(0,1-s.age/.48):0
    const serve=!self&&tennis&&s.phase==='serve'?sin(PI*s.age/.54):0
    const take=tennis&&!self&&s.phase==='return'?min(1,s.age*1.7)*sign(s.reply):0
    const rhythm=sin(s.time*17)*run+sin(s.time*17)*take
    const hand=tennis&&self?goal.side:1
    c.save();c.translate(u,v);c.scale(scale,scale)
    oval('#0f243a45',14,2,39,8,.09)
    oval('#1524344f',1,0,22,5)
    c.translate(0,-air*17)
    if(tennis&&self)c.scale(hand,1)
    if(keeper)c.rotate(.82*dive*sign(s.aim||1))
    const lean=keeper?0:self&&golf?9:self&&soccer?4+effort*5:6*run*hand+take*7
    const bob=sin(s.time*3+n)*.9+abs(rhythm)*3
    const hip=[0,-45+bob+(golf?3:0)+effort*3]
    const neck=[lean,hip[1]-30+(golf?6:0)-air*3]
    function limb(a,b,w,color){
      line('#16223c',w+2.4,...a,...b)
      line(color,w,...a,...b)
    }
    for(const d of [-1,1]){
      const moving=self&&soccer&&d===1
      const leg=hip[0]+8*d,step=rhythm*d
      const ankle=moving?[15-31*effort+23*swing+12*strike,-5-17*effort-32*swing-6*strike]:
        [d*(14+4*abs(step)+keeper*3)+step*8,-5-10*max(0,step)]
      const knee=moving?[12-12*effort+10*swing,-23-13*swing]:
        [d*13+step*7+(golf?5:0),-23+bob-step*4]
      const cuff=[mix(leg,knee[0],.57),mix(hip[1],knee[1],.57)]
      limb([leg,hip[1]],knee,10,skin)
      limb(knee,ankle,8,white)
      limb([leg,hip[1]],cuff,13,self?'#14447b':'#28315b')
      line(self?'#146782':low,2.2,knee[0]-4,knee[1]+4,knee[0]+4,knee[1]+4)
      const a=ankle[0],b=ankle[1]
      oval('#142338',a+2,b+2,9,4.7,moving?-.44*swing:0)
      line(self?'#83ffdc':'#ffda71',2,a-4,b+4,a+9,b+3)
    }
    const [nx,ny]=neck
    const palms=[]
    for(const d of [-1,1]){
      const shoulder=[nx+13*d,ny+6]
      let elbow=[nx+21*d,ny+21],palm=[nx+24*d,ny+34]
      if(cheer){
        elbow=[nx+d*22,ny-7];palm=[nx+d*25,ny-22+6*sin(s.time*11)]
      }else if(keeper){
        elbow=[nx+27*d,ny+12-17*dive];palm=[nx+39*d,ny+7-22*dive]
      }else if(wall){
        elbow=[nx+17*d,ny+19];palm=[nx+3*d,ny+26]
      }else if(golf){
        elbow=[nx+8*d+6,ny+19]
        palm=[nx+11+7*effort-6*swing+d*2,ny+30-10*effort-18*swing]
      }else if(tennis){
        elbow=[nx+d*23+5*rhythm,ny+14-7*hit-16*serve]
        palm=[nx+d*(27+5*hit),ny+26-22*hit-30*serve-7*rhythm*d]
      }else{
        elbow=[nx+d*(22+6*effort),ny+14-9*swing];palm=[nx+d*(31+9*swing),ny+25-24*swing-8*effort]
      }
      palms.push(palm)
      limb(shoulder,elbow,9,top)
      limb(elbow,palm,7,skin)
      oval(keeper?white:skin,...palm,keeper?6.7:4.4,keeper?7:5,0,navy,1.1)
    }
    const hx=hip[0],hy=hip[1]
    box('#173559',hx-14,hy-4,28,12,4,navy,2)
    c.beginPath()
    c.moveTo(nx-15,ny+4);c.quadraticCurveTo(nx,ny-4,nx+15,ny+4)
    c.lineTo(hx+12,hy+1);c.lineTo(hx-12,hy+1);c.closePath()
    paint(vertical(ny,hy,top,low),navy,2)
    line(white,2.3,nx-12,ny+4,nx-5,ny+3)
    line(white,2.3,nx+5,ny+3,nx+12,ny+4)
    line('#ffffff9c',2,hx-11,hy-3,hx+10,hy-3)
    if(self){
      poly('#173758',nx-8,ny+10,nx+8,ny+10,nx,ny+25)
      star('#fcffde',nx,ny+15,5.5)
    }else line('#ffe9da',4.4,nx-11,ny+11,nx+11,ny+11)
    box(skin,nx-5,ny-7,10,11,4)
    const yy=ny-11
    oval(skin,nx,yy,10.3,12,0,navy,1.8)
    oval(skin,nx-10.4,yy+1,2.3,3)
    oval(skin,nx+10.4,yy+1,2.3,3)
    if(self){
      oval(hair,nx,yy-3,11.4,10.5)
      poly(hair,nx-9,yy,nx-11,yy-16,nx-5,yy-12,nx+4,yy-17,nx+11,yy-8,nx+7,yy+5)
      line('#6b4150',2,nx-7,yy-8,nx+1,yy-10)
      if(golf||tennis){
        oval('#1b5d86',nx,yy-9,12,7)
        box('#f4e9c4',nx-12,yy-7,29,4,2)
      }else line('#f36237',3.5,nx-10,yy-3,nx+10,yy-3)
    }else{
      oval(hair,nx,yy-8,10.6,6.2)
      line('#f2d9aa',2.6,nx-10,yy-5,nx+10,yy-5)
      oval(navy,nx-4,yy+1,1.4,2);oval(navy,nx+4,yy+1,1.4,2)
    }
    const [a,b]=palms[1]
    if(tennis)racket(a,b,self?1.53+effort*.38-hit*1.43:1.65-serve*1.73)
    if(golf){
      const dx=31+21*effort-57*swing,dy=32-48*effort-62*swing
      line(navy,3.4,a,b,a+dx,b+dy)
      line('#ecf7f2',1.8,a+1,b,a+dx+1,b+dy)
      line('#103249',7,a+dx-4,b+dy,a+dx+4,b+dy-1)
    }
    c.restore()
  }

  function arrow(x,y,d){
    const dx=sin(5*s.time)*4
    c.save();c.translate(x+dx*d,y);c.scale(d,1)
    for(const [col,w] of [[navy,12],[yellow,7]]){
      line(col,w,-18,0,15,0)
      line(col,w,4,-12,17,0,4,12)
    }
    c.restore()
  }
  function dotted(p,col,r=3.6){
    const [x,y]=project(p.x,p.z,p.y)
    oval(col,x,y,r,r,0,'#103035c9',1.7)
  }
  function guide(){
    const k=.5+.5*sin(5*s.time)
    if(tennis){
      if(s.phase!=='result'){
        circle(goal.aimReturn,20.35,1.04,1.42,'#1a5140',mint,4)
        star(yellow,...clipPoint(goal.aimReturn,20.35),14)
      }
      if(s.phase==='result'||s.phase==='return')return
      const hot=contact()&&abs(s.player-s.ball.x)<=receiveRadius
      const col=hot?mint:yellow
      const b=incoming(goal.bounce)
      circle(b.x,b.z,.56,.83,'#f5e67d3a',white,2)
      if(!s.bounced)for(let j=1;j<27;j++){
        const t=j*goal.duration/27
        if(s.phase==='receive'&&t<s.age)continue
        const p=incoming(t)
        dotted({...p,y:0},'#fffeb6',2.6)
      }
      circle(goal.receive,0,receiveRadius,1.13,hot?'#42ffb8ab':'#ffdd4a42',navy,8)
      circle(goal.receive,0,receiveRadius,1.13,null,col,5)
      circle(goal.receive,0,.35+.55*k,.33+.6*k,null,col,2.8)
      if(!aligned())arrow(...clipPoint(goal.receive,0,.6),sign(goal.receive-s.player))
      else if(hot)star(white,...clipPoint(goal.receive,0,.21),16)
      return
    }
    if(s.phase!=='aim'&&s.phase!=='charge')return
    const dir=sign(goal.aim-s.aim),match=aligned()
    const a=shot(s.phase==='aim'?goal.power:s.power,s.aim)
    const col=match?mint:'#fff1af'
    let end=flight(a.duration,a),blocked=false
    if(soccer){
      const block=flight(goal.wallZ/a.vz,a)
      if(abs(block.x-goal.wall)<=wallHalf+ballR&&block.y<=2.34+ballR){
        end=block;blocked=true
      }else if(end.y<ballR)end=flight(2*a.vy/g,a)
    }
    for(let j=1;j<28;j++){
      const p=flight(a.duration*j/28,a)
      if(p.z>end.z||p.z>goal.length+2.5||abs(p.x)>7.25)break
      if(golf&&sandAt(p)){blocked=true;end=p;break}
      dotted(p,col,3.6)
    }
    if(end.z<=goal.length+2.5&&abs(end.x)<=7.25){
      const [x,y]=project(end.x,end.z,end.y)
      if(blocked){
        for(const d of [-1,1]){
          line(navy,10,x-9,y-9*d,x+9,y+9*d)
          line(red,6,x-9,y-9*d,x+9,y+9*d)
        }
      }else{
        arc(navy,9,x,y,10,0,TAU);arc(col,5,x,y,10,0,TAU)
        oval(col,x,y,3)
      }
    }
    if(!match)arrow(...clipPoint((soccer?goal.from:0)+dir*1.75,3.8,.42),dir)
  }
  function drawBall(){
    const b=s.ball,[x,y,p]=project(b.x,b.z,b.y)
    const ground=project(b.x,b.z)[1]
    const radius=(tennis?10:soccer?14:10)*(.42+.58*p/zoom)
    if(s.phase==='result'&&s.last.reason==='cup')return
    oval('#0e214b78',x+2,ground,radius*1.15,4.4)
    c.save()
    for(let i=1;i<s.trail.length;i++){
      const a=s.trail[i-1],b=s.trail[i]
      c.globalAlpha=i/s.trail.length*.72
      line(tennis?'#fff760':white,radius*.85*i/s.trail.length+1,
        ...clipPoint(a.x,a.z,a.y),...clipPoint(b.x,b.z,b.y))
    }
    c.restore()
    if(contact()||s.phase==='flight'||s.phase==='return')glow(yellow,x,y,36,.47)
    c.save()
    c.translate(x,y);c.rotate(b.z*.85)
    const r=radius
    oval(tennis?'#e8ff2b':white,0,0,r,r,0,'#102038',2.6)
    if(soccer){
      for(let i=0;i<5;i++){
        c.rotate(TAU/5)
        line(navy,1.3,0,-r*.24,0,-r*.97)
        poly(navy,-r*.26,-r*.97,0,-r*.69,r*.26,-r*.97)
      }
      poly(navy,0,-r*.45,r*.42,-r*.1,r*.25,r*.38,-r*.25,r*.38,-r*.42,-r*.1)
    }else if(tennis){
      for(const d of [-1,1])arc('#fffdec',2,d*r*1.44,0,r,d>0?PI-.95:-.95,d>0?PI+.95:.95)
    }else{
      arc('#b9dbdc',3,0,0,r-2,.18,2.46)
      for(let i=-1;i<=1;i++)oval('#a6bdca',i*4,2,1)
    }
    c.restore()
  }


  // 绿段的外沿对应真实的力度或接球窗口，窄窗口单独放大，指针分段映射。
  function gauge(){
    const t=tennis?1:goal.power,h=tennis?contactWidth/goal.duration:goal.margin
    const top=tennis?1+h*1.32:1,span=max(.165,2*h/top)
    const start=clamp(t/top-span*.5,.08,.945-span),stop=start+span
    const raw=tennis?s.progress:s.power
    const fraction=clamp(raw<t-h?start*raw/(t-h):
      raw>t+h?stop+(1-stop)*(raw-t-h)/(top-t-h):start+span*.5*(1+(raw-t)/h),0,1)
    const hot=tennis?contact()&&abs(s.player-s.ball.x)<=receiveRadius:s.phase==='charge'&&aligned()&&abs(raw-t)<=h
    const message=s.phase==='result'?(s.last.ok?tennis?'好球！':soccer?'进球！':'进洞！':'失误'):
      tennis?s.phase==='return'?'反打':!aligned()?'跑到圈内':
        (goal.open===-goal.side?(hot?'击球！':'等绿击球'):sideText(goal.open)+(hot?' + 击球':'键反打')):
      s.phase==='flight'||s.phase==='swing'?(soccer?'射门':'推杆'):!aligned()?'左右瞄准':hot?'松开！':
        s.phase==='charge'?'等绿松开':'按住蓄力'
    box('#0f2039eb',83,463,794,57,27,'#ffffff54',2)
    for(let j=0;j<lives;j++){
      const x=165+(j-(lives-1)*.5)*32,y=491
      const col=j<s.hp?red:'#536379'
      oval(col,x-5.4,y-3.6,7);oval(col,x+5.4,y-3.6,7)
      poly(col,x-12,y,x,y+12,x+12,y)
      if(j<s.hp)oval('#ffcfb4',x-6,y-6,2)
    }
    const x=254,w=440,y=480
    box(grad(x,y,x+w,y,'#fff1ac','#ffc247','#ff6d46'),x,y,w,22,9)
    box('#164759',x+start*w-4,y-3,w*span+8,28,5)
    box(hot?'#91ffbf':mint,x+start*w,y-3,w*span,28,5)
    for(let j=1;j<20;j++)rect('#0e243c5c',x+j*w/20,y,1.8,6)
    const n=x+fraction*w
    box(white,n-5,y-9,10,40,4,navy,3)
    poly(white,n-10,y-12,n+10,y-12,n,y-1)
    const color=s.phase==='result'?s.last.ok?mint:red:hot?mint:yellow
    c.font='bold 30px "Microsoft YaHei",sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color
    c.fillText(message,781,492,146)
  }
  function cheer(){
    const [x,y]=project(s.ball.x,s.ball.z,max(0,s.ball.y))
    const t=s.age,r=random(22+s.attempt)
    c.save();c.globalAlpha=clamp(1.35-t*1.6,0,1)
    if(s.last.ok){
      for(let j=0;j<76;j++){
        const side=j%2?1:-1
        const u=480+side*(501-r()*t*565),v=368-(480+670*r())*t+725*t*t
        const col=[yellow,white,'#fc6096',mint][j%4]
        if(j%4)line(col,5,u,v,u+7*sin(j+t*6),v+10*cos(j+t*7))
        else star(col,u,v,9)
      }
      for(let i=0;i<11;i++){
        const a=i*TAU/11,l=22+t*(65+89*r())
        star(i%2?yellow:white,x+cos(a)*l,y+sin(a)*l,6+6*r())
      }
    }else{
      for(const d of [-1,1]){
        line(navy,13,x-15,y-15*d,x+15,y+15*d)
        line(red,8,x-15,y-15*d,x+15,y+15*d)
      }
    }
    c.restore()
  }
  function draw(ctx){
    c=ctx;c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.globalAlpha=1;c.lineCap='round';c.lineJoin='round'
      background()
      if(soccer){
        posts();athlete(s.rival,goal.length-.22,'keeper')
        for(let i=-1;i<=1;i++)athlete(goal.wall+i*wallHalf*.68,goal.wallZ,'wall',i+1)
      }else if(tennis){
        athlete(s.rival,21.4,'rival',1);net()
      }else flag()
      guide()
      athlete(soccer?goal.from-.56:golf?-1.02:s.player-goal.side*.72,-.25,'you')
      drawBall()
      if(s.phase==='result')cheer()
      gauge()
    }finally{ctx.restore();c=null}
  }
  return {step,draw,snapshot,reset}
},
logic:function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='logic'||!['ink','alpine','neon','dusk'].includes(world)||
    !['weight','flow','snap'].includes(feel)||!['pulse','switch','sweep'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||!Number.isInteger(seed)||seed<1||seed>9999||
    ![3,5,7].includes(target))throw new TypeError('空间机关配置有误')
  const {sin,cos,PI,min,max,floor,abs,hypot}=Math,tau=2*PI
  const mix=(a,b,t)=>a+(b-a)*t,limit=t=>min(1,max(0,t))
  const push=pattern==='sweep',plate=pattern==='switch',ice=pattern==='pulse'
  const snowy=world==='alpine',city=world==='neon',sand=world==='dusk',ink=world==='ink'
  const level=difficulty==='easy'?0:difficulty==='hard'?2:1
  const [delay,rate,duration]={flow:[20,10,7],snap:[14,7,4],weight:[27,15,11]}[feel]
  const cols=9,rows=5,all=Array.from({length:rows*cols},(_,i)=>i)
  const col=i=>i%cols,row=i=>floor(i/cols),id=(x,y)=>x+y*cols
  const distance=(a,b)=>abs(col(a)-col(b))+abs(row(a)-row(b))
  const dirs=['left','right','up','down'],deltas=[-1,1,-cols,cols]
  const next=(i,d)=>i+d<0||i+d>=all.length||distance(i,i+d)!==1?-1:i+d
  const span=(a,b)=>col(a)===col(b)?Math.sign(b-a)*cols:row(a)===row(b)?Math.sign(b-a):0
  function random(k){
    let n=(Math.imul(seed,0x85ebca6b)^Math.imul(k,0x9e3779b1))>>>0
    return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}
  }
  function shuffle(list,r){
    const out=list.slice()
    for(let i=out.length-1;i>0;i--){
      const j=floor(r()*(i+1)),v=out[i]
      out[i]=out[j];out[j]=v
    }
    return out
  }
  function stop(i,d,solid,slide){
    let to=i
    for(;;){
      const j=next(to,d)
      if(j<0||solid.has(j))return to
      to=j
      if(!slide)return to
    }
  }
  function distances(start,solid,slide=false){
    const dist=all.map(()=>Infinity),queue=[start]
    dist[start]=0
    for(let n=0;n<queue.length;n++){
      const i=queue[n]
      for(const d of deltas){
        const j=stop(i,d,solid,slide)
        if(dist[j]!==Infinity)continue
        dist[j]=dist[i]+1
        queue.push(j)
      }
    }
    return dist
  }
  // 生成时只接受存在一套不借助撤销的直推顺序的布局。游玩时任意箱都可以交给任意空灯座。
  function estimate(home,blocks,goals,walls){
    const pending=blocks.map((box,i)=>({box,goal:goals[i]}))
    let at=home,total=0
    while(pending.length){
      const solid=new Set([...walls,...pending.map(a=>a.box)])
      const dist=distances(at,solid)
      let best=null,cost=Infinity
      for(const p of pending){
        const d=span(p.box,p.goal),behind=next(p.box,-d)
        if(behind<0||!Number.isFinite(dist[behind]))continue
        if(stop(p.box,d,solid,true)!==p.goal)continue
        const steps=dist[behind]+distance(p.box,p.goal)
        if(steps<cost){best=p;cost=steps}
      }
      if(!best)return Infinity
      total+=cost
      at=best.goal-span(best.box,best.goal)
      pending.splice(pending.indexOf(best),1)
    }
    return total
  }
  function garden(r,simple){
    const boxes=[],goals=[]
    const sign=r()<.5?1:-1
    const border=sign>0?[0,8]:[8,0]
    for(const x of border.slice(0,target===3?1:2)){
      const y=1+floor(3*r())
      boxes.push(id(x?7:1,y));goals.push(id(x,y))
    }
    const xs=shuffle([2,3,4,5,6],r).slice(0,target-boxes.length)
    for(let j=0;j<xs.length;j++){
      const y=j<2?((j===0)===(sign===1)?4:0):(r()<.5?0:4)
      const gap=simple?2:1+floor(3*r())
      goals.push(id(xs[j],y))
      boxes.push(id(xs[j],y?4-gap:gap))
    }
    const reserved=new Set([...boxes,...goals])
    for(let i=0;i<boxes.length;i++){
      const d=span(boxes[i],goals[i])
      for(let j=boxes[i]-d;j!==goals[i];j+=d)reserved.add(j)
    }
    const open=shuffle(all.filter(i=>!reserved.has(i)),r)
    const walls=simple?[]:open.slice(0,2+2*level)
    const home=shuffle(all.filter(i=>!walls.includes(i)&&!boxes.includes(i)&&!goals.includes(i)),r)[0]
    const cost=estimate(home,boxes,goals,walls)
    return Number.isFinite(cost)?{home,boxes,goals,walls,gates:[],cost}:null
  }
  function doors(r,simple){
    const gates=shuffle([id(4,1),id(4,3)],r),divider=[id(4,0),id(4,2),id(4,4)]
    const field=all.filter(i=>col(i)!==4),a=shuffle(field,r)
    const walls=divider.concat(simple?[]:a.splice(0,1+2*level))
    const home=a.shift(),goals=[]
    let at=home,cost=0
    for(let i=0;i<target;i++){
      const dist=distances(at,new Set([...walls,gates[i%2]]))
      const candidates=shuffle(a.filter(j=>!goals.includes(j)&&dist[j]>=2&&dist[j]<=9&&
        ((col(at)>4)===(col(j)>4))===(i===0)),r)
      if(!candidates.length)return null
      at=candidates[0];goals.push(at)
    }
    at=home
    // 未轮到的踏板封闭，开启一个会立即切换山谷中的两座桥。
    for(let i=0;i<target;i++){
      const solid=new Set([...walls,gates[i%2],...goals.slice(i+1)])
      const dist=distances(at,solid)[goals[i]]
      if(!Number.isFinite(dist))return null
      cost+=dist;at=goals[i]
    }
    return {home,goals,walls,gates,boxes:[],cost}
  }
  function glade(r,simple){
    const cells=shuffle(all,r),walls=simple?[10,15,20,23,31,34]:cells.slice(0,5+2*level)
    const solid=new Set(walls)
    const home=cells.find(i=>!solid.has(i)&&col(i)>0&&col(i)<8&&row(i)>0&&row(i)<4)
    const goals=[]
    let at=home,cost=0
    for(let k=0;k<target;k++){
      const dist=distances(at,solid,true)
      const available=all.filter(j=>!goals.includes(j)&&j!==home&&dist[j]>=1&&dist[j]<=4)
      const preferred=available.filter(j=>dist[j]>=min(3,level+1)&&dist[j]<=2+level)
      const pool=preferred.length?preferred:available
      if(!pool.length)return null
      at=pool[floor(r()*pool.length)]
      cost+=dist[at];goals.push(at)
    }
    return {home,walls,goals,boxes:[],gates:[],cost}
  }
  function generate(){
    const make=push?garden:plate?doors:glade
    const r=random(push?139:plate?677:349)
    for(let i=0;i<192;i++){
      const plan=make(r,i>=160)
      if(plan)return plan
    }
    throw Error('未生成可行的机关路径')
  }
  const board=generate()
  const {home,walls,goals,gates}=board,stones=new Set(walls)
  const allowance=(ice?[9,5,2]:push?[20,12,7]:[16,9,4])[level]
  const budget=board.cost+allowance
  // 从每个灯座反推空棋盘上能进来的位置，保留能让余箱与余座一一配对的推法。
  function reach(targetCell){
    const q=[targetCell],seen=new Set(q)
    for(let i=0;i<q.length;i++)for(const d of deltas){
      const box=next(q[i],d)
      if(box<0||stones.has(box)||seen.has(box))continue
      const behind=next(box,d)
      if(behind<0||stones.has(behind))continue
      seen.add(box);q.push(box)
    }
    return seen
  }
  const pull=push?goals.map(reach):[]
  function assign(boxes,lit){
    const used=new Map()
    function pair(box,seen){
      for(let i=0;i<goals.length;i++){
        if(lit.includes(goals[i])||seen.has(i)||!pull[i].has(box))continue
        seen.add(i)
        if(!used.has(i)||pair(used.get(i),seen)){used.set(i,box);return true}
      }
      return false
    }
    return boxes.every(box=>pair(box,new Set()))
  }


  // 箱子各自可达，不保证角色还能走到下一推的背面。只接受至少有一次可继续推进的站位。
  function canContinue(at,boxes,lit){
    if(!boxes.length)return true
    const solid=new Set([...walls,...boxes]),dist=distances(at,solid)
    for(const box of boxes)for(const d of deltas){
      const start=next(box,-d),dest=next(box,d)
      if(!Number.isFinite(dist[start])||dest<0||solid.has(dest))continue
      const delivered=goals.includes(dest)&&!lit.includes(dest)
      const other=boxes.filter(i=>i!==box)
      if(!delivered)other.push(dest)
      if(assign(other,delivered?[...lit,dest]:lit))return true
    }
    return false
  }
  // 每一段的终点固定。对开关和滑道做反向广搜，区分绕远与完全回不去。
  function incomingCosts(){
    if(push)return []
    const stages=[]
    for(let k=target-1;k>=0;k--){
      const solid=new Set([...walls,...(plate?[gates[k%2],...goals.slice(k+1)]:[])])
      const incoming=all.map(()=>[])
      for(const i of all)if(!solid.has(i))for(const d of deltas){
        const j=stop(i,d,solid,ice)
        if(j!==i)incoming[j].push(i)
      }
      const q=[goals[k]],cost=all.map(()=>Infinity)
      cost[goals[k]]=stages[k+1]?.[goals[k]]??0
      for(let i=0;i<q.length;i++)for(const prev of incoming[q[i]]){
        if(cost[prev]!==Infinity)continue
        cost[prev]=cost[q[i]]+1;q.push(prev)
      }
      stages[k]=cost
    }
    return stages
  }
  const costs=incomingCosts()
  let s
  function needed(){
    if(push)return null
    return s.lit.length===target?0:costs[s.lit.length][s.player]
  }
  function reset(){
    s={status:'playing',tick:0,time:0,player:home,boxes:board.boxes.slice(),lit:[],history:[],
       event:null,notice:'',lastTick:-100,held:0,key:'',action:0,facing:'down',motion:null,presses:0,rewinds:0}
  }
  reset()
  const gate=()=>plate?gates[s.lit.length%2]:-1
  function preview(key){
    const d=deltas[dirs.indexOf(key)],from=s.player
    const to=stop(from,d,stones,ice)
    const answer={key,from,to,tiles:distance(from,to),pushTo:null,activate:null,block:null}
    const deny=why=>({...answer,block:why})
    if(to===from)return deny('wall')
    if(plate){
      if(to===gate())return deny('gate')
      const number=goals.indexOf(to)
      if(number>s.lit.length)return deny('order')
    }
    if(push&&s.boxes.includes(to)){
      const dest=next(to,d)
      if(dest<0||stones.has(dest)||s.boxes.includes(dest))return deny('occupied')
      const delivered=goals.includes(dest)&&!s.lit.includes(dest)
      answer.pushTo=dest
      if(delivered)answer.activate=dest
      const left=s.boxes.filter(k=>k!==to)
      if(!delivered)left.push(dest)
      const lit=delivered?[...s.lit,dest]:s.lit
      if(!assign(left,lit))return deny('corner')
      if(!canContinue(to,left,lit))return deny('trapped')
    }
    if(!push&&to===goals[s.lit.length])answer.activate=to
    return answer
  }
  const messages={wall:'前面没路，换个方向。',gate:'桥关着，走青色桥。',order:'踏板有顺序，先踩金色数字。',
    occupied:'只能推一个，先绕到另一侧。',corner:'会卡死，已挡住。换个方向推。',trapped:'会堵住余箱，换一侧推。',undo:'已撤回，步数也还给你了。',empty:'还没走过，方向键移动。',reset:'本局已重来。'}
  function record(type,move){
    s.lastTick=s.tick
    s.notice=messages[type]||''
    s.event={type,tick:s.tick,turn:s.history.length,score:s.lit.length,remaining:budget-s.history.length,
      key:move?.key??null,from:move?.from??s.player,to:s.player,tiles:move?.tiles??0,
      pushed:move?.pushTo??null,activated:move?.activate??null,closed:gate()}
  }
  function undo(){
    const prev=s.history.pop()
    if(!prev){record('empty');return}
    const from=s.player
    s.player=prev.player;s.boxes=prev.boxes;s.lit=prev.lit;s.facing=prev.facing;s.rewinds++
    s.motion={from,to:s.player,at:s.tick,frames:duration,undo:true}
    record('undo',{from,tiles:distance(from,s.player)})
  }
  function move(key){
    const m=preview(key)
    s.presses++
    if(m.block){s.facing=key;record(m.block,{key});return}
    s.history.push({player:s.player,boxes:s.boxes.slice(),lit:s.lit.slice(),facing:s.facing})
    s.player=m.to;s.facing=key
    if(m.pushTo!=null){
      const index=s.boxes.indexOf(m.to)
      if(m.activate!=null)s.boxes.splice(index,1)
      else s.boxes[index]=m.pushTo
    }
    if(m.activate!=null){s.lit.push(m.activate);s.held=0}
    s.motion={...m,at:s.tick,frames:duration+(ice?min(6,m.tiles-1):0)}
    record(m.activate!=null?'light':m.pushTo!=null?'push':ice?'slide':'move',m)
    if(s.lit.length===target)s.status='won'
    else if(s.history.length===budget)s.status='lost'
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.time+=dt;s.tick++
    if(input.action){
      s.action++;s.key='';s.held=0
      if(s.action===1)undo()
      if(s.action===48){
        const {tick,time}=s
        reset();s.tick=tick;s.time=time;s.action=48;record('reset')
      }
      return
    }
    s.action=0
    const key=dirs.find((k,i)=>input[k]&&!input[dirs[i^1]])||''
    if(key&&key===s.key)s.held++
    else{s.held=0;s.key=key}
    if(key&&(s.held===0||s.held>=delay&&(s.held-delay)%(rate+(ice?5:0))===0))move(key)
  }
  function hint(){
    if(s.status==='lost')return '步数用完，点重来换条路。'
    if(s.status==='won')return '灯全亮了！'
    if(s.action>12&&s.action<48)return '继续按住，重开本局。'
    if(s.notice&&s.tick-s.lastTick<77)return s.notice
    if(needed()===Infinity)return '到不了金圈，轻按撤销。'
    if(!push&&needed()>budget-s.history.length)return '步数不够了，轻按撤销换路。'
    if(budget-s.history.length<=2)return '只剩 '+(budget-s.history.length)+' 步，按撤销可回退。'
    if(push)return '推蓝箱入金圈，卡住按撤销。'
    if(plate)return '先踩 '+(s.lit.length+1)+' 号，桥会交替开。'
    return '滑到头才停，停在金圈上。'
  }
  function snapshot(){
    const {tick,time,status,player,facing,presses,rewinds}=s
    const turn=s.history.length,score=s.lit.length
    return {status,score,target,hint:hint(),tick,time,pattern,turn,presses,rewinds,player,home,facing,
      cols,rows,budget,remaining:budget-turn,minimumRemaining:needed()===Infinity?-1:needed(),canUndo:turn>0&&status==='playing',resetHold:s.action,
      boxes:s.boxes.slice(),goals:goals.slice(),walls:walls.slice(),lit:s.lit.slice(),
      gates:gates.slice(),closed:gate(),current:push?null:goals[score]??null,
      previews:status==='playing'?dirs.map(preview):[],last:s.event?{...s.event}:null,
      motionFrames:s.motion&&status==='playing'?max(0,s.motion.at+s.motion.frames-tick):0,
      repeatDelay:delay,repeatEvery:rate+(ice?5:0)}
  }


  // 场景和棋盘底纹只绘制一次。棋子、桥面和角色均按格号投影。
  const X=i=>152+82*col(i),Y=i=>140+72*row(i)
  const dark='#112736',cream='#fff8d8',gold='#ffce44',fresh='#70ffc6',rose='#ff6653'
  const tint=city?'#73f9ff':sand?'#fee9aa':ink?'#e6f5d4':'#d8ffff'
  let c,bg
  function grad(x,y,u,v,...stops){
    const g=c.createLinearGradient(x,y,u,v)
    stops.forEach((color,i)=>g.addColorStop(i/(stops.length-1),color))
    return g
  }
  const vert=(top,bottom,...stops)=>grad(0,top,0,bottom,...stops)
  function fill(a,b,w=1){
    if(a){c.fillStyle=a;c.fill()}
    if(b){c.strokeStyle=b;c.lineWidth=w;c.stroke()}
  }
  function rect(z,x,y,w,h){c.fillStyle=z;c.fillRect(x,y,w,h)}
  function box(z,x,y,w,h,r,edge=null,t=1){
    c.beginPath();c.roundRect(x,y,w,h,r);fill(z,edge,t)
  }
  function oval(z,x,y,w,h=w,angle=0,edge=null,t=1){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);fill(z,edge,t)
  }
  function points(p){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  }
  function line(z,w,...p){points(p);fill(null,z,w)}
  function poly(z,...p){points(p);c.closePath();fill(z)}
  function arc(z,w,x,y,r,a,b){
    c.beginPath();c.arc(x,y,r,a,b);fill(null,z,w)
  }
  function star(z,x,y,r){
    poly(z,x,y-r,x+r*.28,y-r*.27,x+r,y,x+r*.27,y+r*.26,
      x,y+r,x-r*.27,y+r*.25,x-r,y,x-r*.25,y-r*.27)
  }
  function text(str,x,y,size,color,width=460){
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    c.font='bold '+size+'px "Microsoft YaHei UI",sans-serif'
    c.fillText(str,x,y,width)
  }
  function halo(z,x,y,r,alpha=.64){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,z);g.addColorStop(1,z+'00')
    c.save();c.globalAlpha*=alpha;rect(g,x-r,y-r,2*r,2*r);c.restore()
  }
  function fir(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size)
    line('#234358',7,0,0,0,-54)
    for(let j=0;j<4;j++){
      const w=34-j*5,y=-13-j*17
      poly('#16455a',0,y-34,-w,y,-w*.48,y-2,-.76*w,y+3,0,y+9,w,y,w*.53,y-7,w*.74,y-5)
      poly('#337892',0,y-34,-w,y,0,y+6)
      poly('#ebfdff',0,y-36,-w*.92,y-3,-w*.43,y-8,-w*.53,y-3,0,y-6,w*.58,y-1,w*.4,y-10,w*.82,y-5)
    }
    c.restore()
  }
  function pine(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size)
    line('#183639',10,0,0,-6,-32,6,-62,1,-84)
    for(let j=0;j<4;j++){
      const x=(j%2?1:-1)*(j===3?5:23),y=-36-j*16
      line('#173333',4,0,y+13,x,y)
      oval('#213d40',x,y,30,9)
      for(let k=0;k<9;k++)oval(k%3?'#23484a':'#47726a',x+cos(k*2.7)*22,y+sin(k*4)*6-5,10,5)
    }
    c.restore()
  }
  function palm(x,y,size){
    c.save();c.translate(x,y);c.scale(size,size)
    line('#704139',10,0,0,6,-30,-1,-75)
    for(let j=0;j<6;j++)line('#dd8c53',4,2+j%4,-11*j,6+j%4,-11*j-7)
    for(let j=0;j<10;j++){
      const a=j*tau/10,b=cos(a)*43,k=sin(a)*31-75
      poly(j%3?'#1a5a4f':'#61994b',0,-70,b*.58,k-14,b,k+12,b*.59,k-1,b*.43,k+1)
      line('#96b84f',1.6,0,-70,b*.58,k-10,b,k+9)
    }
    c.restore()
  }
  function tower(x,y,w,h,r){
    const neon=r()<.5?'#eb63df':'#60f7ff'
    rect(grad(x,y,x+w,y,'#283a74','#111938'),x,y,w,h)
    rect('#11152d',x+w*.68,y,w*.32,h)
    for(let i=6;i<h;i+=11)for(let k=5;k<w-2;k+=7){
      if(r()<.42)rect(r()<.7?neon:'#ffc47c',x+k,y+i,3,5)
    }
    line(neon,2.3,x+w*.52,y+h,x+w*.52,y+1,x,y+1)
    if(r()>.6){
      line('#18325e',4,x+10,y,x+10,y-23)
      oval('#ffe0d5',x+10,y-23,2.4)
      halo('#fc609e',x+10,y-23,13)
    }
  }
  function landscape(){
    const r=random(4207)
    const sky=city?['#111238','#903b9e','#132750','#060f29']:snowy?['#489ccc','#f8eed4','#75bed9','#165379']:
      sand?['#d35151','#ffdf83','#df704b','#813949']:['#afc5b6','#fff6dd','#ccd3b8','#537674']
    rect(vert(0,490,...sky),0,0,960,540)
    const x=city?560:ink?314:sand?445:650,y=city?54:ink?47:55
    halo(ink?'#ffb87d':'#ffee98',x,y,133,.7)
    oval(ink?'#df523b':city?'#ffc3af':'#fffbd5',x,y,city?51:sand?47:34)
    if(city){
      for(let i=0;i<9;i++)rect('#8f4193',x-51,y+3+5*i,102,2+i*.17)
      for(let j=0;j<200;j++)oval('#ffdcff',r()*960,r()*204,.2+r()*.89)
      for(let i=0;i<38;i++){
        const x=i*27,y=21+r()*104
        tower(x,y,25+r()*26,173,r)
      }
      for(let i=0;i<7;i++)for(const side of [0,1])tower(side?859+r()*34:-12+r()*40,139+i*61,43+r()*41,200,r)
      for(const d of [1,-1]){
        line('#54ffff',4,480+420*d,100,480+259*d,0)
        line('#fe48db',5,480+422*d,540,480+422*d,340,480+500*d,240)
      }
    }else{
      for(let k=0;k<3;k++){
        const tone=(ink?['#738c8668','#64817ca4','#325859']:snowy?['#669aca71','#488db8','#286388']:['#d4754a','#b35248','#833947'])[k]
        for(let i=-96;i<1100;i+=sand?122:75){
          const a=i+r()*70,b=9+k*42+r()*72,w=52+r()*70
          if(snowy){
            poly(tone,a-w,b+142,a-w*.36,b+48,a,b,a+w*.23,b+34,a+w,b+142)
            poly('#edf9ff',a-w*.43,b+59,a,b,a+w*.48,b+68,a+w*.16,b+41,a+w*.2,b+51,a,b+22,a-12,b+42,a-16,b+32)
            poly('#a0cbe4',a,b,a+w*.23,b+34,a+w*.44,b+61,a+w*.11,b+30)
          }else if(ink){
            const edges=[]
            for(let j=-10;j<=10;j++){
              const t=j/10
              edges.push(a+t*w,b+abs(t)**1.24*158+sin(j*1.5)*9+r()*7)
            }
            poly(tone,...edges)
            for(let j=0;j<17;j++){
              const u=r()*21-10
              line('#203f432a',r()*4,a+u,b+13+r()*18,a+u*5,b+66+r()*47)
            }
          }else{
            poly(tone,a-w,b+169,a-w*.56,b+67,a-w*.41,b,a+w*.19,b-3,a+w*.36,b+37,a+w*.51,b+52,a+w,b+169)
            poly('#ffb36284',a-w*.41,b,a+w*.19,b-3,a-w*.14,b+5,a-w*.56,b+67)
            for(let j=0;j<10;j++)line('#ffde8a42',r()*3,a-w*.4,b+7*j+12,a+w*.19,b+7*j+10)
          }
        }
      }
      for(let i=0;i<18;i++){
        const x=r()*960,y=r()*210
        oval('#fff6cf43',x,y,30+r()*128,1+r()*5)
      }
      for(let j=0;j<210;j++){
        const x=r()*960,y=212+r()*330
        line('#ffffff38',.8+r()*1.7,x,y,x+6+r()*42,y)
      }
      for(let j=0;j<4;j++)for(const side of [0,1]){
        const x=side?880+r()*70:13+r()*65,y=222+101*j+r()*35
        oval(ink?'#345d56':sand?'#a94540':'#327695',x,y+17,66,29)
        oval(ink?'#658574':sand?'#ed9860':'#f1ffff',x,y+5,65,20)
        ;(ink?pine:sand?palm:fir)(x,y,.75+r()*.81)
      }
      if(ink)for(let i=0;i<11500;i++)rect(i%3?'#15282315':'#fffaef52',r()*960,r()*540,.3+r()*2,r()*1.7)
    }
  }


  function slab(i,r){
    const x=X(i),y=Y(i),odd=(col(i)+row(i))%2
    const colors=city?['#374b86','#192f5c','#182343']:sand?['#e6ae70','#c88150','#714032']:
      ink?['#bac5a6','#859e87','#48655b']:['#b6e2ee','#7cc2cf','#34758b']
    const light=city?'#7ecffc7b':'#fff6cf82'
    box(colors[2],x-40,y-32,80,68,8)
    box(vert(y-34,y+33,colors[0],colors[1]),x-40,y-35,80,65,8)
    if(odd)box('#081e3d10',x-40,y-35,80,65,8)
    if(ice){
      box(city?'#21c6ff3a':'#b4f7ff66',x-39,y-34,78,64,8)
      poly('#e2ffff3a',x-38,y+15,x+8,y-34,x+29,y-34,x-27,y+28,x-38,y+28)
      line('#efffff4a',2,x-13,y+27,x+36,y-24)
    }
    line(light,2,x-38,y-23,x-38,y-28,x-32,y-33,x+30,y-33)
    line('#10253b38',2,x-33,y+27,x+27,y+27,x+37,y+20)
    for(let k=0;k<8;k++)oval(k%2?'#09373f22':'#fcfff532',x+r()*67-33,y+r()*48-24,r()*2+.7,.6+r())
    if(!ice&&r()<.24){
      line('#002c3c25',1.5,x+22,y+29,x+10,y+20,x+11,y+16,x+6,y+11)
      line(light,1,x+20,y+29,x+8,y+20,x+9,y+16)
    }
  }
  function pillar(i){
    const x=X(i),y=Y(i)
    const stone=city?'#132038':ink?'#20403f':sand?'#733943':'#255570'
    const top=city?'#4d5c8e':ink?'#577469':sand?'#b26045':'#488eae'
    oval('#111f334d',x+3,y+19,39,15)
    box(stone,x-35,y-26,70,53,9,dark,2.7)
    box(vert(y-36,y+8,top,stone),x-35,y-35,70,47,8,stone,2)
    line('#ffffff54',2,x-30,y-24,x-27,y-31,x+21,y-31)
    line('#ffffff21',3,x-27,y+17,x+22,y+17)
    if(snowy){
      for(const [a,h] of [[-16,25],[14,29],[1,42]]){
        const u=x+a
        poly('#66cdfe',u-11,y-5,u-9,y-h+11,u,y-h,u+9,y-h+11,u+12,y-6,u,y+2)
        poly('#e5ffff',u-9,y-h+11,u,y-h,u+1,y-3,u-11,y-5)
        poly('#358bca',u+1,y-3,u+9,y-h+11,u+12,y-6)
      }
      oval('#defaff',x-8,y+4,21,4)
    }else if(ink){
      poly('#17323a',x-21,y+1,x-17,y-16,x-9,y-24,x-1,y-34,x+16,y-23,x+22,y,x+4,y+4)
      poly('#849c8c',x-21,y+1,x-17,y-16,x-1,y-34,x+5,y-20,x-7,y-6)
      line('#f1ebc7',2,x-17,y-12,x-11,y-21,x-4,y-25)
      for(let k=0;k<7;k++)oval(k%2?'#91b36a':'#426352',x-17+6*k,y+sin(k)*4,7,4)
    }else if(sand){
      for(let k=0;k<3;k++){
        const u=25-k*6,v=y+6-k*10
        poly('#8d493a',x-u,v,x-u+4,v-12,x+u-4,v-12,x+u,v)
        poly('#f6b967',x-u,v,x-u+4,v-12,x+u-4,v-12,x-u+9,v-7)
      }
      poly('#ffcb75',x-12,y-23,x,y-38,x+11,y-23)
      poly('#a64b36',x,y-38,x+11,y-23,x+3,y-23)
    }else{
      box('#101739',x-24,y-27,48,32,6,'#c15ce6',2.5)
      for(let j=-1;j<=1;j++)line('#f988fb',4,x+j*11-3,y-3,x+j*11+3,y-20)
      line('#fcc4ff',2,x-23,y+21,x+7,y+21)
      halo('#f157ff',x,y-12,27,.31)
    }
  }
  function paintBoard(){
    landscape()
    box('#05152553',90,99,780,391,31)
    box(city?'#181531':sand?'#733c37':ink?'#284842':'#1d4a69',94,95,772,385,25,dark,3)
    box(vert(90,445,city?'#4562a2':sand?'#e4ae65':ink?'#899e7d':'#86d9ef',dark),94,89,772,381,22,tint,2)
    box(city?'#0a102d':sand?'#6f3c32':ink?'#2e504c':'#225670',105,99,750,370,14,dark,2)
    const r=random(3371)
    for(const i of all)slab(i,r)
    for(const i of walls)pillar(i)
    for(const x of [102,858])for(let j=0;j<6;j++){
      oval(dark,x,108+j*69,5)
      oval(tint,x-1,107+j*69,3.2)
    }
    for(let k=0;k<5;k++)for(const side of [0,1]){
      const x=side?873:87,y=130+73*k
      box(dark,x-7,y-19,14,45,7)
      box(tint,x-4,y-16,8,33,4)
      box(city?'#84fffc':sand?'#e94f36':'#339e9a',x-5,y-7,10,17,3)
    }
  }
  function background(){
    if(!bg){
      const surface=typeof OffscreenCanvas==='function'?new OffscreenCanvas(960,540):c.canvas?.ownerDocument?.createElement('canvas')
      if(!surface){paintBoard();return}
      surface.width=960;surface.height=540
      const canvas=c
      try{
        c=surface.getContext('2d');c.lineCap='round';c.lineJoin='round'
        paintBoard()
        bg=surface.transferToImageBitmap?.()||surface
      }finally{c=canvas}
    }
    c.drawImage(bg,0,0)
    for(let j=0;j<44;j++){
      const v=((j*89+s.time*(city?-32:17))%540+540)%540
      const x=(j*43+5)%960+8*sin(j+s.time)
      if(x>96&&x<864&&v>87&&v<483)continue
      if(city)line('#9ffefb99',1.5,x,v,x,v-8)
      else if(snowy)oval('#f2ffffdd',x,v,1+j%3)
      else oval(ink?'#bc493cc4':'#ffdc88',x,v,2,5,s.time+j*.5)
    }
  }
  function bridge(i){
    const x=X(i),y=Y(i),open=i!==gate()
    box('#0c2942',x-39,y-34,78,67,8)
    for(let j=0;j<6;j++){
      const a=x-36+j*12
      box(open?'#2a8278':'#653445',a,y-27,10,51,3)
    }
    for(const d of [-1,1]){
      const v=y+25*d
      line(open?fresh:'#ff9673',3,x-35,v,x+35,v)
      for(const b of [-1,1])oval(open?fresh:rose,x+31*b,v,4)
    }
    if(open){
      for(const d of [-1,1]){
        line(fresh,5,x+13*d,y-12,x+25*d,y,x+13*d,y+12)
        line(fresh,4,x,y,x+22*d,y)
      }
    }else{
      for(let j=-1;j<=1;j++)line('#421f32',7,x+17*j,y-22,x+17*j,y+22)
      for(const d of [-1,1]){
        line('#290b21',12,x-13,y-14*d,x+13,y+14*d)
        line(rose,7,x-13,y-14*d,x+13,y+14*d)
      }
    }
  }


  function beacon(i,k,lit){
    const x=X(i),y=Y(i)-1,isNext=push||k===s.lit.length
    const pulse=sin(4*s.time+k*.54)
    if(lit){
      halo(fresh,x,y,45,.67)
      oval('#143e41',x,y,29,25,0,fresh,3)
      for(let j=0;j<8;j++){
        const a=j*PI/4+s.time*.2
        oval('#30bca0',x+cos(a)*18,y+sin(a)*15,7.8,4.3,a)
      }
      line('#edffd7',6,x-10,y,x-1,y+8,x+12,y-9)
      return
    }
    if(ice&&!isNext){
      // 未激活的滑点只留下菱形印记，路过不触发。
      poly('#142e4b8a',x,y-14,x+16,y,x,y+14,x-16,y)
      poly('#e4efff',x,y-9,x+11,y,x,y+9,x-11,y)
      return
    }
    if(isNext){
      halo('#fff35b',x,y,51,.64+.19*pulse)
      oval('#78402a',x,y+4,31,27,0,dark,2.3)
      oval('#ffd03e',x,y,31,26,0,cream,3)
      oval(plate?'#ffdb53':'#78432e',x,y,24,20,0,'#dd791e',2)
      if(plate)text(String(k+1),x,y,35,dark)
      else{
        star('#ffca39',x,y,16+pulse*2)
        star(cream,x,y,9)
      }
      star(cream,x+21,y-21-pulse*2,6.8)
    }else{
      oval('#1a3447',x,y+4,27,24)
      oval('#466077',x,y,27,23,0,'#e6f1dd',2)
      text(String(k+1),x,y,30,'#ebf8ff')
    }
  }
  function cube(x,y){
    oval('#0c23375b',x+4,y+17,33,12)
    box('#144586',x-28,y-24,56,48,8,'#0d2240',3)
    box(vert(y-31,y+12,'#6bfaff','#1b7fea'),x-28,y-31,56,46,8,'#14355a',3)
    box('#2183d9',x-21,y-25,42,35,5,'#9dfaff',2.6)
    line('#cfedff',2,x-21,y-27,x+18,y-27)
    for(const d of [-1,1]){
      rect('#5ed4ff',x+d*19-3,y+15,6,7)
      for(const f of [-1,1])oval('#d6ffff',x+d*22,y-8+f*16,2)
    }
    poly('#0a4a8e',x,y-22,x+15,y-7,x,y+7,x-15,y-7)
    star('#cbfcff',x,y-8,12.5)
  }
  function fox(x,y,move,progress,won){
    const dir=s.facing==='left'?-1:s.facing==='right'?1:0
    const moving=progress<1
    const bob=(won?9:moving?sin(progress*PI)*6:sin(s.time*3)*1.4)
    c.save();c.translate(x,y)
    oval('#11253369',0,16,27,10)
    oval('#1026398a',0,16,17,5)
    c.translate(0,-bob)
    if(moving&&!ice)c.rotate(sin(PI*2*progress)*.059)
    const tail=dir||1
    // 围巾和蓬尾随行进方向偏摆。
    c.save();c.scale(tail,1)
    const flip=sin(s.time*6)*2
    oval('#ff7d35',-18,8,16,9,-.37,dark,2)
    oval('#fff0c9',-28,12,6,6,-.36)
    poly('#943335',-12,-8,-32,-6+flip,-37,3+flip,-15,2)
    poly('#fa4041',-12,-12,-29,-10+flip,-36,-3+flip,-13,-4)
    c.restore()
    for(const d of [-1,1]){
      const step=moving&&!ice?sin(progress*tau)*3.5*d:0
      oval('#443042',d*8,16+step,6,5,0,dark,1.7)
      if(ice)line('#efffff',3,d*8-6,21+step,d*8+8,19+step)
    }
    oval('#ff883b',0,2,16,14,0,dark,2.5)
    oval('#ffe9bd',0,4,9,10)
    for(const d of [-1,1]){
      const v=won?-9:(move?.pushTo!=null&&moving?-4:3)
      oval('#fff3c9',d*15,v,5,7,d*.21,dark,2)
    }
    box('#ed3c37',-18,-9,36,9,4,'#8d2133',1.6)
    oval('#ffd136',0,0,4,4,0,'#9c3f25',1.5)
    c.translate(1.6*dir,s.facing==='up'?-2:0)
    for(const d of [-1,1]){
      const ear=d*21
      const p=[d*6,-29,ear,-40,d*20,-18]
      poly('#fc9337',...p);line(dark,2.7,...p)
      poly('#af3638',d*11,-27,d*18,-35,d*18,-23)
    }
    oval(vert(-32,-2,'#ffb749','#f26b23'),0,-18,22,17,0,dark,2.4)
    oval('#fff1cc',-9,-12,12,8,.29)
    oval('#fff1cc',9,-12,12,8,-.29)
    oval('#fff1cc',0,-10,10,8)
    const blink=!moving&&s.time%4.6>4.43
    for(const d of [-1,1]){
      const a=d*9+dir*3,b=s.facing==='up'?-21:-16
      if(blink||won)line(dark,2.7,a-3,b,a,b-2,a+3,b)
      else{oval(dark,a,b,3.2,4.2);oval('#ffffee',a-1,b-1.4,1.1)}
      oval('#ff9773',d*14,-11,3.2,1.7)
    }
    oval('#3e2434',dir*4,s.facing==='up'?-15:-10,3.3,2.3)
    star(cream,dir,-26,5)
    c.restore()
  }


  function trail(){
    const start=s.player
    for(const k of dirs){
      const m=preview(k)
      if(m.block)continue
      const x=X(m.to),y=Y(m.to)-1
      const d=dirs.indexOf(k),a=[PI,0,-PI/2,PI/2][d]
      if(ice){
        for(let j=1;j<m.tiles*5;j++){
          const u=j/(m.tiles*5)
          const px=mix(X(start),x,u),py=mix(Y(start),y,u)
          oval(cream,px,py,3.1,3.1,0,dark,1.9)
        }
        oval(null,x,y,31,27,0,dark,5.3)
        oval(null,x,y,31,27,0,m.activate!=null?gold:'#a1fffb',3)
        c.save();c.translate(x,y);c.rotate(a)
        if(m.activate==null)for(const [color,w] of [[dark,10],['#c5fffc',5]])line(color,w,-5,-10,6,0,-5,10)
        c.restore()
      }else if(m.pushTo!=null){
        c.save();c.translate(X(start)+cos(a)*39,Y(start)+sin(a)*33);c.rotate(a)
        for(const [color,w] of [[dark,8],[gold,4]])line(color,w,-3,-7,4,0,-3,7)
        c.restore()
      }
    }
  }
  function shimmer(){
    const won=s.status==='won',age=s.tick-s.lastTick
    if(!won&&(!s.event||s.event.activated==null||age>42))return
    const a=won?.55:limit(age/42),x=X(s.event.activated),y=Y(s.event.activated)
    c.save();c.globalAlpha=won?1:sin(a*PI)
    for(let j=0;j<12;j++){
      const b=j*PI/6+a,r=24+a*(36+j%3*12)
      star(j%3?cream:gold,x+cos(b)*r,y+sin(b)*r-a*28,j%2?7:10)
    }
    if(won){
      const r=random(33)
      for(let j=0;j<100;j++){
        const a=r()*960,b=r()*540
        if(a>115&&a<845&&b>100&&b<465&&j%3)continue
        const z=[cream,gold,fresh,rose][j%4]
        if(j%5)line(z,5,a,b,a+sin(j)*7,b+cos(j)*9)
        else star(z,a,b,9)
      }
      for(const i of s.lit)star(cream,X(i)+24,Y(i)-25,10)
    }
    c.restore()
  }
  function legend(){
    const left=budget-s.history.length
    const warn=left<=3&&s.status!=='won'
    box('#0b2237f2',187,481,586,53,25,'#effcff88',1.6)
    const z=warn?'#ff8b70':gold
    oval(z,220,513,6,9,.5)
    for(let i=0;i<3;i++)oval(z,219+i*5,502+abs(i-1)*1.7,2.3)
    text('余 '+left+' 步',308,509,30,z,135)
    line('#a9c3bf88',2,391,494,391,522)
    if(s.action>=12&&s.action<48){
      box('#344e5b',424,513,299,7,3)
      box(fresh,424,513,299*(s.action/48),7,3)
      text('长按重来',569,499,24,cream)
    }else{
      arc(fresh,3.8,433,508,11,PI+.33,PI*2.8)
      poly(fresh,416,503,428,505,426,494)
      text('轻按撤销 · 长按重来',596,509,28,cream,288)
    }
  }
  function draw(ctx){
    c=ctx;c.save()
    try{
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.globalAlpha=1;c.lineJoin='round';c.lineCap='round'
      background()
      for(const i of gates)bridge(i)
      const m=s.motion
      const raw=m&&s.status==='playing'?limit((s.tick-m.at)/m.frames):1
      const u=feel==='snap'?1-(1-raw)**3:feel==='weight'?raw*raw*(3-2*raw):1-(1-raw)**2
      if(s.status==='won'){
        const p=s.lit.flatMap(i=>[X(i),Y(i)])
        line('#10364673',9,...p);line(fresh,4,...p)
      }
      for(let k=0;k<goals.length;k++){
        const i=goals[k]
        beacon(i,k,s.lit.includes(i))
      }
      if(ice&&raw===1&&s.status==='playing')trail()
      for(const i of s.boxes){
        if(i===m?.pushTo&&raw<1)continue
        cube(X(i),Y(i))
      }
      if(m?.pushTo!=null&&raw<1)cube(mix(X(m.to),X(m.pushTo),u),mix(Y(m.to),Y(m.pushTo),u))
      if(push&&raw===1&&s.status==='playing')trail()
      const x=raw===1?X(s.player):mix(X(m.from),X(m.to),u)
      const y=raw===1?Y(s.player):mix(Y(m.from),Y(m.to),u)
      if(raw<1){
        for(let j=0;j<5;j++){
          const d=limit(u-j*.067)
          oval(m.undo?'#7bffdcaa':'#fff3c599',mix(X(m.from),x,d)+cos(j)*7,
            mix(Y(m.from),y,d)+15+sin(j*3)*7,3+j%3)
        }
      }
      fox(x,y,m,raw,s.status==='won')
      if(raw===1&&s.lit.includes(s.player)){
        oval('#16564c',x+21,y+14,11,11,0,fresh,2)
        line(cream,3,x+16,y+13,x+20,y+17,x+26,y+10)
      }
      shimmer();legend()
    }finally{ctx.restore();c=null}
  }
  return {step,draw,snapshot,reset}
},
jump:function createScene(config) {
  const {world='alpine',feel='flow',pattern='sweep',difficulty='normal',seed=1,target=5}=config
  const alpine=world==='alpine', desert=world==='dusk', city=world==='neon', ink=world==='ink'
  const {sin,cos,PI,abs,max,min,floor,round,sqrt}=Math, tau=PI*2
  const clamp=(x,a,b)=>max(a,min(b,x))
  const approach=(x,y,delta)=>x+clamp(y-x,-delta,delta)
  function random(initial) {
    let s=initial>>>0
    return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
  }
  // Layout, decorative painting and transient effects never share a random stream.
  const layout=random(Math.imul(seed,293693)+54629)
  const hard={easy:-1,normal:0,hard:1}[difficulty]
  const zig=pattern==='switch'
  const pads=[]
  const first=zig?236:159
  const base=zig?395:367
  for(let i=0;i<=target;i++){
    const prev=pads[i-1]
    const long=pattern==='pulse'&&i%2===0
    const width=i===0?(zig?228:318):round(184-hard*23+layout()*20+(long?-16:0))
    let x=zig?first-114:-56, y=base
    if(i){
      const jitter=round(layout()*13)-6
      if(zig){
        const center=first+(i%2?262:0)+i*9+jitter+(i%2?1:-1)*hard*7
        x=round(center-width/2)
        y=prev.y-80-hard*5-jitter
      }else{
        const gap=pattern==='pulse'?(long?121:53):77+round(14*sin(i*1.25))
        x=prev.x+prev.width+gap+hard*15+jitter
        y=pattern==='pulse'?base-(long?5:59)+jitter:base-round(92*sin(i*.745))+jitter
      }
    }
    pads.push({x,y,width,cx:i?x+width/2:first})
  }
  const tuning={
    flow:  {speed:306,run:2260,air:1690,brake:2260,drag:1120,gravity:1490,lift:662,grace:.145,buffer:.155},
    snap:  {speed:332,run:4380,air:3180,brake:4700,drag:2820,gravity:1760,lift:716,grace:.102,buffer:.117},
    weight:{speed:319,run:1170,air:930,brake:1050,drag:730,gravity:1450,lift:655,grace:.108,buffer:.133}
  }[feel]
  const grace=tuning.grace-hard*.018, windowTime=tuning.buffer-hard*.018
  const edge=7-hard*2, initialCam=zig?-74:0
  let x,y,vx,vy,on,last,face,clock,stride,buffer,coyote,pressed,status,score,camX,camY
  let effects,streak,fx,landed,jumped,lit,jumps,landings,jumpKind,launchTick,tick,landingX
  function reset(){
    x=first; y=base; vx=vy=0; on=last=0; face=1
    clock=stride=buffer=coyote=0; pressed=false; status='playing'; score=0
    camX=initialCam; camY=0; effects=[]; streak=[]; fx=random(seed+9947)
    landingX=x; landed=jumped=lit=-5; jumps=landings=tick=0; jumpKind=''; launchTick=-99
  }
  reset()
  const sparkColor=ink?'#df4828':city?'#78faff':desert?'#ffe8b4':'#f5ffff'
  function burst(px,py,n,kind){
    for(let i=0;i<n;i++){
      const a=fx()*tau, s=kind===2?64+fx()*176:32+fx()*123, life=.26+fx()*.32
      const dx=cos(a)*s, dy=kind===2?sin(a)*s-64:-abs(sin(a))*s*.63
      effects.push({x:px+dx*.046,y:py+dy*.046,dx,dy,life,left:life,kind,size:2+fx()*4})
    }
  }
  function launch(type,held){
    vy=-tuning.lift*(held?1:.54)
    jumps++; jumpKind=type; jumped=clock; on=-1; coyote=buffer=0
    burst(x,y,8,0)
  }
  function step(dt,input={}){
    if(status!=='playing'||dt<=0)return
    dt=min(1/30,dt)
    tick++;clock+=dt
    const held=!!(input.action||input.up)
    const axis=Number(!!input.right)-Number(!!input.left)
    if(held&&!pressed){buffer=windowTime;launchTick=tick}
    if(!held&&pressed&&vy<-234)vy*=.51
    pressed=held
    if(on>=0)coyote=grace
    if(buffer>0&&coyote>0)launch(on<0?'coyote':'ground',held)
    const force=axis?(on>=0?tuning.run:tuning.air):(on>=0?tuning.brake:tuning.drag)
    vx=approach(vx,axis*tuning.speed,force*dt)
    if(axis)face=axis
    x+=vx*dt
    if(on>=0){
      const p=pads[on]
      if(x<p.x-edge||x>p.x+p.width+edge)on=-1
      else stride+=abs(vx)*dt*.068
    }
    if(on<0){
      const old=y
      vy=min(973,vy+tuning.gravity*dt*(held&&abs(vy)<94?.72:1))
      y+=vy*dt
      // One-way platforms. Find the first surface crossed, even on a fast descent.
      let hit=-1
      if(vy>0)for(let i=0;i<pads.length;i++){
        const p=pads[i]
        if(old<=p.y&&p.y<=y&&x>=p.x-edge&&x<=p.x+p.width+edge&&
          (hit<0||p.y<pads[hit].y))hit=i
      }
      if(hit>=0){
        on=last=hit; landingX=x; y=pads[on].y; vy=0; landed=clock; landings++
        burst(x,y,12,1)
        if(buffer>0)launch('buffer',held)
      }
    }
    coyote=max(0,coyote-dt); buffer=max(0,buffer-dt)
    const next=pads[score+1]
    if(next&&abs(x-next.cx)<=39-hard*4&&abs(y-next.y+13)<=40){
      score++;lit=clock
      burst(next.cx,next.y-49,22,2)
      if(score===target)status='won'
    }
    // Follow the last safe ledge, never the full downward fall.
    const follow=zig?initialCam+last*9:max(0,x-262+vx*.113)
    camX+=(follow-camX)*(1-Math.exp(-5.8*dt))
    camY+=(pads[last].y-base-camY)*(1-Math.exp(-5.2*dt))
    if(y>camY+604||x<camX-52||x>camX+1012)status='lost'
    if(on<0&&abs(vx)>90)streak.push({x,y,left:.15})
    for(const s of streak)s.left-=dt
    while(streak.length&&streak[0].left<=0)streak.shift()
    for(const p of effects){
      p.left-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=dt*(p.kind===2?402:311)
    }
    effects=effects.filter(p=>p.left>0)
  }
  function snapshot(){
    const p=pads[score+1], dir=p&&x>p.cx?'左':'右'
    const hint=status==='won'?'星印收齐了！':status==='lost'?'跌出云层，重开再试。':
      on<0?'空中可左右修正，松开跳跃可降低高度。':
      on===score+1?'向'+dir+'走近星印。':'向'+dir+'助跑，按住跳跃跨过缺口，收集星印。'
    return {status,score,target,hint,x,y,vx,vy,grounded:on>=0,platform:on,lastPlatform:last,
      cameraX:camX,cameraY:camY,tick,jumps,landings,jumpKind,coyote,buffer,
      nextX:p?.cx??null,nextY:p?.y??null,lastPress:launchTick,
      platforms:pads.map((a,i)=>({...a,collected:i>0&&i<=score}))}
  }

  // Painter's units match the physics coordinates. Cache just the two large
  // scenic washes; their offsets are independent of the collision surfaces.
  let g
  const layers=[]
  const white='#fffdf1', dark='#122039'
  const shade=alpine?'#173654':desert?'#422034':ink?'#203334':'#10152f'
  const accent=city?'#64fdff':ink?'#e34a37':desert?'#ffe0a2':'#eaffff'
  const air=random(seed*93+523)
  const dust=Array.from({length:city?84:47},()=>[air()*1010,air()*580,air(),air()])
  function rect(color,x,y,w,h){
    g.fillStyle=color;g.fillRect(x,y,w,h)
  }
  function oval(color,x,y,w,h=w,angle=0){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);g.fill()
  }
  function polygon(color,...p){
    g.fillStyle=color;g.beginPath();g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.closePath();g.fill()
  }
  function stroke(color,width,...p){
    g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
    g.stroke()
  }
  function arc(color,width,x,y,r,a=0,b=tau){
    g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.arc(x,y,r,a,b);g.stroke()
  }
  function curve(color,width,...p){
    g.beginPath();g.strokeStyle=color;g.lineWidth=width;g.moveTo(p[0],p[1])
    for(let i=2;i<p.length;i+=6)g.bezierCurveTo(...p.slice(i,i+6))
    g.stroke()
  }
  function wash(y0,y1,...colors){
    const grad=g.createLinearGradient(0,y0,0,y1)
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
    return grad
  }
  function glow(x,y,r,color){
    const gradient=g.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00')
    rect(gradient,x-r,y-r,2*r,2*r)
  }
  function layer(id,w,h,top,scroll,render){
    const dx=round(max(0,camX-initialCam)*scroll),dy=round(camY*scroll)
    const r=random(seed*941+103*id)
    if(typeof OffscreenCanvas!=='undefined'){
      if(!layers[id]){
        const baseCtx=g,canvas=new OffscreenCanvas(w,h)
        g=canvas.getContext('2d')
        g.lineCap=g.lineJoin='round'
        g.translate(0,top);render(r,w)
        layers[id]=canvas;g=baseCtx
      }
      g.drawImage(layers[id],-dx,-top-dy)
    }else{
      g.save();g.translate(-dx,-dy);render(r,w);g.restore()
    }
  }
  function cloud(r,x,y,w,c){
    g.save();g.translate(x,y);g.scale(w/160,w/160)
    for(let i=0;i<11;i++){
      const b=r()*136
      oval(c,b,-r()*13*sin(PI*b/136),10+r()*25,2+r()*6,-.055)
    }
    polygon(c,-45,8,134,-8,191,-6,90,3)
    g.restore()
  }
  function fir(x,y,h,c,tint){
    g.save();g.translate(x,y);g.scale(h/100,h/100)
    stroke(c,4,0,0,1,-91)
    for(let i=0;i<7;i++){
      const w=24-i*2.83,b=-7-i*11
      polygon(c,-w,b,-w*.6,b-9,0,b-32,w*.65,b-9,w,b-3,5,b-5,3,b-2,-3,b-5)
      if(tint)polygon(tint,-w,b,-w*.6,b-9,0,b-32,-2,b-13,4,b-10,-6,b-11,-9,b-6)
    }
    g.restore()
  }
  // Broken skylines, folded facets and glacier streaks instead of repeated cones.
  function glacier(r,x,y,w,h,far){
    g.save();g.translate(x,y);g.scale(w/200,h/200)
    const light=far?'#e9f6f3':'#fff8e6',mid=far?'#a0cddc':'#94ccdc'
    const shadow=far?'#81b3cd':'#538bb2'
    const rim=[-213,200,-171,130,-130,112,-91,69,-80,76,-54,35,-43,40,-12,11,0,0,
      19,21,27,17,62,57,88,78,101,78,163,151,181,151,224,200]
    const points=[]
    for(let i=0;i<rim.length;i+=2){
      if(i)points.push((rim[i-2]+rim[i])*.5+r()*6,(rim[i-1]+rim[i+1])*.5-r()*8)
      points.push(rim[i],rim[i+1])
    }
    polygon(wash(0,221,light,mid,shadow),...points)
    polygon(wash(0,188,mid,shadow),0,0,27,24,61,62,99,87,147,145,203,199,-73,213,-28,154,-8,108,-27,87,-10,65,-15,48,-1,32,-6,22)
    polygon(light,0,0,-4,31,5,43,-4,45,-30,80,-11,71,-21,100,-80,149,-48,89,-76,104,-51,68,-59,69)
    polygon(mid,-54,38,-44,53,-101,124,-115,129,-76,86,-87,84)
    polygon(light,26,18,41,43,48,48,60,78,48,64,49,78,31,56,35,52,16,32)
    polygon(light,100,78,114,111,111,100,141,142,126,112)
    for(let j=0;j<32;j++){
      const a=(r()-.5)*220,b=abs(a)*.75+15+r()*83
      const side=a>0?1:-1, length=3+r()*43
      polygon(a>0?'#e5fffc40':'#5284a53f',a,b,a+length*side*.45,b+length*.6,a+length*side,b+length,a+side*2,b)
    }
    g.restore()
  }
  function alps(r,w){
    for(let i=0;i<9;i++)glacier(r,i*165-5,118+r()*85,128+r()*76,189,true)
    rect(wash(125,320,'#c9f9ff00','#c7edf2bd'),0,125,w,400)
    glacier(r,104,78,259,271,false)
    glacier(r,329,157,194,229,false)
    glacier(r,555,94,278,274,false)
    glacier(r,914,133,236,241,false)
    glacier(r,1124,71,244,264,false)
    rect(wash(165,340,'#a5daec00','#a0dae5','#d7eef0'),0,165,w,445)
    for(let i=0;i<9;i++)cloud(r,r()*1190-60,184+r()*88,120+r()*212,'#fffef52d')
  }
  function mesa(r,x,y,w,height,c,d){
    g.save();g.translate(x,y);g.scale(w/120,height/180)
    polygon(c,-54,5,-31,4,-28,0,35,0,39,7,52,7,55,67,62,91,64,116,94,157,155,180,-164,180,-72,136,-57,69)
    polygon(d,-53,6,-7,2,-9,17,-14,23,-14,87,-28,103,-54,159,-115,169,-68,127,-56,61)
    for(let j=0;j<12;j++){
      const u=r()*99-50
      rect(j%3===1?'#ffe7a323':'#60233732',u,9+r()*34,2+r()*5,20+r()*72)
    }
    for(let j=0;j<6;j++)rect('#ffc17a40',-53,9+j*11,105,1+r()*2)
    g.restore()
  }
  function sands(r,w){
    for(let i=0;i<11;i++)mesa(r,i*131,185+r()*69,39+r()*136,140,'#d37960','#ffa468')
    rect(wash(156,310,'#ffc57800','#ffb961aa'),0,156,w,420)
    mesa(r,69,109,130,224,'#8e4758','#de7053')
    mesa(r,202,181,48,173,'#984b51','#ed8653')
    mesa(r,493,209,91,155,'#a65352','#ea7f4f')
    mesa(r,549,187,32,166,'#a55459','#e07c51')
    mesa(r,1006,129,125,199,'#874159','#d6644d')
    // Wind-cut natural sandstone arch.
    g.save();g.translate(851,192)
    g.beginPath();g.moveTo(-103,152);g.lineTo(-60,31)
    g.bezierCurveTo(-45,-4,67,-29,92,19);g.lineTo(126,155)
    g.lineTo(63,152);g.bezierCurveTo(65,-38,-43,3,-43,145)
    g.closePath();g.fillStyle='#a74b49';g.fill()
    curve('#ed8351',8,-89,126,-62,71,-82,13,22,1)
    g.restore()
    rect(wash(217,389,'#f6935f00','#ef925a','#ffc378'),0,217,w,390)
  }
  function tower(r,x,y,w,h,base,lit,detail){
    const side=round(w*.29)
    rect(base,x,y,w,h)
    rect('#0a10344d',x,y,side,h)
    rect(lit,x+w-2,y,2,h)
    if(r()>.48){
      rect(base,x+w*.27,y-11,w*.46,11)
      stroke(base,2,x+w*.55,y,x+w*.55,y-43)
      oval('#ff8e96',x+w*.55,y-43,2)
    }
    if(!detail)return
    for(let u=side+4;u<w-4;u+=7){
      if(r()<.26)rect('#120b322e',x+u,y,3,h)
      for(let b=6;b<h-8;b+=9){
        if(r()<.37)rect(r()>.6?'#ffb4ae7f':lit,x+u,y+b,3.6,2+r()*2)
      }
    }
    if(w>51){
      rect('#10112d99',x+side-6,y+11,8,74)
      rect('#f875e9',x+side-5,y+12,5,67)
      for(let j=0;j<5;j++)rect('#17143a',x+side-6,y+16+j*12,7,4)
    }
  }
  function skyline(r,w){
    for(let i=0;i<206;i++)oval('#b6eefb8c',r()*w,r()*249,r()*.92)
    for(let i=0;i<3;i++)for(let x=-18;x<w;){
      const bw=13+r()*47,py=165+45*i+r()*97
      tower(r,x,py,bw,313,['#69549e','#534986','#44447e'][i],'#c294ff78',i>0)
      x+=bw-3
    }
    const spire=(x,y)=>{
      polygon('#342955',x-32,362,x-14,y+94,x-9,y+53,x-2,y,x+5,y+53,x+13,y+85,x+19,362)
      for(let j=0;j<4;j++){
        oval('#4d3b7e',x,y+70+j*6,29-j*2,8)
        arc(j%2?'#97f8ff':'#ff86cd',2,x,y+34,44+j*5,1.17,1.99)
      }
      stroke('#92eaff',2,x-2,y+16,x-3,y+60)
      oval('#ff99af',x-1,y,3)
      glow(x-1,y,25,'#ff599dca')
    }
    spire(474,42);spire(1059,73)
    for(const a of [[42,118,78],[121,185,46],[522,177,39],[864,129,71],[938,198,52]]){
      tower(r,...a,356,'#222151','#5d8ed6c7',true)
    }
    rect(wash(176,393,'#f857d500','#f869af6b','#423578'),0,176,w,441)
  }

  function pine(r,x,y,h,c){
    g.save();g.translate(x,y);g.scale(h/100,h/100)
    const side=r()>.5?1:-1
    g.scale(side,1)
    polygon(c,-5,1,3,-26,-9,-47,-3,-62,-8,-74,5,-95,0,-75,4,-61,-2,-44,10,-28,4,0)
    for(let i=0;i<4;i++){
      const j=i%2?1:-1,dx=(i===3?12:24+r()*17)*j,dy=-40-i*18
      stroke(c,3,-1,dy+11,dx*.77,dy+7,dx,dy)
      for(let k=0;k<7;k++)oval(c,dx+(r()-.5)*38,dy-r()*10,9+r()*8,3+r()*5)
    }
    g.restore()
  }
  function crag(r,x,y,w,h,c,low){
    const points=[]
    for(let i=0;i<=56;i++){
      const u=i/28-1
      const cut=sin(u*13)*.058+sin(u*29)*.019+r()*.032
      const a=x+u*w+cut*w,b=y+h*(1-Math.pow(1-u*u,3.3)+cut+.10*cos(u*7))
      points.push(a,b)
      if(i%5===0&&i>5&&i<48&&r()>.26)pine(r,a,b+4,10+r()*17,c)
    }
    polygon(wash(y,y+h,c,low),...points,x+w,y+h+130,x-w,y+h+130)
    for(let j=6;j<51;j++){
      const a=points[j*2],b=points[j*2+1]
      polygon(j%2?'#182f3216':'#cce5db22',a,b,a+r()*6,b+h*.28,a-w*.09,b+h*.47*r(),a-5,b+4)
    }
  }
  function pagoda(x,y,s,c){
    g.save();g.translate(x,y);g.scale(s,s)
    stroke(c,3,0,-55,0,-124)
    for(let i=0;i<4;i++){
      const w=24-3*i,b=-i*22
      rect(c,-w*.71,b-19,w*1.42,24)
      for(let j=-1;j<=1;j++)rect('#ebc192',j*6-1.35,b-14,2.7,8)
      polygon(c,-w-12,b-25,-w+1,b-22,-3,b-33,0,b-39,3,b-33,w-1,b-22,w+12,b-25,w+4,b-18,-w-4,b-18)
    }
    g.restore()
  }
  function karst(r,w){
    for(let i=0;i<10;i++)crag(r,-17+i*132,101+r()*92,96+r()*115,225,'#99b4ab','#dfdfcd')
    rect(wash(114,276,'#faf2d300','#f7f1d9d9'),0,114,w,502)
    crag(r,45,62,182,273,'#4c7375','#eee8cf')
    crag(r,180,165,83,178,'#789b8f','#d3dbcc')
    crag(r,472,146,192,210,'#72928c','#dbddc9')
    crag(r,534,172,83,221,'#516e69','#d6d9c1')
    crag(r,886,105,136,245,'#547e79','#e9e6cd')
    crag(r,951,113,96,202,'#527877','#dee1cb')
    crag(r,1070,167,154,255,'#458182','#efeacc')
    stroke('#f9f6da9c',4,482,184,484,237,471,326)
    stroke('#f9f6da8a',1,489,187,488,237,475,321)
    pagoda(530,199,.68,'#354f4a')
    for(let i=0;i<14;i++)cloud(r,r()*w,165+r()*125,162+r()*313,'#fcf9e338')
    rect(wash(206,335,'#fbf7de00','#ecebd7'),0,206,w,420)
  }
  function sky(r,w){
    const colors=alpine?['#166297','#298dc0','#85d6ec','#ffdba9','#ededce']:
      city?['#070d23','#171c48','#393578','#9e4f9b','#f28aae']:
      desert?['#552c61','#924466','#e86a50','#ffb755','#ffe4a1']:
      ['#c6d1be','#e3dfc9','#f3ecd1','#fff5db','#f2ead4']
    rect(wash(-91,294,...colors),0,-110,w,740)
    const a=city?701:ink?675:desert?694:716,b=city?113:ink?93:desert?155:107
    const radius=alpine?42:desert?98:city?75:50
    glow(a,b,radius*3,ink?'#fff7dda9':city?'#fb76d87f':'#fff9b5f3')
    if(ink)oval('#d6593d',a,b,radius)
    else{
      const disc=city?wash(b-radius,b+radius,'#d6fcff','#bb9ff5','#db68ee'):
        desert?wash(b-radius,b+radius,'#fffbc2','#ffdb66'):white
      oval(disc,a,b,radius)
      arc(city?'#8bdbff74':'#fff7d977',1.6,a,b,radius+12)
      if(city){
        arc('#48f2ff88',2,a,b,92,.1,2.95)
        arc('#48f2ff88',2,a,b,92,3.4,5.92)
        for(let i=0;i<10;i++){
          const d=2+i*7
          const rw=sqrt(radius*radius-d*d)
          rect('#45316c',a-rw,b+d,rw*2,1+i*.28)
        }
      }
      if(alpine){
        arc('#ffffff29',1,a,b,88)
        polygon('#fffbe42a',a+5,b,a-74,268,a-180,273)
        polygon('#fffbe432',a,b,a-192,280,a-253,257)
      }
    }
    if(!city){
      for(let i=0;i<14;i++)cloud(r,r()*w-113,r()*164-12,61+r()*215,ink?'#fcf7e244':desert?'#ffcb8952':'#fffdf979')
      for(let i=0;i<32;i++){
        const xx=r()*w,yy=15+r()*182
        polygon(ink?'#fffceb58':'#fff9e457',xx,yy,xx+30,yy-2,xx+45+r()*162,yy-7,xx+50,yy-1)
      }
    }
    if(alpine)alps(r,w)
    else if(city)skyline(r,w)
    else if(desert)sands(r,w)
    else karst(r,w)
    if(ink)for(let i=0;i<10046;i++)rect(i%2?'#45410d0f':'#fffff038',r()*w,r()*605-82,r()*3,r()+.4)
  }
  function woods(r,w,front){
    const top=front?392:284
    const c=front?'#22546b':'#467f96'
    const h=x=>top-46*sin(x*.008+1)-31*cos(x*.014+front*2)+11*sin(x*.0407)
    const p=[]
    for(let x=-8;x<w+25;x+=18)p.push(x,h(x))
    polygon(wash(top-48,top+171,c,front?'#123553':'#84b7bf'),...p,w,670,-10,670)
    for(let x=-20;x<w+20;x+=3+r()*16){
      const y=h(x)
      const s=front?21+r()*65:12+r()*41
      fir(x,y+16,s,c,front?'#39748a':'#699fb2')
    }
  }
  function dunes(r,w){
    for(let j=0;j<5;j++){
      const points=[]
      const top=x=>287+54*j+sin(x*.009+2*j)*31+sin(x*.018+j)*12+8*cos(.004*x)
      for(let x=-12;x<w+17;x+=12)points.push(x,top(x))
      polygon(wash(263+j*53,373+j*55,['#ffd284','#ffae55','#f78340','#c45338','#703348'][j],
        ['#dc663d','#c9593c','#a53934','#772535','#391e35'][j]),...points,w,693,-10,693)
      for(let x=-270+j*145;x<w;x+=480){
        const px=x+276,py=top(px)
        g.beginPath();g.moveTo(px,py)
        g.bezierCurveTo(px-79,py+6,px-56,py+62,px-200,py+103)
        g.bezierCurveTo(px-40,py+91,px-21,py+23,px+120,py+44)
        g.closePath();g.fillStyle='#9a233853';g.fill()
      }
      for(let i=0;i<38;i++){
        const x=r()*w,b=top(x)+5+r()*43
        stroke('#ffc7794d',1,x,b,x+r()*45,b-2)
      }
    }
  }
  function viaduct(r,w){
    for(let x=-10;x<w;){
      const bw=30+r()*86
      tower(r,x,298+r()*115,bw,363,'#192248','#4e6dd5',true);x+=bw+5
    }
    // Rear suspended rail and two luminous tracks.
    g.save();g.globalAlpha=.57;g.translate(0,360);g.rotate(-.14)
    for(let x=-90;x<w+90;x+=320){
      stroke('#26244d',4,x,-146,x,5,x+322,4,x+322,-145)
      curve('#372451',2,x,-143,x+95,8,x+220,8,x+320,-143)
      for(let i=1;i<16;i++){
        const t=i/16
        rect('#372451',x+t*320,-142+449*t*(1-t),1.5,143-449*t*(1-t))
      }
      rect('#1c2148',x-9,-142,18,505)
      rect('#3f467b',x-7,-135,6,490)
      rect('#f87dc0',x-7,-133,4,68)
      oval('#ffc9d9',x,-145,3)
    }
    rect('#131e44',-35,0,w+100,14)
    rect('#9285dd',-35,0,w+100,1.5)
    rect('#a63e81',-35,8,w+100,1)
    for(let i=0;i<w/17;i++)rect('#85edfe96',i*17,11,9,3)
    g.restore()
    rect(wash(268,571,'#1b163200','#483066ae','#14152f'),0,268,w,422)
    for(let x=-10;x<w;){
      const bw=24+r()*70
      tower(r,x,444+r()*108,bw,222,'#121433','#3961a8b2',true)
      x+=bw+6
    }
    rect(wash(447,588,'#0d153000','#0b1126c4'),0,447,w,220)
  }
  function middle(r,w){
    if(alpine){
      woods(r,w,0)
      rect(wash(282,402,'#e9fafe00','#b2e0ebd3'),0,282,w,355)
      woods(r,w,1)
      rect(wash(388,613,'#2a526000','#132949'),0,388,w,277)
    }else if(desert)dunes(r,w)
    else if(city)viaduct(r,w)
    else{
      crag(r,-14,185,217,293,'#26464b','#98aba1')
      crag(r,1041,174,283,290,'#1b4049','#aec0af')
      crag(r,646,282,215,147,'#618c89','#bfd8c5')
      crag(r,1380,229,178,284,'#203b49','#bdd1b9')
      rect(wash(262,418,'#eee7c800','#faf3db','#bbc8b7'),0,262,w,411)
      for(let i=0;i<58;i++){
        const xx=r()*w,yy=388+r()*187
        polygon('#f7f6d787',xx,yy,xx+67,yy-1,xx+84+r()*94,yy,xx+r()*47,yy+2)
      }
      // A little sail leaves a broken reflection on the paper wash.
      for(const sx of [573,1126]){
        const sy=439+(sx%13)
        polygon('#49645f',sx-16,sy,sx+15,sy,sx+7,sy+5,sx-9,sy+5)
        stroke('#536763',1,sx,sy,sx,sy-30)
        polygon('#9b5b47',sx-1,sy-29,sx-10,sy-6,sx-1,sy-5)
        polygon('#577069',sx+1,sy-25,sx+12,sy-7,sx+1,sy-6)
        for(let i=0;i<10;i++)stroke('#46666659',.9,sx-10+r()*10,sy+9+i*2,sx+9-i*.7,sy+9+i*2)
        stroke('#fff8d8',1,sx-29,sy+6,sx+17,sy+6)
      }
      pine(r,0,466,277,'#123736')
      pine(r,w*.84,551,276,'#163231')
      for(let j=0;j<8;j++){
        const x=r()*w,y=491+r()*116
        crag(r,x,y,162+r()*63,194,'#2d5151','#111b2a')
      }
    }
  }

  function cactus(x,y,h){
    g.save();g.translate(x,y);g.scale(h/65,h/65)
    stroke('#592c41',12,0,1,0,-62)
    stroke('#793846',7,1,0,1,-60)
    stroke('#51293e',8,-16,-48,-16,-33,-13,-29,0,-29)
    stroke('#51293e',9,14,-39,14,-22,11,-18,0,-18)
    stroke('#ec9563',1.6,17,-37,17,-20,13,-18)
    stroke('#f49660',2,4,-60,4,-30)
    oval('#fb463e',-16,-53,4,6,-.5)
    oval('#ff9a4f',-13,-54,2,4,.5)
    g.restore()
  }
  function flag(px,py,h,dir){
    g.save();g.translate(px,py);g.scale(dir,1)
    stroke(shade,4,0,2,0,-h)
    stroke(accent,1.3,-1,1,-1,-h)
    oval('#fa9537',0,-h,4)
    const wave=sin(clock*4)*4
    polygon('#ad2b37',1,-h+8,47,-h+6+wave,39,-h+16+wave,48,-h+24+wave,15,-h+27,1,-h+24)
    polygon('#ff5a37',1,-h+5,14,-h+9,43,-h+5+wave,34,-h+14+wave,40,-h+21+wave,15,-h+24,1,-h+21)
    polygon('#fff0ac',7,-h+14,15,-h+11,21,-h+15,14,-h+19)
    g.restore()
  }
  function tuft(r,x,y,c){
    for(let t=0;t<6;t++){
      polygon(c,x-2,y,x+(r()-.5)*23,y-r()*13-2,x+2,y)
    }
  }
  function rock(w,depth,r){
    const mid=alpine?'#367491':ink?'#476053':'#9e4542'
    const bright=alpine?'#79b7c5':ink?'#8f9d7f':'#ed7840'
    const low=alpine?'#14273f':ink?'#13282b':'#4c203a'
    const edgePath=[0,1,w,1,w-2,16,w-11,27,w-14,26,w-18,depth*.49]
    for(let i=9;i>=1;i--){
      const d=depth*(.43+sin(i*.314)*.38+.23*r())
      edgePath.push(w*i/10+4,d,w*i/10-4,d-6-r()*6)
    }
    edgePath.push(12,depth*.47,7,16,3,17)
    polygon(wash(6,depth,mid,shade,low),...edgePath)
    g.save();g.clip()
    for(let j=0;j<w+30;j+=14+r()*11){
      const h=(.23+r()*.83)*depth
      polygon(r()>.48?mid:low,j,6,j+24,13,j+21,h*.56,j+5,h,j-7,h*.49)
      polygon(r()>.55?bright:'#d2faff31',j,6,j+10,10,j,h*.5,j+6,h,j-9,h*.36)
      stroke('#0c112e53',1.4,j+13,15,j+12,h*.54,j+4,h*.7)
    }
    if(desert){
      for(let j=18;j<depth;j+=6+r()*12){
        const dy=r()*9
        polygon('#ff9b5248',0,j+dy,w*.72,j,w,j-3,w,j+2,0,j+dy+2+r()*7)
        stroke('#45163294',1,0,j-2,w,j-6)
      }
    }else if(ink){
      for(let j=0;j<35;j++){
        const u=r()*w
        stroke('#101f2390',r()*3,u,10,u-7,19+r()*35)
      }
    }
    rect(wash(9,30,'#0c12276e','#0c122700'),0,9,w,20)
    g.restore()
    polygon(shade,0,2,w,2,w-3,16,w-35,19,w-73,14,59,19,5,16)
    if(alpine)for(let j=6;j<w-9;j+=7+r()*29){
      const bottom=zig?17+r()*15:19+r()*44
      polygon('#77ceed',j,10,j+12,10,j+4,bottom)
      polygon('#dcfcff',j,11,j+5,11,j+4,bottom)
    }
    const lip=desert?'#ffb04b':ink?'#849b56':'#9bddf5'
    const surface=desert?'#ffe097':ink?'#e1dc9c':'#fbffff'
    polygon(lip,-1,0,w+1,0,w+2,8,w-3,13,w*.72,11,w*.58,16,w*.49,13,17,14,-2,11)
    polygon(surface,-1,0,w+1,0,w,5,w*.86,8,w*.73,5,w*.48,7,w*.32,5,w*.12,10,-2,6)
    for(let j=2;j<w-8;j+=7+r()*17){
      if(alpine)oval('#f9ffff',j+5,3,5+r()*7,3+r()*2)
      else stroke(desert?'#b8552d':'#587140',1.5,j,7,j+6,7)
    }
  }
  function gantry(w,r){
    const depth=zig?34:48
    polygon('#080f24',0,0,w,0,w-1,18,w-10,19,w-21,depth,18,depth,8,22,0,19)
    for(let k=12;k<w-20;k+=26){
      polygon('#243460',k,13,k+22,13,k+15,depth-7,k+7,depth-7)
      stroke('#635592',2,k+4,19,k+17,19,k+9,depth-9)
      if(r()>.5)rect('#6de9f5',k+8,20,8,2)
    }
    if(!zig){
      curve('#13102c',4,17,35,31,72,w-35,94,w-27,29)
      curve('#29204f',2,47,38,72,89,w-46,79,w-29,36)
    }
    rect('#413868',9,depth-5,w-18,5)
    rect('#f85ac7',23,depth-2,w-46,2)
    rect('#324675',-2,0,w+4,15)
    rect('#0b1943',2,4,w-4,9)
    for(let j=7;j<w-5;j+=14)rect('#5ffaff',j,6,9,3)
    for(let i=0;i<3;i++)polygon('#ffb645',w*.5-24+14*i,11,w*.5-17+14*i,4,w*.5-10+14*i,4,w*.5-17+14*i,11)
    rect('#c3ffff',-1,0,w+2,4)
    glow(6,5,27,'#39eaff9c');glow(w-6,5,27,'#39eaff9c')
    for(const k of [26,w-26]){
      rect('#090f2a',k-10,depth,20,5)
      rect('#ffc4f7',k-7,depth+5,14,3)
      glow(k,depth+9,26,'#f72dfea5')
    }
  }
  function platform(p,i){
    const r=random(seed*61+i*805)
    const w=p.width
    g.save();g.translate(p.x,p.y)
    if(i===last){
      const t=clock-landed
      g.translate(0,5*sin(t*28)*Math.exp(-t*12))
    }
    const west=zig&&i%2
    const side=west?w-27:27
    if(!i){
      if(alpine){
        fir(68,4,135,'#183553','#badfed');fir(107,3,81,'#285374','#e5fcff')
      }else if(desert){
        cactus(74,4,88);cactus(109,5,47)
      }else if(ink)pine(r,61,9,126,'#132f31')
      else{
        rect('#151939',69,-105,11,106);rect('#3c4578',70,-105,5,105)
        for(let j=0;j<3;j++){
          const b=-99+j*20
          polygon('#5cfbff',63,b,84,b,84,b+3,63,b+3)
        }
        stroke('#101533',4,104,0,104,-45,66,-45)
        rect('#e753b0',82,-39,21,6)
      }
      flag(zig?37:137,0,73,1)
    }else if(i===target)flag(side,0,zig?63:79,west?-1:1)
    else if(!zig){
      if(alpine)fir(side,2,38+r()*48,'#205071','#d6f0fa')
      if(desert)cactus(side,1,32+r()*24)
      if(ink&&i%2===1)pine(r,side,4,47+r()*22,'#26423e')
      if(city){
        stroke('#171636',4,side,0,side,-28)
        oval('#72ffff',side,-28,4)
        glow(side,-28,14,'#64faffb2')
      }
    }
    if(!city){
      for(let k=0;k<7;k++){
        const u=r()>.5?r()*29+2:w-3-r()*31
        if(ink||desert)tuft(r,u,2,ink?'#577151':'#cc542c')
        else oval('#e6fbff',u,2,7+r()*6,3+r()*4)
      }
      rock(w,zig?43:(!i?245:92+r()*54),r)
    }else gantry(w,r)
    if(i<target){
      const exit=zig&&i%2?-1:1
      g.save();g.translate(exit>0?w-18:18,9);g.scale(exit,1)
      for(const a of [-11,-3])stroke(city?'#fff8a9':ink?'#a73b29':'#733441',2.7,a,-3,a+3,0,a,3)
      g.restore()
    }
    g.restore()
  }

  function star(x,y,r,c){
    polygon(c,x,y-r,x+r*.29,y-r*.29,x+r*.78,y,x+r*.29,y+r*.29,
      x,y+r,x-r*.29,y+r*.29,x-r*.78,y,x-r*.29,y-r*.29)
  }
  function mark(p,i){
    const active=i===score+1
    const px=p.cx,py=p.y-49+sin(clock*3.9+i)*4
    if(i<=score){
      const t=clock-lit
      oval('#23344d6b',px,p.y-1,14,3)
      oval('#fff6a3',px,p.y-2,9,2)
      if(i===score&&t<.53){
        g.save();g.globalAlpha=1-t/.53
        arc('#fffac5',3,px,py,16+t*112)
        arc('#ffb835',1,px,py,10+t*92)
        g.restore()
      }
      return
    }
    g.save();g.translate(px,py)
    const pulse=sin(clock*4+i)
    const size=(active?1.02:.78)+pulse*.04
    g.scale(size,size)
    if(active){
      glow(0,0,58,'#ffed73d0')
      glow(0,0,30,'#fff3a6ef')
      for(let j=0;j<3;j++){
        const a=j*tau/3+clock*.96
        arc('#fff8cc',1.6,0,0,26,a,a+1.49)
        oval('#ffdc5e',cos(a)*26,sin(a)*26,2.2)
      }
    }
    oval('#553248',0,0,15)
    arc('#ffc137',3,0,0,15)
    star(0,0,22,'#6e4035')
    star(0,0,19,'#ffbe22')
    polygon('#fff3ac',0,-19,5,-5,0,0,-15,0,-5,-5)
    polygon('#e76c15',0,19,5,5,15,0,0,0)
    star(0,0,8,'#ffffed')
    star(14,-17,active?5:3,white)
    g.restore()
  }
  function courier(){
    const grounded=on>=0, speed=abs(vx)/tuning.speed
    const run=grounded?speed:0, walk=sin(stride)
    const bounce=clock-landed, lift=clock-jumped
    const settle=grounded?sin(bounce*33)*Math.exp(-bounce*13):0
    const spring=grounded?5*sin(bounce*28)*Math.exp(-bounce*12):0
    const stretch=1-.32*settle+.14*Math.exp(-lift*10)
    const sway=grounded?sin(clock*3.3)*1.12-abs(walk)*run*3:0
    const lean=clamp(vx*face/2200,-.16,.17)
    let shadow
    for(const p of pads)if(x>=p.x&&x<=p.x+p.width&&p.y>=y-1&&(!shadow||shadow.y>p.y))shadow=p
    if(shadow){
      const d=shadow.y-y
      g.save();g.globalAlpha=clamp(1-d/220,0,1)
      oval('#15223a71',x,shadow.y+2+spring,26,4)
      oval('#0f1a39a6',x,shadow.y+1+spring,15,2)
      g.restore()
    }
    g.save();g.translate(x,y+spring)
    g.scale(face*(2-stretch),stretch)
    const t=clock*7
    // Far boot, satchel and scarf are drawn behind the coat.
    function boot(sign){
      const dx=grounded?sign*(7+walk*12*run):sign*(11+(vy>0?4:0))
      const y1=grounded?-4-min(1,max(0,cos(stride)*sign))*run*9:(sign===1?-6:-15)
      stroke(dark,8,sign*4,-16+sway,dx,y1)
      oval(dark,dx+1,y1,8,5)
      oval(sign>0?'#b4532a':'#7e3533',dx+1,y1-1,6,3.3)
      stroke('#ffc262',1.7,dx-4,y1+2,dx+6,y1+2)
    }
    boot(-1)
    g.save();g.translate(0,sway)
    g.rotate(lean)
    const tail=22+speed*23
    const band=-34+sin(t)*3+clamp(-vy*.029,-17,17)
    curve('#781e33',10,-8,-34,-24,-43,-tail+7,band-6,-tail-6,band-1)
    curve('#f03d28',8,-8,-35,-24,-44,-tail+7,band-7,-tail-6,band-2)
    polygon('#ff6230',-tail-3,band-7,-tail-16,band-6,-tail-11,band-3,-tail-14,band+2,-tail-3,band+1)
    curve('#ffad41',2,-9,-38,-19,-44,-tail+1,band-8,-tail-8,band-5)
    curve('#d22d2e',4,-9,-34,-24,-36,-tail+7,band+14,-tail-5,band+9)
    oval('#192238',-13,-23,9,13,.19)
    oval('#99502a',-14,-23,7,10,.19)
    stroke('#ffd182',2,-19,-25,-14,-21,-8,-24)
    // Cropped jacket and crossbody strap.
    oval(dark,0,-23,15,16)
    oval('#108e96',0,-23,13,13)
    oval('#7fe1cf',7,-22,5,10)
    stroke('#23304a',4,-7,-31,9,-15)
    stroke('#ffb453',1.7,-8,-31,8,-15)
    polygon('#f45725',-12,-36,15,-35,11,-29,-10,-30)
    const armX=grounded?-12-walk*10*speed:-21,armY=grounded?-19+cos(stride)*speed*5:-30+vy*.009
    stroke(dark,10,-7,-29,armX,armY)
    stroke('#14757c',6,-7,-29,armX,armY)
    oval(dark,armX,armY,5.8,6)
    oval('#fff0cc',armX,armY-1,4.1,4.4)
    const hand=grounded?14+walk*8*speed:21
    oval(dark,hand,grounded?-24:-31,5,6)
    oval('#ffe9b3',hand,grounded?-25:-32,3.6,4)
    // Two flexible ears, a cream flight cap and a single curved blue visor.
    g.save();g.translate(2,-47);g.rotate(-lean*.4+(grounded?0:vy*.00023))
    for(let i=0;i<2;i++){
      const a=(i?-.12:-.57)-speed*.29+sin(t+i)*.048+(grounded?0:vy*.00028)
      g.save();g.translate(i?6:-8,-10);g.rotate(a)
      oval(dark,0,-10,6.1,i?14:15)
      oval('#fff1c8',0,-10,4.3,i?12:13)
      oval('#ee7842',1,-9,1.9,8)
      g.restore()
    }
    oval(dark,0,0,22,19)
    oval('#ffd287',0,-.5,19.5,16.5)
    oval('#fff6da',0,-3,19.4,14)
    polygon('#fff6da',-17,2,-24,3,-17,7,-21,9,-12,11)
    stroke('#ee652b',3,-7,-14,-11,-4,-9,8)
    oval(dark,6,1,16.7,12)
    oval('#126270',6,0,14.6,9.8)
    oval('#103448',7,2,14,8)
    curve('#4ad7de',1.8,-5,-3,0,-9,11,-9,16,-5)
    const eye=clock%4.7>4.53?.7:3.5
    oval('#c6fffa',4,1,2.1,eye);oval('#c6fffa',15,1,1.7,eye)
    oval(dark,-13,3,7)
    oval('#ef7037',-13,3,5.2)
    oval('#ffdba0',-12,2,2.4)
    g.restore();g.restore()
    boot(1)
    g.restore()
  }
  function particles(){
    for(const s of streak){
      g.save();g.globalAlpha=s.left*2
      stroke('#ffae4d',2,s.x-face*19,s.y-32,s.x-face*32,s.y-32)
      g.restore()
    }
    for(const p of effects){
      const f=p.left/p.life
      g.save();g.globalAlpha=min(1,f*2)
      if(p.kind===2)star(p.x,p.y,p.size*f*1.5,p.size>4?'#ffbf23':'#fffce6')
      else oval(sparkColor,p.x,p.y,p.size*f,p.size*.66*f)
      g.restore()
    }
    if(landings&&clock-landed<.28){
      const u=(clock-landed)/.28
      g.save();g.globalAlpha=1-u
      g.translate(landingX,pads[last].y);g.scale(1,.23)
      arc(sparkColor,3.5,0,0,8+34*u);g.restore()
    }
  }

  function weather(){
    if(!city){
      for(let i=0;i<6;i++){
        const a=i%2?1:-1
        const px=235+((clock*17-camX*.13+4800)%600)+i*22,py=110+sin(clock*.55+i)*4+abs(i-3)*9-camY*.11
        const flap=sin(clock*5+i)*4
        curve(ink?'#2b3f41':'#354257a5',1.7,px-8,py+flap,px-4,py+flap,px-2,py,px,py+2,
              px+2,py+a,px+5,py+flap-2,px+8,py+flap-1)
      }
    }else{
      for(let i=0;i<8;i++){
        const xx=(i*317+clock*(24+i*7)+1750-camX*.21)%1300-140
        const yy=105+i*14-camY*.21
        stroke('#f9bad680',1,xx-28,yy,xx,yy)
        stroke(i%2?'#7afff8':'#ff617e',2,xx-4,yy,xx,yy)
      }
    }
    for(const [px,py,u,v] of dust){
      const drift=city?112:desert?110:18
      const speed=city?294:desert?2:19
      const a=((px-clock*drift*(1+u)-camX*.53)%1010+1010)%1010-20+sin(clock*2+v*tau)*7
      const b=((py+clock*speed*(1+u)-camY*.51)%580+580)%580-16
      if(city)stroke('#a6dfff52',.9,a,b,a-4,b+9+u*6)
      if(alpine)oval('#ffffffb0',a,b,.6+u*1.6)
      if(ink)oval('#c03627ae',a,b,2.8+u*1.6,1.6,clock*2+v*tau)
      if(desert)stroke('#ffdf9a81',1.3,a,b,a+3+v*14,b-1)
    }
  }
  // Fast parallax at the bottom lip, kept below every reachable landing surface.
  function foreground(){
    const offset=(camX-initialCam)*.74, chunk=floor(offset/330)
    for(let j=chunk;j<=chunk+3;j++){
      const r=random(seed*11+j*121)
      const px=330*j-offset+26
      if(city){
        for(let i=0;i<4;i++){
          const tx=px+r()*235,ty=502+r()*55
          const c=i%2?'#f949b756':'#58c3eb47'
          glow(tx,ty,16,c);oval(c,tx,ty,3+r()*3)
        }
      }
      if(alpine){
        for(let i=0;i<5;i++)fir(px+r()*107,578,50+r()*52,'#122f49','#285475')
      }
      if(desert){
        polygon('#51233b',px-145,549,px-13,514,px+77,526,px+197,553)
        g.save();g.translate(px-5,520);g.scale(1.7,2.4)
        tuft(r,0,2,'#51233b');tuft(r,8,3,'#51233b');g.restore()
      }
      if(ink){
        for(let i=0;i<6;i++){
          const x=px-r()*57,b=502+r()*30
          stroke('#1a3938',1.4,x+27,552,x,b)
          polygon('#1a3938',x+12,b+20,x-8,b-11,x+6,b+2)
          polygon('#27483d',x+15,b+26,x+9,b-7,x+17,b+10)
        }
      }
    }
  }
  function paint(ctx){
    g=ctx
    g.lineCap=g.lineJoin='round'
    layer(0,1216,728,100,.087,sky)
    layer(1,1568,864,206,.217,middle)
    weather()
    g.save();g.translate(-camX,-camY)
    for(let i=0;i<pads.length;i++){
      const p=pads[i]
      if(p.x-camX>1007||p.x+p.width-camX<-48||p.y-camY>680||p.y-camY<-284)continue
      platform(p,i)
    }
    for(let i=1;i<pads.length;i++){
      const p=pads[i]
      if(p.cx-camX>=-70&&p.cx-camX<=1030&&p.y-camY>=-12&&p.y-camY<=670)mark(p,i)
    }
    particles();courier()
    g.restore()
    foreground()
    // Show where an off-screen missed stamp is, without duplicating the shell HUD.
    const next=pads[score+1]
    if(next){
      const a=next.cx-camX,b=next.y-48-camY
      const xx=clamp(a,32,928),yy=clamp(b,32,508)
      if(a!==xx||b!==yy){
        g.save();g.translate(xx,yy);g.rotate(Math.atan2(b-yy,a-xx))
        oval(shade,0,0,13);star(0,0,11,'#ffcc4a')
        polygon('#ffe7a4',14,-7,24,0,14,7)
        g.restore()
      }
    }
    g=null
  }
  function draw(ctx){
    ctx.save()
    paint(ctx)
    ctx.restore()
  }
  return {step,draw,snapshot,reset}
},
pulse:function createScene(config) {
  const {engine, world, feel, pattern, difficulty, seed, target}=config||{}
  if(engine!=='pulse'||!['ink','alpine','dusk','neon'].includes(world)||
    !['flow','weight','snap'].includes(feel)||!['pulse','switch','sweep'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999) throw new TypeError('节奏演出配置有误')
  const {PI,sin,cos,floor,round,abs,sqrt,max,min}=Math, tau=PI*2
  const clamp=(v,a=0,b=1)=>max(a,min(v,b)), lerp=(a,b,t)=>a+(b-a)*t
  const dual=pattern==='switch', long=pattern==='sweep'
  const [period,baseWindow,maxLives]={
    easy:[42,8,4], normal:[36,6,3], hard:[30,4,2]
  }[difficulty]
  // 毫秒半窗取整到模拟帧。厚重偏向晚按，平顺留更多提前量，灵敏直接响应。
  const [front,back,repeatLock,perfectMs]={
    flow:[2,1,4,58], snap:[0,0,2,45], weight:[-1,2,8,50]
  }[feel]
  const early=baseWindow+front, late=baseWindow+back
  const tight=min(early,late,floor(60*perfectMs/1000))
  const phrase=long?2:3, goal=target*phrase
  const keys=dual?['left','right']:['action']
  function stream(salt) {
    let value=(Math.imul(seed,2654435761)^salt)>>>0
    return ()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296}
  }
  const chart=[], compose=stream(0x46c1)
  let at=4*period, left=compose()<.5, run=0
  for(let id=0;id<goal+maxLives+2;id++) {
    // 半拍整数网格，换轨最多同方向两次。连音头尾、下一拍之间均有松手空隙。
    const key=dual?(left?'left':'right'):'action'
    const duration=long?period*(id===0?1.5:1+floor(compose()*3)*.5):0
    const end=at+duration
    chart.push({id,start:at,end,key})
    if((++run>=2)||id===0||compose()<.69) {left=!left;run=0}
    let gap=1
    if((id+1)%phrase===0) gap=compose()<.5?2:1.5
    else if(id>0&&compose()<(long?.32:.28)) gap=1.5
    at=end+gap*period
  }
  const band=createBand({world,seed,period,chart})
  let state, enabled=false, context=null
  function dispose() {
    enabled=false
    context=null
    try {band.dispose()} catch {}
  }
  function audio(ctx,on=true) {
    if(!on||!ctx||state.status!=='playing') {dispose();return false}
    try {
      enabled=!!band.enable(ctx,true,state.tick)
      context=enabled?ctx:null
    } catch {dispose()}
    return enabled
  }
  function reset() {
    const saved=enabled?context:null
    if(state)dispose()
    state={tick:0,status:'playing',index:0,score:0,hits:0,perfect:0,combo:0,bestCombo:0,
      misses:0,lives:maxLives,repairs:0,holding:false,headError:0,previous:0,pressTick:-1000,
      last:'',lastDelta:0,lastTick:-1000,lastKey:'',restored:false,attempts:0,ignored:0}
    if(saved)audio(saved,true)
  }
  reset()
  function sound(kind) {
    if(enabled)try {band.feedback(kind,state.tick)} catch {dispose()}
  }
  function mark(text,key,error,restored=false) {
    Object.assign(state,{last:text,lastKey:key,lastDelta:error,lastTick:state.tick,restored})
  }
  function resolve(note,error,why='') {
    const s=state
    s.holding=false
    s.index++
    if(why) {
      s.combo=0;s.lives--;s.misses++
      mark(why,note.key,error)
      sound('miss')
      if(s.lives===0)s.status='lost'
    } else {
      const precise=abs(error)<=tight && (!long||abs(s.headError)<=tight)
      if(precise)s.perfect++
      s.hits++;s.combo++;s.bestCombo=max(s.combo,s.bestCombo)
      s.score=floor(s.hits/phrase)
      const restored=s.combo%4===0 && s.lives<maxLives && s.repairs<2
      if(restored){s.repairs++;s.lives++}
      mark(precise?'perfect':'good',note.key,error,restored)
      sound(precise?'perfect':'good')
      if(s.hits===goal)s.status='won'
    }
    if(s.status!=='playing') sound(s.status)
  }
  function step(dt,input={}) {
    const s=state
    if(s.status!=='playing'||!(dt>0))return
    s.tick++
    if(enabled)try {band.advance(s.tick)} catch {dispose()}
    const note=chart[s.index]
    const mask=dual?((input.left?1:0)|(input.right?2:0)):(input.action?4:0)
    const edge=mask&~s.previous
    s.previous=mask
    if(s.holding) {
      const d=s.tick-note.end
      if(d>late)resolve(note,d,'over')
      else if(!mask)resolve(note,d,d< -early?'short':'')
      return
    }
    const d=s.tick-note.start
    if(d>late) {resolve(note,d,'miss');return}
    if(!edge)return
    s.attempts++
    if(s.tick-s.pressTick<repeatLock){s.ignored++;return}
    s.pressTick=s.tick
    // 在目标尚远时试键只提示。进入半拍预备区后乱按会消耗本音，不能靠连按包办。
    if(d< -period/2) {mark('wait',note.key,d);return}
    if(d< -early) {resolve(note,d,'early');return}
    if(dual && mask!==(note.key==='left'?1:2)) {resolve(note,d,'wrong');return}
    if(long) {
      s.holding=true;s.headError=d
      mark('hold',note.key,d);sound('hold')
    } else resolve(note,d)
  }
  const reason={early:'抢拍',wrong:'错轨',miss:'漏拍',short:'松早了',over:'松晚了'}
  function snapshot() {
    const s=state,n=s.status==='playing'?chart[s.index]:null
    const next=n?{...n,ticksUntil:n.start-s.tick,releaseInTicks:n.end-s.tick}:null
    const progress=s.hits%phrase
    let hint=dual?'箭头进圈，按对应左右键':long?'头到按住，尾到松开':'音符进圈，点按一下'
    if(s.holding)hint='保持按住，尾环到圈时松开'
    else if(reason[s.last]&&s.tick-s.lastTick<22)hint=reason[s.last]+'，跟下一拍'
    if(s.status==='lost')hint=(reason[s.last]||'断拍')+'，重试时看底部光圈'
    if(s.status==='won')hint='演出完成 · 最长连击 '+s.bestCombo
    return {engine,world,feel,pattern,difficulty,seed,target,status:s.status,score:s.score,hint,
      tick:s.tick,next,holding:s.holding,hits:s.hits,misses:s.misses,perfect:s.perfect,
      combo:s.combo,bestCombo:s.bestCombo,lives:s.lives,maxLives,repairs:s.repairs,goal,
      phrase,progress,period,bpm:3600/period,earlyTicks:early,lateTicks:late,tightTicks:tight,
      repeatLock,attempts:s.attempts,ignored:s.ignored,last:s.last,lastKey:s.lastKey,
      lastDelta:s.lastDelta,lastTick:s.lastTick,headDelta:s.holding?s.headError:null,
      accuracy:s.index?round((s.perfect+.6*(s.hits-s.perfect))/s.index*1000)/1000:null}
  }
  // 远景和谱面分开取种，换景不改节拍与输入。
  const ink=world==='ink', snow=world==='alpine', city=world==='neon'
  const base={
    alpine:['#071336','#184d83','#61e4dc','#c7faff','#0a2451','#081537','#72fbec','#baffff'],
    dusk:['#481d57','#e46168','#ffac51','#ffe7a6','#733044','#2d133d','#ff9f54','#ffdfa1'],
    neon:['#10082e','#39196d','#aa41aa','#fb748d','#21155e','#100934','#cf77ff','#6afdff'],
    ink:['#8ba899','#d9dfc5','#f9f3d3','#fff8e1','#355258','#102b34','#d5e5be','#d6ffec']
  }[world]
  const [sky0,sky1,sky2,haze,ridge,night,edge,shine]=base
  const rnd=stream(0x1749), pts=Array.from({length:112},()=>[rnd(),rnd(),rnd(),rnd()])
  const mint='#46fff1', amber='#ffc458', ruby='#ff537e'
  const color=k=>k==='left'?amber:k==='right'?mint:long?'#acff98':city?'#ffd363':'#54faff'
  let c,t,beat,age,kick,miss
  function fill(paint,stroke,w=1) {
    if(paint){c.fillStyle=paint;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
  }
  function path(points,paint,stroke,w) {
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c[i?'lineTo':'moveTo'](points[i],points[i+1])
    if(paint)c.closePath()
    fill(paint,stroke,w)
  }
  const line=(col,w,...points)=>path(points,null,col,w)
  function oval(x,y,rx,ry,paint,stroke,w=1,angle=0) {
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,tau);fill(paint,stroke,w)
  }
  const dot=(x,y,r,col)=>oval(x,y,r,r,col)
  function box(x,y,w,h,col) {c.fillStyle=col;c.fillRect(x,y,w,h)}
  function grad(g,colors){
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  const vertical=(y,h,...cols)=>grad(c.createLinearGradient(0,y,0,y+h),cols)
  function glow(x,y,r,col) {
    const g=grad(c.createRadialGradient(x,y,0,x,y,r),[col+'c0',col+'42',col+'00'])
    box(x-r,y-r,2*r,2*r,g)
  }
  function arc(x,y,r,a,b,col,w) {
    c.beginPath();c.arc(x,y,r,a,b);fill(null,col,w)
  }
  function star(x,y,r,col) {
    path([x,y-r*1.45,x+r*.23,y-r*.23,x+r,y,x+r*.23,y+r*.23,x,y+r*1.45,x-r*.23,y+r*.23,x-r,y,x-r*.23,y-r*.23],col)
  }
  function text(str,x,y,size,col,weight=800) {
    c.font=weight+' '+size+'px "Microsoft YaHei UI",system-ui,sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle=col;c.fillText(str,x,y)
  }
  function pine(x,y,h,col){
    const w=h*.26
    box(x-w*.065,y-h*.8,w*.13,h*.8,col)
    for(let i=0;i<4;i++) {
      const top=y-h+i*h*.165, b=top+h*.37, d=w*(.54+i*.16)
      path([x,top,x+d,b-4,x+d*.4,b-6,x+d*.7,b,x,b-3,x-d,b-1],col)
    }
  }
  function tundra(){
    // 多层极光，亮边随乐句侧移。
    for(let j=0;j<3;j++){
      for(let i=0;i<122;i++){
        const x=i*8, y=85+j*19+sin(i*.058+t*.35+j*.62)*38+sin(i*.14+j)*9
        const h=(.65+.35*sin(i*.32+j))*98
        const g=vertical(y-h,h,'#49ebe600',j===1?'#99ffce36':'#36ddff22','#7effe144')
        path([x-37,y-h,x-26,y-h,x+10,y,x,y+1],g)
      }
    }
    for(const [x,y,w] of [[14,93,226],[169,79,202],[279,158,154],[716,114,160],[876,56,228],[967,105,157]]) {
      path([x-w,277,x-w*.64,y+88,x-w*.52,y+85,x,y,x+w*.35,y+69,x+w*.44,y+64,x+w,275],vertical(y,174,'#dafbff','#7098bd','#355d95'))
      path([x,y,x-w*.58,262,x-w*.12,y+72,x-w*.16,y+107,x+w*.18,y+98,x+w*.35,y+121,x+w,275,x-w,277],vertical(y,207,'#36477b','#254577','#8bced8'))
      path([x,y,x-w*.42,y+71,x-w*.23,y+53,x-w*.19,y+69,x,y+24,x+w*.12,y+46],'#e0faff')
    }
    for(let j=0;j<2;j++){
      const col=j?night:'#123e64', offset=j*42
      for(const [a,b,q] of pts.slice(0,54)){
        const x=a*960,side=abs(x-480)/480
        if(side>.35)pine(x,300-side*45+offset,15+side*(32+b*62)+q*14,col)
      }
    }
  }
  function dunes(){
    for(let i=0;i<4;i++) {
      const y=205+i*22, arr=[-10,340]
      for(let x=-10;x<1000;x+=10)
        arr.push(x,y+sin(x*.008+i*1.5)*23+cos(x*.02-i)*9)
      path([...arr,1000,350],['#ee8659','#c45643','#913842','#562340'][i])
    }
    for(const [x,y,w] of [[-5,99,110],[88,166,70],[790,144,94],[865,72,130]]) {
      path([x-54,285,x+6,y+60,x+14,y+9,x+18,y,x+w*.73,y+2,x+w*.88,y+64,x+w+45,289],vertical(y,178,'#763050','#ab4147','#ee8151'))
      path([x+18,y,x+w*.42,y+1,x+w*.36,y+85,x+w*.51,250,x-34,286,x+6,y+60],night+'91')
      for(let i=0;i<5;i++)line('#ffab683d',2,x+14,y+18+i*12,x+w*.78,y+20+i*12)
    }
    for(const [x,y,r] of [[257,103,23],[704,117,13],[173,157,9]]){
      const h=y+3*sin(t*.8+x)
      c.save();c.translate(x,h)
      oval(0,0,r,r*1.2,'#813548')
      oval(0,0,r*.68,r*1.19,'#ffca71')
      oval(0,0,r*.32,r*1.2,'#c44849')
      for(const k of [-1,1])line('#762b42',1.5,k*r*.61,r*.9,k*r*.15,r*1.55)
      box(-r*.19,r*1.47,r*.38,r*.25,night)
      c.restore()
    }
  }
  function towers(){
    for(let j=0;j<3;j++){
      for(let i=0;i<24;i++){
        const [a,b,d]=pts[24*j+i],x=i*43-30+j*9,w=20+a*42
        if(abs(x-464)<89+j*19)continue
        const y=207-(38+138*b)*abs(x-480)/480+j*22
        const col=['#553575','#302364',night][j]
        box(x,y,w,277-y,col)
        box(x,y,w*.23,277-y,'#080d2c64')
        line(i%3?'#59c3ff99':'#ff57ab',2,x+w-4,y+6,x+w-4,262)
        if(d<.44){
          line('#171849',2,x+w*.5,y,x+w*.5,y-30)
          dot(x+w*.5,y-30,2.5,'#fa6993')
          box(x+w*.22,y-10,w*.5,10,col)
        }
        for(let h=y+9;h<250;h+=10){
          if(sin(h*20)>-.35)box(x+5,h,w*(j===1?.45:.25),2,d>.54?'#fd71b69a':'#79fff6b8')
        }
      }
    }
    for(const side of [-1,1]){
      c.save();c.translate(480,0);c.scale(side,1)
      path([278,298,306,83,340,54,367,297],'#111844')
      line('#ff63ca',3,286,262,306,83,340,54,345,107)
      line('#70ecff',4,318,88,307,238)
      for(let y=102;y<252;y+=11)line('#714baf',4,330,y,340,y-3)
      c.restore()
    }
  }
  function wash(){
    for(let j=0;j<3;j++) {
      const col=['#8ea296','#4d797a','#23494d'][j]
      for(let i=0;i<12;i++){
        const [a,b,d]=pts[i+11*j],x=94*i-46*j,w=51+a*86
        const y=209+j*25-(180-78*j)*(.3+b*.67)*abs(x-480)/480
        c.beginPath();c.moveTo(x-w*1.3,296)
        c.bezierCurveTo(x-w*.31,y+90,x-w*.27,y-42,x,y)
        c.bezierCurveTo(x+17,y+14,x+w*.18,y+55,x+w,300)
        fill(vertical(y,300-y,col,col+'ae',haze+'35'))
        for(let n=0;n<7;n++)line('#fbefd522',1+d*2,x-w*.1+n*3,y+19+n*2,x+w*(n*.06-.18),y+69+n*6)
      }
    }
    for(let i=0;i<15;i++){
      const [a,b,d]=pts[i];oval(960*a,187+b*84,74+125*d,4+b*12,'#fff8e149')
    }
    // 飞檐和归鹤
    c.save();c.translate(801,245)
    for(let n=0;n<4;n++){
      const y=-26*n,w=59-9*n
      box(-w*.55,y-25,w*1.1,29,'#263f42')
      for(let i=-1;i<2;i++)box(i*w*.29-3,y-16,6,10,'#ffd188')
      path([-w,y-35,-w*.82,y-30,-w*.45,y-34,0,y-50,w*.56,y-32,w*.8,y-30,w,y-36,w*.85,y-25,0,y-22,-w*.85,y-25],night)
    }
    line(night,3,0,-125,0,-156);dot(0,-144,4,night);c.restore()
    for(let n=0;n<4;n++) {
      const x=241+n*31,y=99+sin(n)*14+5*sin(t+n),k=5+3*sin(t*2+n)
      line('#1a3a3a',2,x-11,y-k,x-4,y-3,x,y,x+3,y-4,x+10,y-k)
    }
    line(night,13,-15,192,32,136,90,116,143,80)
    line(night,5,35,138,84,158,155,139,180,144)
    for(const [a,b,d] of pts.slice(3,36)){
      const x=a*176;oval(x,124+25*sin(x*.03)+28*b,8+d*12,4+d*7,night+'d0',null,1,b-.55)
    }
  }
  function panorama() {
    box(0,0,960,340,vertical(0,260,sky0,sky1,sky2,haze))
    for(const [x,y,z,w] of pts) {
      if(ink)break
      const X=x*960,Y=y*178,R=(.5+z*1.1)*(1+.28*sin(t*2+w*40))
      dot(X,Y,R,'#fffbd898')
      if(z>.91)star(X,Y,R*2.6,'#fffde9cc')
    }
    if(snow)tundra()
    else if(city)towers()
    else if(ink)wash()
    else dunes()
    // 日轮、刻度和放射频谱随拍点升降，各世界有各自的地平线。
    const cx=480,cy=134,r=62+beat*2+kick*3
    const disk=ink?'#e0593e':city?'#fc5799':snow?'#73f4ff':'#ffd777'
    glow(cx,cy,167,disk)
    c.save();c.translate(cx,cy)
    const halo=ink?'#99402f8c':'#fff9dd99'
    for(let i=0;i<64;i++){
      const a=tau*i/64
      const x=cos(a),y=sin(a),len=3+(i%4===0?8:0)+beat*7*(.5+.5*sin(i*24+t))+kick*18
      line(halo,i%4===0?3:1,x*(r+11),y*(r+11),x*(r+11+len),y*(r+11+len))
    }
    arc(0,0,r+6,0,tau,halo,1.6)
    for(let k=0;k<3;k++){
      const a=t*.17+tau*k/3
      arc(0,0,r+26,a,a+.68,halo,1.4)
      dot(cos(a)*(r+26),sin(a)*(r+26),3,halo)
    }
    dot(0,0,r,vertical(-r,2*r,ink?'#fa7951':city?'#ffe977':'#ffffff',disk,city?'#cb3292':ink?'#bc382d':snow?'#ceffff':'#ffe586'))
    if(city) {
      c.save();c.beginPath();c.arc(0,0,r,0,tau);c.clip()
      for(let y=-4;y<70;y+=10)box(-80,y,160,1.6+y*.075,'#361560')
      c.restore()
    }
    if(snow) {
      dot(-5,-5,r*.88,'#dfffef9c')
      for(const [x,y,q] of pts.slice(0,18))if((x-.5)**2+(y-.5)**2<.18)
        dot((x-.5)*118,(y-.5)*118,8*q,'#69c1df3c')
    }
    c.restore()
    // 远处水平反射与近岸剪影。
    box(0,249,960,294,vertical(249,291,ridge,night,'#050d21'))
    box(0,248,960,44,vertical(248,44,sky2+'65',sky1+'00'))
    for(let j=0;j<5;j++) {
      const v=249+j*j*.85
      line(shine+'44',1.3,0,v,960,v)
    }
    for(const [x,y,z,d] of pts) {
      const yy=249+252*y*y, side=yy-240
      const xx=x*960+10*sin(d*70+t+y*7)
      line((z>.53?shine:edge)+'3f',1+y*2,xx,yy,xx+side*.55,yy)
    }
    if(city) {
      for(let i=0;i<25;i++) {
        const x=i*43
        const w=4+pts[i][3]*19
        box(x,249,w,85+pts[i][1]*145,vertical(249,198,(i%2?'#ff81de':'#55eeff')+'6a','#652bdd00'))
      }
    } else if(snow) {
      for(let i=0;i<22;i++){
        const [x,y,z]=pts[i],cx=x*960,cy=271+190*y,w=20+88*z
        path([cx-w,cy,cx,cy-w*.2,cx+w,cy+4,cx+w*.18,cy+w*.1],i%2?'#a7f4ff52':'#6ea5df6b')
      }
    } else if(ink) {
      for(let i=0;i<2;i++){
        const x=125+i*690,y=354-i*58
        path([x-42,y-6,x-27,y,x+23,y,x+45,y-7,x+26,y+7,x-21,y+8],night)
        line(haze,2,x,y-44,x,y)
        path([x-4,y-40,x-5,y-6,x-26,y-7],haze)
      }
    } else {
      for(let i=0;i<5;i++){
        const y=376+i*38
        c.beginPath();c.moveTo(-1,y)
        c.bezierCurveTo(230,y-153,502,y+103,962,y-76)
        c.lineTo(962,544);c.lineTo(0,544)
        fill(vertical(y-75,135,'#da6853','#8b3551','#3e1d41'))
      }
    }
  }
  // 轨道直接使用距离判定时刻的剩余帧。p=1 是唯一判定位置，头、尾和箭头共用。
  const hitY=419,originY=208,depth=period*3.1
  const travelTick=()=>state.tick+max(0,3*period-state.tick)*.62
  function point(p,lane=0) {
    const shape=p*(.62+.38*p)
    const bend=(ink?-49:snow?27:city?0:46)*sin(PI*p)*(dual?.35:1)
    const w=.22+.78*p
    return [480+bend+lane*w,originY+(hitY-originY)*shape]
  }
  const rail=k=>k==='left'?-165:k==='right'?165:0
  const width=dual?305:226
  function curve(a,b,lane) {
    const list=[]
    for(let i=0;i<=18;i++)list.push(...point(lerp(a,b,i/18),lane))
    return list
  }
  function ribbon(a,b,x,w,paint,stroke=null,sw=1) {
    path([...curve(a,b,x-w),...curve(b,a,x+w)],paint,stroke,sw)
  }
  function stage() {
    const backdrop=vertical(205,338,ridge+'ee','#101330f5','#0a1126','#070b18')
    ribbon(0,1.45,0,width,backdrop,night,13)
    for(const sign of [-1,1]) {
      const x=width*sign,col=dual?sign===-1?amber:mint:color('action')
      ribbon(0,1.44,x,20,col+'14')
      ribbon(0,1.44,x,6,col+'51')
      line(col,3,...curve(0,1.4,x))
      line('#ffffff75',1.6,...curve(0,1.4,x+sign*13))
      for(let j=1;j<=3;j++)line('#b1dfff20',1,...curve(0,1.45,x*(1-.19*j)))
      // 实时音柱向光轨两侧展开，保留中间音符净空。
      for(let i=0;i<28;i++){
        const p=i/28*1.22
        const [u,v]=point(p,sign*(width+30))
        const h=(8+26*(1+sin(i*.67+t*4.8))+beat*28+kick*30)*(.24+p*.6)
        line('#030e234c',5+5*p,u,v,u+sign*h,v-h*.38)
        line(col+'95',2+4*p,u,v,u+sign*h,v-h*.38)
        dot(u+sign*h,v-h*.38,1.2+p*1.7,'#fff5d3')
      }
    }
    for(let i=0;i<7;i++){
      const delta=i*period-travelTick()%period
      const p=1-delta/depth
      if(p<=0||p>1.32)continue
      const a=point(p,-width),b=point(p,width)
      line('#d4f3ff32',1+1.9*p,...a,...b)
      for(const [x,y] of [a,b])star(x,y,3+4*p,shine)
    }
    if(dual)line('#c6dcff48',2,...curve(0,1.5,0))
    for (const key of keys) {
      const x=rail(key),col=color(key)
      ribbon(.02,1.42,x,74,vertical(208,272,col+'00',col+'11',col+'31',col+'0a'))
      line(col+'42',3,...curve(0,1.4,x))
      for(const k of [-1,1])line(col+'25',1.6,...curve(0,1.4,x+k*73))
    }
    line('#000616b0',12,...point(1,-width),...point(1,width))
    line(shine+'a5',3,...point(1,-width),...point(1,width))
    const x=point(.01)[0]
    glow(x,208,63,shine)
    oval(x,208,63,3.5,'#ffffff')
    for(const [a,b,d,z] of pts.slice(10,43)) {
      const p=(a+t*(.11+.1*d))%1.4
      const [x,y]=point(p,(b-.5)*width*2.2)
      if(abs(x-480)>120||y<250)star(x,y-26*z,1.6+d*2,shine+'ca')
    }
  }
  function glyph(key,x,y,r,col,tail=false) {
    if(tail) {
      arc(x,y,r*.65,0,tau,col,r*.23)
      return
    }
    if(key==='action'){
      if(long) {
        path([x,y-r*.77,x+r*.69,y,x,y+r*.77,x-r*.69,y],col)
      } else {
        dot(x,y,r*.49,col)
        arc(x,y,r*.74,0,tau,col,r*.11)
      }
    } else {
      const k=key==='left'?-1:1
      line(col,r*.29,x-k*r*.66,y,x+k*r*.71,y)
      line(col,r*.29,x+k*r*.12,y-r*.59,x+k*r*.75,y,x+k*r*.12,y+r*.59)
    }
  }
  function targets() {
    const s=state,focus=s.status==='playing'&&chart[s.index]
    for(const key of keys) {
      const col=color(key), here=focus&&focus.key===key
      const d=here?(s.holding?focus.end:focus.start)-s.tick:999
      const hot=d<=early&&d>=-late
      const [x,y]=point(1,rail(key))
      glow(x,y,hot?109:71,hot?'#ffffff':col)
      dot(x,y,52,'#08112d')
      arc(x,y,48,0,tau,col+'6a',8)
      arc(x,y,43,0,tau,hot?'#ffffff':col,hot?7:4)
      if(hot)dot(x,y,36,col+'ab')
      if(here&&d<period){
        const r=49+clamp(d/period)*30
        arc(x,y,r,0,tau,hot?'#fffde1':col+'d2',hot?5:2.8)
        for(let i=0;i<4;i++){
          const a=PI*.25+PI*.5*i
          star(x+cos(a)*r,y+sin(a)*r,hot?8:4,'#ffffff')
        }
      }
      glyph(key,x,y,28,hot?'#08163a':here?'#f2f9fb':col+'be',s.holding)
      for(const sign of [-1,1]){
        const z=x+sign*61
        path([z,y,z+15*sign,y-9,z+15*sign,y+9],col)
      }
    }
  }
  function token(k,p,tail=false) {
    const [x,y]=point(p,rail(k))
    const r=(14+18*p)*(tail?.85:1), col=color(k)
    glow(x,y,r*1.78,col)
    c.save();c.translate(x,y)
    if(tail){
      dot(0,0,r,'#071730')
      arc(0,0,r,0,tau,'#fffad0',4)
      glyph(k,0,0,r,col,true)
    } else if(dual) {
      const shape=[-r*1.22,0,-r*.65,-r*.82,r*.65,-r*.82,r*1.22,0,r*.65,r*.82,-r*.65,r*.82]
      path(shape,'#101c37','#030822',9)
      path(shape,vertical(-r,2*r,'#fffdea',col,col),'#ffffff',3)
      glyph(k,0,0,r*.94,'#07172f')
    } else {
      dot(0,0,r+5,'#0b1e36')
      dot(0,0,r,vertical(-r,2*r,'#ffffff',col,col))
      arc(0,0,r,0,tau,'#f8ffff',3)
      glyph(k,0,0,r,'#101937')
    }
    c.restore()
  }
  function notes() {
    if(state.status!=='playing')return
    for(let i=min(chart.length-1,state.index+6);i>=state.index;i--){
      const n=chart[i],col=color(n.key),lane=rail(n.key),held=i===state.index&&state.holding
      const p=1-(n.start-travelTick())/depth
      if(p<=0)continue
      c.save();c.globalAlpha=clamp(.05+p*3.8)
      if(long){
        const head=held?1:p, tail=1-(n.end-travelTick())/depth
        const a=max(0,tail)
        ribbon(a,head,0,18,held?'#e1ff9d':col+'92',col,3)
        line('#ffffffc0',4,...curve(a,head,0))
        if(tail>0)token(n.key,tail,true)
        if(held){
          const [x,y]=point(1)
          const f=clamp((state.tick-n.start)/(n.end-n.start))
          arc(x,y,57,-PI/2,-PI/2+tau*f,'#fffec8',7)
          for(let j=0;j<7;j++){
            const ang=j*tau/7+t*3
            star(x+67*cos(ang),y+67*sin(ang),6,col)
          }
        }
      } else {
        ribbon(max(.001,p-.20),p,lane,13,col+'38')
        line(col+'94',3,...curve(max(0,p-.18),p,lane))
      }
      if(!held)token(n.key,p)
      c.restore()
    }
  }
  function effects(){
    const s=state
    if(age>30||!s.last||s.last==='wait')return
    const [x,y]=point(1,rail(s.lastKey))
    const col=miss?ruby:s.restored?'#ffe973':color(s.lastKey)
    const f=age/30
    c.save();c.globalAlpha=(1-f)**1.9
    if(!miss){
      const r=52+sqrt(f)*120
      arc(x,y,r,0,tau,col,7-5*f)
      arc(x,y,r*.92,0,tau,'#fffbcf',4-3*f)
    }
    const count=miss?10:s.last==='perfect'?28:17
    for(let i=0;i<count;i++) {
      const [a,b,d]=pts[i],ang=a*tau
      const dist=42+sqrt(f)*(45+b*138)
      const xx=x+dist*cos(ang), yy=y+dist*sin(ang)-60*f+f*f*45
      line(i%2?col:'#fffef0',1+d*4,xx,yy,xx+cos(ang)*18*(1-f),yy+sin(ang)*18*(1-f))
      if(!miss)star(xx,yy,(1-f)*(5+d*8),i%2?'#fffef3':col)
    }
    if(miss){
      line(ruby,10,x-24,y-24,x+24,y+24)
      line(ruby,10,x+24,y-24,x-24,y+24)
    }
    c.restore()
  }
  function pill(x,y,w,h,fillCol,stroke) {
    const r=h/2,q=w/2-r
    c.beginPath();c.arc(x+q,y,r,-PI/2,PI/2);c.arc(x-q,y,r,PI/2,PI*1.5);c.closePath()
    fill(fillCol,stroke,1.8)
  }
  function indicators(){
    const s=state,n=chart[s.index]
    // 让出外壳左上分数、右上提示和左下启动键。
    pill(111,115,158,52,'#07132ddd','#ffffff62')
    text('连击 '+s.combo,111,116,28,s.combo?'#fff7ae':'#deedf8')
    pill(849,115,158,52,'#07132ddd','#ffffff62')
    for(let i=0;i<maxLives;i++){
      const x=849+(i-(maxLives-1)/2)*32,y=115
      path([x,y-15,x+12,y,x,y+15,x-12,y],i<s.lives?'#ff6388':'#364460',i<s.lives?'#fff9eb':'#788395',2.3)
      if(i<s.lives)path([x,y-11,x+1,y-1,x-8,y],'#fff3cf')
    }
    // 在太阳里展示 4 拍起奏、当前乐句进度或判断反馈。
    const ageMark=s.last&&age<23
    const d=s.holding?n.end-s.tick:n.start-s.tick
    const label=s.restored?'回能':miss?reason[s.last]:s.last==='perfect'?'精准':s.last==='hold'?'保持':s.last==='wait'?'等拍':s.lastDelta<0?'稍早':'稍晚'
    const count=s.index===0 && s.tick>0 && s.tick<3*period && !s.holding
    if(ageMark||count) {
      const msg=ageMark?label:String(4-floor(s.tick/period))
      const font=ageMark?(msg.length>2?31:39):57
      const bump=ageMark?kick:beat
      c.save();c.translate(480,133);c.scale(1+.06*bump,1+.06*bump)
      dot(0,0,55,'#0c1435e6')
      text(msg,0,2,font,ageMark&&miss?'#ff8e99':'#fff9cd',900);c.restore()
    } else {
      const hot=d<=early&&d>=-late&&s.status==='playing'
      const g=dual?n.key:'action'
      dot(480,133,51,'#0b1335e6')
      glyph(g,480,133,hot?42:34,hot?'#ffffff':color(g),s.holding)
    }
    for(let i=0;i<phrase;i++){
      const x=111+(i-(phrase-1)/2)*37
      oval(x,155,14,5,s.status==='won'||i<s.hits%phrase?'#fff690':'#101635','#ffefb3',2.2)
    }
    let tip=long?s.holding?'保持按住':'等◆进圈':dual?n.key==='left'?'等进左圈':'等进右圈':'等进圈'
    const hot=s.status==='playing'&&d<=early&&d>=-late
    if(hot)tip=long?s.holding?'松 开':'按 住':dual?n.key==='left'?'按 左':'按 右':'点 按'
    if(s.status!=='playing')return
    const col=color(n.key)
    pill(480,505,176,48,hot?col:'#081332ef',col)
    text(tip,480,506,30,hot?'#0b1428':'#f6fcff')
  }
  function performanceLights(){
    // 灯束跟随真实连击与命中，连续演奏才出现的舞台反馈。
    const level=min(1,state.combo/6)
    for(const sign of [-1,1]){
      const x=480+sign*(width+54)
      const end=x+sign*(90+65*sin(t*1.7+sign))
      const g=vertical(70,348,shine+'00',shine+'28',shine+'6a')
      c.save();c.globalAlpha=.18+.28*level+.37*kick
      path([x-5,425,end-49,70,end+61,70,x+6,425],g)
      c.restore()
      glow(x,420,31,shine)
      star(x,420,6+level*4+kick*8,'#fffcf3')
    }
    for(let i=0;i<26;i++){
      const [a,b,d,z]=pts[i],sign=i%2?-1:1
      const y=442-((b*185+t*(29+d*43))%210)
      const x=480+sign*(width*.93+50+128*a+15*sin(t+z*14))
      c.save();c.globalAlpha=clamp(.04+.38*level+.62*kick)*clamp((y-232)/68)
      star(x,y,1.5+4*d,dual?sign<0?amber:mint:shine)
      c.restore()
    }
  }
  function draw(ctx) {
    c=ctx;c.save()
    try {
      c.beginPath();c.rect(0,0,960,540);c.clip()
      c.globalAlpha=1;c.lineCap='round';c.lineJoin='round'
      t=state.tick/60;beat=(1-(state.tick%period)/period)**3
      age=state.tick-state.lastTick
      kick=clamp(1-age/18)**2
      miss=Boolean(reason[state.last])
      panorama();stage();performanceLights();effects();targets();notes();indicators()
    } finally {c.restore();c=null}
  }
  function createBand({world, seed, period, chart}) {
    // All score times are simulation frames. Only this closure uses the audio clock.
    const beat = period / 60;
    const [root, lead, phrase, shift] = ({
      alpine: [38, 'sine',     [4, 6, 7, 5, 4, 2, 3, 4, 6, 5, 3, 1], 0],
      dusk:   [36, 'triangle', [5, 4, 2, 3, 1, 2, 4, 5, 3, 2, 1, 0], 1],
      neon:   [40, 'triangle', [2, 3, 5, 6, 4, 3, 1, 3, 4, 6, 7, 5], 3],
      ink:    [41, 'sine',     [3, 1, 0, 2, 4, 3, 5, 4, 2, 1, 3, 0], 2]
    })[world] || [38, 'sine', [3, 4, 5, 4, 2, 1], 0];
    const scale = [0, 2, 4, 7, 9, 12, 14, 16];
    const harmony = [[0, 4, 9, 14], [-3, 0, 7, 12], [-7, 0, 4, 9], [-5, 2, 7, 14]];
    let variant = 0;
    for (const c of String(seed)) variant = (variant * 31 + c.charCodeAt(0)) & 255;
    const pitch = n => 440 * Math.pow(2, (n - 69) / 12);
    const melody = i => root + 24 + scale[phrase[(i + 3 * (variant % 4)) % phrase.length]];
    const last = chart.reduce((v, e) => Math.max(v, e.end), 4 * period);
    const score = [];
    function note(frame, n, length, volume, type = 'sine', attack = .006, bend = 1) {
      if (frame <= last) score.push({frame, hz: pitch(n), length, volume, type, attack, bend});
    }
    // A four-pulse pickup, then a different contour over each four-bar cycle.
    for (let i = 0; i < 4; i++) {
      note(i * period, root + 24 + [0, 7, 9, 14][i], .14, .075);
      note(i * period, root + 12, .11, .085, 'sine', .004, 1.7);
    }
    for (let bar = 0, at = 4 * period; at <= last; bar++, at += 4 * period) {
      const chord = harmony[(bar + shift) % 4];
      const bass = root + chord[0];
      for (let j = 1; j < 4; j++) {
        note(at, root + 12 + chord[j], beat * 3.94, .041, 'sine', .13);
      }
      for (const b of [0, 2]) {
        note(at + b * period, bass, beat * (b ? 1.15 : 1.68), .145, 'triangle', .015);
        note(at + b * period, 35, .145, .155, 'sine', .004, 2.65);
      }
      if (world === 'neon' || (bar + variant) % 2) {
        note(at + 3.5 * period, bass + 12, beat * .4, .067, 'triangle');
      }
      for (const b of [1, 3]) {
        note(at + b * period, 81, .052, .033, 'triangle', .002, 1.8);
        if (world === 'neon') note(at + (b + .5) * period, 100, .032, .018);
      }
      for (let j = 0; j < 3; j++) {
        if (j === 1 && (world === 'ink' || bar % 4 === 3)) continue;
        const t = at + (j + .5) * period;
        const n = melody(bar * 3 + j);
        note(t, n, beat * (j === 2 ? 1.16 : .77), .081, lead, world === 'ink' ? .038 : .009);
        if (world === 'alpine') note(t, n + 12, .22, .022);
      }
    }
    for (const e of chart) {
      const n = root + 24 + (e.key === 'left' ? 4 : e.key === 'right' ? 9 : 12);
      note(e.start, n, .144, .078, 'sine', .003);
      if (e.end > e.start) {
        note(e.start, n - 12, (e.end - e.start) / 60, .045, 'sine', .045);
        note(e.end, n + 12, .155, .066, 'sine', .003);
      }
    }
    score.sort((a, b) => a.frame - b.frame);

    const active = new Set();
    let ctx = null, bus = null, cursor = 0, anchor = 0, previous = -1;
    let replyAt = -Infinity, ended = false;
    function release(v, stop) {
      if (!active.delete(v)) return;
      v.osc.onended = null;
      if (stop) {
        try { v.osc.stop(); } catch {} // A closed context may already have stopped it.
      }
      v.osc.disconnect();
      if (v.gain) v.gain.disconnect();
    }
    function silence() {
      for (const v of active) release(v, true);
    }
    function dispose() {
      silence();
      if (bus) bus.disconnect();
      ctx = bus = null;
      previous = -1;
      cursor = 0;
      replyAt = -Infinity;
      ended = false;
    }
    function play(when, hz, length, volume, type = 'sine', attack = .005, bend = 1) {
      if (active.size >= 32) return;
      const v = {osc: ctx.createOscillator(), gain: null, until: when + length + .008};
      active.add(v);
      const osc = v.osc, gain = v.gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(hz * bend, when);
      if (bend !== 1) osc.frequency.exponentialRampToValueAtTime(hz, when + length * .47);
      gain.gain.setValueAtTime(0, when);
      gain.gain.linearRampToValueAtTime(volume, when + Math.min(length * .35, attack));
      if (length >= .32) gain.gain.exponentialRampToValueAtTime(volume * .24, when + length * .72);
      gain.gain.exponentialRampToValueAtTime(.0001, when + length);
      gain.gain.linearRampToValueAtTime(0, v.until);
      osc.connect(gain);
      gain.connect(bus);
      osc.onended = () => release(v, false);
      osc.start(when);
      osc.stop(v.until);
    }
    function seek(tick, now) {
      silence();
      previous = tick;
      anchor = now - tick / 60;
      replyAt = -Infinity;
      ended = false;
      cursor = 0;
      while (cursor < score.length && score[cursor].frame < tick) cursor++;
    }
    function advance(tick) {
      if (!ctx) return;
      if (ctx.state === 'closed') { dispose(); return; }
      try {
        const now = ctx.currentTime;
        for (const v of active) if (v.until < now) release(v, false);
        if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
          silence();
          if (bus) bus.disconnect();
          bus = null;
          return;
        }
        if (ended && tick >= previous) return;
        if (!bus) {
          bus = ctx.createGain();
          bus.gain.value = .58;
          bus.connect(ctx.destination);
          seek(tick, now);
        } else if (tick < previous || tick - previous > 7) seek(tick, now);
        const error = now - anchor - tick / 60;
        if (Math.abs(error) > .105) {
          seek(tick, now);
        } else {
          // Small render/audio clock differences are slewed, never accumulated per frame.
          anchor += Math.max(-.0015, Math.min(.0015, error * .12));
        }
        previous = tick;
        while (cursor < score.length) {
          const e = score[cursor], when = anchor + e.frame / 60;
          if (when > now + .09) break;
          cursor++;
          play(Math.max(now + .003, when), e.hz, e.length, e.volume, e.type, e.attack, e.bend);
        }
      } catch { dispose(); }
    }
    function enable(context, enabled, tick) {
      if (!enabled || !context || context.state === 'closed') { dispose(); return false; }
      if (ctx !== context) {
        dispose();
        ctx = context;
      }
      if (!active.size || tick !== previous || ctx.state === 'suspended' || ctx.state === 'interrupted') advance(tick);
      return !!ctx;
    }
    function feedback(kind, tick) {
      if (!ctx || !bus || ended || ctx.state === 'suspended' || ctx.state === 'interrupted') return;
      try {
        const now = ctx.currentTime + .003;
        if (kind === 'won' || kind === 'lost') {
          ended = true;
          silence();
          const tones = kind === 'won' ? [0, 7, 12, 16] : [7, 2, 0];
          tones.forEach((n, i) => play(now + i * .09, pitch(root + (kind === 'won' ? 24 : 12) + n),
            .55, .105, 'sine', .015));
          return;
        }
        if (tick - replyAt < (kind === 'hold' ? 8 : 2)) return;
        replyAt = tick;
        if (kind === 'miss') play(now, pitch(root + 5), .12, .082, 'triangle', .007, 1.45);
        if (kind === 'hold') play(now, pitch(root + 19), .19, .063, 'sine', .022);
        if (kind === 'good' || kind === 'perfect') {
          play(now, pitch(root + 31), .19, .087);
          if (kind === 'perfect') play(now + .052, pitch(root + 36), .26, .072);
        }
      } catch { dispose(); }
    }
    return {enable, advance, feedback, dispose};
  }
  return {step,draw,snapshot,reset,audio,dispose}
},
duel:function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='duel'||!['ink','dusk','neon','alpine'].includes(world)||
    !['weight','flow','snap'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||!Number.isInteger(seed)||seed<1||seed>9999||
    ![3,5,7].includes(target))throw new TypeError('跃铃双拍配置有误')
  const {PI,sin,cos,floor,min,max,abs,round,sign}=Math, tau=2*PI
  const clamp=(x,a=0,b=1)=>max(a,min(b,x)),mix=(a,b,t)=>a+(b-a)*t
  function noise(i){
    let h=Math.imul(seed+Math.imul(i+171,0x9e3779b1),0x85ebca6b)
    h=Math.imul(h^(h>>>15),0x45d9f3b)
    return ((h^(h>>>16))>>>0)/4294967296
  }
  const timing=pattern==='pulse',aiming=pattern==='switch',chain=pattern==='sweep'
  const ink=world==='ink',ice=world==='alpine',city=world==='neon',sand=world==='dusk'
  const level=['easy','normal','hard'].indexOf(difficulty)
  const [leap,buffer,queue,arc]={snap:[10,3,4,51],flow:[16,8,13,64],weight:[22,5,9,78]}[feel]
  const hearts=[4,3,2][level],need=chain?(level===2?3:2):1
  const early=[19,14,10][level]+(timing?0:3),late=[22,17,12][level]+(timing?0:3)
  const pads=timing?[{x:202,y:382},{x:482,y:382}]:
    chain?[{x:136,y:402},{x:344,y:359},{x:552,y:402}]:[{x:136,y:388},{x:344,y:388},{x:552,y:388}]
  const last=pads.length-1, partner={x:808,y:377}
  const flightPad=()=>pads[s.goal]
  let s
  function enter(phase,span){
    s.phase=phase
    s.age=0
    s.span=span
  }
  function signal(event){
    s.event=event;s.serial++;s.eventAge=0
  }
  const flight=()=>s.phase==='flight'||s.phase==='window'
  function announce(){
    const n=s.round*19+s.charge*3
    s.intent=0;s.aim=0;s.buffered=false;s.pressedEarly=false
    s.queued=0;s.move=null;s.offset=null
    s.goal=timing?1-s.lane:s.lane===1?(noise(n)>.5?2:0):aiming&&noise(n+3)<.66?2-s.lane:1
    const distance=abs(s.goal-s.lane)
    const base=chain?(s.charge?[88,67,52][level]:[108,86,70][level]):[121,101,78][level]
    enter('cue',base+floor(noise(n+1)*10)+(distance-1)*31)
    signal(s.charge?'charge':'cue')
  }
  function reset(){
    s={status:'playing',score:0,phase:'cue',hp:hearts,time:0,tick:0,age:0,span:0,event:'',serial:0,
      eventAge:0,round:0,held:false,direction:0,lane:timing?Number(noise(8)>.5):1,charge:0,buffered:false,
      dodgeCount:0,attempts:0,misses:0,reason:'',combo:0,bestCombo:0,perfects:0,
      quality:'',offset:null,landAge:99,jumps:0,lastDir:0,replyDir:0,hitDelay:0}
    announce()
  }
  reset()
  function hop(dir){
    if(!dir||s.phase!=='cue')return
    if(s.move){
      if(leap-s.move.at<=queue)s.queued=dir
      return
    }
    const dest=clamp(s.lane+dir,0,last)
    if(dest===s.lane)return
    s.move={from:s.lane,to:dest,at:0}
    s.lastDir=dir;s.jumps++
    signal('jump')
  }
  function travel(){
    const m=s.move
    if(!m)return
    m.at++
    if(m.at>=leap){
      s.lane=m.to;s.move=null;s.landAge=0
      signal(s.lane===s.goal?'land':'step')
      const next=s.queued
      s.queued=0
      if(next)hop(next)
    }
  }
  function pose(){
    const m=s.move
    if(!m)return {...pads[s.lane],lift:0,tilt:0}
    const t=m.at/leap
    const f=feel==='snap'?1-(1-t)**2:feel==='weight'?t*t*(3-2*t):.5-.5*cos(t*PI)
    const lift=4*t*(1-t)*arc,k=sin(t*PI)
    return {x:mix(pads[m.from].x,pads[m.to].x,f),y:mix(pads[m.from].y,pads[m.to].y,f)-lift,
      lift,tilt:s.lastDir*k*(feel==='weight'?.35:.24)}
  }
  function slip(reason){
    if(s.move&&s.move.at>=leap*.5)s.lane=s.move.to
    s.move=null;s.queued=0;s.buffered=false;s.combo=0;s.charge=0
    s.reason=reason;s.hp--;s.misses++;s.quality=''
    enter('miss',56)
    signal('miss')
    if(s.hp===0)s.status='lost'
  }
  function launch(){
    const n=s.round*19+91
    s.intent=aiming?(noise(n)>.5?1:-1):0
    s.aim=0
    if(s.held)s.pressedEarly=true
    // 急、慢两种来球分别收圈。读向保留额外时间供落地后重新瞄准。
    const variation=timing?([0,23,-9,13][(floor(noise(2)*4)+s.round)%4]):floor(noise(n+5)*9)
    s.hitDelay=[83,68,56][level]+(aiming?24:0)+variation
    enter('flight',s.hitDelay-early)
    signal('launch')
  }
  const toBeat=()=>s.phase==='flight'?s.span-s.age+early:s.phase==='window'?early-s.age:null
  function rebound(){
    if(aiming&&s.aim!==s.intent){
      signal('turn')
      return
    }
    s.offset=s.age-early
    s.quality=abs(s.offset)<=5?'perfect':'good'
    if(s.quality==='perfect')s.perfects++
    s.replyDir=s.intent
    s.combo++;s.bestCombo=max(s.bestCombo,s.combo)
    enter('return',31)
    signal('bounce')
  }
  function frame(input){
    s.time=(++s.tick)/60
    s.age++;s.landAge++;s.eventAge++
    const l=!!input.left,r=!!input.right
    const direction=Number(r)-Number(l)
    const edge=direction!==s.direction?direction:0
    const press=!!input.action&&!s.held
    s.direction=direction;s.held=!!input.action
    if(press)s.attempts++
    if(s.phase==='cue'){
      if(edge)hop(edge)
      travel()
      if(s.age>=s.span){
        if(s.move||s.lane!==s.goal){slip('lane');return}
        s.dodgeCount++;s.charge++
        if(s.charge<need)announce()
        else launch()
      }
    }else if(flight()){
      if(aiming&&edge){s.aim=edge;signal(edge===s.intent?'aligned':'turn')}
      if(s.phase==='flight'&&s.age>=s.span)enter('window',early+late+1)
      if(s.phase==='window'&&s.age>=s.span){
        slip(aiming&&s.aim!==s.intent?'aim':s.pressedEarly?'early':'late')
        return
      }
      if(s.phase==='flight'&&press){
        if(s.span-s.age<=buffer){s.buffered=true;signal('buffer')}
        else{s.pressedEarly=true;signal('early')}
      }else if(s.phase==='window'&&(press||s.buffered)){
        s.buffered=false
        rebound()
      }
    }else if(s.phase==='return'&&s.age>=s.span){
      // 只有主动按下、合法回弹且星铃抵达接收点才计分。
      s.score++;s.charge=0
      enter('cheer',25)
      signal('point')
      if(s.score===target)s.status='won'
    }else if((s.phase==='miss'||s.phase==='cheer')&&s.age>=s.span){
      s.round++
      s.quality='';s.reason=''
      announce()
    }
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    s.fraction=(s.fraction||0)+min(dt,.1)*60
    while(s.fraction+1e-9>=1&&s.status==='playing'){
      s.fraction=max(0,s.fraction-1)
      frame(input)
    }
  }
  function cueText(){
    if(s.status==='won')return '合奏完成'
    if(s.phase==='miss')return ({lane:'没赶上亮台',aim:'方向没对上',early:'等圈亮再按',late:'错过了节拍'})[s.reason]
    if(s.phase==='cue'){
      const d=s.goal-(s.move?s.move.to:s.lane)
      if(!d)return s.move?'跳上亮台':chain&&s.charge+1<need?'准备再跳':'站稳等星铃'
      return '向'+(d>0?'右':'左')+'跳'+(abs(d)>1?'两格':'一格')
    }
    if(flight()){
      if(aiming&&s.aim!==s.intent)return s.intent===1?'按右对准':'按左对准'
      if(s.phase==='window')return '现在回弹！'
      if(s.event==='early'&&s.eventAge<23)return '太早，再等一拍'
      return s.buffered?'已接拍':aiming?'已对准，等亮圈':'等光圈合拢'
    }
    if(s.combo>=2)return s.combo+' 连拍！'
    return s.quality==='perfect'?'正中节拍！':'接到了！'
  }
  function hint(){
    if(s.status==='won')return '合奏完成，最高连拍 '+s.bestCombo
    if(s.status==='lost')return cueText()+'，重试一次'
    if(s.phase==='cue')return chain?'连跳亮台蓄能':'左右跳到亮台'
    if(flight())return aiming&&s.aim!==s.intent?'原地转向，再回弹':'圈亮按回弹'
    return s.phase==='miss'?'剩下 '+s.hp+' 颗心':'下一拍，留意亮台'
  }
  function snapshot(){
    const p=pose()
    return {status:s.status,score:s.score,target,hint:hint(),prompt:cueText(),
      phase:s.phase,tick:s.tick,time:s.time,phaseTick:s.age,phaseTicks:s.span,remaining:s.span-s.age,
      hp:s.hp,maxHp:hearts,combo:s.combo,bestCombo:s.bestCombo,perfects:s.perfects,
      lane:s.lane,goal:s.goal,pads:pads.map(p=>({...p})),x:p.x,y:p.y,airborne:!!s.move,
      destination:s.move?.to??s.lane,queued:s.queued,jumpFrames:leap,bufferFrames:buffer,
      jumps:s.jumps,dodges:s.dodgeCount,charge:s.charge,requiredCharge:need,aim:s.aim,
      requiredAim:flight()?s.intent:0,aimReady:!aiming||s.aim===s.intent,
      ticksToBeat:toBeat(),earlyWindow:early,lateWindow:late,canReturn:s.phase==='window'&&(!aiming||s.aim===s.intent),
      actionHeld:s.held,buffered:s.buffered,attempts:s.attempts,beatOffset:s.offset,quality:s.quality,
      misses:s.misses,reason:s.reason,event:s.event,serial:s.serial,round:s.round}
  }

  // 远景与舞台。绘制只读状态，缓存仅存静态笔画与地貌。
  let g,land
  const lines=new Map()
  const mint='#69ffe1',lemon='#ffe479',rose='#ff6a78',paper='#fff7da',night='#161936'
  const tint=(sky,winter,desert,neon)=>ink?sky:ice?winter:sand?desert:neon
  const accent=tint('#f5b354','#a3eafa','#ff9d63','#fb69cf')
  function grad(x,y,u,v,...cols){
    const f=g.createLinearGradient(x,y,u,v)
    cols.forEach((col,i)=>f.addColorStop(i/(cols.length-1),col))
    return f
  }
  const vert=(a,b,...cols)=>grad(0,a,0,b,...cols)
  function put(x,y,k,r,fn,h=k){
    g.save();g.translate(x,y);g.rotate(r);g.scale(k,h);fn();g.restore()
  }
  function finish(col,edge,width=1,path){
    if(col){g.fillStyle=col;if(path)g.fill(path);else g.fill()}
    if(edge){g.strokeStyle=edge;g.lineWidth=width;if(path)g.stroke(path);else g.stroke()}
  }
  function art(d,col,edge,width){
    if(!lines.has(d))lines.set(d,new Path2D(d))
    finish(col,edge,width,lines.get(d))
  }
  function stroke(edge,w,...v){
    g.beginPath();g.moveTo(v[0],v[1])
    for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1])
    finish(null,edge,w)
  }
  function poly(col,...v){
    g.beginPath();g.moveTo(v[0],v[1])
    for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1])
    g.closePath();finish(col)
  }
  function oval(x,y,w,h,col,edge,width,r=0){
    g.beginPath();g.ellipse(x,y,w,h,r,0,tau);finish(col,edge,width)
  }
  const dot=(x,y,r,...a)=>oval(x,y,r,r,...a)
  function rect(x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
  function block(x,y,w,h,r,col,edge,width=1){
    g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r)
    g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r)
    g.closePath();finish(col,edge,width)
  }
  function shine(x,y,r,col){
    const f=g.createRadialGradient(x,y,0,x,y,r)
    f.addColorStop(0,col);f.addColorStop(1,col.slice(0,7)+'00')
    rect(x-r,y-r,r*2,r*2,f)
  }
  function star(x,y,r,col,rotation=0){
    put(x,y,r,rotation,()=>art('M0 -1 Q.15 -.12 .86 0 Q.14 .14 0 1 Q-.14 .12 -.86 0 Q-.14 -.13 0 -1Z',col))
  }
  function ringArc(x,y,r,start,end,col,w){
    g.beginPath();g.arc(x,y,r,start,end);finish(null,col,w)
  }
  function text(str,x,y,px,col,width){
    g.font='900 '+px+'px "Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC",sans-serif'
    g.fillStyle=col;g.textBaseline='middle';g.textAlign='center'
    g.fillText(str,x,y,width)
  }
  function spire(x,y,k,fg){
    put(x,y,k,0,()=>{
      for(let j=0;j<4;j++){
        const h=-103+j*27,w=13+j*5
        rect(-w,h,w*2,29,fg)
        rect(-w+3,h+7,4,12,'#ffbe6a');rect(w-7,h+7,4,12,'#ffbe6a')
        for(let i=-1;i<=1;i++)rect(i*5-1,h+8,2,15,'#d78151')
        poly(fg,-w-17,h-7,-w-9,h-2,0,h-19,w+8,h-2,w+18,h-8,w+8,h+5,-w-5,h+5)
        stroke('#fbcb82',1.6,-w-16,h-7,-w-9,h-2,0,h-19,w+8,h-2,w+17,h-8)
      }
      stroke(fg,3,0,-111,0,-142)
      dot(0,-136,4,fg)
    })
  }
  function pines(){
    for(let i=0;i<52;i++){
      const x=i*20,y=285+noise(i+37)*11,k=noise(i+35)*58+42
      put(x,y,k,0,()=>{
        rect(-.03,-.55,.06,.55,'#244277')
        art('M0 -1 L.17 -.58 L.1 -.6 L.24 -.31 L.18 -.34 L.34 -.09 L-.34 -.09 L-.22 -.31 L-.28 -.25 L-.13 -.6 L-.19 -.56Z','#26557b')
        art('M0 -1 L.17 -.58 L0 -.68 L.12 -.40 L.01 -.54 L-.23 -.34 L-.12 -.61 L-.2 -.56Z','#d2faff')
      })
    }
  }
  function hills(){
    for(let b=0;b<2;b++){
      for(let j=0;j<10;j++){
        const n=j+b*51,k=noise(n+302),h=92+k*157-b*56
        const x=j*125-19+b*51
        put(x,278,112+noise(n+372)*73,0,()=>{
          if(ink){
            art('M-1 0 Q-.46 -.1 -.48 -.48 L-.31 -.54 L-.28 -.78 L-.15 -.94 L-.09 -.91 L.01 -1 L.19 -.95 L.22 -.79 L.32 -.71 L.39 -.36 L.55 -.25 L.8 0 Z',
              vert(-1,0,b?'#284f64':'#54858b','#9db6a0'))
            for(let p=0;p<6;p++)stroke('#1c394735',.018,.12-p*.061,-.81+noise(p)*.24,.16-p*.061,-.21-noise(p)*.28)
            art('M-.17 -.92 L-.10 -.83 L-.14 -.39 L-.18 -.67 L-.26 -.53 L-.24 -.72 Z','#ffd7953f')
          }else{
            art('M-1 0 L-.46 -.52 L-.37 -.54 L0 -1 L.28 -.69 L.31 -.72 L.45 -.44 L1 0 Z',b?'#365b92':'#719cd4')
            art('M-1 0 L-.46 -.52 L-.37 -.54 L0 -1 L-.07 -.66 L-.15 -.54 L-.1 -.61 L-.29 -.45 L-.42 -.35 L-.59 -.16 Z','#f6faff')
            art('M0 -1 L.28 -.69 L.31 -.72 L.49 -.38 L.26 -.59 L.28 -.5 L.06 -.74 L.02 -.65 L-.03 -.54 L-.05 -.67 Z','#a1dcfa')
          }
        },h)
      }
      rect(0,143+b*38,960,145-b*38,vert(143+b*38,268,'#fedfb100',ink?'#ffe1adb5':'#dafaffb3'))
    }
  }
  function palm(x,y,k){
    put(x,y,k,0,()=>{
      art('M-10 0 Q9 -46 -8 -98 Q13 -74 3 0Z','#663343')
      for(const d of [-1,1])put(-5,-92,d,0,()=>{
        art('M0 0 Q10 -39 52 -34 L38 -30 L47 -29 L18 -18 L21 -22 L5 -4 Q33 -28 72 1 L41 -3 L43 -8 L30 -4 L25 -9 L4 -3 Q42 -5 45 35 L30 20 L32 17 L18 14 L18 9 L3 2Z','#503246')
      },1)
    })
  }
  function backdrop(){
    const sky=tint(['#174f6a','#82ae9a','#ffeba7'],['#135ca6','#6dc7f1','#fff5da'],
      ['#854272','#ec735e','#ffcc6c'],['#090e39','#4e3288','#ff5783'])
    rect(0,0,960,329,vert(0,274,...sky))
    const sun=sand?196:645
    shine(sun,107,152,city?'#875bffa3':'#ffe48c99')
    dot(sun,107,city?59:sand?78:49,ink?'#ffaf65':city?'#ff98ae':paper)
    if(city){
      for(let i=0;i<9;i++)rect(sun-64,86+i*9,128,1+i*.65,'#402260')
      for(let j=0;j<105;j++)dot(noise(j+386)*960,noise(j+911)*160,.35+noise(j+901)*1.15,'#decdfd')
      for(let b=0;b<2;b++)for(let j=-1;j<29;j++){
        const x=j*39+b*15,h=55+noise(j+72*b)*148-b*50,y=272-h
        const color=j%2?'#00ebfb':'#ef51a7'
        rect(x,y,40,h,b?'#171743':'#3a2779')
        rect(x+29,y,10,h,'#100d3059')
        rect(x+4,y+3,28,2,color)
        if(j%4===0){
          stroke(color,2,x+16,y-15,x+16,y)
          dot(x+16,y-15,2,paper)
        }
        for(let u=0;u<4;u++)for(let k=8;k<h;k+=8)if(noise(j*314+u*19+k)>.4)
          rect(x+4+u*7,y+k,4,3,k%3?'#9073ffa6':'#faae7d')
        if(b&&j%3===1){
          block(x+6,y+12,20,45,2,'#201748',color,2)
          for(let k=0;k<3;k++)stroke(color,4,x+12,y+24+k*12,x+20,y+19+k*12)
          shine(x+15,y+36,41,color+'44')
        }
      }
      for(let j=0;j<2;j++){
        const x=j?111:765
        rect(x-14,38,28,246,'#131741')
        stroke('#8beaff',3,x-12,54,x-12,208)
        stroke('#c754fe',3,x+12,69,x+12,183)
        oval(x,58,48,12,'#262051','#fb60cf',3)
        oval(x,56,34,8,'#7a4bca','#70f0f7',2)
        stroke('#ff87ba',2,x,0,x,48)
      }
    }else{
      for(let i=0;i<18;i++){
        const x=noise(i+209)*966,y=18+noise(i+387)*133
        oval(x,y,12+noise(i+516)*90,noise(i+119)*4+1,'#fff4d851')
        oval(x-17,y+6,noise(i+241)*45,1,'#fff5d167')
      }
      if(ink||ice)hills()
      if(ink){
        spire(228,240,.95,'#223949');spire(271,249,.65,'#32545b')
        rect(0,246,960,66,vert(246,313,'#dfd49e','#477679'))
        for(let i=0;i<45;i++)rect(noise(i+41)*960,246+noise(i+668)*34,12+noise(i+120)*65,1,'#ffe69599')
        art('M0 235 Q102 256 214 225 Q282 201 405 254 Q712 270 960 202 V257 H0Z','#28525a')
        art('M420 279 Q594 149 784 273 L759 284 Q574 203 451 282Z','#24424c')
        art('M425 264 Q595 139 777 262',null,'#984533',4)
        for(let i=0;i<14;i++){
          const x=435+i*25,y=257-57*sin(PI*(i+.2)/13.4)
          stroke('#853937',4,x,y,x,y+16)
        }
      }else if(ice){
        pines()
        stroke('#272f53',3,-45,9,997,179)
        for(let j=0;j<6;j++){
          const x=233+j*96
          rect(x-17,223,34,38,'#9c4f4e')
          poly('#422a55',x-24,226,x,202,x+24,226)
          stroke('#fffbee',6,x-25,226,x,202,x+25,226)
          rect(x-9,232,8,12,'#ffc571');rect(x+4,232,8,12,'#ffc571')
        }
      }else{
        for(let j=-1;j<10;j++){
          const x=j*131,h=73+noise(j+317)*112
          put(x,281,131,0,()=>{
            art('M-1 0 L-.49 -.42 L-.44 -.77 L-.3 -.83 L-.24 -.97 L.18 -1 L.3 -.86 L.37 -.8 L.49 -.32 L.92 0 Z','#b64446')
            art('M-.52 -.38 L-.44 -.77 L-.3 -.83 L-.24 -.97 L.19 -1 L.02 -.95 L-.05 -.76 L-.21 -.72 L-.28 -.36 Z','#ff9854')
            art('M.15 -.92 L.29 -.8 L.36 -.78 L.46 -.38 L.22 -.24 Z','#853345')
            stroke('#ff995c',.018,-.36,-.66,.34,-.71)
          },h)
        }
        art('M0 237 Q311 150 565 222 T966 191 V305 H0 Z','#ffb056')
        art('M0 234 Q364 186 563 229 L661 286 H0Z','#c85632')
        art('M129 266 C443 238 539 168 768 172 L977 253 L975 330 H127Z','#ffcd69')
        art('M226 277 Q462 213 768 172 Q598 228 497 272Z','#ea6e38')
        palm(75,249,1.25);palm(113,260,.84);palm(741,249,.68);palm(917,239,1.1)
      }
    }
    // 远侧观众席、鼓台和透视地板，不同地貌使用各自的材质与装饰。
    rect(0,278,960,190,vert(278,472,...tint(['#669899','#305363','#192a42'],['#b1e8ff','#538cb2','#203757'],
      ['#d9784b','#8a4540','#412847'],['#652877','#282154','#121535'])))
    for(let j=-11;j<=11;j++){
      stroke('#eafcfe25',1.5,480+j*45,281,480+j*121,466)
    }
    for(let i=0;i<6;i++){
      const y=282+i*i*6
      stroke('#150e2b35',3,0,y,960,y)
      stroke('#ffe9bf2b',1,0,y-2,960,y-2)
    }
    for(let j=-1;j<=14;j++){
      const x=j*76
      rect(x-4,246,8,53,city?'#303371':'#452f49')
      rect(x-7,251,14,3,accent)
      if(city){
        rect(x-2,241,4,27,mint);rect(x,259,76,4,'#fa57c2')
        rect(x,269,76,2,'#7bf5ff')
      }else{
        stroke('#633743',2,x,255,x+38,265,x+76,255)
        for(let k=0;k<3;k++){
          const u=x+9+k*23,y=k===1?263:257
          poly(k===1?'#fee5a0':j%2?'#df5140':'#278a97',u,y,u+13,y+3,u+6,y+21)
        }
      }
      if(ink){
        lineLamp(x,224,1)
      }else if(ice){
        poly('#baf4ff',x-10,303,x-5,275,x+4,260,x+8,297)
        poly('#eaffff',x+1,262,x+18,282,x+7,306)
      }else dot(x,246,5,accent)
    }
    rect(0,0,960,175,vert(0,175,'#0f16336e','#0f163300'))
  }
  function lineLamp(x,y,k){
    put(x,y,k,0,()=>{
      rect(-1,12,2,26,'#572641')
      oval(0,0,12,17,'#f95b30','#773246',2)
      rect(-8,-18,16,4,'#402332');rect(-7,15,14,3,'#5a2232')
      stroke('#ffcb67',1.7,-8,-9,-8,10)
      shine(0,0,26,'#ffbb3799')
    })
  }

  function surroundings(){
    if(!land&&typeof OffscreenCanvas==='function'){
      const surface=new OffscreenCanvas(960,472),ctx=surface.getContext('2d',{willReadFrequently:true})
      if(ctx){
        const main=g;g=ctx
        try{g.lineCap='round';g.lineJoin='round';backdrop();land=surface}finally{g=main}
      }
    }
    if(land)g.drawImage(land,0,0)
    else backdrop()
    const t=s.time
    if(ice){
      for(let j=0;j<3;j++){
        const x=(t*26+275+j*362)%1086-53,y=9+(x+45)*170/1042
        put(x,y,1,sin(t*2)*.04,()=>{
          stroke('#26264b',3,0,1,0,22)
          block(-21,17,42,31,7,'#b54035',night,2)
          rect(-19,20,38,16,'#385076');rect(-1,21,2,16,'#c0e8ff')
          rect(-16,40,32,3,paper);stroke('#ffffff',2,-13,30,-7,24)
        })
      }
    }
    if(city){
      for(let j=0;j<3;j++){
        const x=138+j*334,dx=sin(t*.91+j*3)*280
        poly(gradientBeam(j),x-10,279,x+dx-85,0,x+dx+85,0,x+10,279)
      }
      for(let j=0;j<9;j++){
        const x=(t*82+j*129)%1110-88
        rect(x,175+j%2*19,45,1.5,j%2?'#feacfe':'#aeffff')
      }
    }
    if(sand)for(let j=0;j<3;j++){
      const x=602+j*64+sin(t*.32+j)*26,y=89+sin(t*.73+j)*9+j*12
      put(x,y,.69-j*.115,.08*sin(t*1.3),()=>{
        art('M-5 19 C-51 -22 -16 -52 8 -45 Q49 -36 7 19Z','#a73940','#522840',2)
        art('M-1 19 Q-22 -15 0 -45 Q22 -18 4 19Z','#ffcd7b')
        stroke('#6d3044',1.3,-6,18,-4,28,4,28,6,18)
        rect(-5,26,10,8,'#593244')
      })
    }
    if(ink)for(let j=0;j<7;j++){
      const x=267+j*23+sin(t*.45)*71,y=94+sin(j)*14+cos(t*.61)*8,h=sin(t*3+j)*4
      stroke('#254054',1.8,x-6,y+h-2,x,y,x+6,y+h-2)
    }
    for(let i=0;i<(ice?94:37);i++){
      const x=(noise(i+607)*1080+t*(city?98:22))%1080-55
      const y=(noise(i+212)*330+t*(city?187:ice?34:18))%330
      if(city)stroke('#91cfff56',1,x,y,x-3,y+9)
      else if(ice)dot(x,y,noise(i+17)*2+1,'#ffffffbb')
      else oval(x,y,noise(i+817)*4.5+1,2,ink?'#fff9cab3':'#ffda8699',null,0,i+t)
    }
  }
  function gradientBeam(i){return vert(0,276,'#81d4ff00',i%2?'#75e7ff21':'#f676ff2c')}
  function pad(p,i){
    const {x,y}=p
    const npc=i<0
    const active=!npc&&i===s.goal
    const hot=s.phase==='cue'&&!npc&&!active
    const glowColor=npc?accent:active?mint:hot?rose:'#768dac'
    const w=npc?102:timing?106:89
    const time=s.time,ratio=clamp(s.age/s.span)
    oval(x,y+28,w+9,22,'#130f316d')
    rect(x-w,y,w*2,24,grad(x-w,y,x+w,y,'#212039','#67476d','#292744','#172039'))
    oval(x,y+23,w,21,'#221a36',glowColor,2)
    for(let a=-3;a<=3;a++){
      const u=x+w*sin(a*.44),v=y+19*cos(a*.44)
      stroke(accent,2,u-7,v+6,u,v+17,u+7,v+6)
      dot(u,v+17,2.3,'#ffe6a4')
    }
    oval(x,y,w,25,hot?'#8f3449':active?'#0e796e':'#353556',night,6)
    oval(x,y-1,w-1,23,null,glowColor,4)
    oval(x,y-2,w-8,16,null,glowColor,1.3)
    oval(x,y-2,w-19,13,active?'#71e8b8':'#14173331')
    if(hot){
      for(let a=-2;a<=2;a++){
        const u=x+a*23
        stroke('#ffb3a7',3,u-4,y-7,u+3,y-1,u-5,y+4)
      }
      oval(x,y,w+21*(1-ratio),22+14*(1-ratio),null,rose,1.8+ratio*2)
      if(ratio>.63){
        const h=(ratio-.63)*226
        rect(x-w,y-h,w*2,h,vert(y-h,y,'#ff845100','#ff515773'))
        for(let j=0;j<7;j++){
          const z=((time*3+j*.31)%1)
          rect(x-72+j*22,y-h*z,2,8,'#ffbca5')
        }
      }
    }
    if(active){
      shine(x,y,124,'#2ffff04c')
      oval(x,y-1,w+sin(time*8)*4+4,27,null,'#a9ffeb99',2.5)
      if(s.phase==='cue'&&s.lane!==i&&!s.move){
        const b=19*sin(time*5)
        rect(x-w+8,y-145,w*2-16,145,vert(y-150,y,'#55ffe500','#5effdc9e'))
        put(x,y-66+b*.31,1,0,()=>{
          shine(0,0,71,'#70ffdae8')
          art('M-29 -5 L0 12 L29 -5 L29 14 L0 32 L-29 14 Z',mint,'#0d4557',5)
          art('M-26 -34 L0 -18 L26 -34 L26 -18 L0 -2 L-26 -18Z','#fbfff0','#0d4557',4)
        })
      }
    }
  }
  function face(kind,mode,t,fox=false){
    const blink=((t+(fox?1.3:0))%3.68)
    const shut=mode==='glee'||mode==='oops'||(blink>3.53&&blink<3.66)
    for(const j of [-1,1]){
      const x=j*20+5
      if(shut){
        const r=mode==='oops'?4:-7
        put(x,1,1,0,()=>art(r>0?'M-8 2 L2 -3 L9 3':'M-8 1 Q0 -11 8 1',null,'#27203d',4))
      }else{
        oval(x,0,9.3,13.5,'#fff8e4','#352446',1.7)
        oval(x+2,0,7.5,12,kind)
        oval(x+3,-2,5.4,8.6,night)
        dot(x, -6,3.3,'#ffffff')
        dot(x+5,4,1.5,'#dfffff')
      }
      if(mode==='focus'||mode==='oops')stroke('#37234c',3.4,x-j*7,-13,x+j*6,-18)
      oval(j*31+4,12,9,4,'#ef757a91')
      stroke('#ffccc9',1.2,j*31+4,10,j*31+2,14)
    }
    if(fox)art('M0 8 Q8 5 12 9 Q7 19 0 8Z','#36203b')
    else oval(6,8,4.2,2.7,'#794051')
    if(mode==='oops')oval(6,18,4.7,5.8,'#743550')
    else if(mode==='glee')art('M-2 15 Q5 17 15 15 Q9 31 0 20 Z','#b04b5b','#43243f',1.8)
    else art('M-3 13 Q0 19 6 13 Q12 20 16 12',null,'#4a2943',2)
  }
  function shoe(x,y,rot,fox){
    put(x,y,1,rot,()=>{
      art('M-12 -20 Q5 -27 13 -16 L18 -9 Q25 2 10 2 H-10 Q-18 1 -12 -20Z',fox?'#652e47':'#153467',night,3.5)
      art('M-11 -5 L18 -5 L18 -1 Q17 3 10 3 H-9Z',fox?'#ffba59':'#8dffe5',night,1.7)
      stroke(fox?'#f0b35d':'#83d3e3',2.4,7,-15,15,-13)
    })
  }
  function paw(x,y,angle,fox,energy){
    put(x,y,1,angle,()=>{
      art('M-14 -11 Q2 -18 13 -11 L21 -8 Q30 -5 26 6 Q22 14 3 12 L-11 9Z',fox?'#743743':'#14618b',night,3)
      oval(8,0,7,13,fox?'#ffc456':'#46e6d5',night,2)
      art('M11 -10 Q14 -22 24 -13 Q38 -15 38 -2 Q37 12 12 10 L14 2Z','#ffefc2','#292140',2.6)
      stroke('#d59475',1.5,28,-8,30,-5)
      if(energy)star(33,-8,8,mint)
    })
  }
  // 跳芽的兔耳、飘带、重心和脚掌分别跟随腾空弧线、落点与接拍动作。
  function bunny(){
    const p=pose(),t=s.time,air=!!s.move
    const turn=aiming&&s.phase==='return'&&s.replyDir<0?-1:1
    const miss=s.phase==='miss',joy=s.phase==='cheer',rtn=s.phase==='return'
    const focus=flight(),idle=sin(t*5),jolt=max(0,1-s.landAge/10)*sin(s.landAge*.42)
    const bounce=rtn?sin(PI*s.age/s.span):joy?sin(PI*s.age/s.span):0
    const mode=miss?'oops':joy||rtn?'glee':focus?'focus':'idle'
    const lean=p.tilt+(miss?-.26:focus?.09:rtn?-.14:.02*idle)
    const y=p.y+idle*1.5-bounce*14
    oval(p.x,p.y+p.lift+1,42-p.lift*.19,9-p.lift*.045,'#11163280')
    if(air){
      const a=s.move.at/leap,from=pads[s.move.from]
      for(let i=0;i<9;i++){
        const u=a*i/9
        dot(mix(from.x,p.x,i/9),mix(from.y,p.y+p.lift,i/9)-4*u*(1-u)*arc-24,(i+1)*.94,'#91fbe69e')
      }
    }
    put(p.x,y,turn*(1+jolt*.1),lean,()=>{
      oval(-40,-31,18,17,'#e2fff9',night,3)
      shoe(-19,air?-21:0,air?-.63:-.09,false)
      shoe(21,air?-11:0,air?.36:.07,false)
      put(-25,-68,1,(air?-.12:.14)+sin(t*6)*.11,()=>{
        art('M3 -7 Q-23 -18 -35 -8 T-87 -15 L-75 1 L-84 11 Q-58 20 -34 9 Q-9 1 3 11Z','#fb6339',night,3.1)
        art('M-1 -4 Q-25 -11 -43 0 T-76 -4',null,'#ffc459',3)
      })
      paw(18,-54,focus?-.92:joy?-1.53:.44,false,false)
      art('M-31 -22 Q-44 -40 -26 -77 L23 -77 Q43 -48 31 -20 Q2 -7 -31 -22Z',vert(-77,-17,'#26b7bb','#187d9b','#225485'),night,3.8)
      oval(4,-42,19,21,'#8bead8')
      art('M-30 -69 Q8 -58 35 -73 L30 -55 L-6 -44 L-32 -58Z','#ff7542',night,2.8)
      dot(10,-55,9,'#ffc34b','#713243',2)
      star(11,-55,7,paper)
      put(0,-105,1,sin(t*3)*.043-lean*.58,()=>{
        for(const j of [-1,1])put(j*24,-29,j,(air?-.55*p.tilt:0)+j*(miss?.8:.16+.075*sin(t*5+j)),()=>{
          art('M-12 4 Q-25 -33 -10 -64 Q0 -81 13 -60 Q25 -33 9 8Z',vert(-70,0,'#69f0e2','#33cbcf','#2090a7'),night,4)
          art('M-6 -8 Q-14 -34 -5 -55 Q0 -63 6 -49 Q12 -28 6 -5Z','#f9a088','#a6637d',2)
          stroke('#d8fff4',2.5,-12,-48,-9,-57,-5,-61)
        },1)
        art('M-53 -5 Q-54 -42 -17 -48 L-25 -54 Q-9 -56 -2 -49 L5 -57 L11 -48 Q46 -47 53 -7 L57 13 L50 10 Q45 40 6 44 Q-41 46 -52 18 L-59 21Z',
            vert(-50,45,'#5ff2d2','#16bbc2','#1083a6'),night,3.7)
        art('M-44 6 Q-41 -25 -19 -23 Q-4 -23 4 -16 Q22 -34 39 -14 Q53 4 40 23 Q22 44 -2 40 Q-42 41 -44 6Z','#fff3d9')
        art('M-30 -39 L-24 -30 L-18 -38 M15 -41 L17 -31 L25 -39',null,'#128ba4',3.5)
        face('#087e99',mode,t)
        dot(-41,-21,13,'#fe9543',night,2)
        star(-41,-21,10,'#fffac6')
        stroke('#aaffee',3,-42,-28,-33,-38,-24,-41)
      })
      const a=air?-1.02:miss?.75:rtn?-.55:focus?-.68:-.12
      paw(focus||rtn?29:-32,focus||rtn?-60:-42,a,false,rtn||focus)
      if(!focus&&!rtn)oval(-32,-42,10,11,'#2d84a2',night,2)
    },1-jolt*.19+(air?.045:0))
    if(s.landAge<18)for(let i=0;i<7;i++){
      const a=s.landAge/18
      star(p.x+(i-3)*(12+12*a),p.y-4-sin(a*PI)*(11+noise(i)*18),7*(1-a),paper)
    }
    if(miss)for(let i=0;i<3;i++)star(p.x-51+i*41,p.y-181+sin(t*9+i)*6,9,lemon,i+t*3)
  }

  // 小炭一侧先收手托铃，亮台判定后放手，接住回弹才庆祝。
  function panda(){
    const t=s.time,f=s.age/s.span,cue=s.phase==='cue',cheer=s.phase==='cheer'
    const cast=flight()?max(0,1-(s.hitDelay-toBeat())/24):0
    const ready=cue?clamp((f-.34)/.66):0
    const joy=cheer?sin(f*PI):0,shrug=s.phase==='miss'
    const lean=.05*sin(t*3.75)+cast*.14-ready*.10
    const h=sin(t*4)*2+ready*6-joy*15
    oval(partner.x,partner.y+3,60,10,'#10122e87')
    put(partner.x,partner.y+h,-1.17,lean,()=>{
      put(-37,-31,1,sin(t*5)*.10,()=>{
        art('M13 5 Q-61 46 -74 -9 Q-100 -61 -56 -96 Q-23 -115 -36 -75 Q-53 -43 -4 -29 Z',vert(-87,20,'#ffcc70','#f07836','#a3324c'),night,4)
        art('M-77 -62 Q-66 -37 -43 -54 L-40 -38 Q-61 -24 -81 -41 Z M-69 -8 Q-45 -4 -33 -32 L-20 -21 Q-32 4 -60 7Z','#762844')
        art('M-69 -82 Q-48 -109 -35 -95 L-37 -74 Q-54 -66 -69 -82Z','#ffdd96')
      })
      shoe(-20,0,-.05,true);shoe(23,0,.04,true)
      paw(-31,-49,2.4-.2*sin(t*6)+joy,true,false)
      art('M-34 -27 Q-36 -67 -20 -78 L18 -76 Q42 -42 27 -17 Q-14 -9 -34 -27Z','#933650',night,4)
      art('M-28 -56 L2 -33 L22 -64 L31 -53 L24 -16 H-28Z','#602a54')
      art('M-36 -35 Q0 -24 34 -40 L34 -25 Q5 -13 -36 -21Z','#f7ac49',night,2.6)
      stroke('#fff2ae',2,-26,-30,-1,-26,24,-32)
      put(0,-102,1,-lean*.8+.05*cos(t*4.5),()=>{
        for(const d of [-1,1])put(d*40,-34,d,d*(shrug?.68:.12),()=>{
          art('M-22 0 Q-16 -33 9 -35 Q32 -36 21 12Z','#fa663d',night,4)
          art('M-10 -5 Q2 -34 14 -25 Q19 -15 13 0Z','#74304c')
          stroke('#ffdb89',3,10,-32,17,-31,20,-27)
        },1)
        art('M-55 -8 Q-53 -43 -19 -48 L-22 -55 L-2 -49 L9 -57 L9 -48 Q45 -46 56 -9 L65 2 L56 5 L63 15 L49 17 Q41 42 1 43 Q-36 43 -50 25 L-65 24 L-57 11 L-67 9Z',
          vert(-46,43,'#ffa041','#f4562f','#bd2542'),night,3.9)
        art('M-52 -9 Q-43 -37 -12 -28 L0 -13 Q14 -37 34 -27 Q56 -13 52 11 Q32 42 0 41 Q-36 40 -55 14Z','#fff0c3')
        for(const d of [-1,1])put(4,-3,d,0,()=>{
          art('M7 -17 Q24 -32 41 -8 L38 7 L26 23 L15 16 Q2 4 7 -17Z','#d7885c')
          art('M13 -22 Q33 -40 39 -15 Q22 -21 13 -9Z','#fff1c4')
        },1)
        face('#cc5328',cheer?'glee':shrug?'oops':ready>.26?'focus':'idle',t,true)
        art('M-52 -28 Q-12 -48 47 -33 L52 -24 Q-4 -32 -55 -15Z','#511d4f',night,2.4)
        stroke('#f7b452',2.5,-50,-24,-13,-34,39,-30)
        put(-32,-32,1,.19,()=>{
          art('M1 -3 C-11 -46 15 -34 11 -18 L14 -14 Z','#ffe07d',night,2)
          art('M-1 2 Q-40 -24 -18 -30 Q-6 -29 -1 2Z','#ff9e45',night,2.5)
          dot(0,0,12,'#ffa94a','#5e263b',2)
          star(0,0,11,'#fffac1')
        })
      })
      art('M-34 -64 Q-4 -50 29 -68 L32 -56 Q5 -36 -33 -52Z','#ffac42',night,2.4)
      dot(-1,-49,8,'#ffda72','#752733',1.8)
      paw(26,-54-cast*10+joy*5,-.46-ready*.68+cast*.4-joy*.75,true,cheer)
    },1.16-ready*.04)
  }
  function chime(x,y,r,spinning=0){
    put(x,y,r/28,spinning,()=>{
      shine(0,0,72,'#fff399ae')
      dot(0,0,29,'#fff0b9','#85324a',2)
      dot(0,0,25,vert(-26,26,'#fffbb4','#ffc037','#f2752b'),'#fffdf0',2)
      dot(0,0,19,null,'#c2592d',2)
      star(0,0,20,'#fffbe6')
      dot(-11,-15,4.7,'#ffffff')
    })
  }
  const arrowPath='M-26 -9 L2 -9 L2 -23 L29 0 L2 23 L2 9 L-26 9 Z'
  function arrow(x,y,d,k,col){
    put(x,y,d*k,0,()=>art(arrowPath,col,'#172641',3.4),k)
  }
  function receiver(){
    if(aiming)return {x:s.replyDir<0?60:901,y:145}
    return {x:722,y:289}
  }
  const hoop=()=>({x:flightPad().x+93,y:flightPad().y-79})
  function incoming(left){
    const t=clamp(1-left/s.hitDelay),q=hoop()
    const delay=max(0,-left)
    return {x:mix(727,q.x,t),y:mix(288,q.y,t)-118*4*t*(1-t)-sin(delay*.12)*8}
  }
  function pulseBurst(x,y,t,size,col){
    if(t>=1)return
    g.save()
    g.globalAlpha=clamp(1-t*t)
    dot(x,y,(.2+.9*t)*size,null,col,5*(1-t)+1)
    for(let i=0;i<14;i++){
      const a=tau*i/14+.31,k=size*(.29+noise(i+4)*.48+.6*t)
      const xx=x+k*cos(a),yy=y+k*sin(a)
      star(xx,yy,4+9*(1-t),i%3?col:paper,a+t*2)
    }
    g.restore()
  }
  function exchange(){
    const t=s.time,u=s.age/s.span,p=hoop()
    if(s.phase==='cue'){
      const f=clamp(u*1.75-.6)
      chime(723+f*12,274-28*f+sin(t*5)*3,21+5*f,t)
      if(s.lane===s.goal&&!s.move){
        const a=1-clamp(u)
        oval(p.x-67,p.y+98,85+112*a,26+39*a,null,'#fff8ac',3)
        star(p.x-67,p.y-115+sin(t*8)*4,16,mint)
      }
      if(chain&&s.charge>0){
        const p=pads[s.lane]
        pulseBurst(p.x,p.y-25,s.age/30,63,mint)
      }
    }
    if(flight()||s.phase==='return'){
      const open=s.phase==='window',remaining=toBeat()
      const q=s.phase==='return'?incoming(-s.offset):incoming(remaining)
      const color=open?lemon:mint
      if(aiming){
        for(const j of [-1,1]){
          const x=j<0?60:901,y=145,selected=s.intent===j
          const a=selected?lemon:'#b8b4f3'
          if(selected)shine(x,y,58,'#ffd24e78')
          dot(x,y,31,'#10203dde',a,selected?4:2)
          arrow(x,y,j,.76,a)
          if(selected)dot(x,y,38+2*sin(t*9),null,a,2)
        }
        if(flight()){
          const c=s.aim===s.intent?mint:lemon
          arrow(p.x-93,p.y-154,s.intent,1,c)
        }
      }
      if(flight()){
        const f=clamp(remaining/s.hitDelay)
        // 轨迹的点标与实体共用同一弧线。环收至最小的一刻是正拍。
        for(let i=0;i<12;i++){
          const point=incoming(max(0,remaining)*(i/12))
          dot(point.x,point.y,2.4,'#ffffdaaa')
        }
        shine(p.x,p.y,83,open?'#ffce3e99':'#1deee488')
        dot(p.x,p.y,38,'#11153177',night,7)
        dot(p.x,p.y,38,null,color,4)
        dot(p.x,p.y,42+f*47,null,color,open?5:2.6)
        for(let i=0;i<4;i++){
          const a=t*1.8+i*PI*.5
          ringArc(p.x,p.y,48+f*47,a,a+.65,paper,3.2)
        }
        for(let i=7;i>0;i--){
          const at=incoming(remaining+i*1.4)
          dot(at.x,at.y,(9-i)*2.1,'#ffdd7477')
        }
        chime(q.x,q.y,23+3*cos(t*10),t*2.2)
        if(s.age<17&&s.phase==='flight')pulseBurst(721,271,s.age/17,41,lemon)
      }else{
        const end=receiver(),f=clamp(u*1.04)
        const go=dt=>({x:mix(q.x,end.x,dt),y:mix(q.y,end.y,dt)-(aiming?27:92)*4*dt*(1-dt)})
        const orb=go(f)
        pulseBurst(p.x,p.y,u*1.4,65,mint)
        for(let i=10;i>0;i--){
          const at=go(max(0,f-i*.031))
          dot(at.x,at.y,(11-i)*1.7,i%2?'#88fce996':'#fffbbf7a')
        }
        star(orb.x,orb.y,48,mint,t*4)
        chime(orb.x,orb.y,21,PI*f)
      }
    }
    if(s.phase==='cheer'){
      const end=receiver()
      pulseBurst(end.x,end.y,s.status==='won'?.67:u,80,lemon)
      for(let j=0;j<34;j++){
        const x=noise(150+j)*910+25,y=noise(78+j)*266+50+u*101
        stroke([mint,'#fffac4',rose][j%3],4,x,y,x+cos(j+u*14)*8,y+6)
      }
    }
    if(s.phase==='miss'){
      const p=pads[s.lane]
      pulseBurst(p.x,p.y-87,u*2,78,'#ffa9c5')
      if(s.reason==='lane'){
        for(let j=0;j<3;j++){
          const a=(u*2+j/3)%1
          oval(p.x,p.y-130*a,93+a*16,27,null,'#ff8e9a',4*(1-a)+1)
        }
      }else if(s.age<30)chime(p.x+93+u*183,p.y-86+u*u*510,18,t*5)
    }
  }

  function directions(){
    const center=480
    const danger=s.phase==='miss',opening=s.phase==='cue'
    const ready=s.phase==='window'&&(!aiming||s.intent===s.aim)
    const happy=s.phase==='return'||s.phase==='cheer'
    const color=danger?'#ffa49f':ready||happy?lemon:mint
    const dest=s.move?s.move.to:s.lane
    const d=opening?sign(s.goal-dest):aiming&&flight()&&s.aim!==s.intent?s.intent:0
    const w=d?320:302,y=91+(happy?sin(s.age*.34)*3:0)
    if(ready)shine(center,y,168,'#ffd2476c')
    block(center-w/2,y-32,w,66,29,ready?'#ffe37e':'#121b38f5',ready?'#fff9d7':color,3)
    const x=center+(d===0?0:-d*24)
    text(cueText(),x,y,38,ready?'#26203c':color,w-(d?87:38))
    if(d)arrow(center+d*(w/2-42+sin(s.time*8)*3),y,d,.73,color)
    if(s.phase==='flight'&&s.event==='early'&&s.eventAge<23)star(center,y+46,9,rose)
  }
  function meter(){
    rect(0,438,960,103,vert(438,526,'#10152900','#10142cee','#0b1228'))
    block(23,464,914,62,26,'#11192deb','#b0c5ff55',2)
    for(let j=0;j<hearts;j++){
      const x=48+j*42+(4-hearts)*19
      put(x+6,496,1,0,()=>{
        const active=j<s.hp
        art('M0 16 Q-24 0 -15 -12 Q-8 -18 0 -9 Q8 -18 15 -12 Q24 0 0 16 Z',
          active?'#ff617f':'#343351',active?'#ffb391':'#8b7b91',2.6)
        if(active)oval(-7,-6,3.6,2.4,paper)
      })
    }
    const x=253,w=430,y=495,a=s.age/s.span
    const flying=flight(),warn=s.phase==='cue'
    const success=s.phase==='return'||s.phase==='cheer'
    const color=s.phase==='miss'?rose:flying?lemon:mint
    block(x-10,y-13,w+20,26,13,'#313e60','#091531',2)
    let f=warn?a:success?1:0
    if(flying){
      const length=s.hitDelay+late
      f=clamp((s.hitDelay-toBeat())/length)
      const start=x+w*(s.hitDelay-early)/length
      block(start,y-14,x+w+8-start,28,12,'#258573','#78ffd9',2)
      const beat=x+w*s.hitDelay/length
      stroke('#fff1bb',5,beat,y-20,beat,y+20)
      star(beat,y,12,'#fff9dc')
    }
    if(f>.015)block(x-4,y-6,w*f+4,12,6,success?'#7efbd0':color)
    for(let i=0;i<=12;i++)stroke('#ffffff5c',1.5,x+w*i/12,y-7,x+w*i/12,y+7)
    dot(x+w*f,y,14,color,night,2.8)
    star(x+w*f,y,9,paper)
    if(chain){
      text('蓄能',770,y,29,mint,78)
      for(let j=0;j<need;j++){
        const xx=834+j*32
        dot(xx,y,12,j<s.charge?lemon:'#344163',j<s.charge?paper:'#78829b',2.5)
        if(j<s.charge)star(xx,y,10,'#e3742d')
      }
    }else{
      text('连拍 '+s.combo,829,y,34,s.combo?lemon:'#d8e7fa',177)
    }
  }
  function draw(ctx){
    g=ctx;g.save()
    try{
      g.beginPath();g.rect(0,0,960,540);g.clip()
      g.lineJoin='round';g.lineCap='round'
      rect(0,461,960,79,'#11132b')
      surroundings()
      pad(partner,-1)
      pads.forEach(pad)
      const behind=flight()||s.phase==='miss'
      if(behind)exchange()
      panda();bunny()
      if(!behind)exchange()
      if(s.phase==='miss'||s.phase==='return'){
        const shade=s.phase==='miss'?'#fd385f':'#49ffe9'
        g.globalAlpha=.45*max(0,1-s.age/19)
        rect(0,0,960,540,grad(0,0,960,0,shade,shade+'00',shade+'00',shade+'00',shade))
        g.globalAlpha=1
      }
      directions()
      meter()
    }finally{g.restore();g=null}
  }
  return {step,draw,snapshot,reset}
}}
const rescueClips=[{"clip":{"id":"clip-65","author":"chase","caption":"盾牌刚碎，左边又送来一面续命的","challenge":"只剩一颗心，向左闪避一次，继续往左拿第二面盾。","prompt":"朝左闪一次，然后一直往左。","main":"往左闪一下","other":"只往左跑","result":"第二面盾挡下追兵，一颗心保住了。","alternative":"差一点够到盾，追兵先到了。","tag":"盾牌接力","name":"逐光","button":"闪避","engine":"survive","pattern":"pulse","config":{"engine":"survive","pattern":"pulse","world":"neon","feel":"flow","difficulty":"hard","seed":42,"target":5},"sourceKeys":["survive.pulse","neon.base","flow.standard"],"video":"./reels/clip-65.mp4","poster":"./reels/clip-65.jpg","firstTick":38,"lastTick":364,"frames":164,"duration":5.466666666666667,"hero":{"tick":224,"frame":93,"seconds":3.1,"seek":3.1166666666666667,"image":"./stills/clip-65.png"},"handoff":{"tick":250,"frame":106,"seconds":3.533333333333333,"seek":3.55,"image":"./stills/clip-65-play.png","prompt":"朝左闪一次，然后一直往左。"},"topic":"盾牌接力","recipe":{"version":1,"ids":["steam-1942280","steam-1139900","G7"],"options":{"difficulty":"hard","seed":42,"target":5,"picks":["survive.pulse","neon.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"尾巴别跟了","timeline":{"firstTick":38,"lastTick":364,"frames":164,"stride":2,"ids":["steam-1942280","steam-1139900","G7"],"sig":"survive/neon/flow/pulse/hard/42/5","runs":[[2,120],[5,28],[1,111],[17,10],[1,95]]},"otherRuns":[[1,86]]},{"clip":{"id":"clip-66","author":"court","caption":"蓄力条冲过头了，嘿，它还往回走","challenge":"瞄准右侧后按住蓄力，等指针折返绿区再松手。","prompt":"已经瞄好。按住，让指针折回来再放。","main":"回到绿区再松","other":"蓄满就松","result":"这次绕过人墙，球从右侧进了。","alternative":"力气太大，球越过横梁。","tag":"回头球","name":"弧线球","button":"蓄力","engine":"sport","pattern":"sweep","config":{"engine":"sport","pattern":"sweep","world":"ink","feel":"snap","difficulty":"normal","seed":42,"target":5},"sourceKeys":["sport.sweep","ink.base","snap.standard"],"video":"./reels/clip-66.mp4","poster":"./reels/clip-66.jpg","firstTick":138,"lastTick":480,"frames":172,"duration":5.733333333333333,"hero":{"tick":428,"frame":145,"seconds":4.833333333333333,"seek":4.85,"image":"./stills/clip-66.png"},"handoff":{"tick":266,"frame":64,"seconds":2.1333333333333333,"seek":2.15,"image":"./stills/clip-66-play.png","prompt":"已经瞄好。按住，让指针折回来再放。"},"topic":"回头球","recipe":{"version":1,"ids":["east-efootball","E5","A1"],"options":{"difficulty":"normal","seed":42,"target":5,"picks":["sport.sweep","ink.base","snap.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"场边捡球处","timeline":{"firstTick":138,"lastTick":480,"frames":172,"stride":2,"ids":["east-efootball","E5","A1"],"sig":"sport/ink/snap/sweep/normal/42/5","runs":[[16,7],[0,105],[16,11],[0,112],[2,23],[0,8],[16,115],[0,99]]},"otherRuns":[[16,84],[0,55]]},{"clip":{"id":"clip-67","author":"move","caption":"滑错了还想滑回去？这步能退货","challenge":"轻按撤销，依次往上、左、上滑，留最后一步向右。","prompt":"先轻按撤销，再滑上、左、上、右。","main":"撤销再往上","other":"往左滑回去","result":"第四盏亮了，还能向右滑一步点亮最后一盏。","alternative":"同样亮了四盏，步数先用光了。","tag":"作者改编","name":"冰面滑行","button":"撤销","engine":"logic","pattern":"pulse","config":{"engine":"logic","pattern":"pulse","world":"alpine","feel":"flow","difficulty":"normal","seed":42,"target":5},"sourceKeys":["~logic.pulse","alpine.base","flow.standard"],"video":"./reels/clip-67.mp4","poster":"./reels/clip-67.jpg","firstTick":190,"lastTick":512,"frames":162,"duration":5.4,"hero":{"tick":416,"frame":113,"seconds":3.7666666666666666,"seek":3.783333333333333,"image":"./stills/clip-67.png"},"handoff":{"tick":344,"frame":77,"seconds":2.566666666666667,"seek":2.5833333333333335,"image":"./stills/clip-67-play.png","prompt":"先轻按撤销，再滑上、左、上、右。"},"topic":"退一步","recipe":{"version":1,"ids":["C1","steam-892970","G7"],"options":{"difficulty":"normal","seed":42,"target":5,"picks":["~logic.pulse","alpine.base","flow.standard"]}},"note":"造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。"},"author":"就差这格","timeline":{"firstTick":190,"lastTick":512,"frames":162,"stride":2,"ids":["C1","steam-892970","G7"],"sig":"logic/alpine/flow/pulse/normal/42/5","runs":[[8,1],[0,17],[1,1],[0,17],[4,1],[0,17],[1,1],[0,17],[4,1],[0,17],[2,1],[0,17],[8,1],[0,17],[1,1],[0,17],[4,1],[0,17],[2,1],[0,17],[8,1],[0,17],[2,1],[0,33],[8,1],[0,29],[1,1],[0,35],[2,1],[0,59],[16,1],[0,35],[4,1],[0,37],[1,1],[0,31],[4,1],[0,47]]},"otherRuns":[[0,14],[1,1],[0,35],[4,1],[0,37],[1,1]]},{"clip":{"id":"clip-68","author":"steps","caption":"都跑出去了，脚底下居然还能借个力","challenge":"踩空就立刻补跳，先别按方向，落稳再往右摘星。","prompt":"马上按跳，落到边上再向右走。","main":"踩空马上跳","other":"再等一小下","result":"脚尖搭上台边，往右走拿到第三颗星。","alternative":"就晚了那么一下，跳不起来了。","tag":"半空借力","name":"云端信使","button":"跳跃","engine":"jump","pattern":"sweep","config":{"engine":"jump","pattern":"sweep","world":"dusk","feel":"flow","difficulty":"normal","seed":42,"target":5},"sourceKeys":["jump.sweep","dusk.base","flow.standard"],"video":"./reels/clip-68.mp4","poster":"./reels/clip-68.jpg","firstTick":8,"lastTick":230,"frames":112,"duration":3.7333333333333334,"hero":{"tick":188,"frame":90,"seconds":3,"seek":3.0166666666666666,"image":"./stills/clip-68.png"},"handoff":{"tick":144,"frame":68,"seconds":2.2666666666666666,"seek":2.283333333333333,"image":"./stills/clip-68-play.png","prompt":"马上按跳，落到边上再向右走。"},"topic":"半空借力","recipe":{"version":1,"ids":["steam-683320","F2","G7"],"options":{"difficulty":"normal","seed":42,"target":5,"picks":["jump.sweep","dusk.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"落脚点名册","timeline":{"firstTick":8,"lastTick":230,"frames":112,"stride":2,"ids":["steam-683320","F2","G7"],"sig":"jump/dusk/flow/sweep/normal/42/5","runs":[[2,19],[18,41],[2,29],[18,12],[2,43],[16,10],[0,33],[2,19],[0,24]]},"otherRuns":[[0,5],[16,10],[0,15]]},{"clip":{"id":"clip-69","author":"rhythm","caption":"这条长音松早了，最后一格就得跟着走","challenge":"音符头到圈就按住，等尾环进圈再松，凑满四连。","prompt":"等头进圈再按住，尾环到圈才松。","main":"尾环到了再松","other":"中途就松手","result":"四连正好补回一格，还多拿一分。","alternative":"尾环还没到，最后一格耗光。","tag":"作者改编","name":"星潮乐章","button":"长按","engine":"pulse","pattern":"sweep","config":{"engine":"pulse","pattern":"sweep","world":"neon","feel":"flow","difficulty":"normal","seed":42,"target":5},"sourceKeys":["~pulse.sweep","neon.base","flow.standard"],"video":"./reels/clip-69.mp4","poster":"./reels/clip-69.jpg","firstTick":298,"lastTick":760,"frames":232,"duration":7.733333333333333,"hero":{"tick":744,"frame":223,"seconds":7.433333333333334,"seek":7.45,"image":"./stills/clip-69.png"},"handoff":{"tick":660,"frame":181,"seconds":6.033333333333333,"seek":6.05,"image":"./stills/clip-69-play.png","prompt":"等头进圈再按住，尾环到圈才松。"},"topic":"别松手","recipe":{"version":1,"ids":["east-muse-dash","steam-1139900","G7"],"options":{"difficulty":"normal","seed":42,"target":5,"picks":["~pulse.sweep","neon.base","flow.standard"]}},"note":"造场出品 · 作者改编。编辑部自行选择玩法，不代表参考作品的原有规则。"},"author":"鼓点急救室","timeline":{"firstTick":298,"lastTick":760,"frames":232,"stride":2,"ids":["east-muse-dash","steam-1139900","G7"],"sig":"pulse/neon/flow/sweep/normal/42/5","runs":[[0,143],[16,15],[0,75],[16,20],[0,88],[16,72],[0,54],[16,72],[0,72],[16,36],[0,36],[16,54],[0,23]]},"otherRuns":[[0,23],[16,31],[0,1]]},{"clip":{"id":"clip-70","author":"beat","caption":"往左连跳两格，手指差点忘了还有右键","challenge":"最后一颗心，先按右转身，圈亮时按回弹。","prompt":"已经站稳了。先按右，再等亮圈回弹。","main":"转右再回弹","other":"继续朝左弹","result":"方向改对，星铃弹回去拿下第二分。","alternative":"时机一样，方向错了，最后一颗心没了。","tag":"紧急掉头","name":"星铃回弹","button":"回弹","engine":"duel","pattern":"switch","config":{"engine":"duel","pattern":"switch","world":"dusk","feel":"flow","difficulty":"normal","seed":42,"target":5},"sourceKeys":["duel.switch","dusk.base","flow.standard"],"video":"./reels/clip-70.mp4","poster":"./reels/clip-70.jpg","firstTick":750,"lastTick":1158,"frames":205,"duration":6.833333333333333,"hero":{"tick":1118,"frame":184,"seconds":6.133333333333334,"seek":6.15,"image":"./stills/clip-70.png"},"handoff":{"tick":1040,"frame":145,"seconds":4.833333333333333,"seek":4.85,"image":"./stills/clip-70-play.png","prompt":"已经站稳了。先按右，再等亮圈回弹。"},"topic":"紧急掉头","recipe":{"version":1,"ids":["console-arms","F2","G7"],"options":{"difficulty":"normal","seed":42,"target":5,"picks":["duel.switch","dusk.base","flow.standard"]}},"note":"造场出品 · 编辑部脚本操作。玩法按造场配方生成。"},"author":"慢了半拍","timeline":{"firstTick":750,"lastTick":1158,"frames":205,"stride":2,"ids":["console-arms","F2","G7"],"sig":"duel/dusk/flow/switch/normal/42/5","runs":[[0,20],[2,1],[0,129],[1,1],[0,46],[16,1],[0,76],[1,1],[0,15],[1,1],[0,150],[2,1],[0,46],[16,1],[0,97],[2,1],[0,15],[2,1],[0,149],[1,1],[0,46],[16,1],[0,97],[1,1],[0,15],[1,1],[0,116],[1,1],[0,32],[2,1],[0,40],[16,1],[0,53]]},"otherRuns":[[0,23],[1,1],[0,40],[16,1],[0,21]]}]
