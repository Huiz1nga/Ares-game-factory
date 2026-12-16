// 星图修复站 · 固定 60 Hz，观察框内为 960 × 540 逻辑坐标。
export function createScene(config) {
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  if(engine!=='aim'||!['alpine','dusk','neon','ink'].includes(world)||
    !['weight','flow','snap'].includes(feel)||!['sweep','switch','pulse'].includes(pattern)||
    !['easy','normal','hard'].includes(difficulty)||![3,5,7].includes(target)||
    !Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('星图配置有误')
  const {PI,sin,cos,exp,abs,min,max,hypot}=Math,tau=2*PI
  const clamp=(v,a,b)=>max(a,min(b,v))
  const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y)
  const bird=pattern==='sweep',meadow=pattern==='switch'
  const snow=world==='alpine',sand=world==='dusk',city=world==='neon'
  const [speed,pull,drag,fine,bonus]={
    flow:[352,14,22,.63,6],snap:[397,52,68,.74,0],weight:[373,7.8,9,.49,3]
  }[feel]
  const [lives,reach,rate,focusFrames,beat]={
    easy:[9,56,.76,8,330],normal:[6,46,1,12,270],hard:[4,38,1.23,15,216]
  }[difficulty]
  const radius=reach+bonus
  const kind=bird?'bird':meadow?'sprite':'star'
  function random(salt){
    let z=Math.imul(seed^salt,0x9e3779b1)>>>0
    return ()=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return z/4294967296}
  }
  const rng=random(80671),phase=rng()*tau,start=rng()>.5?1:-1
  // Wide alternating flight paths. The three garden windows have separate
  // stalks, each with its own sway and an opaque leaf described by an ellipse.
  const route=Array.from({length:target},(_,i)=>({
    at:(i*2+(start===1?2:0))%3, side:i%2?-start:start, k:rng()*tau,
    h:[222,320,256,199,310,240,298][i]+(rng()-.5)*50, span:106+rng()*51
  }))
  // Give the first frame breathing room between the star and the bird.
  if(203+route[0].span*sin(route[0].k)<146)route[0].k+=PI
  const drift=Array.from({length:target},(_,i)=>{
    const jump=target===3?1:target===5?2:3
    const n=(i*jump*start%target+target)%target
    const a=tau*n/target-PI/2+(phase-PI)*.15
    return {x:480+cos(a)*(295+rng()*40),y:278+sin(a)*(121+rng()*6),
      k:rng()*tau,speed:.72+rng()*.37}
  })
  const leafX=[202,480,758]
  let s
  function leaves(){
    return leafX.map((x,i)=>{
      const a=s.time*1.18+phase+i*2.6
      return {x:x+sin(a)*13,y:292+cos(a*.85)*11,rx:61,ry:83}
    })
  }
  function locate(i){
    const r=route[i],u=(s.tick-s.born)/60*rate
    if(bird){
      const a=u*.77+r.k
      return {x:480+r.side*(203+r.span*sin(a)),
        y:r.h+49*cos(1.67*a)+17*sin(2.4*a+r.k),face:r.side*cos(a)>0?1:-1}
    }
    if(meadow){
      const a=u*1.38+r.side*1.08
      return {x:leafX[r.at]+117*sin(a),y:286+33*cos(a*2+r.k)+sin(5*a)*6,face:cos(a)>0?1:-1}
    }
    const d=drift[i],t=s.time*rate*d.speed+d.k
    // The shared drift keeps neighboring numbers apart even in a seven-point chart.
    const u0=s.time*rate*.86+phase
    return {x:d.x+cos(t)*28+cos(u0)*17,y:d.y+sin(t*1.61)*13+sin(u0)*14,face:1}
  }
  function observe(){
    const point=locate(s.score)
    const leaf=meadow?leaves()[route[s.score].at]:null
    const hidden=!!leaf&&((point.x-leaf.x)/leaf.rx)**2+((point.y-leaf.y)/leaf.ry)**2<=1
    // A green lock can absorb slight motion during reaction time. It never
    // carries across a foreground leaf, a new subject or a loss of focus.
    const gap=distance(point,s)
    s.grace=s.ready&&!hidden&&gap>radius&&gap<=radius+14&&s.grace<7?s.grace+1:0
    const near=gap<=radius||s.grace>0
    s.point=point
    s.visible=!hidden
    s.aligned=near
    s.focus=near&&!hidden?(bird?min(focusFrames,s.focus+1):focusFrames):0
    s.ready=s.focus>=focusFrames
  }
  function reset(){
    s={tick:0,time:0,x:480,y:270,vx:0,vy:0,status:'playing',score:0,
      focus:0,grace:0,born:0,held:false,tries:lives,clicks:0,streak:0,best:0,
      lastGood:-999,event:'ready',eventTick:-999,photo:null,records:[],trail:[]}
    observe()
  }
  reset()
  function scan(){
    // Judge the frame the player actually saw. Movement affects the next one.
    s.clicks++
    s.eventTick=s.tick
    s.photo={x:s.x,y:s.y}
    if(!s.ready){
      s.tries--
      s.streak=0
      const wrong=kind==='star'&&drift.some((d,i)=>i>s.score&&distance(locate(i),s)<=radius)
      s.event=wrong?'order':!s.visible&&s.aligned?'covered':s.aligned?'early':'miss'
      if(!s.tries)s.status='lost'
      return
    }
    s.event='hit'
    s.streak++
    s.best=max(s.best,s.streak)
    s.lastGood=s.tick
    s.records.push({x:s.point.x,y:s.point.y,tick:s.tick})
    s.score++
    s.trail=[]
    s.focus=0
    s.grace=0
    s.ready=false
    if(s.score===target)s.status='won'
    else s.born=s.tick
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    if(input.action&&!s.held)scan()
    s.held=!!input.action
    if(s.status!=='playing')return
    if(kind!=='star'&&s.tick%3===0&&s.born!==s.tick){
      s.trail.push(s.point)
      if(s.trail.length>13)s.trail.shift()
    }
    s.tick++
    s.time+=dt
    if(s.tick-s.lastGood>beat)s.streak=0
    const dx=Number(!!input.right)-Number(!!input.left)
    const dy=Number(!!input.down)-Number(!!input.up)
    const gap=distance(s.point,s)
    const pace=speed*(fine+(1-fine)*clamp((gap-radius*.68)/85,0,1))/max(1,hypot(dx,dy))
    const ease=(v,b)=>v+(b*pace-v)*(1-exp(-(b?pull:drag)*dt))
    s.vx=ease(s.vx,dx);s.vy=ease(s.vy,dy)
    s.x=clamp(s.x+s.vx*dt,39,921);s.y=clamp(s.y+s.vy*dt,98,450)
    if(s.x===39||s.x===921)s.vx=0
    if(s.y===98||s.y===450)s.vy=0
    observe()
  }
  function hint(){
    if(s.status==='won')return '星图已修复！'
    if(s.status==='lost')return '机会用完，重开再试'
    if(s.ready)return '绿环亮了，按一下拍摄'
    if(s.tick-s.eventTick<43&&s.event!=='hit')return {
      covered:'等叶片让开再拍',order:'按顺序拍金色星点',early:'先跟稳，等绿环亮起',miss:'移动星标，对准金光'
    }[s.event]
    if(!s.visible)return '叶片遮住了，等它探头'
    if(bird)return s.aligned?'保持对准，等绿环亮起':'方向追踪金鸟，绿环亮时拍'
    if(meadow)return '对准小精灵，避开叶片拍摄'
    return '对准金色 '+(s.score+1)+' 号星，按序连线'
  }
  function snapshot(){
    return {status:s.status,score:s.score,target,hint:hint(),pattern,kind,
      tick:s.tick,time:s.time,x:s.x,y:s.y,vx:s.vx,vy:s.vy,radius,speed,
      graceFrames:s.grace,subject:{...s.point},visible:s.visible,aligned:s.aligned,ready:s.ready,
      focus:s.focus/focusFrames,focusFrames:bird?focusFrames:1,
      clicks:s.clicks,misses:lives-s.tries,remaining:s.tries,allowance:lives,
      streak:s.streak,best:s.best,comboLeft:s.streak?max(0,beat-(s.tick-s.lastGood)):0,
      event:s.event,eventTick:s.eventTick,stageTick:s.tick-s.born,
      captured:s.records.map(t=>({...t})),covers:meadow?leaves():[],
      points:kind==='star'?drift.map((d,i)=>({...(s.records[i]||locate(i)),number:i+1,
        state:i<s.score?'lit':i===s.score?'next':'waiting'})):[]}
  }
  // Original landscape and moving subjects, all in logical canvas units.
  let p,vista
  const white='#fffef0',cream='#ffe799',gold='#ffb326',jade='#68ffc0',navy='#09213d'
  const ambience=random(58103)
  const motes=Array.from({length:74},()=>[ambience()*990,ambience()*536,ambience(),ambience()*tau])
  function grad(y,h,...colors){
    const g=p.createLinearGradient(0,y,0,h)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    return g
  }
  function haze(x,y,r,...colors){
    const g=p.createRadialGradient(x,y,0,x,y,r)
    colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
    return g
  }
  function finish(c,b,w=1){
    if(c){p.fillStyle=c;p.fill()}
    if(b){p.strokeStyle=b;p.lineWidth=w;p.stroke()}
  }
  function rect(c,x,y,w,h){p.fillStyle=c;p.fillRect(x,y,w,h)}
  function panel(c,x,y,w,h,r,b,n){p.beginPath();p.roundRect(x,y,w,h,r);finish(c,b,n)}
  function oval(c,x,y,w,h=w,angle=0,b,n){
    p.beginPath();p.ellipse(x,y,w,h,angle,0,tau);finish(c,b,n)
  }
  function path(c,b,w,x,y,...points){
    p.beginPath();p.moveTo(x,y)
    for(const a of points){
      if(a.length===2)p.lineTo(...a)
      else if(a.length===4)p.quadraticCurveTo(...a)
      else p.bezierCurveTo(...a)
    }
    if(c)p.closePath()
    finish(c,b,w)
  }
  function line(b,w,x,y,...points){path(null,b,w,x,y,...points)}
  function arc(b,w,x,y,r,a,d){
    p.beginPath();p.arc(x,y,r,a,d);finish(null,b,w)
  }
  function shine(x,y,r,c,b,n=1){
    const a=r*.18
    path(c,b,n,x,y-r,[x+a,y-a,x+r*.83,y],[x+a,y+a,x,y+r],[x-a,y+a,x-r*.83,y],[x-a,y-a,x,y-r])
  }
  function glow(x,y,r,c){oval(haze(x,y,r,c,c.slice(0,7)+'00'),x,y,r)}
  function local(x,y,scale,fn,angle=0,dir=1){
    p.save();p.translate(x,y);p.rotate(angle);p.scale(scale*dir,scale);fn();p.restore()
  }
  function text(str,x,y,size,c,b){
    p.font='bold '+size+'px "Microsoft YaHei",sans-serif'
    p.textAlign='center';p.textBaseline='middle'
    if(b){p.lineWidth=5;p.strokeStyle=b;p.strokeText(str,x,y)}
    p.fillStyle=c;p.fillText(str,x,y)
  }
  function pine(x,y,h,c,edge){
    rect(c,x-h*.026,y-h*.79,h*.052,h*.83)
    for(let j=0;j<4;j++){
      const a=y-h*(1-.163*j),w=h*(.086+j*.036)
      path(c,null,0,x,a,[x-w*.54,a+h*.25,x-w,a+h*.36],[x,a+h*.314],[x+w,a+h*.37],[x+w*.42,a+h*.19,x,a])
      if(edge)path(edge,null,0,x,a,[x-w,a+h*.36],[x-w*.32,a+h*.30],[x+.5,a+h*.17])
    }
  }
  function iceValley(r){
    rect(grad(0,412,'#0a194e','#2265a1','#72dccd','#ffd7af'),0,0,960,540)
    for(let j=0;j<2;j++)for(let x=0;x<=960;x+=2){
      const y=92+sin(x*.008+j)*37+cos(.014*x+j)*21+j*34
      rect(grad(y-114,y,'#76ffd900',j?'#aa8bfe32':'#72ffcf6c'),x,y-112,2,114)
    }
    glow(194,121,152,'#a8f5ff80')
    oval('#e0ffff',194,121,42)
    for(let j=0;j<2;j++){
      for(let x=-75;x<1100;x+=90+r()*70){
        const y=135+r()*95+j*51,w=118+r()*104
        path(j?'#325683':'#7096ae',null,0,x-w,370,[x-w*.31,y+58],[x-18,y+27],[x,y],[x+55,y+52],[x+w,370])
        path(j?'#23406b':'#4c6f99',null,0,x-w,370,[x-w*.31,y+58],[x,y],[x+7,y+60],[x-27,y+65],[x-16,y+93],[x-55,370])
        path(j?'#c2edfa':'#edf9f4',null,0,x-w*.31,y+58,[x-18,y+27],[x,y],[x+55,y+52],[x+w*.55,y+105],[x+58,y+73],[x+52,y+82],[x+17,y+47],[x+24,y+76],[x-8,y+37],[x-22,y+51],[x-23,y+38])
      }
    }
    for(let i=0;i<160;i++){const x=i*6;pine(x,358,13+r()*32+abs(x-470)*.12,'#23486b')}
    rect(grad(354,530,'#90d7e3','#34588d','#162f60'),0,354,960,186)
    for(let i=0;i<260;i++)rect(i%2?'#bdffff55':'#16477e4a',r()*960,355+r()*165,r()*65+.7,r()*1.3+.3)
    path('#d6f8fa',null,0,0,341,[177,355,263,411],[72,407,0,425])
    path('#2a5480',null,0,960,324,[836,323,675,385],[888,379,960,396])
    for(let k=0;k<2;k++){
      const x=104+k*76,y=352+k*18
      rect('#65445a',x-28,y-34,56,34)
      path('#473758',null,0,x-40,y-29,[x-10,y-61],[x+21,y-61],[x+39,y-29])
      line('#f4ffff',6,x-40,y-29,[x-10,y-61],[x+21,y-61],[x+39,y-29])
      for(let j=-1;j<=1;j++){rect('#ffc15e',x+j*17-5,y-23,10,16);glow(x+j*17,y-15,29,'#ffbb4c80')}
    }
    for(const side of [1,-1]){
      local(side===1?0:960,0,1,()=>{
        path('#102744',null,0,0,344,[112,442,345,494],[520,540],[0,540])
        for(let i=0;i<31;i++){
          const x=r()*247
          pine(x,422+x*.43,(298-x)*(.32+.6*r()),'#0d2849','#68adc2')
        }
        path('#72b4d9',null,0,0,447,[174,475,361,535],[390,540],[0,540])
        path('#d8ffff',null,0,0,442,[206,484,321,523],[116,485,0,471])
      },0,side)
    }
    line('#1f376a',3,610,0,[765,116,988,128])
    line('#1f376a',2,634,0,[795,105,988,116])
  }
  function desert(r){
    rect(grad(0,425,'#733568','#e86c61','#ffae60','#ffe5a4'),0,0,960,540)
    glow(741,176,228,'#ffe590cf')
    oval(grad(95,252,'#fff9cd','#ffdc77'),741,176,84)
    for(let i=0;i<29;i++){
      const x=r()*960,y=48+r()*185,w=r()*161+30
      path('#ffdb9b64',null,0,x-w,y,[x-26,y-6,x,y-9],[x+16,y-3,x+w,y+2])
    }
    for(let j=0;j<2;j++){
      for(let x=-28;x<1000;x+=66+r()*87){
        const y=180+r()*91+j*37,w=r()*38+22
        path(j?'#ab4850':'#d86a52',null,0,x-w*2,365,[x-w,y+73],[x-w*.85,y+16],[x-w*.55,y],[x+w*.64,y],[x+w,y+88],[x+w*2,370])
        path(j?'#e57b4c':'#f99556',null,0,x+w*.64,y,[x+w,y+88],[x+w*2,370],[x+w*.33,370],[x+w*.1,y+51],[x+w*.35,y+42],[x+w*.08,y+11],[x-w*.55,y])
        for(let i=0;i<4;i++)rect('#ffd49544',x-w*.76,y+12+r()*54,w*1.45,r()*3+1)
      }
    }
    for(let j=0;j<4;j++){
      const y=302+j*44
      path(['#f49a51','#e2754c','#c45043','#813348'][j],null,0,0,y,[240,y-94+j*7,500,y+100,960,y-33],[960,540],[0,540])
      path('#ffbb6e',null,0,0,y,[240,y-94+j*7,500,y+100,960,y-33],[550,y+94,284,y-55,0,y+4])
    }
    path(grad(351,515,'#ffd688','#da8c68','#a05b64'),null,0,527,346,[982,377,188,408,796,508],[454,540],[28,420,827,380,527,346])
    for(let i=0;i<76;i++)rect('#ffe99777',432+r()*200,381+r()*73,7+r()*65,1.4)
    for(let j=0;j<4;j++){
      const x=112+j*57,y=239+10*j
      rect('#81344b',x,y,27,102)
      rect('#fc9d53',x+19,y,8,102)
      rect('#70334a',x-5,y-9,37,12)
      if(j<3)path('#8a3b54',null,0,x+16,y,[x+62,y+11],[x+62,y+56],[x+43,y+4,x+16,y+40])
    }
    path('#60273d',null,0,0,363,[332,477,496,540],[0,540])
    path('#4b233e',null,0,960,317,[818,447,552,540],[960,540])
    for(const [x,y,k] of [[65,411,.69],[902,426,1.02],[814,478,.42]]){
      local(x,y,k,()=>{
        rect('#4a2040',-9,-203,18,209);rect('#f3804a',5,-203,5,175)
        line('#4a2040',8,-27,-204,[32,-204])
        path('#451f41',null,0,-25,-207,[0,-248],[27,-207])
        oval('#ffc960',0,-215,6)
        path('#e95341','#651e30',2,-6,-191,[-41,-166,-30,-115,-103,-108],[-41,-103,-44,-119,-6,-148])
        line('#ffc170',3,-9,-164,[-51,-102,-46,-120,-85,-108])
      })
    }
    for(let i=0;i<115;i++){
      const x=i*8.4,y=502+r()*52-abs(x-480)*.12
      line('#3a1d35',r()*5+1,x,y,[x-6,y-19,x+6-r()*25,y-r()*56])
    }
  }
  function skyline(r){
    rect(grad(0,378,'#0b1040','#382574','#a447ac','#ff8aac'),0,0,960,540)
    glow(258,135,181,'#fa77ff90')
    oval(grad(57,209,'#ffeab7','#ff97be','#ff45ad'),258,135,84)
    for(let i=0;i<8;i++)rect('#902f9180',174,134+i*10,168,i*.87+1)
    line('#e75bee',2,0,126,[358,288,960,23])
    line('#fbaaed',1,0,122,[358,284,960,19])
    for(let j=0;j<3;j++){
      for(let x=-30;x<960;){
        const w=22+r()*35+j*17,y=170+j*62+r()*79-abs(466-x)*.14
        const face=['#533e8c','#302b76','#17194d'][j]
        const side=['#7c50aa','#4e3790','#2a246f'][j]
        rect(face,x,y,w,367-y)
        rect(side,x+w*.7,y,w*.3,367-y)
        rect(face,x+w*.2,y-9,w*.56,10)
        if(r()<.58){rect(face,x+w*.22,y-50,3,51);oval('#ff819d',x+w*.22+1,y-50,2.3)}
        rect(j===1?'#ec7ce5':'#5de9fc',x,y,w,2)
        for(let a=x+5;a<x+w-5;a+=10)for(let b=y+10;b<359;b+=12){
          if(r()<.42)rect((a-x)>w*.65?'#fb77dbb3':'#8ae8fb94',a,b,5,5)
        }
        if(j===2&&r()<.7)panel('#f553cf',x+3,y+10,5,54,3)
        x+=w+4
      }
    }
    rect(grad(349,520,'#3c3076','#111645'),0,349,960,191)
    for(let i=0;i<400;i++){
      const x=r()*960,y=349+r()**1.8*135
      rect(sin(x*.04)>.2?'#e456bd72':'#53bdeb66',x,y,r()*45+1,r()*2+.7)
    }
    for(const side of [1,-1])local(side===1?0:960,0,1,()=>{
      const c='#0d123f'
      rect(c,0,115,86,396)
      rect('#3f3072',68,122,20,342)
      for(let y=131;y<418;y+=15)rect(y%2?'#5fdffc':'#25285b',0,y,58,4)
      rect('#ff51bb',83,121,4,243)
      rect(c,64,82,4,46)
      glow(66,82,20,'#ff588fa6');oval('#ffadcc',66,82,3)
      panel(c,21,152,49,130,12,'#ff71d7',3)
      for(let j=0;j<3;j++)shine(46,178+j*37,14,'#ff78dc')
      line('#272251',12,121,545,[121,396])
      line('#272251',5,122,399,[133,380,167,382])
      panel('#8cecf9',138,382,32,6,3)
      glow(150,388,34,'#9df5ff96')
    },0,side)
    for(let i=0;i<=9;i++)rect('#10183b',i*111,458,21,82)
    rect('#0b112a',0,455,960,19)
    rect('#93f4f9',0,456,960,3)
    rect('#f560bc',0,470,960,2)
  }
  function brushRiver(r){
    rect(grad(0,540,'#74aaa9','#f2e8c7','#f9efd9','#92c8be'),0,0,960,540)
    glow(709,140,172,'#fffbd394')
    oval('#e76043',709,140,62)
    for(let j=0;j<3;j++){
      for(let x=-35;x<1040;x+=95+r()*114){
        const y=121+r()*129+33*j,w=54+r()*71
        path(grad(y,357,['#679996','#427876','#275957'][j],'#d3ddd0'),null,0,
          x-w*1.46,360,[x-w*.39,y+151,x-w*.42,y-11,x,y],
          [x+w*.74,y+11,x+w*.24,317,x+w*1.28,360])
        for(let a=0;a<9;a++){
          const u=r()*w*.4
          line('#244f4b33',.7+r()*2,x-u,y+9+u*.43,[x-u+6,y+26,x-u-9,y+66+r()*45])
        }
        for(let a=0;a<24;a++)oval('#21494539',x+(r()-.5)*44,y+r()*12,4+r()*9,3+r()*5)
      }
      for(let i=0;i<19;i++)oval('#fffce941',r()*960,206+j*51+r()*32,r()*160+60,r()*8+2)
    }
    rect(grad(355,540,'#e8e6cb','#72aea7','#29535a'),0,355,960,185)
    for(let i=0;i<200;i++)rect(i%4?'#ffffee6a':'#2c5d5b36',r()*960,355+r()*176,12+52*r(),1+r()*1.2)
    for(let i=0;i<120;i++)oval('#214140',r()*260,374+r()*33,20+r()*25,4+r()*15)
    for(let i=0;i<18;i++)pine(i*9,370,34+r()*48,'#244e48')
    local(173,367,1,()=>{
      rect('#352d2a',-3,-175,6,46)
      for(let k=0;k<4;k++){
        const y=-k*37,w=55-k*7
        rect('#963f2d',-w*.57,y-32,w*1.14,35)
        for(let j=-1;j<=1;j++)rect('#f8ca75',j*w*.34-4,y-23,8,14)
        path('#1c3a39',null,0,-w,y-29,[-w-9,y-46],[-w*.6,y-34,-3,y-59],[w*.64,y-34,w+6,y-45],[w,y-29])
        line('#1e3a39',2,-w,y-26,[w,y-26])
      }
      rect('#1a3232',-58,-3,116,12)
    })
    for(const [x,y,d] of [[0,172,1],[960,62,-1]]){
      local(x,y,1,()=>{
        line('#172f30',13,-25,145,[29,126,27,68,84,37],[135,27,172,1])
        for(let k=0;k<13;k++){
          const u=52+r()*121,v=111-u*.62,q=v-r()*63
          line('#264644',3,u-17,v+6,[u,q,u+32,q-7])
          for(let j=0;j<13;j++){
            const ax=u+r()*47-22,ay=q+r()*28-16
            oval(j%2?'#cf4e47':'#f79182',ax,ay,r()*4+2,r()*4+1,r()*2)
          }
        }
      },0,d)
    }
    for(let i=0;i<110;i++){
      const x=i*9,y=497+cos(i*.06)*21+sin(i*.13)*15
      oval('#143937',x,y+52,37,53)
      line('#143937',2,x,y+22,[x+12,y-58,x+46*r(),y-61*r()])
    }
  }
  function landscape(){
    const r=random(2389)
    if(snow)iceValley(r)
    else if(sand)desert(r)
    else if(city)skyline(r)
    else brushRiver(r)
    for(let i=0;i<95;i++)oval('#fffff698',r()*960,r()*182,r()*1.4+.1)
    rect(haze(480,248,560,'#07193600','#0719360d','#050c2e60'),0,0,960,540)
    rect(grad(405,540,'#08143100','#07112e80'),0,405,960,135)
  }
  function animateSky(){
    const t=s.time
    if(snow){
      for(let i=0;i<2;i++){
        const u=((t*.033+.34+i*.5)%1)
        const x=610+310*u+68*u*u,y=232*u-104*u*u
        line('#0e2d54',3,x,y,[x,y+17])
        panel('#de5042',x-16,y+16,32,26,7,'#243855',2)
        panel('#122d52',x-14,y+21,28,13,4)
        rect('#b1f7f2',x-9,y+23,6,9)
      }
    }else if(city){
      const x=(t*129+276)%1580-465
      for(let i=0;i<4;i++){
        const at=x+i*112
        panel('#8379bb',at,429,109,25,8,'#242454',3)
        panel('#241b57',at+5,433,98,13,4)
        for(let j=0;j<5;j++)rect('#91eaf3',at+9+19*j,434,13,10)
        rect('#df56bf',at+4,448,101,4)
      }
    }else{
      const x=846-(t*16)%1015,y=sand?120:154
      for(let i=0;i<5;i++){
        const a=x+32*i,b=y+sin(i*1.4)*16,k=sin(i+t*4)*6
        line('#241935a6',2,a-9,b-k,[a-4,b-4,a,b+3],[a+4,b-4,a+10,b-k])
      }
    }
    for(const [ax,ay,k,u] of motes){
      const x=(ax+11*cos(t+u)+t*(5+k*14))%991-13,y=(ay+t*(snow?33:city?83:sand?-12:14)*(k+.4)%590+590)%590-21
      if(city)line('#9adde061',1.5,x,y,[x-4,y+13])
      else if(snow)oval('#ddfaff9d',x,y,1+k*2)
      else if(sand)oval('#ffdd8a9d',x,y,5*k,1.7)
      else oval('#eb7078ad',x,y,2+k*5,2,t*2+u)
    }
  }
  function garden(){
    for(const [i,x] of leafX.entries()){
      const flower=city?'#ed73cf':snow?'#a1e9ff':sand?'#ffad59':'#ffd3b8'
      const c=city?'#15285a':sand?'#753637':snow?'#174661':'#153e3b'
      for(let k=-7;k<=7;k++){
        const a=x+k*21,b=435+54*abs(k/7)+cos(i*17+k*12)*17
        const wind=9*sin(s.time*1.6+i+k)
        path(c,null,0,a-24,540,[a-10,b+42,a+k*5+wind,b-61],[a+12,b+33,a+19,540])
        line('#a1e6db52',2,a-6,531,[a-2,b+8,a+k*5+wind,b-61])
        if(k%3===1||k===-4){
          line(c,4,a-17,524,[a-34,b+32,a+wind,b-56])
          for(let j=0;j<5;j++)oval(flower,a+wind+cos(tau*j/5)*10,b-56+sin(tau*j/5)*10,10,6,tau*j/5)
          oval('#fcdf83',a+wind,b-56,6)
        }
      }
    }
  }
  function front(){
    const colors=city?['#473d9c','#2770b2','#83eef4']:sand?['#824048','#b55347','#ffd780']:
      snow?['#164d80','#268e9e','#cffffd']:['#125253','#478c68','#c9efa3']
    const [dark,light,vein]=colors
    for(const [i,l] of leaves().entries()){
      const x=leafX[i]
      line(dark,17,x,540,[x-24,459,l.x,l.y])
      line(vein,3,x+5,540,[x-21,459,l.x+4,l.y])
      for(let j=0;j<2;j++)local(x-12,434+j*43,.87,()=>{
        path(light,dark,3,0,0,[32,-60,79,-34,116,-76],[102,-5,69,10,0,0])
        line(vein,2,3,-1,[77,-19,103,-57])
      },0,j?1:-1)
      local(l.x,l.y,1,()=>{
        // The foreground disk is also the precise visibility test at its center.
        oval(grad(-80,83,light,dark),0,0,l.rx,l.ry,0,dark,4)
        oval(vein,0,0,1)
        line(vein,3,0,79,[-12,-9,0,-79])
        for(let j=-1;j<=1;j+=2){
          for(let k=0;k<5;k++){
            const h=-41+k*27,u=Math.sqrt(1-((h-15)/85)**2)
            line(vein+'8a',2,-4,h,[j*26*u,h-11,j*48*u,h-29])
          }
        }
        for(let j=0;j<4;j++){
          const x=14+sin(j*15+i)*18,y=-49+j*25
          oval('#dcfffb63',x,y,4+j,5+j);oval(white,x-1,y-2,1.7)
        }
        p.beginPath();p.ellipse(0,0,l.rx-3,l.ry-3,0,PI,PI*1.86);finish(null,vein,3)
      })
    }
  }
  function flight(){
    const t=s.time,flap=sin(t*8.2)
    local(s.point.x,s.point.y,1.05,()=>{
      const edge='#642843'
      for(let j=0;j<3;j++){
        const y=6+j*7+sin(j+t*5)*8
        path(j===1?'#ff7740':cream,edge,2,-8,-2,[-47,y+12,-55,y+9,-68-j*5,y-5],[-45,y+5,-43,-13,0,-13])
      }
      local(-3,-7,.86,()=>{
        path('#e26137',edge,2,0,19,[-28,-11,-17,-43,-35,-58],[1,-58,22,-15,16,16])
        path('#ffe181',null,0,-7,-7,[-20,-47,-32,-55],[-8,-52,0,-24,-7,-7])
      },-.12-flap*.7)
      path('#ffb020',edge,3,-40,0,[-12,1,-12,-25,13,-24],[42,-24,43,6,23,16],[0,30,-17,20,-40,0])
      path('#fff7cc',null,0,-27,8,[8,16,1,-7,29,-10],[43,3,28,24,5,19],[-6,19,-13,15,-27,8])
      path('#ff8346',edge,2,31,-10,[48,-4],[33,1])
      path(cream,edge,2,1,-22,[-7,-36,-21,-31],[-13,-18,-5,-18,1,-22])
      oval(navy,20,-8,5.4,6.7);oval(white,22,-11,2.2)
      oval('#ff7f48',14,1,6,2.9)
      local(-4,5,1,()=>{
        path(grad(-42,16,'#fffac7','#ffd54c','#f07936'),edge,2.3,4,6,
          [-14,16,-32,1,-50,-40],[-36,-37,-29,-33],[-33,-41,-32,-45],
          [-24,-43,-13,-36],[-10,-42,-9,-42],[7,-30,15,-9,4,6])
        path('#fffad2',null,0,-39,-31,[-19,-15,-13,-14,-6,1],[-18,-1,-26,-10,-39,-31])
      },-.5-flap*.87)
    },.09*sin(t*4),s.point.face)
  }
  function sprite(){
    const t=s.time,k=sin(t*15)*.34
    local(s.point.x,s.point.y,1,()=>{
      for(const u of [-1,1]){
        oval('#efffffcf',u*33,-1,22,9,-u*(.8+k),'#265454',2)
        oval('#8dfff1e0',u*33,7,18,7,u*(.2+k*.4),'#265454',2)
        oval('#fa8b41',u*12,27+u*3*cos(11*t),7,10,.32*u,'#623047',2)
      }
      path('#94e953','#215339',3,0,-23,[-28,-18,-30,-42,-39,-44],[-1,-49,0,-37,0,-23])
      path('#afe768','#215339',3,0,-24,[-3,-47,18,-49,30,-50],[32,-34,14,-18,0,-24])
      oval(grad(-31,31,'#ffffac','#ffc93e','#ff823e'),0,0,33,31,0,'#623047',3)
      oval('#fff9d2',0,6,27,20)
      for(const u of [-1,1]){
        oval('#ff9784',u*19,11,5,3)
        oval('#263353',u*12,2,4.7,6.3)
        oval(white,u*12+2,0,1.8)
      }
      line('#452840',2.6,-5,8,[0,16,5,8])
      shine(0,-20,9,white)
    },.13*sin(5*t),s.point.face)
  }
  function signal(x,y){
    glow(x,y,89,'#ffbc18bd')
    for(let j=0;j<4;j++){
      const a=j*PI/2+s.time*.8,k=51+sin(s.time*3+j)*4
      shine(x+cos(a)*k,y+sin(a)*k,8,cream,'#793c27',1)
    }
  }
  function thread(a,b,dashed=false){
    p.save()
    if(dashed)p.setLineDash([13,11])
    line('#122541a1',8,a.x,a.y,[b.x,b.y])
    line(dashed?cream:jade,4,a.x,a.y,[b.x,b.y])
    p.restore()
  }
  function chart(){
    const {records}=s
    for(let i=1;i<records.length;i++)thread(records[i-1],records[i])
    if(records.length&&s.score!==target)thread(records.at(-1),s.point,true)
    for(let i=0;i<target;i++){
      const {x,y}=records[i]||locate(i)
      if(i<s.score){
        glow(x,y,41,'#00ffedac')
        oval(navy,x,y,16,16,0,jade,3)
        shine(x,y,22,white)
      }else if(i===s.score){
        signal(x,y)
        local(x,y,1,()=>{
          const a=-s.time*.41
          for(let j=0;j<6;j++)local(0,0,1,()=>{
            path(cream,'#96552b',2,-11,-26,[0,-47],[11,-26])
          },a+j*tau/6)
        })
        oval('#d5701d',x,y,33,33,0,navy,4)
        oval('#ffd448',x,y,30,30,0,'#fffee3',4)
        text(String(i+1),x,y+1,38,navy)
      }else{
        oval('#122442df',x,y,22,22,0,'#98ddee',3)
        text(String(i+1),x,y+1,26,'#c5f9ff')
      }
    }
  }
  function subject(){
    if(kind==='star'){chart();return}
    if(meadow)garden()
    const {x,y}=s.point
    for(let i=0;i<s.trail.length;i++){
      const a=s.trail[i]
      oval('#fffaab84',a.x,a.y,2+i*.73)
      shine(a.x+9*sin(i*456),a.y+cos(91*i)*20,4+i*.27,cream)
    }
    signal(x,y)
    if(bird)flight()
    else{
      sprite()
      front()
      if(!s.visible){
        p.save();p.setLineDash([7,8]);arc(cream,3,x,y,29,0,tau);p.restore()
        oval('#0c294ad9',x,y,23)
        line(cream,4,x-14,y-3,[x,y+13,x+14,y-3])
        for(let j=-1;j<2;j++)line(cream,3,x+j*8,y+5-abs(j)*3,[x+j*12,y+12-abs(j)*3])
      }
    }
  }
  function response(){
    const age=s.tick-s.eventTick
    if(age<0||age>34||!s.photo)return
    const ok=s.event==='hit'
    const {x,y}=ok?s.records.at(-1):s.photo
    const a=age/35
    p.save();p.globalAlpha=1-a*a
    if(ok){
      glow(x,y,79,'#fcfabe9f')
      arc('#fffddf',6-4*a,x,y,36+63*a,0,tau)
      for(let i=0;i<12;i++){
        const q=tau*i/12,k=28+(1-(1-a)**3)*(i%2?96:68)
        shine(x+k*cos(q),y+k*sin(q),i%2?8:16,i%2?white:gold,navy,1)
      }
      oval(navy,x,y,23,23,0,jade,3)
      line(jade,6,x-11,y,[x-3,y+9],[x+12,y-8])
    }else{
      oval('#77303cef',x,y,22,22,0,'#ffd5bf',3)
      line(white,5,x-9,y-9,[x+9,y+9]);line(white,5,x-9,y+9,[x+9,y-9])
    }
    p.restore()
  }
  function finder(){
    // The confirmation frame belongs to the subject, the pin stays at the cursor.
    const x=s.ready?s.point.x:s.x,y=s.ready?s.point.y:s.y,t=s.tick-s.eventTick
    const err=t<19&&s.event!=='hit'
    const c=s.ready?jade:err?'#ffa68c':s.aligned?cream:white
    const size=46+(s.ready?-4:0)-(t<10?(10-t)*.6:0)
    if(bird&&s.focus&&!s.ready){
      arc(navy,8,x,y,58,-PI/2,-PI/2+tau*s.focus/focusFrames)
      arc(gold,5,x,y,58,-PI/2,-PI/2+tau*s.focus/focusFrames)
    }
    for(let i=0;i<4;i++){
      const q=i*PI/2
      for(const [b,w] of [[navy,11],[c,6]]){
        arc(b,w,x,y,size,q+.25,q+PI/2-.25)
        line(b,w,x+cos(q)*(size-7),y+sin(q)*(size-7),[x+cos(q)*(size+8),y+sin(q)*(size+8)])
      }
    }
    if(s.ready){
      const d=y<170?1:-1,v=y+d*66
      panel(navy,x-24,v-15,48,30,15,jade,3)
      line(jade,5,x-10,v,[x-3,v+7],[x+10,v-7])
    }
    // Keep the number and the face legible inside a locked frame.
    if(s.ready&&distance(s.point,s)>24)shine(s.x,s.y,9,white,navy,2)
    if(!s.aligned)shine(x,y,16,c,navy,3)
    else if(!s.ready&&s.visible)oval(white,x,y,3.8,3.8,0,navy,2)
  }
  function instrument(){
    for(const a of [0,1,2,3]){
      local(a%2?937:23,a>1?518:22,1,()=>{
        if(a>1)p.scale(1,-1)
        line('#fff3c28f',3,0,39,[0,9],[9,0],[54,0])
        shine(10,11,5,cream)
      },0,a%2?-1:1)
    }
    // These diamonds represent spare attempts, never the shell's score.
    const w=lives*23+68,x=906-w
    panel('#081934ed',x,473,w,50,19,'#ffe6a9ac',2)
    panel('#fef6df',x+13,487,34,24,5)
    rect(white,x+22,483,15,6)
    oval(navy,x+30,499,9);oval(jade,x+30,499,4)
    for(let i=0;i<lives;i++){
      const u=x+64+i*23
      path(i<s.tries?cream:'#213452',i<s.tries?'#ffcb5a':'#70859e',2,u,486,[u+8,498],[u,510],[u-8,498])
    }
    if(s.streak>1){
      const u=x-174
      panel('#081934ed',u,473,163,50,19,jade,2)
      text('连拍 ×'+s.streak,u+81,497,31,jade)
      line('#45beab',4,u+17,517,[u+17+129*max(0,1-(s.tick-s.lastGood)/beat),517])
    }
  }
  function draw(ctx){
    p=ctx
    p.save()
    p.lineJoin='round';p.lineCap='round'
    if(!vista&&typeof OffscreenCanvas!=='undefined'){
      const bitmap=new OffscreenCanvas(960,540),back=bitmap.getContext('2d')
      if(back){
        p=back;p.lineJoin='round';p.lineCap='round';landscape()
        p=ctx;vista=bitmap
      }
    }
    if(vista)p.drawImage(vista,0,0)
    else landscape()
    animateSky();subject()
    if(s.status==='playing')finder()
    response();instrument()
    p.restore()
  }
  return {step,draw,reset,snapshot}
}
