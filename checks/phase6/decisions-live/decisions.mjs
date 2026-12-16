// Browser module. No catalogue, assets or test helpers. Caller supplies the current factory.
const rules = {
  'deck.pulse':['卡组','三张牌，先出哪张？','绿 → 蓝 → 红','绿 → 红 → 蓝','先把蓝牌接在绿牌后。','把红牌提前，仍会花掉相同能量。','出牌顺序会影响额外灯光。点亮一盏后，牌桌上的数字只显示余量。','只比这手牌的顺序，不能把牌合成新牌。'],
  'tactics.switch':['棋盘','现在去拦，还是守在原地？','走向预告格','留在家里','用掉这次移动，抢在影兽前到达。','保留位置，影兽仍会前进一步。','两边各走一回合，比较拦下的影兽和站位。','只控制一个棋子，不能同时调动整队。'],
  'story.pulse':['故事','这一趟，留油还是留绳？','用绳换油','用油换绳','灯油多了，后面能用的绳子变少。','把绳留下，后面可用的灯油就少。','同一段故事选不同回应，再确认一次，看下一幕还剩什么。','只看一次物资交换，不代表最后的结局。'],
  'drive.sweep':['驾驶','同一个弯，要不要提前加速？','转弯时加速','保持巡航','更早接近路门，留给修正的时间更短。','多留一点调整时间，过门会晚些。','两车都根据弯道修正方向，在同一时刻比较过门进度。','车会自动前进，只比较这一个弯。'],
  'pulse.switch':['节奏','看不准时，两边一起按行吗？','只按箭头那一边','第一拍两边一起按','要在拍点前认准方向。','即使时机正确，也可能被判错轨。','第一拍按法不同，后两拍都按箭头，比较接拍数和能量。','左右只对应音轨，不能用来移动角色。'],
  'workshop.sweep':['经营','两块木板，一次交完吗？','两块一起交','先交一块','回款更多，仓里不留木板。','先收小单的钱，还能留一块给下一单。','备好同样的货，比较收入、库存和计入的订单数。','只看第一单，不能代表长期收益。'],
  'jump.sweep':['平台','同一处起跳，按多久能上台？','按住跳跃','轻点就松','升得更高，落地也更晚。','提前收住上升，可能够不到高台。','两边从同一位置起跳，看谁能踩稳平台、拿到星。','只试第一处缺口，其他平台要重新判断。'],
  'traverse.pulse':['穿越','第一盏灯前，要绕去补给吗？','绕到蓝泉再点灯','沿近路直接点灯','绕行路更长，能在路上补充灯油。','少走一段，也错过这处补给。','两边都停稳点灯后，比较已走路程和剩余灯油。','只看这段补给，不能携带收获返回营地。']
}
export const branches=Object.freeze(Object.keys(rules))
const controls=['left','right','up','down','action']
export function buttons(mask){
  const out={}
  for(let i=0;i<5;i++)out[controls[i]]=!!(mask&(1<<i))
  return out
}
const L=1,R=2,U=4,D=8,A=16,dir=x=>x<0?L:R
const pick=(x,names)=>Object.fromEntries(names.split(' ').map(k=>[k,x[k]]))
const rounded=n=>Math.round(n*10)/10
const valid=c=>c&&typeof c.engine==='string'&&typeof c.pattern==='string'&&branches.includes(c.engine+'.'+c.pattern)
 &&['alpine','dusk','neon','ink'].includes(c.world)&&['flow','snap','weight'].includes(c.feel)
 &&['easy','normal','hard'].includes(c.difficulty)&&[3,5,7].includes(c.target)&&Number.isInteger(c.seed)&&c.seed>=1&&c.seed<=9999
export function describe(c){
  if(!valid(c))return null
  const [name,title,a,b,ca,cb,expect,limit]=rules[c.engine+'.'+c.pattern]
  return {name,title,actions:[a,b],costs:[ca,cb],expect,limit}
}
// All choices are made against current public state. Never edit or restore scene internals.
function record(c,factory,first){
  const s=factory({...c}),get=()=>s.snapshot(),start=get(),masks=[],marks=[]
  const play=(key=0,n=1)=>{
    const b=buttons(key)
    for(let i=0;i<n;i++){s.step(1/60,b);masks.push(key)}
  }
  const wait=n=>play(0,n), tap=(key,n=20)=>{play(key);wait(n-1)}
  const mark=text=>marks.push([masks.length,text])
  const walk=(stop,input,n=350)=>{
    for(let i=0;i<n;i++){
      const x=get()
      if(stop(x)||x.status!=='playing')break
      play(input(x))
    }
  }
  switch(c.engine){
    case 'deck': {
      const suits=first?[0,1,2]:[0,2,1]
      mark('同一手牌')
      wait(18)
      for(const suit of suits){
        const b=get()
        const index=b.hand.findIndex(v=>v.suit===suit&&start.hand.some(card=>card.id===v.id))
        if(index<0)return null
        const change=(index-b.selected+3)%3
        mark('选'+['绿','蓝','红'][suit]+'牌')
        if(change)tap(change===1?R:L,27)
        else wait(27)
        mark('出'+['绿','蓝','红'][suit]+'牌')
        tap(A,32)
      }
      break
    }
    case 'story': {
      const i=start.options.findIndex(o=>first?o.delta.oil>0:o.delta.rope>0)
      if(i<0)return null
      mark('看清物资余量');wait(28)
      mark(start.options[i].label)
      if(i!==start.selected)tap(dir(i-start.selected),32)
      else wait(32)
      mark('查看后果');tap(A,62)
      mark('确认并进入下一幕');tap(A,50)
      break
    }
    case 'tactics': {
      const dst=start.foes.flatMap(f=>f.next).find(cell=>start.legal.includes(cell))
      if(dst===undefined)return null
      const dx=dst%start.cols-start.cursor%start.cols,dy=Math.floor(dst/start.cols)-Math.floor(start.cursor/start.cols)
      mark('看下一步的红圈');wait(35)
      mark(first?'走到预告格':'原地等待')
      for(let j=0;j<Math.abs(dx);j++)first?tap(dir(dx),21):wait(21)
      for(let j=0;j<Math.abs(dy);j++)first?tap(dy<0?U:D,21):wait(21)
      wait(19);mark('确认这一回合');tap(A,58)
      break
    }
    case 'drive': {
      let changed=false
      mark('同速起步')
      walk(b=>b.score>0,b=>{
        if(!changed&&b.distance>=12){changed=true;mark(first?'按住加速':'维持巡航')}
        const e=b.offset+b.slip*12-b.curvature*44
        return (Math.abs(e)<.12?0:dir(-e))|(changed&&first?A:0)
      },620)
      if(get().score!==1)return null
      mark('通过第一道门')
      break
    }
    case 'pulse':{
      mark('等第一拍进圈')
      for(let i=0;i<3;i++){
        const n=get().next
        if(!n||!['left','right'].includes(n.key))return null
        const rest=n.start-get().tick-1
        if(rest<1)return null
        wait(rest)
        const chord=!first&&i===0
        mark(chord?'左右同按':n.key==='left'?'接左轨':'接右轨')
        play(chord?L|R:n.key==='left'?L:R)
      }
      wait(10)
      break
    }
    case 'workshop':{
      const delay=Math.max(start.travel+5,20)
      mark('伐木备料')
      for(let j=0;j<5&&get().raw<2*get().recipe;j++)tap(A,delay)
      mark('加工两块木板');tap(R,delay)
      for(let j=0;j<3&&get().goods<2;j++)tap(A,delay)
      if(get().goods!==2)return null
      mark('去发货处');tap(R,delay)
      mark(first?'选择大单':'选择小单');tap(first?U:D,34)
      mark('确认交货');tap(A,42)
      break
    }
    case 'jump':{
      const edge=start.platforms[0].x+start.platforms[0].width
      mark('同时向右助跑')
      walk(b=>b.x>=edge-13,()=>R,60)
      mark(first?'按住起跳':'点按起跳')
      play(R|A)
      mark(first?'继续按住跳跃':'松开跳跃')
      const liftOff=start.nextX-(c.feel==='weight'?40:12)
      walk(b=>b.grounded,b=>(b.x<liftOff?R:0)|(first&&b.vy<0?A:0),86)
      if(get().platform===1){
        mark('落台后收住脚步')
        walk(b=>b.score>0,b=>dir(start.nextX-b.x),22)
      }else mark('没有踩上第一块平台')
      wait(12)
      break
    }
    case 'traverse':{
      const fork=start.next
      mark('向前走到分岔口')
      play(U,17)
      for(const [point,title] of [[first?fork.spring:fork.near,first?'绕去蓝泉':'沿近路走'],[fork.goal,'靠近金灯']]){
        mark(title)
        walk(b=>Math.hypot(point.x-b.x,point.z-b.z)<.79,b=>{
          const x=point.x-b.x,z=point.z-b.z
          return (Math.abs(x)>.5?dir(x):0)|(Math.abs(z)>.5?(z>0?U:D):0)
        },260)
        if(point===fork.goal)mark('松开方向，停稳点灯')
        wait(point===fork.goal?42:17)
      }
      break
    }
  }
  return {masks,marks,start,s}
}
// Result summaries are deliberately based on score, inventory or position,
// never on branch names, input bits, elapsed time or a change of hint alone.
export function reading(c,b){
  switch(c.engine){
    case 'deck':return {label:'额外灯光 +'+b.bonus,detail:'累计 '+b.generated+' · 已点亮 '+b.score+' 盏',values:pick(b,'plays generated bonus energy')}
    case 'story':return {label:'灯油 '+b.stock.oil+' · 绳 '+b.stock.rope,detail:b.phase==='reply'?'等待确认':'已过 '+b.score+' 幕',values:{score:b.score,...pick(b.committed,'oil rope')}}
    case 'tactics':return {label:'拦下 '+b.score+' 只',detail:'第 '+b.turn+' 回合 · '+(b.unit===b.home?'守在家里':'已离开家园'),values:pick(b,'unit home turn score')}
    case 'drive':return {label:b.kmh+' 公里/时',detail:'已过 '+b.score+' 门 · 距下门 '+Math.round(b.nextGate)+' 米',values:pick(b,'score kmh distance status')}
    case 'pulse':return {label:'接住 '+b.hits+' 拍',detail:'失误 '+b.misses+' · 能量 '+b.lives,values:pick(b,'hits misses lives')}
    case 'workshop':return {label:'收入 '+b.revenue+' 币',detail:'余 '+b.goods+' 块板 · 已交 '+b.score+' 单',values:pick(b,'revenue goods score shipped')}
    case 'jump':return {label:'拿到 '+b.score+' 颗星',detail:b.status==='lost'?'跌落平台':b.grounded?(b.platform===0?'起跳台':'已落在目标平台'):(b.vy<0?'上升中':'下落中'),values:pick(b,'score platform status jumps')}
    case 'traverse':return {label:'剩油 '+rounded(b.fuel),detail:'走了 '+rounded(b.travel)+' 米 · 点灯 '+b.score+' 盏',values:pick(b,'score fuel travel visited')}
  }
}
export function compare(c,a,b){
  if(!a||!b||!valid(c))return null
  switch(c.engine){
    case 'deck':return a.plays===3&&b.plays===3&&a.energy===b.energy&&a.bonus>b.bonus&&a.generated>b.generated?'同样的三张牌，A 多产生 '+(a.generated-b.generated)+' 点灯光，两边剩余能量相同。':null
    case 'story':return a.score===1&&b.score===1&&a.oil>b.oil&&a.rope<b.rope?'下一幕开始时，A 多 '+(a.oil-b.oil)+' 份灯油，B 多 '+(b.rope-a.rope)+' 份绳。':null
    case 'tactics':return a.turn===1&&b.turn===1&&a.score>b.score&&a.unit!==a.home&&b.unit===b.home?'同一回合，A 离开家园拦下影兽，B 守在原位，没有拦下。':null
    case 'drive':return a.status==='playing'&&b.status==='playing'&&a.score===1&&!b.score&&a.distance>b.distance?'A 已过门，B 还在路上。此刻两车沿赛道相差约 '+Math.round(a.distance-b.distance)+' 米。':null
    case 'pulse':return a.hits===3&&b.hits===2&&b.misses===1&&a.lives>b.lives?'第一拍同时按左右被判错轨，B 比 A 少接一拍，也少一格能量。':null
    case 'workshop':return a.score===1&&b.score===1&&a.goods===0&&b.goods===1&&a.revenue>b.revenue?'都只算一单。A 多收 '+(a.revenue-b.revenue)+' 币，B 还留着一块木板。':null
    case 'jump':return a.jumps===1&&b.jumps===1&&a.platform===1&&a.score===1&&b.status==='lost'&&!b.score?'A 踩稳平台并拿到星，B 过早松开跳跃，没能上台。':null
    case 'traverse':return a.score===1&&b.score===1&&a.visited===1&&b.visited===0&&a.fuel>b.fuel&&a.travel>b.travel?'两边都点亮了灯。A 多走约 '+rounded(rounded(a.travel)-rounded(b.travel))+' 米，余油多约 '+rounded(rounded(a.fuel)-rounded(b.fuel))+'。':null
  }
  return null
}
// [number of fixed ticks, input bit mask]. Time and initial configuration are shared.
function pack(keys){
  const out=[]
  for(const k of keys){
    if(out.length&&out.at(-1)[1]===k)out.at(-1)[0]++
    else out.push([1,k])
  }
  return out
}
export function decisionScript(config,createScene){
  const d=describe(config)
  if(!d||typeof createScene!=='function')return null
  const c=pick(config,'engine pattern world feel difficulty seed target')
  const sides=[record(c,createScene,true),record(c,createScene,false)]
  if(!sides.every(Boolean)||JSON.stringify(sides[0].start)!==JSON.stringify(sides[1].start))return null
  const frames=c.engine==='drive'?sides[0].masks.length:Math.max(...sides.map(v=>v.masks.length))
  if(!frames||frames>900)return null
  const tracks=sides.map(({masks,marks,s},i)=>{
    if(masks.length>frames){
      masks.length=frames
      s.reset()
      for(const k of masks)s.step(1/60,buttons(k))
    }
    if(masks.length<frames){
      const n=frames-masks.length
      for(let j=0;j<n;j++){s.step(1/60,buttons(0));masks.push(0)}
    }
    return {inputs:pack(masks),marks:marks.filter(([t])=>t<=frames),end:reading(c,s.snapshot()).values}
  })
  const split=sides[0].masks.findIndex((k,i)=>k!==sides[1].masks[i])
  if(split<0||!compare(c,tracks[0].end,tracks[1].end))return null
  return {config:c,hz:60,frames,split,tracks}
}
