import {examples} from './sources.mjs'

// 只判断资料能否支撑追问，不产生引擎选项、评分、自动换位或作品评级。
export const directions={
  supply:{
    title:'到货后，先做哪一单？',required:['replenish','fulfil'],
    labels:{replenish:'补充库存',fulfil:'完成交付',unpack:'拆箱入库',rush:'服务有时限压力',fixed:'先后次序固定'},
    question:'更在意货还没到时怎么备料，还是两张单争最后一份货时先交谁？',
    demo:'工坊 · 果汁订单',control:'左右选工位，确认采果、加工。交单前上下切换大小单。',
    visible:'只有一杯时，小单可交，大单会提示缺货。等果树恢复后才能再次采果。',
    missing:'没有并行订单队列、供应商在途倒计时或插队惩罚。'
  },
  clue:{
    title:'新线索会让你改选吗？',required:['discover','reassess'],
    labels:{discover:'主动获取信息',reassess:'用信息改判',revisit:'回看旧推断'},
    question:'想根据新线索改答案，还是必须拿到物证才能出现新选项？',
    demo:'故事 · 印记选路',control:'左右选去处并确认，先看答复，再选改口或接受结果。',
    visible:'改口会用掉机会。接受后才写入选择记录，误判会消耗灯油。',
    missing:'线索和去处已给定。没有自由搜证或由物证解锁新去处。'
  },
  rhythm:{
    title:'先找空位，还是先听拍？',required:['spatial','timed'],
    labels:{spatial:'空间方向选择',timed:'动作跟拍',avoid:'避开障碍',preview:'预读节奏'},
    question:'想找安全方向、听拍决定时机，还是两件事必须同时做到？',
    demo:'节奏 · 左右接拍',control:'看目标在哪边，在判定圈亮起时按对应方向。',
    visible:'相同拍点换方向会错轨，方向正确但抢拍也会失误。可看连击和生命。',
    missing:'方向键接音符，不移动角色。不能保证能听清拍点或模拟身体避障。'
  }
}

// facts 是逐段核对过的操作事实代码。传自然语言、缺失字段或混入未知码均拒识。
export function inspect(family,facts){
  if(!Object.hasOwn(directions,family)||!Array.isArray(facts))return null
  const {labels,required}=directions[family]
  if(facts.some(k=>typeof k!=='string'||!Object.hasOwn(labels,k)))return null
  const present=required.filter(k=>facts.includes(k))
  const missing=required.filter(k=>!facts.includes(k))
  const fixed=family==='supply'&&facts.includes('fixed')
  const status=fixed?'ask':!missing.length?'candidate':present.length?'ask':'exclude'
  return {status,observed:[...new Set(facts)].map(k=>labels[k]),missing:missing.map(k=>labels[k]),
    question:status==='exclude'?null:fixed?'你想按指定顺序出菜，还是要自己排优先级？':directions[family].question}
}

// 标题只参与身份一致性检查。审核过的资料与正式候选分离。
export function evidenceFor(record){
  if(!record)return null
  const note=examples.find(n=>n.id===record.id&&n.appid===record.steamId&&
    n.product===record.url&&n.en===record.en)
  if(!note)return null
  const result=inspect(note.family,note.facts)
  if(!result)return null
  return {family:note.family,source:note.source,section:note.section,original:note.original,
    input:note.input,limit:note.limit,...result}
}
