// 三个独立实验只接收公开按键，轨迹是唯一可变输入。数值为造场自定。
export const experiments={
  stock:{
    title:'备货',heading:'先接大单，钱够周转吗？',
    intro:'初始 5 币、空仓。仓位 2 份，进货立刻扣款。小单用 1 份换 4 币，大单用 2 份换 7 币。先交大单再加 2 币。两单各交一次。',
    actions:{buy:'进 1 份',small:'交小单',large:'交大单'},
    pairs:['每份 2 币','每份 3 币'],
    demos:[['先交大单',['buy','buy','large','buy','small']],['小单先回款',['buy','small','buy','buy','large']]],
    note:'两边都收同一串动作。进货被拒不会扣款，可先交小单回笼 4 币。'
  },
  proof:{
    title:'证物',heading:'这件包裹该送到哪站？',
    intro:'三站只收特定印色和班次。查看印章与票根，再选退件站。右侧要求查齐两件，拒绝后保留已查线索。',
    actions:{seal:'查印章',ticket:'看票根',bridge:'桥头',bay:'西湾',hill:'山门'},
    pairs:['只核目的站','还需两件证物'],
    demos:[['先猜再补证',['seal','bay']],['查齐但投错',['seal','ticket','bridge']]],
    note:'试着重复查同一件。已查件数不会上升。已经完成的一边不会再次投递。'
  },
  gate:{
    title:'节拍',heading:'踩准了拍子，为什么没过门？',
    intro:'正拍在门心左侧 60 厘米，向右每秒移动 5 米。按下时必须在正拍前后 90 毫秒内。右侧还要进入门心两侧各 30 厘米的区域，含边缘。',
    actions:{tap:'按此时差试过门'},
    pairs:['只看时间','同时看时间与位置'],
    demos:[['正拍',[0]],['刚进门',[60]],['到门心',[120]]],
    note:'每次单独重放同一扇门。负值表示早按，正值表示晚按。演练用指定事件时刻，不测实体按键或音频延迟。'
  }
}
export const stations={bridge:['蓝','早'],bay:['蓝','晚'],hill:['红','晚']}
const proof=['蓝','晚']
const stockStart={coins:5,units:0,small:false,large:false}
const proofStart={seal:false,ticket:false}
function changeStock(state,action,cost){
  if(action==='buy'){
    if(state.large&&state.units===1)return [state,'余下一单已备齐']
    if(state.units===2)return [state,'仓满了，先交一单']
    if(state.coins<cost)return [state,'缺 '+(cost-state.coins)+' 币，先交小单']
    return [{...state,coins:state.coins-cost,units:state.units+1},'入库 1 份，扣 '+cost+' 币']
  }
  if(state[action])return [state,'这一单已交，不能重复领款']
  const need=action==='small'?1:2
  if(state.units<need)return [state,'缺 '+(need-state.units)+' 份，尚未交单']
  const amount=action==='small'?4:state.small?7:9
  return [{...state,[action]:true,units:state.units-need,coins:state.coins+amount},'交付 '+need+' 份，收到 '+amount+' 币']
}
function checkItem(state,action,strict){
  if(action==='seal'||action==='ticket'){
    if(state[action])return [state,'已经看过，仍是同一件证物']
    return [{...state,[action]:true},action==='seal'?'印章是蓝色':'票根写着晚班']
  }
  const missing=[!state.seal&&'印章',!state.ticket&&'票根'].filter(Boolean)
  if(strict&&missing.length)return [state,'请先检查'+missing.join('和')]
  if(!stations[action].every((v,i)=>v===proof[i]))return [state,'目的站不符，已查记录保留']
  return [{...state,delivered:action},'目的站相符，退件已签收']
}
export function gateAt(ms){
  if(!Number.isInteger(ms)||ms< -180||ms>180)throw RangeError('时差必须为 −180 到 180 的整数毫秒')
  // 在同一个输入时间上求位置，使用半厘米定点量避免边界取整。
  const x2=ms-120
  const time=Math.abs(ms)<=90,space=Math.abs(x2)<=60
  return {ms,cm:x2/2,time,space,passBoth:time&&space}
}
function play(key,side,inputs){
  let state=key==='stock'?{...stockStart}:{...proofStart}
  let won=false
  const log=[]
  if(key==='gate'){
    if(!inputs.length)return {state:null,log,won:false}
    for(const input of inputs){
      const g=gateAt(input)
      state=g
      won=g.time&&(!side||g.space)
      const reasons=[!g.time&&'拍外',side&&!g.space&&'门外'].filter(Boolean)
      log.push({input,ok:won,why:won?'通过':reasons.join('、')})
    }
    return {state,log,won}
  }
  for(const input of inputs){
    if(!Object.hasOwn(experiments[key].actions,input))throw RangeError('动作无效')
    if(won){log.push({input,ok:false,why:'已完成',locked:true});continue}
    const [next,why]=key==='stock'?changeStock(state,input,side?3:2):checkItem(state,input,side)
    log.push({input,ok:next!==state,why})
    state=next
    won=key==='stock'?state.small&&state.large:!!state.delivered
  }
  return {state,won,log}
}
export function replay(key,inputs=[]){
  if(!Object.hasOwn(experiments,key)||!Array.isArray(inputs))throw TypeError('未知实验或轨迹')
  return [play(key,false,inputs),play(key,true,inputs)]
}
