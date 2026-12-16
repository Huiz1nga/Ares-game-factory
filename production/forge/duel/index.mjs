// 跃铃双拍 · 一场交换星铃的双人舞。60 Hz 逻辑步，所有动画只由场景时间驱动。
export function createScene(config){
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
}
