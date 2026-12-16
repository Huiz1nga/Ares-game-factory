// Standalone, synchronous entry. Load on demand when the comparison panel
// opens. The smaller using.mjs accepts an already loaded scene factory.
import {choicesFor} from './using.mjs'
import {wrapGoal,goalsFor} from '../../production/goals/index.mjs'
import {createScene as drive} from '../../production/forge/drive/index.mjs'
import {createScene as jump} from '../../production/forge/jump/index.mjs'
import {createScene as fly} from '../../production/forge/fly/index.mjs'
import {createScene as traverse} from '../../production/forge/traverse/index.mjs'
import {createScene as survive} from '../../production/forge/survive/index.mjs'
import {createScene as circuit} from '../../production/forge/circuit/index.mjs'
import {createScene as story} from '../../production/forge/story/index.mjs'
import {createScene as workshop} from '../../production/forge/workshop/index.mjs'
import {createScene as tactics} from '../../production/forge/tactics/index.mjs'
import {createScene as deck} from '../../production/forge/deck/index.mjs'
import {createScene as collect} from '../../production/forge/collect/index.mjs'
import {createScene as duel} from '../../production/forge/duel/index.mjs'
import {createScene as pulse} from '../../production/forge/pulse/index.mjs'
import {createScene as stealth} from '../../production/forge/stealth/index.mjs'
import {createScene as quest} from '../../production/forge/quest/index.mjs'
import {createScene as idle} from '../../production/forge/idle/index.mjs'
import {createScene as sport} from '../../production/forge/sport/index.mjs'
import {createScene as merge} from '../../production/forge/merge/index.mjs'
import {createScene as settle} from '../../production/forge/settle/index.mjs'
import {createScene as logic} from '../../production/forge/logic/index.mjs'
import {createScene as dispatch} from '../../production/forge/dispatch/index.mjs'
import {createScene as deduce} from '../../production/forge/deduce/index.mjs'
import {createScene as aim} from '../../production/forge/aim/index.mjs'
const factories={drive,jump,fly,traverse,survive,circuit,story,workshop,tactics,deck,collect,duel,pulse,stealth,quest,idle,sport,merge,settle,logic,dispatch,deduce,aim}
export function describeChoice(config,feel){
 const e=config?.engine
 if(typeof e!=='string'||!Object.hasOwn(factories,e)||!['flow','snap','weight'].includes(feel))return null
 if(config.challenge==='decision'&&!goalsFor(config))return null
 const menu=choicesFor(wrapGoal(factories[e]),config)
 return menu?.[feel]??null
}
