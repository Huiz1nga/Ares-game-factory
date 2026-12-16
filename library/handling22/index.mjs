import {signature} from './binding.mjs'
import {locationFor} from './spans.mjs'

// strong 只说明动作与触发条件均可定位，不能代表资格或原作数值。
const contracts={
  burst:['先定方向再按键，向该方向高速移动','方向键配合一次短按，快速拉开距离','只借定向突进。本局有冷却，不能连续多段，也没有原作的反向输入技巧。'],
  intercept:['等对方动作接近时再回应','跳到亮台，看准来球时间按回弹','只借临近时点的回应。本局用接球表现，不含双击躲避或原作的招式收益。']
}
export function candidates(record){
  const row=locationFor(signature(record))
  if(!row)return []
  const [appid,relation,source,date,platform,paragraph,digest,fragment,at,size,terms]=row
  if(record.steamId!==appid||!record.platforms.includes(platform)||String(record.year)!==date.slice(0,4))return []
  const [cue,action,limit]=contracts[relation],rule='en.handling22.'+relation
  return [{rule,extractor:'localized',confidence:'strong',source,origin:'官方操作说明',feel:'snap',tempo:'steady',
    cues:[cue],reason:cue+'。本局可试'+action+'。',limit,
    store:{appid,locale:'english',digest,evidence:[{code:rule,at,size}]},
    witness:{relation,words:terms.map(x=>x[1]),offsets:terms.map(x=>x[0]),
      document:{date,platform,paragraph,fragment}}}]
}
// C 槽来源和当前 A 槽能否兑现分开核对。宿主在实际提议前应用此门槛。
export function fitsHandling(v,cfg){
  if(!v||!cfg||cfg.challenge||cfg.composition||v.feel!=='snap'||v.tempo!=='steady')return false
  const r=v.witness?.relation
  return r==='burst'?cfg.engine==='survive'&&cfg.pattern==='switch':
    r==='intercept'&&cfg.engine==='duel'&&cfg.pattern==='pulse'
}
