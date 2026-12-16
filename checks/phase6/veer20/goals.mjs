// Read-only adapter for the two challenge forms. Only call after batonKit.open
// has verified the serialized point. No timings, position tests or engine writes.
const valid=s=>s && ['playing','lost','won'].includes(s.status)
  && [s.hp,s.maxHp,s.shield,s.wind,s.score,s.target].every(v=>Number.isInteger(v)&&v>=0)
  && s.maxHp>0 && s.hp<=s.maxHp && s.shield<=1 && s.wind<=s.score && s.score<=s.target

export function canOffer(s){
  return Boolean(valid(s)&&s.status==='playing'&&s.target>=3&&s.hp===s.maxHp&&
    s.wind===1&&s.score===1&&s.shield===0&&s.hits===0)
}

function validate(rule){
  const keys=Object.keys(rule).sort().join(',')
  const positive=v=>Number.isSafeInteger(v)&&v>0
  if(keys==='minScore,minWind'&&positive(rule.minScore)&&positive(rule.minWind))return
  if(keys==='atScore,fullHp,shield'&&positive(rule.atScore)&&rule.fullHp===true&&rule.shield===1)return
  throw new TypeError('无法识别的生存挑战条件')
}

// Evaluate the snapshot after step(), including a final won snapshot.
// The shield is a current resource. A previously collected gold is insufficient.
export function isMet(rule,s){
  validate(rule)
  if(!valid(s)||s.status==='lost'||s.hp===0)return false
  if(rule.atScore!==undefined)return s.score===rule.atScore&&s.hp===s.maxHp&&s.shield===rule.shield
  return s.score>=rule.minScore&&s.wind>=rule.minWind
}

// One monitor per attempt. Observe the initial snapshot and every simulation
// step before skipping to the next render frame. Recreate on restart.
export function watch(rule){
  validate(rule)
  const goal={...rule}
  let state='pending'
  return s=>{
    if(state!=='pending')return state
    if(!valid(s))throw new TypeError('缺少生存快照')
    if(isMet(goal,s))return state='met'
    const closed=goal.atScore!==undefined
      ? s.score>=goal.atScore||s.hp<s.maxHp||s.target<goal.atScore
      : s.wind+s.target-s.score<goal.minWind||s.target<goal.minScore
    if(closed||s.status!=='playing')state='retry'
    return state
  }
}
