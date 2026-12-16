// This factory is also serialized into the offline edition. No ambient data or storage.
export function marketEngine(){
  const crowds={
    fair:{name:'游园会',description:'6 位客人，常要 2～3 果',rows:[
      [1,1,1,1,3,'团子','bunny'],[2,1,3,2,7,'松糕','bear'],
      [1,3,4,2,7,'豆沙','panda'],[2,4,6,3,10,'栗栗','fox'],
      [1,6,7,1,3,'小满','duck'],[2,8,9,2,7,'布丁','bunny']]},
    school:{name:'放学路',description:'8 位客人，多买单果杯',rows:[
      [1,1,1,1,3,'团子','bunny'],[2,1,2,1,3,'小满','duck'],
      [1,3,3,2,7,'松糕','bear'],[2,4,5,1,5,'豆沙','panda'],
      [1,5,6,1,3,'栗栗','fox'],[2,6,7,2,7,'布丁','bunny'],
      [1,7,8,1,3,'豆苗','bear'],[2,8,9,1,5,'糖糖','duck']]}
  }
  const goals={
    lunch:{name:'试营业',orders:5,funds:16},
    volume:{name:'多接单',orders:6,funds:15},
    capital:{name:'攒新车',orders:5,funds:24}
  }
  const configKeys=['crowd','delay','goal']
  function marketConfig(input={}){
    if(!input||typeof input!=='object'||![null,Object.prototype].includes(Object.getPrototypeOf(input)))
      throw TypeError('请传入经营配置对象')
    const out={crowd:'fair',delay:2,goal:'lunch'}
    for(const key of Reflect.ownKeys(input)){
      if(!configKeys.includes(key))throw TypeError('经营配置仅支持 crowd、delay、goal')
      const d=Object.getOwnPropertyDescriptor(input,key)
      if(!d.enumerable||!('value' in d))throw TypeError('配置必须为普通数据')
      out[key]=d.value
    }
    if(!Object.keys(crowds).includes(out.crowd)||![1,2,3].includes(out.delay)||!Object.keys(goals).includes(out.goal))
      throw RangeError('未知客流、运输步数或经营目标')
    return Object.freeze(out)
  }
  function describe(input){
    const {crowd,delay,goal}=marketConfig(input)
    const c=crowds[crowd]
    return {name:c.name,description:c.description,delay,goal:{...goals[goal],steps:9,capacity:6},
      guests:c.rows.map(([slot,from,due,need,budget,name,face],id)=>({
        slot,from,due,need,budget,name,face,id,dish:['','橘子杯','鲜榨汁','分享壶'][need],base:[0,3,5,8][need]
      }))}
  }
  function createMarket(input){
    const config=marketConfig(input),{delay}=config
    const {goal,guests}=describe(config)
    const supplies={a:{amount:2,price:3,name:'小篮'},s:{amount:4,price:5,name:'大筐'}}
    let step,fruit,funds,sold,history,gone,van,markup
    function reset(){
      step=1;fruit=2;funds=4;sold=0;van=null;history=[];gone=0;markup=0
    }
    reset()
    function pricing(value){
      if(value!==0&&value!==2)throw RangeError('每单只能按原价或加 2 币')
      if((step>9||step%3!==1)&&value!==markup)throw RangeError('本轮已锁价，下轮开始时可改')
    }
    const guestAt=slot=>guests.find(g=>g.slot===slot&&g.due>=step&&!(gone&(1<<g.id)))
    const ready=g=>g&&g.from<=step
    const refuses=(g,value)=>g.base+value>g.budget
    function reason(key,value){
      if(step>goal.steps)return '已经打烊。'
      if(key==='-')return ''
      if(key==='1'||key==='2'){
        const g=guestAt(Number(key))
        if(!ready(g))return '这个窗口暂时无人等餐。'
        if(refuses(g,value))return '' // Quoting an unaffordable price spends a step.
        return fruit<g.need?'还差 '+(g.need-fruit)+' 果。'+(van?'第 '+van.due+' 步到货。':'可以先备货。'):''
      }
      if(key!=='a'&&key!=='s')return '没有这项操作。'
      const batch=supplies[key]
      if(van)return '车第 '+van.due+' 步到，卸货后才能再订。'
      if(step+delay>goal.steps)return '打烊前来不及到货。'
      if(funds<batch.price)return '还差 '+(batch.price-funds)+' 币，先出餐回款。'
      if(fruit+batch.amount>goal.capacity)return '果架只装 6 颗，先出餐腾位置。'
      return ''
    }
    function snapshot(value=markup){
      pricing(value)
      const done=step>goal.steps
      return {config,step:Math.min(step,goal.steps),delay,fruit,funds,sold,van:van&&{...van},goal:{...goal},
        status:!done?'playing':sold>=goal.orders&&funds>=goal.funds?'won':'lost',
        markup:value,canPrice:!done&&step%3===1,
        counters:[1,2].map(slot=>{
          const g=guestAt(slot)
          return g&&{...g,ready:ready(g),pay:g.base+value,refuses:refuses(g,value)}
        }),history:history.map(h=>({...h})),supplies:{a:{...supplies.a},s:{...supplies.s}},
        reasons:Object.fromEntries(['1','2','a','s','-'].map(key=>[key,reason(key,value)]))}
    }
    function act(key,value=markup){
      try{pricing(value)}catch(e){return {ok:false,why:e.message}}
      const why=reason(key,value)
      if(why)return {ok:false,why}
      markup=value
      const h={key,step,markup,fruitBefore:fruit,fundsBefore:funds,action:'等一步',info:'等了一步',
        pickup:null,refused:'',missed:'',arrival:0,paid:0,prepaid:0,quote:0,buyer:''}
      if(key==='1'||key==='2'){
        const g=guestAt(Number(key))
        h.buyer=g.name;h.quote=g.base+markup
        if(refuses(g,markup)){
          h.action='报价 '+h.quote
          h.info='报价 '+h.quote+' 币，超出预算'
        }else{
          fruit-=g.need;funds+=h.quote;sold++;gone|=1<<g.id
          h.action=g.name+' +'+h.quote
          h.info=g.name+'取餐，−'+g.need+' 果，+'+h.quote+' 币'
          h.paid=h.quote
        }
      }else if(key!=='-'){
        const b=supplies[key]
        funds-=b.price
        van={due:step+delay,amount:b.amount}
        h.action='订'+b.name+' −'+b.price
        h.info='预付 '+b.price+' 币，第 '+van.due+' 步到 '+b.amount+' 果'
        h.prepaid=b.price
      }
      // Everyone sees the posted price, not only the diner we served.
      const refused=[],missed=[]
      for(const g of guests){
        if(g.from>step||g.due<step||(gone&(1<<g.id)))continue
        if(refuses(g,markup)){refused.push(g.name);gone|=1<<g.id}
        else if(step===g.due){missed.push(g.name);gone|=1<<g.id}
      }
      h.refused=refused.join('、')
      h.missed=missed.join('、')
      if(step%3===0){
        h.pickup=fruit>0
        if(h.pickup){fruit--;funds+=3;sold++}
      }
      Object.assign(h,{fruit,funds,sold})
      step++
      if(van?.due===step){
        fruit+=van.amount;h.arrival=van.amount;van=null
      }
      history.push(h)
      return {ok:true,entry:{...h}}
    }
    function undo(){
      const keep=history.slice(0,-1)
      reset()
      for(const h of keep)act(h.key,h.markup)
    }
    return {snapshot,act,reset,undo}
  }
  function replay(config,keys,prices=[0,0,0]){
    if(!Array.isArray(prices)||prices.length!==3||![0,1,2].every(i=>[0,2].includes(prices[i])))
      throw TypeError('三轮各选 0 或 2')
    const game=createMarket(config)
    let i=0
    for(const k of keys){
      const event=game.act(k,prices[Math.min(2,Math.floor(i/3))])
      if(!event.ok)return {rejected:event.why,at:i+1,...game.snapshot()}
      i++
    }
    return game.snapshot()
  }
  return {marketConfig,createMarket,describe,replay}
}
export const {marketConfig,createMarket,describe,replay}=marketEngine()
