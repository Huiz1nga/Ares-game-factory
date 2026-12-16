// 「潮汐邮局」原创离散实验。数值与收益均属本地设定，不使用任何原仓实现。
// 所有可变状态只含基本类型；下一步构造新对象。关卡答案从不传入策略搜索。
export const designs=[
  {id:'store',tab:'备货',title:'给花留个位置',topic:'共享容量',settings:['小仓 2 格','大仓 3 格'],
    goal:'8 步装尽量多的礼盒。每盒用 1 木和 1 花，得 5 枚邮票。',unit:'枚',
    rule:'捞木最多拿 2 根，采花拿 1 朵。两种货共用仓位。缺空间就少拿，腾 1 格会损失一步。',
    author:'把分仓改成共享容量。让作者能看见采错货后，缺的材料还剩几个空位可放。',
    refs:['slots','kiln','recipe','weight','cancel']},
  {id:'map',tab:'渡岛',title:'先盖印还是先补水？',topic:'一次性补给',settings:['水袋 6 格','水袋 8 格'],
    goal:'从码头到归港。先收集至少 2 枚岛印，尽量带齐 3 枚。',unit:'印',
    rule:'每段耗 2 水。初次到绿泉补 4，不超过水袋上限。岛印各取一次，6 段内必须到港。',
    author:'先显示实际能补几格，再选走哪条路。改补给点时检查回头路和首次领取状态。',
    refs:['distance','light','rails','bridge','signal']},
  {id:'queue',tab:'造纸',title:'下一轮谁先回来？',topic:'弃牌回流',settings:['先弃先回','后弃先回'],
    goal:'9 次出牌。造纸 → 着色 → 寄出，每寄一张得 1 分。',unit:'分',
    rule:'从手中二选一。先补空位，再把用过的牌放进回收列。待抽用完才回流。缺原料也可出牌，但会空转。',
    author:'明确先抽后弃。用相同的前几手比较首次回流顺序，别把换序误判为多发了牌。',
    refs:['bag','token','chain']},
  {id:'proof',tab:'核验',title:'哪只船寄来的信？',topic:'有限核验',settings:['3 次提问','4 次提问'],
    goal:'匿名来信只属于一艘船。问是非题，排除其余船只。',unit:'问',
    rule:'每问一次花 1 次机会。只有一种解释时自动归档。少数船独有的记号能走捷径，也可能浪费最后一问。',
    author:'换证据后，检查每一种真实答案能否在预算内被确认。单个幸运结果不能证明所有题都有解。',
    refs:['forced','unique','line','exclude']},
  {id:'pay',tab:'开窑',title:'今天还值得开窑吗？',topic:'延后回本',settings:['营业 7 日','营业 10 日'],
    goal:'手上有 5 币，在闭市前赚尽量多的钱。',unit:'币',
    rule:'摆摊赚 4，连续摆摊只赚 1。寄售固定赚 2。开窑花 5 并占当天，隔天预热，再下一天起每天自动赚 2。最多两座。',
    author:'把开窑本金、空过一天的收益和预热时间分开。逐日核净现金，也比较不开窑的路线。',
    refs:['market','price','ice','shelf','refund']}
]
export const ports=['码头','松岛','绿泉','花岛','灯岛','归港']
export const edges=[[0,1],[0,2],[1,2],[1,3],[2,3],[2,4],[3,4],[3,5],[4,5]]
export const boats=['青苔','白鹭','石榴','金桂','风铃','星河']
export const marks=['红旗','双帆','船铃','星徽']
// 每个数字的一位代表一个可观察特征。星徽只有一艘船有。
export const flags=[8,4,2,1,5,3]
export const cards=['造纸','着色','寄出']
const has=(bits,i)=>Boolean(bits & (1<<i))
const indices=bits=>boats.map((_,i)=>i).filter(i=>has(bits,i))
export function design(id){
  const d=designs.find(x=>x.id===id)
  if(!d)throw RangeError('未知场景')
  return d
}
export function start(id,variant=0){
  design(id)
  if(![0,1].includes(variant))throw RangeError('未知档位')
  const common={id,variant,turn:0}
  switch(id){
    case 'store':return {...common,max:8,cap:2+variant,wood:0,bloom:0,sent:0}
    case 'map':return {...common,max:6,cap:6+2*variant,water:6+2*variant,place:0,seen:1}
    case 'queue':return {...common,max:9,hand:'02',draw:'1012',bin:'',paper:0,tint:0,sent:0,laps:0,waste:0}
    case 'proof':return {...common,max:3+variant,pool:63,asked:0,yes:0}
    case 'pay':return {...common,max:7+3*variant,cash:5,kilns:0,warm:0,market:false,rent:0}
  }
}
export const stamps=s=>[1,3,4].filter(i=>has(s.seen,i)).length
export function split(pool,q){
  const yes=indices(pool).filter(i=>has(flags[i],q)).reduce((a,i)=>a+(1<<i),0)
  return [pool^yes,yes]
}
const costs=new Map()
// 只在两个非空结果上递归。先取较坏分支，再选保证次数最小的提问。
export function need(pool){
  if(!Number.isInteger(pool)||pool<=0||pool>63)throw RangeError('无有效候选')
  if((pool&(pool-1))===0)return 0
  if(costs.has(pool))return costs.get(pool)
  let min=Infinity
  for(let q=0;q<marks.length;q++){
    const [a,b]=split(pool,q)
    if(a&&b)min=Math.min(min,1+Math.max(need(a),need(b)))
  }
  costs.set(pool,min)
  return min
}
export function value(s){
  switch(s.id){
    case 'store':return 5*s.sent
    case 'map':return s.place===5?stamps(s):0
    case 'queue':return s.sent
    case 'proof':return indices(s.pool).length===1?1:0
    case 'pay':return s.cash
  }
}
export function actions(s){
  if(s.turn>=s.max)return []
  const row=(key,name,detail,ok=true)=>({key,name,detail,ok})
  switch(s.id){
    case 'store':{
      const free=s.cap-s.wood-s.bloom
      return [row(0,'捞木','+'+Math.min(2,free)+' 木',free>0),row(1,'采花','+1 花',free>0),
        row(2,'装盒','+5 邮票',s.wood>0&&s.bloom>0),row(3,'腾空',free<s.cap?'退 1 '+(s.wood?'木':'花'):'已空',free<s.cap)]
    }
    case 'map':{
      if(s.place===5||s.water<2)return []
      return edges.filter(e=>e.includes(s.place)).map(e=>{
        const k=e[0]===s.place?e[1]:e[0]
        const info=k===5?(stamps(s)>=2?'带印归港':'还缺岛印'):has(s.seen,k)?'走回旧路':k===2?'实补 '+Math.min(4,s.cap-s.water+2)+' 水':'取 1 印'
        return row(k,ports[k],info,k!==5||stamps(s)>=2)
      }).sort((a,b)=>a.key-b.key)
    }
    case 'queue':return Array.from(s.hand,(c,i)=>row(i,(i?'右 · ':'左 · ')+cards[c],
      c==='0'?'+1 纸':c==='1'?(s.paper?'纸换彩笺':'缺纸 · 空转'):(s.tint?'寄出彩笺':'缺彩笺 · 空转')))
    case 'proof':{
      if(value(s))return []
      return marks.map((mark,q)=>{
        const [a,b]=split(s.pool,q)
        return row(q,mark+'？',has(s.asked,q)?'已问':a&&b?'有 '+indices(b).length+' / 无 '+indices(a).length:'没有新信息',!!(a&&b))
      })
    }
    case 'pay':return [row(0,'摆摊',s.market?'+1 币':'+4 币'),row(1,'寄售','+2 币'),row(2,'开窑','−5 币',s.kilns+s.warm<2&&s.cash>=5)]
  }
}
export function done(s){return !actions(s).some(a=>a.ok)}
export function step(s,key,answer){
  const act=actions(s).find(a=>a.key===key)
  if(!act?.ok)throw RangeError('此步不可执行')
  const next={...s,turn:s.turn+1}
  let effect=act.detail
  switch(s.id){
    case 'store':
      if(key===0)next.wood+=Math.min(2,s.cap-s.wood-s.bloom)
      if(key===1)next.bloom++
      if(key===2){next.wood--;next.bloom--;next.sent++}
      if(key===3){if(s.wood)next.wood--;else next.bloom--}
      break
    case 'map':
      next.water-=2
      if(key===2&&!has(s.seen,2))next.water=Math.min(s.cap,next.water+4)
      next.seen|=1<<key
      next.place=key
      effect='−2 水，'+effect
      break
    case 'queue':{
      const c=s.hand[key]
      if(c==='0')next.paper++
      else if(c==='1'&&s.paper){next.paper--;next.tint++}
      else if(c==='2'&&s.tint){next.tint--;next.sent++}
      else next.waste++
      if(!next.draw){
        next.draw=s.variant?Array.from(s.bin).reverse().join(''):s.bin
        next.bin=''
        next.laps++
        effect+='，回流第 '+next.laps+' 次'
      }
      const drawn=next.draw[0]
      next.hand=key===0?drawn+s.hand[1]:s.hand[0]+drawn
      next.draw=next.draw.slice(1)
      next.bin+=c
      break
    }
    case 'proof':{
      if(!Number.isInteger(answer)||answer<0||answer>=boats.length||!has(s.pool,answer))throw RangeError('证词矛盾')
      const yes=has(flags[answer],key)
      next.pool=split(s.pool,key)[+yes]
      next.asked|=1<<key
      if(yes)next.yes|=1<<key
      effect=(yes?'有':'无')+'，剩 '+indices(next.pool).length+' 艘'
      break
    }
    case 'pay':{
      const trade=key===2?-5:key===1?2:s.market?1:4
      const income=2*s.kilns
      next.cash+=income+trade
      next.rent+=income
      next.market=key===0
      next.kilns+=s.warm
      next.warm=+(key===2)
      effect+='，窑收 '+income+'，余 '+next.cash
      break
    }
  }
  return {state:next,label:act.name,effect}
}
export function replay(id,variant,path,answer=4){
  let state=start(id,variant)
  const events=[]
  for(const key of path){
    const turn=step(state,key,answer)
    events.push(turn)
    state=turn.state
  }
  return {state,events}
}
const memo=new Map()
// 返回最多可得分，或推理局最少还需几问才能保证确认。后者不读答案。
export function plan(s){
  if(s.id==='proof'){
    const branches=actions(s).filter(x=>x.ok).map(x=>{
      const [a,b]=split(s.pool,x.key)
      return {key:x.key,result:1+Math.max(need(a),need(b))}
    })
    const result=need(s.pool)
    return {result,best:branches.filter(x=>x.result===result).map(x=>x.key),branches}
  }
  const signature=JSON.stringify(s)
  if(memo.has(signature))return memo.get(signature)
  const branches=actions(s).filter(a=>a.ok).map(a=>({key:a.key,result:plan(step(s,a.key).state).result}))
  const result=branches.length?Math.max(...branches.map(x=>x.result)):value(s)
  const info={result,best:branches.filter(x=>x.result===result).map(x=>x.key),branches}
  memo.set(signature,info)
  return info
}

// 原始动作序列保留。换档只重放仍然合法的前缀，不代选也不跳过。
export function resume(id,variant,path,answer=4){
  let state=start(id,variant)
  const events=[]
  for(const key of path){
    if(!actions(state).some(a=>a.ok&&a.key===key))break
    const evt=step(state,key,answer)
    state=evt.state
    events.push(evt)
  }
  return {state,events,blocked:events.length<path.length?events.length+1:null}
}
export function status(s){
  switch(s.id){
    case 'store':return '木 '+s.wood+' · 花 '+s.bloom+' · 邮票 '+value(s)
    case 'map':return ports[s.place]+' · 水 '+s.water+' · 岛印 '+stamps(s)+'/3'
    case 'queue':return '纸 '+s.paper+' · 彩笺 '+s.tint+' · 寄出 '+s.sent+' · 空转 '+s.waste
    case 'proof':return value(s)?'核验成功 · '+boats[indices(s.pool)[0]]:'剩 '+indices(s.pool).length+' 艘 · 需 '+need(s.pool)+' 问才稳妥'
    case 'pay':return '现金 '+s.cash+' · 窑收累计 '+s.rent+' · 明日窑收 '+2*s.kilns
  }
}
export const pairs=[
  {id:'store',variant:1,a:'03120312',b:'01210212',otherWhy:'A 腾空再放花，能送出两盒。B 第二步仓满，原样切回大仓可以恢复全程。',why:'拿两根木后，第三格要留给花。腾空两次会少装一盒。换小仓后 B 路第二步已放不进花。'},
  {id:'map',variant:0,a:'2134',b:'12345',extendedA:'21345',otherWhy:'水袋加大后，先到绿泉也能带齐三枚归港。A 没有余水，B 还留两格。',why:'先补水会溢出两格。两条路都拿到三枚印，B 第二站补水才够回港。'},
  {id:'queue',variant:0,a:'000100011',b:'000100001',why:'只在第八手换边。改成后弃先回，两条路线的名次会互换，九手的最高分仍是三分。'},
  {id:'proof',variant:0,a:'301',b:'012',extendedA:'3012',otherWhy:'A 先问星徽，第四问才确定。B 先拆成两组，三问已确认。',why:'同一封信，先查稀有星徽会把五条可能留给两问。运气好可以一步认出，但不能保证。'},
  {id:'pay',variant:0,a:'0202010',b:'0201010',extendedA:'0202010101',extendedB:'0201010101',otherWhy:'两条路线都接着寄售、摆摊、寄售。第十天两窑赚到 45 币，单窑只有 42 币，名次交换。',why:'第四日多开一座窑，七日内只带来四币额外窑收，还会错过寄售。延长营业后再看回本。'}
]

export function example(id,variant,side){
  const spec=pairs.find(e=>e.id===id)
  if(!spec||!['a','b'].includes(side))throw RangeError('未知示例')
  const raw=(variant!==spec.variant&&spec['extended'+side.toUpperCase()])||spec[side]
  const path=Array.from(raw,Number)
  return {path,...resume(id,variant,path,4)}
}
