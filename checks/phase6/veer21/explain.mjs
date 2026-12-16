// Same-attempt endpoints, sampled after simulation steps. This function is
// serialized alone by the host. Keep helpers and constants inside it.
export function explain(c,before,after){
  const a=before,b=after
  if(c?.engine!=='survive'||a?.status!=='playing'||!b)return null
  const counters=['wind','gold','hits','blocks','dashes','dodges']
  function valid(s){
    if(!['score','target','maxHp','hp','shield',...counters]
      .every(k=>Number.isSafeInteger(s[k])&&s[k]>=0))return false
    if(s.target!==c.target||s.score>s.target||s.maxHp<1||s.hp+s.hits!==s.maxHp||
       s.score!==s.wind+s.gold||s.shield>1||s.blocks+s.shield>s.gold||
       (s.dodges>0&&s.dashes===0)||!Number.isFinite(s.time)||s.time<0)return false
    if(s.hp===0)return s.status==='lost'&&s.score<s.target
    return s.status===(s.score===s.target?'won':'playing')
  }
  if(!valid(a)||!valid(b)||a.maxHp!==b.maxHp||b.time<=a.time||
     counters.some(k=>b[k]<a[k]))return null

  const wind=b.wind-a.wind,gold=b.gold-a.gold,hit=b.hits-a.hits,
    block=b.blocks-a.blocks,dodge=b.dodges-a.dodges
  // Gold pickups can refresh an existing shield. They do not stack.
  if(block+b.shield>a.shield+gold||
     (!block&&b.shield!==Number(Boolean(a.shield||gold)))||
     (!gold&&b.shield!==a.shield-block))return null
  // A dash, motion, a hint or cooldown change alone shows no resolved outcome.
  if(!(wind||gold||hit||block||dodge))return null

  const gained=wind&&wind===gold?'提速和护盾各'+wind+'枚':
    [wind&&wind+'枚提速',gold&&gold+'枚护盾'].filter(Boolean).join('、')
  const lost=hit?'掉了'+hit+'颗心':'没掉心'
  const blocked=block?'护盾挡了'+block+'次':''
  const avoided=dodge?'躲过'+dodge+'次碰撞':''
  let headline
  if(b.status==='won')headline='集齐'+b.target+'枚光团'
  else if(b.status==='lost')headline='心数归零，本局结束'
  else if(block)headline=blocked+'，'+lost
  else if(dodge)headline=avoided+'，'+lost
  else if(hit)headline=lost
  else headline='捡到'+gained

  const final=b.status!=='playing',facts=[]
  if(gained&&(final||block||dodge||hit))facts.push('捡到'+gained)
  if(block&&final)facts.push(blocked)
  if(dodge&&(final||block))facts.push(avoided)
  if(hit&&final)facts.push(lost)
  const end=['进度'+b.score+'/'+b.target]
  if(b.hp)end.push((hit?'剩':'')+b.hp+'颗心')
  if(b.shield)end.push('当前有盾')
  else if(block)end.push('护盾已用完')
  return {headline,detail:(facts.length?facts.join('，')+'。':'')+end.join('，')+'。'}
}
