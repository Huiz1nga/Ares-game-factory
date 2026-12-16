// 云集日 · 两艘信使气球共用三条空中航线。逻辑帧与绘制分离。
export function createScene(config){
  const {engine,world,feel,pattern,difficulty,seed,target}=config||{}
  const tier=['easy','normal','hard'].indexOf(difficulty),touch=['snap','flow','weight'].indexOf(feel)
  if(engine!=='dispatch'||!['alpine','dusk','ink','neon'].includes(world)||
     !['sweep','switch','pulse'].includes(pattern)||tier<0||touch<0||
     ![3,5,7].includes(target)||!Number.isInteger(seed)||seed<1||seed>9999)throw new TypeError('云集日配置有误')
  const rush=pattern==='sweep',craft=pattern==='switch',wind=pattern==='pulse'
  const {PI,min,max,round,abs,floor,ceil,cos,sin,sqrt}=Math,tau=PI*2
  const mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t)
  const moveTicks=[4,8,13][touch],delay=[16,24,31][touch],repeat=[9,13,18][touch]
  const trip=[41,56,72][touch],back=[28,36,48][touch],jump=[50,67,80][touch]
  const spacing=[322,307,303][tier],lead=[475,389,354][tier],maxLives=craft?0:[3,2,2][tier]
  const period=[320,265,225][tier],seconds=craft?ceil(9+target*[13,11,9][tier]):0
  const names=craft?['果园','纸坊','装箱']:['西港','云桥','东港']
  const centers=[157,480,803],top=[224,206,224]
  const atHome=id=>({x:418+124*id,y:397})
  const atLine=(i,id)=>({x:centers[i]+(id?48:-48),y:top[i]+121})
  function rand(i){
    let n=seed^Math.imul(0x9e3779b9,i+33)
    n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b)
    return ((n^(n>>>16))>>>0)/4294967296
  }
  const order=[0,1,2].sort((a,b)=>rand(a+2)-rand(b+2))
  const kind=floor(rand(18)*2)
  const cargo=n=>n===0?[1,1]:((n+floor(rand(360+floor((n-1)/2))*2))%2?[1,2]:[2,1])
  const windTime=n=>period+floor(rand(70+n)*43)+(n===0?80:0)
  const windNeed=n=>1+(n+kind)%2
  function newMail(lane,n){
    const rank=(order.indexOf(lane)+2*n)%3,i=3*n+rank
    const release=n?null:0
    const due=lead+rank*spacing+floor(rand(120+i)*38)
    const load=rank===0?2:1
    const cost=load===2?202+floor(rand(230+i)*39):[160,190,211][floor(rand(250+i)*3)]+tier*5
    return {id:lane,n,due,release,work:0,cost,load}
  }
  function windowAt(n,due){
    return {id:order[n%3],n,due,need:windNeed(n)}
  }
  let s
  function reset(){
    const opening=windTime(0)
    s={status:'playing',tick:0,score:0,held:0,key:0,hold:0,selected:1,from:1,move:0,commands:[],
      crew:[0,1].map(id=>({id,line:-1,eta:0,total:0,...atHome(id),origin:atHome(id),destination:atHome(id)})),
      lanes:[0,1,2].map(id=>rush?newMail(id,0):{id,work:0,cost:craft?[106,111,129][id]+tier*5+floor(rand(450+id)*16):0}),
      stock:[0,0],harvest:[0,0],used:[0,0],lives:maxLives,misses:0,
      window:windowAt(0,opening),upcoming:windowAt(1,opening+windTime(1)),since:0,
      dispatches:0,recalls:0,transfers:0,assistTicks:0,parallelTicks:0,
      event:'ready',message:'',eventLine:null,last:-200,serial:0,flash:[],history:[],closed:[]}
  }
  reset()
  const ready=p=>p.line<0&&p.eta===0
  const docked=(id)=>s.crew.filter(p=>p.line===id&&p.eta===0).length
  const assigned=(id)=>s.crew.filter(p=>p.line===id).length
  const available=id=>!rush||(s.lanes[id].release!==null&&s.lanes[id].release<=s.tick)
  const enough=()=>cargo(s.score).every((count,i)=>s.stock[i]>=count)
  // 单艇逐件装、交完留岗。料齐时两艇共同接单，按本单件数并行快装、一起返港。
  // 合装可按上撤回一艇，已做进度不丢。双果单用单艇冷箱，拥堵或缺料时可直接调走。
  const batch=n=>{const [fruit,paper]=cargo(n);return fruit+paper}
  const slots=n=>cargo(n)[0]===2?1:2
  const doubleBooked=()=>craft&&s.status==='playing'&&assigned(2)===2
  const express=()=>doubleBooked()&&slots(s.score)===2&&enough()
  const crowdedBox=()=>doubleBooked()&&slots(s.score)===1
  const clock=()=>craft?max(0,seconds-s.tick/60):null
  const duration=kind=>kind==='recall'?back:kind==='transfer'?jump:trip
  function feedback(event,message,eventLine=null){
    s.eventLine=eventLine;s.event=event;s.message=message;s.last=s.tick;s.serial++
  }
  function spark(id,good,amount){
    s.flash.push({id,good,amount,tick:s.tick})
  }
  function mark(id,kind,total){
    s.history.push({line:id,tick:s.tick,kind,total,score:s.score})
  }
  function send(p,id,mode){
    p.origin={x:p.x,y:p.y}
    p.destination=id<0?atHome(p.id):atLine(id,p.id)
    p.line=id
    p.total=p.eta=duration(mode)
  }
  function shiftLine(key){
    const dest=(s.selected+key+3)%3
    s.move=moveTicks;s.from=s.selected;s.selected=dest
  }
  // 优先借出多余的一艘，合成线优先调库存富余的工位。
  function donor(dest){
    if(express())return null
    const surplus=id=>{
      if(assigned(id)>1)return 20
      if(craft)return id===2?(enough()?-5:0):s.stock[id]-cargo(s.score)[id]
      if(wind)return id===s.window.id?-4:id===s.upcoming.id?-2:1
      return (s.lanes[id].due-s.tick)/60
    }
    return s.crew.filter(p=>p.line>=0&&p.line!==dest)
      .sort((a,b)=>surplus(b.line)-surplus(a.line)||b.eta-a.eta||b.id-a.id)[0]
  }
  function issue(cmd,id){
    if(cmd==='recall'){
      const p=s.crew.filter(p=>p.line===id).sort((a,b)=>b.eta-a.eta||b.id-a.id)[0]
      if(!p){feedback('empty',names[id]+'没有可召回的艇',id);return}
      send(p,-1,'recall');s.recalls++
      feedback('recall',names[id]+'撤回一艇，返港后可再派')
      return
    }
    if(!available(id)){feedback('closed',names[id]+'正在补单，先去别处',id);return}
    if(express()){
      feedback('busy','两艇已接单，选装箱按 ↑ 可撤一艇',id);return
    }
    if(cmd==='transfer'){
      const p=donor(id)
      if(!p){feedback('empty',s.crew.some(ready)?'还有闲艇，确认派艇':assigned(id)?'别线没有艇，按上可召回':'正在返港，请稍等',id);return}
      const old=p.line
      send(p,id,'transfer');s.transfers++
      feedback('transfer',names[old]+' → '+names[id]+'　改派中')
      return
    }
    const p=s.crew.find(ready)
    if(!p){
      feedback('busy',s.crew.some(p=>p.line<0)?'正在返港，请稍等':donor(id)?'闲艇已派完，按下从别线调来':'两艇都在本岛，按上可召回',id)
      return
    }
    const more=assigned(id)>0
    send(p,id,'send');s.dispatches++
    feedback('dispatch',names[id]+(more?'增援出发':'信使出发'))
  }
  function controls(input){
    const held=(input.left?1:0)|(input.right?2:0)|(input.up?4:0)|(input.down?8:0)|(input.action?16:0)
    const tap=held&~s.held;s.held=held
    const dir=Number(!!input.right)-Number(!!input.left)
    s.hold=dir&&dir===s.key?s.hold+1:0;s.key=dir
    if(s.move>0)s.move--
    if(dir&&(tap&3||s.hold>=delay&&(s.hold-delay)%repeat===0))shiftLine(dir)
    const cmd=tap&4?'recall':tap&8?'transfer':tap&16?'send':''
    // 按下时锁定目的岛和到期帧。新切岛只启动新动画，不延长已确认指令的等待。
    // 同一帧到期的指令每帧发一条，按执行时的闲艇与工位状态判定。
    if(cmd)s.commands.push({cmd,id:s.selected,at:s.tick+s.move})
    if(s.commands.length&&s.commands[0].at<=s.tick){
      const job=s.commands.shift()
      issue(job.cmd,job.id)
    }
  }
  function travel(p){
    if(!p.eta)return
    const t=1-(--p.eta)/p.total
    const f=touch===0?1-(1-t)**2:touch===1?smooth(t):t*t*(2-t)
    p.x=mix(p.origin.x,p.destination.x,f)
    p.y=mix(p.origin.y,p.destination.y,f)-sin(t*PI)*(p.line===-1?12:25)
  }
  function deliver(id,kind,total){
    s.score++
    mark(id,kind,total);spark(id,true,'+1')
    feedback('delivered',craft&&total===2&&s.score<target?'快装送达，两艇返港后重新派遣':
      names[id]+(craft?'礼盒已送达':wind?'顺风起航':'急件送达'))
    if(s.score>=target)s.status='won'
  }
  function missed(id,reason){
    s.lives--;s.misses++
    mark(id,reason,docked(id));spark(id,false,'−1')
    const text={late:'急件超时',short:'艇没到齐',over:'挤满了，艇太多'}
    feedback('miss',names[id]+text[reason]+'，少一颗心')
    if(!s.lives)s.status='lost'
  }
  function mail(l,n){
    if(!available(l.id))return
    // 单艇泊位发生拥堵时保留已做进度，调走多余信使即可续工。
    if(n===l.load)l.work+=n===2?1.82:n
    if(l.work<l.cost&&l.due>s.tick)return
    if(l.work>=l.cost)deliver(l.id,'mail',n)
    else missed(l.id,'late')
    for(const p of s.crew)if(p.line===l.id)send(p,-1,'recall')
    s.lanes[l.id]=newMail(l.id,l.n+1)
    // 三岛都结清后开放下一轮，不让提前完工的人原地等到原时限。
    if(s.lanes.every(x=>x.n===l.n+1)){
      for(const x of s.lanes){x.release=s.tick+58;x.due+=x.release}
    }
  }
  function craftGoods(l,n){
    const id=l.id
    if(!n||(id===2?!enough():s.stock[id]===3))return
    if(id===2&&(crowdedBox()||n===1&&express()))return
    l.work+=n===1?1:id===2?batch(s.score):1.65
    if(l.work<l.cost)return
    l.work=0
    if(id<2){
      s.stock[id]++;s.harvest[id]++
      spark(id,true,'+1')
      feedback('made',names[id]+(id?'制好一张纸':'收好一份果'))
    }else{
      const bill=cargo(s.score)
      for(let j=0;j<2;j++){s.stock[j]-=bill[j];s.used[j]+=bill[j]}
      deliver(id,'gift',n)
      if(n===2&&s.status==='playing')for(const p of s.crew)send(p,-1,'recall')
    }
  }
  function sail(){
    if(s.tick<s.window.due)return
    const {id,n,need}=s.window,count=docked(id)
    if(count===need)deliver(id,'wind',count)
    else missed(id,count>need?'over':'short')
    s.closed.push({id,need,count,tick:s.tick})
    s.since=s.tick;s.window=s.upcoming;s.upcoming=windowAt(n+2,s.window.due+windTime(n+2))
  }
  function step(dt,input={}){
    if(s.status!=='playing'||!(dt>0)||!Number.isFinite(dt))return
    s.tick++
    controls(input)
    for(const p of s.crew)travel(p)
    const counts=[0,1,2].map(docked)
    if(counts.filter(Boolean).length>1)s.parallelTicks++
    if(counts.includes(2))s.assistTicks++
    if(wind)sail()
    else for(const l of s.lanes){
      if(s.status!=='playing')break
      if(craft)craftGoods(l,counts[l.id])
      else mail(l,counts[l.id])
    }
    if(craft&&s.status==='playing'&&s.tick>=seconds*60){
      s.status='lost';feedback('timeout','市集打烊了')
    }
    s.flash=s.flash.filter(v=>s.tick-v.tick<=53)
  }
  function brief(id){
    const l=s.lanes[id],n=docked(id),assignedHere=assigned(id)
    const w=wind?(id===s.window.id?s.window:id===s.upcoming.id?s.upcoming:null):null
    const due=rush?(l.release===null?null:l.due):w?.due??null
    const waiting=rush&&!available(id)
    const full=craft&&id<2&&s.stock[id]===3
    const blocked=craft&&id===2&&!enough()
    const pair=id===2&&express()
    const stage=wind?(w===s.window?'now':w?'next':'later'):waiting?'reload':rush&&n>l.load?'crowded':
      full?'full':id===2&&crowdedBox()?'crowded':blocked?'needs':pair&&n<2?'rally':n?'work':'idle'
    return {id,name:names[id],stage,assigned:assignedHere,workers:n,incoming:assignedHere-n,
      ready:available(id),reload:l.release===null?null:waiting?(l.release-s.tick)/60:0,due,remaining:due==null?null:(due-s.tick)/60,
      work:l.work,cost:l.cost,workSeconds:wind?null:(l.cost-l.work)/(60*(rush&&l.load===2?1.82:pair?batch(s.score):craft&&id<2&&n===2?1.65:1)),
      progress:wind?(stage==='now'?(s.tick-s.since)/(s.window.due-s.since):0):l.work/l.cost,
      need:craft?(id===2?null:cargo(s.score)[id]):wind?w?.need??null:l.load,
      stock:craft&&id<2?s.stock[id]:null}
  }
  function hint(){
    if(s.status==='won')return '三岛收工，任务达成'
    if(s.status==='lost')return craft?'打烊了，重开再试':'错过太多班，重开再试'
    if(rush&&s.lanes.every(l=>!available(l.id)))return '本轮收单，下一轮即将开港'
    if(s.tick-s.last<=52&&(s.event==='miss'||s.eventLine===s.selected))return s.message
    if(wind)return names[s.window.id]+'开窗时要正好'+s.window.need+'艇'
    if(craft){
      if(crowdedBox())return '鲜果冷箱只容一艇，请调走一艇'
      if(express())return docked(2)===2?'双艇快装，交完一起返港':'两艇到齐后开始快装'
      if(s.crew.every(p=>p.line<0&&p.eta))return '返港后按确认重新派艇'
      if(enough())return assigned(2)?docked(2)?'单艇留岗，可提前补原料':'信使正赶去装箱':'料齐了，调艇去装箱'
      if(!s.dispatches)return '先派到果园和纸坊'
      const q=cargo(s.score)
      return '本单要'+q[0]+'果、'+q[1]+'纸，齐了装箱'
    }
    const jam=s.lanes.find(l=>available(l.id)&&assigned(l.id)>l.load)
    if(jam)return names[jam.id]+'只停一艇，请调走一艇'
    const lift=s.lanes.find(l=>l.load===2&&available(l.id)&&assigned(l.id)<2)
    if(lift)return names[lift.id]+'重件要两艇合抬'
    if(!s.crew.some(ready)&&s.crew.every(p=>p.line<0))return '信使返港，靠岸后再派艇'
    if(s.lanes.every(l=>!available(l.id)||assigned(l.id)===l.load))return '人手已到位，等候交件'
    return '轻件分头送，越早到越好'
  }
  function guide(){
    if(s.status!=='playing'||rush&&s.lanes.every(l=>!available(l.id)))return hint()
    const id=s.selected,p=donor(id),free=s.crew.some(ready)
    if(s.commands.length){
      const job=s.commands[0],label={send:'派艇',transfer:'改派',recall:'召回'}
      return names[job.id]+' · 等待'+label[job.cmd]+(s.commands.length>1?'　排队 '+s.commands.length+' 条':'')
    }
    if(crowdedBox())return id===2?'冷箱拥堵　按 ↑ 撤一艇或选原料岛改派':'按 ↓ 调一艇到'+names[id]+'，腾出冷箱'
    if(express())return id===2?'双艇快装后返港　按 ↑ 可撤一艇改单装':'双艇已接单　选装箱按 ↑ 可撤一艇'
    if(s.tick-s.last<60&&(s.event==='miss'||s.eventLine===id))return s.message
    if(s.tick-s.last<35&&s.event==='delivered')return s.message
    if(!s.dispatches)return craft?'左右选岛　确认派艇　果园、纸坊各一艇':'左右选岛　确认派艇'
    if(craft&&enough()&&!assigned(2)&&(free||p)){
      if(id!==2)return '原料齐了　选装箱'+(free?'按确认派艇':'按 ↓ 调艇')
      return free?'确认派一艇去装箱':'↓ 从'+names[p.line]+'调一艇装箱'
    }
    if(craft&&id===2&&slots(s.score)===1&&assigned(id)===1)return '冷箱已派齐　另一艇可备料'
    if(craft&&id===2&&enough()&&assigned(id)===1&&(free||p))
      return free?'确认加派快装　或让单艇留岗':'↓ 借'+names[p.line]+'一艇快装　或让它备料'
    if(craft&&id===2&&!enough()&&assigned(id)===2)return '还缺原料　选果园或纸坊按 ↓ 调艇'
    if(wind&&s.window.id===id&&assigned(id)>s.window.need)return '本岛艇太多，按 ↑ 召回一艘'
    if(rush&&!available(id))return '本岛已收单，左右选别岛'
    if(rush&&assigned(id)>s.lanes[id].load)return '单艇港拥堵　↑ 召回或选别岛按 ↓'
    if(rush&&free&&assigned(id)===1&&s.lanes[id].load===1)return s.lanes.some(l=>available(l.id)&&assigned(l.id)<l.load)?'本岛单艇已够，左右选别岛派艇':'已派齐，等候交件'
    if(free)return assigned(id)?'确认增援　↑ 召回本岛艇':p?'确认派闲艇　↓ 从'+names[p.line]+'调来一艇':'确认派闲艇'
    if(s.crew.some(p=>p.line<0))return '信使返港中，稍后确认再派'
    if(p)return '↓ 从'+names[p.line]+'调来一艇'+(assigned(id)?'　↑ 召回本岛艇':'')
    return '↑ 召回一艇　或左右选别岛按 ↓ 改派'
  }
  function snapshot(){
    const {status,score,tick,selected,held,move,commands,misses,lives,dispatches,recalls,transfers,assistTicks,parallelTicks,serial,event,message}=s
    const w=p=>({id:p.id,need:p.need,due:p.due,remaining:(p.due-tick)/60})
    return {status,score,target,hint:hint(),engine,pattern,world,seed,difficulty,feel,
      time:tick/60,tick,selected,move,held,pending:commands[0]?.cmd||'',commands:commands.map(c=>({...c})),travel:moveTicks,repeatDelay:delay,repeatGap:repeat,
      flight:trip,transferFlight:jump,returnFlight:back,available:s.crew.filter(ready).length,
      transferFrom:donor(selected)?.line??null,control:guide(),remaining:clock(),seconds,lives,maxLives,misses,
      dispatches,recalls,transfers,assistTicks,parallelTicks,serial,event,message,age:(tick-s.last)/60,
      lanes:[0,1,2].map(brief),crew:s.crew.map(({id,line,eta,x,y})=>({id,line,eta,x,y,mode:line<0?(eta?'return':'idle'):eta?'flight':'docked'})),
      stock:s.stock.slice(),capacity:3,harvest:s.harvest.slice(),used:s.used.slice(),
      order:craft?cargo(score):null,nextOrder:craft&&score+1<target?cargo(score+1):null,
      express:express(),expressRate:craft&&score<target&&slots(score)===2?batch(score):null,
      packSlots:craft&&score<target?slots(score):null,nextSlots:craft&&score+1<target?slots(score+1):null,
      window:wind?w(s.window):null,upcoming:wind?w(s.upcoming):null,closed:s.closed.map(x=>({...x})),
      history:s.history.map(x=>({...x}))}
  }



  // 云海、灯塔和屋顶均由本组件绘制。所有装饰仅看帧号，绘制不改变调度状态。
  const ice=world==='alpine',city=world==='neon',sand=world==='dusk',east=world==='ink'
  const navy='#172c46',milk='#fff8dc',honey='#ffd668',mint='#89f5ca'
  const palette={
    alpine:['#378bd6','#a5e7f2','#d9f5ee','#69aec9','#385f91','#f2fcff','#e94236','#55aeb3'],
    dusk:['#e57262','#ffbb72','#ffe6ac','#e2a175','#965572','#ffe3a2','#129794','#bf6655'],
    neon:['#141833','#513777','#db6d92','#4b5485','#263154','#8ef4fc','#ff529a','#5c60ba'],
    ink:['#97c1bf','#ede6c7','#f8efda','#92bcb6','#315467','#e8e9c9','#c9453b','#4b8684']
  }[world]
  let g,t
  const local=(x,y,k,fn,angle=0)=>{
    g.save();g.translate(x,y);g.rotate(angle);g.scale(k,k);fn();g.restore()
  }
  function fill(color,stroke,width=2){
    if(color){g.fillStyle=color;g.fill()}
    if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
  }
  function linear(x1,y1,x2,y2,...colors){
    const grad=g.createLinearGradient(x1,y1,x2,y2)
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
    return grad
  }
  function haze(x,y,r,a,b){
    const q=g.createRadialGradient(x,y,0,x,y,r)
    q.addColorStop(0,a);q.addColorStop(1,b)
    return q
  }
  function oval(x,y,rx,ry,c,b,w=2,a=0){
    g.beginPath();g.ellipse(x,y,rx,ry,a,0,tau);fill(c,b,w)
  }
  function box(x,y,w,h,r,c,b,l=2){
    g.beginPath();g.roundRect(x,y,w,h,r);fill(c,b,l)
  }
  function path(pts,c,b,w=2){
    g.beginPath();g.moveTo(pts[0],pts[1])
    for(let j=2;j<pts.length;j+=2)g.lineTo(pts[j],pts[j+1])
    if(c)g.closePath()
    fill(c,b,w)
  }
  function line(pts,c,w=2){path(pts,null,c,w)}
  function arc(x,y,midX,midY,toX,toY,c,w){
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(midX,midY,toX,toY);fill(null,c,w)
  }
  function text(value,x,y,size,color,width=280){
    g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
    g.font='900 '+size+'px "Microsoft YaHei UI","Microsoft YaHei","PingFang SC",sans-serif'
    g.fillText(value,x,y,width)
  }
  function star(x,y,r,color){
    path([x,y-r,x+r*.25,y-r*.24,x+r*.85,y,x+r*.25,y+r*.25,x,y+r,x-r*.25,y+r*.25,x-r*.85,y,x-r*.25,y-r*.24],color)
  }
  function cloud(x,y,k,c){
    local(x,y,k,()=>{
      g.beginPath()
      g.moveTo(-114,4)
      g.bezierCurveTo(-103,-20,-79,-15,-72,-16)
      g.bezierCurveTo(-69,-42,-40,-46,-22,-34)
      g.bezierCurveTo(1,-88,56,-63,60,-29)
      g.bezierCurveTo(86,-37,105,-21,102,-8)
      g.bezierCurveTo(126,-12,142,-4,149,5)
      g.bezierCurveTo(144,18,-94,26,-114,4);fill(c)
    })
  }
  function peak(x,y,w,h,front){
    const base=front?'#537da5':'#7fabcc',lit=front?'#95c1d1':'#b2daeb'
    path([x-w,y+h,x-w*.4,y+h*.37,x,y,x+w*.41,y+h*.47,x+w,y+h],base)
    path([x-w,y+h,x-w*.4,y+h*.37,x,y,x-w*.1,y+h*.43,x-w*.24,y+h*.69,x-w*.19,y+h*.66,x-w*.54,y+h],lit)
    path([x-w*.59,y+h*.57,x-w*.4,y+h*.37,x,y,x+w*.54,y+h*.59,x+w*.28,y+h*.42,x+w*.22,y+h*.55,x+w*.12,y+h*.39,x+w*.05,y+h*.44,x-w*.08,y+h*.29,x-w*.32,y+h*.56,x-w*.29,y+h*.4],front?'#f7ffff':'#d8f1fa')
    path([x,y,x+w*.54,y+h*.59,x+w*.28,y+h*.42,x+w*.22,y+h*.55,x+w*.12,y+h*.39,x+w*.05,y+h*.44,x-w*.08,y+h*.29],front?'#c1ddeb':'#cae3ef')
  }
  function tree(x,y,k){
    local(x,y,k,()=>{
      if(ice){
        box(-2,-29,5,32,2,'#604355')
        for(let i=0;i<3;i++){
          const w=17-i*3,h=-i*13
          path([-w,h,0,h-31,w,h,0,h-4],['#1c555f','#267476','#38978d'][i])
          path([-w*.77,h-6,0,h-31,w*.77,h-6,w*.28,h-12,0,h-9,-w*.27,h-14],'#e2f9ff')
        }
      }else if(sand){
        arc(0,2,-9,-27,4,-49,'#83454c',6)
        for(let i=0;i<6;i++){
          const d=i%2?1:-1,w=30-floor(i/2)*5,h=-40-floor(i/2)*12
          g.beginPath();g.moveTo(4,-47);g.quadraticCurveTo(4+w*d*.76,h-20,d*w,h)
          g.quadraticCurveTo(d*w*.6,h-7,4,-45);fill(i%3?'#157b77':'#194e5e')
        }
      }else if(east){
        line([0,3,-9,-19,-4,-38,-13,-54],'#334953',5)
        line([-6,-16,10,-24,24,-24],'#334953',3)
        for(let i=0;i<3;i++){
          const x=[13,-14,-10][i],y=-27-i*14
          oval(x,y,20-i*2,6,'#244d55')
          oval(x-6,y-4,13,5,'#467968')
          oval(x+7,y-7,9,4,'#608761')
        }
      }else{
        box(-3,-48,6,48,1,navy)
        box(-5,-51,10,31,4,'#6cfbfc')
        box(-2,-47,4,19,2,milk)
        oval(0,-35,23,33,haze(0,-35,28,'#57edff88','#5dfdff00'))
      }
    })
  }
  function roof(x,y,w,h,color,trim){
    g.beginPath();g.moveTo(x-w,y)
    g.quadraticCurveTo(x-w*.58,y+4,x,y-h)
    g.quadraticCurveTo(x+w*.58,y+4,x+w,y)
    g.lineTo(x+w*.84,y+6);g.lineTo(x-w*.84,y+6);g.closePath();fill(color)
    arc(x-w,y,x,y+8,x+w,y,trim,2)
  }
  function skyline(){
    const [a,b,c,d,e]=palette
    box(0,0,960,540,0,linear(0,0,0,540,a,b,c,d))
    const sunX=city?660:sand?335:east?621:303,sunY=city?113:sand?125:east?98:112
    const sun=city?'#ffc8a2':east?'#ed7054':sand?'#fff3ba':'#ffffec'
    oval(sunX,sunY,171,171,haze(sunX,sunY,171,city?'#ff72883c':east?'#ffe9bf62':'#fff2bb94','#ffffff00'))
    oval(sunX,sunY,city?62:sand?59:41,city?62:sand?59:41,sun)
    if(city){
      for(let i=0;i<48;i++)oval(rand(713+i)*960,rand(821+i)*115,1.2,1.2,'#fffdee92')
      for(let i=0;i<7;i++)box(sunX-66,sunY+i*9,132,i*.8+1,0,'#955388')
      for(let row=0;row<3;row++){
        const width=28+row*14
        for(let i=0;i<960/width+1;i++){
          const x=i*width-row*8,y=78+row*65+rand(582+i+row*70)*113
          const paint=['#714477','#4a426e','#28395e'][row]
          box(x,y,width-2,395-y,1,paint)
          box(x+4,y-11,width*.6,13,0,paint)
          if(i%3===0)line([x+7,y,x+7,y-28],'#624573',2)
          box(x+3,y+5,3,49,1,i%2?'#64ccdd':'#ed80af')
          for(let j=0;j<10;j++)if(rand(i*41+j*8)>.33)box(x+10,y+7+j*10,width*.36,3,1,j%2?'#ffb57b9e':'#84e1ef96')
        }
      }
      for(const x of [36,331,916]){
        const y=x===331?70:105
        line([x,y-32,x,y+70],'#342b56',6)
        box(x-13,y,26,270,5,'#2d2a57')
        for(let i=0;i<3;i++)oval(x,y+28+i*17,26-i*4,6,'#372957',i===1?'#5efffb':'#fc6db2',3)
        star(x,y-31,6,'#efb275')
      }
      line([0,355,960,301],'#213056',13)
      line([0,355,960,301],'#52e1ee',2)
      for(let i=0;i<5;i++){
        const x=1140-(t*100)%1380+51*i,y=346-x*.056
        box(x,y-14,49,18,4,'#d7cdf8')
        box(x+3,y-11,43,8,2,'#795293')
      }
    }else if(ice){
      for(let i=0;i<8;i++)peak(i*151-29,49+rand(720+i)*84,158,208,false)
      for(const [x,y,w] of [[-23,97,163],[333,136,186],[671,75,220],[1000,125,180]])peak(x,y,w,246,true)
      for(let i=0;i<55;i++)tree(i*19,325+22*sin(i*.35),.5+rand(930+i)*.49)
      arc(-5,94,226,200,396,119,'#416580',2)
      for(let i=0;i<3;i++){
        const f=(t*.032+i/3)%1,x=-5*(1-f)**2+452*f*(1-f)+396*f*f,y=94*(1-f)**2+400*f*(1-f)+119*f*f
        line([x,y,x,y+10],'#324868')
        box(x-10,y+8,20,15,4,'#e15644','#3c425e')
        box(x-7,y+10,14,6,2,'#a4dfed')
      }
    }else if(sand){
      for(let i=0;i<8;i++){
        const x=i*145-42,y=128+rand(i+712)*97
        path([x-31,355,x+5,y+67,x+21,y+56,x+26,y,x+86,y-4,x+92,y+47,x+111,y+72,x+121,y+153,x+160,355],i%2?'#db8866':'#cc7062')
        path([x+26,y,x+86,y-4,x+92,y+47,x+78,y+40,x+61,y+45,x+53,y+11,x+26,y+12],'#ec9e65')
      }
      g.beginPath()
      g.moveTo(486,327);g.lineTo(511,237);g.bezierCurveTo(558,168,572,72,657,83)
      g.quadraticCurveTo(727,90,761,224);g.lineTo(821,333);g.lineTo(709,336)
      g.bezierCurveTo(701,82,600,79,577,325);fill('#a84d52')
      arc(556,193,646,1,728,195,'#ffbe76',9)
      for(let i=0;i<3;i++){
        g.beginPath();g.moveTo(-20,260+i*45)
        g.bezierCurveTo(280,186+i*48,671,389-i*28,980,214+i*52)
        g.lineTo(980,460);g.lineTo(-20,460);fill(['#ffc778','#e4925b','#ae5255'][i])
      }
    }else{
      for(let j=0;j<2;j++)for(let i=0;i<8;i++){
        const x=i*150-16-j*62,y=44+rand(907+i+j*8)*116+j*69,w=75+rand(i+412)*63
        const paint=j?'#3f7478':'#80a79f'
        g.beginPath();g.moveTo(x-w,375)
        g.bezierCurveTo(x-w*.34,271,x-w*.4,y+60,x-17,y+17)
        g.quadraticCurveTo(x+10,y-34,x+23,y+37)
        g.bezierCurveTo(x+w*.48,y+118,x+w*.22,285,x+w,375)
        fill(linear(x,y,x,375,paint,'#cddecf'))
        for(let k=0;k<4;k++)arc(x+12+k*4,y+41+k*11,x+w*.19,211+k*11,x+w*.36,275+k*15,'#deead838',4)
        if(j)tree(x,y+18,.45)
      }
      for(let i=0;i<4;i++){
        const y=105+i*23
        box(310-i*2,y,26+i*4,27,1,'#815347')
        roof(323,y,25+i*4,20,'#385064','#c4a16f')
      }
      line([323,70,323,89],'#4b5958',3)
      for(let i=0;i<5;i++){
        const x=680+30*i-t%85,y=51+sin(i+2)*13
        arc(x-11,y-5,x-4,y-7,x,y,'#284955',2)
        arc(x,y,x+4,y-6,x+12,y-7,'#284955',2)
      }
    }
    box(0,235,960,305,0,linear(0,235,0,540,'#93c4ee00',city?'#3035658a':east?'#e8efe1bb':'#fff8ce55',city?'#1d2048':palette[3]))
    for(let j=0;j<2;j++)for(let i=0;i<6;i++){
      const x=(i*228+j*124+t*(6+j*4))%1368-200
      cloud(x,338+j*115+27*sin(i*2+j*3),1.2+j*.45,city?'#8661ae45':east?'#f9f5e3b0':sand?'#ffdda07a':'#f6ffffaf')
    }
    if(!city)for(let i=0;i<4;i++)cloud((t*5+i*329)%1316-150,53+41*rand(i+824),.67,east?'#fff9e960':'#ffffed66')
  }

  function parcel(x,y,k,resource){
    local(x,y,k,()=>{
      if(resource===0){
        line([0,2,1,-15],navy,3)
        oval(5,-12,7,3,'#66ab4f',null,1,-.65)
        oval(-5,0,8,10,'#ff8250',navy,2)
        oval(4,0,8,10,'#f45a42',navy,2)
        oval(-5,0,8,8,'#ff7855')
        oval(-7,-4,3,2,milk)
      }else if(resource===1){
        for(let i=0;i<3;i++)box(-13+i,-3-i*4,26,12,2,'#fff7da',navy,1.7)
        line([-4,-7,9,-7],'#b17a53')
      }else{
        box(-13,-10,26,21,2,'#f4ad54',navy,2)
        box(-15,-12,30,7,2,honey,navy,2)
        box(-3,-13,6,23,1,'#ce453e')
        arc(-1,-12,-17,-23,-9,-12,'#dc5044',4)
        arc(1,-12,17,-23,9,-12,'#dc5044',4)
      }
    })
  }
  function traveler(x,y,i){
    local(x,y+sin(t*3.4+i*2)*1.25,.85,()=>{
      const color=['#cf5044','#13a196','#dd8a36'][i%3]
      box(-8,-12,16,14,5,color,navy,2)
      oval(0,-19,10,10,'#ffcf97',navy,2)
      box(-11,-29,22,11,6,color,navy,2)
      box(-13,-23,25,5,2,milk)
      for(const d of [-1,1])oval(4*d,-16,1.5,2,navy)
      line([-4,0,-4,3],navy,3);line([5,0,5,3],navy,3)
    })
  }
  function building(id,n){
    const hot=palette[6],wall=city?'#453d77':sand?'#ffcf86':east?'#ffefcb':'#fff5ca'
    const dark=city?'#272954':east?'#794238':sand?'#934044':'#a44b37'
    const color=(id===0?'#e96047':id===1?'#0e9293':'#dc7637')
    box(-56,-57,112,54,3,wall,navy,3)
    box(34,-56,20,51,2,city?'#312e5d':'#62485437')
    if(ice){
      box(28,-100,15,41,2,'#9f5243',navy,3)
      box(25,-102,21,9,3,milk,navy)
      for(let j=0;j<3;j++){
        const q=(t*.5+j/3)%1
        oval(35+q*13,-107-q*26,4+6*q,5+5*q,'#ffffff87')
      }
      path([-71,-53,-27,-92,26,-92,69,-53],color,navy,3)
      path([-66,-53,-29,-92,23,-92,61,-58,48,-59,32,-70,10,-78,-32,-72],palette[5])
      path([-49,-53,-17,-86,15,-53],wall,navy,3)
      line([-55,-50,-17,-90,18,-51],navy,9)
      line([-54,-55,-17,-93,16,-56],palette[5],7)
    }else if(sand){
      box(-53,-67,106,17,3,'#ffb969',navy)
      for(let j=0;j<6;j++)box(-53+j*18,-72,13,12,2,'#ffe0a1',navy)
      line([0,-113,0,-77],navy,3)
      g.beginPath();g.moveTo(-35,-67)
      g.bezierCurveTo(-38,-91,-10,-87,0,-107)
      g.bezierCurveTo(6,-92,39,-93,35,-67)
      fill(linear(-36,0,33,0,'#ffea91','#11b3a6','#126274'),navy,3)
      oval(0,-108,5,5,honey,navy,2)
      for(const d of [-1,1])box(d*46-6,-52,12,44,4,'#ffdf9a',dark,2)
    }else if(city){
      box(-47,-91,90,36,6,'#2b244d',navy,3)
      box(-42,-85,81,17,3,id===1?'#5efde6':'#fe6aba')
      for(let i=0;i<6;i++)line([-34+13*i,-83,-38+13*i,-72],'#523466',4)
      box(-63,-63,126,15,4,'#796bb0',navy,4)
      line([-57,-55,57,-55],palette[5],5)
      box(-56,-47,9,35,3,hot)
      line([34,-113,34,-92],navy,3)
      star(34,-111,7,milk)
    }else{
      for(let i=0;i<2;i++){
        const y=-54-i*29
        if(i)box(-36,y,72,24,2,wall,navy)
        roof(0,y,72-i*19,30-i*6,navy,'#99bdb5')
        line([-53+i*15,y+6,53-i*15,y+6],dark,4)
      }
      for(const x of [-52,-23,23,52])line([x,-46,x,-4],dark,6)
      for(const x of [-46,46]){
        line([x,-50,x,-25],navy,2)
        oval(x,-35,8,11,hot,navy,1.5)
        line([x,-26,x,-20],hot,3)
      }
    }
    for(const x of [-30,30]){
      box(x-8,-40,16,19,5,city?'#75ebef':'#ffbd5e',navy,2)
      line([x,-39,x,-22],navy,2)
    }
    box(-13,-33,26,30,9,dark,navy,3)
    box(-9,-29,18,27,7,n?'#fff3a1':'#453245')
    box(-58,-7,116,8,2,'#c17e54',navy)
    if(!east&&!city){
      for(let i=0;i<8;i++)box(-49+i*12,-52,13,11,4,i%2?milk:color,navy,1)
    }
    if(craft){
      oval(0,-57,21,21,milk,navy,3)
      parcel(0,-55,.98,id)
    }else if(wind){
      line([20,-51,20,-104],navy,3)
      const end=sin(t*6+id)*6
      path([20,-103,54,-99+end,41,-90+end,52,-81+end,20,-84],s.window.id===id?honey:milk,navy,2)
    }else{
      local(-2,-54,1,()=>{
        box(-19,-13,38,26,4,milk,navy,3)
        line([-18,-11,0,3,18,-11],color,3)
        oval(0,3,4,4,color)
      })
    }
  }
  function island(l){
    const id=l.id,x=centers[id],y=top[id]
    const selected=id===s.selected
    local(x,y,1,()=>{
      const cap=ice?'#f0fff8':sand?'#ffe19a':east?'#accc82':'#94bbe9'
      const base=palette[4]
      path([-129,-8,-118,28,-87,41,-51,78,-19,68,14,92,72,61,101,39,119,29,129,-8],linear(0,8,0,90,base,city?'#141535':navy),navy,3)
      for(let i=0;i<6;i++){
        const x=-98+i*38,h=12+34*rand(402+id*37+i)
        if(city){
          box(x-7,14,21,h+11,3,'#423a73',navy,2)
          box(x-4,h+18,15,5,1,mint)
          path([x-5,h+23,x+1,h+47+4*sin(t*9+i),x+11,h+23],linear(0,h+20,0,h+54,mint,'#76edff00'))
        }else{
          path([x-25,10,x+3,33+h,x+20,19],i%2?palette[7]:palette[4])
          path([x-25,10,x+3,33+h,x-5,31],ice?'#a1d5ee':sand?'#efa464':'#719a7c')
          if(ice)path([x-10,17,x+2,54+h,x+9,21],'#caf5ff')
        }
      }
      if(east){
        box(-83,20,19,112,7,linear(0,45,0,132,'#b9f8e9','#caf2fb00'))
        for(let i=0;i<3;i++){
          const y=33+(i*27+t*70)%74
          line([-80+i*6,y,-80+i*6,y+19],'#edf9eb99')
        }
      }
      oval(0,-9,133,31,navy)
      oval(0,-12,130,30,cap,selected?honey:navy,selected?6:2)
      oval(0,-15,123,24,ice?'#bce3ef':sand?'#eeb166':city?'#574f87':'#7ca474')
      oval(-11,-14,86,14,'#1b293850')
      tree(-88,-19,1.35)
      tree(-110,-12,.72)
      tree(88,-28,.99)
      local(-9,-15,1,()=>building(id,l.workers))
      if(craft&&id<2){
        for(let j=0;j<3;j++){
          const x=56+j*20
          if(j<s.stock[id])parcel(x,-12,.85,id)
          else oval(x,-9,9,5,'#333f5e69',milk,1.6)
        }
      }else if(wind){
        for(let j=0;j<(l.need||0);j++)traveler(66+j*26,-8,id+j)
      }else{
        const num=craft?1:l.ready?l.need:0
        for(let j=0;j<num;j++)parcel(62+j*25,-14,.9,2)
        if(!craft&&l.ready)traveler(-64,-3,id)
      }
      if(l.workers){
        for(let i=0;i<3;i++)star(46+23*i,-34-(t*43+i*13)%38,4+sin(t*7+i)*2,honey)
      }
      if(selected){
        const y=-134+sin(t*4)*4
        path([-21,y,-14,y-6,14,y-6,21,y,0,y+18],honey,navy,4)
      }
    })
  }
  function lanesBelow(){
    for(let i=0;i<3;i++){
      const x=centers[i],y=top[i]+61
      const active=assigned(i)>0,selected=s.selected===i
      g.setLineDash([5,12]);g.lineDashOffset=-(t*22)%17
      arc(480,457,x,435,x,y,selected||active?'#244060b0':'#21385762',7)
      arc(480,457,x,435,x,y,selected?honey:active?mint:'#ffffffc9',3)
      g.setLineDash([]);g.lineDashOffset=0
    }
    path([300,457,660,457,635,498,575,513,407,513,325,493],palette[4],navy,4)
    for(let i=0;i<8;i++)box(334+i*40,463,18,15,4,i%2?milk:honey,navy,2)
    oval(480,455,183,21,'#75465b',navy,4)
    oval(480,449,182,20,linear(0,430,0,476,'#ffed9c','#bb6952'),navy,3)
    for(let i=-4;i<=4;i++){
      const x=480+i*33
      line([x,439,x+9*i,457],'#61324b5c',2)
    }
    for(let x of [418,542])oval(x,448,52,10,'#69394566',milk,2)
    for(let x of [318,642]){
      box(x-5,414,10,42,3,navy)
      oval(x,412,9,10,honey,navy,3)
      oval(x-2,409,4,4,milk)
    }
  }
  // 两只信使气球共用吊篮结构。球囊有裁片、反光、尾翼、悬索和随速度倾斜的耳朵。
  function balloon(p){
    const fox=!p.id,f=p.eta?p.eta/p.total:0
    const swing=sin(t*3.2+p.id*2),lean=p.eta?.17*sin(f*PI)*Math.sign(p.destination.x-p.origin.x):.04*swing
    const y=p.y+swing*3
    const body=fox?'#ff7544':'#1bd0bd',edge=fox?'#b83535':'#166992',shine=fox?'#ffdc79':'#aaffde'
    const k=p.line<0&&!p.eta?1:.81
    if(p.eta){
      for(let j=1;j<=4;j++){
        const x=p.x+(p.origin.x-p.x)*j*.065
        oval(x,y+34+j*1.2,7-j,3,'#fff9deae')
      }
    }
    local(p.x,y,k,()=>{
      const flap=sin(t*(p.eta?17:5)+p.id)
      for(const d of [-1,1]){
        local(d*31,7,1,()=>{
          g.scale(d,1)
          for(let i=0;i<3;i++){
            oval(13-i*2,i*7-5,16-i*2,5.5,i===2?shine:milk,navy,2,-.51+i*.22)
          }
        },d*flap*.22)
        line([d*26,16,d*17,36],navy,3)
      }
      path([-23,35,23,35,17,52,-17,52],linear(-20,0,20,0,'#d27b38','#ffcc67','#aa4831'),navy,3)
      box(-25,32,50,7,3,'#ffdb7c',navy,2)
      for(let i=-1;i<2;i++)line([i*10,39,i*9,51],navy,1.5)
      local(0,-4,1,()=>{
        for(const d of [-1,1]){
          if(fox){
            path([d*5,-34,d*32,-51,d*35,-18],body,navy,4)
            path([d*15,-30,d*29,-43,d*30,-24],milk)
          }else{
            oval(d*17,-39,10,21,body,navy,3,d*.22)
            oval(d*17,-42,4,13,milk,null,1,d*.22)
          }
        }
        oval(0,-3,40,37,linear(-23,-33,13,31,shine,body,edge),navy,4)
        arc(-10,-38,-41,-16,-20,24,'#fff9d175',2)
        arc(14,-36,36,-13,22,18,'#6e405457',2)
        oval(-14,-26,11,4,'#fffde7be',null,1,-.54)
        oval(-11,7,20,15,milk);oval(11,7,20,15,milk)
        oval(0,15,21,11,milk)
        const blink=(s.tick+p.id*83)%223>216
        for(const d of [-1,1]){
          oval(d*13,2,4.4,blink?.75:6,navy)
          if(!blink)oval(d*13-1,0,1.7,2,milk)
          oval(d*21,11,6,3,'#ff967f')
        }
        oval(0,9,4,3,navy)
        arc(-6,14,-2,18,0,13,navy,1.8);arc(0,13,2,18,6,14,navy,1.8)
        box(-13,27,26,6,3,edge,navy,2)
      },lean)
      if(p.line>=0&&!p.eta&&craft&&p.line<2)parcel(0,42,.7,p.line)
    },lean*.65)
  }

  function sign(l){
    const i=l.id,x=centers[i],y=top[i]+27
    const chosen=i===s.selected,now=wind&&l.stage==='now'
    const wait=rush&&!l.ready
    const critical=l.remaining!==null&&l.remaining<2.1&&!wait
    const ok=wind&&l.need&&l.workers===l.need
    const crowded=l.stage==='crowded'
    const base=crowded||critical&&!ok?'#882e3c':chosen?'#19344b':wait?'#395064':'#1b2a40'
    const rim=chosen?honey:now?'#f79747':l.workers?mint:'#e3f5f0'
    const left=x-136
    const stroke=chosen?6:3
    box(left,y-28,272,60,19,'#0a19264d')
    box(left,y-33,272,61,18,base,rim,stroke)
    let name=l.name,value='',progress=l.progress
    if(rush){
      name+=wait?'':crowded?'·拥堵':l.need===2?'·双艇':'·单艇'
      value=wait?'待下轮':Math.max(0,l.remaining).toFixed(1)+'秒'
    }else if(craft){
      value=l.id<2?l.stock+' / '+l.need:crowded?'拥堵':l.stage==='needs'?'等料':l.stage==='rally'?'等双艇':l.workers===2?'快装中':l.workers?'打包中':'料齐'
    }else{
      value=now?l.need+'艇 '+max(0,l.remaining).toFixed(1)+'秒':l.need?'下轮 '+l.need+'艇':'候风'
    }
    const split=rush&&!wait?157:wind?84:116
    text(name,left+10+split*.5,y-6,rush?28:32,chosen?honey:milk,split-3)
    text(value,left+split+132-split/2+2,y-6,wind?30:34,wait?'#e0e9ec':ok?mint:now?honey:milk,251-split)
    box(x-113,y+14,226,8,4,'#0a1627')
    if(progress>0&&(!craft||i===2))box(x-113,y+14,226*min(1,progress),8,4,wind?ok?mint:honey:mint)
    if(craft&&i<2){
      for(let j=0;j<3;j++)box(x-112+j*76,y+14,70,8,4,j<l.stock?mint:j<l.need?'#ff9b61':'#43546e')
      if(l.stock<3&&progress>0)box(x-112+l.stock*76,y+14,70*progress,8,4,milk)
    }
    if(chosen){
      const u=1-s.move/moveTicks
      const w=sin(u*PI)*9
      for(const d of [-1,1]){
        const a=x+(144+w)*d
        path([a+10*d,y-14,a-3*d,y,a+10*d,y+14],honey,navy,2)
      }
    }
  }
  function ledger(){
    const free=s.crew.filter(ready).length
    box(27,407,221,62,25,'#132c45ec','#ffefa8',3)
    if(craft){
      if(s.status==='playing'){
        const next=s.score+1<target?cargo(s.score+1):null
        const cold=slots(s.score)===1,accent=cold||express()?honey:mint
        const label=cold?'双果单 · 冷箱只容一艇':'单艇留岗　双艇'+batch(s.score)+'倍速后返港'
        box(126,12,708,54,22,crowdedBox()?'#882e3c':'#132c45f2',accent,3)
        text(label,339,39,31,accent,398)
        line([554,24,554,54],'#fff8dc77',2)
        text(next?'下一单 '+next[0]+'果 '+next[1]+'纸':'最后一单',694,39,31,milk,248)
      }
      const v=clock()
      oval(68,438,18,18,null,v<10?'#ff8c72':milk,4)
      line([68,427,68,439,77,444],milk,3)
      text(ceil(v)+' 秒',157,438,35,milk,132)
    }else{
      for(let j=0;j<maxLives;j++){
        local(137+(j-(maxLives-1)/2)*55,442,1,()=>{
          g.beginPath();g.moveTo(0,14)
          g.bezierCurveTo(-52,-15,-5,-38,0,-17)
          g.bezierCurveTo(5,-38,52,-15,0,14)
          fill(j<s.lives?'#ff7164':'#2d4254',j<s.lives?'#ffe3b5':'#627788',3)
          if(j<s.lives)oval(-10,-15,5,3,'#fff9cc',null,1,-.64)
        })
      }
    }
    box(712,407,221,62,25,'#132c45ec',mint,3)
    text('闲艇 '+free+' / 2',822,438,33,free?mint:milk,192)
    const danger=s.event==='miss'&&s.tick-s.last<60
    box(82,482,796,51,20,danger?'#8c3948':'#142b42f7',danger?'#ffb793':milk,3)
    text(guide(),480,507,32,milk,752)
    for(const fx of s.flash){
      const u=(s.tick-fx.tick)/54,x=centers[fx.id],y=top[fx.id]
      g.save()
      g.globalAlpha=1-u*u
      for(let i=0;i<9;i++){
        const r=(i+.45)*tau/9
        star(x+cos(r)*(32+75*u),y-87+sin(r)*(21+46*u)-36*u,7*(1-u)+2,fx.good?honey:'#ff6f55')
      }
      oval(x,y-91-u*33,34,23,fx.good?'#1b5149':'#a03242',milk,3)
      text(fx.amount,x,y-92-u*33,33,milk,55);g.restore()
    }
  }
  function draw(ctx){
    g=ctx;t=s.tick/60;g.save()
    try{
      g.lineJoin='round';g.lineCap='round'
      skyline()
      lanesBelow()
      const lanes=[0,1,2].map(brief)
      for(const l of lanes)island(l)
      for(const p of s.crew.slice().sort((a,b)=>a.y-b.y))balloon(p)
      for(const l of lanes)sign(l)
      ledger()
    }finally{g.restore();g=null}
  }
  return {step,draw,snapshot,reset}
}
