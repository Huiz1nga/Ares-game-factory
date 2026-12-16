// 星潮乐章 · 所有时间判定只使用固定模拟步，音频与绘制均无权改变局面。
export function createScene(config) {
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
}
