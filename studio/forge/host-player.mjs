// The web host may select an explicitly requested local pass-and-play rule.
// A single downloaded game instead receives only its own handlers in embed.mjs.
import {coachFor} from './coach.mjs'
import {mountPlayer as mount,controlScheme as standard} from './runtime.mjs'
import {controlScheme as relay,openingPrompt as relayPrompt} from '../../production/forge/relay/author/index.mjs'

export function controlScheme(c){
  return c?.engine==='relay'?relay(c):standard(c)
}
export function mountPlayer(root,create,config,gestures,join=null,prompt=null,observe=null){
  const opening=config.engine==='relay'&&!join?relayPrompt:prompt
  return mount(root,create,config,gestures,join,opening,observe,controlScheme,coachFor(config.engine))
}
