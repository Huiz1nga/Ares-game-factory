// 六个本地参数实验。全部数值是实验条件。调用无时钟、音频、DOM、随机数或网络依赖。
function number(value,min,max,label,integer=false) {
  if (!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isSafeInteger(value))) throw new RangeError(label)
  return value
}
const integer=(v,min,max,name)=>number(v,min,max,name,true)
const round=v=>Math.round(v*1e6)/1e6
const list=(values,max)=>{
  if(!Array.isArray(values)||values.length>max) throw new RangeError('序列长度')
}
const action=(v,allowed)=>{
  if(!allowed.includes(v)) throw new RangeError('动作不在列表内')
}

// 1. 一分钟一个指令，初始月台已满。清场本身需要一条指令。
function dispatch(orders,{urgentBy=2,regularBy=4}={}){
  list(orders,24)
  integer(urgentBy,1,24,'急件截至')
  integer(regularBy,1,24,'常件截至')
  const due={rush:urgentBy,regular:regularBy}
  let busy=true,firstFree=null
  const log=[],accepted=[]
  for(const [i,key] of orders.entries()){
    const minute=i+1
    action(key,['clear','rush','regular','wait'])
    let event
    if(key==='clear'){
      event=busy?'released':'empty'
      if(busy && firstFree===null) firstFree=minute
      busy=false
    } else if(key==='wait') event='wait'
    else if(accepted.includes(key)) event='already'
    else if(minute>due[key]) event='expired'
    else if(busy) event='blocked'
    else {busy=true;accepted.push(key);event='accepted'}
    log.push({minute,key,event,busy})
  }
  return {accepted,firstFree,log}
}

// 2. 单程二格货厢。可从 dispatch 传入首次空位分钟。零空位时不能捏造出车。
function freight(firstFree,{waitFull=false,path='fast',slow=0.5,deadline=3}={}){
  if(typeof waitFull!=='boolean') throw new TypeError('等满')
  action(path,['fast','free'])
  number(slow,0,.8,'拥堵率')
  integer(deadline,1,60,'急件到期分钟')
  if(firstFree===null) return {depart:null,arrive:null,loaded:0,onTime:0,net:0}
  integer(firstFree,1,24,'可用分钟')
  const depart=Math.max(firstFree,waitFull?3:1)
  const manifest=[{value:5,by:deadline}]
  if(depart>=3)manifest.push({value:2,by:7})
  const minutes=path==='fast'?2:Math.ceil(2/(1-slow))
  const arrive=depart+minutes
  const live=manifest.filter(o=>arrive<=o.by)
  return {depart,arrive,loaded:manifest.length,onTime:live.length,
    net:live.reduce((sum,o)=>sum+o.value,0)-(path==='fast'?1:0)}
}

// 3. 球刚接触地面，向下速度取绝对值。只预测下一落点，忽略飞行阻力。
function bounce(spin,{vx=8,down=6,gravity=12,distance=6,tolerance=.3}={}){
  number(spin,-1,1,'归一旋转')
  number(vx,0,30,'横速')
  number(down,0,30,'入射竖速')
  number(gravity,1,40,'场景重力')
  number(distance,0,100,'目标距离')
  number(tolerance,0,10,'落点半径')
  const elasticity=.64+.12*spin
  const seconds=2*down*elasticity/gravity
  const landing=seconds*vx
  return {elasticity:round(elasticity),seconds:round(seconds),landing:round(landing),
    error:round(landing-distance),hit:Math.abs(landing-distance)<=tolerance+1e-10}
}

// 4. 四个等长时段。两个版本可使用完全相同的动作集合，仅调换顺序。
function calendar(plan,{appointment=2,energy=4}={}){
  list(plan,4)
  integer(appointment,1,4,'相约时段')
  integer(energy,0,5,'初始体力')
  let social=0,work=0
  const log=[]
  for(const [i,key] of plan.entries()){
    action(key,['meet','work','rest'])
    let event=key
    if(key==='rest') energy=Math.min(5,energy+3)
    else if(key==='meet' && i+1!==appointment) event='absent'
    else if(energy<2) event='tired'
    else {
      energy-=2
      if(key==='meet') social++
      else work++
    }
    log.push({slot:i+1,event,energy,work,social})
  }
  return {work,social,energy,met:work>=2 && social===1,log}
}

// 5. 入口即开始转弯。只在主动松开的一步兑现一次，越界或耗尽不得分。
function drift(holdSteps,{hz=60,energy=3.8,target=1.5,tolerance=.06}={}){
  integer(hz,30,240,'模拟频率')
  integer(holdSteps,0,2*hz,'按住步数')
  number(energy,0,20,'能量')
  number(target,0,3,'弧度')
  number(tolerance,0,.5,'允许误差')
  const seconds=holdSteps/hz
  let bank=0,settled=0,angle=0,spent=0
  for(let step=0;step<2*hz;step++){
    const sliding=step<holdSteps
    if(step===holdSteps && holdSteps>0){
      settled++
      bank=seconds>=1.2?3:seconds>=.8?2:seconds>=.4?1:0
    }
    spent+=(sliding?2.5:.5)/hz
    angle+=(sliding?1:.5)/hz
  }
  const enough=spent<=energy+1e-10
  const inside=Math.abs(angle-target)<=tolerance+1e-10
  return {seconds,angle:round(angle),need:round(spent),energyOk:enough,inside,settled,
    score:enough && inside ? bank : 0}
}

// 6. 首拍轻点、第二拍长按、末拍轻点。输入列表每项是一个实际按住区间 [按下,松开]，单位 ms。
// 同键不可重叠，首尾边界均含等号，单次按下最多消费一个目标，额外乱按也打断连击。
function perform(intervals,{start=400,beat=400,window=90}={}){
  list(intervals,48)
  integer(start,200,2000,'首拍')
  integer(beat,250,1200,'拍距')
  integer(window,10,120,'半窗')
  const chart=[start,start+beat,start+beat*3]
  let prev=-1,head=0,combo=0,best=0,hits=0,extras=0
  const events=[]
  const judge=(type,offset=null)=>{
    if(type==='hit'){hits++;combo++;best=Math.max(best,combo)}
    else {combo=0;if(type==='extra')extras++}
    events.push({type,offset,combo})
  }
  for(const pair of intervals){
    if(!Array.isArray(pair)||pair.length!==2) throw new TypeError('需要按下及释放')
    const [down,up]=pair
    integer(down,0,10000,'按下毫秒')
    integer(up,down+1,11000,'松开毫秒')
    if(down<=prev) throw new RangeError('同键时间重叠')
    prev=up
    while(head<chart.length && down>chart[head]+window){judge('miss');head++}
    if(head===chart.length || down<chart[head]-window){judge('extra');continue}
    const lateTail=up-(start+2*beat)
    if(head===1 && Math.abs(lateTail)>window) judge(lateTail<0?'early-tail':'late-tail',lateTail)
    else judge('hit',down-chart[head])
    head++
  }
  while(head++<chart.length) judge('miss')
  return {hits,extras,combo,best,events}
}

const el=id=>document.getElementById(id)
const show=(id,a,b)=>{
 const title=document.createElement('b')
 title.textContent=a
 el(id).replaceChildren(title,document.createTextNode(b))
}
function refresh(){
 const a=el('order').value
 const order=a==='a'?['rush','clear','rush','regular']:a==='b'?['clear','rush','clear','regular']:[]
 const d=dispatch(order)
 const word={blocked:'满位',released:'清场',expired:'已过期',accepted:'接收成功'}
 el('timeline').textContent=d.log.map(r=>r.minute+' · '+word[r.event]).join('　')||'月台一直被占用'
 show('first','准时接收 '+d.accepted.length+' / 2 件',d.firstFree===null?'没有空位，车辆不能出发':'首次腾空在第 '+d.firstFree+' 分钟')
 const deadline=+el('due').value
 el('dueText').textContent=deadline+' 分钟'
 const x=freight(d.firstFree,{deadline}),y=freight(d.firstFree,{deadline,waitFull:true})
 show('second',x.arrive===null?'没有空位':x.net===y.net?'两种收益相同':x.net>y.net?'先发车收益更高':'等满收益更高',
  x.arrive===null?'先在第 1 组腾出位置':'立即 '+x.net+' 币（第 '+x.arrive+' 分钟到） · 等满 '+y.net+' 币（第 '+y.arrive+' 分钟到）')
 const spin=+el('spin').value/100
 el('spinText').textContent=spin.toFixed(2)
 const ball=bounce(spin)
 show('third',ball.hit?'落入目标区':ball.error<0?'落点偏短':'落点偏远','落点 '+ball.landing+' 格 · 飞行 '+ball.seconds+' 秒 · 误差 '+ball.error+' 格')
 const c=calendar(({a:['meet','work','rest','work'],b:['work','meet','rest','work'],c:['work','work','rest','meet']})[el('plan').value])
 el('energy').textContent='体力　4 → '+c.log.map(t=>t.energy).join(' → ')
 show('fourth',c.met?'今天的安排全部完成':'错过了约定','工作 '+c.work+' 次 · 见面 '+c.social+' 次 · 还剩 '+c.energy+' 点体力')
 const t=drift(+el('steps').value)
 el('stepsText').textContent=t.seconds.toFixed(3)+' 秒'
 show('fifth',!t.settled?'未结算':!t.energyOk?'能量不足':!t.inside?'错过出口':'通过出口，获得 '+t.score+' 分','累计转角 '+t.angle+' 弧度 · 所需能量 '+t.need.toFixed(2))
 const release=+el('release').value
 el('releaseText').textContent=release+' 毫秒'
 const r=perform([[400,440],[800,release],[1600,1640]])
 show('sixth',r.hits===3?'三拍全中':release<1200?'松早了，末拍重新起连击':'松晚了，末拍重新起连击','命中 '+r.hits+' / 3 · 当前连击 '+r.combo+' · 尾拍偏差 '+(release-1200)+' 毫秒')
}
el('controls').addEventListener('input',refresh)
el('controls').addEventListener('change',refresh)
el('restore').addEventListener('click',()=>{el('controls').reset();refresh()})
refresh()
