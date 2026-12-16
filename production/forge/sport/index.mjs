// 晴空运动场。空间单位为米、秒，x 向右、z 向远端、y 向上。
export function createScene(config){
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
}
