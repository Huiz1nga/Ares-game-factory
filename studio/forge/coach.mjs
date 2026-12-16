import {trailGuide} from './trail-guide/index.mjs'
import {survivalGuide} from './survival-guide/index.mjs'
// Bind only a read-only observer to these two games. A score, a terminal
// message and important events stay visible. No controller inputs are emitted.
export function makeCoach(guide){
  return function advise(config,s,state,opening=false){
    if(state!=='playing'||s.status!=='playing'||s.score>=s.target)return null
    if(config.engine==='traverse'){
      const t=guide(s)
      if(!t)return null
      // Hold one short instruction while the player's momentum decays. The
      // spring and low-oil cues must leave the directional arrows visible.
      if(t.phase==='stop')return {text:'松手，等停稳。',kind:t.phase}
      if(t.phase==='lighting')return {text:t.move,kind:t.phase}
      const arrows=t.move.match(/[↑↓←→](?:＋[↑↓←→])?/)?.[0]
      if(arrows&&s.hint?.startsWith('已补灯油'))return {text:'已补灯油 · 按'+arrows+'往金灯走。',kind:t.phase}
      if(arrows&&s.fuel<s.capacity*.3){
        const task=t.phase==='recover'?'绕障':t.route==='spring'?'补油':'找金灯'
        return {text:t.fuel+' · 按'+arrows+task,kind:t.phase}
      }
      return {text:t.move,kind:t.phase}
    }
    if(config.engine==='survive'){
      const t=guide(config,s,state)
      if(!t||!t.urgent&&(opening||s.message&&s.message===s.hint))return null
      return t
    }
    return null
  }
}
const guides={traverse:trailGuide,survive:survivalGuide}
const active={traverse:makeCoach(trailGuide),survive:makeCoach(survivalGuide)}
export const coachFor=engine=>active[engine]||null
export function attachCoach(source,engine){
  if(!Object.hasOwn(guides,engine))return source
  const tag='const localCoach=null'
  if(source.split(tag).length!==2)throw Error('请检查本地提示接入点。')
  // Serialize the selected function, never an input, a recording or a catalogue.
  return source.replace(tag,()=>'const localCoach=('+makeCoach.toString()+')('+guides[engine].toString()+')')
}
