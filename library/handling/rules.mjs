// 证据等级针对动作短句。手感和时钟是造场的落地建议，不能当作原作实测参数。
const raw={
  impact:['snap','strike','strong','成功瞬停','动作成功后有短暂停顿，这里在得分时短暂放慢','仅作用于得分后的时钟，不模拟碰撞或逐次命中。'],
  accent:['snap','steady','strong','强弱拍操作','按重拍或弱拍落下动作，建议稳定推进、短按及时响应','不改变原有音轨，也不会额外生成重音谱面。'],
  beat:['snap','steady','strong','按拍操作','跟随拍点输入，保留均匀时钟和利落的短按','仅映射输入节奏，不推定原曲速度、重拍或停顿。'],
  coast:['weight','steady','strong','借势移动','要处理移动余势，建议转向提前收力或拉开连按间距','不会还原原作物理，也不推定实际制动距离。'],
  response:['snap','steady','strong','即时响应','操作直接响应，建议保持时钟并缩短输入过渡','未测量设备延迟，不加速游戏世界。'],
  reaction:['snap','quick','strong','迅速反应','要求快速回应变化，建议加快局内节奏并让短按及时生效','只借反应压力，未复现原作速度和判定帧。'],
  window:['snap','steady','strong','掐准时机','动作要对准时机，建议均匀推进、短按及时生效','要求时机不代表游戏加速或得分时停顿。'],
  fluid:['flow','steady','strong','连续移动','需连续调整移动，建议平顺过渡和均匀推进','只借连续调整，不推定真实惯性或飞行参数。'],
  mercy:['flow','relaxed','strong','放宽时机','允许操作稍有偏差，建议放慢节奏，多留操作时间','不自动操作，也不承诺新增检查点、撤销或特定容错帧。'],
  leisure:['flow','relaxed','strong','自定步调','可以按自己的步调行动，建议放慢局内节奏','只放缓现有动作，不移除目标、倒计时或失败条件。'],
  turn:['flow','think','strong','按回合决策','先考虑这一回合再行动，建议松键时留出规划时间','留白是放慢而非暂停，不会把实时玩法改成回合制。'],
  pause:['flow','think','strong','停下规划','允许停下来安排下一步，建议松键时延长思考时间','只减缓松键后的推进，不保证完全暂停或预排指令。'],
  watch:['flow','watch','strong','观察后行动','先观察变化再行动，建议停手时放慢、操作时恢复','不添加新视野、提示线或路线预测。'],
  plan:['flow','think','strong','分配资源','要分配有限资源或权衡开支，建议松键时放慢以便规划','只借取舍节奏，不会新增资源或生产系统。'],
  steer:['flow','steady','partial','控制移动','亲自移动或操纵载具，建议平顺调整、均匀推进','移动方式明确，平顺程度为建议，未据此推断重量或速度。'],
  chain:['flow','steady','partial','衔接动作','需要把多个动作接起来，建议平顺切换、稳定推进','只借动作衔接，不添加连招、自动连按或命中停顿。'],
  dodge:['snap','steady','partial','避开障碍','需要操作角色避开威胁，建议短按及时响应','避让不等于高速，保持正常时钟，不增加冲刺键。'],
  safety:['flow','relaxed','partial','容错辅助','能启用失误保护，建议给操作留出更多时间','只在节奏上减压，不增加检查点、复活或自动操作。'],
  retry:['snap','steady','partial','迅速再试','失误后很快能重新尝试，建议让再次输入利落生效','不改变重开规则或复活点，没测量原作响应时长。'],
  revise:['flow','think','partial','允许改选','可以重选或回退，建议按下下一步前留出思考时间','只借纠错节奏，不保证目标小游戏有撤回功能。'],
  choice:['flow','think','partial','选择有后果','决定会改变后续结果，建议松开按键多留思考时间','只借决策节奏，不额外生成分支或结局。'],
  budget:['flow','think','partial','调配物资','需要自己调配人员、物资或开支，建议留出规划时间','没有据此推断操作惯性，也不引入新的经济系统。'],
  inspect:['flow','watch','partial','查看线索','需要查找或比对线索，建议停手时放慢以便查看','观察时间为适配建议，不新增线索或暂停功能。'],
  live:['snap','steady','partial','实时决策','在局内实时调整部署，建议及时响应并维持均匀时钟','实时不等于高倍速，不推定原作输入延迟。'],
  sequence:['flow','think','partial','制订方案','需选择路线、队形、牌组或配备，建议松手留出思考时间','只借计划节奏，不增加装备、手牌、寻路或回合系统。'],
  cadence:['flow','steady','partial','连续操控','在前进中接续调整动作，适合平顺过渡并保持稳定时钟','只借连续操作，不添加移动方式或技能。'],
  invest:['flow','think','partial','投入再升级','将手头资源换成装备、产物或进一步发展，建议松手时留出决策时间','仅借投入与取舍节奏，不添加升级或建造系统。'],
  fork:['flow','think','partial','权衡下一步','需要决定行动对象、顺序或如何取舍，建议松开按键多留思考时间','不新增分支或选择项，不推断哪项更优。'],
  compose:['flow','think','partial','事先规划','需要提前安排路线或行动，建议在松键后留出考虑时间','只借规划节奏，不增加暂停、路线或回合系统。']
}
export const rules=Object.fromEntries(Object.entries(raw).map(([key,[feel,tempo,confidence,cue,reason,limit]],index)=>
  [key,{feel,tempo,confidence,cue,reason,limit,index}]))
export function candidate(code,store){
  const {feel,tempo,confidence,cue,reason,limit}=rules[code]
  return {feel,tempo,cues:[cue],origin:store?'商店介绍':'百科玩法',confidence,reason,
    rule:'handling.'+(store?'en.':'zh.')+code,limit,...(store?{store}:{})}
}
// 与既有商品核名方式一致。短指纹只防止调用时串商品，不用于校验来源内容。
export function nameFingerprint(value){
  if(typeof value!=='string')return ''
  const key=value.replace(/[®™©]/g,'').normalize('NFKD').toLowerCase().replace(/[\s\p{P}\p{S}\u0300-\u036f]/gu,'')
  if(!key)return ''
  let a=0x811c9dc5,b=0x1234567
  for(let i=0;i<key.length;i++){
    const k=key.charCodeAt(i)
    a=Math.imul(a^k,16777619)
    b=Math.imul(b^k,0x85ebca6b)
  }
  return (a>>>0).toString(36)+'-'+(b>>>0).toString(36)
}
