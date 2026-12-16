// Reconstructed author choices only. A guessed association or the name of
// an engine by itself never enrolls it as a playable catalogue match.
import {isRelayPlan} from '../forge/relay/bridge/index.mjs'
import {designChoice} from '../../fusion/weave/designed.mjs'
export function confirmedDesign(p){
  if(p?.config?.engine==='relay')return isRelayPlan(p)
  const c=p?.config,o=p?.options,s=p?.selections
  if(!['roster','promise'].includes(c?.engine)||p.status!=='ready'||p.coverage!=='custom'||
    !Array.isArray(o?.picks)||o.picks.length!==3||!Array.isArray(s)||s.length!==3)return false
  const chosen=designChoice(0,o.picks[0])
  return chosen?.engine===c.engine&&c.pattern===chosen.pattern&&
    ['mode','confidence','key','rule','engine','pattern'].every(k=>s[0]?.[k]===chosen[k])&&
    ['seed','target','difficulty'].every(k=>c[k]!=null&&c[k]===o[k])&&
    !!c.world&&c.world===s[1]?.world&&!!c.feel&&c.feel===s[2]?.feel&&!o.challenge&&!c.challenge
}
