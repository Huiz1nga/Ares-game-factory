import {source} from './source.mjs'
export {controlScheme,firstStep,inputGuide,explainFeel} from './guidance.mjs'
export {decisionFor,feedbackFor} from './tips.mjs'
export {makeDemo} from './lens.mjs'

// Pass createGestures as the fourth argument to mountPlayer. For a download,
// extract the returned engine-owned factory, not this dispatcher.
export function gestureFactory(config){
  return source(config)?.createGestures??null
}
export function createGestures(config){
  return gestureFactory(config)?.(config)??null
}
