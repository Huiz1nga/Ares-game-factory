// Compare parallel endpoints, never a before/after pair. The caller owns
// replay identity: snapshots have a clock and target but no recipe or fork id.
export function compare(c,original,trial){
  if(c?.engine!=='survive'||![3,5,7].includes(c.target))return null
  const a=original,b=trial
  const hearts={easy:4,normal:3,hard:2}[c.difficulty]
  function valid(s){
    if(!s||!Number.isFinite(s.time)||s.time<0||!Number.isFinite(s.x)||!Number.isFinite(s.y))return false
    if(s.x<0||s.x>960||s.y<0||s.y>540||(c.difficulty!=null&&s.maxHp!==hearts))return false
    if(!['score','hp','maxHp','shield','gold','wind','hits','blocks','dodges','dashes']
      .every(k=>Number.isSafeInteger(s[k])&&s[k]>=0))return false
    if(s.target!==c.target||s.score>s.target||s.score!==s.gold+s.wind||
       s.maxHp<2||s.maxHp>4||s.hp+s.hits!==s.maxHp||s.shield>1||s.blocks+s.shield>s.gold||
       (s.dodges&&!s.dashes))return false
    if(s.hp===0)return s.status==='lost'&&s.score<s.target
    return s.status===(s.score===s.target?'won':'playing')
  }
  if(!valid(a)||!valid(b)||Math.abs(b.time-a.time)>1e-6||b.maxHp!==a.maxHp)return null

  const diff=(key,unit)=>{
    const n=b[key]-a[key]
    return n?(n>0?'多':'少')+Math.abs(n)+unit:''
  }
  const change=[diff('score','枚光团'),diff('hp','颗心')].filter(Boolean).join('，')
  const shield=a.shield===b.shield?'':b.shield?'你有盾，原片无盾':'你无盾，原片有盾'
  const block=a.blocks===b.blocks?'':'护盾'+(b.blocks>a.blocks?'多':'少')+'挡了'+Math.abs(b.blocks-a.blocks)+'次'
  // A dash can miss every enemy. Only the actual contact counter is credited.
  const dodge=a.dodges===b.dodges?'':(b.dodges>a.dodges?'多':'少')+'躲过'+Math.abs(b.dodges-a.dodges)+'次碰撞'
  const wind=diff('wind','枚提速光团')
  // Display thresholds in logical canvas pixels, not collision or safety tests.
  const dx=b.x-a.x,dy=b.y-a.y
  const position=Math.hypot(dx,dy)<64?'':'位置偏'+
    (Math.abs(dx)<32?'':dx>0?'右':'左')+(Math.abs(dy)<32?'':dy>0?'下':'上')
  const progress='同为'+a.score+'/'+a.target
  const phase={playing:'还在场',won:'已集齐',lost:'心数归零'}
  const rest=[dodge,block,wind,position].filter(Boolean)
  let headline
  if(a.status!==b.status){
    headline='你'+phase[b.status]+'，原片'+phase[a.status]
    if(change)rest.unshift(change)
  }else if(change)headline='比原片'+change
  else if(shield)headline=progress+'，'+shield
  else if(rest.length)headline=rest[0]===position?rest.shift().replace('位置','你的位置比原片'):'比原片'+rest.shift()
  else return null

  if(!change&&!shield)rest.push(progress+'，均剩'+a.hp+'颗心')
  let detail=rest.length?rest.join('，')+'。':''
  if(shield&&(change||a.status!==b.status))detail+=shield+'。'
  if(!detail)detail='你的进度'+b.score+'/'+b.target+'，剩'+b.hp+'颗心。'
  return {headline,detail}
}
