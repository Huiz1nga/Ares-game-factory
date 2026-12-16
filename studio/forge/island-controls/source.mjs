// Both engines own their gestures and input timelines. Keep a single source
// for the board geometry, collision model, tap cancellation and movement.
import {createGestures as build,controlScheme as buildKeys,makeDemo as buildDemo}
  from '../../../production/forge/construct/adapter.mjs'
import {createGestures as dive,controlScheme as diveKeys,makeDemo as diveDemo}
  from '../../../production/forge/expedition/adapter.mjs'

const islands={createGestures:build,controlScheme:buildKeys,makeDemo:buildDemo}
const bay={createGestures:dive,controlScheme:diveKeys,makeDemo:diveDemo}
export function source(c){
  if(!['sweep','switch','pulse'].includes(c?.pattern))return null
  if(c.difficulty!=null&&!['easy','normal','hard'].includes(c.difficulty))return null
  if(c.feel!=null&&!['flow','snap','weight'].includes(c.feel))return null
  if(c.world!=null&&!['neon','dusk','alpine','ink'].includes(c.world))return null
  if(c.target!=null&&![3,5,7].includes(c.target))return null
  if(c.seed!=null&&(!Number.isInteger(c.seed)||c.seed<1||c.seed>9999))return null
  return c.engine==='construct'?islands:c.engine==='expedition'?bay:null
}
