// Deterministic shift simulator. The caller advances simulated seconds, continuously or by turns.
// Ledger values are non-negative integer units. A failed transaction changes nothing.
;(() => {
  const {check}=globalThis.ZC
  const natural=n=>Number.isSafeInteger(n)&&n>=0&&n<=100000000
  const id=s=>typeof s==='string'&&s.length<=64&&/^[\p{L}\p{N}_-]+$/u.test(s)&&!Object.hasOwn(Object.prototype,s)&&s!=='prototype'
  function market(options) {
    const {stock={},cash=0,duration,recipes=[],orders=[],events=[],target=0,goalOrders=0,stations=1,earlyClose=false}=structuredClone(options)
    const validTime=t=>Number.isFinite(t)&&t>=0&&t<=86400
    const validBag=(o,empty=false,zeros=false)=>o&&Object.getPrototypeOf(o)===Object.prototype&&(empty||Object.keys(o).length>0)&&Object.entries(o).every(([k,v])=>id(k)&&natural(v)&&(zeros||v>0))
    check(validBag(stock,true,true)&&natural(cash)&&natural(target)&&natural(goalOrders),'bad stock or targets')
    check(validTime(duration)&&duration>0&&natural(stations)&&stations>0&&stations<=50,'invalid duration or station count')
    for (const a of [orders,events,recipes]) check(Array.isArray(a)&&new Set(a.map(v=>v.id)).size===a.length&&a.every(v=>id(v.id)),'duplicate id or invalid collection')
    check(orders.length&&goalOrders<=orders.length&&(goalOrders||target),'missing or impossible objective')
    for(const r of recipes){
      check(validBag(r.takes||{},true)&&validBag(r.gives)&&natural(r.cost??0)&&validTime(r.seconds??0),'invalid recipe '+r.id)
      check(Object.keys(r.takes||{}).length||r.cost||r.seconds,'unlimited free recipe')
    }
    for(const o of orders)check(validBag(o.need)&&natural(o.price)&&natural(o.deposit??0)&&(o.deposit??0)<=o.price&&validTime(o.at??0)&&(o.at??0)<duration&&(o.ttl==null||validTime(o.ttl)&&o.ttl>0),'invalid order '+o.id)
    for(const e of events)check(validTime(e.at)&&e.at<=duration&&validBag(e.add||{},true)&&natural(e.income??0)&&natural(e.cost??0),'invalid event '+e.id)
    const eps=1e-8
    const reject=reason=>({ok:false,reason})
    const due=(o)=>Math.min(duration,(o.at??0)+(o.ttl??duration))
    let s,log,done,missed,fired,opened
    const ready=o=>!done.has(o.id)&&!missed.has(o.id)&&(o.at??0)<=s.time+eps&&s.time+eps<due(o)
    const reached=()=>s.cash-s.deposits>=target&&done.size>=goalOrders
    function record(type,detail={}){ const event={type,at:s.time,...detail};log.push(event);return event }
    function can(bag={}){return Object.entries(bag).every(([k,v])=>Object.hasOwn(s.stock,k)&&s.stock[k]>=v)}
    function mutate(bag={},sign=1){
      for(const [k,v] of Object.entries(bag))s.stock[k]=(s.stock[k]||0)+sign*v
    }
    const state=()=>structuredClone({...s,earnedCash:s.cash-s.deposits,duration,target,goalOrders,stations,
      active:orders.filter(ready).map(o=>({...o,until:due(o),available:can(o.need)})),
      served:[...done],missed:[...missed],reached:reached()})
    function finish(reason) {
      s.status=reason!=='debt'&&reached()?'won':'lost'
      s.reason=reason;record(s.status,{cash:s.cash,count:done.size,reason})
    }
    function milestones(){
      for(const j of s.jobs)if(j.end<=s.time+eps){
        mutate(j.gives);record('ready',{id:j.id})
      }
      s.jobs=s.jobs.filter(j=>j.end>s.time+eps)
      for(const e of events)if(e.at<=s.time+eps&&!fired.has(e.id)){
        fired.add(e.id);mutate(e.add);s.cash+=(e.income||0)-(e.cost||0)
        record('event',{id:e.id})
        if(s.cash<0){finish('debt');return}
      }
      for(const o of orders){
        if(ready(o)&&!opened.has(o.id)){
          opened.add(o.id);record('arrive',{id:o.id})
          if(o.deposit){s.cash+=o.deposit;s.deposits+=o.deposit;record('deposit',{id:o.id,amount:o.deposit})}
        }
        if(!done.has(o.id)&&!missed.has(o.id)&&s.time+eps>=due(o)){
          missed.add(o.id);record('expire',{id:o.id})
          if(o.deposit&&opened.has(o.id)){
            s.cash-=o.deposit;s.deposits-=o.deposit
            record('refund',{id:o.id,amount:o.deposit})
          }
        }
      }
      // Settle all orders at the same instant together, regardless of their input order.
      if(s.cash<0){finish('debt');return}
      if(s.time+eps>=duration)finish('time')
      else if(earlyClose&&reached())finish('goal')
    }
    function reset(){
      s={status:'playing',reason:'',time:0,stock:{...stock},cash,jobs:[],sales:0,spent:0,deposits:0}
      log=[];done=new Set();missed=new Set();opened=new Set();fired=new Set()
      milestones()
      check(s.status==='playing'&&!reached(),'already closed or solved')
      return state()
    }
    function craft(recipeId) {
      if (s.status!=='playing')return reject('closed')
      const r=recipes.find(r=>r.id===recipeId)
      if(!r)return reject('unknown')
      if(r.seconds&&s.jobs.length>=stations)return reject('busy')
      if((r.cost||0)>s.cash)return reject('funds')
      if(!can(r.takes))return reject('stock')
      mutate(r.takes,-1);s.cash-=r.cost||0;s.spent+=r.cost||0
      record('craft',{id:r.id})
      if(r.seconds)s.jobs.push({id:r.id,start:s.time,end:s.time+r.seconds,gives:r.gives})
      else {mutate(r.gives);record('ready',{id:r.id})}
      return {ok:true,id:r.id}
    }
    function serve(orderId, offered) {
      if(s.status!=='playing')return reject('closed')
      const o=orders.find(o=>o.id===orderId)
      if(!o||!ready(o))return reject('inactive')
      if(offered!==undefined&&(!validBag(offered)||Object.keys(offered).length!==Object.keys(o.need).length||Object.entries(o.need).some(([k,v])=>offered[k]!==v)))return reject('wrong')
      if(!can(o.need))return reject('stock')
      mutate(o.need,-1)
      const balance=o.price-(o.deposit||0)
      s.cash+=balance;s.deposits-=o.deposit||0;s.sales+=o.price;done.add(o.id)
      record('served',{id:o.id,price:o.price,balance})
      if(earlyClose&&reached())finish('goal')
      return {ok:true,id:o.id,price:o.price,balance}
    }
    function advance(seconds) {
      check(validTime(seconds),'invalid time increment')
      const end=Math.min(duration,s.time+seconds)
      const times=[end,...events.map(e=>e.at),...orders.flatMap(o=>[o.at||0,due(o)]),...s.jobs.map(j=>j.end)]
      for(const t of [...new Set(times)].sort((a,b)=>a-b)){
        if(s.status!=='playing')break
        if(t<=s.time||t>end)continue
        s.time=t;milestones()
      }
      return s.status
    }
    function drain(){const events=log;log=[];return events}
    reset()
    return Object.freeze({state,reset,craft,serve,advance,drain})
  }
  globalThis.ZC.market=market
})()
