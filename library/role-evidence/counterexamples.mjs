// New actor/intent probes written for this module. No product names or prior cases.
// Expected null means "do not pick a gameplay role on the author's behalf".
// rankActions can still be useful for surfacing an optional phrase to clarify.
export const contrasts = [
  ['车手', 'drive.switch', '我要驾驶赛车连续左右转向通过发夹弯。'],
  ['解说', null, '我要解说选手如何驾驶赛车连续左右转向通过发夹弯。'],
  ['口令', 'jump.pulse', '我想长按跳键控制跳得更高，跨过宽缺口。'],
  ['界面', null, '帮我画个长按跳键控制跳得更高的说明图标。'],
  ['供能', 'settle.switch', '我要连接电网给工厂供电开工。'],
  ['质检', null, '机器人会连接电网给工厂供电开工，我只核算账单。'],
  ['组牌', 'deck.switch', '我想在过关时挑新牌替换旧牌加入卡组。'],
  ['历史', null, '老版本是过关时挑新牌替换旧牌加入卡组，这次只保留字体。'],
  ['运单', 'dispatch.sweep', '我按订单的时限分配飞艇优先送货。'],
  ['背景', null, '远景用订单的时限分配飞艇优先送货这行滚动标语。'],
  ['铺桥', 'construct.sweep', '我负责搭桥连通两岸的码头。'],
  ['作者未定', null, '搭桥连通两岸的码头听起来好像不错，等投票决定。'],
  ['指定视效',null,'引导光束点亮灯的动画仅用作加载画面。'],
  ['引用他人',null,'产品同事想要我录一段加速飞过间距不同的金环的视频。'],
  ['明确放弃',null,'不要让我看下一轮风向预告调派飞艇。'],
  ['未支持',null,'我想在星球上模拟十年的生态演替，通过雨量影响树种分布。'],
  ['只要原位',null,'分工已经确定了，留住第一款的玩法，第二款只参考控制按住跳键的时间跳得更高的按钮样式。']
]
