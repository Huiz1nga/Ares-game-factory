import {tapes} from './tapes.mjs'
import {examples} from './examples.mjs'
import {forkKit} from './engine.mjs'
import {mountPreview} from './room.mjs'
import {mountInvite} from './invite.mjs'
import {challengeKit} from './challenge.mjs'
import {longer} from './longer.mjs'
import {relayChoices} from './relay.mjs'
import {takeKit} from '../take.mjs'
import {mountReplay} from '../replay.mjs'
import {explainers} from '../outcomes.mjs'
import {differences} from '../differences.mjs'

// This part only ships official examples and helpers. A deliberately shared
// recording travels separately in the validated zc-take element.
const forEngine=engine=>({table:tapes[engine],examples:examples[engine],extra:longer[engine]})
export function choicesFor(c){
  const suite={compare:differences[c.engine],explain:explainers[c.engine],takes:takeKit(),replay:mountReplay,fork:forkKit(),room:mountPreview,invite:mountInvite,goals:challengeKit(),data:forEngine(c.engine)}
  return c.engine==='relay'?relayChoices(suite):suite
}
export function choiceSource(c){
  const data=JSON.stringify(forEngine(c.engine)).replaceAll('<','\\u003c')
  const explain=explainers[c.engine]?.toString()||'null'
  const compare=differences[c.engine]?.toString()||'null'
  const source='{compare:'+compare+',explain:'+explain+',takes:('+takeKit.toString()+')(),replay:'+mountReplay.toString()+',fork:('+forkKit.toString()+')(),room:'+mountPreview.toString()+',invite:'+mountInvite.toString()+',goals:('+challengeKit.toString()+')(),data:'+data+'}'
  return c.engine==='relay'?'('+relayChoices.toString()+')('+source+')':source
}
