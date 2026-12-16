// One step is a committed action. A van arrives BEFORE the action at its due step.
// The automatic pickup consumes leftovers AFTER it. No wall-clock deadlines.
export function makeLunch(delay=2){
  if(![1,2,3].includes(delay))throw RangeError('运输须为 1、2 或 3 步')
  const guests=[
    [1,1,1,1,'团子','bunny'],[2,1,3,2,'松糕','bear'],
    [1,3,4,2,'豆沙','panda'],[2,4,6,3,'栗栗','fox'],
    [1,6,7,1,'小满','duck'],[2,8,9,2,'布丁','bunny']
  ].map(([slot,from,due,need,name,face],id)=>({id,slot,from,due,need,name,face,
    dish:['','橘子杯','鲜榨汁','分享壶'][need],pay:[0,3,5,8][need]}))
  const supplies={a:{amount:2,price:3,name:'小篮'},s:{amount:4,price:5,name:'大筐'}}
  const goal={steps:9,orders:5,funds:15,capacity:6}
  let step,fruit,funds,sold,history,served,van
  function reset(){
    step=1;fruit=2;funds=4;sold=0;van=null;history=[];served=[]
  }
  reset()
  const waiting=()=>guests.filter(g=>g.from<=step&&g.due>=step&&!served.includes(g.id))
  function reason(key){
    if(step>goal.steps)return '已经打烊，重新开市再试。'
    if(key==='-')return ''
    if(key==='1'||key==='2'){
      const g=waiting().find(g=>String(g.slot)===key)
      if(!g)return '这个窗口暂时无人等餐。'
      return fruit<g.need?'还差 '+(g.need-fruit)+' 颗橘子。'+(van?'第 '+van.due+' 步到货。':'可以先备货。'):''
    }
    if(key!=='a'&&key!=='s')return '没有这项操作。'
    const batch=supplies[key]
    if(van)return '补货车第 '+van.due+' 步到，卸货后才能再订。'
    if(step+delay>goal.steps)return '打烊前来不及到货。'
    if(funds<batch.price)return '还差 '+(batch.price-funds)+' 币，先出餐回款。'
    if(fruit+batch.amount>goal.capacity)return '果架只装 6 颗，先出餐腾位置。'
    return ''
  }
  function snapshot(){
    const done=step>goal.steps
    return {step:Math.min(step,goal.steps),delay,fruit,funds,sold,van:van&&{...van},goal:{...goal},
      status:!done?'playing':sold>=goal.orders&&funds>=goal.funds?'won':'lost',
      counters:[1,2].map(slot=>{
        const g=guests.find(g=>g.slot===slot&&g.due>=step&&!served.includes(g.id))
        return g&&{...g,ready:g.from<=step}
      }),history:history.map(h=>({...h})),supplies:{a:{...supplies.a},s:{...supplies.s}},
      reasons:Object.fromEntries(['1','2','a','s','-'].map(key=>[key,reason(key)]))}
  }
  function act(key){
    const why=reason(key)
    if(why)return {ok:false,why}
    const info={key,step,fruitBefore:fruit,fundsBefore:funds,action:'等一步',info:'等了一步',pickup:null,missed:'',arrival:0}
    if(key==='1'||key==='2'){
      const g=waiting().find(g=>String(g.slot)===key)
      fruit-=g.need;funds+=g.pay;sold++;served.push(g.id)
      info.action=g.name+' · '+g.dish
      info.info=g.name+'取餐，+'+g.pay+' 币'
    }else if(key!=='-'){
      const b=supplies[key]
      funds-=b.price
      van={due:step+delay,amount:b.amount}
      info.action='订'+b.name
      info.info='订'+b.name+'，−'+b.price+' 币'
    }
    if(step%3===0){
      info.pickup=fruit>0
      if(info.pickup){fruit--;funds+=3;sold++}
    }
    info.missed=waiting().filter(g=>g.due===step).map(g=>g.name).join('、')
    Object.assign(info,{fruit,funds,sold})
    step++
    if(van?.due===step){
      fruit+=van.amount
      info.arrival=van.amount
      van=null
    }
    history.push(info)
    return {ok:true,entry:{...info}}
  }
  function undo(){
    const keys=history.slice(0,-1).map(h=>h.key)
    reset()
    keys.forEach(act)
  }
  return {snapshot,act,reset,undo}
}

// Public replay for tests and receipts. Invalid orders don't silently become waits.
export function replay(factory,delay,keys){
  const game=factory(delay)
  for(const key of keys){
    const event=game.act(key)
    if(!event.ok)return {rejected:event.why,at:game.snapshot().step,...game.snapshot()}
  }
  return game.snapshot()
}
