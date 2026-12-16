import {attachCoach} from './coach.mjs'
import {placesFor} from './places.mjs'
import {questScreen} from './visual-choice/screen.mjs'
import {withQuestArt} from './visual-choice/live/draw.mjs'
import {relayPlayerSource} from '../../production/forge/relay/bridge/index.mjs'
import {openingPrompt} from './first-prompt/index.mjs'
import {createGestures,extraControls,gestureFactory} from './controls.mjs'
// Embed the same touch adapter into the file, only for games which implement direct selection.
export async function playerSource(source,config,read){
  if(config.engine==='relay')return relayPlayerSource(source,config)
  source=attachCoach(source,config.engine)
  source+='\nexport '+Function.prototype.toString.call(openingPrompt)
  // Only the self-contained gesture handler travels with an island game.
  const factory=gestureFactory(config)
  if(factory)return source+'\nexport '+Function.prototype.toString.call(factory)
  const path=extraControls(config)?'./extra-controls/index.mjs':'./gestures/index.mjs'
  const gestures=createGestures(config)?await read(new URL(path,import.meta.url)):'export const createGestures=undefined'
  return source+'\n'+gestures
}
// Assemble only requested local layers into a standalone game. No catalogue or remote code is shipped.
export async function gameSource(engine,config,read,encode,{allowWorldChange=false,allowGoalChange=false}={}){
  const enhance=!!config.look||!!placesFor(config)||allowWorldChange&&['alpine','dusk','neon','ink'].some(world=>placesFor({...config,world}))
  const authorArt=config.engine==='quest'&&(allowWorldChange||
    config.world==='ink'&&config.composition==='waterwheel'||config.world==='neon'&&config.composition==='station')
  if(!enhance&&!config.challenge&&!allowGoalChange&&!authorArt)return engine
  let module='import {createScene as create} from "'+encode(engine)+'";',factory='create'
  if(config.challenge||allowGoalChange){
    const goals=await read(new URL('../../production/goals/index.mjs',import.meta.url))
    module+='import {wrapGoal} from "'+encode(goals)+'";'
    factory='wrapGoal('+factory+')'
  }
  if(authorArt){
    module+='\nconst useArt='+Function.prototype.toString.call(withQuestArt)+';\n'
    module+='const screenOptions='+Function.prototype.toString.call(questScreen)+';\n'
    factory='useArt('+factory+',screenOptions())'
  }
  if(enhance){
    const finish=await read(new URL('./finish.mjs',import.meta.url))
    module+='import {decorate} from "'+encode(finish)+'";'
    factory='decorate('+factory+')'
  }
  return module+'export const createScene='+factory
}
