// 强弱仅指原文能否证实这一步，不能代替资格判定。最后一列是本地实测交集。
// 不根据作品或选项得分选择游戏。离线抽取、运行时和复验共用同一描述。
const relations={
  turn:['weight.steady','strong','转向有惯性，要留出提前量','持续转向后松手，方向会慢慢回正','只试转向回正，不模拟原作载具、制动距离或速度。','drive.sweep'],
  coast:['weight.steady','partial','移动存在惯性或动量','向前移动后松手，还会滑出一段','只借移动惯性。松手后滑多远是本局设定，原作数值未知。','jump.sweep'],
  charge:['flow.steady','partial','按住蓄力，松开触发动作','试试平顺蓄力，松手时锁定力度','只在蓄力出手时适用。原文没有指定本局的蓄力速度或动作种类。','sport.pulse'],
  cue:['snap.steady','strong','看准时机再回避或防守','看提示换台，等金圈亮起再回弹','只借回应时机。这里提前太多按下不会留到金圈亮起，不加得分停顿。','duel.pulse'],
  beat:['snap.steady','strong','动作要对准节拍','音符进圈时点按，过早会漏拍','只借动作对拍，歌曲、动作种类和判定宽度由本局提供。','pulse.pulse'],
  timed:['snap.steady','partial','在提示的时机按下','等亮绿后点按一次回击','只借按下的时机，不保留原作按键、次数或效果。','sport.switch'],
  scan:['flow.watch','partial','留意动向，等空当再行动','松手慢看预告，按方向时恢复常速','松手减速是本局提议，原文只说明先观察再行动。','duel.pulse'],
  plan:['flow.think','partial','暂停后规划或下令','松手留出思考时间，按下后继续调度','本局松手只减速，操作就恢复常速。不能完全暂停下令。','dispatch.sweep'],
  wait:['flow.think','partial','自己行动后，对方才动','松手时给下一步留更多时间','本局松手仍在走时，不保证对方等待，也不改变回合规则。','duel.pulse'],
  urgent:['snap.quick','partial','有时限的操作需要及时回应','试试更快的局内时钟，及时换台回应','只借回应压力。整体加速是本局提议，不复现限时事件或设备延迟。','duel.pulse'],
  rapid:['snap.quick','partial','需要在短时间内连续点按','逐次按下积攒能量，连段倒计时更紧','只借限时连点，不保留连招。加速改变局内时钟，不改变每次点按的收益。','idle.pulse']
}
export function describe(type){
  if(!Object.hasOwn(relations,type))return null
  const [key,confidence,cue,action,limit,scene]=relations[type]
  const [feel,tempo]=key.split('.')
  return {feel,tempo,confidence,cue,action,limit,scene}
}
