// All trading, locking, delivery, pickup and settlement use the public market16 engine.
// The only restriction here is a question for the first turn: quote the first diner.
export function decisionDay(engine){
  const {createMarket,describe,marketConfig}=engine()
  const titles={capital:'多赚每单',volume:'尽量不漏单'}
  function config(goal){
    if(!['capital','volume'].includes(goal))throw RangeError('请选择经营目标')
    return marketConfig({crowd:'fair',delay:2,goal})
  }
  function spec(goal){return {...describe(config(goal)),title:titles[goal]}}
  function other(goal){config(goal);return goal==='capital'?'volume':'capital'}
  function start(goal){
    const setup=config(goal),shop=createMarket(setup)
    function choose(key,price){
      if(!shop.snapshot().history.length&&(key!=='1'||![0,2].includes(price)))
        return {ok:false,why:'先给团子报一次价。'}
      return shop.act(key,price)
    }
    // Replay only the player's orders. Change just the first three-step price.
    function compare(){
      const actual=shop.snapshot(),log=actual.history
      if(!log.length)return null
      function first(markup){
        const day=createMarket(setup)
        const event=day.act('1',markup).entry
        const s=day.snapshot()
        return {quote:event.quote,paid:event.paid,fruit:s.fruit,funds:s.funds,sold:s.sold,
          bearPrice:s.counters[1].pay,sale:!s.reasons['2'],crate:!s.reasons.s}
      }
      const p=log[0].markup,opposite=2-p
      const alt=createMarket(setup)
      let blocked=null
      for(const h of log){
        const result=alt.act(h.key,h.step<=3?opposite:h.markup)
        if(!result.ok){blocked={step:h.step,action:h.buyer?'点 '+h.key+' 号窗口':h.action,reason:result.why};break}
      }
      return {here:first(p),there:first(opposite),blocked,alternate:alt.snapshot()}
    }
    // A one-step hint is computed only on request in a different instance.
    // If every continuation fails, locate the last recoverable prefix. Never auto-play.
    function rescue(){
      const log=shop.snapshot().history
      const seen=new Map()
      const simulate=createMarket(setup)
      for(const h of log)simulate.act(h.key,h.markup)
      function find(){
        const s=simulate.snapshot()
        if(s.status!=='playing')return s.status==='won'
        const code=[s.step,s.sold,s.funds,s.fruit,s.markup,s.van?.due,s.van?.amount,...s.counters.map(g=>g?.id)].join('/')
        if(seen.has(code))return seen.get(code)
        for(const price of s.canPrice?[s.markup,2-s.markup]:[s.markup]){
          const v=simulate.snapshot(price)
          for(const key of s.step===1?'1':'12sa-'){
            if(v.reasons[key]||s.step>1&&v.counters[Number(key)-1]?.refuses)continue
            const {ok,entry}=simulate.act(key,price)
            if(!ok)continue
            const works=find()
            simulate.undo()
            if(works){
              const plan={price,key,action:entry.action,step:s.step}
              seen.set(code,plan)
              return plan
            }
          }
        }
        seen.set(code,false)
        return false
      }
      for(let removed=0;removed<=log.length;removed++){
        const hint=find()
        if(hint===true)return {won:true}
        if(hint)return {removed,...hint}
        simulate.undo()
      }
      return null
    }
    return {view:shop.snapshot,choose,reset:shop.reset,undo:shop.undo,compare,rescue}
  }
  return {start,spec,other,config}
}
