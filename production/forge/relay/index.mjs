// 《双桨灯会》 · 60 Hz、960×540。每局两位搭档共用同一套控制。
export function createScene(config){
  const {engine,pattern,feel,world,difficulty,seed,target}=config||{}
  const kind=['sweep','switch','pulse'].indexOf(pattern)
  const hand=['snap','flow','weight'].indexOf(feel),rank=['easy','normal','hard'].indexOf(difficulty)
  if(engine!=='relay'||kind<0||hand<0||rank<0||!['ink','alpine','dusk','neon'].includes(world)||
    !Number.isInteger(seed)||seed<1||seed>9999||!Number.isInteger(target)||target<3||target>7)
    throw new TypeError('双桨灯会配置不完整')
  const gate=kind===0,pass=kind===1,row=kind===2,names=['阿栗','团团']
  const {abs,min,max,round,floor,sin,cos,PI}=Math,tau=2*PI
  const clamp=(x,l=0,r=1)=>min(r,max(l,x)),lerp=(a,b,t)=>a+(b-a)*t
  const travel=[7,12,19][hand],delay=[15,24,34][hand],gap=[9,15,23][hand],windup=[0,4,9][hand]
  const cols=gate?6:5,edge=cols-1
  function hash(n){
    let x=seed+Math.imul(n+91,0x9e3779b9)
    x=Math.imul(x^(x>>>16),0x7feb352d)
    x=Math.imul(x^(x>>>15),0x846ca68b)
    return ((x^(x>>>16))>>>0)/4294967296
  }
  const pos=(lane,i)=>({x:88+i*(784/edge),y:(lane?414:213)+
    (gate?[0,8,-6,7,-5,0]:[0,-4,7,-4,0])[i]*(lane?-1:1)})
  let s
  function report(event,message=''){
    s.event=event;s.message=message;s.serial++;s.age=0
  }
  function turn(){
    const t=s.turns++
    s.window=[.187,.157,.135][rank]
    s.center=.22+hash(301+t*7)*.56
    s.period=[125,108,97][rank]+floor(hash(304+t*7)*22)
    s.deadline=2*s.period+[65,45,30][rank]
    s.clock=0;s.pending=0
    s.reverse=!!s.active
  }
  function segment(){
    const n=s.score*43,previousActor=s.active
    const side=hash(2+n)<.5?1:-1
    const along=i=>side===1?i:edge-i
    const leader=Number(hash(n+3)<.5)
    s.direction=side;s.start=along(0);s.finish=along(edge);s.leader=leader
    s.active=leader;s.carrier=leader;s.handed=false;s.transfer=0;s.cross=-1
    s.previous=null;s.move=0;s.queued='';s.hold=0;s.repeat=0;s.stalled=false
    s.steps=0;s.cost=0;s.latched=[false,false];s.plates=[];s.gates=[];s.roads=[];s.fares=[]
    s.positions=[s.start,s.start]
    if(gate){
      const one=1+floor(hash(n+4)*2),two=3+floor(hash(n+5)*2)
      s.plates[leader]=along(one);s.plates[1-leader]=along(two)
      s.gates[leader]=along(3+floor(hash(n+6)*2))
      s.gates[1-leader]=along(1+floor(hash(n+7)*2))
      s.capacity=10+[10,7,4][rank]
    }else if(pass){
      s.positions[1-leader]=s.finish
      // 路费全部可见。步行、过桥、接应者返回灯亭都扣同一袋路钱。
      for(let id=0;id<2;id++){
        s.roads[id]=Array.from({length:edge},(_,i)=>1+floor(hash(n+9+id*4+i)*(id===leader?4:2)))
      }
      s.fares=[0,1+floor(hash(n+17)*4),1+floor(hash(n+18)*4),1+floor(hash(n+19)*4),0]
      const fare=(id,i,j)=>s.roads[id].slice(min(i,j),max(i,j)).reduce((a,b)=>a+b,0)
      const total=i=>fare(leader,s.start,i)+s.fares[i]+2*fare(1-leader,s.finish,i)
      const best=min(total(1),total(2),total(3))
      // 给最省路线留出试错余量。若三条路太接近，拉开一座较贵渡口的费用。
      const slack=[6,4,2][rank],end=[1,2,3].sort((i,j)=>total(j)-total(i))[0]
      s.fares[end]+=max(0,best+slack+1-total(end))
      s.capacity=best+slack
    }else{
      s.active=s.turns?previousActor:leader
      s.capacity=[9,7,6][rank]
      s.rest=true;s.streak=0;turn()
    }
    if(!row||!s.score)s.energy=s.capacity
    s.phase='play'
  }
  function reset(){
    s={status:'playing',score:0,phase:'play',tick:0,serial:0,held:0,event:'ready',age:200,message:'',
      rounds:[],wait:0,switches:0,bumps:0,reason:'',opens:0,passes:0,moves:0,walking:0,
      turns:0,streak:0,misses:0,strokes:0,perfect:0,rests:0,rest:false,clock:0,
      pending:0,lastStroke:null,beatAge:100,reverse:false,period:0,center:0,window:0,deadline:0}
    segment()
  }
  reset()
  const isOpen=id=>s.latched[id]||s.positions[1-id]===s.plates[1-id]
  const meet=()=>pass&&!s.handed&&s.positions[0]===s.positions[1]&&s.fares[s.positions[0]]>0
  const meter=(clock=s.clock)=>{
    if(!row)return 0
    const fraction=1-abs(clock%s.period/(s.period/2)-1)
    return s.reverse?1-fraction:fraction
  }
  const landing=()=>meter(s.clock+(s.pending||windup))
  function lose(reason,text){
    s.status='lost';s.phase='end';s.reason=reason;s.move=0;s.queued='';s.transfer=0
    report('lost',text)
  }
  function success(){
    s.score++
    s.rounds.push({score:s.score,cost:s.cost,left:s.energy,steps:s.steps,cross:s.cross,
      carrier:s.carrier,active:s.active,positions:s.positions.slice(),strokes:s.strokes,rests:s.rests,misses:s.misses})
    s.queued='';s.stalled=true
    if(s.score>=target){
      s.status='won';s.phase='end';report('won','两位搭档把灯送到了！')
    }else{
      s.phase='celebrate';s.wait=39
      report('lit',row?'双桨合拍，又亮起一盏灯':'两人接力，灯笼点亮了')
    }
  }
  function pay(amount){
    if(s.energy<amount){
      lose('fare','路钱不够了，记得给回程留钱')
      return false
    }
    s.energy-=amount;s.cost+=amount
    return true
  }
  function land(){
    if(gate&&s.positions.every(i=>i===s.finish)||pass&&s.handed&&s.positions[s.carrier]===s.finish){
      success();return
    }
    if(s.energy===0)lose(gate?'steps':'fare',gate?'脚力用完了，先让同伴踩住踏板':'路钱用完了，换座渡口试试')
  }
  function choose(id){
    if(s.active===id)return
    if(pass&&s.handed){report('stay','灯已交接，送回灯亭就好');return}
    s.active=id;s.switches++;s.stalled=true
    report('change')
  }
  function command(key){
    if(key==='u'||key==='d'){choose(+(key==='d'));return}
    if(key==='a'){
      if(meet()){
        const i=s.positions[0],price=s.fares[i]
        if(!pay(price))return
        s.carrier=1-s.leader;s.active=s.carrier;s.handed=true;s.passes++
        s.cross=i;s.transfer=24;s.stalled=true
        report('pass','灯交到'+names[s.carrier]+'手里，沿原路送回灯亭')
      }else if(pass&&s.handed)command(s.finish?'r':'l')
      else choose(1-s.active)
      return
    }
    const id=s.active,from=s.positions[id],to=from+(key==='l'?-1:1)
    if(to<0||to>=cols){s.stalled=true;return}
    if(gate&&s.gates[id]===to&&!isOpen(id)){
      s.bumps++;s.stalled=true;pay(1)
      report('closed','桥没开，换'+names[1-id]+'去踩踏板')
      land();return
    }
    const price=gate?1:s.roads[id][min(from,to)]
    if(!pay(price))return
    s.steps++;s.moves++;s.previous=from;s.positions[id]=to;s.move=travel
    if(gate&&to===s.gates[id]&&!s.latched[id]){
      s.latched[id]=true;s.opens++;report('crossed','过桥后门会保持开启')
    }else if(gate&&to===s.plates[id]&&!s.latched[1-id])report('plate','踩住了！换'+names[1-id]+'过桥')
    else if(meet())report('meet')
    else report('walk')
  }
  function walk(held,pressed){
    const axis=Number(!!(held&2))-Number(!!(held&1))
    if(!axis||s.repeat!==axis){s.hold=0;s.stalled=false}
    s.repeat=axis
    const heldTicks=s.hold++
    const direct=pressed&16?'a':pressed&4?'u':pressed&8?'d':pressed&3&&axis?axis<0?'l':'r':''
    const auto=axis&&!s.stalled&&heldTicks>=delay&&(heldTicks-delay)%gap===0?(axis<0?'l':'r'):''
    if(s.move>0||s.transfer>0){
      if(direct)s.queued=direct
      if(s.move)s.walking++
      if(s.move>0&&!--s.move)land()
      else if(s.transfer>0&&!--s.transfer)land()
      if(s.phase!=='play'||s.move||s.transfer)return
    }
    const cmd=direct||s.queued||auto
    s.queued=''
    if(cmd)command(cmd)
  }
  function stroke(late=false){
    const mark=meter(),delta=abs(mark-s.center)
    const ok=!late&&delta<=s.window,perfect=ok&&delta<=s.window*.44
    s.lastStroke={id:s.active,mark,center:s.center,grade:late?'late':perfect?'perfect':ok?'good':'miss'}
    s.beatAge=0;s.active=1-s.active;s.pending=0
    if(ok){
      s.streak++;s.strokes++
      if(perfect){
        s.perfect++
        report('perfect',s.energy===s.capacity?'正中金心，体力已满':'正中金心，补一点体力')
        s.energy=min(s.capacity,s.energy+1)
      }
      else{s.energy--;report('good','接住了，换'+names[s.active]+'划桨')}
    }else{
      s.streak=0;s.misses++;s.energy=max(0,s.energy-2)
      report(late?'late':'miss',late?'错过了，换搭档再来':'划空了，连划重算')
    }
    if(s.streak===2){
      success()
      if(s.status==='won'||s.energy>0)return
      s.wait=0
    }
    if(s.energy===0){lose('tired','体力用完了，划进金心或按 ↓ 休息');return}
    turn()
  }
  function paddle(pressed){
    if(s.pending){
      s.clock++
      if(!--s.pending)stroke(s.clock>=s.deadline)
      return
    }
    if(pressed&8){
      if(s.rest){
        s.rest=false;s.rests++;s.streak=0;s.active=1-s.active
        const gain=min(2,s.capacity-s.energy)
        s.energy+=gain
        report('rest',(gain?'换手休息，体力 +'+gain:'体力已满，换手休息')+'，连划重算')
        turn();return
      }
      report('used','每盏灯只能休息一次')
    }else if(pressed&(16|4|(s.active?2:1))){
      if(windup){s.pending=windup;report('swing')}
      else stroke()
      return
    }else if(pressed&3)report('other','轮到'+names[s.active]+'了')
    s.clock++
    if(s.clock>=s.deadline)stroke(true)
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!Number.isFinite(dt)||dt<=0)return
    const h=(input.left?1:0)|(input.right?2:0)|(input.up?4:0)|(input.down?8:0)|(input.action?16:0)
    const press=h&~s.held;s.held=h;s.tick++;s.age++;s.beatAge++
    if(s.wait){
      if(!--s.wait){segment();s.stalled=true;s.repeat=Number(!!(h&2))-Number(!!(h&1));report('ready')}
      return
    }
    if(row)paddle(press)
    else walk(h,press)
  }
  const role=()=>names[s.active]
  const action=()=>row?'划桨':meet()?'交灯':pass&&s.handed?'回亭':'换人'
  function hint(){
    if(s.status!=='playing'||s.wait)return s.message
    if(row){
      if(s.pending)return '正在落桨'
      if(s.message&&s.age<43)return s.message
      if(s.energy<=2&&s.rest)return '体力低，按 ↓ 休息或瞄准金心'
      return role()+'来划，白箭头进绿区就按，金心能回体'
    }
    if(s.message&&s.age<50)return s.message
    if(gate){
      if(s.latched.every(Boolean))return '桥都通了，让两人走到'+(s.finish?'右':'左')+'边灯亭'
      if(isOpen(1-s.active)&&!s.latched[1-s.active])return '保持踩住，换'+names[1-s.active]+'过桥'
      if(s.latched[s.active]||s.active===s.leader&&!s.latched[1-s.active])
        return '走到发光踏板，帮'+names[1-s.active]+'开桥'
      if(!isOpen(s.active)&&!s.latched[s.active])return '换'+names[1-s.active]+'踩亮踏板'
      return role()+(s.latched[1-s.active]?'过桥去灯亭':'先过桥，再帮同伴开路')
    }
    if(s.handed)return '把灯送回'+(s.finish?'右':'左')+'边的灯亭'
    if(meet())return '两人对齐，按交灯花 '+s.fares[s.positions[0]]+' 枚'
    return '两人走到同一渡口。数字是路费，留钱回亭'
  }
  function pose(id){
    if(row)return {x:id?615:345,y:298+sin(s.tick*.06)*4}
    const dest=pos(id,s.positions[id])
    if(id!==s.active||!s.move)return dest
    const src=pos(id,s.previous),p=1-s.move/travel
    const k=hand===2?p*p*(3-2*p):hand===1?(1-cos(p*PI))*.5:1-(1-p)**2
    return {x:lerp(src.x,dest.x,k),y:lerp(src.y,dest.y,k)-sin(PI*p)*[13,21,29][hand]}
  }
  function snapshot(){
    const states=names.map((name,id)=>({id,name,col:s.positions[id],active:s.active===id,...pose(id)}))
    return {engine,world,pattern,difficulty,feel,target,seed,status:s.status,score:s.score,hint:hint(),tick:s.tick,
      phase:s.phase,event:s.event,serial:s.serial,age:s.age,reason:s.reason,held:s.held,
      active:s.active,actors:states,action:action(),leader:s.leader,carrier:s.carrier,direction:s.direction,
      start:s.start,finish:s.finish,cols:row?0:cols,rows:2,move:s.move,queued:s.queued,
      travel,repeatDelay:delay,repeatGap:gap,energy:s.energy,capacity:s.capacity,cost:s.cost,steps:s.steps,
      moves:s.moves,walking:s.walking,switches:s.switches,bumps:s.bumps,opens:s.opens,wait:s.wait,
      platforms:row?[]:states.map(({id})=>Array.from({length:cols},(_,i)=>pos(id,i))),
      plates:s.plates.slice(),gates:s.gates.slice(),open:gate?[isOpen(0),isOpen(1)]:[],latched:s.latched.slice(),
      roads:s.roads.map(r=>r.slice()),fares:s.fares.slice(),canPass:meet(),handed:s.handed,transfer:s.transfer,
      passes:s.passes,cross:s.cross,clock:s.clock,deadline:s.deadline,period:s.period,center:s.center,
      window:s.window,meter:meter(),landing:landing(),pending:s.pending,reverse:s.reverse,windup,rest:s.rest,rests:s.rests,
      streak:s.streak,misses:s.misses,strokes:s.strokes,perfect:s.perfect,turns:s.turns,
      lastStroke:s.lastStroke&&{...s.lastStroke},history:s.rounds.map(r=>({...r,positions:r.positions.slice()}))}
  }
// 河谷、栈道与角色均按逻辑像素手绘。风景只取当前时钟，不修改玩法状态。
  const alpine=world==='alpine',ink=world==='ink',night=world==='neon'
  const palette={
    ink:['#69bfc5','#ffeabe','#538f94','#176670','#4c9d96','#24605a','#1f5459','#94be6a','#fff3bd'],
    alpine:['#429fe9','#fff4d0','#64b2d7','#275e95','#83b6d9','#3c719e','#285780','#f3ffff','#fff4b6'],
    dusk:['#9e6eae','#ffcf8d','#e4826d','#8d4566','#df8060','#a84952','#783648','#ffce6c','#fff09e'],
    neon:['#211750','#c348a3','#824aa5','#201344','#693596','#392267','#271a56','#5ae9e5','#ffbf7f']
  }[world]
  const [skyTop,skyLow,waterTop,waterLow,far,mid,near,leaf,sun]=palette
  const navy='#15293c',paper='#fff7db',honey='#ffc746',mint='#8cf7bc',red='#fc4f41'
  const hue=['#ff8939','#5ee2d3'],shade=['#bf3f2b','#11637c']
  let c,t
  const rnd=n=>hash(8000+n)
  function grad(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function paint(fill,stroke,width=2){
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function box(x,y,w,h,r,f,l,b){
    c.beginPath();c.roundRect(x,y,w,h,r);paint(f,l,b)
  }
  function oval(x,y,a,b,f,l,w,ang=0){
    c.beginPath();c.ellipse(x,y,a,b,ang,0,tau);paint(f,l,w)
  }
  function path(f,l,w,...p){
    c.beginPath();c.moveTo(p[0],p[1])
    for(let k=2;k<p.length;k+=2)c.lineTo(p[k],p[k+1])
    if(f)c.closePath()
    paint(f,l,w)
  }
  function curve(x,y,bx,by,ex,ey,color,width){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(bx,by,ex,ey);paint(null,color,width)
  }
  function local(x,y,k,theta,fn){
    c.save();c.translate(x,y);c.rotate(theta);c.scale(k,k);fn();c.restore()
  }
  function text(v,x,y,size,color=paper,width=500,stroke=null){
    c.font='900 '+size+'px "Microsoft YaHei UI","PingFang SC",sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    if(stroke){c.strokeStyle=stroke;c.lineWidth=5;c.strokeText(v,x,y,width)}
    c.fillStyle=color;c.fillText(v,x,y,width)
  }
  function spark(x,y,k,f){
    local(x,y,k,0,()=>path(f,null,0,0,-11,3,-3,10,0,3,3,0,11,-3,3,-10,0,-3,-3))
  }
  function halo(x,y,r,col){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col+'c0');g.addColorStop(1,col+'00')
    oval(x,y,r,r,g)
  }
  function pine(x,y,k){
    local(x,y,k,0,()=>{
      box(-2,-25,4,26,2,'#5c4a49')
      for(let j=0;j<3;j++){
        const a=20-4*j,b=-8-j*16
        path(j===2?'#2e7080':'#1c5362',null,0,-a,b,0,b-35,a,b,0,b-5)
        if(alpine)path('#f6ffff',null,0,-a*.86,b-5,0,b-35,a*.82,b-4,1,b-13,-5,b-9)
      }
    })
  }
  function roof(x,y,k){
    local(x,y,k,0,()=>{
      box(-16,-88,32,88,1,near)
      for(let j=0;j<3;j++){
        const h=-27-j*25,w=36-j*5
        for(let i=-1;i<=1;i++)box(i*9-2,h+2,4,13,1,sun)
        path(near,null,0,-w,h-8,-w*.72,h-5,-8,h-17,0,h-25,9,h-17,w*.72,h-5,w,h-8,w*.72,h,-w*.72,h)
        curve(-w,h-8,0,h+3,w,h-8,'#d4b576',2)
      }
      path(null,near,3,0,-122,0,-90)
    })
  }
  function palm(x,y,k){
    local(x,y,k,0,()=>{
      curve(0,0,4,-38,-8,-71,near,7)
      for(const side of [-1,1])for(let i=0;i<4;i++)local(-8,-70,1,side*(i*.43-.79),()=>{
        path(i%2?near:'#6c4454',null,0,0,0,side*24,-12,side*45,0,side*48,10,side*23,-1)
      })
    })
  }
  function scenery(){
    const horizon=row?245:292
    box(0,0,960,540,0,grad(0,horizon,skyTop,skyLow))
    const sx=night?315:alpine?665:ink?583:397,sy=night?102:ink?103:112
    halo(sx,sy,146,sun)
    oval(sx,sy,night?57:43,night?57:43,sun)
    if(night)for(let i=0;i<6;i++)box(sx-58,sy+5+i*8,116,2+i*.65,0,'#b04994')
    for(let j=0;j<11;j++){
      const x=(rnd(j)*1290+t*(2+j%4))%1290-165,y=68+rnd(j+59)*91
      if(night){spark(x,y,.48,'#fff2b7');continue}
      for(let r=0;r<4;r++)oval(x+29*r,y+sin(r*2)*5,21+r*5,4+rnd(j*5+r)*7,'#fff7dc54')
    }
    if(ink){
      for(let j=0;j<2;j++)for(let i=0;i<15;i++){
        const x=i*79-70+j*27,y=horizon+8,h=67+136*rnd(200+i+j*29)-j*44,w=39+rnd(i+140)*38
        c.beginPath();c.moveTo(x-w,y);c.bezierCurveTo(x-w*.5,y-h*.3,x-w*.64,y-h,x-6,y-h)
        c.bezierCurveTo(x+w*.68,y-h-11,x+w*.34,y-h*.19,x+w,y);paint(grad(y-h,h,j?mid:far,'#a9d4bc'))
        for(let r=0;r<5;r++)oval(x+8*r-22,y-h+4+sin(r)*6,9,5,j?'#327876':'#669b87')
      }
      for(let j=0;j<8;j++)oval(105*j+40,horizon-39-rnd(j+22)*31,125,9,'#ecffe45e')
      roof(793,horizon-9,1.5);roof(154,horizon-5,.8)
      for(let j=0;j<3;j++){
        const x=349+35*j+sin(t*.21)*16,y=89+sin(3*j+1)*13
        for(const k of [-1,1])curve(x,y,x+5*k,y-6,x+12*k,y-6+sin(t*2+j)*5,near,2)
      }
    }else if(alpine){
      for(let j=0;j<2;j++)for(let i=-1;i<8;i++){
        const x=i*161+70+j*32,y=horizon+8,h=88+123*rnd(250+i)-j*61,w=148
        path(j?mid:far,null,0,x-w,y,x,y-h,x+w,y)
        path(j?near:'#6697c4',null,0,x-25,y,x,y-h,x+w,y)
        path('#fffaf0',null,0,x-w*.49,y-h*.51,x,y-h,x+w*.46,y-h*.54,x+25,y-h*.69,x+7,y-h*.6,x-6,y-h*.76,x-32,y-h*.58,x-38,y-h*.66)
        path('#cee5f4',null,0,x,y-h,x+w*.46,y-h*.54,x+25,y-h*.69,x+7,y-h*.6)
      }
      for(let j=0;j<33;j++)pine(j*32,horizon-rnd(j+820)*12,.38+rnd(j+350)*1.05)
      for(const x of [301,734]){
        box(x-36,horizon-42,72,41,4,'#804738')
        box(x-16,horizon-34,32,23,3,honey)
        path('#ab4452',null,0,x-49,horizon-41,x,horizon-89,x+49,horizon-41)
        path(null,'#fffae8',10,x-49,horizon-41,x,horizon-89,x+49,horizon-41)
      }
    }else if(night){
      for(let j=0;j<2;j++)for(let i=-1;i<21;i++){
        const x=i*54+j*19,y=horizon-18-rnd(i+j*31+465)*(j?112:178)
        box(x,y,56,290-y,3,j?near:far)
        if(i%4===0)path(null,mid,6,x+10,y-37,x+10,y)
        box(x+6,y,5,43,1,i%2?'#fd8dca':'#84f7ff')
        for(let u=0;u<4;u++)for(let v=0;v<6;v++)if(rnd(i*36+u*6+v+900)>.43)
          box(x+14+u*10,y+10+v*16,6,7,1,v%2?'#ffe99f':'#73c6ff')
      }
      const x=716
      path(near,null,0,x-45,horizon,x-12,117,x-4,57,x+4,57,x+12,117,x+45,horizon)
      for(let j=0;j<2;j++)oval(x,115+13*j,42-j*8,9,near,j?'#fe77ce':'#90ffff',4)
      curve(-10,173,468,280,970,172,near,16);curve(-10,171,468,278,970,170,'#ff83cf',3)
    }else{
      for(let j=0;j<3;j++)for(let i=-1;i<4;i++){
        const x=i*395+j*137,y=horizon-129+j*39+rnd(78+i)*32
        c.beginPath();c.moveTo(x-356,horizon);c.quadraticCurveTo(x-133,y+53,x,y)
        c.quadraticCurveTo(x+110,y+73,x+423,horizon);paint(j===2?mid:j?'#d96a55':'#ea9a63')
        curve(x-300,horizon-7,x-128,y+53,x,y,'#ffe591',3)
      }
      for(const x of [146,740]){
        const y=horizon-97
        box(x,y,56,102,3,'#a04446')
        for(let i=0;i<3;i++)box(x+9+i*14,y+9,8,20,4,sun)
        oval(x+28,y,28,23,'#963d46')
        path(null,'#963d46',3,x+28,y-18,x+28,y-40)
        for(let i=0;i<4;i++)box(x+40+i*22,y+42+7*i,33,100,4,'#a84b44')
        palm(x-22,horizon,1.27);palm(x+124,horizon,.73)
      }
    }
    box(0,horizon,960,540-horizon,0,grad(horizon,540-horizon,waterTop,waterLow))
    for(let i=0;i<95;i++){
      const y=horizon+4+rnd(1200+i)*(537-horizon)
      box(rnd(1300+i)*960+13*sin(i+t),y,9+rnd(i+1410)*49,1.8,1,'#d6fffb47')
    }
    for(let i=0;i<19;i++)oval(sx+sin(i*99+t*.8)*23,horizon+6+9*i,8+rnd(i+777)*36,1.7,'#ffe09183')
    for(let i=0;i<18;i++){
      const x=(rnd(i+1900)*1100+t*8)%1100-70,y=(rnd(i+1970)*590+t*(alpine?19:5))%590-25
      oval(x,y,alpine?3:4,alpine?3:1.9,alpine?'#ffffffcb':'#ffdf87bf',null,0,t+i)
    }
  }
  function lantern(x,y,k,lit=true){
    local(x,y,k,sin(t*3+x)*.055,()=>{
      const dark='#883229'
      if(lit)halo(0,0,52,'#ffe067')
      path(null,dark,4,0,22,0,36)
      path(null,honey,4,-3,32,-4,43,4,43,3,32)
      oval(0,0,25,26,lit?'#ff7840':'#576577',dark,3)
      oval(0,0,16,25,lit?'#ffbd39':'#839296',dark,2)
      oval(0,0,9,24,lit?'#ffed83':'#8ea8ae')
      for(const y of [-27,21])box(-13,y,26,7,3,dark,honey,2)
      spark(0,-1,.87,lit?'#fffde2':navy)
    })
  }
  function friend(id,x,y,k,active,face,paddle=false){
    const fox=!id,sway=sin(t*3+id)*2,blink=sin(t*1.72+id*34)>.985
    const happy=s.wait||s.status==='won',tired=s.status==='lost'
    const hop=happy&&!tired?abs(sin(s.tick*.17+id)) *10:0
    local(x,y-hop,k,0,()=>{
      if(active)halo(0,-40,85,hue[id])
      if(fox){
        local(-face*17,-20,1,-face*(.48+sin(t*4)*.12),()=>{
          c.scale(face,1)
          c.beginPath();c.moveTo(9,4);c.bezierCurveTo(-34,21,-55,-3,-41,-43)
          c.bezierCurveTo(-38,-24,-11,-35,9,4);paint('#f76c20','#783440',3)
          path('#fff2d4',null,0,-42,-39,-30,-29,-23,-25,-33,-24,-29,-17,-41,-21,-46,-12)
        })
      }else oval(-face*25,-24,13,14,paper,'#2a6c79',3)
      for(const d of [-1,1]){
        const step=s.move&&active?sin(t*37)*d*5:0
        oval(14*d,-6+step,12,7,'#394463',navy,2)
      }
      oval(0,-28,29,24,grad(-50,47,hue[id],shade[id]),navy,3)
      oval(1,-25,19,16,fox?'#ffcd72':'#baffeb')
      for(const d of [-1,1])oval(26*d,-28+sway,9,13,fox?'#b6452c':'#3da7ad',navy,2,d*.35)
      local(0,sway+(paddle&&active?sin(t*8)*1.5:0),1,sin(t*2+id)*.045,()=>{
        const scarf=fox?'#a51d35':'#fa9e27'
        path(scarf,navy,2,-face*12,-45,-face*58,-49+sway,-face*52,-39,-face*57,-35+sway,-face*19,-30)
        box(-30,-51,60,15,7,scarf,navy,2)
        oval(12*face,-38,6,6,honey,'#84322c',2)
        if(fox){
          for(const d of [-1,1]){
            path('#ff8732','#773633',3,d*42,-62,d*38,-111,d*9,-90)
            path('#a43b46',null,0,d*35,-77,d*34,-99,d*18,-82)
          }
        }else{
          for(const d of [-1,1])local(18*d,-91,1,d*.24+.055*sin(t*4),()=>{
            oval(0,-11,13,27,'#fff5d6','#145875',3)
            oval(0,-11,6,18,'#ffcabf')
          })
        }
        const border=fox?'#863739':'#155976'
        oval(0,-69,43,33,grad(-106,68,fox?'#ffba40':'#7dfff1',fox?'#f86921':'#22a3ae'),border,3)
        if(fox){
          path('#fff3ce',null,0,-39,-71,-24,-67,-9,-62,0,-68,11,-62,26,-67,39,-71,30,-51,8,-39,-9,-39,-32,-50)
          oval(0,-55,31,15,'#fff3ce')
          path('#f07928',null,0,-10,-75,0,-63,11,-75)
        }else{
          oval(face*2,-66,36,26,'#fff6df')
          local(-24,-94,1,sin(t*3)*.12,()=>{
            for(let j=0;j<5;j++)oval(9*cos(tau*j/5),9*sin(tau*j/5),6,6,'#ffe07f','#c55d26',1)
            oval(0,0,5,5,'#ed7545')
          })
        }
        local(face*5,tired?4:0,1,0,()=>{
          for(const d of [-1,1]){
            oval(d*23,-57,7,3,'#f99479')
            if(blink||happy||tired)curve(d*15-5,-68,d*15,tired?-61:-77,d*15+5,-68,navy,3)
            else{
              oval(d*15,-69,5.8,8.3,navy)
              oval(d*15+1,-72,2.6,3,'white')
              oval(d*15-2,-65,1.5,1.5,'#96ccc9')
            }
          }
          oval(0,-59,4,2.9,fox?'#533040':'#cb6952')
          if(tired)curve(-5,-50,0,-57,5,-50,navy,2)
          else for(const d of [-1,1])curve(0,-57,2*d,-50,7*d,-55,navy,2)
        })
      })
    })
  }
  function island(x,y,id){
    local(x,y,1,0,()=>{
      oval(0,31,62,12,'#102f4844')
      path(grad(2,37,'#d08850','#82444a'),navy,3,-61,-1,-50,29,-28,33,-12,43,14,37,32,40,50,24,60,1)
      for(let j=0;j<5;j++)path(null,'#5e344468',3,-40+j*20,8,-35+j*20,21,-37+j*20,27)
      oval(0,3,63,18,night?'#365183':'#568a60',navy,3)
      oval(0,-3,63,17,grad(-20,35,leaf,alpine?'#b5e5ed':night?'#407ac6':'#78a55c'),navy,3)
      oval(0,-4,51,12,night?'#4d6192':'#fff0b6b8')
      for(const side of [-1,1]){
        for(let j=0;j<3;j++)oval(side*(49+j*4),3-j*4,4,8,j%2?leaf:'#388e73',null,0,side*j*.5)
        oval(side*51,3,4,4,id?paper:honey)
      }
    })
  }
  function jetty(x,y,k){
    local(x,y,k,0,()=>{
      box(-45,-75,90,79,6,'#a84639',navy,3)
      box(-30,-59,60,60,2,grad(-55,55,'#ed712e','#ffcf53'),navy,4)
      for(const d of [-1,1]){
        box(d*37-4,-74,8,76,2,'#f88d49',navy,2)
        box(d*40-8,-9,16,12,2,navy)
      }
      path(grad(-110,41,'#30748c','#193b56'),navy,3,-61,-81,-42,-83,0,-113,42,-83,61,-81,42,-68,-42,-68)
      path(null,honey,5,-61,-81,-40,-75,40,-75,61,-81)
      oval(0,-114,6,7,honey,navy,2)
      lantern(0,-44,.68,s.wait||s.status==='won')
    })
  }
  function coin(x,y,price,scale=1,highlight=false){
    local(x,y,scale,0,()=>{
      oval(0,3,21,21,'#af5027',navy,3)
      oval(0,0,21,21,highlight?mint:honey,navy,3)
      oval(0,-1,16.5,16.5,null,highlight?'#f1fff4':'#fff2b2',2)
      text(price,0,0,31,navy,30)
    })
  }
  function arrow(x,y,dir,col,scale=1){
    local(x,y,scale,0,()=>{
      c.scale(dir,1)
      path(col,navy,3,-18,-7,0,-7,0,-16,20,0,0,16,0,7,-18,7)
    })
  }
  function bridge(a,b){
    for(const n of [-9,7])curve(a.x,a.y+n,b.x-(b.x-a.x)/2,(a.y+b.y)/2+20+n,b.x,b.y+n,'#52353a',6)
    for(let i=0;i<=10;i++){
      const v=i/10
      local(lerp(a.x,b.x,v),lerp(a.y,b.y,v)+v*(1-v)*42,1,(b.y-a.y)/(b.x-a.x)+(.5-v)*.31,()=>{
        box(-8,-13,16,23,3,i%2?'#d58d4f':'#f6bb73','#63383b',2)
        box(-4,-8,8,3,1,'#ffe5ac')
      })
    }
  }
  function gateway(i){
    const a=pos(i,s.gates[i]),up=isOpen(i)
    local(a.x,a.y,1,0,()=>{
      if(!up)box(-34,-83,68,78,5,'#531f30ad',navy,3)
      for(const d of [-1,1]){
        box(d*41-7,-89,14,92,4,'#b8483c',navy,3)
        box(d*41-8,-79,16,9,2,honey)
        box(d*41-9,-12,18,16,2,navy)
      }
      box(-55,-99,110,15,6,up?mint:'#f96248',navy,3)
      if(up){
        if(s.positions[i]!==s.gates[i])arrow(0,-42,s.direction,mint,.94)
      }else{
        for(let j=0;j<4;j++)box(-32+j*19,-84,7,78,2,'#872e3a','#e45a38',2)
        c.beginPath();c.arc(0,-52,13,PI,tau);paint(null,paper,8)
        box(-23,-52,46,36,7,hue[1-i],navy,3)
        oval(0,-38,5,6,navy);box(-3,-38,6,14,2,navy)
      }
    })
  }
  function drawRoutes(){
    if(pass)for(let i=1;i<edge;i++){
      const a=pos(0,i),b=pos(1,i),active=meet()&&i===s.positions[0]
      const x=a.x
      for(const d of [-1,1])path(null,active?mint:'#473343',4,x+13*d,a.y,x+13*d,b.y-12)
      for(let j=1;j<10;j++)box(x-16,a.y+18*j,32,6,3,active?mint:'#f1bc7b','#473343',1.8)
    }
    for(let i=0;i<2;i++){
      for(let j=0;j<edge;j++)bridge(pos(i,j),pos(i,j+1))
      for(let j=0;j<=edge;j++){
        const {x,y}=pos(i,j)
        island(x,y,i)
        if(j===s.finish&&(gate||i!==s.leader))jetty(x,y-5,.9)
        if(gate&&j===s.plates[i]){
          const lit=s.positions[i]===j||s.latched[1-i]
          oval(x,y+1,44,14,lit?mint:honey,navy,3)
          oval(x,y-4,39,12,lit?mint:hue[i],navy,3)
          if(!lit){
            halo(x,y-28,46,honey)
            local(x,y-43+sin(t*4)*5,1,PI/2,()=>arrow(0,0,1,honey))
          }
        }
      }
      if(gate)gateway(i)
      if(pass)for(let j=0;j<edge;j++){
        const a=pos(i,j),b=pos(i,j+1)
        coin((a.x+b.x)/2,(a.y+b.y)/2+3,s.roads[i][j])
      }
    }
    for(const i of [1-s.active,s.active]){
      const a=pose(i),active=s.active===i,face=gate?s.direction:i===s.leader?s.direction:s.handed?s.direction:-s.direction
      if(active){
        oval(a.x,a.y,49,13,'#ffe88060',paper,4)
        oval(a.x,a.y,44,9,null,honey,2)
      }
      friend(i,a.x,a.y-3,.87,active,face)
      if(active){
        const yy=max(84,a.y-(i?pass?109:127:115)+3*sin(t*5)),xx=pass&&i?a.x+50:a.x
        if(!s.move)path(honey,navy,3,xx-15,yy-7,xx+15,yy-7,xx,yy+9)
      }
      if(pass&&s.carrier===i&&!s.transfer)lantern(a.x+face*37,a.y-33,.61)
    }
    if(pass){
      for(let i=1;i<edge;i++){
        const joint=meet()&&s.positions[0]===i,x=pos(0,i).x
        const y=264
        if(joint)halo(x,y,53,mint)
        box(x-49,y-25,98,50,18,joint?'#126259':'#2a364b',joint?mint:paper,3)
        text('↕',x-23,y-1,36,joint?mint:paper,35)
        coin(x+15,y-2,s.fares[i],.94,joint)
      }
      if(s.transfer){
        const v=1-s.transfer/24,a=pose(s.leader),b=pose(1-s.leader)
        lantern(lerp(a.x,b.x,v)+s.direction*(37+sin(v*PI)*48),lerp(a.y,b.y,v)-33,.61+sin(v*PI)*.32)
      }
    }
  }
  function skiff(){
    const rock=sin(t*2.3)*4
    for(let j=0;j<3;j++){
      const x=112+j*361,y=268+9*sin(t*2+j)
      oval(x,y+21,60,7,'#a4faff66')
      path('#bd4540',navy,3,x-37,y,x+37,y,x+26,y+15,x-26,y+15)
      lantern(x,y-27,.9,true)
    }
    for(let j=0;j<6;j++)curve(196-j*9,339+j*3,480,352+j*3,766+j*8,338+j*3,waterTop,4)
    local(480,294+rock,1,.013*sin(t*2),()=>{
      path(grad(-20,80,'#8d4e33','#4d2840'),navy,5,-286,-26,-224,-5,224,-5,286,-26,233,34,143,55,-143,55,-233,34)
      box(-247,-22,494,34,12,'#663337',navy,4)
      for(let j=-5;j<=5;j++)box(j*42-15,-16,34,16,3,'#aa6242')
      for(const side of [-1,1]){
        const x=side*242
        path(null,navy,9,x,-17,x,-125,side*207,-144)
        lantern(side*209,-103,.81)
      }
      curve(-242,-125,0,-86,242,-125,navy,3)
      for(let j=-4;j<=4;j++)path(j%2?honey:'#dc5141',navy,2,j*41-13,-109-j*j*.5,j*41+13,-109-j*j*.5,j*41,-86-j*j*.5)
      for(let i=0;i<2;i++){
        const side=i?1:-1,x=side*137,active=i===s.active
        if(active){
          oval(x,-10,81,17,honey,navy,3)
          path(honey,navy,4,x-15,-180,x+15,-180,x,-162)
        }
        friend(i,x,-4,1.23,active,-side,true)
      }
      path(grad(1,46,'#f48942','#a33833'),navy,5,-277,-20,-219,2,219,2,277,-20,217,31,145,54,-145,54,-217,31)
      path(null,honey,5,-258,-6,-208,15,208,15,258,-6)
      for(let i=-3;i<=3;i++)spark(i*42,31,.95,honey)
      for(let i=0;i<2;i++){
        const d=i?1:-1,x=d*136
        const swing=s.beatAge<30&&s.lastStroke?.id===i?sin(s.beatAge/30*PI):0
        local(x,-28,1,-d*(.91-.56*swing+.07*sin(t*3)),()=>{
          box(-6,-25,12,135,6,'#e79b4d',navy,3)
          box(-16,76,32,64,13,hue[i],navy,4)
          box(-10,87,20,8,4,paper)
        })
        if(swing>0)for(let j=0;j<7;j++)oval(x+d*(48+j*12),66-swing*sin(j)*25,7,3,'#deffff')
      }
      lantern(0,-23,1.3,true)
    })
    // 两次连续命中点亮一盏灯，刻度与判定共用同一浮点位置。
    const start=100,w=760,cx=start+w*s.center,r=s.window*w
    box(62,365,836,85,37,navy+'ee','#fff0ce',3)
    box(start,398,w,20,10,'#52617a')
    for(let i=0;i<25;i++)box(start+w*i/24-1,393,3,29,1,'#b6c5d988')
    box(cx-r,386,2*r,44,15,mint,'#1b8e78',3)
    box(cx-r*.44,386,2*r*.44,44,15,honey,'#ffefb0',3)
    spark(cx,407,1.6,'#fff5c9')
    if(s.lastStroke&&s.beatAge<27){
      const v=s.lastStroke
      text(({perfect:'金心',good:'好桨 −1',miss:'划空 −2',late:'错过 −2'})[v.grade],480,244-s.beatAge,33,paper,213,navy)
    }
    const mx=start+w*meter()
    halo(mx,406,36,hue[s.active])
    oval(mx,407,17,26,hue[s.active],navy,5)
    oval(mx,404,8,15,paper)
    const px=start+w*landing()
    path(null,paper,3,mx,379,px,379)
    path(paper,navy,3,px-15,365,px+15,365,px,387)
    box(112,438,736,5,2,'#405164')
    box(112,438,max(1,736*(1-s.clock/s.deadline)),5,2,s.clock>s.deadline*.72?red:paper)
  }
  function display(){
    const active=s.active
    box(16,14,215,57,22,navy+'f0',paper,2)
    oval(45,42,16,16,hue[active],paper,2)
    text(role()+(row?'划桨':active?' · 下路':' · 上路'),139,43,29,paper,150)
    box(754,14,190,57,22,navy+'f0',paper,2)
    if(pass)coin(787,40,1,.67)
    else{
      path(honey,null,0,790,22,771,45,785,45,778,64,804,37,791,37,798,22)
    }
    text((gate?'脚力 ':pass?'路钱 ':'体力 ')+s.energy,868,43,30,s.energy<=2?'#ffb29d':paper,134)
    const title=row?'连划 '+s.streak+' / 2':gate?(s.latched.every(Boolean)?'两桥已通':s.latched.some(Boolean)?'还差一座桥':'踩盘开桥'):(s.handed?'送灯回亭':'渡口交灯')
    box(360,14,240,54,23,navy+'e6')
    text(title,480,41,30,paper,208)
    const actionLabel=action()
    box(764,468,177,60,26,'#83442a',navy,3)
    box(764,462,177,60,26,honey,navy,3)
    text(actionLabel,852,493,34,navy,146)
    const middle=row?480:385
    if(row){
      box(19,462,177,60,26,s.rest?mint:'#8999a6',navy,3)
      text(s.rest?'↓ 休息 +2':'已休息',107,493,29,navy,148)
    }
    const note=s.wait?'接力成功，下一盏！':s.status==='won'?'灯会开场！':s.status==='lost'?s.message:
      row?(s.pending?'正在落桨':s.energy<=2&&s.rest?'体力低 · 可休息':'白箭进绿区 · 金心补体'):
      gate?(s.latched.every(Boolean)?'两人都到灯亭':
        s.positions[active]===s.plates[active]&&!s.latched[1-active]?'踩住了 · 换搭档过桥':
        isOpen(active)&&!s.latched[active]?(s.latched[1-active]?'过桥走到灯亭':'过桥后踩另一块彩盘'):'踩住彩盘 · 让搭档过桥'):
      s.handed?'沿路返回灯亭':meet()?'对齐了 · 交灯花 '+s.fares[s.positions[0]]+' 枚':'走到同一列 · 记得留回程路费'
    box(middle-(row?256:357),465,row?512:714,56,22,navy+'e5')
    text(note,middle,493,30,paper,row?483:555)
    if(!row&&s.status==='playing')for(const d of [-1,1])arrow(middle+d*308,493,d,d===(pass&&active!==s.leader&&!s.handed?-s.direction:s.direction)?honey:paper,1.15)
    if(s.wait||s.status==='won')for(let i=0;i<20;i++){
      const a=i*2.4,r=51+(39-s.wait)*3+rnd(i)*60
      spark(480+cos(a)*r*1.7,211+sin(a)*r,1+rnd(i),i%2?paper:honey)
    }
  }
  function draw(ctx){
    c=ctx;t=s.tick/60
    c.save()
    try{
      c.lineCap='round';c.lineJoin='round'
      scenery()
      if(row)skiff()
      else drawRoutes()
      display()
    }finally{c.restore()}
  }
  return {step,draw,snapshot,reset}
}
