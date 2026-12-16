import {createGestures as relayGestures,gestureFactory as relayFactory,firstStep as relayStep} from '../../production/forge/relay/author/index.mjs'
import {createGestures as island,gestureFactory as islandFactory,firstStep as opening} from './island-controls/index.mjs'
import {firstStep as previous} from './extra-controls/guidance.mjs'
export const gestureFactory=c=>c?.engine==='relay'?relayFactory(c):islandFactory(c)
export const firstStep=c=>c?.engine==='promise'&&c.pattern==='sweep'?'左右选择，确认承诺。留油能点灯，送油能请船。':c?.engine==='roster'&&c.pattern==='sweep'?'先看下轮需要谁，左右选人，确认出场。':c?.engine==='relay'?relayStep(c):opening(c)||previous(c)
import {createGestures as original} from './gestures/index.mjs'
import {createGestures as extra} from './extra-controls/index.mjs'
export const extraControls=c=>c?.engine==='dispatch'||c?.engine==='deduce'
export const createGestures=c=>c?.engine==='relay'?relayGestures(c):
  islandFactory(c)?island(c):extraControls(c)?extra(c):original(c)
