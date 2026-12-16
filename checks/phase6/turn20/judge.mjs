// For the raw traverse snapshot immediately before and after a 60 Hz step.
// null = no decision. Keep the first non-null result until a replay or reset.
export function atMark(goal, before, now) {
  if (before.status !== 'playing' || before.score >= goal.score) return null
  if (now.tick !== before.tick + 1 || now.target !== before.target) {
    throw new RangeError('请传入同一局相邻两步的快照。')
  }
  if (now.status !== 'lost' && now.score !== goal.score) return null
  const met = now.status !== 'lost' && now.score === goal.score &&
    (goal.fuelAbove == null || now.fuel > goal.fuelAbove)
  return { met, tick: now.tick, score: now.score, fuel: now.fuel }
}

// Initialise once from the freshly opened handoff or the start of a new game.
// Read the public snapshot after each step. A later spring cannot change the result.
export function watchGoal(goal, start) {
  if (start.status !== 'playing' || start.score !== 0 ||
      !Number.isInteger(goal.score) || goal.score < 1 || goal.score > start.target ||
      (goal.fuelAbove != null && !Number.isFinite(goal.fuelAbove))) {
    throw new RangeError('请在点亮第一盏灯之前，选择本局可用的挑战。')
  }
  let previous = start, result = null
  return now => {
    if (!result) {
      result = atMark(goal, previous, now)
      previous = now
    }
    return result
  }
}
