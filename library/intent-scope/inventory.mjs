// “把旧牌换成新牌” describes the player trading objects during a round.
// Identify both objects. "把换牌改成跳跃" is still a request to edit a design.
export const cardTrade=(old,next)=>
  /(?:手牌|牌库|卡组|牌组|旧牌|旧卡|弃牌)/.test(old)&&
  !/(?:玩法|功能|风格|手感|游戏|关卡|改动|机制|规则)/.test(old)&&
  /^(?:一张|几张|两张|一批)?(?:新的?|更好[的]?|高阶的?)(?:卡牌|牌|卡)(?:片)?$/.test(next)
