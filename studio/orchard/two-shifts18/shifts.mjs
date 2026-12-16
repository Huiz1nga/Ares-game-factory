// Two independent nine-step ledgers. Only a delivery time and an evening
// reservation survive overnight. All sales and pickup events run through market16.
export function twoShifts(marketEngine){
  const {createMarket,describe}=marketEngine()
  const first={crowd:'fair',delay:2,goal:'lunch'}
  const returning=describe(first).guests.filter(g=>['小满','松糕'].includes(g.name))
  let phase,dayOne,dayTwo,quote,original,revised
  function reset(){
    phase='today'
    dayOne=createMarket(first)
    dayTwo=null
    quote=original=null
    revised=false
  }
  reset()
  function offer(price){
    if(price!==3&&price!==5)throw RangeError('只可报 3 币或 5 币')
    const buyer=returning.find(g=>g.name==='小满')
    const accepted=price<=buyer.budget
    const config={crowd:accepted?'school':'fair',delay:dayOne.snapshot().status==='won'?1:2,goal:'volume'}
    const group=describe(config)
    const lead=group.guests.find(g=>g.slot===2&&g.from===1)
    return {price,accepted,config,lead,group:group.name,visitors:group.guests.length}
  }
  function historyAtNight(){
    const h=dayOne.snapshot().history
    return returning.map(g=>{
      const sale=h.find(t=>t.buyer===g.name&&t.paid)
      const declined=h.some(t=>t.refused.includes(g.name))
      return {...g,today:sale?'买过，付 '+sale.paid+' 币':declined?'嫌贵离开':'等到超时'}
    })
  }
  function decide(value){
    if(phase!=='evening'||![3,5].includes(value))return false
    original=quote=value
    phase='review'
    return true
  }
  function change(){
    if(phase!=='review'||revised)return false
    revised=true
    quote=8-quote
    return true
  }
  function advance(){
    if(phase!=='review')return false
    dayTwo=createMarket(offer(quote).config)
    phase='tomorrow'
    return true
  }
  const locked=()=>phase==='tomorrow'&&dayTwo.snapshot().step<=3
  function act(key,price){
    if(phase!=='today'&&phase!=='tomorrow')return {ok:false,why:'当前不在营业。'}
    if(locked()&&price!==undefined&&price!==0)return {ok:false,why:'早班按预订价，第 4 步才能调价。'}
    const day=dayTwo||dayOne
    const result=day.act(key,price)
    if(result.ok&&result.entry.step===9)phase=dayTwo?'closed':'evening'
    return result
  }
  function undo(){
    if(!['today','tomorrow','closed'].includes(phase))return false
    const day=dayTwo||dayOne
    if(!day.snapshot().history.length)return false
    day.undo()
    phase=dayTwo?'tomorrow':'today'
    return true
  }
  function retry(){
    if(phase!=='closed')return false
    dayTwo.reset()
    phase='tomorrow'
    return true
  }
  function view(price){
    const active=dayTwo||dayOne
    const s=active.snapshot(locked()?0:price)
    if(locked())s.canPrice=false
    return {phase,day:dayTwo?2:1,s,quote,original,revised,
      tonight:phase==='evening'||phase==='review'?historyAtNight():[],
      booking:quote===null?null:offer(quote),other:quote===null?null:offer(8-quote),
      yesterday:dayTwo?dayOne.snapshot():null}
  }
  // A rejected input is a hard stopping point. Do not forge a replacement wait
  // or compare a partial alternative with the actual closing totals.
  function compare(){
    if(!dayTwo)return null
    const actual=dayTwo.snapshot(),instead=offer(8-quote)
    const alternative=createMarket(instead.config)
    const pairs=[]
    for(const event of actual.history){
      const step=alternative.act(event.key,event.markup)
      if(!step.ok)return {instead,pairs,alternate:null,blocked:{step:event.step,key:event.key,reason:step.why}}
      pairs.push({actual:event,alternate:step.entry})
    }
    return {instead,pairs,alternate:alternative.snapshot(),blocked:null}
  }
  function guests(){
    const config=dayTwo?offer(quote).config:first
    return describe(config).guests
  }
  return {view,act,undo,decide,change,advance,reset,retry,compare,guests}
}
