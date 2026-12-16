// 第三项只借可观测的控制决定。无投票、评分或游戏名。每项列出已实际对照的分支。
const rules={
  follow:['aim.sweep','flow','snap',true,'跟随移动目标并修正位置','平顺地追金鸟，在框内稳住再拍','只试追踪修正。没有自动锁定，拍照判定和响应快慢由本局提供。'],
  reverse:['jump.pulse','weight','flow',true,'能前后移动，同向太久会失衡','向右加速后提早按左，收在台边之前','只借控制速度和反向修正。没有双人配重或滚动物体，制动距离由本局设定。'],
  rudder:['drive.sweep','weight','snap',true,'转向需要留出提前量','转弯后早点松手，等方向逐渐回正','只试转向余量，提前量不能说明原作的阻力或回正速度。'],
  height:['jump.sweep','flow','snap',false,'按住更久，起跳更高','比较早松手和持续按住的跳跃高度','两档都能高低跳，选择哪档由你决定，原文没有指定。'],
  lift:['sport.pulse','flow','snap',false,'按住积蓄力度，松开触发','试着控制按住的时长，松手出球','只试按住和松开的顺序，动作换成出球。本局的跳跃按下就起跳。'],
  gentle:['drive.sweep','flow','snap',false,'转弯过急可能甩掉载荷','相同短按下，比较轻转和快转','只借平缓过弯的想法，本局没有载荷，不能据此认定原车有惯性。'],

  direct:['survive.switch','snap','flow',false,'角色按摇杆所指方向移动','比较换向后马上挪动和稍慢起步','只能确认移动方向。本局用方向键，原作转身速度未知。'],
  cursor:['aim.sweep','flow','snap',false,'手动移动光标对准目标','试试慢慢对准或快速移到目标旁','手动瞄准不能说明响应速度。这里用方向控制拍摄，不沿用原输入设备。'],
  balance:['jump.switch','flow','snap',false,'移动时要顾及平衡，避免失稳','试试平缓微调，在平台边缘停稳','只比较左右微调，没有搬运物、队友牵引或平衡模拟。'],
  edge:['jump.pulse','flow','snap',false,'通过斜坡和平台时要避免掉下','试着靠短按调整离台边的距离','只借别掉下去的目标，本局没有斜坡或重心模拟，不能推断原作惯性。'],
  redirect:['jump.sweep','flow','snap',false,'能在空中修正方向','比较腾空后向反方向调整的幅度','只借空中调整。本局松手会减小上升，原作转向速度未知。']
}
export function contract(type){
  if(typeof type!=='string'||!Object.hasOwn(rules,type))return null
  const [scene,feel,other,direct,cue,trial,limit]=rules[type]
  return {scene,feel,other,direct,cue,trial,limit,tempo:'steady'}
}
