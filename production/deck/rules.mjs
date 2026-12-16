// 纯回合规则，所有结算均来自手牌、账本和动作。无存储、网络或随机时钟。
export const options=Object.freeze({
  palette:Object.freeze(['dusk','mint','ink','neon']),
  pace:Object.freeze(['calm','brisk']),
  forgiving:Object.freeze([true,false]),
  target:Object.freeze([5,3,7])
})
export function paramsOf(p={}) {
  if(!p || typeof p!=='object' || Array.isArray(p) || Object.keys(p).some(k=>!Object.hasOwn(options,k))) throw Error('存在未知参数')
  return Object.fromEntries(Object.entries(options).map(([key,values])=>{
    const value=Object.hasOwn(p,key)?p[key]:values[0]
    if(!values.includes(value)) throw Error('参数不在可用范围内')
    return [key,value]
  }))
}
const card=(title,wind,fuel,bonus,art)=>Object.freeze({title,wind,fuel,bonus,art})
export const cards=Object.freeze({
  sail:card('顺风帆',3,0,0,'sail'),
  tank:card('补给桶',1,2,0,'fuel'),
  mail:card('急件袋',1,0,2,'mail'),
  wing:card('双翼帆',4,0,0,'sail'),
  lamp:card('引航灯',2,1,0,'fuel'),
  fruit:card('果香包',2,0,1,'mail'),
  whale:card('云鲸帆',5,0,0,'sail'),
  bell:card('金铃件',2,0,3,'mail'),
  flask:card('满载桶',2,3,0,'fuel'),
  sun:card('日光帆',4,0,1,'sail')
})
const rewards=[['whale','bell'],['flask','sun'],['bell','flask'],['sun','whale'],['whale','flask'],['bell','sun']]
const coast=[2,3,2,3,3,2,3]
const ridge=[5,4,5,6,4,5,6]
export const stops=Object.freeze(['月牙湾','白桦港','栖风谷','流萤岛','云桥镇','潮汐埠','日晷城'])

export function routes(s) {
  const i=Math.min(s.score,s.target-1)
  const pressure=s.params.pace==='brisk'?1:0
  return [
    {id:'near',name:'近岸',need:coast[i]+pressure,coins:2},
    {id:'far',name:'跨岭',need:ridge[i]+pressure,coins:5}
  ]
}
// 上站用帆，本次出邮袋牌可借余风多赚一枚金币。
export function relay(s,id) {
  return cards[s.ledger.at(-1)?.card]?.art==='sail' && cards[id]?.art==='mail'?1:0
}
export function preview(s,route=s.route,index=s.card) {
  if(s.phase!=='play' || !Number.isInteger(index) || !s.hand[index]) return null
  const selected=routes(s).find(x=>x.id===route)
  if(!selected) return null
  const piece=cards[s.hand[index]]
  const cost=Math.max(0,selected.need-piece.wind)
  const fuel=s.fuel+piece.fuel-cost
  const profit=selected.coins+piece.bonus+relay(s,s.hand[index])
  const coins=s.coins+profit
  const reason=fuel<0?'燃料不足':s.score+1===s.target && coins<s.goal?'金币不足':''
  return {cost,profit,coins,fuel,reason}
}

function start(params) {
  const target=params.target
  return {
    engine:'deck',params,target,goal:target*4,status:'playing',phase:'play',
    score:0,coins:0,fuel:4,retries:params.forgiving?1:0,mistakes:0,
    hand:['sail','tank','mail'],draw:['wing','lamp','fruit'],discard:[],
    offers:[],added:[],ledger:[],card:null,route:'near',reason:'',last:''
  }
}
function apply(s,action) {
  if(s.status!=='playing'||typeof action!=='string') return null
  if(s.phase==='draft') {
    const i=['pick1','pick2'].indexOf(action)
    if(i<0) return null
    const id=s.offers[i]
    s.added.push(id)
    s.draw.unshift(id)
    while(s.hand.length<3) {
      if(!s.draw.length) s.draw.push(...s.discard.splice(0))
      s.hand.push(s.draw.shift())
    }
    s.offers=[]
    s.phase='play'
    s.card=null
    s.route='near'
    s.last=cards[id].title+' 已加入手牌'
    return 'drafted'
  }
  if(action==='near' || action==='far') {
    s.route=action
    return 'route'
  }
  const index=['card1','card2','card3'].indexOf(action)
  if(index>=0) {
    s.card=index
    return 'selected'
  }
  if(action!=='send' || s.card===null) return null
  const result=preview(s)
  if(result.reason) {
    s.mistakes++
    if(s.retries>0) {
      s.retries--
      s.last=result.reason+'，这次不扣资源，请重选'
      s.card=null
      return 'retry'
    }
    s.status='lost'
    s.phase='ended'
    s.reason=result.reason
    return 'lost'
  }
  const id=s.hand[s.card]
  s.ledger.push({stop:stops[s.score],route:s.route,card:id,relay:relay(s,id),profit:result.profit,fuel:result.fuel})
  s.fuel=result.fuel
  s.coins=result.coins
  s.score++
  s.last='送达'+stops[s.score-1]+'，收入 '+result.profit+' 金币'
  // 已用的一张先入弃牌堆，未用的按原顺序入堆。抽空后按该顺序循环。
  s.discard.push(...s.hand.splice(s.card,1),...s.hand.splice(0))
  s.card=null
  if(s.score===s.target) {
    s.status='won'
    s.phase='ended'
    return 'won'
  }
  s.phase='draft'
  s.offers=[...rewards[s.score-1]]
  return 'delivered'
}

export function createGame(params) {
  const config=paramsOf(params)
  let state=start(config)
  return {
    input:action=>apply(state,action),
    snapshot:()=>structuredClone(state),
    reset(){state=start(config)}
  }
}
