import {games as original} from '../library/catalog.mjs'
import {compile as base} from '../fusion/index.mjs'
// The original 56 moments and compiler remain fixed for the preregistered pilot.
const key='BAL-guard'
const streak=Object.freeze({id:key,kind:'rule',tag:'chain',label:'连续成功，换一次保护',description:'造场原创变体。连续两次得分，抵消下一次失误。不同玩法都能用，最多存一次。'})
export const games=original.map(g=>g.id==='BAL'?{...g,moments:[...g.moments,streak]}:g)
export const isChain=p=>p?.gameId==='BAL'&&p?.momentId===key
export function compile(input){return compileFor(input,games,base)}
export function compileFor({text='',picks=[]}={},games,base){
 if(!Array.isArray(picks))return base({text,picks})
 const chain=picks.filter(isChain)
 if(new Set(picks.map(p=>p?.gameId)).size>3)return base({text,picks})
 const out=base({text,picks:picks.filter(p=>!isChain(p))})
 const negative=/不要护盾|不要保护|拒绝护盾|取消护盾|不能有护盾|不要容错|一错就结束|失误即败|一次机会|一命通关|零容错|严格判定/.test(text)
 const on=chain.some(p=>['prefer','must'].includes(p.priority))||/连(?:续|着)(?:两|2)次(?:成功|得分).{0,8}(?:免错|保护|抵消|护盾)/.test(text)
 const off=negative||chain.some(p=>p.priority==='exclude')||picks.some(p=>p.priority==='must'&&games.find(g=>g.id===p.gameId)?.moments.some(m=>m.id===p.momentId&&m.tag==='strict'))
 if(on&&(off||out.params?.forgiving===false)) {
  out.conflicts.push('同时选了连胜保护和失误即败。请取消其中一项。')
  out.questions.unshift('想保留严格判定，还是允许通过连续得分抵消失误？')
 } else if(on&&out.engine) {
  out.chain=true
  out.summary+=' 连续得分两次可抵消一次失误。'
  out.applied.push('连胜保护来自'+(chain.length?'组合参考':'原话')+'。去掉这一项，得分不会增加保护次数。')
 } else if(on) out.questions.unshift('连胜保护可以用在选航道、配订单或走格子里，你想用在哪一种？')
 else if(chain.length)out.applied.push('已排除连胜保护。')
 // After the pilot: keep non-visual interaction and contradictory instructions out of ready-to-play claims.
 if(out.engine&&/只[能靠用听]*[听凭靠]?(?:声音|耳朵|风声)|不用看屏幕|画面关掉|靠听|盲人模式|听风(?:辨|找|导航|选)|只用音频|闭着?眼.{0,8}(?:听|声)|听声辨位|不看画面/.test(text)){
  out.conflicts.push('当前试玩需要看画面，无法保证仅凭声音完成。')
  out.questions.unshift('保留无画面操作需求，还是改试有视觉提示的版本？')
 }
 if(out.engine&&/(不要提示|不能提示|无提示|不给提示)/.test(text)&&/最佳走法|提示每一步|逐步指路|每步都提示/.test(text)) {
  out.conflicts.push('同时要求不提示和逐步指路，现有预览也没有逐步最优解。')
  out.questions.unshift('是否先试自己找路的版本？')
 }
 if(out.engine==='grid'&&/(?:空间错觉|视错觉|反重力空间|非欧几里得|导入.{0,4}(?:迷宫|关卡|地图)|自定义地图)/.test(text)){
  out.conflicts.push('现有方格只能在固定平面上收集晶石，不支持自定义空间和视错觉。')
  out.questions.unshift('想保留空间机关，还是改试平面收集？')
 }
 out.questions=[...new Set(out.questions)].slice(0,3)
 if(out.conflicts.length){out.engine=null;out.title='还要确定一个取舍';out.summary='先解决互相冲突或无法满足的要求，再开始试玩。'}
 return out
}
