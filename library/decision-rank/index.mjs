import {assess} from './rank.mjs'

// Advisory only. Never mutate a list, promote an answer or apply a selection.
export function recommend(row){
  return assess(row).suggestion
}
