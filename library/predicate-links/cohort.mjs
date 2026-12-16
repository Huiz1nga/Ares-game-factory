// Calibration only. High-recall independent selectors, never imported by the extractor.
// No titles, identifiers, existing offers or test outcomes participate in selection.
import {createHash} from 'node:crypto'
export const sha=text=>createHash('sha256').update(text).digest('hex')
export const strata={
  construct:/建造|建设|建城|修建|扩建|建镇|盖住|造桥|搭[起建桥出]|架桥|桥梁|重塑|塑形|搬[动运]|摆放|铺[设路]|开[辟路]|地形|垫高|挖开|凿穿|填海|改造|拆除|营地|开通|通道/,
  expedition:/回营|返航|返程|带[走回出]|撤[离出回退]|折返|归来|运回|回到.{0,4}(?:营|基地|据点)|外出|远征|背包|氧气|洞穴|采集|搜集物资|补给|载重|稀缺|出发前|深入.{0,5}(?:区|洞|地|遗迹)/,
  deduce:/调查|线索|推理|取证|物证|证据|证件|证词|口供|矛盾|嫌疑|证人|推断|核对|比对|对照|排除|还原|比照|侦探|推敲|案发|真相|破案|疑点|失踪/,
  dispatch:/分配|分工|分派|调配|调度|工序|任务分|调派|排班|指派|派遣|派.{0,2}(?:工人|队员|船员|人手)|安排.{0,10}(?:工|任务|队员|生产|弟子|食|供应|派)|生产|产出|采集人手|船员|工厂|工坊|人手|调运|制造|建造设施/
}
export function select(records){
  return Object.entries(strata).map(([family,re])=>{
    const sample=records.filter(r=>typeof r.summary==='string'&&re.test(r.summary))
      .map(r=>({sha:sha(r.summary),text:r.summary})).sort((a,b)=>a.sha<b.sha?-1:a.sha>b.sha?1:0)
    return {family,sample}
  })
}
