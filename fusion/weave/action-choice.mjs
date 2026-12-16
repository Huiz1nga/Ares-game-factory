// Break ties between qualified actions by the concrete player decision.
// No title, draw number, simulation result or popularity enters this comparison.
import {scopeFor} from '../../library/role-match/index.mjs'
import {localizedWitness} from '../../library/store-zh/index.mjs'
const broad=/^(?:action\.|genre\.|store\.|actions\.choices$)/
function sameIntent(first,fresh,tags){
  const relation=fresh.witness.relation
  switch(first.engine){
    case 'story':
      return first.pattern!=='pulse'&&['cross','conflict','field','interview','combine','eliminate'].includes(relation)&&
        /推理|调查|悬疑|侦探|案件|线索|谜案|证言|搜证|法庭/.test(tags)
    case 'aim':
      return fresh.engine==='expedition'&&/射击|拾取|搜打撤|撤离/.test(tags)
    case 'deck':
      return fresh.engine==='workshop'&&(/商店|模拟经营|经营管理|店铺/.test(tags)||
        /管理|经济/.test(tags)&&fresh.witness.words.some(x=>/商店|店铺|进货/.test(x)))
    case 'workshop':
      return fresh.engine==='workshop'&&['price','workingFunds','reinvest'].includes(relation)&&
        /经营|售出|出售|店铺|烹饪/.test(tags)
    case 'tactics':
      return fresh.engine==='tactics'&&['grid','stepTurn'].includes(relation)
    case 'duel':
      return fresh.engine==='duel'&&['evadeReply','timedPair','timed','readReply'].includes(relation)
    case 'jump':
      return fresh.engine==='logic'&&/谜|机关|推箱|物理/.test(tags)&&['latch','slide','push'].includes(relation)
    case 'traverse': case 'survive':
      return fresh.engine==='expedition'&&/搜集|探险|撤离|搜打撤|探索|收集/.test(tags)
    default:return false
  }
}
export function preferAction(record,before,menu,fresh){
  const first=before[0]
  if(!first||first.mode!=='rule'||first.proof.decision!=='pass'||!broad.test(first.rule)||
    first!==menu[0]||scopeFor(record,first).kind==='core')return menu
  const tags=[record.genre,...record.play,...first.cues].join('、')
  const direct=fresh.filter(x=>x.mode==='rule'&&x.proof.decision==='pass'&&
    x.witness?.relation&&localizedWitness(record,0,x).length>=2&&
    menu.some(item=>item.key===x.key&&item.mode==='rule')&&sameIntent(first,x,tags))
  // If two incompatible actions are independently supported, leave the order to the author.
  if(direct.length!==1)return menu
  const step=direct[0]
  return [step,...menu.filter(x=>x.key!==step.key)]
}
