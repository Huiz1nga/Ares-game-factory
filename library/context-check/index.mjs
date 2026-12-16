import {context} from './context.mjs'

const answer=(decision,code,reason)=>({decision,code,reason})
const ask=(code,reason)=>answer('ask',code,reason)
const keep=()=>answer('keep','unchanged','沿用原有判断。')

// Never infer visual techniques from the scalar palette. Mixed options
// retain their independent grading even if the added effect needs approval.
const effects={
  tech:[/霓虹|扫描光|发光电路|电路纹|全息光|\bneon\b|glowing circuits?|scanlines?/i,'未来或机械题材不足以确认霓虹与扫描光。'],
  ocean:[/水下|海底|潜水|深海|气泡|波光|水纹|水面反光|\b(?:underwater|submerged|diving|bubbles?|ripples?)\b/i,'临水场景未必出现蓝绿波光和上浮气泡。'],
  noir:[/雨夜|夜雨|雨中灯光|雨中霓虹|灯晕|湿街反光|rainy night|rain[- ]soaked streets|streetlight halos?/i,'城市场景未必有斜雨和夜间灯晕。']
}
function effect(record,v){
  if(!Object.hasOwn(effects,v.look))return null
  const [direct,reason]=effects[v.look]
  const art=[...(Array.isArray(record.art)?record.art:[]),record.summary]
  const supported=art.some(s=>typeof s==='string'&&s.split(/[，。！？;；,.!\n]/u)
    .some(c=>direct.test(c)&&!/没有|并非|不含|无(?:霓虹|雨|水下)|未出现|\b(?:not|without|no)\b/i.test(c)))
  return supported?null:ask('effect-'+v.look,reason+'请确认是否加入特效，取色独立保留。')
}

function action(v,m,all){
  const e=v.engine,p=v.pattern
  const conflict=(hard,code,reason)=>answer(hard&&!m.conditional?'reject':'ask',code,reason)
  if(e==='fly'||e==='duel'||e==='survive'||e==='drive'){
    if((m.ground||e==='fly'&&m.noPilot)&&!m.pilot)
      return conflict(e!=='drive'&&(m.noPilot||m.schedule),'dispatch','资料指向调度或限制亲自驾驶，不能据此认定玩家直接操控或闪避。')
    if(e==='fly'&&m.delegate&&!m.pilot)return ask('other-pilot','飞行动作由其他角色完成，需确认是否借用亲自驾驶。')
  }
  if(['survive','traverse','jump','stealth'].includes(e)&&(m.fixed||(m.anchored&&!m.walk)))
    return conflict(m.fixed&&!m.walk,'position','资料提到固定位置或无需移动，这个选项需要玩家走位。')
  if(e==='jump'&&m.noJump)return conflict(!m.jumping,'jump-denied','资料限制起跳，该玩法要求跳跃。')
  if(e==='aim'&&(m.lock||m.noAim)&&!m.manual&&!m.optional)
    return conflict(m.noAim,'target-lock','资料指向锁定目标，手动移动取景框仍需确认。')
  if(e==='quest'&&p!=='sweep'&&(m.account||m.accountOnly||m.profile)&&!m.training)
    return conflict(m.accountOnly&&p==='pulse','progress-owner','等级可能属于账号或个人进度，尚无同伴培养依据。')
  if(e==='settle'&&m.cells&&!m.urban)
    return conflict(m.population,'colony-object','细胞群落与居民城镇的建设对象不同。')
  if(e==='story'&&p!=='switch'){
    if(m.noChoice)return conflict(!m.choices,'no-choice','缺少可改变结果的选择，当前玩法需要主动抉择。')
    if(!m.choices&&!m.narrative&&all.some(x=>x?.engine==='deck'&&x.pattern==='switch'&&x.proof?.decision!=='veto'&&
      (x.store?.evidence?.some(h=>h.code==='deck')||x.confidence==='strong')))
      return ask('choice-object','有组牌取舍的线索，尚需确认它也包含剧情抉择。')
  }
  return null
}
function response(v,m){
  if(m.flow&&['watch','think','strike'].includes(v.tempo))
    return ask('clock','资料强调时间持续推进，放慢或停顿是额外设计。')
  if(m.immediate&&v.feel==='weight')
    return ask('input-gap','资料强调逐次按键生效，延长连按间隔可能改变节奏。')
  return null
}

export function calibrate(record,slot,candidate,all=[]){
  const v=candidate,prior=v?.proof?.decision??v?.decision
  if(['veto','reject'].includes(prior)||['veto','reject'].includes(v?.decision))return answer('reject','prior-veto','保留原有排除判断。')
  if(!record||!v||typeof record!=='object'||typeof v!=='object'||![0,1,2].includes(slot))
    return ask('invalid','无法核对材料或参考位置。')
  const waiting=['confirm','ask'].includes(prior)||['confirm','ask'].includes(v.decision)||v.mode==='custom'
  const fallback=waiting?ask('prior-confirm','沿用原有待确认状态。'):keep()
  if(v.mode==='custom')return fallback
  if(slot===1)return effect(record,v)??fallback
  const marks=context(record,v)
  const result=slot===0?action(v,marks,Array.isArray(all)?all:[]):response(v,marks)
  return result??fallback
}
