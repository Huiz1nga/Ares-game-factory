// 高光之外的附加判断。只读原作坊快照，不写引擎，也不检查浮签剩余时间。
export function canStart(config, s) {
  return config?.engine === 'workshop' && config.pattern === 'pulse' &&
    config.seed === 47 && config.feel === 'flow' && !config.tempo && !config.challenge &&
    [3,5,7].includes(config.target) && ['easy','normal','hard'].includes(config.difficulty) &&
    s?.pattern === config.pattern && s.seed === config.seed && s.feel === config.feel &&
    s.target === config.target && s.difficulty === config.difficulty && s.status === 'playing' &&
    s.score === 0 && s.selected === 2 && s.move === 0 && !s.pending && s.level === 0 &&
    s.raw === 0 && s.goods === 2 && s.coins === 5 && s.batches === 2 && s.regrow === 0 &&
    s.order?.units === 1 && s.order.low === 5 && s.order.high === 12 && s.remaining > 0
}

// 每次成交后，event 保持 sold 直到下一次作业。只在目标单成交时结账。
// 例如交单时空仓，事后补货虽仍是同一分数，但事件已经变成 made。
export function meets(goal, s) {
  return Number.isInteger(goal?.score) && s?.pattern === 'pulse' && (s.status === 'playing' || s.status === 'won') &&
    s.event === 'sold' && s.score === goal.score &&
    Number.isInteger(s.goods) && s.goods >= goal.minGoods &&
    Number.isInteger(s.coins) && s.coins >= goal.minCoins
}

// 在每次 step 后调用。第一次到达该单即锁定，普通游戏可照常继续。
// 重试时从同一接手点新建读数器；从头玩也可直接从首步开始观察。
export function watch(goal) {
  let result = 'pending'
  return s => {
    if (result !== 'pending') return result
    if (meets(goal, s)) result = 'met'
    else if (s.score >= goal.score || s.status !== 'playing') result = 'missed'
    return result
  }
}
